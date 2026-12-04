"use client";
import { createContext, useContext, useEffect } from "react";
import { syncRecoveryEpoch } from "@/lib/maps/health";
import type { Chapter, NavItem, SiteSettings } from "@/lib/content/schema";
import type { GeoLocation } from "@/data/types";
import { whatsappLink } from "@/lib/contact";

export interface SiteData {
  settings: SiteSettings;
  nav: NavItem[];
  locations: GeoLocation[];
  chapters: Chapter[];
}

const Ctx = createContext<SiteData | null>(null);

export function SiteDataProvider({ value, children }: { value: SiteData; children: React.ReactNode }) {
  const epoch = value.settings.maps.recoveryEpoch;
  // Admin "Retry Google now" → a new epoch clears this browser's map breakers once
  useEffect(() => syncRecoveryEpoch(epoch), [epoch]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSiteData(): SiteData {
  const v = useContext(Ctx);
  if (!v) throw new Error("useSiteData must be used inside <SiteDataProvider>");
  return v;
}

/** Primary (focus) location — Gharo by default, configurable in Admin → Map & Locations. */
export function usePrimaryLocation() {
  const { locations, settings } = useSiteData();
  return locations.find((l) => l.id === settings.map.primaryLocationId) ?? locations.find((l) => l.isBrand) ?? locations[0];
}

/** WhatsApp link from the central settings, or "" when no confirmed number is configured. */
export function whatsappHref(settings: SiteSettings, text?: string) {
  return whatsappLink(settings.contact, text);
}

export const telHref = (phone: string) => (phone.trim() ? `tel:${phone.replace(/[^+0-9]/g, "")}` : "");

/** Multiplier for pinned/scroll-storytelling distances (Admin → Animation Settings). */
export function usePinnedScale(mobile: boolean) {
  const { settings } = useSiteData();
  return mobile ? settings.animation.mobilePinnedScale : settings.animation.desktopPinnedScale;
}
