/// <reference types="google.maps" />
"use client";
import { useEffect, useRef, useState } from "react";
import { loadGoogle, ringExtentMeters, ringToPath, type LngLat } from "@/lib/google/maps";
import { brandPin, markerEl, ModeToolbar, ToolButton, useGoogleMap2D, useGoogleMap3D, type AnyMode, type Mode2D } from "./shared";

/**
 * Google map for one location (property / office / admin preview): marker, optional verified boundary,
 * 2D Hybrid / Satellite / Map and Google 3D, top-down and reset. Boundaries are drawn ONLY when supplied —
 * never inferred from imagery.
 */
export default function GPropertyMap({
  lat,
  lng,
  label,
  polygon,
  boundaryNote,
  zoom = 16,
  mode: initialMode = "hybrid",
  onFail,
  className = "h-[50svh] min-h-[340px]",
}: {
  lat: number;
  lng: number;
  label?: string;
  polygon?: LngLat[] | null;
  boundaryNote?: string;
  zoom?: number;
  mode?: AnyMode;
  onFail?: () => void;
  className?: string;
}) {
  const ref2d = useRef<HTMLDivElement>(null);
  const ref3d = useRef<HTMLDivElement>(null);
  const [rawMode, setMode] = useState<AnyMode>(initialMode);
  const [want3d, setWant3d] = useState(initialMode === "3d");
  const start2d: Mode2D = initialMode === "3d" ? "hybrid" : initialMode;
  // start wider, then fly in to the property once the map is visible
  const { map, failed } = useGoogleMap2D(ref2d, { center: { lat, lng }, zoom: Math.max(3, zoom - 4), mode: start2d });
  const extent = polygon?.length ? ringExtentMeters(polygon) : 0;
  const range = Math.max(600, extent * 3.2 || 1800);
  const { map3d, failed: failed3d } = useGoogleMap3D(ref3d, { center: { lat, lng }, range, tilt: 55, heading: 0, mode: "HYBRID" }, want3d);
  const mode: AnyMode = failed3d && rawMode === "3d" ? "hybrid" : rawMode; // 3D unsupported → same place in 2D

  useEffect(() => {
    if (failed) onFail?.();
  }, [failed, onFail]);

  // 2D overlays (once)
  useEffect(() => {
    if (!map) return;
    const marker = new google.maps.marker.AdvancedMarkerElement({ map, position: { lat, lng }, title: label, content: markerEl({ kind: "brand", label }) });
    let poly: google.maps.Polygon | null = null;
    const path = polygon?.length ? ringToPath(polygon) : [];
    if (path.length >= 3) poly = new google.maps.Polygon({ map, paths: path, strokeColor: "#E8D4AE", strokeWeight: 2.2, strokeOpacity: 0.95, fillColor: "#B9A17C", fillOpacity: 0.16, clickable: false });
    // fly-in: smooth zoom towards the property, then frame its boundary (if any)
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const from = map.getZoom() ?? zoom - 4;
    const finish = () => {
      if (path.length >= 3) {
        const b = new google.maps.LatLngBounds();
        path.forEach((p) => b.extend(p));
        b.extend({ lat, lng });
        map.fitBounds(b, 60);
      } else map.moveCamera({ center: { lat, lng }, zoom });
    };
    let raf = 0;
    if (reduced) finish();
    else {
      const t0 = performance.now();
      const dur = 2200;
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / dur);
        const e = 1 - Math.pow(1 - t, 3);
        map.moveCamera({ center: { lat, lng }, zoom: from + (zoom - from) * e });
        if (t < 1) raf = requestAnimationFrame(step);
        else finish();
      };
      raf = requestAnimationFrame(step);
    }
    return () => {
      cancelAnimationFrame(raf);
      marker.map = null;
      poly?.setMap(null);
    };
  }, [map, lat, lng, label, polygon, zoom]);

  // 3D overlays (once, when the 3D map exists)
  useEffect(() => {
    if (!map3d) return;
    let cancelled = false;
    const added: Element[] = [];
    (async () => {
      const lib = await loadGoogle("maps3d");
      if (!lib || cancelled) return;
      const m = new lib.Marker3DElement({ position: { lat, lng, altitude: 0 }, altitudeMode: "CLAMP_TO_GROUND", label: label ?? "", extruded: true } as google.maps.maps3d.Marker3DElementOptions);
      const pin = await brandPin({ gold: true, scale: 1.2 });
      if (pin) m.append(pin);
      map3d.append(m);
      added.push(m);
      const path = polygon?.length ? ringToPath(polygon) : [];
      if (path.length >= 3) {
        const pg = new lib.Polygon3DElement({ outerCoordinates: path.map((p) => ({ ...p, altitude: 0 })), altitudeMode: "CLAMP_TO_GROUND", fillColor: "rgba(185,161,124,0.22)", strokeColor: "#E8D4AE", strokeWidth: 3, drawsOccludedSegments: true } as google.maps.maps3d.Polygon3DElementOptions);
        map3d.append(pg);
        added.push(pg);
      }
    })();
    return () => {
      cancelled = true;
      added.forEach((e) => e.remove());
    };
  }, [map3d, lat, lng, label, polygon]);

  const choose = (m: AnyMode | "architectural") => {
    if (m === "architectural") return;
    setMode(m);
    if (m === "3d") setWant3d(true);
    else map?.setMapTypeId(m);
  };
  const topDown = () => {
    if (mode === "3d") map3d?.flyCameraTo({ endCamera: { center: { lat, lng, altitude: 0 }, range, tilt: 0, heading: 0 }, durationMillis: 1200 });
    else {
      map?.setTilt(0);
      map?.setHeading(0);
    }
  };
  const reset = () => {
    if (mode === "3d") map3d?.flyCameraTo({ endCamera: { center: { lat, lng, altitude: 0 }, range, tilt: 55, heading: 0 }, durationMillis: 1400 });
    else {
      map?.setHeading(0);
      map?.setTilt(0);
      map?.panTo({ lat, lng });
      map?.setZoom(zoom);
    }
  };

  return (
    <div className={`relative overflow-hidden border hairline bg-ink-2 ${className}`}>
      <div ref={ref2d} className={`absolute inset-0 ${mode === "3d" ? "invisible" : ""}`} role="region" aria-label={`Map — ${label ?? "location"}`} />
      <div ref={ref3d} className={`absolute inset-0 ${mode === "3d" ? "" : "invisible"}`} aria-label={`3D map — ${label ?? "location"}`} />
      <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-start p-2 md:p-3">
        <ModeToolbar
          mode={mode}
          onMode={choose}
          modes={[
            { id: "hybrid", label: "Hybrid" },
            { id: "satellite", label: "Satellite" },
            { id: "roadmap", label: "Map" },
            ...(failed3d ? [] : [{ id: "3d" as const, label: "3D" }]),
          ]}
          extra={
            <>
              <ToolButton onClick={topDown} label="Top-down view">
                Top
              </ToolButton>
              <ToolButton onClick={reset} label="Reset view">
                Reset
              </ToolButton>
            </>
          }
        />
      </div>
      {boundaryNote && <p className="pointer-events-none absolute bottom-8 left-2 rounded-full bg-ink/80 px-3 py-1 text-[10px] text-gold">{boundaryNote}</p>}
    </div>
  );
}
