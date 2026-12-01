"use client";
import { useSyncExternalStore } from "react";
import type { MapSettings, MapSurfaceKey } from "@/lib/content/schema";
import { googleConfigured, googleStatus, onGoogleStatus, type GoogleStatus } from "./maps";

/** Live loader status (re-renders when Google loads or fails). */
export function useGoogleStatus(): GoogleStatus {
  return useSyncExternalStore(onGoogleStatus, googleStatus, () => "idle");
}

export type SurfacePlan = {
  /** render the Google implementation (false → existing MapLibre fallback) */
  google: boolean;
  /** hide the map entirely (admin "off") */
  off: boolean;
  mode: "hybrid" | "satellite" | "roadmap" | "3d";
  height: number;
  cfg: MapSettings;
};

/** Resolves which provider/mode a map surface uses, from admin settings + key availability + live status. */
export function useMapSurface(cfg: MapSettings | undefined, surface: MapSurfaceKey): SurfacePlan {
  const status = useGoogleStatus();
  const c = cfg ?? ({ provider: "google", mode: "hybrid", surfaces: {} } as unknown as MapSettings);
  const s = (c.surfaces as Record<string, { provider: string; mode: string; height: number } | undefined>)?.[surface] ?? { provider: "inherit", mode: "inherit", height: 0 };
  const provider = s.provider === "inherit" ? c.provider : s.provider;
  const mode = (s.mode === "inherit" ? c.mode : s.mode) as SurfacePlan["mode"];
  return {
    google: provider === "google" && googleConfigured() && status !== "failed",
    off: s.provider === "off",
    mode,
    height: s.height,
    cfg: c,
  };
}
