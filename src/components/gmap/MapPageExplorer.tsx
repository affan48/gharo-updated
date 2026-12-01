"use client";
import { InteractiveMapLazy } from "@/components/map/LazyMaps";
import type { Property } from "@/data/types";
import { GMapExplorerLazy, SmartMap } from "./Smart";

/** /map: Google Hybrid explorer when enabled, the existing MapLibre interactive map otherwise. */
export default function MapPageExplorer({ properties }: { properties: Property[] }) {
  return (
    <SmartMap
      surface="mapPage"
      fallback={<InteractiveMapLazy properties={properties} />}
      google={({ mode, onFail }) => (
        <div className="min-h-[520px]">
          <GMapExplorerLazy properties={properties} mode={mode as "hybrid"} onFail={onFail} />
        </div>
      )}
    />
  );
}
