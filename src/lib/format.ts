import type { Availability, Price, PropertyCategory, RentalCategory } from "@/data/types";

export const categoryLabel: Record<PropertyCategory, string> = {
  industrial: "Industrial Land",
  commercial: "Commercial Land",
  residential: "Residential Land",
  agricultural: "Agricultural Land",
  investment: "Investment Land",
};

/** All property (land) categories, in display order. */
export const PROPERTY_CATEGORIES: PropertyCategory[] = ["industrial", "commercial", "residential", "agricultural", "investment"];

export const rentalCategoryLabel: Record<RentalCategory, string> = {
  industrial: "Industrial Land",
  commercial: "Commercial Land",
  warehouse: "Warehouse",
  "storage-yard": "Open Storage Yard",
  agricultural: "Agricultural Land",
};

export const availabilityLabel: Record<Availability, string> = {
  available: "Available",
  "under-offer": "Under Offer",
  sold: "Sold",
};

export function formatPKR(n: number) {
  if (n >= 1e7) return `PKR ${(n / 1e7).toLocaleString("en-PK", { maximumFractionDigits: 2 })} Crore`;
  if (n >= 1e5) return `PKR ${(n / 1e5).toLocaleString("en-PK", { maximumFractionDigits: 2 })} Lakh`;
  return `PKR ${n.toLocaleString("en-PK")}`;
}

export const formatPrice = (p: Price) => (p.type === "on-request" ? "Price on request" : formatPKR(p.amountPKR));

export const formatAcres = (a: number) =>
  `${a.toLocaleString("en-PK", { maximumFractionDigits: 2 })} ${a === 1 ? "acre" : "acres"}`;
