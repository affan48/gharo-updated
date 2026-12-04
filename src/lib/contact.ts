import type { SiteSettings } from "@/lib/content/schema";

/**
 * Single source for contact actions built from Admin → Global Settings. Unconfigured details return "" so callers
 * hide the action (no placeholder numbers, no fake hours, no guessed map pins).
 */
type Contact = SiteSettings["contact"];

export const DEFAULT_WA_MESSAGE = "Hello Gharo Properties, I would like to enquire about";

/** wa.me link with a prefilled message, or "" when no confirmed WhatsApp number is configured. */
export function whatsappLink(contact: Contact, message?: string): string {
  if (!contact.whatsapp) return "";
  const text = (message || contact.whatsappMessage || DEFAULT_WA_MESSAGE).trim();
  return `https://wa.me/${contact.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export const telLink = (phone: string) => (phone.trim() ? `tel:${phone.replace(/[^+0-9]/g, "")}` : "");

/** Directions: exact pin only when the office coordinates are confirmed; otherwise the written address. */
export function officeDirectionsLink(contact: Contact): string {
  if (contact.officeCoordsConfirmed && contact.officeLat && contact.officeLng)
    return `https://www.google.com/maps/dir/?api=1&destination=${contact.officeLat},${contact.officeLng}`;
  return contact.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contact.address)}` : "";
}

/** Whole years since the business was established (calculated, never hard-coded). */
export const yearsSince = (established: number, now = new Date()) => Math.max(0, now.getFullYear() - established);

/** Replaces {established} and {years} in admin-editable copy. */
export function fillTokens(text: string, brand: SiteSettings["brand"]): string {
  if (!text || !text.includes("{")) return text;
  return text.replace(/\{established\}/g, String(brand.established)).replace(/\{years\}/g, String(yearsSince(brand.established)));
}
