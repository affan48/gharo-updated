/// <reference types="google.maps" />
"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Availability, LandProject } from "@/data/types";
import type { MapSettings } from "@/lib/content/schema";
import { directionsUrl, loadGoogle, ringExtentMeters, ringToPath } from "@/lib/google/maps";
import { useIsMobile, useReducedMotion } from "@/lib/hooks";
import { COLORS, PROVENANCE_LABEL, PlotLegend, PlotPanel, centroid } from "@/components/land/PlotPanel";
import { brandPin, markerEl, ModeToolbar, ToolButton, useGoogleMap2D, useGoogleMap3D, type AnyMode, type Mode2D } from "./shared";

// existing MapLibre explorer — used for the Architectural mode (and as the fallback elsewhere)
const MapLibreExplorer = dynamic(() => import("@/components/land/LandCuttingExplorer"), { ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-ink-2" /> });

type Stage = "region" | "flying" | "reveal" | "ready";
type Mode = AnyMode | "architectural";
const SELECTED = "#F3E6CC";
const fill = (status: Availability, a: number) => {
  const hex = COLORS[status];
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

/** Part of a ring up to fraction t of its perimeter (boundary drawing animation). */
function partial(path: google.maps.LatLngLiteral[], t: number) {
  const closed = [...path, path[0]];
  const seg = closed.slice(1).map((p, i) => Math.hypot(p.lat - closed[i].lat, p.lng - closed[i].lng));
  let left = seg.reduce((a, b) => a + b, 0) * t;
  const out = [closed[0]];
  for (let i = 0; i < seg.length; i++) {
    if (left >= seg[i]) {
      out.push(closed[i + 1]);
      left -= seg[i];
    } else {
      const f = seg[i] ? left / seg[i] : 0;
      out.push({ lat: closed[i].lat + (closed[i + 1].lat - closed[i].lat) * f, lng: closed[i].lng + (closed[i + 1].lng - closed[i].lng) * f });
      break;
    }
  }
  return out;
}

export default function GLandExplorer({
  project,
  propertyTitle,
  height = "min(82svh, 820px)",
  mode: startMode = "3d",
  cfg,
  onFail,
  site,
}: {
  /** the property this explorer belongs to: marker, name and directions use these coordinates */
  site?: { lat: number; lng: number; label: string };
  project: LandProject;
  propertyTitle?: string;
  height?: string;
  mode?: AnyMode;
  cfg: MapSettings;
  onFail?: () => void;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const ref3d = useRef<HTMLDivElement>(null);
  const ref2d = useRef<HTMLDivElement>(null);
  const mobile = useIsMobile();
  const reduced = useReducedMotion();
  const [rawMode, setMode] = useState<Mode>(startMode);
  const [want2d, setWant2d] = useState(startMode !== "3d");
  const [stage, setStage] = useState<Stage>("region");
  const [selected, setSelected] = useState<string | null>(null);
  const [filters, setFilters] = useState<Record<Availability, boolean>>({ available: true, "under-offer": true, sold: true });
  const [showBoundary, setShowBoundary] = useState(true);
  const showBoundaryRef = useRef(true);
  const started = useRef(false);
  const selectedRef = useRef<string | null>(null);

  const boundary = useMemo(() => ringToPath(project.boundary), [project.boundary]);
  const centerLL = useMemo(() => ({ lat: project.center[1], lng: project.center[0] }), [project.center]);
  const extent = useMemo(() => Math.max(150, ringExtentMeters(project.boundary)), [project.boundary]);
  const landRange = extent * (mobile ? 3.6 : 2.6);
  const landTilt = Math.min(60, Math.max(35, project.camera.pitch || 45));
  const landHeading = project.camera.bearing || 0;
  const region = { center: { lat: cfg.lat, lng: cfg.lng }, range: cfg.range, tilt: cfg.tilt, heading: cfg.heading };
  const sel = project.parcels.find((p) => p.id === selected) ?? null;

  const { map3d, failed: failed3d } = useGoogleMap3D(ref3d, { ...region, mode: "HYBRID" }, true);
  // 3D unsupported (no WebGL2 / 3D error) → the same place in the 2D Hybrid renderer
  const mode: Mode = failed3d && rawMode === "3d" ? "hybrid" : rawMode;
  const need2d = want2d || mode !== "3d";
  const { map: map2d, failed: failed2d } = useGoogleMap2D(ref2d, { center: centerLL, zoom: Math.max(15, Math.round(project.camera.zoom)), mode: startMode === "3d" ? "hybrid" : (startMode as Mode2D), gesture: "cooperative" }, need2d);

  // whole-Google failure → caller swaps to the MapLibre explorer
  useEffect(() => {
    if (failed3d && failed2d) onFail?.();
  }, [failed3d, failed2d, onFail]);

  /* ------------------------------ 3D overlays ------------------------------ */
  const plots3d = useRef(new Map<string, google.maps.maps3d.Polygon3DElement>());
  const labels3d = useRef(new Map<string, google.maps.maps3d.Marker3DElement>());
  const boundary3d = useRef<{ line: google.maps.maps3d.Polyline3DElement | null; poly: google.maps.maps3d.Polygon3DElement | null }>({ line: null, poly: null });
  const lib3d = useRef<google.maps.Maps3DLibrary | null>(null);

  useEffect(() => {
    if (!map3d) return;
    let cancelled = false;
    (async () => {
      const lib = await loadGoogle("maps3d");
      if (!lib || cancelled) return;
      lib3d.current = lib; // the boundary line is created during the reveal (it needs ≥ 2 coordinates)
    })();
    const plots = plots3d.current, labels = labels3d.current, b = boundary3d.current;
    return () => {
      cancelled = true;
      plots.forEach((p) => p.remove());
      labels.forEach((l) => l.remove());
      plots.clear();
      labels.clear();
      b.line?.remove();
      b.poly?.remove();
    };
  }, [map3d]);

  const addPlots3d = useCallback(() => {
    const lib = lib3d.current;
    if (!lib || !map3d || plots3d.current.size) return;
    if (!boundary3d.current.poly) {
      boundary3d.current.poly = new lib.Polygon3DElement({ outerCoordinates: boundary.map((p) => ({ ...p, altitude: 0 })), altitudeMode: "CLAMP_TO_GROUND", fillColor: "rgba(185,161,124,0.06)", strokeColor: "rgba(0,0,0,0)", strokeWidth: 0 } as google.maps.maps3d.Polygon3DElementOptions);
      map3d.append(boundary3d.current.poly);
    }
    project.parcels.forEach((p, i) => {
      window.setTimeout(() => {
        const path = ringToPath(p.ring);
        if (path.length < 3) return;
        const pg = new lib.Polygon3DInteractiveElement({ outerCoordinates: path.map((q) => ({ ...q, altitude: 0 })), altitudeMode: "CLAMP_TO_GROUND", fillColor: fill(p.availability, 0.18), strokeColor: COLORS[p.availability], strokeWidth: 2, drawsOccludedSegments: true } as google.maps.maps3d.Polygon3DElementOptions);
        pg.addEventListener("gmp-click", () => setSelected(p.id));
        map3d.append(pg);
        plots3d.current.set(p.id, pg);
        const [lng, lat] = centroid(p.ring);
        const lb = new lib.Marker3DElement({ position: { lat, lng, altitude: 0 }, altitudeMode: "CLAMP_TO_GROUND", sizePreserved: true, collisionBehavior: "OPTIONAL_AND_HIDES_LOWER_PRIORITY" } as google.maps.maps3d.Marker3DElementOptions);
        void brandPin({ glyph: p.plotNumber, gold: p.availability === "available", scale: 0.95 }).then((pin) => pin && lb.append(pin));
        map3d.append(lb);
        labels3d.current.set(p.id, lb);
      }, reduced ? 0 : 70 * i);
    });
    window.setTimeout(() => setStage("ready"), reduced ? 0 : 70 * project.parcels.length + 200);
  }, [map3d, boundary, project.parcels, reduced]);

  const reveal3d = useCallback(() => {
    setStage("reveal");
    const dur = reduced ? 1 : 1700;
    const t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / dur);
      const coords = partial(boundary, Math.max(t, 0.02)).map((p) => ({ ...p, altitude: 0 }));
      const b = boundary3d.current;
      if (coords.length >= 2 && lib3d.current && map3d) {
        if (!b.line) {
          b.line = new lib3d.current.Polyline3DElement({ coordinates: coords, altitudeMode: "CLAMP_TO_GROUND", strokeColor: "#E8D4AE", strokeWidth: 4, drawsOccludedSegments: true } as google.maps.maps3d.Polyline3DElementOptions);
          if (showBoundaryRef.current) map3d.append(b.line);
        } else b.line.coordinates = coords;
      }
      if (t < 1) requestAnimationFrame(step);
      else addPlots3d();
    };
    requestAnimationFrame(step);
  }, [boundary, reduced, addPlots3d, map3d]);

  /* ------------------------------ property marker (3D + 2D) ------------------------------ */
  useEffect(() => {
    if (!site || !map3d) return;
    let el: google.maps.maps3d.Marker3DElement | null = null;
    let cancelled = false;
    (async () => {
      const lib = await loadGoogle("maps3d");
      if (!lib || cancelled) return;
      el = new lib.Marker3DElement({ position: { lat: site.lat, lng: site.lng, altitude: 0 }, altitudeMode: "CLAMP_TO_GROUND", label: site.label, extruded: true, collisionBehavior: "REQUIRED" } as google.maps.maps3d.Marker3DElementOptions);
      const pin = await brandPin({ gold: true, scale: 1.25 });
      if (pin) el.append(pin);
      map3d.append(el);
    })();
    return () => {
      cancelled = true;
      el?.remove();
    };
  }, [site, map3d]);
  useEffect(() => {
    if (!site || !map2d) return;
    const m = new google.maps.marker.AdvancedMarkerElement({ map: map2d, position: { lat: site.lat, lng: site.lng }, title: site.label, content: markerEl({ kind: "brand", label: site.label }), zIndex: 10 });
    return () => {
      m.map = null;
    };
  }, [site, map2d]);

  /* ------------------------------ cinematic fly-in ------------------------------ */
  const play = useCallback(() => {
    if (started.current || !map3d) return;
    started.current = true;
    setStage("flying");
    let revealed = false;
    // proceed on Google's animation-end event, or after the flight time on slow devices — whichever is first
    const done = () => {
      if (revealed) return;
      revealed = true;
      reveal3d();
    };
    if (reduced) {
      map3d.flyCameraTo({ endCamera: { center: { ...centerLL, altitude: 0 }, range: landRange, tilt: landTilt, heading: landHeading }, durationMillis: 0 });
      done();
      return;
    }
    map3d.addEventListener("gmp-animationend", done, { once: true });
    window.setTimeout(done, Math.max(800, cfg.flyMs) + 1200);
    map3d.flyCameraTo({ endCamera: { center: { ...centerLL, altitude: 0 }, range: landRange, tilt: landTilt, heading: landHeading }, durationMillis: Math.max(800, cfg.flyMs) });
  }, [map3d, reveal3d, reduced, centerLL, landRange, landTilt, landHeading, cfg.flyMs]);

  useEffect(() => {
    if (!wrap.current || !map3d || mode !== "3d") return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && play(), { threshold: 0.45 });
    io.observe(wrap.current);
    return () => io.disconnect();
  }, [map3d, mode, play]);

  /* ------------------------------ 2D overlays (created when 2D is first used) ------------------------------ */
  const plots2d = useRef(new Map<string, google.maps.Polygon>());
  const labels2d = useRef(new Map<string, google.maps.marker.AdvancedMarkerElement>());
  const boundary2d = useRef<google.maps.Polygon | null>(null);
  useEffect(() => {
    if (!map2d || !need2d || plots2d.current.size) return;
    boundary2d.current = new google.maps.Polygon({ map: map2d, paths: boundary, strokeColor: "#E8D4AE", strokeWeight: 2.4, fillColor: "#B9A17C", fillOpacity: 0.05, clickable: false, zIndex: 1 });
    project.parcels.forEach((p) => {
      const path = ringToPath(p.ring);
      if (path.length < 3) return;
      const pg = new google.maps.Polygon({ map: map2d, paths: path, strokeColor: COLORS[p.availability], strokeWeight: 1.4, fillColor: COLORS[p.availability], fillOpacity: 0.16, zIndex: 2 });
      pg.addListener("click", () => setSelected(p.id));
      pg.addListener("mouseover", () => pg.setOptions({ fillOpacity: 0.3 }));
      pg.addListener("mouseout", () => pg.setOptions({ fillOpacity: selectedRef.current === p.id ? 0.35 : 0.16 }));
      plots2d.current.set(p.id, pg);
      const [lng, lat] = centroid(p.ring);
      labels2d.current.set(p.id, new google.maps.marker.AdvancedMarkerElement({ map: map2d, position: { lat, lng }, content: markerEl({ kind: "plot", label: p.plotNumber, status: p.availability }), zIndex: 3 }));
    });
    const b = new google.maps.LatLngBounds();
    boundary.forEach((p) => b.extend(p));
    map2d.fitBounds(b, mobile ? 30 : 70);
    const plots = plots2d.current, labels = labels2d.current;
    return () => {
      plots.forEach((p) => p.setMap(null));
      labels.forEach((l) => (l.map = null));
      plots.clear();
      labels.clear();
      boundary2d.current?.setMap(null);
      boundary2d.current = null;
    };
  }, [map2d, need2d, boundary, project.parcels, mobile]);

  /* ------------------------------ selection / filters / boundary ------------------------------ */
  useEffect(() => {
    selectedRef.current = selected;
    project.parcels.forEach((p) => {
      const on = p.id === selected;
      const p3 = plots3d.current.get(p.id);
      if (p3) {
        p3.fillColor = on ? "rgba(243,230,204,0.38)" : fill(p.availability, 0.18);
        p3.strokeColor = on ? SELECTED : COLORS[p.availability];
        p3.strokeWidth = on ? 4 : 2;
      }
      plots2d.current.get(p.id)?.setOptions({ strokeColor: on ? SELECTED : COLORS[p.availability], strokeWeight: on ? 3 : 1.4, fillOpacity: on ? 0.35 : 0.16 });
    });
    if (!sel) return;
    const [lng, lat] = centroid(sel.ring);
    if (mode === "3d" && map3d) map3d.flyCameraTo({ endCamera: { center: { lat, lng, altitude: 0 }, range: Math.max(140, ringExtentMeters(sel.ring) * 4), tilt: landTilt, heading: landHeading }, durationMillis: reduced ? 0 : 1100 });
    else if (map2d) {
      map2d.panTo({ lat, lng });
      if ((map2d.getZoom() ?? 0) < 17) map2d.setZoom(17);
    }
  }, [selected, sel, mode, map3d, map2d, project.parcels, landTilt, landHeading, reduced]);

  useEffect(() => {
    project.parcels.forEach((p) => {
      const on = filters[p.availability];
      const p3 = plots3d.current.get(p.id), l3 = labels3d.current.get(p.id);
      if (map3d && p3) {
        if (on && !p3.isConnected) map3d.append(p3);
        if (!on && p3.isConnected) p3.remove();
      }
      if (map3d && l3) {
        if (on && !l3.isConnected) map3d.append(l3);
        if (!on && l3.isConnected) l3.remove();
      }
      plots2d.current.get(p.id)?.setVisible(on);
      const l2 = labels2d.current.get(p.id);
      if (l2) l2.map = on ? map2d : null;
    });
  }, [filters, project.parcels, map3d, map2d, stage]);

  useEffect(() => {
    showBoundaryRef.current = showBoundary;
    const b = boundary3d.current;
    if (map3d && b.line) {
      if (showBoundary && !b.line.isConnected) map3d.append(b.line);
      if (!showBoundary && b.line.isConnected) b.line.remove();
    }
    boundary2d.current?.setVisible(showBoundary);
  }, [showBoundary, map3d, stage]);

  /* ------------------------------ controls ------------------------------ */
  const choose = (m: Mode) => {
    if (m !== "3d" && m !== "architectural") {
      setWant2d(true);
      map2d?.setMapTypeId(m);
    }
    setMode(m);
  };
  const zoom = (dir: 1 | -1) => {
    if (mode === "3d" && map3d) map3d.flyCameraTo({ endCamera: { center: map3d.center ?? { ...centerLL, altitude: 0 }, range: Math.min(200_000, Math.max(80, (map3d.range ?? landRange) * (dir > 0 ? 0.6 : 1.6))), tilt: map3d.tilt ?? landTilt, heading: map3d.heading ?? 0 }, durationMillis: 500 });
    else if (map2d) map2d.setZoom((map2d.getZoom() ?? 15) + dir);
  };
  const topDown = () => {
    if (mode === "3d" && map3d) map3d.flyCameraTo({ endCamera: { center: map3d.center ?? { ...centerLL, altitude: 0 }, range: map3d.range ?? landRange, tilt: 0, heading: 0 }, durationMillis: 900 });
    else {
      map2d?.setTilt(0);
      map2d?.setHeading(0);
    }
  };
  const reset = () => {
    setSelected(null);
    if (mode === "3d" && map3d) map3d.flyCameraTo({ endCamera: { center: { ...centerLL, altitude: 0 }, range: landRange, tilt: landTilt, heading: landHeading }, durationMillis: 1200 });
    else if (map2d) {
      const b = new google.maps.LatLngBounds();
      boundary.forEach((p) => b.extend(p));
      map2d.fitBounds(b, mobile ? 30 : 70);
    }
  };
  const regional = () => {
    setSelected(null);
    if (mode === "3d" && map3d) map3d.flyCameraTo({ endCamera: { center: { ...region.center, altitude: 0 }, range: region.range, tilt: region.tilt, heading: region.heading }, durationMillis: 2000 });
    else if (map2d) {
      map2d.panTo(region.center);
      map2d.setZoom(13);
    }
  };
  const fullscreen = () => {
    const el = wrap.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  };

  const counts = useMemo(() => {
    const c = { available: 0, "under-offer": 0, sold: 0 } as Record<Availability, number>;
    project.parcels.forEach((p) => c[p.availability]++);
    return c;
  }, [project.parcels]);
  const dir = site ? directionsUrl(site.lat, site.lng) : directionsUrl(centerLL.lat, centerLL.lng);

  return (
    <div ref={wrap} className="relative overflow-hidden border hairline bg-ink" style={{ height }} data-land-explorer data-provider="google">
      <div ref={ref3d} className={`absolute inset-0 ${mode === "3d" ? "" : "invisible"}`} role="region" aria-label={`Google 3D land explorer — ${project.name}`} />
      <div ref={ref2d} className={`absolute inset-0 ${mode !== "3d" && mode !== "architectural" ? "" : "invisible"}`} role="region" aria-label={`Google map land explorer — ${project.name}`} />
      {(mode === "architectural" || (failed2d && mode !== "3d")) && (
        <div className="absolute inset-0 z-10">
          <MapLibreExplorer
            key={mode === "architectural" ? "arch" : "sat"}
            project={project}
            propertyTitle={propertyTitle}
            height="100%"
            autoPlay
            initialBase={mode === "architectural" ? "architectural" : "satellite"}
            extraControls={
              <button type="button" className="t-label px-2.5 py-2 !text-[9px] text-gold hover:text-bone" onClick={() => choose("3d")}>
                ← Google map
              </button>
            }
          />
        </div>
      )}

      {mode !== "architectural" && !(failed2d && mode !== "3d") && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-wrap items-start justify-between gap-2 p-2 pr-14 md:p-4 md:pr-20">
            <span
              className={`t-label pointer-events-auto self-start rounded-full border px-3 py-1.5 !text-[9px] backdrop-blur ${project.provenance === "illustrative" ? "border-gold/50 bg-ink/80 text-gold" : "border-bone/30 bg-ink/80 text-bone"}`}
            >
              {PROVENANCE_LABEL[project.provenance]}
            </span>
            <ModeToolbar
              className="max-w-[min(100%,620px)]"
              mode={mode}
              onMode={choose}
              modes={[
                ...(failed3d ? [] : [{ id: "3d" as const, label: "3D" }]),
                { id: "hybrid", label: "Hybrid" },
                { id: "satellite", label: "Satellite" },
                { id: "roadmap", label: "Street" },
                { id: "architectural", label: "Architectural" },
              ]}
              extra={
                <>
                  <ToolButton onClick={topDown} label="Top-down view">
                    Top
                  </ToolButton>
                  <ToolButton onClick={() => zoom(1)} label="Zoom in">
                    +
                  </ToolButton>
                  <ToolButton onClick={() => zoom(-1)} label="Zoom out">
                    −
                  </ToolButton>
                  <ToolButton onClick={() => setShowBoundary((v) => !v)} pressed={showBoundary} label="Toggle boundary">
                    Boundary
                  </ToolButton>
                  <ToolButton onClick={regional} label="Regional view">
                    Region
                  </ToolButton>
                  <ToolButton onClick={reset} label="Reset to the land">
                    Reset
                  </ToolButton>
                  <ToolButton onClick={fullscreen} label="Fullscreen">
                    ⛶
                  </ToolButton>
                  {dir && (
                    <a href={dir} target="_blank" rel="noopener noreferrer" className="t-label min-h-9 px-2.5 py-2 !text-[9px] text-gold hover:text-bone">
                      Directions
                    </a>
                  )}
                </>
              }
            />
          </div>

          <AnimatePresence>
            {mode === "3d" && stage === "region" && map3d && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-10 grid place-items-center bg-ink/20">
                <button type="button" onClick={play} className="t-label rounded-full bg-gold px-6 py-3 !text-[11px] text-ink hover:bg-bone">
                  Fly to the land →
                </button>
              </motion.div>
            )}
            {mode === "3d" && (stage === "flying" || stage === "reveal") && (
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="t-label pointer-events-none absolute bottom-16 left-1/2 z-10 -translate-x-1/2 rounded-full bg-ink/75 px-4 py-2 !text-[9px] text-bone backdrop-blur">
                {stage === "flying" ? "Flying to the property…" : "Revealing the land cutting…"}
              </motion.p>
            )}
          </AnimatePresence>

          <PlotLegend counts={counts} filters={filters} onToggle={(k) => setFilters((f) => ({ ...f, [k]: !f[k] }))} />
          {/* keyboard / screen-reader access to every plot (3D polygons are pointer-only) */}
          <label className="pointer-events-auto absolute bottom-14 left-3 z-10 md:bottom-16 md:left-4">
            <span className="sr-only">Select plot</span>
            <select
              aria-label="Select plot"
              value={selected ?? ""}
              onChange={(e) => setSelected(e.target.value || null)}
              className="min-h-9 border hairline bg-ink/85 px-2 text-[11px] text-bone backdrop-blur"
            >
              <option value="">Select a plot…</option>
              {project.parcels
                .filter((p) => filters[p.availability])
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    Plot {p.plotNumber} — {p.availability.replace("-", " ")}
                  </option>
                ))}
            </select>
          </label>
          <PlotPanel sel={sel} project={project} propertyTitle={propertyTitle} mobile={mobile} onClose={() => setSelected(null)} />
          {mode === "3d" && stage === "ready" && !sel && (
            <p className="t-label pointer-events-none absolute bottom-16 left-1/2 z-10 hidden -translate-x-1/2 rounded-full bg-ink/70 px-4 py-2 !text-[9px] text-bone/80 md:block">Select a plot · ctrl/⌘ + scroll to zoom · drag to rotate and tilt</p>
          )}
        </>
      )}
    </div>
  );
}
