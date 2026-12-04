import "server-only";
import { unstable_cache } from "next/cache";
import { draftMode } from "next/headers";
import { db, isDatabaseConfigured } from "@/lib/db";
import { rows } from "@/lib/rows";
import { chapterSchema, navItemSchema, parseSectionContent, parseSettings, seoSchema, type Chapter, type NavItem, type Section, type SectionType, type SeoMeta, type SiteSettings } from "./schema";
import { defaultChapters, defaultLandProjects, defaultNavigation, defaultSections, defaultSeo, defaultSettings } from "./defaults";
import { properties as demoProperties } from "@/data/properties";
import { rentals as demoRentals } from "@/data/rentals";
import { services as defaultServices } from "@/data/services";
import { locations as defaultLocations } from "@/data/locations";
import { layersFromRows, staticLayers, type GeoLayers } from "@/lib/geo-layers";
import type { GeoLocation, LandProject, Property, Rental, Service } from "@/data/types";
import { mapLandProject, mapLocation, mapProperty, mapRental, mapService, type PropertyFull } from "./mappers";
import { plotsFromParcels, validLL, type ExplorerItem, type LngLat } from "@/lib/explorer";
import { categoryLabel, formatAcres, rentalCategoryLabel } from "@/lib/format";
import { formatArea } from "@/lib/units";

/**
 * Content loaders. Each returns published MySQL content (cached, tag-invalidated the moment an editor
 * publishes - no rebuild needed), or the built-in defaults when DATABASE_URL is not set. Database errors
 * are logged server-side and never shown to visitors. In Draft Mode (staff preview) unpublished drafts
 * are read - only after the staff session is re-verified - and never cached.
 */

export const TAGS = {
  settings: "settings",
  navigation: "navigation",
  sections: "sections",
  properties: "properties",
  rentals: "rentals",
  services: "services",
  map: "map",
  land: "land",
  seo: "seo",
} as const;

const REVALIDATE = 3600;

async function isDraft() {
  try {
    return (await draftMode()).isEnabled;
  } catch {
    return false;
  }
}

function cached<A extends unknown[], R>(key: string, tags: string[], fn: (...a: A) => Promise<R>, fallback: (...a: A) => R) {
  const run = unstable_cache(fn, [key], { tags, revalidate: REVALIDATE });
  return async (...a: A): Promise<R> => {
    if (!isDatabaseConfigured()) return fallback(...a);
    try {
      return await run(...a);
    } catch (e) {
      console.error(`[content] ${key} failed, using defaults:`, (e as Error).message);
      return fallback(...a);
    }
  };
}

/* ------------------------------ settings ------------------------------ */

const loadSettings = cached(
  "settings",
  [TAGS.settings],
  async () => {
    const [s, a, cols] = await Promise.all([
      db().siteSetting.findUnique({ where: { id: "global" } }),
      db().animationSetting.findUnique({ where: { id: "global" } }),
      db().footerColumn.findMany({ orderBy: { position: "asc" }, include: { links: { orderBy: { position: "asc" } } } }),
    ]);
    if (!s) return defaultSettings;
    const value = { ...(s.value as object), animation: a?.value ?? {} } as Record<string, unknown>;
    // footer_columns / footer_links are the source of truth for footer link columns
    if (cols.length) value.footer = { ...((value.footer as object) ?? {}), columns: cols.map((c) => ({ title: c.title, links: c.links.map((l) => ({ label: l.label, href: l.href })) })) };
    return parseSettings(value);
  },
  () => defaultSettings
);
// re-parsed on read (cheap, idempotent) so a cache entry written before a schema addition still gets the new defaults
export const getSettings = async (): Promise<SiteSettings> => parseSettings(await loadSettings());

export const getNavigation = cached(
  "navigation",
  [TAGS.navigation],
  async (): Promise<NavItem[]> => {
    const data = await db().navigationItem.findMany({ where: { menu: "header", visible: true }, orderBy: { position: "asc" } });
    if (!data.length) return defaultNavigation;
    return rows(data).map((r) => navItemSchema.parse(r));
  },
  () => defaultNavigation
);

/* ------------------------------ sections ------------------------------ */

type SectionRow = { id: string; key: string; type: string; position: number; visible: boolean; content: unknown };
const toSection = (page: string, r: SectionRow): Section => ({
  id: r.id,
  page,
  key: r.key,
  type: r.type as SectionType,
  position: r.position,
  visible: r.visible,
  content: parseSectionContent(r.content),
});

const loadSections = cached(
  "sections",
  [TAGS.sections],
  async (page: string): Promise<Section[] | null> => {
    const p = await db().page.findFirst({ where: { slug: page, status: "published", deletedAt: null }, select: { id: true } });
    if (!p) return null;
    const data = await db().pageSection.findMany({ where: { pageId: p.id, publishedAt: { not: null } }, orderBy: { position: "asc" }, select: { id: true, key: true, type: true, position: true, visible: true, content: true } });
    return data.map((r) => toSection(page, r));
  },
  (page: string) => defaultSections(page)
);

/** Visible sections for a page, ordered. Returns null when a custom page does not exist. */
export async function getPageSections(page: string): Promise<Section[] | null> {
  if (isDatabaseConfigured() && (await isDraft())) {
    // Drafts are only read for a verified staff session (the draft-mode cookie alone is not trusted).
    const { getStaff } = await import("@/lib/admin/auth");
    const staff = await getStaff().catch(() => null);
    if (staff) {
      try {
        const p = await db().page.findFirst({ where: { slug: page, deletedAt: null }, select: { id: true } });
        if (p) {
          const data = await db().pageSection.findMany({ where: { pageId: p.id }, select: { id: true, key: true, type: true, draftPosition: true, draftVisible: true, draftContent: true } });
          if (data.length)
            return data
              .map((r) => toSection(page, { id: r.id, key: r.key, type: r.type, position: r.draftPosition, visible: r.draftVisible, content: r.draftContent }))
              .filter((s) => s.visible)
              .sort((a, b) => a.position - b.position);
        }
      } catch (e) {
        console.error("[content] draft sections failed:", (e as Error).message);
      }
    }
  }
  const all = await loadSections(page);
  if (all === null) return isDatabaseConfigured() ? null : defaultSections(page);
  return all.filter((s) => s.visible);
}

/** Section lookup by key with a safe default (so a deleted/hidden section never breaks a layout). */
export function pick(sections: Section[] | null, key: string) {
  return sections?.find((s) => s.key === key) ?? null;
}

/* ------------------------------ SEO ------------------------------ */

export const getSeo = cached(
  "seo",
  [TAGS.seo],
  async (type: "page" | "property" | "rental", key: string): Promise<SeoMeta | null> => {
    const data = await db().seoMetadata.findUnique({ where: { entityType_entityKey: { entityType: type, entityKey: key } } });
    if (!data) return type === "page" ? (defaultSeo[key] ?? null) : null;
    return seoSchema.parse({
      title: data.title,
      description: data.description,
      canonical: data.canonical,
      ogTitle: data.ogTitle,
      ogDescription: data.ogDescription,
      ogImage: data.ogImage,
      noindex: data.noindex,
    });
  },
  (type: "page" | "property" | "rental", key: string) => (type === "page" ? (defaultSeo[key] ?? null) : null)
);

export const getRedirect = cached(
  "redirect",
  [TAGS.seo],
  async (from: string): Promise<{ to: string; code: number } | null> => {
    const data = await db().redirect.findUnique({ where: { fromPath: from } });
    return data ? { to: data.toPath, code: data.statusCode } : null;
  },
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  (_from: string): { to: string; code: number } | null => null
);

/* ------------------------------ listings ------------------------------ */

export const getProperties = cached(
  "properties",
  [TAGS.properties],
  async (): Promise<Property[]> => {
    const data = await db().property.findMany({ where: { status: "published", deletedAt: null }, orderBy: [{ listedOn: "desc" }, { createdAt: "desc" }], include: { images: { orderBy: { position: "asc" } } } });
    return rows(data).map(mapProperty);
  },
  // demonstration listings only for a site running WITHOUT a database (local preview); never on a DB error
  () => (isDatabaseConfigured() ? [] : demoProperties)
);

export async function getProperty(slug: string) {
  return (await getProperties()).find((p) => p.slug === slug) ?? null;
}

export const getRentals = cached(
  "rentals",
  [TAGS.rentals],
  async (): Promise<Rental[]> => {
    const data = await db().rental.findMany({ where: { status: "published", deletedAt: null }, orderBy: { createdAt: "desc" }, include: { images: { orderBy: { position: "asc" } } } });
    return rows(data).map(mapRental);
  },
  () => (isDatabaseConfigured() ? [] : demoRentals)
);

export const getServices = cached(
  "services",
  [TAGS.services],
  async (): Promise<Service[]> => {
    const data = await db().service.findMany({ where: { status: "published", deletedAt: null }, orderBy: { position: "asc" } });
    return data.length ? rows(data).map((r, i) => mapService(r, i)) : defaultServices;
  },
  () => defaultServices
);

/* ------------------------------ map ------------------------------ */

export const getLocations = cached(
  "locations",
  [TAGS.map],
  async (): Promise<GeoLocation[]> => {
    const data = await db().mapLocation.findMany({ where: { status: "published", visible: true }, orderBy: [{ priority: "asc" }, { name: "asc" }] });
    return data.length ? rows(data).map(mapLocation) : defaultLocations;
  },
  () => defaultLocations
);

export const getChapters = cached(
  "chapters",
  [TAGS.map],
  async (): Promise<Chapter[]> => {
    const data = rows(await db().connectivityChapter.findMany({ where: { status: "published", visible: true }, orderBy: { position: "asc" } }));
    if (!data.length) return defaultChapters;
    return data.map((r) =>
      chapterSchema.parse({
        id: r.id, n: r.n, title: r.title, subtitle: r.subtitle ?? "", text: r.text, facts: r.facts, routes: r.routes ?? [], targetLng: r.target_lng, targetLat: r.target_lat, distance: r.distance,
        polar: r.polar, azimuth: r.azimuth, mobileDistance: r.mobile_distance, route: r.route, labels: r.labels, zones: r.zones,
        focusLocationId: r.focus_location_id ?? "", duration: r.duration, position: r.position,
      })
    );
  },
  () => defaultChapters
);

export type { GeoLayers } from "@/lib/geo-layers";

export const getGeoLayers = cached(
  "geo-layers",
  [TAGS.map],
  async (): Promise<GeoLayers> => {
    const [r, z] = await Promise.all([
      db().mapRoute.findMany({ where: { status: "published", visible: true } }),
      db().mapZone.findMany({ where: { status: "published", visible: true } }),
    ]);
    if (!r.length && !z.length) return staticLayers();
    return layersFromRows(r, z);
  },
  staticLayers
);

/* ------------------------------ land cutting ------------------------------ */

export const getLandProjects = cached(
  "land",
  [TAGS.land],
  async (): Promise<LandProject[]> => {
    const data = await db().landProject.findMany({ where: { status: "published" }, include: { property: { select: { slug: true } }, parcels: { orderBy: { position: "asc" } } } });
    return rows(data).map(mapLandProject);
  },
  () => (isDatabaseConfigured() ? [] : defaultLandProjects)
);

export async function getLandProjectForProperty(slug: string) {
  return (await getLandProjects()).find((l) => l.propertySlug === slug) ?? null;
}

/* ------------------------------ interactive land explorer ------------------------------ */

/**
 * Published properties shown on the homepage Interactive Land Explorer (Admin → Maps → Land Explorer), plus
 * published rentals that have coordinates. Built from the property records (single source of truth) and the
 * shared caches, so it updates with the same tag revalidation as the listings — no redeploy.
 * Properties without valid coordinates are omitted (never placed at a default location).
 */
export async function getExplorerItems(): Promise<ExplorerItem[]> {
  const [props, rentals, locations, land] = await Promise.all([getProperties(), getRentals(), getLocations(), getLandProjects()]);
  const locName = new Map(locations.map((l) => [l.id, l.name]));
  const out: ExplorerItem[] = [];
  for (const p of props as PropertyFull[]) {
    const m = p.map;
    if (m && !m.explorer) continue;
    if (!validLL(p.lat, p.lng)) continue;
    const ring = p.parcel?.polygon && p.parcel.polygon.length > 3 ? (p.parcel.polygon as LngLat[]) : null;
    const prov = p.boundaryProvenance ?? "illustrative";
    const project = m?.subdivision ? land.find((l) => l.propertySlug === p.slug) : undefined;
    out.push({
      id: p.id ?? p.slug,
      slug: p.slug,
      kind: "sale",
      ref: p.propertyCode || p.slug.toUpperCase(),
      name: p.title,
      lat: p.lat,
      lng: p.lng,
      locality: p.locality,
      location: locName.get(p.locationId) ?? p.locality,
      locationId: p.locationId || p.locality,
      deh: p.deh ?? "",
      district: p.district ?? "",
      category: p.category,
      categoryLabel: categoryLabel[p.category] ?? p.category,
      areaLabel: p.areaValue && p.areaUnit ? formatArea(p.areaValue, p.areaUnit) : formatAcres(p.areaAcres),
      areaAcres: p.areaAcres,
      price: p.price,
      availability: p.availability,
      image: p.images[0] ?? "",
      imageAlt: p.imageAlts?.[0] || p.title,
      summary: p.summary,
      roadAccess: p.roadAccess ?? "",
      documentation: p.documentation.status,
      boundary: ring,
      provenance: prov,
      verified: prov === "survey-provided" || prov === "independently-verified",
      href: `/properties/${p.slug}`,
      featured: !!m?.featured,
      order: m?.order ?? 0,
      showMarker: m?.marker ?? true,
      showBoundary: m?.boundary ?? true,
      showLabel: m?.label ?? true,
      camera: m?.camera ?? null,
      isDemo: p.isDemo,
      plots: project ? plotsFromParcels(project.parcels) : null,
      plotsConceptual: project ? project.provenance === "illustrative" : false,
    });
  }
  for (const r of rentals as (Rental & { lat?: number; lng?: number; description?: string })[]) {
    if (r.lat == null || r.lng == null || !validLL(r.lat, r.lng)) continue;
    out.push({
      id: `rent-${r.slug}`,
      slug: r.slug,
      kind: "rent",
      ref: r.slug.toUpperCase(),
      name: r.title,
      lat: r.lat,
      lng: r.lng,
      locality: r.locality,
      location: locName.get(r.locationId) ?? r.locality,
      locationId: r.locationId || r.locality,
      deh: "",
      district: "",
      category: r.category,
      categoryLabel: rentalCategoryLabel[r.category] ?? r.category,
      areaLabel: r.areaLabel,
      areaAcres: r.areaSqft / 43_560,
      price: { type: "on-request" },
      availability: "available",
      image: r.image,
      imageAlt: r.title,
      summary: r.description ?? "",
      roadAccess: "",
      documentation: "not-provided",
      boundary: null,
      provenance: "illustrative",
      verified: false,
      href: `/rent#${r.slug}`,
      featured: false,
      order: 10_000,
      showMarker: true,
      showBoundary: false,
      showLabel: true,
      camera: null,
      isDemo: r.isDemo,
      plots: null,
      plotsConceptual: false,
    });
  }
  return out.sort((a, b) => Number(b.featured) - Number(a.featured) || a.order - b.order || a.name.localeCompare(b.name));
}
