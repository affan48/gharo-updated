"use client";
import { getMaplibre, withTileFallback } from "@/lib/maplibre";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { kindLabel } from "@/data/locations";
import { usePrimaryLocation, useSiteData } from "@/components/layout/SiteData";
import { useGeoLayers } from "./useGeoLayers";
import type { Property, PropertyCategory } from "@/data/types";
import { categoryLabel, formatAcres, formatPrice } from "@/lib/format";
import { formatCoord, haversineKm } from "@/lib/geo";
import { corridor } from "@/data/geo";
import { ARCH_LAYERS, ATTRIBUTION, HOME_VIEW, REGION_BOUNDS, baseStyle, parcelsGeoJSON, roadsFC, zonesFC } from "./mapStyle";
import type * as ML from "maplibre-gl";

const maplibregl = getMaplibre();

type BaseMode = "dark" | "satellite" | "terrain";
type LayerKey = "roads" | "industrial" | "port" | "wind" | "heritage" | "properties";
type Selection = { type: "location"; id: string } | { type: "property"; slug: string } | null;

const LAYER_LABEL: Record<LayerKey, string> = {
  roads: "Road network",
  industrial: "Industrial zones",
  port: "Port connectivity",
  wind: "Wind energy",
  heritage: "Heritage",
  properties: "Available properties",
};

const CATS: PropertyCategory[] = ["industrial", "commercial", "residential", "agricultural", "investment"];

export default function InteractiveMap({ properties }: { properties: Property[] }) {
  const { locations } = useSiteData();
  const brandLocation = usePrimaryLocation();
  const geo = useGeoLayers();
  const getLocation = (id: string) => locations.find((l) => l.id === id);
  const box = useRef<HTMLDivElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<ML.Map | null>(null);
  const markers = useRef<{ locs: ML.Marker[]; props: Map<string, ML.Marker> }>({ locs: [], props: new Map() });
  const [ready, setReady] = useState(false);
  const geoRef = useRef(geo);
  const dataRef = useRef({ locations, properties });
  const [base, setBase] = useState<BaseMode>("dark");
  const [layers, setLayers] = useState<Record<LayerKey, boolean>>({ roads: true, industrial: true, port: true, wind: true, heritage: true, properties: true });
  const [cats, setCats] = useState<PropertyCategory[]>(CATS);
  const [sel, setSel] = useState<Selection>(null);
  const [panelOpen, setPanelOpen] = useState(() => typeof window === "undefined" || window.innerWidth >= 768);
  const [query, setQuery] = useState("");
  const [full, setFull] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /* ---------------------------- init ---------------------------- */
  useEffect(() => {
    if (!container.current) return;
    let m: ML.Map;
    try {
      m = withTileFallback(new maplibregl.Map({
        container: container.current,
        style: baseStyle(),
        center: HOME_VIEW.center,
        zoom: HOME_VIEW.zoom,
        pitch: HOME_VIEW.pitch,
        bearing: HOME_VIEW.bearing,
        maxBounds: [
          [65.8, 23.4],
          [69.2, 25.9],
        ],
        maxPitch: 70,
        attributionControl: false,
        // touch: two-finger pan so the map never traps page scrolling
        cooperativeGestures: typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches,
      }));
    } catch {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- WebGL failure is only known at runtime
      setError("Interactive map requires WebGL, which is unavailable on this device.");
      return;
    }
    map.current = m;
    m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "bottom-right");
    m.addControl(new maplibregl.ScaleControl({ unit: "metric" }), "bottom-right");
    m.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: ATTRIBUTION }), "bottom-right");

    m.on("load", () => {
      m.addSource("zones", { type: "geojson", data: zonesFC(geoRef.current) });
      m.addSource("roads", { type: "geojson", data: roadsFC(geoRef.current), lineMetrics: true });
      m.addSource("corridor", {
        type: "geojson",
        lineMetrics: true,
        data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: corridor.path } },
      });
      m.addSource("parcels", { type: "geojson", data: parcelsGeoJSON(dataRef.current.properties) });

      const zoneColor = ["match", ["get", "kind"], "port", "#EAE8E1", "wind", "#B9A17C", "heritage", "#C9B48F", "#94A3B8"] as unknown as string;
      m.addLayer({ id: "zones-fill", type: "fill", source: "zones", paint: { "fill-color": zoneColor, "fill-opacity": 0.12 } });
      m.addLayer({
        id: "zones-line",
        type: "line",
        source: "zones",
        paint: { "line-color": zoneColor, "line-width": 1.2, "line-opacity": 0.85 },
      });
      m.addLayer({
        id: "roads-m9",
        type: "line",
        source: "roads",
        filter: ["==", ["get", "id"], "m9"],
        paint: { "line-color": "#94A3B8", "line-width": ["interpolate", ["linear"], ["zoom"], 8, 1, 13, 3], "line-opacity": 0.75 },
      });
      m.addLayer({
        id: "roads-n5",
        type: "line",
        source: "roads",
        filter: ["==", ["get", "id"], "n5"],
        paint: { "line-color": "#EAE8E1", "line-width": ["interpolate", ["linear"], ["zoom"], 8, 1.2, 13, 3.5], "line-opacity": 0.55 },
      });
      // Planned alignments — dashed style reserved; dataset intentionally empty until verified.
      m.addLayer({
        id: "corridor-glow",
        type: "line",
        source: "corridor",
        layout: { "line-cap": "round" },
        paint: { "line-color": "#B9A17C", "line-width": ["interpolate", ["linear"], ["zoom"], 8, 2, 13, 6], "line-opacity": 0.9 },
      });
      m.addLayer({
        id: "corridor-pulse",
        type: "line",
        source: "corridor",
        layout: { "line-cap": "round" },
        paint: { "line-width": ["interpolate", ["linear"], ["zoom"], 8, 3, 13, 8], "line-gradient": ["interpolate", ["linear"], ["line-progress"], 0, "rgba(0,0,0,0)", 1, "rgba(0,0,0,0)"] },
      });
      m.addLayer({
        id: "parcels-fill",
        type: "fill",
        source: "parcels",
        minzoom: 12,
        paint: { "fill-color": "#B9A17C", "fill-opacity": 0.15 },
      });
      m.addLayer({
        id: "parcels-line",
        type: "line",
        source: "parcels",
        minzoom: 12,
        paint: { "line-color": "#B9A17C", "line-width": 1.5, "line-dasharray": [2, 1.5] },
      });

      m.on("click", "zones-fill", (e) => {
        const f = e.features?.[0];
        if (!f) return;
        new maplibregl.Popup({ closeButton: false, offset: 8 })
          .setLngLat(e.lngLat)
          .setHTML(
            `<p style="font:500 10px var(--font-space-grotesk);letter-spacing:.16em;text-transform:uppercase;color:#B9A17C">${f.properties.kind}</p><p style="margin-top:4px">${f.properties.name}</p><a href="${f.properties.osm}" target="_blank" rel="noopener" style="font-size:11px;color:#94A3B8;text-decoration:underline">OpenStreetMap source</a>`
          )
          .addTo(m);
      });
      m.on("mouseenter", "zones-fill", () => (m.getCanvas().style.cursor = "pointer"));
      m.on("mouseleave", "zones-fill", () => (m.getCanvas().style.cursor = ""));

      // Location markers (accessible HTML buttons)
      const { locations, properties } = dataRef.current;
      markers.current.locs = locations.map((l) => {
        const el = document.createElement("button");
        el.type = "button";
        el.className = "gp-marker";
        el.dataset.kind = l.kind;
        el.dataset.id = l.id;
        if (l.isBrand) el.dataset.brand = "1";
        if (l.status === "planned") el.dataset.planned = "1";
        el.setAttribute("aria-label", `${l.name} — ${kindLabel[l.kind]}`);
        el.innerHTML = `<span class="gp-marker-dot"></span><span class="gp-marker-label">${l.short ?? l.name}</span>`;
        el.addEventListener("click", (ev) => {
          ev.stopPropagation();
          setSel({ type: "location", id: l.id });
          setPanelOpen(true);
        });
        // approximate/planned markers sharing a locality sit just below it so labels never overlap
        const offset: [number, number] = l.status === "planned" ? [-5, 16] : [-5, 0];
        return new maplibregl.Marker({ element: el, anchor: "left", offset }).setLngLat([l.lng, l.lat]).addTo(m);
      });

      // Property markers
      properties.forEach((p) => {
        const el = document.createElement("button");
        el.type = "button";
        el.className = "gp-prop";
        el.dataset.status = p.availability;
        el.setAttribute("aria-label", `${p.title} (${p.isDemo ? "demonstration listing" : "listing"})`);
        el.innerHTML = `<span></span>`;
        el.addEventListener("click", (ev) => {
          ev.stopPropagation();
          setSel({ type: "property", slug: p.slug });
          setPanelOpen(true);
        });
        markers.current.props.set(p.slug, new maplibregl.Marker({ element: el }).setLngLat([p.lng, p.lat]).addTo(m));
      });

      setReady(true);
    });

    // Animated light pulse travelling along the corridor
    let raf = 0;
    const animate = (t: number) => {
      if (m.getLayer("corridor-pulse")) {
        const p = ((t / 9000) % 1) * 1.1 - 0.05;
        const b = Math.min(0.9997, Math.max(0.0002, p));
        const a = b - 0.05;
        const c = b + 0.05;
        m.setPaintProperty("corridor-pulse", "line-gradient", [
          "interpolate", ["linear"], ["line-progress"],
          0, "rgba(243,230,204,0)",
          ...(a > 0.0001 ? [a, "rgba(243,230,204,0)"] : []),
          b, "rgba(243,230,204,0.95)",
          ...(c < 0.9998 ? [c, "rgba(243,230,204,0)"] : []),
          1, "rgba(243,230,204,0)",
        ] as unknown as ML.ExpressionSpecification);
      }
      raf = requestAnimationFrame(animate);
    };
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) raf = requestAnimationFrame(animate);

    const ro = new ResizeObserver(() => m.resize());
    ro.observe(container.current);
    const mk = markers.current;
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      mk.locs.forEach((x) => x.remove());
      mk.props.forEach((x) => x.remove());
      m.remove();
      map.current = null;
    };
  }, []);

  // admin-managed routes/zones arrive after first paint
  useEffect(() => {
    geoRef.current = geo;
    const m = map.current;
    if (!m || !ready) return;
    (m.getSource("roads") as ML.GeoJSONSource | undefined)?.setData(roadsFC(geo));
    (m.getSource("zones") as ML.GeoJSONSource | undefined)?.setData(zonesFC(geo));
  }, [geo, ready]);

  /* --------------------------- base mode --------------------------- */
  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    ARCH_LAYERS.forEach((id) => m.setLayoutProperty(id, "visibility", base === "satellite" ? "none" : "visible"));
    m.setLayoutProperty("base-satellite", "visibility", base === "satellite" ? "visible" : "none");
    m.setLayoutProperty("hillshade", "visibility", base === "terrain" ? "visible" : "none");
    if (base === "terrain") {
      m.setTerrain({ source: "dem", exaggeration: 6 });
      m.easeTo({ pitch: 62, duration: 1400 });
    } else {
      m.setTerrain(null);
    }
  }, [base, ready]);

  /* ---------------------------- layers ---------------------------- */
  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    const vis = (on: boolean) => (on ? "visible" : "none");
    ["roads-m9", "roads-n5", "corridor-glow", "corridor-pulse"].forEach((id) => m.setLayoutProperty(id, "visibility", vis(layers.roads)));
    const kinds = (["industrial", "port", "wind", "heritage"] as const).filter((k) => layers[k]);
    const f: ML.FilterSpecification = ["in", ["get", "kind"], ["literal", kinds]];
    m.setFilter("zones-fill", f);
    m.setFilter("zones-line", f);
    m.setLayoutProperty("parcels-fill", "visibility", vis(layers.properties));
    m.setLayoutProperty("parcels-line", "visibility", vis(layers.properties));
    markers.current.locs.forEach((mk) => {
      const kind = (mk.getElement() as HTMLElement).dataset.kind;
      const hide = (kind === "industrial" && !layers.industrial) || (kind === "port" && !layers.port) || (kind === "energy" && !layers.wind) || (kind === "heritage" && !layers.heritage);
      mk.getElement().style.display = hide ? "none" : "";
    });
    properties.forEach((p) => {
      const mk = markers.current.props.get(p.slug);
      if (mk) mk.getElement().style.display = layers.properties && cats.includes(p.category) ? "" : "none";
    });
  }, [layers, cats, ready, properties]);

  /* --------------------------- selection --------------------------- */
  useEffect(() => {
    const m = map.current;
    if (!m || !sel) return;
    const target =
      sel.type === "location" ? locations.find((l) => l.id === sel.id) : properties.find((p) => p.slug === sel.slug);
    if (!target) return;
    m.flyTo({ center: [target.lng, target.lat], zoom: sel.type === "property" ? 13.2 : 11.5, duration: 1800, essential: true, padding: { left: panelOpen && window.innerWidth > 768 ? 360 : 0, top: 0, right: 0, bottom: 0 } });
    markers.current.locs.forEach((mk) => mk.getElement().classList.toggle("is-active", sel.type === "location" && mk.getElement().dataset.id === sel.id));
  }, [sel, panelOpen, locations, properties]);

  const reset = useCallback(() => {
    setSel(null);
    map.current?.flyTo({ ...HOME_VIEW, pitch: base === "terrain" ? 62 : HOME_VIEW.pitch, duration: 1600 });
  }, [base]);

  const fitRegion = () => map.current?.fitBounds(REGION_BOUNDS, { padding: 40, duration: 1600 });

  /* --------------------------- fullscreen --------------------------- */
  const toggleFull = async () => {
    const el = box.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      try {
        await el.requestFullscreen();
      } catch {
        setFull((f) => !f); // CSS fallback (iOS)
        return;
      }
    } else await document.exitFullscreen();
  };
  useEffect(() => {
    const h = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", h);
    return () => document.removeEventListener("fullscreenchange", h);
  }, []);
  useEffect(() => {
    const id = window.setTimeout(() => map.current?.resize(), 50);
    return () => window.clearTimeout(id);
  }, [full]);

  /* ----------------------------- search ----------------------------- */
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const locs = locations.filter((l) => l.name.toLowerCase().includes(q)).map((l) => ({ key: l.id, label: l.name, sub: kindLabel[l.kind], sel: { type: "location", id: l.id } as Selection }));
    const props = properties
      .filter((p) => (p.title + " " + p.locality).toLowerCase().includes(q))
      .map((p) => ({ key: p.slug, label: p.title, sub: `${categoryLabel[p.category]} · Demo`, sel: { type: "property", slug: p.slug } as Selection }));
    return [...locs, ...props].slice(0, 7);
  }, [query, locations, properties]);

  const selLoc = sel?.type === "location" ? getLocation(sel.id) : null;
  const selProp: Property | undefined = sel?.type === "property" ? properties.find((p) => p.slug === sel.slug) : undefined;

  return (
    <div ref={box} className={`relative overflow-hidden border hairline bg-ink ${full ? "fixed inset-0 z-[140] h-[100svh]" : "h-[82svh] min-h-[560px]"}`}>
      <div className="absolute inset-0">
        <div ref={container} className="h-full w-full" aria-label="Interactive map of the Karachi–Thatta corridor" role="region" />
      </div>
      {error && <div className="absolute inset-0 flex items-center justify-center p-8 text-center text-mist">{error}</div>}

      {/* Toolbar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start gap-2 p-3 md:p-4">
        <div className="pointer-events-auto relative w-full max-w-xs">
          <label htmlFor="map-search" className="sr-only">
            Search locations and properties
          </label>
          <input
            id="map-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && results[0]) {
                setSel(results[0].sel);
                setQuery("");
                setPanelOpen(true);
              }
            }}
            placeholder="Search Gharo, Port Qasim, Thatta…"
            className="h-11 w-full border hairline bg-ink/90 px-4 text-sm text-bone placeholder:text-mist/60 backdrop-blur focus:border-gold focus:outline-none"
            autoComplete="off"
          />
          {results.length > 0 && (
            <ul className="absolute inset-x-0 top-12 z-10 border hairline bg-ink/95 backdrop-blur" role="listbox">
              {results.map((r) => (
                <li key={r.key}>
                  <button
                    className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm hover:bg-surface"
                    onClick={() => {
                      setSel(r.sel);
                      setQuery("");
                      setPanelOpen(true);
                    }}
                  >
                    <span>{r.label}</span>
                    <span className="t-label !text-[9px] text-mist">{r.sub}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="pointer-events-auto flex border hairline bg-ink/90 p-1 backdrop-blur" role="radiogroup" aria-label="Map view">
          {(["dark", "satellite", "terrain"] as BaseMode[]).map((b) => (
            <button
              key={b}
              role="radio"
              aria-checked={base === b}
              onClick={() => setBase(b)}
              className={`t-label px-3 py-2 !text-[9px] ${base === b ? "bg-bone text-ink" : "text-bone hover:text-gold"}`}
            >
              {b === "dark" ? "Architectural" : b === "satellite" ? "Satellite" : "3D Terrain"}
            </button>
          ))}
        </div>
        <div className="pointer-events-auto ml-auto flex gap-1 border hairline bg-ink/90 p-1 backdrop-blur">
          <button onClick={reset} className="t-label px-3 py-2 !text-[9px] text-bone hover:text-gold">
            Reset view
          </button>
          <button onClick={fitRegion} className="t-label hidden px-3 py-2 !text-[9px] text-bone hover:text-gold sm:block">
            Region
          </button>
          <button onClick={toggleFull} className="t-label px-3 py-2 !text-[9px] text-bone hover:text-gold" aria-pressed={full}>
            {full ? "Exit full screen" : "Full screen"}
          </button>
        </div>
      </div>

      {/* Info / layers panel */}
      <div className="pointer-events-none absolute bottom-3 left-3 top-[68px] flex w-[min(340px,calc(100%-24px))] flex-col md:bottom-4 md:left-4 md:top-[76px]">
        <button
          onClick={() => setPanelOpen((o) => !o)}
          className="t-label pointer-events-auto mb-2 self-start border hairline bg-ink/90 px-3 py-2 !text-[9px] text-bone backdrop-blur hover:text-gold"
          aria-expanded={panelOpen}
          aria-controls="map-panel"
        >
          {panelOpen ? "Hide panel ←" : "Layers & details →"}
        </button>
        <AnimatePresence>
          {panelOpen && (
            <motion.div
              id="map-panel"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="no-scrollbar pointer-events-auto max-h-full overflow-y-auto border hairline bg-ink/90 backdrop-blur-md"
              data-lenis-prevent
            >
              {selLoc && (
                <div className="border-b hairline p-5">
                  <div className="flex items-start justify-between">
                    <p className="t-label text-gold">{kindLabel[selLoc.kind]}</p>
                    <button className="t-label text-mist hover:text-bone" onClick={() => setSel(null)} aria-label="Clear selection">
                      ✕
                    </button>
                  </div>
                  <h3 className="mt-2 font-display text-3xl font-light tracking-[-0.03em]">{selLoc.name}</h3>
                  <p className="t-coord mt-2 text-mist">{formatCoord(selLoc.lng, selLoc.lat)}</p>
                  <p className="mt-3 text-sm text-bone/85">{selLoc.summary}</p>
                  <ul className="mt-3 space-y-1 text-[13px] text-mist">
                    {selLoc.facts.map((f) => (
                      <li key={f}>— {f}</li>
                    ))}
                  </ul>
                  {selLoc.id !== brandLocation.id && (
                    <dl className="mt-4 space-y-2 border-t hairline pt-3 text-xs">
                      {selLoc.roadDistanceKm != null && (
                        <div className="flex justify-between gap-3">
                          <dt className="text-mist">Road from {brandLocation.name}</dt>
                          <dd>≈ {selLoc.roadDistanceKm} km</dd>
                        </div>
                      )}
                      {selLoc.area && (
                        <div className="flex justify-between gap-3">
                          <dt className="text-mist">{selLoc.area.scope === "project" ? "Project allocation" : selLoc.area.scope === "administrative" ? "Administrative area" : "Facility area"}</dt>
                          <dd>
                            {selLoc.area.value.toLocaleString("en-PK")} {selLoc.area.unit === "sq_km" ? "km²" : selLoc.area.unit}
                          </dd>
                        </div>
                      )}
                      <div className="flex justify-between gap-3">
                        <dt className="text-mist">Straight-line from {brandLocation.name}</dt>
                        <dd>≈ {haversineKm([brandLocation.lng, brandLocation.lat], [selLoc.lng, selLoc.lat]).toFixed(1)} km</dd>
                      </div>
                    </dl>
                  )}
                  <p className="mt-3 text-[11px] text-mist">
                    {selLoc.status === "planned" ? "Planned · " : selLoc.status === "under-construction" ? "Under development · " : "Existing · "}
                    {selLoc.precision === "approximate" ? "approximate position · " : ""}
                    <a href={selLoc.source.url} target="_blank" rel="noopener noreferrer" className="underline">
                      {selLoc.source.name}
                    </a>{" "}
                    · checked {selLoc.verifiedOn}
                  </p>
                </div>
              )}
              {selProp && (
                <div className="border-b hairline p-5">
                  <div className="flex items-start justify-between">
                    <p className="t-label text-gold">{categoryLabel[selProp.category]}</p>
                    <button className="t-label text-mist hover:text-bone" onClick={() => setSel(null)} aria-label="Clear selection">
                      ✕
                    </button>
                  </div>
                  <h3 className="mt-2 font-display text-2xl font-light">{selProp.title}</h3>
                  {selProp.isDemo && <p className="t-label mt-2 !text-[9px] text-gold">Demonstration listing</p>}
                  <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                    <dt className="text-mist">Area</dt>
                    <dd>{formatAcres(selProp.areaAcres)}</dd>
                    <dt className="text-mist">Price</dt>
                    <dd>{formatPrice(selProp.price)}</dd>
                    <dt className="text-mist">Locality</dt>
                    <dd>{selProp.locality}</dd>
                  </dl>
                  <Link href={`/properties/${selProp.slug}`} className="t-label mt-4 inline-block text-bone underline-offset-4 hover:text-gold hover:underline">
                    View property details →
                  </Link>
                </div>
              )}

              <div className="p-5">
                <p className="t-label mb-3 text-mist">Layers</p>
                <ul className="space-y-2">
                  {(Object.keys(LAYER_LABEL) as LayerKey[]).map((k) => (
                    <li key={k}>
                      <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
                        <span>{LAYER_LABEL[k]}</span>
                        <input
                          type="checkbox"
                          checked={layers[k]}
                          onChange={(e) => setLayers((l) => ({ ...l, [k]: e.target.checked }))}
                          className="h-4 w-4 accent-[#B9A17C]"
                        />
                      </label>
                    </li>
                  ))}
                </ul>
                <p className="t-label mb-3 mt-6 text-mist">Property categories</p>
                <div className="flex flex-wrap gap-2">
                  {CATS.map((c) => {
                    const on = cats.includes(c);
                    return (
                      <button
                        key={c}
                        onClick={() => setCats((cs) => (on ? cs.filter((x) => x !== c) : [...cs, c]))}
                        aria-pressed={on}
                        className={`t-label rounded-full border px-3 py-1.5 !text-[9px] ${on ? "border-gold text-gold" : "border-line text-mist"}`}
                      >
                        {categoryLabel[c].replace(" Land", "")}
                      </button>
                    );
                  })}
                </div>

                <p className="t-label mb-3 mt-6 text-mist">Legend</p>
                <ul className="space-y-2 text-[12px] text-bone/80">
                  <li className="flex items-center gap-3"><span className="h-[3px] w-7 bg-gold" /> N-5 corridor (existing, OSM)</li>
                  <li className="flex items-center gap-3"><span className="h-[2px] w-7 bg-mist" /> M-9 motorway (existing, OSM)</li>
                  <li className="flex items-center gap-3"><span className="w-7 border-t-2 border-dashed border-gold" /> Planned alignment — none shown until verified</li>
                  <li className="flex items-center gap-3"><span className="h-3 w-3 border border-mist bg-mist/20" /> Industrial zone</li>
                  <li className="flex items-center gap-3"><span className="h-3 w-3 border border-bone bg-bone/20" /> Port / terminal</li>
                  <li className="flex items-center gap-3"><span className="h-3 w-3 border border-gold bg-gold/20" /> Wind energy</li>
                  <li className="flex items-center gap-3"><span className="h-3 w-3 rotate-45 border border-gold bg-gold" /> Property (demonstration)</li>
                  <li className="flex items-center gap-3"><span className="h-3 w-3 rounded-full border border-dashed border-gold" /> Approximate / planned location</li>
                </ul>
                <p className="mt-5 text-[10px] leading-relaxed text-mist/70">
                  Distances are measured along OpenStreetMap N-5 geometry or as straight lines, as labelled. Parcel outlines are illustrative.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
