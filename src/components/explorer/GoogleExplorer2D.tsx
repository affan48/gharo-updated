/// <reference types="google.maps" />
"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useGoogleMap2D } from "@/components/gmap/shared";
import { itemsBounds, type ExplorerItem, type LngLat } from "@/lib/explorer";
import { cluster, clusterEl, focusFor, propertyMarkerEl, STATUS_HEX, updatePropertyMarkerEl, type RendererProps } from "./shared";

const SELECTED = "#F3E6CC";
const toPath = (ring: LngLat[]) => ring.map(([lng, lat]) => ({ lat, lng }));
const bounds = (pts: LngLat[]) => {
  const b = new google.maps.LatLngBounds();
  pts.forEach(([lng, lat]) => b.extend({ lat, lng }));
  return b;
};

/** Google Maps 2D renderer (Hybrid / Satellite / Street). One map instance for the component's lifetime. */
export default function GoogleExplorer2D(p: RendererProps) {
  const ref = useRef<HTMLDivElement>(null);
  const v0 = p.view.current;
  const { map, failed } = useGoogleMap2D(
    ref,
    { center: v0 ? { lat: v0.lat, lng: v0.lng } : { lat: p.cfg.lat, lng: p.cfg.lng }, zoom: v0 ? Math.round(v0.zoom) : p.cfg.zoom, mode: p.mode === "roadmap" || p.mode === "satellite" ? p.mode : "hybrid", gesture: "cooperative" },
    true
  );
  const [zoom, setZoom] = useState(v0?.zoom ?? p.cfg.zoom);
  const [revealed, setRevealed] = useState(!p.intro);
  const { onFail, onReady } = p;

  useEffect(() => {
    if (failed) onFail("Google 2D unavailable");
  }, [failed, onFail]);

  /* camera → shared view; zoom drives clustering */
  useEffect(() => {
    if (!map) return;
    const l = map.addListener("idle", () => {
      const c = map.getCenter();
      if (!c) return;
      const z = map.getZoom() ?? 12;
      p.view.current = { lat: c.lat(), lng: c.lng(), zoom: z, heading: map.getHeading() ?? 0, tilt: map.getTilt() ?? 0 };
      setZoom(z);
    });
    return () => l.remove();
  }, [map, p.view]);

  useEffect(() => {
    if (map) map.setMapTypeId(p.mode === "roadmap" || p.mode === "satellite" ? p.mode : "hybrid");
  }, [map, p.mode]);

  const fit = (items: ExplorerItem[]) => {
    if (!map) return;
    if (items.length === 1) return focus(items[0]);
    const b = itemsBounds(items);
    if (b) map.fitBounds(bounds([b[0], b[1]]), p.mobile ? 40 : 90);
  };
  const focus = (it: ExplorerItem) => {
    if (!map) return;
    if (it.boundary && it.showBoundary) map.fitBounds(bounds(it.boundary), p.mobile ? 50 : { top: 90, bottom: 90, left: 90, right: 440 });
    else {
      const f = focusFor(it, p.mobile);
      map.panTo({ lat: f.lat, lng: f.lng });
      map.setZoom(Math.round(Math.min(17, f.zoom)));
    }
  };

  /* intro: regional view → reveal markers gradually → fit all (or focus the single property) */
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
        const wait = p.reduced ? 0 : Math.min(1400, p.items.length * 90 + 400);
        window.setTimeout(() => {
          if (p.cfg.autoFit || p.items.length === 1) fit(p.items);
          onReady();
        }, wait);
      },
      { threshold: 0.35 }
    );
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intro runs once, when the map is ready
  }, [map]);
  useEffect(() => {
    if (map && !p.intro) onReady();
  }, [map, p.intro, onReady]);

  /* markers + clusters (updated in place, keyed) */
  const markers = useRef(new Map<string, { m: google.maps.marker.AdvancedMarkerElement; el: HTMLElement; ids: string[] }>());
  const visible = useMemo(() => p.items.filter((i) => i.showMarker || !i.boundary), [p.items]);
  const clusters = useMemo(() => (p.cfg.cluster ? cluster(visible, zoom, 46, p.selected?.id) : visible.map((i) => ({ key: i.id, lat: i.lat, lng: i.lng, items: [i] }))), [visible, zoom, p.cfg.cluster, p.selected?.id]);
  useEffect(() => {
    if (!map || !revealed) return;
    const cur = markers.current;
    const keep = new Set(clusters.map((c) => c.key));
    cur.forEach((v, k) => {
      if (!keep.has(k)) {
        v.m.map = null;
        cur.delete(k);
      }
    });
    clusters.forEach((c, idx) => {
      if (cur.has(c.key)) return;
      const single = c.items.length === 1;
      const el = single ? propertyMarkerEl(c.items[0], { selected: false, style: p.cfg.markerStyle, delay: p.reduced ? 0 : idx * 90 }) : clusterEl(c.items.length);
      el.classList.add("lx-g");
      const m = new google.maps.marker.AdvancedMarkerElement({ map, position: { lat: c.lat, lng: c.lng }, content: el, title: single ? c.items[0].name : `${c.items.length} properties`, zIndex: single ? 5 : 4, gmpClickable: true });
      m.addListener("click", () => {
        if (single) p.onSelect(c.items[0].id);
        else fit(c.items);
      });
      cur.set(c.key, { m, el, ids: c.items.map((i) => i.id) });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fit/onSelect are stable in effect
  }, [map, clusters, revealed, p.cfg.markerStyle]);
  useEffect(() => {
    markers.current.forEach((v) => {
      if (v.ids.length === 1) {
        updatePropertyMarkerEl(v.el, v.ids[0] === p.selected?.id);
        v.m.zIndex = v.ids[0] === p.selected?.id ? 20 : 5;
      }
    });
  }, [p.selected, clusters]);
  useEffect(() => {
    const cur = markers.current;
    return () => {
      cur.forEach((v) => (v.m.map = null));
      cur.clear();
    };
  }, [map]);

  /* boundaries: saved polygons only; verified = solid, approximate = dashed */
  const shapes = useRef(new Map<string, { fill: google.maps.Polygon; line: google.maps.Polyline; it: ExplorerItem }>());
  useEffect(() => {
    if (!map) return;
    const cur = shapes.current;
    const want = new Map(p.items.filter((i) => i.boundary && i.boundary.length > 3).map((i) => [i.id, i]));
    cur.forEach((v, k) => {
      if (!want.has(k)) {
        v.fill.setMap(null);
        v.line.setMap(null);
        cur.delete(k);
      }
    });
    want.forEach((it, id) => {
      if (cur.has(id)) return;
      const path = toPath(it.boundary!);
      const fill = new google.maps.Polygon({ map, paths: path, strokeOpacity: 0, fillColor: p.cfg.boundaryColor, fillOpacity: p.cfg.boundaryOpacity, zIndex: 1, clickable: true });
      fill.addListener("click", () => p.onSelect(id));
      const dash = { path: "M 0,-1 0,1", strokeOpacity: 1, scale: 2 };
      const line = new google.maps.Polyline({
        map,
        path: [...path, path[0]],
        strokeColor: p.cfg.boundaryColor,
        strokeOpacity: it.verified ? 0.95 : 0,
        strokeWeight: 2,
        icons: it.verified ? [] : [{ icon: dash, offset: "0", repeat: "10px" }],
        zIndex: 2,
        clickable: false,
      });
      cur.set(id, { fill, line, it });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onSelect is stable
  }, [map, p.items, p.cfg.boundaryColor, p.cfg.boundaryOpacity]);
  useEffect(() => {
    shapes.current.forEach((v, id) => {
      const on = revealed && p.showBoundaries && v.it.showBoundary;
      const sel = id === p.selected?.id;
      v.fill.setVisible(on);
      v.line.setVisible(on);
      v.fill.setOptions({ fillOpacity: sel ? Math.min(0.5, p.cfg.boundaryOpacity + 0.14) : p.cfg.boundaryOpacity, fillColor: sel ? SELECTED : p.cfg.boundaryColor });
      v.line.setOptions({ strokeColor: sel ? SELECTED : p.cfg.boundaryColor, strokeWeight: sel ? 3 : 2, ...(v.it.verified ? {} : { icons: [{ icon: { path: "M 0,-1 0,1", strokeOpacity: 1, strokeColor: sel ? SELECTED : p.cfg.boundaryColor, scale: sel ? 3 : 2 }, offset: "0", repeat: "10px" }] }) });
    });
  }, [revealed, p.showBoundaries, p.selected, p.items, p.cfg.boundaryColor, p.cfg.boundaryOpacity]);
  useEffect(() => {
    const cur = shapes.current;
    return () => {
      cur.forEach((v) => {
        v.fill.setMap(null);
        v.line.setMap(null);
      });
      cur.clear();
    };
  }, [map]);

  /* subdivision plots of the selected property (only when enabled for it) */
  useEffect(() => {
    if (!map || !p.selected?.plots?.length) return;
    const polys = p.selected.plots.map((pl) => new google.maps.Polygon({ map, paths: toPath(pl.ring), strokeColor: STATUS_HEX[pl.availability], strokeWeight: 1.2, fillColor: STATUS_HEX[pl.availability], fillOpacity: 0.14, zIndex: 3, clickable: false }));
    return () => polys.forEach((x) => x.setMap(null));
  }, [map, p.selected]);

  /* regional infrastructure (N-5, M-9, ML-1) — context lines */
  useEffect(() => {
    if (!map) return;
    const lines = p.routes.flatMap((r) =>
      r.lines.map(
        (l) =>
          new google.maps.Polyline({
            map,
            path: l.map(([lng, lat]) => ({ lat, lng })),
            strokeColor: r.color,
            strokeOpacity: r.dashed ? 0 : 0.55,
            strokeWeight: 1.4,
            icons: r.dashed ? [{ icon: { path: "M 0,-1 0,1", strokeOpacity: 0.7, scale: 1.5 }, offset: "0", repeat: "8px" }] : [],
            clickable: false,
            zIndex: 0,
          })
      )
    );
    return () => lines.forEach((l) => l.setMap(null));
  }, [map, p.routes]);

  /* selection → fly */
  useEffect(() => {
    if (map && p.selected && revealed) focus(p.selected);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- focus on selection change only
  }, [map, p.selected?.id, revealed]);

  /* toolbar commands */
  const lastSeq = useRef(p.cmd.seq);
  useEffect(() => {
    if (!map || p.cmd.seq === lastSeq.current) return;
    lastSeq.current = p.cmd.seq;
    const c = p.cmd;
    if (c.type === "fit" || c.type === "reset") fit(p.items);
    else if (c.type === "region") {
      map.panTo({ lat: p.cfg.lat, lng: p.cfg.lng });
      map.setZoom(Math.round(p.cfg.zoom));
    } else if (c.type === "zoomIn" || c.type === "zoomOut") map.setZoom((map.getZoom() ?? 12) + (c.type === "zoomIn" ? 1 : -1));
    else if (c.type === "top") {
      map.setTilt(0);
      map.setHeading(0);
    } else if (c.type === "focus" && p.selected) focus(p.selected);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- command-driven
  }, [map, p.cmd]);

  return (
    <div className="absolute inset-0" data-renderer="google-2d">
      <div ref={ref} className="h-full w-full" role="region" aria-label="Google map — land explorer" />
      {p.items.length > 0 && !map && !failed && <div className="pointer-events-none absolute inset-0 animate-pulse bg-ink-2/60" aria-hidden />}
    </div>
  );
}
