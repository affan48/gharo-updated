/// <reference types="google.maps" />
"use client";
/* eslint-disable @next/next/no-img-element -- listing images may be admin-uploaded /media files */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { boundsOf } from "@/lib/google/maps";
import { LocationActions, markerEl, ModeToolbar, ToolButton, useGoogleMap2D, type Mode2D } from "./shared";

export interface MapListing {
  id: string;
  title: string;
  lat: number;
  lng: number;
  href: string;
  image?: string;
  category?: string;
  location?: string;
  area?: string;
  price?: string;
  availability?: string;
  isDemo?: boolean;
}

/** Google Dynamic Map of listings (properties or rentals). Created once; markers diffed on filter changes. */
export default function GListingsMap({
  items,
  mode: initialMode = "hybrid",
  selectedId,
  onSelect,
  onFail,
  label = "Map of listed properties",
}: {
  items: MapListing[];
  mode?: Mode2D;
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  onFail?: () => void;
  label?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const valid = useMemo(() => items.filter((i) => Number.isFinite(i.lat) && Number.isFinite(i.lng) && Math.abs(i.lat) <= 90 && Math.abs(i.lng) <= 180), [items]);
  const first = valid[0];
  const { map, failed } = useGoogleMap2D(ref, { center: first ? { lat: first.lat, lng: first.lng } : { lat: 24.742, lng: 67.5931 }, zoom: 10, mode: initialMode });
  const [mode, setMode] = useState<Mode2D>(initialMode);
  const [localSel, setLocalSel] = useState<string | null>(null);
  const sel = selectedId !== undefined ? selectedId : localSel;
  const select = (id: string | null) => (onSelect ? onSelect(id) : setLocalSel(id));
  const markers = useRef(new Map<string, google.maps.marker.AdvancedMarkerElement>());
  const selRef = useRef(select);
  useEffect(() => {
    selRef.current = select;
  });

  useEffect(() => {
    if (failed) onFail?.();
  }, [failed, onFail]);

  // diff markers against the filtered items (no map re-creation)
  useEffect(() => {
    if (!map) return;
    const keep = new Set(valid.map((i) => i.id));
    for (const [id, m] of markers.current) if (!keep.has(id)) {
      m.map = null;
      markers.current.delete(id);
    }
    for (const it of valid) {
      let m = markers.current.get(it.id);
      if (!m) {
        m = new google.maps.marker.AdvancedMarkerElement({ map, position: { lat: it.lat, lng: it.lng }, title: it.title, content: markerEl({ kind: "property", status: it.availability, label: it.title.length > 26 ? it.title.slice(0, 24) + "…" : it.title }), gmpClickable: true });
        m.addListener("click", () => selRef.current(it.id));
        markers.current.set(it.id, m);
      }
    }
    if (valid.length) {
      if (valid.length === 1) {
        map.panTo({ lat: valid[0].lat, lng: valid[0].lng });
        map.setZoom(15);
      } else map.fitBounds(boundsOf(valid.map((v) => ({ lat: v.lat, lng: v.lng }))), 70);
    }
  }, [map, valid]);

  useEffect(() => {
    for (const [id, m] of markers.current) (m.content as HTMLElement | null)?.classList.toggle("is-selected", id === sel);
    const it = valid.find((v) => v.id === sel);
    if (map && it) {
      map.panTo({ lat: it.lat, lng: it.lng });
      if ((map.getZoom() ?? 0) < 14) map.setZoom(14);
    }
  }, [sel, map, valid]);

  useEffect(() => {
    map?.setMapTypeId(mode);
  }, [map, mode]);

  useEffect(
    () => () => {
      for (const m of markers.current.values()) m.map = null;
      markers.current.clear();
    },
    []
  );

  const it = valid.find((v) => v.id === sel) ?? null;
  return (
    <div className="absolute inset-0">
      <div ref={ref} className="h-full w-full bg-ink-2" role="region" aria-label={label} />
      <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-start p-3">
        <ModeToolbar
          mode={mode}
          onMode={(m) => setMode(m as Mode2D)}
          modes={[
            { id: "hybrid", label: "Hybrid" },
            { id: "satellite", label: "Satellite" },
            { id: "roadmap", label: "Map" },
          ]}
          extra={
            <ToolButton
              label="Fit all listings"
              onClick={() => {
                select(null);
                if (map && valid.length > 1) map.fitBounds(boundsOf(valid.map((v) => ({ lat: v.lat, lng: v.lng }))), 70);
              }}
            >
              Reset
            </ToolButton>
          }
        />
      </div>
      {it && (
        <aside
          className="absolute inset-x-0 bottom-0 z-10 max-h-[70%] overflow-y-auto rounded-t-2xl border-t hairline bg-ink/95 p-4 backdrop-blur-md md:inset-x-auto md:bottom-auto md:right-3 md:top-16 md:w-[340px] md:rounded-none md:border"
          data-lenis-prevent
          aria-label={`Selected: ${it.title}`}
        >
          <div className="flex gap-3">
            {it.image && <img src={it.image} alt="" className="h-20 w-24 shrink-0 object-cover" loading="lazy" />}
            <div className="min-w-0 flex-1">
              {it.isDemo && <p className="t-label !text-[9px] text-gold">Demonstration</p>}
              <h3 className="font-display text-lg font-light leading-tight">{it.title}</h3>
              {it.location && <p className="mt-0.5 text-xs text-mist">{it.location}</p>}
            </div>
            <button type="button" onClick={() => select(null)} className="grid h-9 w-9 shrink-0 place-items-center text-mist hover:text-bone" aria-label="Close">
              ✕
            </button>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
            {(
              [
                ["Category", it.category],
                ["Area", it.area],
                ["Price", it.price],
                ["Availability", it.availability?.replace("-", " ")],
              ] as const
            )
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k}>
                  <dt className="t-label !text-[9px] text-mist">{k}</dt>
                  <dd className="mt-0.5 capitalize">{v}</dd>
                </div>
              ))}
          </dl>
          <Link href={it.href} className="t-label mt-4 flex min-h-11 items-center justify-center rounded-full bg-gold px-5 !text-[10px] text-ink hover:bg-bone">
            View property
          </Link>
          <LocationActions lat={it.lat} lng={it.lng} label={it.title} compact className="mt-3" />
        </aside>
      )}
    </div>
  );
}
