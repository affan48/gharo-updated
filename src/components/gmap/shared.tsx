/// <reference types="google.maps" />
"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { directionsUrl, loadGoogle, MAP_ID, openInMapsUrl, supportsWebGL2 } from "@/lib/google/maps";

export type Mode2D = "hybrid" | "satellite" | "roadmap";
export type AnyMode = Mode2D | "3d";

/**
 * Creates ONE Google 2D map per mounted container and keeps it for the component's lifetime
 * (filters, selection and mode changes update the existing instance — never re-create it).
 */
export function useGoogleMap2D(ref: React.RefObject<HTMLDivElement | null>, init: { center: google.maps.LatLngLiteral; zoom: number; mode: Mode2D; gesture?: "cooperative" | "greedy" }, enabled = true) {
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [failed, setFailed] = useState(false);
  const first = useRef(init);
  useEffect(() => {
    if (!enabled) return; // each map load is billable — create only when actually shown
    let cancelled = false;
    let m: google.maps.Map | null = null;
    (async () => {
      const [maps, marker] = await Promise.all([loadGoogle("maps"), loadGoogle("marker")]);
      if (cancelled) return;
      if (!maps || !marker || !ref.current) return setFailed(true);
      const i = first.current;
      m = new maps.Map(ref.current, {
        center: i.center,
        zoom: i.zoom,
        mapId: MAP_ID,
        mapTypeId: i.mode,
        gestureHandling: i.gesture ?? "cooperative", // page keeps scrolling; ctrl/two-finger to move the map
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: true,
        rotateControl: true,
        cameraControl: true,
        clickableIcons: false,
        tilt: 0,
        heading: 0,
      });
      setMap(m);
    })();
    return () => {
      cancelled = true;
      if (m) google.maps.event.clearInstanceListeners(m);
    };
  }, [ref, enabled]);
  return { map, failed };
}

/** Creates ONE Google 3D map (Map3DElement) inside the container. Requires WebGL2. */
export function useGoogleMap3D(ref: React.RefObject<HTMLDivElement | null>, init: { center: google.maps.LatLngLiteral; range: number; tilt: number; heading: number; mode: "HYBRID" | "SATELLITE" | "ROADMAP" }, enabled = true) {
  const [map3d, setMap3d] = useState<google.maps.maps3d.Map3DElement | null>(null);
  const [failed, setFailed] = useState(false);
  const first = useRef(init);
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let el: google.maps.maps3d.Map3DElement | null = null;
    (async () => {
      if (!supportsWebGL2()) return setFailed(true);
      const lib = await loadGoogle("maps3d");
      if (cancelled) return;
      if (!lib || !ref.current) return setFailed(true);
      const i = first.current;
      el = new lib.Map3DElement({ center: { ...i.center, altitude: 0 }, range: i.range, tilt: i.tilt, heading: i.heading, mode: i.mode, gestureHandling: "COOPERATIVE" } as google.maps.maps3d.Map3DElementOptions);
      el.style.cssText = "display:block;width:100%;height:100%";
      el.addEventListener("gmp-error", () => setFailed(true));
      ref.current.append(el);
      setMap3d(el);
    })();
    return () => {
      cancelled = true;
      el?.stopCameraAnimation?.();
      el?.remove();
    };
  }, [ref, enabled]);
  return { map3d, failed };
}

/* ------------------------------ UI pieces ------------------------------ */

const btn = (on?: boolean) => `t-label min-h-9 px-2.5 py-2 !text-[9px] transition-colors ${on ? "bg-bone text-ink" : "text-bone hover:text-gold"}`;

export function ModeToolbar({ mode, onMode, modes, extra, className = "" }: { mode: string; onMode: (m: AnyMode | "architectural") => void; modes: { id: AnyMode | "architectural"; label: string }[]; extra?: ReactNode; className?: string }) {
  return (
    <div className={`pointer-events-auto flex max-w-full flex-wrap justify-end gap-1 border hairline bg-ink/85 p-1 backdrop-blur ${className}`} role="toolbar" aria-label="Map controls">
      {modes.map((m) => (
        <button key={m.id} type="button" onClick={() => onMode(m.id)} aria-pressed={mode === m.id} className={btn(mode === m.id)}>
          {m.label}
        </button>
      ))}
      {extra && <span className="mx-0.5 w-px bg-line" />}
      {extra}
    </div>
  );
}
export const ToolButton = ({ onClick, children, label, pressed }: { onClick: () => void; children: ReactNode; label?: string; pressed?: boolean }) => (
  <button type="button" onClick={onClick} aria-label={label} aria-pressed={pressed} className={btn(pressed)}>
    {children}
  </button>
);

/** Get Directions / Open in Google Maps / Copy / Share — official Google Maps URLs, no API calls. */
export function LocationActions({ lat, lng, label, compact = false, className = "" }: { lat: number; lng: number; label?: string; compact?: boolean; className?: string }) {
  const [msg, setMsg] = useState("");
  const dir = directionsUrl(lat, lng);
  const open = openInMapsUrl(lat, lng);
  if (!dir || !open) return null;
  const coords = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  const flash = (t: string) => {
    setMsg(t);
    window.setTimeout(() => setMsg(""), 2200);
  };
  const share = async () => {
    const data = { title: label ?? "Location", text: `${label ? label + " — " : ""}${coords}`, url: open };
    try {
      if (navigator.share) await navigator.share(data);
      else {
        await navigator.clipboard.writeText(open);
        flash("Link copied");
      }
    } catch {
      /* user cancelled */
    }
  };
  const cls = compact ? "t-label inline-flex min-h-10 items-center justify-center rounded-full border border-bone/25 px-3 !text-[9px] text-bone hover:border-gold hover:text-gold" : "t-label inline-flex min-h-11 items-center justify-center rounded-full border border-bone/25 px-4 !text-[10px] text-bone hover:border-gold hover:text-gold";
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <a href={dir} target="_blank" rel="noopener noreferrer" className={`${cls} !border-gold/60 !text-gold hover:!bg-gold hover:!text-ink`}>
        Get directions
      </a>
      <a href={open} target="_blank" rel="noopener noreferrer" className={cls}>
        Open in Google Maps
      </a>
      <button
        type="button"
        className={cls}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(coords);
            flash("Coordinates copied");
          } catch {
            flash(coords);
          }
        }}
      >
        Copy location
      </button>
      <button type="button" className={cls} onClick={share}>
        Share
      </button>
      <span role="status" aria-live="polite" className="text-[11px] text-gold">
        {msg}
      </span>
    </div>
  );
}

/** Brand-styled HTML marker content for Advanced Markers. */
export function markerEl(opts: { label?: string; kind?: "brand" | "location" | "property" | "plot"; status?: string; selected?: boolean }) {
  const el = document.createElement("div");
  el.className = `gm-mk gm-mk--${opts.kind ?? "location"}${opts.selected ? " is-selected" : ""}`;
  if (opts.status) el.dataset.status = opts.status;
  if (opts.kind === "plot") el.textContent = opts.label ?? "";
  else el.innerHTML = `<span class="gm-mk-dot"></span>${opts.label ? `<span class="gm-mk-label"></span>` : ""}`;
  if (opts.label && opts.kind !== "plot") (el.querySelector(".gm-mk-label") as HTMLElement).textContent = opts.label;
  return el;
}

export const STATUS_COLORS: Record<string, string> = { available: "#B9A17C", "under-offer": "#7F93A8", sold: "#6B7280" };

/** "Google imagery" note shown when the fallback is active, so a fallback is never presented as Google. */
export function FallbackNote({ reason }: { reason?: string }) {
  return (
    <p className="pointer-events-none absolute bottom-2 left-1/2 z-10 -translate-x-1/2 rounded-full bg-ink/80 px-3 py-1 text-[10px] text-mist" role="note">
      {reason ?? "Open-data map shown (Google Maps unavailable)"}
    </p>
  );
}

/** Brand-styled pin for 3D markers (navy + gold, optional glyph text) — replaces Google's default red pin. */
export async function brandPin(opts: { glyph?: string; gold?: boolean; scale?: number } = {}) {
  const lib = await loadGoogle("marker");
  if (!lib) return null;
  return new lib.PinElement({
    background: opts.gold ? "#B9A17C" : "#071321",
    borderColor: opts.gold ? "#071321" : "#B9A17C",
    glyphColor: opts.gold ? "#071321" : "#F4EFE4",
    ...(opts.glyph ? { glyphText: opts.glyph } : {}),
    scale: opts.scale ?? 1,
  });
}
