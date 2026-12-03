/// <reference types="google.maps" />
"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { directionsUrl, googleStatus, loadGoogle, MAP_ID, openInMapsUrl, reportGoogleFailure, supportsWebGL2 } from "@/lib/google/maps";
import { begin, canUse, fail as healthFail, health, ok, useCanUse } from "@/lib/maps/health";

const broken = (p: "g2d" | "g3d") => ["quota", "unavailable", "temporary"].includes(health(p).state);

export type Mode2D = "hybrid" | "satellite" | "roadmap";
export type AnyMode = Mode2D | "3d";

function parkGoogleHost(node: HTMLElement) {
  let lot = document.getElementById("gm-parked");
  if (!lot) {
    lot = document.createElement("div");
    lot.id = "gm-parked";
    lot.setAttribute("aria-hidden", "true");
    lot.style.cssText = "position:fixed;left:-10000px;top:0;width:320px;height:240px;overflow:hidden;visibility:hidden;pointer-events:none";
    document.body.appendChild(lot);
  }
  lot.appendChild(node);
}

/**
 * Creates ONE Google 2D map per mounted container and keeps it for the component's lifetime
 * (filters, selection and mode changes update the existing instance — never re-create it).
 */
export function useGoogleMap2D(ref: React.RefObject<HTMLDivElement | null>, init: { center: google.maps.LatLngLiteral; zoom: number; mode: Mode2D; gesture?: "cooperative" | "greedy" }, enabled = true) {
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [failed, setFailed] = useState(false);
  const first = useRef(init);
  const usable = useCanUse(); // re-render when the breaker opens (e.g. quota exhausted mid-session) → hand over once
  useEffect(() => {
    if (!enabled) return; // each map load is billable — create only when actually shown
    if (!canUse("g2d")) return; // breaker open: do not request Google 2D at all this page view
    let cancelled = false;
    let m: google.maps.Map | null = null;
    let watch = 0;
    let host: HTMLDivElement | null = null;
    (async () => {
      const [maps, marker] = await Promise.all([loadGoogle("maps"), loadGoogle("marker")]);
      if (cancelled) return;
      if (!maps || !marker || !ref.current) return setFailed(true);
      // gm_authFailure can arrive between the library resolving and this point (cached scripts load fast):
      // never construct a map on an API that has already failed
      if (googleStatus() === "failed") return setFailed(true);
      const i = first.current;
      const el = ref.current;
      // Google renders into its own host node so that, if Google fails, the node can be parked instead of destroyed
      host = document.createElement("div");
      host.style.cssText = "width:100%;height:100%";
      el.appendChild(host);
      begin("g2d");
      m = new maps.Map(host, {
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
      // watchdog: quota/billing failures show Google's error overlay or never load tiles, without gm_authFailure.
      // Fall back to the open-data map instead of leaving a broken Google map on the page.
      // The map is handed to consumers (markers, overlays, camera moves) only once Google has delivered tiles:
      // with a failing key (auth/quota) it never is, so nothing is attached to a map that is about to be
      // replaced by the fallback — Google's queued marker work would otherwise throw on the removed container.
      let tiles = false;
      let visibleSecs = 0;
      const mm = m;
      google.maps.event.addListenerOnce(m, "tilesloaded", () => {
        // a quota/auth error can still arrive with the first (error) tiles — only count it if the breaker is closed
        if (broken("g2d")) return;
        tiles = true;
        ok("g2d");
        if (!cancelled) setMap(mm);
      });
      watch = window.setInterval(() => {
        if (tiles) return window.clearInterval(watch);
        if (document.visibilityState === "visible") visibleSecs++;
        const overlay = !!el.querySelector(".gm-err-container, .gm-err-message");
        if (overlay || visibleSecs > 20) {
          window.clearInterval(watch);
          reportGoogleFailure(overlay ? "Google Maps showed its error overlay (quota, billing or restriction)" : "Google map tiles did not load within 20 s", "g2d", "temporary");
          setFailed(true);
        }
      }, 1000);
    })();
    return () => {
      cancelled = true;
      window.clearInterval(watch);
      if (m) google.maps.event.clearInstanceListeners(m);
      // After an auth/quota failure Google keeps running queued work against its DOM; removing the node makes
      // that work throw (getRootNode/setAttribute of undefined). Park it off-screen for the rest of the page view.
      if (host && (googleStatus() === "failed" || broken("g2d"))) parkGoogleHost(host);
    };
  }, [ref, enabled]);
  return { map, failed: failed || (enabled && !usable("g2d")) };
}

/** Creates ONE Google 3D map (Map3DElement) inside the container. Requires WebGL2. */
export function useGoogleMap3D(ref: React.RefObject<HTMLDivElement | null>, init: { center: google.maps.LatLngLiteral; range: number; tilt: number; heading: number; mode: "HYBRID" | "SATELLITE" | "ROADMAP" }, enabled = true) {
  const [map3d, setMap3d] = useState<google.maps.maps3d.Map3DElement | null>(null);
  const [failed, setFailed] = useState(false);
  const first = useRef(init);
  const usable = useCanUse();
  useEffect(() => {
    if (!enabled) return;
    if (!canUse("g3d")) return;
    let cancelled = false;
    let el: google.maps.maps3d.Map3DElement | null = null;
    let watch = 0;
    (async () => {
      if (!supportsWebGL2()) {
        healthFail("g3d", "unsupported", "WebGL2 is not available on this device");
        return setFailed(true);
      }
      const lib = await loadGoogle("maps3d");
      if (cancelled) return;
      if (!lib || !ref.current || broken("g3d")) return setFailed(true);
      begin("g3d");
      const i = first.current;
      el = new lib.Map3DElement({ center: { ...i.center, altitude: 0 }, range: i.range, tilt: i.tilt, heading: i.heading, mode: i.mode, gestureHandling: "COOPERATIVE" } as google.maps.maps3d.Map3DElementOptions);
      el.style.cssText = "display:block;width:100%;height:100%";
      // a rejected key (referrer/API/billing/quota) surfaces here, not via gm_authFailure: fall back everywhere
      el.addEventListener("gmp-error", () => {
        reportGoogleFailure("Google 3D map reported gmp-error (key, restriction, billing or quota)", "g3d", "temporary");
        setFailed(true);
      });
      // "rendered" = the 3D scene reached a steady state at least once (not merely the script loading)
      let steady = false;
      el.addEventListener("gmp-steadychange", (e) => {
        if (steady || !(e as Event & { isSteady?: boolean }).isSteady || broken("g3d")) return;
        steady = true;
        ok("g3d");
      });
      let visibleSecs = 0;
      watch = window.setInterval(() => {
        if (steady) return window.clearInterval(watch);
        if (document.visibilityState === "visible") visibleSecs++;
        if (visibleSecs > 25) {
          window.clearInterval(watch);
          reportGoogleFailure("Google 3D map did not finish rendering within 25 s", "g3d", "temporary");
          setFailed(true);
        }
      }, 1000);
      ref.current.append(el);
      setMap3d(el);
    })();
    return () => {
      cancelled = true;
      window.clearInterval(watch);
      el?.stopCameraAnimation?.();
      el?.remove();
    };
  }, [ref, enabled]);
  return { map3d, failed: failed || (enabled && !usable("g3d")) };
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
