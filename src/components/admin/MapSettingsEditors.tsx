"use client";
import { useState } from "react";
import { AutoForm, Badge, Button, type FieldSpec } from "./ui";
import { saveMapSettings } from "@/app/admin/actions/content";
import { googleFailure, googleStatus, loadGoogle, PLACES_KEY } from "@/lib/google/maps";

const MODE = (withInherit: boolean, with3d: boolean) => [
  ...(withInherit ? [{ value: "inherit", label: "Use the global default" }] : []),
  { value: "hybrid", label: "Hybrid (satellite + roads/labels)" },
  { value: "satellite", label: "Satellite" },
  { value: "roadmap", label: "Street map" },
  ...(with3d ? [{ value: "3d", label: "Google 3D" }] : []),
];
const PROVIDER = [
  { value: "inherit", label: "Use the global provider" },
  { value: "google", label: "Google Maps" },
  { value: "maplibre", label: "Open-data map (MapLibre)" },
  { value: "off", label: "Hide this map" },
];
const SURFACES: [string, string, boolean][] = [
  ["land", "Homepage & property land cutting explorer", true],
  ["listings", "Properties listing map", false],
  ["property", "Property detail map", true],
  ["rentals", "Rentals map", false],
  ["mapPage", "Dedicated /map page", true],
  ["contact", "Contact page (Maps Embed)", false],
];

export function MapSettingsForm({ initial }: { initial: Record<string, unknown> }) {
  const specs: FieldSpec[] = [
    { name: "h0", label: "Provider", type: "heading", hint: "Google Maps is used where it is enabled and available; the open-data MapLibre map is the automatic fallback. API keys are never stored here." },
    { name: "maps.provider", label: "Default provider", type: "select", options: [{ value: "google", label: "Google Maps" }, { value: "maplibre", label: "Open-data map (MapLibre) everywhere" }] },
    { name: "maps.mode", label: "Default map mode", type: "select", options: MODE(false, false) },
    { name: "h1", label: "Regional camera (Google 3D)", type: "heading", hint: "Where the land explorer starts before flying to the property." },
    { name: "maps.lat", label: "Latitude", type: "number", min: -90, max: 90, step: 0.0001 },
    { name: "maps.lng", label: "Longitude", type: "number", min: -180, max: 180, step: 0.0001 },
    { name: "maps.range", label: "Camera range (metres)", type: "number", min: 200, max: 500000, step: 100 },
    { name: "maps.zoom", label: "Default 2D zoom", type: "number", min: 3, max: 21, step: 1 },
    { name: "maps.tilt", label: "Tilt (0 = top-down)", type: "number", min: 0, max: 80, step: 1 },
    { name: "maps.heading", label: "Heading (0 = north)", type: "number", min: -360, max: 360, step: 1 },
    { name: "maps.flyMs", label: "Fly-in duration (ms)", type: "number", min: 0, max: 15000, step: 100 },
    { name: "maps.markers", label: "Show markers", type: "toggle" },
    { name: "maps.controls", label: "Show navigation controls", type: "toggle" },
    ...SURFACES.flatMap(([key, label, threeD]): FieldSpec[] => [
      { name: `hs-${key}`, label, type: "heading" },
      { name: `maps.surfaces.${key}.provider`, label: "Provider", type: "select", options: PROVIDER },
      { name: `maps.surfaces.${key}.mode`, label: "Mode", type: "select", options: MODE(true, threeD) },
      { name: `maps.surfaces.${key}.height`, label: "Height in px (0 = responsive default)", type: "number", min: 0, max: 1400, step: 10 },
    ]),
  ];
  return <AutoForm initial={initial} specs={specs} save={(v) => saveMapSettings(v)} />;
}

/** Integration status without revealing credentials, plus an on-demand live check from this browser. */
export function GoogleStatusPanel({ configured }: { configured: { maps: boolean; embed: boolean; places: boolean; mapId: boolean } }) {
  const [live, setLive] = useState<{ maps?: string; places?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    const out: { maps?: string; places?: string } = {};
    const lib = await loadGoogle("maps");
    out.maps = lib && googleStatus() === "ready" ? "Loaded successfully from this domain" : `Not available — ${googleFailure() || "not configured"}`;
    if (PLACES_KEY) {
      try {
        const r = await fetch("https://places.googleapis.com/v1/places:autocomplete", { method: "POST", headers: { "Content-Type": "application/json", "X-Goog-Api-Key": PLACES_KEY, "X-Goog-FieldMask": "suggestions.placePrediction.placeId" }, body: JSON.stringify({ input: "Gharo", sessionToken: crypto.randomUUID(), regionCode: "pk" }) });
        const j = await r.json();
        out.places = r.ok ? `Working (${j.suggestions?.length ?? 0} suggestions)` : `Error ${r.status}: ${j.error?.status ?? "request rejected"}`;
      } catch {
        out.places = "Network error";
      }
    }
    setLive(out);
    setBusy(false);
  };
  const row = (label: string, ok: boolean, note: string) => (
    <li className="flex items-start justify-between gap-3 py-2">
      <span>
        <span className="font-medium">{label}</span>
        <span className="block text-xs text-slate-500">{note}</span>
      </span>
      {ok ? <Badge tone="green">Configured</Badge> : <Badge tone="amber">Not set</Badge>}
    </li>
  );
  return (
    <div>
      <ul className="divide-y divide-slate-100 text-sm">
        {row("Maps JavaScript API key", configured.maps, "NEXT_PUBLIC_GOOGLE_MAPS_API_KEY — 2D/3D maps, markers, boundary editor")}
        {row("Maps Embed API key", configured.embed, "NEXT_PUBLIC_GOOGLE_MAPS_EMBED_API_KEY — Contact page map")}
        {row("Places API (New) key", configured.places, "NEXT_PUBLIC_GOOGLE_PLACES_API_KEY — location search (map page, admin pickers)")}
        {row("Map ID (production)", configured.mapId, "NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID — optional; Google's DEMO_MAP_ID is used when not set")}
      </ul>
      <div className="mt-3 flex items-center gap-3">
        <Button type="button" variant="secondary" disabled={busy || !configured.maps} onClick={run}>
          {busy ? "Checking…" : "Run live check from this browser"}
        </Button>
      </div>
      {live && (
        <ul className="mt-3 space-y-1 text-xs text-slate-700">
          <li>Maps JavaScript API: {live.maps}</li>
          {live.places && <li>Places API (New): {live.places}</li>}
        </ul>
      )}
      <p className="mt-3 text-[11px] text-slate-500">Keys are set as environment variables on the server (see GOOGLE-MAPS-SETUP.md) and are never shown here. Changing a key requires rebuilding the site.</p>
    </div>
  );
}
