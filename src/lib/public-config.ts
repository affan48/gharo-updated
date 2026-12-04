/**
 * Browser-visible configuration read at RUNTIME (not compiled in at build time), so one prebuilt deployment package
 * works with keys entered later in cPanel → Environment variables.
 *
 * The Google keys are browser keys: they are visible in page requests by design and must be protected with website
 * (HTTP referrer) + API restrictions in Google Cloud. They are delivered by /gp-config.js (see app/gp-config.js).
 *
 * Server variables (preferred):  GOOGLE_MAPS_API_KEY, GOOGLE_MAPS_EMBED_API_KEY, GOOGLE_PLACES_API_KEY, GOOGLE_MAPS_MAP_ID
 * Legacy names still accepted:   NEXT_PUBLIC_GOOGLE_MAPS_API_KEY, … (read at runtime as well)
 */
export interface PublicConfig {
  mapsKey: string;
  embedKey: string;
  placesKey: string;
  mapId: string;
}

declare global {
  interface Window {
    __GP_CONFIG__?: Partial<PublicConfig>;
  }
}

/** bracket access: never replaced by the bundler, so the value is read when the server runs */
const env = (k: string): string => (typeof process !== "undefined" && process.env ? (process.env[k] ?? "") : "");
const pick = (name: string) => (env(name) || env("NEXT_PUBLIC_" + name)).trim();

export function serverPublicConfig(): PublicConfig {
  return {
    mapsKey: pick("GOOGLE_MAPS_API_KEY"),
    embedKey: pick("GOOGLE_MAPS_EMBED_API_KEY"),
    placesKey: pick("GOOGLE_PLACES_API_KEY"),
    mapId: pick("GOOGLE_MAPS_MAP_ID"),
  };
}

/** Current configuration: injected script in the browser, environment on the server. */
export function publicConfig(): PublicConfig {
  if (typeof window === "undefined") return serverPublicConfig();
  const w = window.__GP_CONFIG__ ?? {};
  return { mapsKey: w.mapsKey ?? "", embedKey: w.embedKey ?? "", placesKey: w.placesKey ?? "", mapId: w.mapId ?? "" };
}
