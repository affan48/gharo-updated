"use client";
import MountWhenNear from "@/components/ui/MountWhenNear";
import { PropertyMapLazy } from "@/components/map/LazyMaps";
import { useSiteData } from "@/components/layout/SiteData";
import { useMapSurface } from "@/lib/google/useGoogle";
import { GPropertyMapLazy, SmartMap } from "./Smart";
import { LocationActions } from "./shared";

/** Location map for a property/rental detail page (Google when enabled, else MapLibre) + directions actions. */
export default function PropertyLocation({
  lat,
  lng,
  label,
  polygon,
  surveyed,
  surface = "property",
  className = "h-[50svh] min-h-[360px] md:h-[60svh] md:min-h-[420px]",
  showActions = true,
}: {
  lat: number;
  lng: number;
  label: string;
  polygon?: [number, number][];
  surveyed?: boolean;
  surface?: "property" | "rentals";
  className?: string;
  showActions?: boolean;
}) {
  const { settings } = useSiteData();
  const plan = useMapSurface(settings.maps, surface);
  const style = plan.height ? { height: plan.height } : undefined;
  const note = polygon?.length ? (surveyed ? "Survey-provided boundary" : "Boundary not surveyed — illustrative only") : undefined;
  return (
    <div>
      {/* className="relative": MountWhenNear defaults to absolute inset-0, which made the map cover the page hero */}
      <MountWhenNear className="relative" margin="500px" placeholder={<div className={`animate-pulse border hairline bg-ink-2 ${className}`} style={style} />}>
        <div style={style} className={plan.height ? "[&>*]:!h-full" : ""}>
          <SmartMap
            surface={surface}
            fallback={<PropertyMapLazy lng={lng} lat={lat} zoom={13} polygon={polygon} label={label} className={className} />}
            google={({ mode, onFail }) => <GPropertyMapLazy lat={lat} lng={lng} label={label} polygon={polygon} boundaryNote={note} mode={mode as "hybrid"} onFail={onFail} className={className} />}
          />
        </div>
      </MountWhenNear>
      {showActions && <LocationActions lat={lat} lng={lng} label={label} className="mt-4" />}
    </div>
  );
}
