"use client";
import dynamic from "next/dynamic";
import { useState, type ReactNode } from "react";
import { useSiteData } from "@/components/layout/SiteData";
import { useGoogleStatus, useMapSurface } from "@/lib/google/useGoogle";
import { googleConfigured } from "@/lib/google/maps";
import type { MapSurfaceKey } from "@/lib/content/schema";
import { FallbackNote } from "./shared";

const Loading = () => <div className="h-full w-full animate-pulse bg-ink-2" aria-label="Loading map" />;
export const GListingsMapLazy = dynamic(() => import("./GListingsMap"), { ssr: false, loading: Loading });
export const GPropertyMapLazy = dynamic(() => import("./GPropertyMap"), { ssr: false, loading: Loading });
export const GLandExplorerLazy = dynamic(() => import("./GLandExplorer"), { ssr: false, loading: Loading });
export const GMapExplorerLazy = dynamic(() => import("./GMapExplorer"), { ssr: false, loading: Loading });

/**
 * Chooses Google (when configured, enabled for this surface in Admin → Map settings, and not failed)
 * or the existing MapLibre map. A Google load/auth failure at runtime swaps to the fallback once —
 * with a visible note, so the fallback is never presented as Google imagery.
 */
export function SmartMap({ surface, google, fallback }: { surface: MapSurfaceKey; google: (p: { mode: string; onFail: () => void }) => ReactNode; fallback: ReactNode }) {
  const { settings } = useSiteData();
  const plan = useMapSurface(settings.maps, surface);
  const [failed, setFailed] = useState(false);
  const status = useGoogleStatus();
  if (plan.off) return null;
  // Google was wanted (configured + enabled) but failed at runtime → say so on the fallback
  const runtimeFailure = failed || (status === "failed" && googleConfigured() && plan.cfg.provider !== "maplibre");
  if (!plan.google || failed)
    return (
      <>
        {fallback}
        {runtimeFailure && <FallbackNote />}
      </>
    );
  return <>{google({ mode: plan.mode, onFail: () => setFailed(true) })}</>;
}
