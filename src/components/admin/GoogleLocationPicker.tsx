/// <reference types="google.maps" />
"use client";
import { useEffect, useRef, useState } from "react";
import { useGoogleConfig } from "@/lib/google/useGoogle";
import { markerEl, useGoogleMap2D } from "@/components/gmap/shared";
import PlacesSearch from "@/components/gmap/PlacesSearch";
import { parseLocationText } from "@/lib/maps-link";
import OpenLocationPicker from "./OpenLocationPicker";

/** Paste coordinates (decimal or DMS) or a full Google Maps link → pin. No API call. */
function PasteLocation({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const apply = () => {
    const r = parseLocationText(text);
    if ("error" in r) return setMsg(r.error);
    setMsg(`Pin set to ${r.lat.toFixed(6)}, ${r.lng.toFixed(6)} — confirm it on the map.`);
    onPick(r.lat, r.lng);
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), apply())}
        placeholder="Paste coordinates or a Google Maps link"
        aria-label="Paste coordinates or a Google Maps link"
        className="h-9 min-w-0 flex-1 rounded-md border border-slate-300 px-3 text-sm"
      />
      <button type="button" onClick={apply} className="h-9 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium hover:bg-slate-50">
        Use
      </button>
      {msg && <p className="w-full text-[11px] text-slate-600">{msg}</p>}
    </div>
  );
}

const ok = (lat: number, lng: number) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);
const round = (n: number) => Math.round(n * 1e6) / 1e6;

/**
 * Admin visual location picker: Places search, Google Hybrid imagery, click to drop the pin, drag to adjust.
 * Kept in sync with the latitude/longitude number fields of the same form. Coordinates saved are the
 * administrator's own confirmed location (Places results only position the map/pin as a starting point).
 */
export default function GoogleLocationPicker({ lat, lng, onChange, height = 340 }: { lat: number; lng: number; onChange: (lat: number, lng: number) => void; height?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const valid = ok(lat, lng);
  const start = valid ? { lat, lng } : { lat: 24.742, lng: 67.5931 };
  const googleReady = useGoogleConfig().maps;
  const { map, failed } = useGoogleMap2D(ref, { center: start, zoom: valid ? 16 : 12, mode: "hybrid", gesture: "greedy" }, googleReady);
  const marker = useRef<google.maps.marker.AdvancedMarkerElement | null>(null);
  const changeRef = useRef(onChange);
  const [mode, setMode] = useState<"hybrid" | "satellite" | "roadmap">("hybrid");
  useEffect(() => {
    changeRef.current = onChange;
  });

  useEffect(() => {
    if (!map) return;
    const m = new google.maps.marker.AdvancedMarkerElement({ map, position: start, gmpDraggable: true, title: "Drag to adjust the location", content: markerEl({ kind: "brand", label: "Location" }) });
    marker.current = m;
    m.addListener("dragend", () => {
      const p = m.position as google.maps.LatLngLiteral | google.maps.LatLng | null;
      if (!p) return;
      const la = typeof (p as google.maps.LatLng).lat === "function" ? (p as google.maps.LatLng).lat() : (p as google.maps.LatLngLiteral).lat;
      const ln = typeof (p as google.maps.LatLng).lng === "function" ? (p as google.maps.LatLng).lng() : (p as google.maps.LatLngLiteral).lng;
      changeRef.current(round(la), round(ln));
    });
    const click = map.addListener("click", (e: google.maps.MapMouseEvent) => {
      if (!e.latLng) return;
      m.position = e.latLng;
      changeRef.current(round(e.latLng.lat()), round(e.latLng.lng()));
    });
    return () => {
      click.remove();
      m.map = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- marker created once per map
  }, [map]);

  // typed coordinates move the pin
  useEffect(() => {
    if (!map || !marker.current || !valid) return;
    marker.current.position = { lat, lng };
    if (!map.getBounds()?.contains({ lat, lng })) map.panTo({ lat, lng });
  }, [lat, lng, valid, map]);

  useEffect(() => {
    map?.setMapTypeId(mode);
  }, [map, mode]);

  const pick = (la: number, ln: number) => {
    changeRef.current(round(la), round(ln));
    map?.panTo({ lat: la, lng: ln });
    if ((map?.getZoom() ?? 0) < 16) map?.setZoom(17);
  };

  if (!googleReady || failed)
    return (
      <div className="space-y-2">
        <PasteLocation onPick={(la, ln) => changeRef.current(round(la), round(ln))} />
        <OpenLocationPicker lat={lat} lng={lng} valid={valid} onChange={(la, ln) => changeRef.current(la, ln)} height={height} />
        <p className="text-[11px] text-slate-500">Open-data satellite picker (Google Maps not configured or unavailable). Click to drop the pin, drag to fine-tune, or type exact values above.</p>
      </div>
    );

  return (
    <div className="space-y-2">
      <PasteLocation onPick={pick} />
      <PlacesSearch theme="light" label="Search for a place to position the pin" placeholder="Search a place or address…" onPick={(p) => {
        changeRef.current(round(p.lat), round(p.lng));
        map?.panTo({ lat: p.lat, lng: p.lng });
        map?.setZoom(17);
      }} />
      <div className="relative">
        <div ref={ref} className="w-full overflow-hidden rounded-md border border-slate-300 bg-slate-100" style={{ height }} role="application" aria-label="Location picker map — click to place the pin, drag the pin to adjust" />
        <div className="absolute left-2 top-2 flex overflow-hidden rounded-md border border-slate-300 bg-white text-xs shadow-sm">
          {(["hybrid", "satellite", "roadmap"] as const).map((m) => (
            <button key={m} type="button" onClick={() => setMode(m)} aria-pressed={mode === m} className={`px-2.5 py-1.5 capitalize ${mode === m ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-50"}`}>
              {m === "roadmap" ? "Map" : m}
            </button>
          ))}
        </div>
      </div>
      <p className="text-[11px] text-slate-500">
        {valid ? `Pin: ${lat.toFixed(6)}, ${lng.toFixed(6)}` : "No valid coordinates yet."} Click the map to drop the pin, drag it to fine-tune, or type exact values in the fields above. Confirm the position before saving.
      </p>
    </div>
  );
}
