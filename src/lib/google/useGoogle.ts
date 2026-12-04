"use client";
import { useSyncExternalStore } from "react";
import type { MapSettings, MapSurfaceKey } from "@/lib/content/schema";
import { embedKey, googleConfigured, googleStatus, onGoogleStatus, placesKey, type GoogleStatus } from "./maps";
import { useCanUse } from "@/lib/maps/health";

/** Live loader status (re-renders when Google loads or fails). */
export function useGoogleStatus(): GoogleStatus {
  return useSyncExternalStore(onGoogleStatus, googleStatus, () => "idle");
}

const noSubscribe = () => () => {};
const cfgSnapshot = () => `${googleConfigured() ? 1 : 0}${placesKey() ? 1 : 0}${embedKey() ? 1 : 0}`;
/**
 * Which Google browser keys are configured (runtime config from /gp-config.js). Hydration-safe: the server snapshot
 * reports "none" so prerendered HTML always matches, and the real values apply in the immediate re-render — before
 * any map mounts (maps mount lazily near the viewport).
 */
export function useGoogleConfig(): { maps: boolean; places: boolean; embed: boolean } {
  const s = useSyncExternalStore(noSubscribe, cfgSnapshot, () => "000");
  return { maps: s[0] === "1", places: s[1] === "1", embed: s[2] === "1" };
}

export type SurfacePlan = {
  /** render the Google implementation (false → existing MapLibre fallback) */
  google: boolean;
  /** hide the map entirely (admin "off") */
  off: boolean;
  mode: "hybrid" | "satellite" | "roadmap" | "3d";
  height: number;
  cfg: MapSettings;
  /** Google is configured and selected for this surface (even if currently unavailable) */
  wanted: boolean;
};

/** Resolves which provider/mode a map surface uses, from admin settings + key availability + live status. */
export function useMapSurface(cfg: MapSettings | undefined, surface: MapSurfaceKey): SurfacePlan {
  const status = useGoogleStatus();
  const canUse = useCanUse(); // re-plans when a provider's breaker opens/closes; hydration-safe
  const configured = useGoogleConfig().maps;
  const c = cfg ?? ({ provider: "google", mode: "hybrid", surfaces: {} } as unknown as MapSettings);
  const s = (c.surfaces as Record<string, { provider: string; mode: string; height: number } | undefined>)?.[surface] ?? { provider: "inherit", mode: "inherit", height: 0 };
  const provider = s.provider === "inherit" ? c.provider : s.provider;
  const mode = (s.mode === "inherit" ? c.mode : s.mode) as SurfacePlan["mode"];
  return {
    // 3D surfaces stay on Google while either renderer is usable (they switch 3D → 2D internally);
    // 2D surfaces need Google 2D. An open breaker means: do not request Google at all.
    google: provider === "google" && configured && status !== "failed" && (mode === "3d" ? canUse("g3d") || canUse("g2d") : canUse("g2d")),
    off: s.provider === "off",
    mode,
    height: s.height,
    cfg: c,
    wanted: provider === "google" && configured,
  };
}
