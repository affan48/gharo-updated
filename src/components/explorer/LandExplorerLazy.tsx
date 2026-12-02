"use client";
import dynamic from "next/dynamic";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import MountWhenNear from "@/components/ui/MountWhenNear";
import { useSiteData } from "@/components/layout/SiteData";
import type { ExplorerItem } from "@/lib/explorer";

const Explorer = dynamic(() => import("./LandExplorer"), {
  ssr: false,
  loading: () => <div className="w-full animate-pulse border hairline bg-ink-2" style={{ height: "min(82svh, 820px)" }} aria-label="Loading land explorer" />,
});

/** Interactive Land Explorer, mounted only when it nears the viewport (no map is requested before that). */
export default function LandExplorerLazy({ items }: { items: ExplorerItem[] }) {
  const { settings } = useSiteData();
  const h = settings.maps.surfaces.land.height;
  const height = h ? `${h}px` : "min(82svh, 820px)";
  return (
    <ErrorBoundary label="land-explorer" fallback={<p className="border hairline p-8 text-sm text-mist">The land explorer could not be displayed on this device.</p>}>
      <MountWhenNear className="relative" margin="600px" placeholder={<div className="w-full animate-pulse border hairline bg-ink-2" style={{ height }} />}>
        <Explorer items={items} height={height} />
      </MountWhenNear>
    </ErrorBoundary>
  );
}
