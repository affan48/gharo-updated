/// <reference types="google.maps" />
"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { brandPin, useGoogleMap3D } from "@/components/gmap/shared";
import { loadGoogle } from "@/lib/google/maps";
import { type ExplorerItem, type LngLat } from "@/lib/explorer";
import { cluster, focusFor, frameFor, hexA, rangeToZoom, STATUS_HEX, zoomToRange, type RendererProps, type View } from "./shared";

const SELECTED = "#F3E6CC";
const ll = (ring: LngLat[]) => ring.map(([lng, lat]) => ({ lat, lng, altitude: 0 }));

/** Google photorealistic 3D renderer (Map3DElement). One element for the component's lifetime. */
export default function GoogleExplorer3D(p: RendererProps) {
  const ref = useRef<HTMLDivElement>(null);
  const v0 = p.view.current;
  const { map3d, failed } = useGoogleMap3D(
    ref,
    v0
      ? { center: { lat: v0.lat, lng: v0.lng }, range: zoomToRange(v0.zoom, v0.lat), tilt: Math.max(v0.tilt, 45), heading: v0.heading, mode: "HYBRID" }
      : { center: { lat: p.cfg.lat, lng: p.cfg.lng }, range: p.cfg.range, tilt: p.cfg.tilt, heading: p.cfg.heading, mode: "HYBRID" },
    true
  );
  const [lib, setLib] = useState<google.maps.Maps3DLibrary | null>(null);
  const [zoom, setZoom] = useState(v0?.zoom ?? rangeToZoom(p.cfg.range, p.cfg.lat));
  const [revealed, setRevealed] = useState(!p.intro);
  const { onFail, onReady } = p;

  useEffect(() => {
    if (failed) onFail("Google 3D unavailable");
  }, [failed, onFail]);
  useEffect(() => {
    if (!map3d) return;
    let alive = true;
    void loadGoogle("maps3d").then((l) => alive && setLib(l));
    return () => {
      alive = false;
    };
  }, [map3d]);

  const fly = (v: View, ms = p.cfg.flyMs) => {
    if (!map3d) return;
    map3d.flyCameraTo({ endCamera: { center: { lat: v.lat, lng: v.lng, altitude: 0 }, range: zoomToRange(v.zoom, v.lat), tilt: v.tilt, heading: v.heading }, durationMillis: p.reduced ? 0 : Math.max(300, ms) });
  };
  const fit = (items: ExplorerItem[], ms?: number) => {
    if (items.length === 1) return fly(focusFor(items[0], p.mobile, 55), ms);
    const f = frameFor(items, p.mobile);
    if (f) fly({ ...f, zoom: f.zoom - 0.3, tilt: Math.min(55, p.cfg.tilt || 45), heading: p.cfg.heading }, ms);
  };

  /* camera → shared view; range drives clustering (read on steady, not every frame) */
  useEffect(() => {
    if (!map3d) return;
    const on = (e: Event) => {
      if (!(e as Event & { isSteady?: boolean }).isSteady) return;
      const c = map3d.center;
      if (!c) return;
      const z = rangeToZoom(map3d.range ?? 2000, c.lat);
      p.view.current = { lat: c.lat, lng: c.lng, zoom: z, heading: map3d.heading ?? 0, tilt: map3d.tilt ?? 45 };
      setZoom((old) => (Math.abs(old - z) > 0.4 ? z : old));
    };
    map3d.addEventListener("gmp-steadychange", on);
    return () => map3d.removeEventListener("gmp-steadychange", on);
  }, [map3d, p.view]);

  /* intro: regional view → gradual reveal → fly to frame all properties */
  const introDone = useRef(!p.intro);
  useEffect(() => {
    if (!map3d || !lib || introDone.current) return;
    const el = ref.current?.parentElement;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || introDone.current) return;
        introDone.current = true;
        io.disconnect();
        setRevealed(true);
        const wait = p.reduced ? 0 : Math.min(1400, p.items.length * 90 + 500);
        window.setTimeout(() => {
          if (p.cfg.autoFit || p.items.length === 1) fit(p.items);
          window.setTimeout(onReady, p.reduced ? 0 : p.cfg.flyMs);
        }, wait);
      },
      { threshold: 0.35 }
    );
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intro runs once
  }, [map3d, lib]);
  useEffect(() => {
    if (map3d && !p.intro) onReady();
  }, [map3d, p.intro, onReady]);

  /* markers / clusters */
  const visible = useMemo(() => p.items.filter((i) => i.showMarker || !i.boundary), [p.items]);
  const clusters = useMemo(() => (p.cfg.cluster ? cluster(visible, zoom, 52, p.selected?.id) : visible.map((i) => ({ key: i.id, lat: i.lat, lng: i.lng, items: [i] }))), [visible, zoom, p.cfg.cluster, p.selected?.id]);
  const markers = useRef(new Map<string, { m: google.maps.maps3d.Marker3DInteractiveElement; ids: string[]; sel: boolean }>());
  useEffect(() => {
    if (!map3d || !lib || !revealed) return;
    const cur = markers.current;
    const keep = new Set(clusters.map((c) => c.key));
    cur.forEach((v, k) => {
      if (!keep.has(k)) {
        v.m.remove();
        cur.delete(k);
      }
    });
    let cancelled = false;
    clusters.forEach((c, idx) => {
      const single = c.items.length === 1;
      const sel = single && c.items[0].id === p.selected?.id;
      const have = cur.get(c.key);
      if (have && have.sel === sel) return;
      have?.m.remove();
      const m = new lib.Marker3DInteractiveElement({
        position: { lat: c.lat, lng: c.lng, altitude: 0 },
        altitudeMode: "CLAMP_TO_GROUND",
        extruded: sel,
        label: single && c.items[0].showLabel && p.cfg.markerStyle !== "dot" ? c.items[0].name : undefined,
        collisionBehavior: sel ? "REQUIRED" : "OPTIONAL_AND_HIDES_LOWER_PRIORITY",
        sizePreserved: true,
        zIndex: sel ? 20 : single ? 5 : 4,
      } as google.maps.maps3d.Marker3DInteractiveElementOptions);
      m.addEventListener("gmp-click", () => (single ? p.onSelect(c.items[0].id) : fit(c.items, 1200)));
      cur.set(c.key, { m, ids: c.items.map((i) => i.id), sel });
      void brandPin(single ? { gold: c.items[0].availability === "available" || sel, scale: sel ? 1.35 : 1 } : { glyph: String(c.items.length), scale: 1.15 }).then((pin) => {
        if (cancelled || !pin) return;
        m.append(pin);
        window.setTimeout(() => !cancelled && cur.get(c.key)?.m === m && map3d.append(m), have || p.reduced ? 0 : idx * 90);
      });
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fit/onSelect stable
  }, [map3d, lib, clusters, revealed, p.selected?.id, p.cfg.markerStyle]);
  useEffect(() => {
    const cur = markers.current;
    return () => {
      cur.forEach((v) => v.m.remove());
      cur.clear();
    };
  }, [map3d]);

  /* boundaries (saved polygons only). 3D lines cannot be dashed: approximate boundaries use a lighter, thinner stroke. */
  const shapes = useRef(new Map<string, { fill: google.maps.maps3d.Polygon3DInteractiveElement; line: google.maps.maps3d.Polyline3DElement; it: ExplorerItem }>());
  useEffect(() => {
    if (!map3d || !lib) return;
    const cur = shapes.current;
    const want = new Map(p.items.filter((i) => i.boundary && i.boundary.length > 3).map((i) => [i.id, i]));
    cur.forEach((v, k) => {
      if (!want.has(k)) {
        v.fill.remove();
        v.line.remove();
        cur.delete(k);
      }
    });
    want.forEach((it, id) => {
      if (cur.has(id)) return;
      const fill = new lib.Polygon3DInteractiveElement({ outerCoordinates: ll(it.boundary!), altitudeMode: "CLAMP_TO_GROUND", fillColor: hexA(p.cfg.boundaryColor, p.cfg.boundaryOpacity), strokeColor: "rgba(0,0,0,0)", strokeWidth: 0 } as google.maps.maps3d.Polygon3DElementOptions);
      fill.addEventListener("gmp-click", () => p.onSelect(id));
      const line = new lib.Polyline3DElement({ coordinates: ll([...it.boundary!, it.boundary![0]]), altitudeMode: "CLAMP_TO_GROUND", strokeColor: hexA(p.cfg.boundaryColor, it.verified ? 0.95 : 0.6), strokeWidth: it.verified ? 3 : 2, drawsOccludedSegments: true } as google.maps.maps3d.Polyline3DElementOptions);
      cur.set(id, { fill, line, it });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onSelect stable
  }, [map3d, lib, p.items, p.cfg.boundaryColor, p.cfg.boundaryOpacity]);
  useEffect(() => {
    if (!map3d) return;
    shapes.current.forEach((v, id) => {
      const on = revealed && p.showBoundaries && v.it.showBoundary;
      const sel = id === p.selected?.id;
      v.fill.fillColor = sel ? hexA(SELECTED, Math.min(0.5, p.cfg.boundaryOpacity + 0.14)) : hexA(p.cfg.boundaryColor, p.cfg.boundaryOpacity);
      v.line.strokeColor = sel ? SELECTED : hexA(p.cfg.boundaryColor, v.it.verified ? 0.95 : 0.6);
      v.line.strokeWidth = sel ? 4 : v.it.verified ? 3 : 2;
      for (const el of [v.fill, v.line]) {
        if (on && !el.isConnected) map3d.append(el);
        if (!on && el.isConnected) el.remove();
      }
    });
  }, [map3d, lib, revealed, p.showBoundaries, p.selected, p.items, p.cfg.boundaryColor, p.cfg.boundaryOpacity]);
  useEffect(() => {
    const cur = shapes.current;
    return () => {
      cur.forEach((v) => {
        v.fill.remove();
        v.line.remove();
      });
      cur.clear();
    };
  }, [map3d]);

  /* subdivision plots of the selected property */
  useEffect(() => {
    if (!map3d || !lib || !p.selected?.plots?.length) return;
    const els = p.selected.plots.map((pl) => {
      const e = new lib.Polygon3DElement({ outerCoordinates: ll(pl.ring), altitudeMode: "CLAMP_TO_GROUND", fillColor: hexA(STATUS_HEX[pl.availability], 0.16), strokeColor: STATUS_HEX[pl.availability], strokeWidth: 1.5, drawsOccludedSegments: true } as google.maps.maps3d.Polygon3DElementOptions);
      map3d.append(e);
      return e;
    });
    return () => els.forEach((e) => e.remove());
  }, [map3d, lib, p.selected]);

  /* regional infrastructure context */
  useEffect(() => {
    if (!map3d || !lib) return;
    const els = p.routes.flatMap((r) =>
      r.lines.map((l) => {
        const e = new lib.Polyline3DElement({ coordinates: ll(l), altitudeMode: "CLAMP_TO_GROUND", strokeColor: hexA(r.color, r.dashed ? 0.45 : 0.6), strokeWidth: 2 } as google.maps.maps3d.Polyline3DElementOptions);
        map3d.append(e);
        return e;
      })
    );
    return () => els.forEach((e) => e.remove());
  }, [map3d, lib, p.routes]);

  /* selection → fly */
  useEffect(() => {
    if (map3d && p.selected && revealed) fly(focusFor(p.selected, p.mobile, 55), Math.min(2200, p.cfg.flyMs));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- selection change only
  }, [map3d, p.selected?.id, revealed]);

  /* commands */
  const lastSeq = useRef(p.cmd.seq);
  useEffect(() => {
    if (!map3d || p.cmd.seq === lastSeq.current) return;
    lastSeq.current = p.cmd.seq;
    const c = p.cmd;
    const center = map3d.center ?? { lat: p.cfg.lat, lng: p.cfg.lng, altitude: 0 };
    const range = map3d.range ?? p.cfg.range;
    if (c.type === "fit" || c.type === "reset") fit(p.items, 1600);
    else if (c.type === "region") map3d.flyCameraTo({ endCamera: { center: { lat: p.cfg.lat, lng: p.cfg.lng, altitude: 0 }, range: p.cfg.range, tilt: p.cfg.tilt, heading: p.cfg.heading }, durationMillis: p.reduced ? 0 : 2000 });
    else if (c.type === "zoomIn" || c.type === "zoomOut") map3d.flyCameraTo({ endCamera: { center, range: Math.min(400_000, Math.max(80, range * (c.type === "zoomIn" ? 0.6 : 1.6))), tilt: map3d.tilt ?? 45, heading: map3d.heading ?? 0 }, durationMillis: p.reduced ? 0 : 500 });
    else if (c.type === "top") map3d.flyCameraTo({ endCamera: { center, range, tilt: 0, heading: 0 }, durationMillis: p.reduced ? 0 : 900 });
    else if (c.type === "focus" && p.selected) fly(focusFor(p.selected, p.mobile, 55), 1400);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- command-driven
  }, [map3d, p.cmd]);

  return (
    <div className="absolute inset-0" data-renderer="google-3d">
      <div ref={ref} className="h-full w-full" role="region" aria-label="Google 3D map — land explorer" />
      {!map3d && !failed && <div className="pointer-events-none absolute inset-0 animate-pulse bg-ink-2/60" aria-hidden />}
    </div>
  );
}
