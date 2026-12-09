/**
 * Single source of seed SQL for BOTH `prisma db seed` and database/gharo-properties.sql (phpMyAdmin).
 * Statements are idempotent (`ON DUPLICATE KEY UPDATE <pk> = <pk>`) so re-running never duplicates
 * rows or overwrites content edited in the admin. IDs are deterministic (derived from stable keys).
 * Preserves all Phase 2 content; demonstration listings stay flagged is_demo.
 */
import { LAND_EXPLORER_DESCRIPTION } from "../src/lib/explorer";
import { allDefaultSections, defaultChapters, defaultLandProjects, defaultNavigation, defaultSeo, defaultSettings, pageKeyOf, SYSTEM_PAGES } from "../src/lib/content/defaults";
import { DEFAULT_POLICIES, policyContent } from "../src/lib/content/policies";
import { properties } from "../src/data/properties";
import { rentals } from "../src/data/rentals";
import { services } from "../src/data/services";
import { locations } from "../src/data/locations";
import roadsJson from "../src/data/geo/roads.json";
import zonesJson from "../src/data/geo/zones.json";
import railJson from "../src/data/geo/rail.json";
import { N5_INDUSTRIAL_LINK } from "../src/lib/geo-layers";

import { sid } from "./seed-data-ids";
import { contentUpgradeStatements } from "./content-upgrade";
export { sid };

type V = string | number | boolean | null | undefined | object | Date;
const lit = (v: V): string => {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "boolean") return v ? "1" : "0";
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "NULL";
  if (v instanceof Date) return `'${v.toISOString().slice(0, 23).replace("T", " ")}'`;
  if (typeof v === "object") return lit(JSON.stringify(v));
  return `'${String(v).replace(/\\/g, "\\\\").replace(/'/g, "''")}'`;
};
const NOW = { __raw: "CURRENT_TIMESTAMP(3)" };
const val = (v: V | typeof NOW) => (v && typeof v === "object" && "__raw" in (v as object) ? (v as typeof NOW).__raw : lit(v as V));

function insert(table: string, row: Record<string, V | typeof NOW>, pk = "id") {
  const cols = Object.keys(row);
  return `INSERT INTO \`${table}\` (${cols.map((c) => `\`${c}\``).join(", ")}) VALUES (${cols.map((c) => val(row[c])).join(", ")}) ON DUPLICATE KEY UPDATE \`${pk}\` = \`${pk}\`;`;
}

export const ROLES = [
  { id: "super_admin", label: "Super Admin", description: "Full access to all settings, content, users and permissions." },
  { id: "content_manager", label: "Content Manager", description: "Pages, sections, media, services, navigation, header & footer, SEO, map content, animation settings." },
  { id: "property_manager", label: "Property Manager", description: "Properties, rentals, land cutting, plot boundaries, prices, availability and map locations." },
  { id: "enquiry_manager", label: "Enquiry Manager", description: "Enquiries, site visit requests, assignments and internal notes." },
];

export const PERMISSIONS: [string, string][] = [
  ["dashboard", "View dashboard"],
  ["pages", "Manage website pages"],
  ["sections", "Edit, preview and publish sections"],
  ["properties", "Manage properties"],
  ["rentals", "Manage rentals"],
  ["land", "Manage land projects and plots"],
  ["map", "Manage map locations, layers and chapters"],
  ["animation", "Manage animation settings"],
  ["media", "Manage media library"],
  ["enquiries", "Manage enquiries"],
  ["services", "Manage services"],
  ["navigation", "Manage navigation"],
  ["header_footer", "Manage header and footer"],
  ["seo", "Manage SEO and redirects"],
  ["settings", "Manage global settings"],
  ["users", "Manage users and roles"],
  ["activity", "View activity logs"],
];

export const ROLE_PERMISSIONS: Record<string, string[]> = {
  super_admin: PERMISSIONS.map(([p]) => p),
  content_manager: ["dashboard", "pages", "sections", "media", "services", "navigation", "header_footer", "seo", "map", "animation"],
  property_manager: ["dashboard", "properties", "rentals", "land", "map", "media", "seo"],
  enquiry_manager: ["dashboard", "enquiries"],
};

/**
 * Which listings (properties, rentals, land-cutting projects) to include:
 *  - "genuine" (default, production): only records with isDemo = false. Demonstration inventory is never part
 *    of a production install.
 *  - "all": genuine + demonstration listings (local development / QA). Set SEED_LISTINGS=all.
 *  - "demo": ONLY the demonstration listings (database/optional/demo-listings.sql).
 */
export type ListingMode = "genuine" | "all" | "demo";
export function listingMode(): ListingMode {
  const v = process.env.SEED_LISTINGS;
  return v === "all" || v === "demo" ? v : "genuine";
}

export function seedStatements(mode: ListingMode = listingMode()): string[] {
  const out: string[] = [];
  const listing: string[] = [];
  const keep = (x: { isDemo: boolean }) => mode === "all" || (mode === "demo" ? x.isDemo : !x.isDemo);
  const upgrade = contentUpgradeStatements();
  // release content upgrade, part 1 (renames that must happen before inserts keyed by the new values)
  for (const u of upgrade.pre) out.push(u.sql);

  for (const r of ROLES) out.push(insert("roles", r));
  for (const [id, label] of PERMISSIONS) out.push(insert("permissions", { id, label }));
  for (const [role, perms] of Object.entries(ROLE_PERMISSIONS)) for (const p of perms) out.push(insert("role_permissions", { role_id: role, permission_id: p }, "role_id"));

  const { animation, ...settings } = defaultSettings;
  out.push(insert("site_settings", { id: "global", value: { ...settings, footer: { description: settings.footer.description, copyright: settings.footer.copyright } }, updated_at: NOW }));
  out.push(insert("animation_settings", { id: "global", value: animation, updated_at: NOW }));

  defaultNavigation.forEach((n, i) =>
    out.push(insert("navigation_items", { id: sid(`nav:${n.seedKey}`), menu: "header", label: n.label, href: n.href, image: n.image, visible: n.visible, position: i, created_at: NOW, updated_at: NOW }))
  );

  SYSTEM_PAGES.forEach((p, i) => out.push(insert("pages", { id: sid(`page:${p.key}`), slug: p.slug, title: p.title, is_system: true, status: "published", position: i, created_at: NOW, updated_at: NOW })));
  for (const s of allDefaultSections())
    out.push(
      insert("page_sections", {
        id: sid(`section:${pageKeyOf(s.page)}:${s.key}`),
        page_id: sid(`page:${pageKeyOf(s.page)}`),
        key: s.key,
        type: s.type,
        position: s.position,
        visible: true,
        content: s.content,
        published_at: NOW,
        draft_content: s.content,
        draft_visible: true,
        draft_position: s.position,
        dirty: false,
        draft_updated_at: NOW,
        created_at: NOW,
        updated_at: NOW,
      })
    );
  // Legal pages (kind = policy): published with a visible "draft pending legal review" notice
  for (const p of DEFAULT_POLICIES) {
    out.push(
      insert("pages", { id: sid(`page:${p.slug}`), slug: p.slug, title: p.title, is_system: false, kind: "policy", footer_label: p.footerLabel, show_in_footer: true, footer_position: p.position, status: "published", position: 100 + p.position, created_at: NOW, updated_at: NOW })
    );
    const content = policyContent(p);
    out.push(
      insert("page_sections", {
        id: sid(`section:${p.slug}:policy`), page_id: sid(`page:${p.slug}`), key: "policy", type: "policy", position: 0, visible: true, content, published_at: NOW,
        draft_content: content, draft_visible: true, draft_position: 0, dirty: false, draft_updated_at: NOW, created_at: NOW, updated_at: NOW,
      })
    );
  }
  for (const [slug, seo] of Object.entries(defaultSeo))
    out.push(insert("seo_metadata", { id: sid(`seo:page:${slug}`), entity_type: "page", entity_key: slug, title: seo.title, description: seo.description, updated_at: NOW }));

  services.forEach((s, i) =>
    out.push(
      insert("services", { id: sid(`service:${s.slug}`), slug: s.slug, number: s.number, title: s.title, short: s.short, description: s.description, points: s.points, image: s.image, cta_label: s.ctaLabel ?? "", cta_href: s.ctaHref ?? "", position: i, status: "published", created_at: NOW, updated_at: NOW })
    )
  );

  [
    ["industrial", "Industrial Land"],
    ["commercial", "Commercial Land"],
    ["residential", "Residential Land"],
    ["agricultural", "Agricultural Land"],
    ["investment", "Investment Land"],
  ].forEach(([id, label], i) => out.push(insert("property_categories", { id, label, position: i })));

  for (const l of locations)
    out.push(
      insert("map_locations", {
        id: l.id,
        name: l.name,
        short: l.short ?? l.name,
        kind: l.kind,
        lat: l.lat,
        lng: l.lng,
        summary: l.summary,
        facts: l.facts,
        infrastructure: l.infrastructure ?? [],
        infra_status: l.status,
        precision: l.precision,
        area_value: l.area?.value ?? null,
        area_unit: l.area?.unit ?? null,
        area_scope: l.area?.scope ?? null,
        area_source_name: l.area?.source.name ?? null,
        area_source_url: l.area?.source.url ?? null,
        road_distance_km: l.roadDistanceKm ?? null,
        road_distance_note: l.roadDistanceNote ?? "",
        source_name: l.source.name,
        source_url: l.source.url,
        sources: l.sources ?? [],
        verified_on: l.verifiedOn,
        image_url: l.imageUrl ?? "",
        marker_size: l.markerSize ?? (l.isBrand ? "lg" : "md"),
        visible: true,
        priority: l.priority ?? 5,
        featured: !!l.featured,
        is_primary: !!l.isBrand,
        category: l.category ?? "existing",
        heading: l.heading ?? "",
        significance: l.significance ?? "",
        relation: l.relation ?? "",
        status: "published",
        created_at: NOW,
        updated_at: NOW,
      })
    );

  for (const p of properties.filter(keep)) {
    listing.push(
      insert("properties", {
        id: sid(`property:${p.slug}`),
        slug: p.slug,
        property_code: `GP-${p.slug.split("-").map((w) => w[0]).join("").toUpperCase()}`,
        title: p.title,
        category_id: p.category,
        location_id: p.locationId,
        locality: p.locality,
        lat: p.lat,
        lng: p.lng,
        area_value: p.areaAcres,
        area_unit: "acres",
        area_acres: p.areaAcres,
        price_type: p.price.type,
        price_pkr: p.price.type === "asking" ? p.price.amountPKR : null,
        availability: p.availability,
        documentation_status: p.documentation.status,
        documentation_note: p.documentation.note,
        summary: p.summary,
        description: p.summary,
        highlights: p.highlights,
        amenities: [],
        road_access: "",
        featured_image: p.images[0],
        video_url: "",
        boundary: p.parcel?.polygon ?? null,
        boundary_provenance: p.parcel?.surveyed ? "survey-provided" : "illustrative",
        nearby_location_ids: [],
        featured: !!p.featured,
        is_demo: p.isDemo,
        status: "published",
        listed_on: p.listedOn,
        created_at: NOW,
        updated_at: NOW,
      })
    );
    p.images.forEach((url, i) =>
      listing.push(insert("property_images", { id: sid(`property-image:${p.slug}:${i}`), property_id: sid(`property:${p.slug}`), url, alt: `${p.title} — satellite context`, position: i }))
    );
  }

  for (const r of rentals.filter(keep)) {
    const amount = "type" in r.rent ? null : r.rent;
    listing.push(
      insert("rentals", {
        id: sid(`rental:${r.slug}`),
        slug: r.slug,
        title: r.title,
        category: r.category,
        location_id: r.locationId,
        locality: r.locality,
        area_label: r.areaLabel,
        area_sqft: r.areaSqft,
        rent_type: amount ? "amount" : "on-request",
        rent_pkr: amount ? amount.amountPKR : null,
        rent_term: amount?.term ?? "monthly",
        lease_terms: "",
        deposit: "",
        available_from: r.availableFrom,
        image: r.image,
        description: "",
        facilities: [],
        property_status: "available",
        is_demo: r.isDemo,
        status: "published",
        created_at: NOW,
        updated_at: NOW,
      })
    );
    listing.push(insert("rental_images", { id: sid(`rental-image:${r.slug}:0`), rental_id: sid(`rental:${r.slug}`), url: r.image, alt: r.title, position: 0 }));
  }

  for (const r of roadsJson.roads)
    out.push(
      insert("map_routes", {
        id: r.id, ref: r.ref, name: r.name, infra_status: "existing",
        category: r.id === "m9" ? "supporting" : "existing", mode: r.id === "m9" ? "motorway" : "road",
        source_url: r.source, verified_on: roadsJson.generated, lines: r.lines, visible: true, status: "published", created_at: NOW, updated_at: NOW,
      })
    );
  // existing ML-1 main line (OSM). Its CPEC upgrade is proposed — the alignment shown is the existing railway.
  out.push(
    insert("map_routes", {
      id: "ml1", ref: "ML-1", name: "ML-1 Main Line (Karachi–Kotri section)", infra_status: "existing", category: "existing", mode: "rail",
      summary: "Existing Pakistan Railways main line through Bin Qasim, Gharo, Dhabeji and Jhimpir. Its upgrade (ML-1) is a proposed CPEC project; the line shown is the existing alignment.",
      animated: true, anim_ms: 2600, source_url: "https://www.openstreetmap.org/ (railway=rail, usage=main, operator Pakistan Railways)", verified_on: railJson.fetched,
      lines: railJson.lines, visible: true, status: "published", created_at: NOW, updated_at: NOW,
    })
  );
  // existing N-5 Dhabeji – Gharo stretch, animated in the Industrial / CPEC chapters (2026-12-09 regional map update)
  out.push(
    insert("map_routes", {
      id: N5_INDUSTRIAL_LINK.id, ref: N5_INDUSTRIAL_LINK.ref, name: N5_INDUSTRIAL_LINK.name, infra_status: "existing", category: "existing", mode: "road",
      summary: N5_INDUSTRIAL_LINK.summary, color: N5_INDUSTRIAL_LINK.color, width: N5_INDUSTRIAL_LINK.width, animated: true, anim_ms: N5_INDUSTRIAL_LINK.animMs,
      source_url: N5_INDUSTRIAL_LINK.source, verified_on: "2026-12-09", lines: N5_INDUSTRIAL_LINK.lines, visible: true, status: "published", created_at: NOW, updated_at: NOW,
    })
  );
  for (const z of zonesJson.zones)
    out.push(insert("map_zones", { id: z.id, name: z.name, kind: z.kind, infra_status: "existing", category: z.id === "port-qasim-coal-power" ? "cpec" : "existing", source_url: z.osm, rings: z.rings, centroid: z.centroid, visible: true, status: "published", created_at: NOW, updated_at: NOW }));

  for (const c of defaultChapters)
    out.push(
      insert("connectivity_chapters", {
        id: sid(`chapter:${c.n}`),
        n: c.n,
        title: c.title,
        subtitle: c.subtitle,
        text: c.text,
        facts: c.facts,
        routes: c.routes.length ? c.routes : null,
        target_lng: c.targetLng,
        target_lat: c.targetLat,
        distance: c.distance,
        polar: c.polar,
        azimuth: c.azimuth,
        mobile_distance: c.mobileDistance,
        route: c.route,
        labels: c.labels,
        zones: c.zones,
        focus_location_id: c.focusLocationId || null,
        duration: c.duration,
        position: c.position,
        visible: true,
        status: "published",
        created_at: NOW,
        updated_at: NOW,
      })
    );

  for (const lp of defaultLandProjects.filter(keep)) {
    listing.push(
      insert("land_projects", {
        id: sid(`land:${lp.slug}`),
        slug: lp.slug,
        name: lp.name,
        property_id: lp.propertySlug ? sid(`property:${lp.propertySlug}`) : null,
        provenance: lp.provenance,
        boundary: lp.boundary,
        center_lng: lp.center[0],
        center_lat: lp.center[1],
        camera: lp.camera,
        images: [],
        is_demo: lp.isDemo,
        status: "published",
        created_at: NOW,
        updated_at: NOW,
      })
    );
    lp.parcels.forEach((p, i) =>
      listing.push(
        insert("land_parcels", {
          id: sid(`parcel:${lp.slug}:${p.plotNumber}`),
          project_id: sid(`land:${lp.slug}`),
          plot_number: p.plotNumber,
          ring: p.ring,
          area_sqm: p.areaSqm,
          dimensions: p.dimensions,
          category: p.category,
          price_type: p.price.type,
          price_pkr: p.price.type === "asking" ? p.price.amountPKR : null,
          availability: p.availability,
          road_frontage: p.roadFrontage,
          documentation_status: p.documentationStatus,
          position: i,
          created_at: NOW,
          updated_at: NOW,
        })
      )
    );
  }
  // Content upgrades for EXISTING installs: fill the columns added in 20261202_map_system only while they
  // still hold their defaults, so anything edited in the admin is never overwritten.
  out.push(
    `UPDATE \`map_locations\` SET \`category\` = 'cpec', \`heading\` = ${lit("CPEC priority Special Economic Zone")}, \`significance\` = ${lit(
      "One of the priority Special Economic Zones under the China-Pakistan Economic Corridor; Sindh signed a CPEC Phase II development MoU in January 2025."
    )}, \`relation\` = ${lit("Located at Dhabeji on the N-5, west of Gharo along the same corridor and ML-1 railway.")} WHERE \`id\` = 'dhabeji-sez' AND \`category\` = 'existing' AND \`heading\` = '';`,
    `UPDATE \`map_zones\` SET \`category\` = 'cpec', \`summary\` = ${lit("1,320 MW imported-coal power plant; completed under the CPEC Early Harvest energy programme (PPIB).")} WHERE \`id\` = 'port-qasim-coal-power' AND \`category\` = 'existing' AND \`summary\` = '';`,
    "UPDATE `map_routes` SET `category` = 'supporting', `mode` = 'motorway' WHERE `id` = 'm9' AND `category` = 'existing' AND `mode` = 'road';",
    // homepage 06: "Land Cutting Explorer" → "Interactive Land Explorer" (only while the old default text is unchanged)
    ...(["content", "draft_content"] as const).map(
      (col) =>
        `UPDATE \`page_sections\` SET \`${col}\` = JSON_SET(\`${col}\`, '$.eyebrow', 'Interactive Land Explorer', '$.description', ${lit(LAND_EXPLORER_DESCRIPTION)}) WHERE \`type\` = 'landExplorer' AND JSON_UNQUOTE(JSON_EXTRACT(\`${col}\`, '$.eyebrow')) = 'Land Cutting Explorer';`
    )
  );
  // release content upgrade, part 2 (field-level updates guarded by the previous defaults)
  for (const u of upgrade.post) out.push(u.sql);
  return mode === "demo" ? listing : [...out, ...listing];
}
