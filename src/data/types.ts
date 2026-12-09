export type InfraStatus = "existing" | "under-construction" | "planned";

export type LocationKind = "city" | "town" | "port" | "industrial" | "energy" | "coastal" | "heritage" | "airport" | "railway" | "highway" | "landmark" | "recreation";

export interface SourceRef {
  name: string;
  url: string;
}

export interface GeoLocation {
  id: string;
  name: string;
  kind: LocationKind;
  /** WGS84 longitude / latitude */
  lng: number;
  lat: number;
  summary: string;
  facts: string[];
  status: InfraStatus;
  source: SourceRef;
  /** ISO date the coordinate/source was checked */
  verifiedOn: string;
  /** "exact" = OSM feature coordinate; "approximate" = locality only (see summary) */
  precision: "exact" | "approximate";
  isBrand?: boolean;
  /** Short label for 3D scene */
  short?: string;
  /** Verified area only — never inferred. scope distinguishes a town/administrative area from a project allocation. */
  area?: { value: number; unit: "acres" | "hectares" | "sq_km"; scope: "administrative" | "project" | "facility"; source: SourceRef };
  /** Road distance from the primary location when computed from reliable routing/geometry data */
  roadDistanceKm?: number;
  roadDistanceNote?: string;
  infrastructure?: string[];
  imageUrl?: string;
  /** optional GeoJSON boundary polygon (verified sources only) */
  boundary?: [number, number][][];
  markerColor?: string;
  markerSize?: "sm" | "md" | "lg";
  visible?: boolean;
  /** lower = more important; used for label collision priority */
  priority?: number;
  featured?: boolean;
  /** additional sources, e.g. official project pages */
  sources?: SourceRef[];
  /** cpec = official CPEC project · existing = operational infrastructure · supporting = regional context · proposed = planned / developing */
  category?: "cpec" | "existing" | "supporting" | "proposed";
  heading?: string;
  significance?: string;
  relation?: string;
}

export type PropertyCategory = "industrial" | "commercial" | "residential" | "agricultural" | "investment";
export type Availability = "available" | "under-offer" | "sold";

export type Price = { type: "asking"; amountPKR: number } | { type: "on-request" };

export type DocumentationStatus = "not-provided" | "provided-unverified" | "independently-verified";

export interface Parcel {
  /** true only when boundaries come from an actual survey */
  surveyed: boolean;
  /** Closed ring of [lng, lat] */
  polygon: [number, number][];
}

export interface Property {
  slug: string;
  title: string;
  category: PropertyCategory;
  locationId: string;
  locality: string;
  lng: number;
  lat: number;
  areaAcres: number;
  price: Price;
  availability: Availability;
  images: string[];
  summary: string;
  highlights: string[];
  documentation: { status: DocumentationStatus; note: string };
  parcel?: Parcel;
  isDemo: boolean;
  featured?: boolean;
  listedOn: string;
}

export type RentalCategory = "industrial" | "commercial" | "warehouse" | "storage-yard" | "agricultural";
export type RentTerm = "monthly" | "yearly";

export interface Rental {
  slug: string;
  title: string;
  category: RentalCategory;
  locationId: string;
  locality: string;
  areaLabel: string;
  areaSqft: number;
  rent: { amountPKR: number; term: RentTerm } | { type: "on-request" };
  availableFrom: string;
  image: string;
  isDemo: boolean;
}

export interface Service {
  /** display number — derived from the saved order ("01", "02" …) */
  number: string;
  slug: string;
  title: string;
  short: string;
  description: string;
  points: string[];
  image: string;
  ctaLabel?: string;
  ctaHref?: string;
  videoUrl?: string;
  videoPoster?: string;
  videoCaption?: string;
}

export interface RoadFeature {
  id: string;
  ref: string;
  name: string;
  status: InfraStatus;
  /** [lng, lat][] */
  coords: [number, number][];
  lengthKm: number;
}

/* ---------------------------- Land cutting ---------------------------- */

/** Where a boundary came from. Nothing is ever marked verified automatically. */
export type BoundaryProvenance = "illustrative" | "user-provided" | "survey-provided" | "independently-verified";

export interface LandParcel {
  id: string;
  plotNumber: string;
  /** closed ring of [lng, lat] */
  ring: [number, number][];
  areaSqm: number;
  dimensions: string;
  category: PropertyCategory;
  price: Price;
  availability: Availability;
  roadFrontage: string;
  documentationStatus: DocumentationStatus;
}

export interface LandProject {
  id: string;
  slug: string;
  name: string;
  propertySlug?: string;
  provenance: BoundaryProvenance;
  boundary: [number, number][];
  center: [number, number];
  camera: { zoom: number; pitch: number; bearing: number };
  parcels: LandParcel[];
  isDemo: boolean;
}
