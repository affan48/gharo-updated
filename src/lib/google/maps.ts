/// <reference types="google.maps" />
"use client";
import { importLibrary, setOptions } from "@googlemaps/js-api-loader";

/**
 * Single shared Google Maps JavaScript API loader (official @googlemaps/js-api-loader).
 *
 *  - The script is requested at most once per page, and only when a Google map is actually needed
 *    (callers mount lazily, near the viewport or on user action).
 *  - Failures (missing/invalid key, referrer or API restrictions, billing, network) are recorded once and
 *    NEVER retried in the same page view — no repeated billable requests. Callers then render the
 *    existing MapLibre fallback.
 *  - The key is a browser key: it is visible in requests by design and must be protected with website
 *    (HTTP referrer) + API restrictions in Google Cloud Console. See GOOGLE-MAPS-SETUP.md.
 */
export const GOOGLE_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";
export const EMBED_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_API_KEY ?? "";
export const PLACES_KEY = process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY ?? "";
/** Map ID for vector maps / Advanced Markers. DEMO_MAP_ID is Google's test ID — set your own for production. */
export const MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID";

export type GoogleStatus = "unconfigured" | "idle" | "loading" | "ready" | "failed";

let status: GoogleStatus = GOOGLE_KEY ? "idle" : "unconfigured";
let failure = "";
let configured = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const fail = (reason: string) => {
  if (status === "failed") return;
  status = "failed";
  failure = reason;
  console.warn(`[google-maps] unavailable — using the fallback map. Reason: ${reason}`);
  emit();
};
/** Runtime failures Google does not report through gm_authFailure (e.g. daily quota exhausted, billing disabled). */
export const reportGoogleFailure = (reason: string) => fail(reason);

export const googleStatus = () => status;
export const googleFailure = () => failure;
export function onGoogleStatus(fn: () => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

function configure() {
  if (configured || typeof window === "undefined") return;
  configured = true;
  // Google calls this global on authentication problems (invalid key, referrer not allowed, billing …)
  (window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => fail("Google Maps authentication failed (key, referrer restriction, API restriction or billing)");
  // 3D maps (and quota limits) do not call gm_authFailure; Google reports them only through its documented
  // console messages ("Google Maps JavaScript API error: RefererNotAllowedMapError" etc.). Watch for those
  // so every surface falls back. The message is still printed unchanged.
  const original = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    const msg = typeof args[0] === "string" ? args[0] : "";
    const m = msg.match(/Google Maps JavaScript API error: (\w+)/);
    if (m && m[1] !== "RetiredVersion") fail(`Google Maps error: ${m[1]}`);
    else if (/Maps Demo Key limit reached|exceeded your (daily )?request quota/i.test(msg)) fail("Google Maps quota reached");
    original(...args);
  };
  setOptions({ key: GOOGLE_KEY, v: "weekly", language: "en", region: "PK" });
}

/** Loads a Maps JS library once; resolves to null (never throws) when Google is unavailable. */
export async function loadGoogle<T extends keyof google.maps.ImportLibraryMap>(lib: T): Promise<google.maps.ImportLibraryMap[T] | null> {
  if (!GOOGLE_KEY) return null;
  if (status === "failed") return null;
  configure();
  if (status === "idle") {
    status = "loading";
    emit();
  }
  try {
    const l = await importLibrary(lib);
    // gm_authFailure may have fired while awaiting (status is shared module state)
    if (googleStatus() === "failed") return null;
    status = "ready";
    emit();
    return l;
  } catch (e) {
    fail(e instanceof Error ? e.message : "The Google Maps JavaScript API could not load");
    return null;
  }
}

export const googleConfigured = () => !!GOOGLE_KEY;

/** WebGL2 is required for Google's 3D maps. */
export function supportsWebGL2() {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

/* ------------------------------ URLs (no API, no billing) ------------------------------ */

const valid = (lat: number, lng: number) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
const fmt = (n: number) => n.toFixed(6);

/** Official Google Maps URL — Google Maps picks the origin (user's location) and the travel mode. */
export function directionsUrl(lat: number, lng: number) {
  if (!valid(lat, lng)) return null;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${fmt(lat)},${fmt(lng)}`)}`;
}
export function openInMapsUrl(lat: number, lng: number) {
  if (!valid(lat, lng)) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${fmt(lat)},${fmt(lng)}`)}`;
}
/** Maps Embed API (place mode with coordinates; satellite). Billed as Embed — unlimited at no charge per Google pricing. */
export function embedUrl(lat: number, lng: number, zoom = 15, mapType: "satellite" | "roadmap" = "satellite") {
  if (!EMBED_KEY || !valid(lat, lng)) return null;
  return `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(EMBED_KEY)}&q=${encodeURIComponent(`${fmt(lat)},${fmt(lng)}`)}&zoom=${Math.round(zoom)}&maptype=${mapType}`;
}

/* ------------------------------ geometry helpers ------------------------------ */

export type LngLat = [number, number];
/** [lng, lat] ring → Google LatLngLiteral path (closing vertex removed). */
export function ringToPath(ring: LngLat[]) {
  const pts = ring.filter((p) => Array.isArray(p) && valid(p[1], p[0]));
  const open = pts.length > 1 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1] ? pts.slice(0, -1) : pts;
  return open.map(([lng, lat]) => ({ lat, lng }));
}
export function ringCenter(ring: LngLat[]) {
  const p = ringToPath(ring);
  if (!p.length) return null;
  return { lat: p.reduce((s, q) => s + q.lat, 0) / p.length, lng: p.reduce((s, q) => s + q.lng, 0) / p.length };
}
export function boundsOf(points: { lat: number; lng: number }[]) {
  const b = new google.maps.LatLngBounds();
  points.forEach((p) => b.extend(p));
  return b;
}
/** Approximate ground extent of a ring in metres (for 3D camera range). */
export function ringExtentMeters(ring: LngLat[]) {
  const p = ringToPath(ring);
  if (!p.length) return 0;
  const lats = p.map((q) => q.lat), lngs = p.map((q) => q.lng);
  const midLat = (Math.min(...lats) + Math.max(...lats)) / 2;
  const dy = (Math.max(...lats) - Math.min(...lats)) * 111_320;
  const dx = (Math.max(...lngs) - Math.min(...lngs)) * 111_320 * Math.cos((midLat * Math.PI) / 180);
  return Math.max(dx, dy);
}
