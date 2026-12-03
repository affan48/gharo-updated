"use client";
/**
 * Central map-provider health manager (client).
 *
 * Tracks each provider independently — Google 2D, Google 3D, Places, Embed, MapLibre satellite, MapLibre terrain —
 * so one failing service never disables the others (e.g. a Places error leaves the maps alone; an exhausted 2D
 * quota leaves a working 3D map in place).
 *
 *  - Signals are Google's documented ones only: gm_authFailure, "Google Maps JavaScript API error: <Code>" console
 *    messages, the Map3DElement `gmp-error` event, the error overlay in the map container, and a tiles-never-loaded
 *    watchdog. Script load alone never counts as "rendered": a provider becomes Available on the first
 *    `tilesloaded` (2D) / `gmp-steadychange` (3D) — never through an extra billable probe.
 *  - Failures open a circuit breaker with a cooldown that depends on the failure type (no daily-reset assumption).
 *    The state is persisted in localStorage, so later page views do not re-request a provider that is down —
 *    which is what makes the fallback stable (one transition, no flicker, no polling).
 *  - After the cooldown, the next page view that needs the provider makes ONE controlled attempt ("Recovering").
 *    Success closes the breaker; failure re-opens it with a longer cooldown.
 *  - Admin → Maps → API Health → "Retry Google now" bumps `maps.recoveryEpoch`; clients see a new epoch and clear
 *    their breakers once.
 */
import { useSyncExternalStore } from "react";

import { PROVIDERS, PROVIDER_LABEL, type Provider } from "./providers";
export { PROVIDERS, PROVIDER_LABEL, type Provider };

export type HealthState = "unknown" | "initialising" | "available" | "unavailable" | "quota" | "temporary" | "recovering" | "fallback";
export const STATE_LABEL: Record<HealthState, string> = {
  unknown: "Unknown",
  initialising: "Initialising",
  available: "Available",
  unavailable: "Unavailable",
  quota: "Quota Exhausted",
  temporary: "Temporarily Unavailable",
  recovering: "Recovering",
  fallback: "Fallback Active",
};

/** Failure classes → breaker cooldown. */
export type FailureKind = "quota" | "config" | "auth" | "unsupported" | "temporary";
const BASE_COOLDOWN: Record<FailureKind, number> = {
  quota: 60 * 60_000, // 1 h, doubling — quota windows vary (per-minute, daily, demo); never assume a reset time
  config: 6 * 60 * 60_000, // key / referrer / API not enabled / billing — needs an admin fix
  auth: 6 * 60 * 60_000,
  unsupported: 7 * 24 * 60 * 60_000, // device lacks WebGL2 — re-check weekly
  temporary: 2 * 60_000, // network / tiles timeout, doubling
};
const MAX_COOLDOWN: Record<FailureKind, number> = { quota: 12 * 3600_000, config: 24 * 3600_000, auth: 24 * 3600_000, unsupported: 7 * 24 * 3600_000, temporary: 30 * 60_000 };

export interface ProviderHealth {
  state: HealthState;
  kind?: FailureKind;
  reason?: string;
  /** breaker open until (ms epoch) */
  until?: number;
  failures: number;
  lastOk?: number;
  lastFail?: number;
}
interface Store {
  v: 1;
  epoch: number;
  p: Record<Provider, ProviderHealth>;
  /** local initialisation counters (this browser) since `since` */
  counts: Partial<Record<Provider, number>>;
  since: number;
  flushed?: number;
  okSent?: Partial<Record<Provider, number>>;
}

const KEY = "gp-map-health-v1";
const fresh = (): Store => ({
  v: 1,
  epoch: 0,
  p: Object.fromEntries(PROVIDERS.map((k) => [k, { state: "unknown", failures: 0 }])) as Record<Provider, ProviderHealth>,
  counts: {},
  since: Date.now(),
});

let store: Store = fresh();
let loaded = false;
let version = 0;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null") as Store | null;
    if (raw && raw.v === 1 && raw.p) {
      store = { ...fresh(), ...raw, p: { ...fresh().p, ...raw.p } };
      // in-flight states never survive a page view
      for (const k of PROVIDERS) if (store.p[k].state === "initialising" || store.p[k].state === "recovering") store.p[k] = { ...store.p[k], state: store.p[k].until ? (store.p[k].kind === "quota" ? "quota" : "temporary") : "unknown" };
    }
  } catch {
    /* private mode / corrupted — start fresh */
  }
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    loaded = false;
    load();
    bump();
  });
  window.addEventListener("pagehide", flush);
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    /* ignore */
  }
}
function bump() {
  version++;
  listeners.forEach((l) => l());
}

/** Admin "Retry Google now": a new epoch clears the Google breakers once. */
export function syncRecoveryEpoch(epoch: number) {
  load();
  if (!epoch || epoch === store.epoch) return;
  store.epoch = epoch;
  for (const k of ["g2d", "g3d", "places", "embed"] as Provider[]) store.p[k] = { ...store.p[k], state: "unknown", until: undefined, failures: 0, kind: undefined, reason: undefined };
  save();
  bump();
}

export function health(p: Provider): ProviderHealth {
  load();
  return store.p[p];
}

/**
 * May this provider be requested now? False while its breaker is open. When the cooldown has passed, returns true
 * and the next `begin()` marks the attempt as "recovering" (one controlled re-check per page view).
 */
export function canUse(p: Provider): boolean {
  load();
  const h = store.p[p];
  if (h.state === "unavailable" || h.state === "quota" || h.state === "temporary") return !!h.until && Date.now() >= h.until;
  return true;
}

/** A map/library for provider p is being created (counts as one initialisation). */
export function begin(p: Provider) {
  load();
  const h = store.p[p];
  if (h.state === "initialising" || h.state === "recovering") return;
  const recovering = !!h.until && Date.now() >= h.until;
  store.p[p] = { ...h, state: recovering ? "recovering" : h.state === "available" ? "available" : "initialising" };
  store.counts[p] = (store.counts[p] ?? 0) + 1;
  save();
  bump();
}

/** Count a load without a state change (providers with no error signal, e.g. the Embed iframe). */
export function countLoad(p: Provider) {
  load();
  store.counts[p] = (store.counts[p] ?? 0) + 1;
  save();
}

/** Rendered successfully (tiles delivered / 3D steady). */
export function ok(p: Provider) {
  load();
  const h = store.p[p];
  const changed = h.state !== "available";
  store.p[p] = { state: "available", failures: 0, lastOk: Date.now(), lastFail: h.lastFail, reason: h.reason, kind: undefined, until: undefined };
  save();
  if (changed) bump();
  // tell the server at most every 6 h per provider (Admin "last success")
  const last = store.okSent?.[p] ?? 0;
  if (Date.now() - last > 6 * 3600_000) {
    store.okSent = { ...store.okSent, [p]: Date.now() };
    save();
    beacon({ provider: p, kind: "ok", reason: "" });
  }
}

/** A failure for provider p. Idempotent while the breaker is open (no repeated transitions). */
export function fail(p: Provider, kind: FailureKind, reason: string) {
  load();
  const h = store.p[p];
  const open = (h.state === "quota" || h.state === "unavailable" || h.state === "temporary") && h.until && Date.now() < h.until;
  if (open) return;
  const failures = h.failures + 1;
  const cooldown = Math.min(MAX_COOLDOWN[kind], BASE_COOLDOWN[kind] * 2 ** Math.max(0, failures - 1));
  const state: HealthState = kind === "quota" ? "quota" : kind === "temporary" ? "temporary" : "unavailable";
  store.p[p] = { ...h, state, kind, reason: reason.slice(0, 180), failures, lastFail: Date.now(), until: Date.now() + cooldown };
  save();
  bump();
  console.warn(`[maps] ${PROVIDER_LABEL[p]} → ${STATE_LABEL[state]} (${reason}). Fallback active; next check after ${Math.round(cooldown / 60000)} min.`);
  beacon({ provider: p, kind, reason });
}

/** Map a Google "Google Maps JavaScript API error: <Code>" to a failure class (documented error codes). */
export function classifyGoogleError(code: string): FailureKind {
  if (/OverQuota|Quota|DemoKey/i.test(code)) return "quota";
  if (/RefererNotAllowed|InvalidKey|MissingKey|ApiNotActivated|ApiTargetBlocked|BillingNotEnabled|ExpiredKey|DeletedApiProject|ProjectDenied|ClientIdNotFound|InvalidClientId|UrlAuthenticationCommonError/i.test(code)) return "config";
  return "temporary";
}

export function snapshot() {
  load();
  return { epoch: store.epoch, providers: store.p, counts: store.counts, since: store.since };
}

/* ------------------------------ server beacons (not billable, rate-limited) ------------------------------ */

function beacon(body: { provider: Provider; kind: string; reason: string; count?: number }) {
  try {
    const data = JSON.stringify(body);
    if (navigator.sendBeacon?.("/api/map-health", new Blob([data], { type: "application/json" }))) return;
    void fetch("/api/map-health", { method: "POST", body: data, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
  } catch {
    /* ignore */
  }
}
/** Initialisation counters are sent in one batch at most every 10 minutes (on pagehide). */
function flush() {
  const now = Date.now();
  if (store.flushed && now - store.flushed < 10 * 60_000) return;
  const counts = Object.entries(store.counts).filter(([, n]) => (n ?? 0) > 0) as [Provider, number][];
  if (!counts.length) return;
  for (const [provider, count] of counts) beacon({ provider, kind: "load", reason: "", count });
  store.counts = {};
  store.flushed = now;
  save();
}

/* ------------------------------ React ------------------------------ */

const subscribe = (fn: () => void) => {
  load();
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
/** Re-renders when any provider's health changes. Returns a version number (use `health()` / `canUse()` to read). */
export function useMapHealth(): number {
  return useSyncExternalStore(subscribe, () => version, () => 0);
}

const noSubscribe = () => () => {};
/**
 * Render-time provider check that is safe during hydration. The breaker state lives in localStorage, which the
 * server cannot see, so the hydration render answers exactly like the server ("usable") and the real state applies
 * in the immediate re-render. Nothing is requested in between: the hooks that load Google re-check `canUse` in
 * their effects before creating anything. Use plain `canUse` inside effects and event handlers.
 */
export function useCanUse(): (p: Provider) => boolean {
  useMapHealth(); // re-render when a breaker opens / closes
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  return (p) => (hydrated ? canUse(p) : true);
}
