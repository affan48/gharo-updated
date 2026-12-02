/**
 * Interactive Land Explorer data model (client-safe). Built on the server from the property records — the single
 * source of truth — so the homepage explorer, the listings and the property pages always agree.
 */
import type { Availability, BoundaryProvenance, DocumentationStatus, LandParcel, Price, PropertyCategory } from "@/data/types";

export type LngLat = [number, number];

export const LAND_EXPLORER_DESCRIPTION =
  "Explore independent land opportunities across Gharo and surrounding regions. Select a property to discover its location, boundaries, accessibility and surrounding infrastructure.";

export interface ExplorerPlot {
  id: string;
  label: string;
  availability: Availability;
  ring: LngLat[];
}

export interface ExplorerItem {
  id: string;
  slug: string;
  kind: "sale" | "rent";
  /** public reference (property code, or the slug when none is set) */
  ref: string;
  name: string;
  lat: number;
  lng: number;
  locality: string;
  /** linked map location name (e.g. "Gharo") */
  location: string;
  locationId: string;
  deh: string;
  district: string;
  category: PropertyCategory | string;
  categoryLabel: string;
  areaLabel: string;
  areaAcres: number;
  price: Price;
  availability: Availability;
  image: string;
  imageAlt: string;
  summary: string;
  roadAccess: string;
  documentation: DocumentationStatus;
  /** saved boundary only — never generated. null → marker only */
  boundary: LngLat[] | null;
  provenance: BoundaryProvenance;
  /** boundary is survey-provided or independently verified */
  verified: boolean;
  href: string;
  featured: boolean;
  order: number;
  showMarker: boolean;
  showBoundary: boolean;
  showLabel: boolean;
  camera: { range?: number; tilt?: number; heading?: number; zoom?: number } | null;
  isDemo: boolean;
  /** only when the property has "Enable subdivision" ON and a published land project */
  plots: ExplorerPlot[] | null;
  plotsConceptual: boolean;
}

export const PROVENANCE_TEXT: Record<BoundaryProvenance, string> = {
  illustrative: "Illustrative boundary — approximate, not surveyed",
  "user-provided": "Owner-provided boundary — approximate, not verified",
  "survey-provided": "Survey-provided boundary",
  "independently-verified": "Independently verified boundary",
};
export const DOC_TEXT: Record<DocumentationStatus, string> = {
  "not-provided": "Not provided",
  "provided-unverified": "Provided — not independently verified",
  "independently-verified": "Independently verified",
};

export const validLL = (lat: number, lng: number) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);

export function ringCentroid(ring: LngLat[]): LngLat {
  const pts = ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1] ? ring.slice(0, -1) : ring;
  return [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
}

/** Bounding box [[w,s],[e,n]] of items (marker + boundary points). */
export function itemsBounds(items: ExplorerItem[]): [LngLat, LngLat] | null {
  const pts: LngLat[] = items.flatMap((i) => (i.boundary && i.showBoundary ? i.boundary : [[i.lng, i.lat] as LngLat]));
  if (!pts.length) return null;
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return [
    [Math.min(...xs), Math.min(...ys)],
    [Math.max(...xs), Math.max(...ys)],
  ];
}
/** Approximate ground extent (m) of a bbox. */
export function boundsExtentM(b: [LngLat, LngLat]) {
  const mid = ((b[0][1] + b[1][1]) / 2) * (Math.PI / 180);
  return Math.max((b[1][0] - b[0][0]) * 111_320 * Math.cos(mid), (b[1][1] - b[0][1]) * 111_320);
}

/* ------------------------------ filters ------------------------------ */

export type CategoryFilter = "all" | "agricultural" | "residential" | "commercial" | "industrial";
export type AreaBand = "all" | "lt5" | "5to20" | "20to100" | "gt100";
export interface ExplorerFilters {
  category: CategoryFilter;
  availability: Record<Availability, boolean>;
  location: string; // "" = all
  kind: "all" | "sale" | "rent";
  area: AreaBand;
}
export const DEFAULT_FILTERS: ExplorerFilters = { category: "all", availability: { available: true, "under-offer": true, sold: true }, location: "", kind: "all", area: "all" };
export const AREA_BANDS: { id: AreaBand; label: string; test: (a: number) => boolean }[] = [
  { id: "all", label: "Any size", test: () => true },
  { id: "lt5", label: "Under 5 acres", test: (a) => a < 5 },
  { id: "5to20", label: "5 – 20 acres", test: (a) => a >= 5 && a < 20 },
  { id: "20to100", label: "20 – 100 acres", test: (a) => a >= 20 && a < 100 },
  { id: "gt100", label: "100+ acres", test: (a) => a >= 100 },
];

export function applyFilters(items: ExplorerItem[], f: ExplorerFilters, skip?: keyof ExplorerFilters) {
  return items.filter(
    (i) =>
      (skip === "category" || f.category === "all" || i.category === f.category) &&
      (skip === "availability" || f.availability[i.availability]) &&
      (skip === "location" || !f.location || i.locationId === f.location || i.locality === f.location) &&
      (skip === "kind" || f.kind === "all" || i.kind === f.kind) &&
      (skip === "area" || (AREA_BANDS.find((b) => b.id === f.area)?.test(i.areaAcres) ?? true))
  );
}

/** Live counts per filter option, each computed with the other filters applied (faceted). */
export function facetCounts(items: ExplorerItem[], f: ExplorerFilters) {
  const by = <K extends string>(list: ExplorerItem[], key: (i: ExplorerItem) => K) => list.reduce((m, i) => ((m[key(i)] = (m[key(i)] ?? 0) + 1), m), {} as Record<string, number>);
  const cat = applyFilters(items, f, "category");
  const av = applyFilters(items, f, "availability");
  const loc = applyFilters(items, f, "location");
  const kind = applyFilters(items, f, "kind");
  const area = applyFilters(items, f, "area");
  return {
    category: { all: cat.length, ...by(cat, (i) => i.category as string) } as Record<string, number>,
    availability: by(av, (i) => i.availability),
    location: { "": loc.length, ...by(loc, (i) => i.locationId || i.locality) } as Record<string, number>,
    kind: { all: kind.length, ...by(kind, (i) => i.kind) } as Record<string, number>,
    area: Object.fromEntries(AREA_BANDS.map((b) => [b.id, area.filter((i) => b.test(i.areaAcres)).length])) as Record<AreaBand, number>,
  };
}

export const plotsFromParcels = (parcels: LandParcel[]): ExplorerPlot[] => parcels.filter((p) => p.ring?.length > 3).map((p) => ({ id: p.id, label: p.plotNumber, availability: p.availability, ring: p.ring as LngLat[] }));
