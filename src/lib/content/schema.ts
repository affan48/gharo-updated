import { z } from "zod";

/**
 * Schema-validated content model shared by the public site, the admin portal and the seed generator.
 * Every field degrades to a safe default (`.catch`) so malformed database content can never break a page.
 */

const s = (d = "", max = 5000) => z.string().max(max).catch(d);
const n = (d: number, min = -Infinity, max = Infinity) => z.coerce.number().min(min).max(max).catch(d);
const b = (d: boolean) => z.boolean().catch(d);
const url = (d = "") =>
  z
    .string()
    .max(2000)
    .refine((v) => v === "" || v.startsWith("/") || /^https?:\/\//.test(v) || v.startsWith("#") || v.startsWith("mailto:") || v.startsWith("tel:"), "Invalid URL")
    .catch(d);
/** Object whose fields all self-default; non-object input becomes {} so nested defaults always apply. */
const obj = <T extends z.ZodRawShape>(shape: T) =>
  z.preprocess((v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {}), z.object(shape));
const hex = (d: string) => z.string().regex(/^#[0-9a-fA-F]{6}$/).catch(d);

/* ------------------------------ Settings ------------------------------ */

/** Confirmed business details (client brief, 2026-12-04). */
export const OFFICIAL_EMAIL = "admin@gharoproperties.pk";
export const KARACHI_OFFICE =
  "Shop No. 9, Plot C-16, Burhani Avenue Road, Jetpur Terrace, near Bohri Jamat Khana, Baloch Colony Flyover, Karachi, Pakistan.";
/** Placeholder values shipped by earlier releases — treated as "not configured" wherever they still exist. */
const PLACEHOLDER_PHONES = ["+92 300 0000000"];
const PLACEHOLDER_WHATSAPP = ["923000000000"];
const PLACEHOLDER_EMAILS = ["info@example.com"];
const PLACEHOLDER_HOURS = ["Mon – Sat · 10:00 – 18:00 PKT"];
const OLD_DEFAULT_OFFICE = { lat: 24.7418, lng: 67.5853 };

export const linkSchema = z.object({ label: s("", 80), href: url("/") });

const MAP_MODES = ["inherit", "hybrid", "satellite", "roadmap", "3d"] as const;
/** Per-surface map override: provider (inherit global / force Google / force MapLibre / hide), mode, height px (0 = default). */
const mapSurface = (mode: (typeof MAP_MODES)[number], height: number) =>
  obj({
    provider: z.enum(["inherit", "google", "maplibre", "off"]).catch("inherit"),
    mode: z.enum(MAP_MODES).catch(mode),
    height: n(height, 0, 1400),
  });
export type MapSurfaceKey = "land" | "listings" | "property" | "rentals" | "mapPage" | "contact";

export const settingsSchema = obj({
  brand: obj({
      name: s("Gharo Properties", 80),
      tagline: s("Beyond Land. Towards Opportunity.", 120),
      description: s(
        "Research-driven land investment and real estate advisory across the Gharo, Dhabeji and Thatta corridors of southern Sindh.",
        400
      ),
      logoUrl: url(""),
      logoAltUrl: url(""),
      mobileLogoUrl: url(""),
      faviconUrl: url(""),
      /** year the business was established — years of experience are calculated from it, never hard-coded */
      established: n(2003, 1900, 2100),
    }),
  /**
   * Central contact details. Only CONFIRMED values are stored; an empty value means "not configured" and the
   * matching action (call, WhatsApp, hours, map pin) is hidden everywhere on the site.
   */
  contact: obj({
      /** legacy flag (pre-2026-12); no longer shown — unconfirmed fields are simply left empty */
      isPlaceholder: b(false),
      phone: s("", 40),
      whatsapp: z.union([z.string().regex(/^\d{8,15}$/), z.literal("")]).catch(""),
      email: z.string().email().catch(OFFICIAL_EMAIL),
      emailLabel: s("Business & collaboration enquiries", 80),
      /** notification recipient for website enquiries (used when ENQUIRY_TO_EMAIL is not set on the server) */
      enquiryEmail: z.union([z.string().email(), z.literal("")]).catch(""),
      address: s(KARACHI_OFFICE, 240),
      addressLabel: s("Karachi office", 60),
      hours: s("", 120),
      /** office pin — used on maps only when officeCoordsConfirmed is on; otherwise an address-based directions link */
      officeLng: n(0, -180, 180),
      officeLat: n(0, -90, 90),
      officeCoordsConfirmed: b(false),
      /** default WhatsApp opening message */
      whatsappMessage: s("Hello Gharo Properties, I would like to enquire about", 300),
    }),
  social: z.array(linkSchema).max(12).catch([]),
  header: obj({
      ctaLabel: s("Enquire", 30),
      ctaHref: url("/contact"),
      showCurrentPage: b(true),
    }),
  footer: obj({
      description: s("", 400),
      copyright: s("© {year} Gharo Properties. All rights reserved.", 200),
      columns: z
        .array(z.object({ title: s("", 60), links: z.array(linkSchema).max(12).catch([]) }))
        .max(4)
        .catch([]),
    }),
  appearance: obj({
      ink: hex("#071321"),
      ink2: hex("#0B1B2D"),
      surface: hex("#10243A"),
      deep: hex("#19354C"),
      bone: hex("#EAE8E1"),
      mist: hex("#94A3B8"),
      gold: hex("#B9A17C"),
      headingFont: z.enum(["manrope", "sora"]).catch("manrope"),
      bodyFont: z.enum(["dm-sans", "inter"]).catch("dm-sans"),
      sectionSpacing: z.enum(["compact", "default", "airy"]).catch("default"),
      buttonStyle: z.enum(["pill", "square"]).catch("pill"),
      overlayStrength: n(1, 0.4, 1.6),
    }),
  animation: obj({
      cursor: b(true),
      preloader: b(true),
      preloaderStyle: z.enum(["contour", "minimal"]).catch("contour"),
      intensity: n(1, 0, 1.5),
      smoothScroll: b(true),
      lerp: n(0.12, 0.06, 0.2),
      wheelMultiplier: n(1.15, 0.6, 1.6),
      touchMultiplier: n(1.2, 0.6, 2),
      scrub: n(0.6, 0, 2),
      desktopPinnedScale: n(0.85, 0.5, 1.2),
      mobileSmoothScroll: b(false),
      mobilePinnedScale: n(0.55, 0.35, 1),
      mobileReduced3D: b(true),
      reducedMotion: z.enum(["respect", "minimal"]).catch("respect"),
    }),
  map: obj({
      primaryLocationId: s("gharo", 80),
    }),
  /** Google Maps / MapLibre configuration (Admin → Map & Locations → Map settings). No credentials here. */
  maps: obj({
      provider: z.enum(["google", "maplibre"]).catch("google"),
      mode: z.enum(["hybrid", "satellite", "roadmap"]).catch("hybrid"),
      lat: n(24.742, -90, 90),
      lng: n(67.5931, -180, 180),
      zoom: n(13, 3, 21),
      range: n(6600, 200, 500_000),
      tilt: n(0, 0, 80),
      heading: n(0, -360, 360),
      flyMs: n(3500, 0, 15_000),
      controls: b(true),
      markers: b(true),
      surfaces: obj({
        land: mapSurface("3d", 0),
        listings: mapSurface("hybrid", 0),
        property: mapSurface("hybrid", 0),
        rentals: mapSurface("hybrid", 0),
        mapPage: mapSurface("hybrid", 0),
        contact: mapSurface("satellite", 0),
      }),
      /** Bumped by Admin → Maps → API Health → "Retry Google now": clients clear their circuit breaker once. */
      recoveryEpoch: n(0, 0, Number.MAX_SAFE_INTEGER),
    }),
  /** Cinematic Regional Connectivity map (Three.js; Admin → Maps → Regional Connectivity → Settings). */
  regionalMap: obj({
      visible: b(true),
      legend: b(true),
      markers: b(true),
      routes: b(true),
      zones: b(true),
      cpecLayer: b(true),
      /** Route-draw animation speed multiplier. */
      speed: n(1, 0.25, 3),
      /** Chapter shown with reduced motion and targeted by "Reset" in the interactive map (0 = last chapter). */
      defaultChapter: n(0, 0, 30),
    }),
  /** Homepage Interactive Land Explorer (Admin → Maps → Land Explorer → Settings). Heading/description live in the section content. */
  landExplorer: obj({
      visible: b(true),
      mode: z.enum(["3d", "hybrid", "satellite", "roadmap"]).catch("3d"),
      lat: n(24.75, -90, 90),
      lng: n(67.56, -180, 180),
      zoom: n(11, 3, 21),
      range: n(22000, 200, 500_000),
      tilt: n(55, 0, 80),
      heading: n(0, -360, 360),
      /** Property id opened on load ("" = overview). */
      featuredId: s("", 80),
      autoFit: b(true),
      flyMs: n(2600, 0, 15_000),
      markerStyle: z.enum(["pin", "dot", "label"]).catch("pin"),
      cluster: b(true),
      boundaryColor: hex("#B9A17C"),
      boundaryOpacity: n(0.18, 0, 0.8),
      showBoundaries: b(true),
      showFilters: b(true),
      showList: b(true),
      showPrice: b(true),
      showDocuments: b(true),
    }),
});
export type SiteSettings = z.output<typeof settingsSchema>;
export type MapSettings = SiteSettings["maps"];
/** Parses settings and neutralises placeholder contact values left by earlier releases (never shown publicly). */
export const parseSettings = (raw: unknown): SiteSettings => {
  const v = settingsSchema.parse(raw ?? {});
  const c = v.contact;
  if (PLACEHOLDER_PHONES.includes(c.phone.trim())) c.phone = "";
  if (PLACEHOLDER_WHATSAPP.includes(c.whatsapp)) c.whatsapp = "";
  if (PLACEHOLDER_EMAILS.includes(c.email.trim().toLowerCase())) c.email = OFFICIAL_EMAIL;
  if (/to be confirmed/i.test(c.address) || !c.address.trim()) c.address = KARACHI_OFFICE;
  if (PLACEHOLDER_HOURS.includes(c.hours.trim())) c.hours = "";
  if (c.officeLat === OLD_DEFAULT_OFFICE.lat && c.officeLng === OLD_DEFAULT_OFFICE.lng) {
    c.officeLat = 0;
    c.officeLng = 0;
    c.officeCoordsConfirmed = false;
  }
  if (!c.officeLat || !c.officeLng) c.officeCoordsConfirmed = false;
  c.isPlaceholder = false;
  return v;
};

/* ------------------------------ Navigation ------------------------------ */

export const navItemSchema = z.object({
  id: s(""),
  label: s("", 40),
  href: url("/"),
  image: url(""),
  visible: b(true),
  position: n(0),
});
export type NavItem = z.output<typeof navItemSchema>;

/* ------------------------------ Sections ------------------------------ */

export const SECTION_TYPES = [
  "hero",
  "intro",
  "connectivity",
  "why",
  "featured",
  "landExplorer",
  "services",
  "philosophy",
  "cta",
  "pageHero",
  "richText",
  "imageText",
  "statement",
  "approach",
  "region",
  "listing",
  "contactForm",
  "mapEmbed",
  "serviceChapters",
  "policy",
  "documentation",
  "overseas",
  "cards",
  "checklist",
  "projects",
] as const;
export type SectionType = (typeof SECTION_TYPES)[number];

/** Labels used by the admin editor. */
export const SECTION_TYPE_LABEL: Record<SectionType, string> = {
  hero: "Home hero banner",
  intro: "Brand introduction",
  connectivity: "Gharo connectivity map",
  why: "Why Gharo (horizontal chapters)",
  featured: "Featured properties",
  landExplorer: "Interactive land explorer",
  services: "Services list",
  philosophy: "Investment philosophy",
  cta: "Call to action",
  pageHero: "Page hero",
  richText: "Rich text",
  imageText: "Image & text",
  statement: "Mission / vision statements",
  approach: "Approach sequence",
  region: "Region map",
  listing: "Listings grid",
  contactForm: "Contact form",
  mapEmbed: "Interactive map",
  serviceChapters: "Service chapters",
  policy: "Policy / legal document",
  documentation: "Documentation & transfer assistance",
  overseas: "Overseas Pakistanis",
  cards: "Cards / key points",
  checklist: "Interactive checklist",
  projects: "Regional projects (verified panels)",
};

const itemSchema = z.object({
  n: s("", 8),
  title: s("", 120),
  text: s("", 600),
  image: url(""),
  highlight: z.array(z.string().max(60)).max(10).catch([]),
  /** optional link (e.g. official source) and a short status / verification line */
  href: url(""),
  meta: s("", 200),
});

export const sectionContentSchema = obj({
  eyebrow: s("", 120),
  title: s("", 160),
  /** one line per row; lines from `mutedFrom` onward render in the muted tone */
  headline: s("", 400),
  mutedFrom: n(1, 0, 10),
  subheadline: s("", 400),
  description: s("", 3000),
  supporting: s("", 1200),
  ctaLabel: s("", 60),
  ctaHref: url(""),
  cta2Label: s("", 60),
  cta2Href: url(""),
  cta3Label: s("", 80),
  cta3Href: url(""),
  /** supporting / trust statement shown under the main copy */
  statement: s("", 400),
  /** short disclaimer shown in small print */
  disclaimer: s("", 800),
  /** WhatsApp opening message for this section's WhatsApp CTA (uses the central number; hidden when none is set) */
  whatsappMessage: s("", 400),
  /** regional projects: ids of published map locations to show as verified panels */
  locationIds: z.array(z.string().max(80)).max(20).catch([]),
  /** optional video (local upload or YouTube/Vimeo link); hidden unless showVideo is on AND a video is set */
  showVideo: b(false),
  videoTitle: s("", 160),
  videoCaption: s("", 300),
  image: url(""),
  imageAlt: s("", 240),
  image2: url(""),
  image2Alt: s("", 240),
  backgroundImage: url(""),
  mobileImage: url(""),
  desktopImage: url(""),
  video: url(""),
  thumbnail: url(""),
  backgroundColor: z.union([hex(""), z.literal("")]).catch(""),
  overlayOpacity: n(0.6, 0, 1),
  align: z.enum(["left", "center", "right"]).catch("left"),
  spacing: z.enum(["compact", "default", "airy"]).catch("default"),
  animation: z.enum(["reveal", "fade", "none"]).catch("reveal"),
  animationSpeed: n(1, 0.5, 2),
  /** type-specific options */
  heroMode: z.enum(["3d", "video", "image"]).catch("3d"),
  items: z.array(itemSchema).max(20).catch([]),
  showCounters: b(true),
  limit: n(4, 1, 12),
  /** policy pages: sanitised rich-text HTML (sanitised again on render) */
  body: s("", 200_000),
  effectiveDate: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/).catch(""),
  lastUpdated: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/).catch(""),
  draftNotice: b(false),
});
export type SectionContent = z.output<typeof sectionContentSchema>;
export const parseSectionContent = (raw: unknown): SectionContent => sectionContentSchema.parse(raw ?? {});

export interface Section {
  id: string;
  page: string;
  key: string;
  type: SectionType;
  position: number;
  visible: boolean;
  content: SectionContent;
}

export const headlineLines = (c: SectionContent) => c.headline.split(/\r?\n/).filter((l) => l.trim().length);

/* ------------------------------ Pages / SEO ------------------------------ */

export interface PageRecord {
  id: string;
  slug: string; // "" for home
  title: string;
  isSystem: boolean;
  status: "draft" | "published";
}

export const seoSchema = z.object({
  title: s("", 120),
  description: s("", 320),
  canonical: url(""),
  ogTitle: s("", 120),
  ogDescription: s("", 320),
  ogImage: url(""),
  noindex: b(false),
});
export type SeoMeta = z.output<typeof seoSchema>;

/* ------------------------------ Connectivity ------------------------------ */

export const chapterSchema = z.object({
  id: s(""),
  n: s("01", 4),
  title: s("", 80),
  subtitle: s("", 160),
  text: s("", 400),
  facts: z.array(z.string().max(160)).max(4).catch([]),
  targetLng: n(67.58, 60, 75),
  targetLat: n(24.74, 20, 30),
  distance: n(40, 4, 160),
  polar: n(40, 0, 80),
  azimuth: n(0, -180, 180),
  mobileDistance: n(0, 0, 200),
  route: n(0, 0, 1),
  labels: z.array(z.string().max(80)).max(30).catch([]),
  /** zone kinds (industrial, port, energy, wind, heritage) and/or individual zone ids */
  zones: z.array(z.string().max(80)).max(30).catch([]),
  /** route ids emphasised (and animated, if enabled) in this chapter; empty = every route at normal weight */
  routes: z.array(z.string().max(80)).max(20).catch([]),
  focusLocationId: s("", 80),
  duration: n(1, 0.4, 3),
  position: n(0),
});
export type Chapter = z.output<typeof chapterSchema>;
