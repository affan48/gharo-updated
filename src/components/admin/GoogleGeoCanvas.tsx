/// <reference types="google.maps" />
"use client";
import { useEffect, useRef } from "react";
import type { Ring } from "@/lib/geometry";
import { useGoogleMap2D } from "@/components/gmap/shared";

const toPath = (r: Ring) => (r.length > 1 && r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1] ? r.slice(0, -1) : r).map(([lng, lat]) => ({ lat, lng }));
const fromPath = (p: google.maps.MVCArray<google.maps.LatLng>) => p.getArray().map((ll) => [+ll.lng().toFixed(7), +ll.lat().toFixed(7)] as [number, number]);

/**
 * Google satellite canvas for the boundary/plot editor. Uses the supported `editable` polygon API
 * (drag vertices, drag mid-points to add, right-click a vertex to delete) — not the deprecated Drawing Library.
 * Drawing new boundaries is click-to-add (state owned by GeoEditor). Geometry is validated by GeoEditor.
 */
export default function GoogleGeoCanvas({
  ring,
  drawing,
  onAddPoint,
  onEdit,
  fitKey,
  center,
  height,
  onFail,
}: {
  ring: Ring | null;
  drawing: Ring | null;
  onAddPoint: (p: [number, number]) => void;
  onEdit: (open: [number, number][]) => void;
  fitKey: number;
  center: [number, number];
  height: number;
  onFail: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const start = ring?.length ? { lat: ring[0][1], lng: ring[0][0] } : { lat: center[1], lng: center[0] };
  const { map, failed } = useGoogleMap2D(ref, { center: start, zoom: ring ? 17 : 15, mode: "satellite", gesture: "greedy" });
  const poly = useRef<google.maps.Polygon | null>(null);
  const line = useRef<google.maps.Polyline | null>(null);
  const cb = useRef({ onAddPoint, onEdit, drawing });
  const syncing = useRef(false);
  useEffect(() => {
    cb.current = { onAddPoint, onEdit, drawing };
  });
  useEffect(() => {
    if (failed) onFail();
  }, [failed, onFail]);

  useEffect(() => {
    if (!map) return;
    map.setOptions({ disableDoubleClickZoom: true, draggableCursor: "crosshair" });
    poly.current = new google.maps.Polygon({ map, editable: true, strokeColor: "#F3D9A4", strokeWeight: 2, fillColor: "#B9A17C", fillOpacity: 0.2 });
    // an explicit (empty) path: with `paths: []` Google creates no path and getPath() is undefined
    poly.current.setPath(new google.maps.MVCArray<google.maps.LatLng>());
    line.current = new google.maps.Polyline({ map, path: [], strokeColor: "#F3D9A4", strokeWeight: 2 });
    const emit = () => {
      if (syncing.current || !poly.current) return;
      cb.current.onEdit(fromPath(poly.current.getPath()));
    };
    const wire = () => {
      const path = poly.current?.getPath();
      if (!path) return; // Google failing (auth/quota): no path object — the editor falls back
      ["set_at", "insert_at", "remove_at"].forEach((ev) => google.maps.event.addListener(path, ev, emit));
    };
    wire();
    poly.current.addListener("contextmenu", (e: google.maps.PolyMouseEvent) => {
      if (e.vertex == null || !poly.current) return;
      const path = poly.current.getPath();
      if (path.getLength() > 3) path.removeAt(e.vertex);
    });
    const click = map.addListener("click", (e: google.maps.MapMouseEvent) => {
      if (!cb.current.drawing || !e.latLng) return;
      cb.current.onAddPoint([+e.latLng.lng().toFixed(7), +e.latLng.lat().toFixed(7)]);
    });
    return () => {
      click.remove();
      poly.current?.setMap(null);
      line.current?.setMap(null);
    };
  }, [map]);

  // reflect external state (import, manual coordinates, clear, finish drawing)
  useEffect(() => {
    if (!poly.current || !line.current) return;
    const want = ring ? toPath(ring) : [];
    if (!poly.current.getPath()) return;
    const cur = fromPath(poly.current.getPath());
    const same = cur.length === want.length && cur.every((p, i) => Math.abs(p[0] - want[i].lng) < 1e-7 && Math.abs(p[1] - want[i].lat) < 1e-7);
    if (!same) {
      syncing.current = true;
      const path = poly.current.getPath();
      path.clear();
      want.forEach((p) => path.push(new google.maps.LatLng(p.lat, p.lng)));
      syncing.current = false;
    }
    poly.current.setOptions({ editable: !drawing, visible: !drawing });
    line.current.setPath(drawing ? drawing.map(([lng, lat]) => ({ lat, lng })) : []);
  }, [ring, drawing, map]);

  useEffect(() => {
    if (!map || !ring?.length) return;
    const b = new google.maps.LatLngBounds();
    toPath(ring).forEach((p) => b.extend(p));
    map.fitBounds(b, 50);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refit only on explicit requests (load/import/apply)
  }, [map, fitKey]);

  return <div ref={ref} className="w-full overflow-hidden rounded-md border border-slate-300 bg-slate-100" style={{ height }} role="application" aria-label="Boundary editor on Google satellite imagery" />;
}
