"use client";
import { PropertyMapLazy } from "@/components/map/LazyMaps";
import MountWhenNear from "@/components/ui/MountWhenNear";
import { useSiteData } from "@/components/layout/SiteData";
import { embedUrl } from "@/lib/google/maps";
import { useMapSurface } from "@/lib/google/useGoogle";
import { useCanUse, countLoad } from "@/lib/maps/health";
import { officeDirectionsLink } from "@/lib/contact";
import { LocationActions } from "./shared";

/**
 * Contact page office map — Maps Embed API (no per-load charge under Google's current pricing).
 * The office is pinned ONLY when its coordinates are confirmed in Admin → Global Settings. Until then the confirmed
 * written address is shown with an address-based directions link — never a guessed pin (e.g. generic Gharo coordinates).
 */
export default function ContactMap() {
  const { settings } = useSiteData();
  const c = settings.contact;
  const plan = useMapSurface(settings.maps, "contact");
  const usable = useCanUse(); // hydration-safe
  const name = `${settings.brand.name}${c.addressLabel ? ` — ${c.addressLabel}` : ""}`;
  const confirmed = c.officeCoordsConfirmed && !!c.officeLat && !!c.officeLng;
  if (plan.off) return null;

  if (!confirmed) {
    const directions = officeDirectionsLink(c);
    if (!c.address) return null;
    return (
      <div className="relative overflow-hidden border hairline bg-ink-2 p-8 md:p-12" data-office-unpinned>
        <div className="arch-grid pointer-events-none absolute inset-0 opacity-40" />
        <div className="relative grid gap-8 md:grid-cols-12 md:items-end">
          <div className="md:col-span-8">
            <p className="t-label text-gold">{c.addressLabel || "Office"}</p>
            <p className="mt-3 font-display text-xl font-light">{settings.brand.name}</p>
            <address className="mt-2 max-w-xl not-italic text-mist">{c.address}</address>
          </div>
          {directions && (
            <div className="md:col-span-4 md:text-right">
              <a href={directions} target="_blank" rel="noopener noreferrer" className="t-label inline-flex h-12 items-center border hairline px-6 text-bone transition-colors hover:border-gold/60 hover:text-gold">
                Open address in Google Maps →
              </a>
              <p className="mt-3 text-xs text-mist">Directions use the written address above.</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  const mapType = plan.mode === "roadmap" ? "roadmap" : "satellite";
  const src = embedUrl(c.officeLat, c.officeLng, 15, mapType);
  const cls = "h-[45svh] min-h-[320px] md:h-[55svh] md:min-h-[380px]";
  const style = plan.height ? { height: plan.height } : undefined;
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
