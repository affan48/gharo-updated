"use client";
import { useEffect, useState } from "react";
import { staticLayers, type GeoLayers } from "@/lib/geo-layers";

export type ClientGeoLayers = GeoLayers;

const initial: ClientGeoLayers = staticLayers();
let cache: ClientGeoLayers | null = null;

/** OSM-derived layers immediately; replaced by admin-managed layers from /api/geo when available. */
export function useGeoLayers() {
  const [layers, setLayers] = useState<ClientGeoLayers>(cache ?? initial);
  useEffect(() => {
    if (cache) return;
    let alive = true;
    fetch("/api/geo")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: ClientGeoLayers | null) => {
        if (!d || !alive) return;
        cache = d;
        setLayers(d);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return layers;
}
