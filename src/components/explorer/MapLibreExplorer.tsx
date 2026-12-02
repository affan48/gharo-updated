"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type * as ML from "maplibre-gl";
import { getMaplibre, withTileFallback } from "@/lib/maplibre";
import { ARCH_LAYERS, ATTRIBUTION, SATELLITE, baseStyle } from "@/components/map/mapStyle";
import { canUse, fail as healthFail } from "@/lib/maps/health";
import { itemsBounds, type ExplorerItem } from "@/lib/explorer";
import { cluster, clusterEl, focusFor, propertyMarkerEl, STATUS_HEX, updatePropertyMarkerEl, type RendererProps } from "./shared";

const maplibregl = getMaplibre();
const SELECTED = "#F3E6CC";
const closed = (r: [number, number][]) => (r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1] ? r : [...r, r[0]]);

/**
 * Open-data renderer (MapLibre): satellite imagery, AWS terrain for the 3D mode, and the architectural base.
 * Used for the Architectural mode and as the fallback when Google is unavailable. One map instance; modes switch
 * layer visibility / terrain, never re-create the map.
 */
export default function MapLibreExplorer(p: RendererProps & { note?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<ML.Map | null>(null);
  const [zoom, setZoom] = useState(p.view.current?.zoom ?? p.cfg.zoom);
  const [revealed, setRevealed] = useState(!p.intro);
  const { onFail, onReady } = p;

  useEffect(() => {
    if (!ref.current) return;
    const v = p.view.current;
    let m: ML.Map;
    try {
      m = withTileFallback(
        new maplibregl.Map({
          container: ref.current,
          style: baseStyle(),
          center: v ? [v.lng, v.lat] : [p.cfg.lng, p.cfg.lat],
          zoom: v ? v.zoom : p.cfg.zoom,
          pitch: v ? v.tilt : 0,
          bearing: v ? v.heading : 0,
          attributionControl: false,
          maxPitch: 70,
          cooperativeGestures: true,
        })
      );
    } catch {
      onFail("MapLibre could not start (WebGL unavailable)");
      return;
    }
    m.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: ATTRIBUTION }), "bottom-right");
    m.on("load", () => {
      m.addSource("lx-bnd", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addSource("lx-plots", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addSource("lx-routes", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "lx-routes", type: "line", source: "lx-routes", paint: { "line-color": ["get", "color"], "line-width": 1.6, "line-opacity": 0.6 } });
      m.addLayer({ id: "lx-routes-dash", type: "line", source: "lx-routes", filter: ["==", ["get", "dashed"], true], paint: { "line-color": ["get", "color"], "line-width": 1.6, "line-opacity": 0.6, "line-dasharray": [2, 2] } });
      m.setFilter("lx-routes", ["!=", ["get", "dashed"], true]);
      m.addLayer({ id: "lx-bnd-fill", type: "fill", source: "lx-bnd", paint: { "fill-color": ["case", ["get", "sel"], SELECTED, p.cfg.boundaryColor], "fill-opacity": ["case", ["get", "sel"], Math.min(0.5, p.cfg.boundaryOpacity + 0.14), p.cfg.boundaryOpacity] } });
      m.addLayer({ id: "lx-bnd-line", type: "line", source: "lx-bnd", filter: ["==", ["get", "verified"], true], paint: { "line-color": ["case", ["get", "sel"], SELECTED, p.cfg.boundaryColor], "line-width": ["case", ["get", "sel"], 3, 2] } });
      m.addLayer({ id: "lx-bnd-dash", type: "line", source: "lx-bnd", filter: ["!=", ["get", "verified"], true], paint: { "line-color": ["case", ["get", "sel"], SELECTED, p.cfg.boundaryColor], "line-width": ["case", ["get", "sel"], 3, 2], "line-dasharray": [2, 1.5] } });
      m.addLayer({ id: "lx-plots", type: "line", source: "lx-plots", paint: { "line-color": ["get", "color"], "line-width": 1.2 } });
      m.on("click", "lx-bnd-fill", (e) => {
        const id = e.features?.[0]?.properties?.id;
        if (id) p.onSelect(String(id));
      });
      m.on("mouseenter", "lx-bnd-fill", () => (m.getCanvas().style.cursor = "pointer"));
      m.on("mouseleave", "lx-bnd-fill", () => (m.getCanvas().style.cursor = ""));
      setMap(m);
    });
    m.on("moveend", () => {
      const c = m.getCenter();
      p.view.current = { lat: c.lat, lng: c.lng, zoom: m.getZoom(), heading: m.getBearing(), tilt: m.getPitch() };
      setZoom((z) => (Math.abs(z - m.getZoom()) > 0.3 ? m.getZoom() : z));
    });
    return () => {
      setMap(null);
      m.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one map per mount
  }, []);

  /* base layers per mode (single instance) */
  useEffect(() => {
    if (!map) return;
    const arch = p.mode === "architectural" || p.mode === "roadmap";
    const sat = !arch && canUse("mlSat");
    ARCH_LAYERS.forEach((id) => map.setLayoutProperty(id, "visibility", arch || !sat ? "visible" : "none"));
    map.setLayoutProperty("base-satellite", "visibility", sat ? "visible" : "none");
    map.setPaintProperty("base-satellite", "raster-saturation", -0.15);
    map.setPaintProperty("base-satellite", "raster-brightness-max", 0.95);
    map.setLayoutProperty("base-places", "visibility", p.mode === "satellite" ? "none" : "visible");
    const terrain = p.mode === "3d" && canUse("mlTerrain");
    try {
      map.setTerrain(terrain ? { source: "dem", exaggeration: 1.4 } : null);
      map.setLayoutProperty("hillshade", "visibility", terrain ? "visible" : "none");
    } catch {
      healthFail("mlTerrain", "temporary", "Terrain could not be enabled");
    }
    if (p.mode === "3d") map.easeTo({ pitch: Math.max(map.getPitch(), 55), duration: p.reduced ? 0 : 900 });
  }, [map, p.mode, p.reduced]);

  const fit = (items: ExplorerItem[]) => {
    if (!map) return;
    if (items.length === 1) return focus(items[0]);
    const b = itemsBounds(items);
    if (b) map.fitBounds(b, { padding: p.mobile ? 40 : 90, duration: p.reduced ? 0 : p.cfg.flyMs, pitch: p.mode === "3d" ? 50 : 0, maxZoom: 16 });
  };
  // don't over-zoom past the open imagery's real resolution (Sentinel-2 ≈ 10 m/px) — it would only show blur
  const maxZ = p.mode === "architectural" || p.mode === "roadmap" ? 17.5 : Math.min(17.5, SATELLITE.maxzoom + 1.5);
  const focus = (it: ExplorerItem) => {
    if (!map) return;
    const f = focusFor(it, p.mobile, p.mode === "3d" ? 55 : 0);
    if (it.boundary && it.showBoundary) {
      const b = itemsBounds([it])!;
      map.fitBounds(b, { padding: p.mobile ? 50 : { top: 90, bottom: 90, left: 90, right: 440 }, duration: p.reduced ? 0 : 1600, pitch: p.mode === "3d" ? f.tilt : 0, bearing: f.heading, maxZoom: maxZ });
    } else map.flyTo({ center: [f.lng, f.lat], zoom: Math.min(maxZ, f.zoom), pitch: p.mode === "3d" ? f.tilt : 0, bearing: f.heading, duration: p.reduced ? 0 : 1600 });
  };

  /* intro */
  const introDone = useRef(!p.intro);
  useEffect(() => {
    if (!map || introDone.current) return;
    const el = ref.current?.parentElement;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || introDone.current) return;
        introDone.current = true;
        io.disconnect();
        setRevealed(true);
        window.setTimeout(() => {
          if (p.cfg.autoFit || p.items.length === 1) fit(p.items);
          onReady();
        }, p.reduced ? 0 : Math.min(1400, p.items.length * 90 + 400));
      },
      { threshold: 0.35 }
    );
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once
  }, [map]);
  useEffect(() => {
    if (map && !p.intro) onReady();
  }, [map, p.intro, onReady]);

  /* boundaries, plots, routes */
  useEffect(() => {
    if (!map) return;
    const feats = revealed && p.showBoundaries ? p.items.filter((i) => i.boundary && i.boundary.length > 3 && i.showBoundary) : [];
    (map.getSource("lx-bnd") as ML.GeoJSONSource | undefined)?.setData({
      type: "FeatureCollection",
      features: feats.map((i) => ({ type: "Feature", properties: { id: i.id, verified: i.verified, sel: i.id === p.selected?.id }, geometry: { type: "Polygon", coordinates: [closed(i.boundary!)] } })),
    });
    (map.getSource("lx-plots") as ML.GeoJSONSource | undefined)?.setData({
      type: "FeatureCollection",
      features: (p.selected?.plots ?? []).map((pl) => ({ type: "Feature", properties: { color: STATUS_HEX[pl.availability] }, geometry: { type: "Polygon", coordinates: [closed(pl.ring)] } })),
    });
  }, [map, p.items, p.selected, p.showBoundaries, revealed]);
  useEffect(() => {
    if (!map) return;
    (map.getSource("lx-routes") as ML.GeoJSONSource | undefined)?.setData({
      type: "FeatureCollection",
      features: p.routes.map((r) => ({ type: "Feature", properties: { color: r.color, dashed: r.dashed }, geometry: { type: "MultiLineString", coordinates: r.lines } })),
    });
  }, [map, p.routes]);

  /* markers / clusters */
  const visible = useMemo(() => p.items.filter((i) => i.showMarker || !i.boundary), [p.items]);
  const clusters = useMemo(() => (p.cfg.cluster ? cluster(visible, zoom, 46, p.selected?.id) : visible.map((i) => ({ key: i.id, lat: i.lat, lng: i.lng, items: [i] }))), [visible, zoom, p.cfg.cluster, p.selected?.id]);
  const markers = useRef(new Map<string, { m: ML.Marker; el: HTMLElement; ids: string[] }>());
  useEffect(() => {
    if (!map || !revealed) return;
    const cur = markers.current;
    const keep = new Set(clusters.map((c) => c.key));
    cur.forEach((v, k) => {
      if (!keep.has(k)) {
        v.m.remove();
        cur.delete(k);
      }
    });
    clusters.forEach((c, idx) => {
      if (cur.has(c.key)) return;
      const single = c.items.length === 1;
      const el = single ? propertyMarkerEl(c.items[0], { selected: false, style: p.cfg.markerStyle, delay: p.reduced ? 0 : idx * 90 }) : clusterEl(c.items.length);
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        if (single) p.onSelect(c.items[0].id);
        else fit(c.items);
      });
      const m = new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat([c.lng, c.lat]).addTo(map);
      cur.set(c.key, { m, el, ids: c.items.map((i) => i.id) });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fit/onSelect stable
  }, [map, clusters, revealed, p.cfg.markerStyle]);
  useEffect(() => {
    markers.current.forEach((v) => v.ids.length === 1 && updatePropertyMarkerEl(v.el, v.ids[0] === p.selected?.id));
  }, [p.selected, clusters]);
  useEffect(() => {
    const cur = markers.current;
    return () => {
      cur.forEach((v) => v.m.remove());
      cur.clear();
    };
  }, [map]);

  useEffect(() => {
    if (map && p.selected && revealed) focus(p.selected);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- selection change only
  }, [map, p.selected?.id, revealed]);

  const lastSeq = useRef(p.cmd.seq);
  useEffect(() => {
    if (!map || p.cmd.seq === lastSeq.current) return;
    lastSeq.current = p.cmd.seq;
    const c = p.cmd;
    if (c.type === "fit" || c.type === "reset") fit(p.items);
    else if (c.type === "region") map.flyTo({ center: [p.cfg.lng, p.cfg.lat], zoom: p.cfg.zoom, pitch: p.mode === "3d" ? 45 : 0, bearing: 0, duration: p.reduced ? 0 : 1800 });
    else if (c.type === "zoomIn") map.zoomIn();
    else if (c.type === "zoomOut") map.zoomOut();
    else if (c.type === "top") map.easeTo({ pitch: 0, bearing: 0, duration: p.reduced ? 0 : 800 });
    else if (c.type === "focus" && p.selected) focus(p.selected);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- command-driven
  }, [map, p.cmd]);

  return (
    <div className="absolute inset-0" data-renderer="maplibre">
      <div ref={ref} className="h-full w-full" role="region" aria-label="Open-data map — land explorer" />
      {p.note && (
        <p className="pointer-events-none absolute bottom-9 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-ink/80 px-3 py-1 text-[10px] text-mist" role="note">
          {p.note}
        </p>
      )}
    </div>
  );
}
