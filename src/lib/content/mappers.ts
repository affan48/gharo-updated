import type { BoundaryProvenance, GeoLocation, LandProject, Property, Rental, Service } from "@/data/types";
import type { AreaUnit } from "@/lib/units";

/* eslint-disable @typescript-eslint/no-explicit-any -- rows come from lib/rows.ts (snake_case plain objects) */

export type PropertyExtra = {
  id?: string;
  propertyCode?: string;
  areaValue?: number;
  areaUnit?: AreaUnit;
  description?: string;
  amenities?: string[];
  roadAccess?: string;
  videoUrl?: string;
  boundaryProvenance?: BoundaryProvenance;
  address?: string;
  /** alt text per entry of `images` (same order) */
  imageAlts?: string[];
  deh?: string;
  district?: string;
  /** map visibility & display (Admin → property → Map & Location) */
  map?: {
    explorer: boolean;
    listings: boolean;
    locationMap: boolean;
    featured: boolean;
    order: number;
    marker: boolean;
    boundary: boolean;
    label: boolean;
    subdivision: boolean;
    camera: { range?: number; tilt?: number; heading?: number; zoom?: number } | null;
  };
};
export type PropertyFull = Property & PropertyExtra;

export function mapProperty(r: any): PropertyFull {
  const rows = [...(r.images ?? r.property_images ?? [])].sort((a: any, b: any) => a.position - b.position) as { url: string; alt?: string }[];
  const altOf = new Map(rows.map((i) => [i.url, i.alt ?? ""]));
  const imgs = rows.map((i) => i.url);
  const images = imgs.length ? imgs : r.featured_image ? [r.featured_image] : ["/images/aerial/gharo.webp"];
  // the featured image always leads (hero + listing card)
  if (r.featured_image) {
    const at = images.indexOf(r.featured_image);
    if (at > 0) images.splice(at, 1);
    if (at !== 0) images.unshift(r.featured_image);
  }
  const provenance = (r.boundary_provenance ?? "illustrative") as BoundaryProvenance;
  return {
    id: r.id,
    slug: r.slug,
    propertyCode: r.property_code ?? undefined,
    title: r.title,
    category: r.category_id ?? r.category,
    locationId: r.location_id ?? "",
    locality: r.locality ?? "",
    address: r.address ?? "",
    lng: Number(r.lng),
    lat: Number(r.lat),
    areaAcres: Number(r.area_acres),
    areaValue: Number(r.area_value),
    areaUnit: r.area_unit,
    price: r.price_type === "asking" && r.price_pkr != null ? { type: "asking", amountPKR: Number(r.price_pkr) } : { type: "on-request" },
    availability: r.availability,
    images,
    imageAlts: images.map((u) => altOf.get(u) ?? ""),
    summary: r.summary ?? "",
    description: r.description ?? "",
    highlights: r.highlights ?? [],
    amenities: r.amenities ?? [],
    roadAccess: r.road_access ?? "",
    videoUrl: r.video_url ?? "",
    documentation: { status: r.documentation_status, note: r.documentation_note ?? "" },
    parcel: Array.isArray(r.boundary) && r.boundary.length > 3 ? { surveyed: provenance === "survey-provided" || provenance === "independently-verified", polygon: r.boundary } : undefined,
    boundaryProvenance: provenance,
    isDemo: !!r.is_demo,
    featured: !!r.featured,
    listedOn: r.listed_on ?? "",
    deh: r.deh ?? "",
    district: r.district ?? "",
    map: {
      explorer: r.show_on_explorer ?? true,
      listings: r.show_on_listings ?? true,
      locationMap: r.show_on_location_map ?? true,
      featured: !!r.explorer_featured,
      order: Number(r.explorer_order ?? 0),
      marker: r.show_marker ?? true,
      boundary: r.show_boundary ?? true,
      label: r.show_label ?? true,
      subdivision: !!r.enable_subdivision,
      camera: r.map_camera && typeof r.map_camera === "object" ? r.map_camera : null,
    },
  };
}

export function mapRental(r: any): Rental & { description?: string; leaseTerms?: string; deposit?: string; facilities?: string[]; lat?: number; lng?: number } {
  return {
    slug: r.slug,
    title: r.title,
    category: r.category,
    locationId: r.location_id ?? "",
    locality: r.locality ?? "",
    areaLabel: r.area_label ?? "",
    areaSqft: Number(r.area_sqft ?? 0),
    rent: r.rent_type === "amount" && r.rent_pkr != null ? { amountPKR: Number(r.rent_pkr), term: r.rent_term } : { type: "on-request" },
    availableFrom: r.available_from ?? "",
    image: r.image || r.images?.[0]?.url || "/images/aerial/gharo.webp",
    isDemo: !!r.is_demo,
    description: r.description ?? "",
    leaseTerms: r.lease_terms ?? "",
    deposit: r.deposit ?? "",
    facilities: r.facilities ?? [],
    lat: r.lat != null ? Number(r.lat) : undefined,
    lng: r.lng != null ? Number(r.lng) : undefined,
  };
}

export function mapService(r: any, index = 0): Service {
  return {
    number: String(index + 1).padStart(2, "0"),
    slug: r.slug,
    title: r.title,
    short: r.short,
    description: r.description,
    points: r.points ?? [],
    image: r.image || "/images/aerial/gharo.webp",
    ctaLabel: r.cta_label ?? "",
    ctaHref: r.cta_href ?? "",
    videoUrl: r.video_url ?? "",
    videoPoster: r.video_poster ?? "",
    videoCaption: r.video_caption ?? "",
  };
}

export function mapLocation(r: any): GeoLocation {
  return {
    id: r.id,
    name: r.name,
    short: r.short || r.name,
    kind: r.kind,
    lng: Number(r.lng),
    lat: Number(r.lat),
    summary: r.summary ?? "",
    facts: r.facts ?? [],
    infrastructure: r.infrastructure ?? [],
    status: r.infra_status,
    precision: r.precision,
    area:
      r.area_value != null && r.area_source_url
        ? { value: Number(r.area_value), unit: r.area_unit, scope: r.area_scope, source: { name: r.area_source_name || "Source", url: r.area_source_url } }
        : undefined,
    roadDistanceKm: r.road_distance_km != null ? Number(r.road_distance_km) : undefined,
    roadDistanceNote: r.road_distance_note || undefined,
    source: { name: r.source_name || "Source", url: r.source_url || "" },
    sources: Array.isArray(r.sources) ? r.sources : [],
    verifiedOn: r.verified_on ?? "",
    imageUrl: r.image_url || undefined,
    boundary: Array.isArray(r.boundary) ? r.boundary : undefined,
    markerColor: r.marker_color || undefined,
    markerSize: r.marker_size,
    visible: r.visible,
    priority: r.priority,
    featured: !!r.featured,
    isBrand: !!r.is_primary,
    category: r.category || "existing",
    heading: r.heading || undefined,
    significance: r.significance || undefined,
    relation: r.relation || undefined,
  };
}

export function mapLandProject(r: any): LandProject {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    propertySlug: (r.property ?? r.properties)?.slug ?? undefined,
    provenance: r.provenance,
    boundary: r.boundary,
    center: [Number(r.center_lng), Number(r.center_lat)],
    camera: { zoom: 15.5, pitch: 45, bearing: 0, ...(r.camera ?? {}) },
    isDemo: !!r.is_demo,
    parcels: [...(r.parcels ?? r.land_parcels ?? [])]
      .sort((a: any, b: any) => a.position - b.position)
      .map((p: any) => ({
        id: p.id,
        plotNumber: p.plot_number,
        ring: p.ring,
        areaSqm: Number(p.area_sqm),
        dimensions: p.dimensions ?? "",
        category: p.category,
        price: p.price_type === "asking" && p.price_pkr != null ? { type: "asking" as const, amountPKR: Number(p.price_pkr) } : { type: "on-request" as const },
        availability: p.availability,
        roadFrontage: p.road_frontage ?? "",
        documentationStatus: p.documentation_status,
      })),
  };
}
