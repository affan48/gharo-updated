import { LAND_EXPLORER_DESCRIPTION } from "@/lib/explorer";
import type { Chapter, NavItem, SectionType, SeoMeta } from "./schema";
import { DEFAULT_POLICIES, policyContent } from "./policies";
import { parseSectionContent, parseSettings, chapterSchema, seoSchema } from "./schema";
import type { LandParcel, LandProject } from "@/data/types";
import { properties } from "@/data/properties";
import { CORRIDOR_FIGURES, legKm } from "./figures";

/**
 * Default content: identical to the original hard-coded site. Used as
 *  (1) the fallback when the MySQL database (DATABASE_URL) is not configured, and
 *  (2) the seed for the database (prisma/seed-data.ts → prisma/seed.ts and database/gharo-properties.sql).
 */

const totalKm = CORRIDOR_FIGURES.totalKm;
export { CORRIDOR_FIGURES };

export const defaultSettings = parseSettings({
  footer: {
    description: "Research-driven land investment and real estate advisory across the Gharo, Dhabeji and Thatta corridors of southern Sindh.",
    copyright: "© {year} Gharo Properties. All rights reserved.",
    columns: [],
  },
});

export const defaultNavigation: NavItem[] = [
  { label: "Home", href: "/", image: "/images/aerial/gharo.webp" },
  { label: "About", href: "/about", image: "/images/aerial/thatta.webp" },
  { label: "Properties", href: "/properties", image: "/images/aerial/dhabeji.webp" },
  { label: "Map", href: "/map", image: "/images/aerial/region.webp" },
  { label: "Rent", href: "/rent", image: "/images/aerial/port-qasim.webp" },
  { label: "Services", href: "/services", image: "/images/aerial/fields.webp" },
  { label: "Contact", href: "/contact", image: "/images/aerial/coast.webp" },
].map((n, i) => ({ id: `nav-${i + 1}`, visible: true, position: i, ...n }));

/* ------------------------------ Pages ------------------------------ */

export const SYSTEM_PAGES = [
  { slug: "", title: "Home" },
  { slug: "about", title: "About" },
  { slug: "properties", title: "Properties" },
  { slug: "map", title: "Map" },
  { slug: "rent", title: "Rent" },
  { slug: "services", title: "Services" },
  { slug: "contact", title: "Contact" },
] as const;

type Seed = { key: string; type: SectionType; content: Record<string, unknown> };

const home: Seed[] = [
  {
    key: "hero",
    type: "hero",
    content: {
      heroMode: "3d",
      eyebrow: "Gharo, Sindh",
      headline: "Beyond Land.\nTowards\nOpportunity.",
      mutedFrom: 1,
      subheadline: "Discover the potential of emerging investment corridors.",
      ctaLabel: "Explore Opportunities",
      ctaHref: "/properties",
      backgroundImage: "/images/aerial/gharo.webp",
      imageAlt: "Satellite view of Gharo, Gharo Creek and the N-5",
      overlayOpacity: 0.45,
    },
  },
  {
    key: "intro",
    type: "intro",
    content: {
      eyebrow: "A Different Perspective",
      headline: "Land Is Only\nThe Beginning.",
      subheadline: "We connect people with strategically positioned land and informed investment opportunities.",
      image: "/images/aerial/corridor.webp",
      imageAlt: "Satellite view of the N-5 corridor near Gharo",
      image2: "/images/aerial/gharo.webp",
      image2Alt: "Satellite view of Gharo town and Gharo Creek",
      showCounters: true,
    },
  },
  {
    key: "connectivity",
    type: "connectivity",
    content: {
      eyebrow: "The Corridor",
      headline: "Connected By Geography.\nDefined By Opportunity.",
      ctaLabel: "Explore Gharo Properties",
      ctaHref: "/properties",
      cta2Label: "Explore The Corridor",
      cta2Href: "/map",
    },
  },
  {
    key: "why",
    type: "why",
    content: {
      eyebrow: "Why Gharo",
      items: [
        { n: "01", title: "Regional Connectivity", text: `Gharo sits on the N-5 National Highway between Karachi and Thatta — about ${totalKm} km of mapped highway end to end.`, image: "/images/aerial/corridor.webp", highlight: ["karachi", "thatta"] },
        { n: "02", title: "Industrial Development", text: "Established industrial zones at Bin Qasim lie to the west, and the 1,530-acre Dhabeji SEZ is under development nearby.", image: "/images/aerial/dhabeji.webp", highlight: ["dhabeji", "port-qasim", "z:industrial"] },
        { n: "03", title: "Port Accessibility", text: `Port Qasim's highway turn-off is roughly ${legKm("port-qasim", "gharo")} km west of Gharo along the N-5.`, image: "/images/aerial/port-qasim.webp", highlight: ["port-qasim", "z:port"] },
        { n: "04", title: "Emerging Infrastructure", text: "The surrounding districts host operational projects of the Gharo–Jhimpir wind energy corridor.", image: "/images/aerial/fields.webp", highlight: ["jhimpir", "z:wind"] },
        { n: "05", title: "Long-Term Land Potential", text: "Land is a long-horizon decision. We assess access, documentation and context — never promised appreciation.", image: "/images/aerial/gharo.webp", highlight: ["gharo"] },
      ],
    },
  },
  {
    key: "featured",
    type: "featured",
    content: {
      eyebrow: "Featured Land",
      headline: "Selected\nOpportunities.",
      description: "Listings shown are clearly marked demonstrations until verified property data is supplied. Parcel outlines are illustrative, not surveyed.",
      ctaLabel: "View All Properties",
      ctaHref: "/properties",
      limit: 4,
    },
  },
  {
    key: "land",
    type: "landExplorer",
    content: {
      eyebrow: "Interactive Land Explorer",
      headline: "See The Land\nDifferently.",
      description: LAND_EXPLORER_DESCRIPTION,
    },
  },
  {
    key: "services",
    type: "services",
    content: { eyebrow: "Our Services", headline: "Expertise\nBeyond Land.", ctaLabel: "All Services", ctaHref: "/services" },
  },
  {
    key: "philosophy",
    type: "philosophy",
    content: {
      eyebrow: "Investment Philosophy",
      headline: "Invest With\nPerspective.",
      subheadline: "Informed decisions begin with understanding the land, its location and its surrounding opportunities.",
      backgroundImage: "/images/aerial/coast.webp",
      align: "center",
      overlayOpacity: 0.6,
    },
  },
  {
    key: "cta",
    type: "cta",
    content: {
      eyebrow: "Begin",
      headline: "Your Next Opportunity\nStarts Here.",
      ctaLabel: "Schedule a Consultation",
      ctaHref: "/contact?type=general-consultation",
      cta2Label: "Arrange a Site Visit",
      cta2Href: "/contact?type=site-visit",
      align: "center",
    },
  },
];

const about: Seed[] = [
  { key: "hero", type: "pageHero", content: { eyebrow: "About", headline: "Beyond Transactions.\nTowards Possibilities.", backgroundImage: "/images/aerial/thatta.webp", heroMode: "image" } },
  {
    key: "who",
    type: "richText",
    content: {
      eyebrow: "Who we are",
      subheadline:
        "Gharo Properties is a research-driven land investment and advisory brand. We study the geography of southern Sindh — its highways, ports, industrial zones and settlements — so that every recommendation begins with an understanding of place.",
      description: "We work across Gharo, Dhabeji, Thatta and the corridors that connect them, supporting buyers, sellers and businesses with clear, documented and responsible guidance.",
    },
  },
  {
    key: "statements",
    type: "statement",
    content: {
      items: [
        { title: "Our mission", text: "Connect investors with informed land opportunities through research, geographical understanding and responsible guidance." },
        { title: "Our vision", text: "Become a trusted source of land investment intelligence across emerging geographical corridors." },
      ],
      image: "/images/aerial/coast.webp",
      imageAlt: "Satellite view of the coastline and creeks west of Gharo",
    },
  },
  {
    key: "approach",
    type: "approach",
    content: {
      eyebrow: "Our Approach",
      items: [
        { n: "01", title: "Research", text: "We begin with the ground itself — elevation, drainage, access and the shape of the surrounding plain." },
        { n: "02", title: "Identify", text: "We locate settlements, ports and anchors of activity that give a parcel its context." },
        { n: "03", title: "Evaluate", text: "We overlay roads, industrial zones and constraints, and weigh documentation before price." },
        { n: "04", title: "Connect", text: "We connect informed buyers with land whose position they genuinely understand." },
      ],
    },
  },
  {
    key: "region",
    type: "region",
    content: {
      eyebrow: "Our region",
      headline: "Gharo, at the\ncentre of the corridor.",
      description: "Between Karachi's port-industrial east and historic Thatta, Gharo sits on the N-5 at the head of Gharo Creek — with the wind corridor to the north and the Indus delta coast to the south.",
    },
  },
  { key: "cta", type: "cta", content: { headline: "Understand the land\nbefore you own it.", ctaLabel: "Book a consultation", ctaHref: "/contact?type=general-consultation", align: "center" } },
];

const pageHero = (eyebrow: string, headline: string, description: string, image = "") => ({ key: "hero", type: "pageHero" as const, content: { eyebrow, headline, description, image } });

const pages: Record<string, Seed[]> = {
  "": home,
  about,
  properties: [
    pageHero("Property Discovery", "Find Land.\nDiscover Potential.", "Filter by location, category, area, price and availability — or switch to the map to see every listing in its geographical context.", "/images/aerial/fields.webp"),
    { key: "listing", type: "listing", content: { supporting: "Demonstration content. All listings below are illustrative placeholders until verified property data is supplied. They do not represent properties offered for sale." } },
  ],
  map: [
    pageHero("Geographical Intelligence", "Opportunity\nHas An Address.", "Explore the corridor in satellite, architectural or 3D terrain views. Select any location for context, sources and measured distances."),
    { key: "map", type: "mapEmbed", content: {} },
  ],
  rent: [
    pageHero("Rental & Leasing", "Space For\nYour Next Move.", "Yards, warehouses, roadside plots and farmland — leased on monthly or yearly terms.", "/images/aerial/port-qasim.webp"),
    { key: "listing", type: "listing", content: { supporting: "Demonstration content. Categories and listings shown are illustrative until the rental offering is confirmed." } },
    {
      key: "requirements",
      type: "imageText",
      content: {
        eyebrow: "Tailored requirements",
        headline: "Need a specific\nfootprint?",
        description: "Share your operational brief — area, access, power, timeline — and we will shortlist suitable space.",
        ctaLabel: "Send a requirement",
        ctaHref: "/contact?type=rental-inquiry",
        image: "/images/aerial/dhabeji.webp",
        imageAlt: "Satellite view of Dhabeji",
      },
    },
  ],
  services: [
    pageHero("Our Services", "Expertise\nBeyond Land.", "Five disciplines, one process: understand the land, its location and its context before any decision."),
    { key: "chapters", type: "serviceChapters", content: {} },
    {
      key: "cta",
      type: "cta",
      content: { eyebrow: "Consultation", headline: "Start with a\nconversation.", subheadline: "Tell us what you are looking for and we will outline how we can help — without obligation.", ctaLabel: "Book a service consultation", ctaHref: "/contact?type=general-consultation", cta2Label: "Browse land", cta2Href: "/properties", align: "center" },
    },
  ],
  contact: [
    pageHero("Contact", "Let's Explore\nWhat's Next.", ""),
    { key: "form", type: "contactForm", content: {} },
  ],
};

export function defaultSections(page: string) {
  const policy = DEFAULT_POLICIES.find((p) => p.slug === page);
  if (!pages[page] && policy)
    return [{ id: `default-${page}-policy`, page, key: "policy", type: "policy" as const, position: 0, visible: true, content: parseSectionContent(policyContent(policy)) }];
  return (pages[page] ?? []).map((s, i) => ({
    id: `default-${page || "home"}-${s.key}`,
    page,
    key: s.key,
    type: s.type,
    position: i,
    visible: true,
    content: parseSectionContent(s.content),
  }));
}
export const allDefaultSections = () => SYSTEM_PAGES.flatMap((p) => defaultSections(p.slug));

export const defaultSeo: Record<string, SeoMeta> = Object.fromEntries(
  (
    [
      ["", "Beyond Land. Towards Opportunity.", "Research-driven land investment and real estate advisory across the Gharo, Dhabeji and Thatta corridors of southern Sindh."],
      ["about", "About", "Gharo Properties is a research-driven land investment and advisory brand focused on the emerging corridors of southern Sindh."],
      ["properties", "Properties", "Industrial, commercial, agricultural and investment land along the Gharo, Dhabeji and Thatta corridor."],
      ["map", "Map", "Interactive geographical map of the Karachi – Port Qasim – Dhabeji – Gharo – Thatta corridor built from OpenStreetMap, Sentinel-2 and elevation data."],
      ["rent", "Rent", "Industrial land, commercial plots, warehouses, open storage yards and agricultural leases along the Gharo corridor."],
      ["services", "Services", "Land sales and transactions, marketing, documentation and transfer assistance, industrial and commercial land solutions, and development planning."],
      ["contact", "Contact", "Enquire about land, rentals, site visits or a consultation with Gharo Properties."],
    ] as const
  )
    .map(([slug, title, description]) => [slug as string, title as string, description as string])
    .concat(DEFAULT_POLICIES.map((p) => [p.slug, p.title, p.description]))
    .map(([slug, title, description]) => [slug, seoSchema.parse({ title, description })])
);

/* --------------------------- Connectivity chapters --------------------------- */

export const defaultChapters: Chapter[] = [
  {
    n: "01",
    title: "Discover Gharo",
    text: "From the regional view, the camera settles on Gharo — on the N-5 at the head of Gharo Creek.",
    facts: ["24.7409°N, 67.5810°E", "District Thatta, Sindh"],
    targetLng: 67.581, targetLat: 24.7409, distance: 30, polar: 38, azimuth: 0, mobileDistance: 40, route: 0,
    labels: ["gharo"], zones: [], focusLocationId: "gharo",
  },
  {
    n: "02",
    title: "The Surrounding Region",
    text: "Cultivated plains to the south and east, the creek to the west, Dhabeji and Gujjo along the highway.",
    facts: ["Gharo Creek — Indus-delta tidal channel", "Taluka Mirpur Sakro"],
    targetLng: 67.6, targetLat: 24.73, distance: 46, polar: 42, azimuth: -6, mobileDistance: 60, route: 0,
    labels: ["gharo", "gharo-creek", "dhabeji", "gujjo", "mirpur-sakro"], zones: [], focusLocationId: "gharo",
  },
  {
    n: "03",
    title: "National Highway Connectivity",
    text: "The N-5 alignment, drawn from OpenStreetMap, runs through Gharo between Karachi and Thatta.",
    facts: [`Quaidabad → Thatta ≈ ${totalKm} km along the mapped N-5`, `Gharo → Thatta ≈ ${legKm("gharo", "thatta")} km`, `Gharo → Dhabeji ≈ ${legKm("dhabeji", "gharo")} km`],
    targetLng: 67.5, targetLat: 24.79, distance: 78, polar: 44, azimuth: 0, mobileDistance: 100, route: 1,
    labels: ["gharo", "karachi", "dhabeji", "gujjo", "thatta", "n5"], zones: [], focusLocationId: "gharo",
  },
  {
    n: "04",
    title: "Industrial Connectivity",
    text: "Dhabeji, and the Dhabeji Special Economic Zone under development in Thatta District.",
    facts: ["Dhabeji SEZ: 1,530-acre project allocation (SEZMC / CPEC)", "Groundbreaking 15 July 2023 — development in progress", "Official SEZ boundary not yet published in open data"],
    targetLng: 67.53, targetLat: 24.79, distance: 22, polar: 50, azimuth: 14, mobileDistance: 30, route: 1,
    labels: ["gharo", "dhabeji", "dhabeji-sez", "dhabeji-station"], zones: ["industrial"], focusLocationId: "dhabeji-sez",
  },
  {
    n: "05",
    title: "Port Connectivity",
    text: "Port Qasim and the Bin Qasim industrial belt, west along the N-5. Planned links are labelled as planned.",
    facts: [`Gharo → Port Qasim turn-off ≈ ${legKm("port-qasim", "gharo")} km via N-5`, "Port Qasim Authority — Qasim International Container Terminal", "Dhabeji SEZ–Port Qasim access road: planned"],
    targetLng: 67.42, targetLat: 24.8, distance: 40, polar: 46, azimuth: -10, mobileDistance: 56, route: 1,
    labels: ["gharo", "port-qasim", "steel-mills", "bin-qasim-industrial", "dhabeji"], zones: ["port", "industrial", "energy"], focusLocationId: "port-qasim",
  },
  {
    n: "06",
    title: "Energy & Regional Landscape",
    text: "Wind farms of the Gharo–Jhimpir corridor to the north-east; cultivated plains around Gharo.",
    facts: ["Jhimpir wind cluster — operational wind farms (OSM)", "Agricultural plains between Gharo and Thatta"],
    targetLng: 67.78, targetLat: 24.88, distance: 70, polar: 44, azimuth: -18, mobileDistance: 90, route: 1,
    labels: ["gharo", "jhimpir", "three-gorges-wind", "thatta"], zones: ["wind"], focusLocationId: "jhimpir",
  },
  {
    n: "07",
    title: "Greater Regional Connectivity",
    text: "Karachi to the west, Thatta to the east, the delta coast to the south — with Gharo between them.",
    facts: ["M-9 Motorway — regional context to the north", "Keti Bandar — Indus-delta coast"],
    targetLng: 67.55, targetLat: 24.7, distance: 108, polar: 36, azimuth: -4, mobileDistance: 140, route: 1,
    labels: ["gharo", "karachi", "port-qasim", "dhabeji", "thatta", "jhimpir", "keti-bandar", "m9"], zones: ["port", "industrial", "wind"], focusLocationId: "gharo",
  },
  {
    n: "08",
    title: "Explore Gharo",
    text: "Back to Gharo. Enter the interactive map, or discover land around it.",
    facts: [],
    targetLng: 67.581, targetLat: 24.7409, distance: 26, polar: 40, azimuth: 12, mobileDistance: 36, route: 1,
    labels: ["gharo", "dhabeji", "gujjo", "gharo-creek"], zones: [], focusLocationId: "gharo",
  },
  {
    n: "09",
    title: "CPEC & Industrial Connectivity",
    subtitle: "Connected to a Greater Opportunity.",
    text: "Explore Gharo's proximity to regional industrial infrastructure and the developing Dhabeji Special Economic Zone, a priority project under the China-Pakistan Economic Corridor.",
    facts: [
      "Dhabeji SEZ — CPEC priority zone, under development (SEZMC)",
      "Port Qasim — deep-water port and CPEC power project",
      "ML-1 railway via Dhabeji and Gharo — CPEC upgrade proposed",
      "N-5 National Highway and M-9 motorway links",
    ],
    targetLng: 67.46, targetLat: 24.8, distance: 64, polar: 42, azimuth: -8, mobileDistance: 86, route: 1,
    labels: ["gharo", "dhabeji-sez", "port-qasim", "bin-qasim-industrial", "steel-mills", "dhabeji-station", "gharo-station", "m9"],
    zones: ["industrial", "port", "port-qasim-coal-power"], routes: ["ml1", "n5", "m9"], focusLocationId: "dhabeji-sez",
  },
].map((c, i) => chapterSchema.parse({ ...c, id: `chapter-${c.n}`, position: i }));

/* --------------------------- Demo land project --------------------------- */

/** Splits an illustrative rectangular boundary into rows × cols plots (demonstration only). */
function subdivide(ring: [number, number][], rows: number, cols: number, prefix: string, seedProperty: (typeof properties)[number]): LandParcel[] {
  const [A, B, C, D] = ring;
  const lerp = (p: [number, number], q: [number, number], t: number): [number, number] => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const at = (u: number, v: number) => lerp(lerp(A, B, u), lerp(D, C, u), v);
  const out: LandParcel[] = [];
  const statuses: LandParcel["availability"][] = ["available", "available", "under-offer", "available", "sold", "available", "available", "sold", "under-offer", "available"];
  const totalSqm = seedProperty.areaAcres * 4046.8564;
  let k = 0;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const g = 0.012;
      const p: [number, number][] = [at(c / cols + g, r / rows + g), at((c + 1) / cols - g, r / rows + g), at((c + 1) / cols - g, (r + 1) / rows - g), at(c / cols + g, (r + 1) / rows - g)];
      p.push(p[0]);
      const areaSqm = Math.round((totalSqm / (rows * cols)) * (1 - 4 * g) ** 2);
      out.push({
        id: `${prefix}-${k + 1}`,
        plotNumber: `${String.fromCharCode(65 + r)}-${c + 1}`,
        ring: p,
        areaSqm,
        dimensions: "Illustrative",
        category: seedProperty.category,
        price: { type: "on-request" },
        availability: statuses[k % statuses.length],
        roadFrontage: r === 0 ? "N-5 side (illustrative)" : "Internal access (illustrative)",
        documentationStatus: "not-provided",
      });
      k++;
    }
  return out;
}

const demoProp = properties.find((p) => p.slug === "gharo-n5-industrial-frontage")!;
export const defaultLandProjects: LandProject[] = [
  {
    id: "demo-gharo-n5",
    slug: "gharo-n5-frontage-layout",
    name: "N-5 Industrial Frontage — Illustrative Layout",
    propertySlug: demoProp.slug,
    provenance: "illustrative",
    boundary: demoProp.parcel!.polygon,
    center: [demoProp.lng, demoProp.lat],
    camera: { zoom: 15.6, pitch: 45, bearing: -12 },
    parcels: subdivide(demoProp.parcel!.polygon.slice(0, 4) as [number, number][], 2, 5, "demo-gharo-n5", demoProp),
    isDemo: true,
  },
];
