"use client";
/* eslint-disable @next/next/no-img-element -- admin-managed property images */
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useMemo, useRef, useState } from "react";
import { useSiteData } from "@/components/layout/SiteData";
import { useGeoLayers } from "@/components/map/useGeoLayers";
import { useIsMobile, useReducedMotion } from "@/lib/hooks";
import { supportsWebGL2 } from "@/lib/google/maps";
import { useGoogleConfig, useGoogleStatus } from "@/lib/google/useGoogle";
import { useCanUse } from "@/lib/maps/health";
import { LAYER_COLORS, routeStyle } from "@/lib/geo-layers";
import { availabilityLabel, formatPrice } from "@/lib/format";
import { AREA_BANDS, applyFilters, DEFAULT_FILTERS, facetCounts, type CategoryFilter, type ExplorerFilters, type ExplorerItem } from "@/lib/explorer";
import type { Availability } from "@/data/types";
import ExplorerPanel from "./ExplorerPanel";
import type { Cmd, ExplorerMode, RendererProps, View } from "./shared";

const Loading = () => <div className="absolute inset-0 animate-pulse bg-ink-2" aria-hidden />;
const G3D = dynamic(() => import("./GoogleExplorer3D"), { ssr: false, loading: Loading });
const G2D = dynamic(() => import("./GoogleExplorer2D"), { ssr: false, loading: Loading });
const ML = dynamic(() => import("./MapLibreExplorer"), { ssr: false, loading: Loading });

type R = "g3d" | "g2d" | "ml";
const CATS: { id: CategoryFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "agricultural", label: "Agricultural" },
  { id: "residential", label: "Residential" },
  { id: "commercial", label: "Commercial" },
  { id: "industrial", label: "Industrial" },
];
const AVAIL: Availability[] = ["available", "under-offer", "sold"];
const tb = (on?: boolean) => `t-label min-h-9 px-2.5 py-2 !text-[9px] transition-colors ${on ? "bg-bone text-ink" : "text-bone hover:text-gold"}`;
const chip = (on: boolean, disabled?: boolean) =>
  `t-label inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 !text-[9px] transition-colors ${on ? "border-gold bg-gold text-ink" : "border-bone/20 text-bone hover:border-gold"} ${disabled ? "opacity-40" : ""}`;

/**
 * Homepage Interactive Land Explorer: every published property (Admin → Maps → Land Explorer) at its real
 * coordinates, with its saved boundary when one exists. Provider per mode, chosen from independent health:
 *   3D → Google 3D, else MapLibre terrain, else a stable 2D map · 2D modes → Google 2D, else MapLibre satellite.
 * The camera, selection, filters and boundaries live here, so a provider switch (once) keeps the user's place.
 */
export default function LandExplorer({ items, height = "min(82svh, 820px)" }: { items: ExplorerItem[]; height?: string }) {
  const { settings } = useSiteData();
  const cfg = settings.landExplorer;
  const surface = settings.maps.surfaces.land;
  const mobile = useIsMobile();
  const reduced = useReducedMotion();
  const status = useGoogleStatus();
  const googleCfg = useGoogleConfig();
  const usable = useCanUse(); // breaker state, hydration-safe
  const geo = useGeoLayers();

  const wrap = useRef<HTMLDivElement>(null);
  const view = useRef<View | null>(null);
  const [mode, setMode] = useState<ExplorerMode>(cfg.mode);
  const [filters, setFilters] = useState<ExplorerFilters>(DEFAULT_FILTERS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showBoundaries, setShowBoundaries] = useState(cfg.showBoundaries);
  const [cmd, setCmd] = useState<Cmd>({ seq: 0, type: "fit" });
  const [failed, setFailed] = useState<Partial<Record<R, string>>>({});
  // client-only component (loaded with ssr:false) — safe to probe WebGL2 once on mount
  const [webgl2] = useState(() => supportsWebGL2());

  const filtered = useMemo(() => applyFilters(items, filters), [items, filters]);
  const counts = useMemo(() => facetCounts(items, filters), [items, filters]);
  const selected = filtered.find((i) => i.id === selectedId) ?? null;
  const locations = useMemo(() => {
    const m = new Map<string, string>();
    items.forEach((i) => m.set(i.locationId || i.locality, i.location || i.locality));
    return [...m.entries()].filter(([k]) => k).sort((a, b) => a[1].localeCompare(b[1]));
  }, [items]);
  const routes = useMemo(
    () =>
      geo.routes
        .filter((r) => ["n5", "m9", "ml1"].includes(r.id))
        .map((r) => {
          const st = routeStyle(r);
          return { id: r.id, lines: r.lines, color: r.id === "n5" ? LAYER_COLORS.gold : st.color, dashed: st.dashed };
        }),
    [geo]
  );

  /* ------------------------------ provider choice ------------------------------ */
  const gWanted = googleCfg.maps && surface.provider !== "maplibre" && (surface.provider === "google" || settings.maps.provider === "google");
  const g2dOk = gWanted && status !== "failed" && !failed.g2d && usable("g2d");
  const g3dOk = gWanted && status !== "failed" && !failed.g3d && webgl2 && usable("g3d");
  const renderer: R = mode === "architectural" ? "ml" : mode === "3d" ? (g3dOk ? "g3d" : "ml") : g2dOk ? "g2d" : "ml";
  const terrainOk = usable("mlTerrain");
  const note =
    renderer !== "ml" || mode === "architectural" || !gWanted
      ? undefined
      : mode === "3d"
        ? terrainOk
          ? "Open-data 3D terrain shown (Google 3D unavailable)"
          : "2D map shown (3D unavailable)"
        : "Open-data satellite shown (Google Maps unavailable)";

  // renderers created so far stay mounted (hidden) so toggling 3D ↔ 2D never re-creates a billable map;
  // nothing is created before it is actually shown.
  const [mounted, setMounted] = useState<R[]>([]);
  const [introOwner] = useState<R>(renderer);
  if (!mounted.includes(renderer)) setMounted((m) => (m.includes(renderer) ? m : [...m.filter((x) => !failed[x]), renderer]));

  const onFail = useCallback(
    (r: R) => (reason: string) =>
      setFailed((f) => {
        if (f[r]) return f;
        setMounted((m) => m.filter((x) => x !== r));
        return { ...f, [r]: reason };
      }),
    []
  );
  const failG3 = useMemo(() => onFail("g3d"), [onFail]);
  const failG2 = useMemo(() => onFail("g2d"), [onFail]);
  const failML = useMemo(() => onFail("ml"), [onFail]);
  // the featured property (Admin → Land Explorer → Settings) opens once, after the intro
  const autoOpened = useRef(false);
  const onReady = useCallback(() => {
    if (autoOpened.current) return;
    autoOpened.current = true;
    const f = cfg.featuredId ? items.find((i) => i.id === cfg.featuredId || i.slug === cfg.featuredId) : null;
    if (f) setSelectedId(f.id);
  }, [cfg.featuredId, items]);

  const run = (type: Cmd["type"]) => setCmd((c) => ({ seq: c.seq + 1, type }));
  const select = (id: string | null) => setSelectedId(id);
  const fullscreen = () => {
    const el = wrap.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  };
  const dir = selected ? `https://www.google.com/maps/dir/?api=1&destination=${selected.lat.toFixed(6)},${selected.lng.toFixed(6)}` : null;

  if (surface.provider === "off" || !cfg.visible) return null;

  const common: Omit<RendererProps, "onFail" | "intro"> = {
    items: filtered,
    selected,
    onSelect: select,
    mode,
    showBoundaries,
    cfg,
    view,
    cmd,
    reduced,
    mobile,
    onReady,
    routes,
  };

  return (
    <div data-land-explorer data-items={items.length}>
      {cfg.showFilters && items.length > 0 && (
        <div className="mb-4 flex flex-col gap-3" role="group" aria-label="Filter properties">
          <div className="flex flex-wrap items-center gap-2">
            {CATS.map((c) => {
              const n = counts.category[c.id] ?? 0;
              return (
                <button key={c.id} type="button" className={chip(filters.category === c.id, n === 0 && c.id !== "all")} aria-pressed={filters.category === c.id} onClick={() => setFilters((f) => ({ ...f, category: c.id }))}>
                  {c.label} <span className="opacity-70">{n}</span>
                </button>
              );
            })}
            <span className="mx-1 hidden h-5 w-px bg-line sm:block" />
            {AVAIL.map((a) => (
              <button key={a} type="button" className={chip(filters.availability[a], !counts.availability[a])} aria-pressed={filters.availability[a]} onClick={() => setFilters((f) => ({ ...f, availability: { ...f.availability, [a]: !f.availability[a] } }))}>
                <span className="h-2 w-2 rounded-full" style={{ background: a === "available" ? "#B9A17C" : a === "under-offer" ? "#7F93A8" : "#6B7280" }} />
                {availabilityLabel[a]} <span className="opacity-70">{counts.availability[a] ?? 0}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 text-[11px]">
            <Select label="Location" value={filters.location} onChange={(v) => setFilters((f) => ({ ...f, location: v }))} options={[["", `All locations (${counts.location[""] ?? 0})`], ...locations.map(([k, name]) => [k, `${name} (${counts.location[k] ?? 0})`] as [string, string])]} />
            <Select label="Sale or rent" value={filters.kind} onChange={(v) => setFilters((f) => ({ ...f, kind: v as ExplorerFilters["kind"] }))} options={[["all", `Sale & rent (${counts.kind.all ?? 0})`], ["sale", `For sale (${counts.kind.sale ?? 0})`], ["rent", `For rent (${counts.kind.rent ?? 0})`]]} />
            <Select label="Land area" value={filters.area} onChange={(v) => setFilters((f) => ({ ...f, area: v as ExplorerFilters["area"] }))} options={AREA_BANDS.map((b) => [b.id, `${b.label} (${counts.area[b.id] ?? 0})`] as [string, string])} />
            {JSON.stringify(filters) !== JSON.stringify(DEFAULT_FILTERS) && (
              <button type="button" className="t-label px-2 !text-[9px] text-gold hover:text-bone" onClick={() => setFilters(DEFAULT_FILTERS)}>
                Clear filters
              </button>
            )}
          </div>
        </div>
      )}

      <div ref={wrap} className="relative overflow-hidden border hairline bg-ink" style={{ height }} data-renderer-active={renderer} data-mode={mode}>
        {mounted.map((r) => {
          const props = { ...common, intro: introOwner === r };
          return (
            <div key={r} className={`absolute inset-0 ${r === renderer ? "" : "invisible"}`} aria-hidden={r !== renderer}>
              {r === "g3d" ? <G3D {...props} onFail={failG3} /> : r === "g2d" ? <G2D {...props} mode={mode === "3d" ? "hybrid" : mode} onFail={failG2} /> : <ML {...props} note={r === renderer ? note : undefined} onFail={failML} />}
            </div>
          );
        })}

        {/* toolbar */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-wrap items-start justify-end gap-2 p-2 pr-2 md:p-4">
          <div className="pointer-events-auto flex max-w-full gap-1 overflow-x-auto overscroll-x-contain border hairline bg-ink/85 p-1 backdrop-blur [scrollbar-width:none] md:flex-wrap md:justify-end md:overflow-visible [&>button]:shrink-0" role="toolbar" aria-label="Map controls">
            {(
              [
                ["3d", "3D"],
                ["hybrid", "Hybrid"],
                ["satellite", "Satellite"],
                ["roadmap", "Street"],
                ["architectural", "Architectural"],
              ] as [ExplorerMode, string][]
            ).map(([id, label]) => (
              <button key={id} type="button" className={tb(mode === id)} aria-pressed={mode === id} onClick={() => setMode(id)}>
                {label}
              </button>
            ))}
            <span className="mx-0.5 w-px shrink-0 bg-line" />
            <button type="button" className={tb()} onClick={() => run("top")} aria-label="Top-down view">
              Top
            </button>
            <button type="button" className={tb()} onClick={() => run("zoomIn")} aria-label="Zoom in">
              +
            </button>
            <button type="button" className={tb()} onClick={() => run("zoomOut")} aria-label="Zoom out">
              −
            </button>
            <button type="button" className={tb(showBoundaries)} aria-pressed={showBoundaries} onClick={() => setShowBoundaries((v) => !v)} aria-label="Toggle boundaries">
              Boundary
            </button>
            <button type="button" className={tb()} onClick={() => run("region")} aria-label="Regional view">
              Region
            </button>
            <button
              type="button"
              className={tb()}
              onClick={() => {
                setSelectedId(null);
                run("reset");
              }}
              aria-label="Reset view to all properties"
            >
              Reset
            </button>
            <button type="button" className={tb()} onClick={fullscreen} aria-label="Fullscreen">
              ⛶
            </button>
            {dir ? (
              <a href={dir} target="_blank" rel="noopener noreferrer" className="t-label inline-flex min-h-9 items-center px-2.5 !text-[9px] text-gold hover:text-bone">
                Directions
              </a>
            ) : (
              <span className="t-label inline-flex min-h-9 items-center px-2.5 !text-[9px] text-bone/35" title="Select a property for directions">
                Directions
              </span>
            )}
            <button type="button" className={tb()} onClick={() => run("top")} aria-label="Compass — reset to north">
              <span aria-hidden>N↑</span>
            </button>
          </div>
        </div>

        {/* property selector */}
        {items.length > 0 && (
          <label className="pointer-events-auto absolute bottom-10 left-3 z-20 md:bottom-12 md:left-4">
            <span className="sr-only">Select a property</span>
            <select aria-label="Select a property" value={selected?.id ?? ""} onChange={(e) => select(e.target.value || null)} className="min-h-9 max-w-[70vw] border hairline bg-ink/85 px-2 text-[11px] text-bone backdrop-blur md:max-w-xs">
              <option value="">Select a property…</option>
              {filtered.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} — {i.location || i.locality}
                </option>
              ))}
            </select>
          </label>
        )}

        {items.length === 0 && (
          <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center bg-ink/30 p-6 text-center">
            <div className="pointer-events-auto border hairline bg-ink/90 p-6 backdrop-blur md:p-8">
              <p className="font-display text-xl font-light md:text-2xl">New land opportunities coming soon.</p>
              <p className="mt-2 text-sm text-mist">Tell us what you are looking for and we will contact you first.</p>
              <Link href="/contact?type=land-purchase" className="t-label mt-5 inline-flex min-h-10 items-center rounded-full bg-gold px-5 !text-[10px] text-ink hover:bg-bone">
                Enquire now
              </Link>
            </div>
          </div>
        )}
        {items.length > 0 && filtered.length === 0 && (
          <div className="pointer-events-none absolute inset-x-0 top-16 z-20 flex justify-center">
            <p className="pointer-events-auto rounded-full border hairline bg-ink/90 px-4 py-2 text-xs text-mist">
              No properties match these filters.{" "}
              <button type="button" className="text-gold underline" onClick={() => setFilters(DEFAULT_FILTERS)}>
                Clear filters
              </button>
            </p>
          </div>
        )}

        <ExplorerPanel it={selected} cfg={cfg} onClose={() => select(null)} />
      </div>

      {cfg.showList && filtered.length > 0 && (
        <ul className="no-scrollbar mt-4 flex snap-x gap-3 overflow-x-auto pb-2" aria-label="Properties on the map" data-lenis-prevent>
          {filtered.map((i) => (
            <li key={i.id} className="w-[240px] shrink-0 snap-start">
              <button
                type="button"
                onClick={() => {
                  select(i.id);
                  wrap.current?.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
                }}
                aria-pressed={selected?.id === i.id}
                className={`flex w-full gap-3 border p-2 text-left transition-colors ${selected?.id === i.id ? "border-gold bg-ink-2" : "hairline hover:border-gold/60"}`}
              >
                {i.image && <img src={i.image} alt="" className="h-16 w-16 shrink-0 object-cover" loading="lazy" />}
                <span className="min-w-0">
                  <span className="t-label block !text-[8.5px] text-gold">
                    {i.categoryLabel}
                    {i.isDemo ? " · Demo" : ""}
                  </span>
                  <span className="mt-0.5 block truncate text-sm">{i.name}</span>
                  <span className="block truncate text-[11px] text-mist">
                    {i.areaLabel} · {formatPrice(i.price)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <label className="inline-flex items-center gap-2">
      <span className="t-label !text-[9px] text-mist">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="min-h-9 border hairline bg-ink px-2 text-[11px] text-bone">
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}
