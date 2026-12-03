"use client";
import { PropertyMapLazy } from "@/components/map/LazyMaps";
import MountWhenNear from "@/components/ui/MountWhenNear";
import { useSiteData } from "@/components/layout/SiteData";
import { embedUrl } from "@/lib/google/maps";
import { useMapSurface } from "@/lib/google/useGoogle";
import { useCanUse, countLoad } from "@/lib/maps/health";
import { LocationActions } from "./shared";

/**
 * Contact page office map — Maps Embed API (no per-load charge under Google's current pricing).
 * Coordinates/name/address come from Admin → Global Settings, so changes appear without a rebuild.
 * Placeholder details are labelled as unverified and never presented as a confirmed office.
 */
export default function ContactMap() {
  const { settings } = useSiteData();
  const c = settings.contact;
  const plan = useMapSurface(settings.maps, "contact");
  const usable = useCanUse(); // hydration-safe
  const name = c.isPlaceholder ? "Gharo (office location to be confirmed)" : settings.brand.name;
  const mapType = plan.mode === "roadmap" ? "roadmap" : "satellite";
  const src = embedUrl(c.officeLat, c.officeLng, 15, mapType);
  const cls = "h-[45svh] min-h-[320px] md:h-[55svh] md:min-h-[380px]";
  const style = plan.height ? { height: plan.height } : undefined;
  if (plan.off) return null;
  // Embed is its own API: independent of the Maps JavaScript API health (a 2D quota problem does not affect it).
  // A cross-origin iframe exposes no error signal, so only loads are counted (local counter, not official metrics).
  const useEmbed = plan.wanted && !!src && usable("embed");
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <p className="font-display text-xl font-light">{name}</p>
          <p className="text-sm text-mist">{c.address}</p>
        </div>
        {c.isPlaceholder && <p className="t-label !text-[9px] text-gold">Unverified placeholder location</p>}
      </div>
      <MountWhenNear className="relative" margin="400px" placeholder={<div className={`animate-pulse border hairline bg-ink-2 ${cls}`} style={style} />}>
        {useEmbed ? (
          <iframe
            title={`Map — ${name}`}
            src={src!}
            className={`w-full border hairline bg-ink-2 ${cls}`}
            style={style}
            loading="lazy"
            onLoad={() => countLoad("embed")}
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <PropertyMapLazy lng={c.officeLng} lat={c.officeLat} zoom={11} label={name} className={cls} />
        )}
      </MountWhenNear>
      <LocationActions lat={c.officeLat} lng={c.officeLng} label={name} className="mt-4" />
    </div>
  );
}
