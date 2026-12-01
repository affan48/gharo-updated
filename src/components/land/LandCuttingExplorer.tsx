"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import type * as ML from "maplibre-gl";
import { getMaplibre, withTileFallback } from "@/lib/maplibre";
import { ATTRIBUTION, ARCH_LAYERS, SATELLITE, baseStyle } from "@/components/map/mapStyle";
import type { Availability, LandProject } from "@/data/types";
import { useIsMobile, useReducedMotion } from "@/lib/hooks";
import { COLORS, PROVENANCE_LABEL, PlotLegend, PlotPanel, centroid } from "./PlotPanel";

const maplibregl = getMaplibre();

export { PROVENANCE_LABEL } from "./PlotPanel";

type Stage = "region" | "flying" | "overview" | "reveal" | "ready";

const bbox = (ring: [number, number][]) => {
  const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]);
  return [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]] as [[number, number], [number, number]];
};
/** Sub-path of a ring up to fraction t of its length (for the perimeter drawing animation). */
function partialRing(ring: [number, number][], t: number) {
  const seg = ring.slice(1).map((p, i) => Math.hypot(p[0] - ring[i][0], p[1] - ring[i][1]));
  const total = seg.reduce((a, b) => a + b, 0);
  let left = total * t;
  const out: [number, number][] = [ring[0]];
  for (let i = 0; i < seg.length; i++) {
    if (left >= seg[i]) {
      out.push(ring[i + 1]);
      left -= seg[i];
    } else {
      const f = left / seg[i];
      out.push([ring[i][0] + (ring[i + 1][0] - ring[i][0]) * f, ring[i][1] + (ring[i + 1][1] - ring[i][1]) * f]);
      break;
    }
  }
  return out;
}

export default function LandCuttingExplorer({
  project,
  propertyTitle,
  height = "min(82svh, 820px)",
  autoPlay = true,
  initialBase = "satellite",
  extraControls,
}: {
  project: LandProject;
  propertyTitle?: string;
  height?: string;
  autoPlay?: boolean;
  /** "architectural" when opened from the Google explorer's Architectural mode */
  initialBase?: "satellite" | "architectural";
  /** extra toolbar buttons (e.g. "Back to Google map") */
  extraControls?: ReactNode;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<ML.Map | null>(null);
  const mobile = useIsMobile();
  const reduced = useReducedMotion();
  const [stage, setStage] = useState<Stage>("region");
  const [selected, setSelected] = useState<string | null>(null);
  const [view, setView] = useState<"3d" | "2d">("3d");
  const [base, setBase] = useState<"satellite" | "architectural">(initialBase);
  const [filters, setFilters] = useState<Record<Availability, boolean>>({ available: true, "under-offer": true, sold: true });
  const [engaged, setEngaged] = useState(false);
  const started = useRef(false);
  const sel = project.parcels.find((p) => p.id === selected) ?? null;
  const center = project.center;

  const parcelsFC = useMemo(
    () => ({
      type: "FeatureCollection" as const,
      features: project.parcels.map((p, i) => ({
        type: "Feature" as const,
        id: i + 1,
        properties: { id: p.id, plot: p.plotNumber, availability: p.availability },
        geometry: { type: "Polygon" as const, coordinates: [p.ring] },
      })),
    }),
    [project.parcels]
  );
  const labelsFC = useMemo(
    () => ({
      type: "FeatureCollection" as const,
      features: project.parcels.map((p) => ({ type: "Feature" as const, properties: { plot: p.plotNumber, availability: p.availability }, geometry: { type: "Point" as const, coordinates: centroid(p.ring) } })),
    }),
    [project.parcels]
  );

  /* ------------------------------ init ------------------------------ */
  useEffect(() => {
    if (!el.current) return;
    let m: ML.Map;
    try {
      m = withTileFallback(new maplibregl.Map({
        container: el.current,
        style: baseStyle(),
        center: [center[0], center[1] + 0.02],
        zoom: 10.2,
        pitch: 0,
        bearing: 0,
        attributionControl: false,
        maxPitch: 70,
        scrollZoom: false,
        cooperativeGestures: false,
        dragRotate: true,
      }));
    } catch {
      return;
    }
    map.current = m;
    m.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: ATTRIBUTION }), "bottom-right");
    m.touchZoomRotate.enable();
    m.on("load", () => {
      ARCH_LAYERS.forEach((id) => m.setLayoutProperty(id, "visibility", initialBase === "architectural" ? "visible" : "none"));
      m.setLayoutProperty("base-satellite", "visibility", initialBase === "architectural" ? "none" : "visible");
      m.setPaintProperty("base-satellite", "raster-saturation", -0.15);
      m.setPaintProperty("base-satellite", "raster-brightness-max", 0.95);
      m.setTerrain({ source: "dem", exaggeration: 1.4 });

      m.addSource("boundary", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [] } } });
      m.addSource("boundary-full", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [project.boundary] } } });
      m.addSource("parcels", { type: "geojson", data: parcelsFC });
      m.addSource("plot-labels", { type: "geojson", data: labelsFC });

      const color = ["match", ["get", "availability"], "available", COLORS.available, "under-offer", COLORS["under-offer"], COLORS.sold] as unknown as ML.ExpressionSpecification;
      m.addLayer({ id: "boundary-fill", type: "fill", source: "boundary-full", paint: { "fill-color": "#B9A17C", "fill-opacity": 0 } });
      m.addLayer({
        id: "parcels-fill",
        type: "fill",
        source: "parcels",
        paint: {
          "fill-color": color,
          "fill-opacity": ["case", ["boolean", ["feature-state", "selected"], false], 0.3, ["boolean", ["feature-state", "shown"], false], ["case", ["boolean", ["feature-state", "hover"], false], 0.2, 0.1], 0] as unknown as ML.ExpressionSpecification,
        },
      });
      m.addLayer({
        id: "parcels-line",
        type: "line",
        source: "parcels",
        paint: {
          "line-color": ["case", ["boolean", ["feature-state", "selected"], false], "#F3E6CC", color] as unknown as ML.ExpressionSpecification,
          "line-width": ["case", ["boolean", ["feature-state", "selected"], false], 2.6, 1.1] as unknown as ML.ExpressionSpecification,
          "line-opacity": ["case", ["boolean", ["feature-state", "shown"], false], 0.95, 0] as unknown as ML.ExpressionSpecification,
        },
      });
      m.addLayer({ id: "boundary-line", type: "line", source: "boundary", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#E8D4AE", "line-width": 2.4 } });
      m.addLayer({
        id: "plot-labels",
        type: "symbol",
        source: "plot-labels",
        layout: { "text-field": ["get", "plot"], "text-font": ["Noto Sans Regular"], "text-size": 11, "text-letter-spacing": 0.12, "text-allow-overlap": false },
        paint: { "text-color": "#F4EFE4", "text-halo-color": "rgba(7,19,33,0.85)", "text-halo-width": 1.4, "text-opacity": 0 },
      });

      m.on("mousemove", "parcels-fill", (e) => {
        m.getCanvas().style.cursor = "pointer";
        const id = e.features?.[0]?.id;
        parcelsFC.features.forEach((f) => m.setFeatureState({ source: "parcels", id: f.id }, { hover: f.id === id }));
      });
      m.on("mouseleave", "parcels-fill", () => {
        m.getCanvas().style.cursor = "";
        parcelsFC.features.forEach((f) => m.setFeatureState({ source: "parcels", id: f.id }, { hover: false }));
      });
      m.on("click", "parcels-fill", (e) => {
        const pid = e.features?.[0]?.properties?.id as string | undefined;
        if (pid) setSelected(pid);
      });
    });
    const ro = new ResizeObserver(() => m.resize());
    ro.observe(el.current);
    return () => {
      ro.disconnect();
      m.remove();
      map.current = null;
    };
  }, [center, parcelsFC, labelsFC, project.boundary, initialBase]);

  /* ------------------------------ cinematic sequence ------------------------------ */
  const reveal = useCallback(() => {
    const m = map.current;
    if (!m) return;
    setStage("reveal");
    const dur = reduced ? 1 : 1700;
    const t0 = performance.now();
    const draw = (now: number) => {
      const t = Math.min(1, (now - t0) / dur);
      (m.getSource("boundary") as ML.GeoJSONSource | undefined)?.setData({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: partialRing(project.boundary, t) } });
      if (t < 1) requestAnimationFrame(draw);
      else {
        m.setPaintProperty("boundary-fill", "fill-opacity", 0.05);
        parcelsFC.features.forEach((f, i) => window.setTimeout(() => m.setFeatureState({ source: "parcels", id: f.id }, { shown: true }), reduced ? 0 : 90 * i));
        window.setTimeout(() => {
          m.setPaintProperty("plot-labels", "text-opacity", 1);
          setStage("ready");
        }, reduced ? 0 : 90 * parcelsFC.features.length + 300);
      }
    };
    requestAnimationFrame(draw);
  }, [parcelsFC, project.boundary, reduced]);

  const play = useCallback(() => {
    const m = map.current;
    if (!m || started.current) return;
    started.current = true;
    const go = () => {
      setStage("flying");
      m.flyTo({ center, zoom: Math.max(13, project.camera.zoom - 2.4), pitch: 0, bearing: 0, duration: reduced ? 0 : 3200, curve: 1.5, essential: true });
      m.once("moveend", () => {
        setStage("overview");
        m.easeTo({ zoom: project.camera.zoom - (mobile ? 0.6 : 0), pitch: mobile ? 35 : project.camera.pitch, bearing: project.camera.bearing, duration: reduced ? 0 : 2400, easing: (t) => 1 - Math.pow(1 - t, 3) });
        m.once("moveend", reveal);
      });
    };
    if (m.loaded()) go();
    else m.once("load", go);
  }, [center, project.camera, mobile, reduced, reveal]);

  // auto-start when the explorer scrolls into view
  useEffect(() => {
    if (!autoPlay || !wrap.current) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && play(), { threshold: 0.45 });
    io.observe(wrap.current);
    return () => io.disconnect();
  }, [autoPlay, play]);

  /* ------------------------------ interactions ------------------------------ */
  useEffect(() => {
    const m = map.current;
    if (!m || !m.getSource("parcels")) return;
    parcelsFC.features.forEach((f) => m.setFeatureState({ source: "parcels", id: f.id }, { selected: f.properties.id === selected }));
    if (sel) {
      const c = centroid(sel.ring);
      m.easeTo({ center: [c[0], c[1]], zoom: Math.min(project.camera.zoom + 0.8, 18), duration: 1100, padding: mobile ? { bottom: 260, top: 0, left: 0, right: 0 } : { right: 380, top: 0, left: 0, bottom: 0 } });
    }
  }, [selected, sel, parcelsFC, project.camera.zoom, mobile]);

  useEffect(() => {
    const m = map.current;
    if (!m || !m.getLayer("parcels-fill")) return;
    const allowed = (Object.keys(filters) as Availability[]).filter((k) => filters[k]);
    const f: ML.FilterSpecification = ["in", ["get", "availability"], ["literal", allowed]];
    ["parcels-fill", "parcels-line", "plot-labels"].forEach((id) => m.setFilter(id, f));
  }, [filters]);

  useEffect(() => {
    const m = map.current;
    if (!m || !m.isStyleLoaded()) return;
    ARCH_LAYERS.forEach((id) => m.setLayoutProperty(id, "visibility", base === "architectural" ? "visible" : "none"));
    m.setLayoutProperty("base-satellite", "visibility", base === "satellite" ? "visible" : "none");
  }, [base]);

  const setPitch = (v: "3d" | "2d") => {
    setView(v);
    map.current?.easeTo({ pitch: v === "2d" ? 0 : project.camera.pitch, bearing: v === "2d" ? 0 : project.camera.bearing, duration: 900 });
  };
  const resetCam = () => {
    setSelected(null);
    map.current?.easeTo({ center, zoom: project.camera.zoom, pitch: view === "2d" ? 0 : project.camera.pitch, bearing: project.camera.bearing, duration: 1200 });
  };
  const fullBoundary = () => map.current?.fitBounds(bbox(project.boundary), { padding: mobile ? 40 : 90, duration: 1200, pitch: view === "2d" ? 0 : project.camera.pitch });
  const engage = () => {
    if (engaged) return;
    setEngaged(true);
    map.current?.scrollZoom.enable();
  };

  const counts = useMemo(() => {
    const c = { available: 0, "under-offer": 0, sold: 0 } as Record<Availability, number>;
    project.parcels.forEach((p) => c[p.availability]++);
    return c;
  }, [project.parcels]);


  return (
    <div ref={wrap} className="relative overflow-hidden border hairline bg-ink" style={{ height }}>
      <div className="absolute inset-0" onPointerDown={engage}>
        <div ref={el} className="h-full w-full" role="region" aria-label={`Land cutting explorer — ${project.name}`} />
      </div>

      {/* top bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-2 p-3 md:p-4">
        <div className="flex max-w-[70%] flex-col gap-2">
          <span
            className={`t-label pointer-events-auto self-start rounded-full border px-3 py-1.5 !text-[9px] backdrop-blur ${project.provenance === "illustrative" ? "border-gold/50 bg-ink/80 text-gold" : "border-bone/30 bg-ink/80 text-bone"}`}
          >
            {PROVENANCE_LABEL[project.provenance]}
          </span>
          <p className="hidden text-xs text-bone/80 [text-shadow:0_1px_8px_rgba(7,19,33,.9)] md:block">{project.name}</p>
        </div>
        <div className="pointer-events-auto flex flex-wrap justify-end gap-1 border hairline bg-ink/85 p-1 backdrop-blur" role="toolbar" aria-label="Land explorer controls">
          {(["satellite", "architectural"] as const).map((b) => (
            <button key={b} onClick={() => setBase(b)} aria-pressed={base === b} className={`t-label px-2.5 py-2 !text-[9px] ${base === b ? "bg-bone text-ink" : "text-bone"}`}>
              {b === "satellite" ? "Satellite" : "Architectural"}
            </button>
          ))}
          <span className="mx-0.5 w-px bg-line" />
          {(["3d", "2d"] as const).map((v) => (
            <button key={v} onClick={() => setPitch(v)} aria-pressed={view === v} className={`t-label px-2.5 py-2 !text-[9px] ${view === v ? "bg-bone text-ink" : "text-bone"}`}>
              {v === "3d" ? "3D" : "Top-down"}
            </button>
          ))}
          <span className="mx-0.5 w-px bg-line" />
          <button className="t-label px-2.5 py-2 !text-[12px] text-bone hover:text-gold" onClick={() => map.current?.zoomIn()} aria-label="Zoom in">+</button>
          <button className="t-label px-2.5 py-2 !text-[12px] text-bone hover:text-gold" onClick={() => map.current?.zoomOut()} aria-label="Zoom out">−</button>
          <button className="t-label px-2.5 py-2 !text-[9px] text-bone hover:text-gold" onClick={fullBoundary}>
            Boundary
          </button>
          <button className="t-label px-2.5 py-2 !text-[9px] text-bone hover:text-gold" onClick={resetCam}>
            Reset
          </button>
          {extraControls}
        </div>
      </div>

      {/* start / stage hints */}
      <AnimatePresence>
        {stage === "region" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 grid place-items-center bg-ink/30">
            <button onClick={play} className="t-label rounded-full bg-gold px-6 py-3 !text-[11px] text-ink hover:bg-bone">
              Fly to the land →
            </button>
          </motion.div>
        )}
        {(stage === "flying" || stage === "overview" || stage === "reveal") && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="t-label pointer-events-none absolute bottom-16 left-1/2 -translate-x-1/2 rounded-full bg-ink/75 px-4 py-2 !text-[9px] text-bone backdrop-blur">
            {stage === "flying" ? "Flying to the property…" : stage === "overview" ? "Property overview" : "Revealing the land cutting…"}
          </motion.p>
        )}
      </AnimatePresence>
      {stage === "ready" && !engaged && (
        <p className="t-label pointer-events-none absolute bottom-16 left-1/2 hidden -translate-x-1/2 rounded-full bg-ink/70 px-4 py-2 !text-[9px] text-bone/80 md:block">Click the map to enable scroll-zoom · drag to pan · right-drag to rotate</p>
      )}

      {/* filters / legend */}
      <PlotLegend counts={counts} filters={filters} onToggle={(k) => setFilters((f) => ({ ...f, [k]: !f[k] }))} />

      {/* plot panel */}
      <PlotPanel sel={sel} project={project} propertyTitle={propertyTitle} mobile={mobile} onClose={() => setSelected(null)} />
      {!SATELLITE.isDefault ? null : (
        <p className="pointer-events-none absolute bottom-12 right-3 hidden text-[9px] text-bone/50 md:block">Sentinel-2 imagery (10 m) — configure a licensed high-resolution provider for plot-level detail</p>
      )}
    </div>
  );
}
