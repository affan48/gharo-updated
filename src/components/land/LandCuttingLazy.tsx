"use client";
import dynamic from "next/dynamic";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import MountWhenNear from "@/components/ui/MountWhenNear";
import { useSiteData } from "@/components/layout/SiteData";
import { GLandExplorerLazy, SmartMap } from "@/components/gmap/Smart";
import type { ComponentProps } from "react";
import type LandCuttingExplorer from "./LandCuttingExplorer";

const Explorer = dynamic(() => import("./LandCuttingExplorer"), {
  ssr: false,
  loading: () => <div className="h-[60svh] w-full animate-pulse border hairline bg-ink-2" aria-label="Loading land cutting explorer" />,
});

/**
 * Land cutting explorer, mounted only when it nears the viewport.
 * Google 3D/2D (Admin → Map settings → Land explorer) with the existing MapLibre explorer as fallback.
 */
export default function LandCuttingLazy(props: ComponentProps<typeof LandCuttingExplorer> & { site?: { lat: number; lng: number; label: string } }) {
  const { settings } = useSiteData();
  const h = settings.maps.surfaces.land.height;
  const height = h ? `${h}px` : (props.height ?? "min(82svh, 820px)");
  return (
    <ErrorBoundary label="land-explorer" fallback={<p className="border hairline p-8 text-sm text-mist">The land explorer could not be displayed on this device.</p>}>
      <MountWhenNear className="relative" margin="600px" placeholder={<div className="w-full animate-pulse border hairline bg-ink-2" style={{ height }} />}>
        <SmartMap
          surface="land"
          fallback={<Explorer project={props.project} propertyTitle={props.propertyTitle} autoPlay={props.autoPlay} height={height} />}
          google={({ mode, onFail }) => (
            <div style={{ height }}>
              <GLandExplorerLazy project={props.project} propertyTitle={props.propertyTitle} height={height} mode={mode as "3d"} cfg={settings.maps} onFail={onFail} site={props.site} />
            </div>
          )}
        />
      </MountWhenNear>
    </ErrorBoundary>
  );
}
