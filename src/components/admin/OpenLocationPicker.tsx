"use client";
import { useEffect, useRef } from "react";
import type * as ML from "maplibre-gl";
import { getMaplibre, withTileFallback } from "@/lib/maplibre";
import { ARCH_LAYERS, baseStyle } from "@/components/map/mapStyle";

const maplibregl = getMaplibre();

/** Open-data picker (satellite imagery): used when Google Maps is not configured or unavailable. Click / drag the pin. */
export default function OpenLocationPicker({ lat, lng, valid, onChange, height }: { lat: number; lng: number; valid: boolean; onChange: (lat: number, lng: number) => void; height: number }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<ML.Map | null>(null);
  const marker = useRef<ML.Marker | null>(null);
  const change = useRef(onChange);
  useEffect(() => {
    change.current = onChange;
  });
  useEffect(() => {
    if (!el.current) return;
    let m: ML.Map;
    try {
      m = withTileFallback(new maplibregl.Map({ container: el.current, style: baseStyle(), center: valid ? [lng, lat] : [67.5931, 24.742], zoom: valid ? 15 : 11, attributionControl: { compact: true } }));
    } catch {
      return;
    }
    map.current = m;
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    m.on("load", () => {
      ARCH_LAYERS.forEach((id) => m.setLayoutProperty(id, "visibility", "none"));
      m.setLayoutProperty("base-satellite", "visibility", "visible");
    });
    const mk = new maplibregl.Marker({ color: "#B9A17C", draggable: true }).setLngLat(valid ? [lng, lat] : [67.5931, 24.742]).addTo(m);
    marker.current = mk;
    mk.on("dragend", () => {
      const p = mk.getLngLat();
      change.current(+p.lat.toFixed(6), +p.lng.toFixed(6));
    });
    m.on("click", (e) => {
      mk.setLngLat(e.lngLat);
      change.current(+e.lngLat.lat.toFixed(6), +e.lngLat.lng.toFixed(6));
    });
    return () => {
      m.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one map per mount
  }, []);
  useEffect(() => {
    if (!valid || !marker.current || !map.current) return;
    marker.current.setLngLat([lng, lat]);
    if (!map.current.getBounds().contains([lng, lat])) map.current.panTo([lng, lat]);
  }, [lat, lng, valid]);
  return <div ref={el} className="w-full overflow-hidden rounded-md border border-slate-300 bg-slate-100" style={{ height }} role="application" aria-label="Location picker map (open data) — click to place the pin, drag to adjust" />;
}
