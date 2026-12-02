"use server";
import { z } from "zod";
import { requireAction } from "@/lib/admin/auth";
import { audit, invalidate } from "@/lib/admin/audit";
import { ok, run, type ActionResult } from "@/lib/admin/result";
import { AREA_UNITS, toAcres } from "@/lib/units";
import { ringCentroid, validateRing, type Ring } from "@/lib/geometry";
import { day } from "@/lib/rows";
import { dropMediaRefs, syncMediaRefs } from "@/lib/media/refs";
import { removePrivateFile } from "@/lib/media/storage";
import { Prisma } from "@/generated/prisma/client";

const slug = z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens.").max(100);
const money = z.coerce.number().min(0).max(1e13).nullable().optional();
const status = z.enum(["draft", "published", "archived"]);
const provenance = z.enum(["illustrative", "user-provided", "survey-provided", "independently-verified"]);
const optRing = z.array(z.tuple([z.number(), z.number()])).nullable().optional();
const json = (v: unknown) => JSON.parse(JSON.stringify(v)) as Prisma.InputJsonValue;
const jsonOrNull = (v: unknown) => (v == null ? Prisma.DbNull : json(v));

function checkRing(r: Ring | null | undefined, field = "boundary") {
  if (!r || !r.length) return null;
  const c = validateRing(r);
  if (!c.ok) throw new z.ZodError([{ code: "custom", path: [field], message: c.errors.join(" "), input: r }]);
  return c;
}

/* ------------------------------ properties ------------------------------ */

const propertySchema = z
  .object({
    slug,
    property_code: z.string().trim().max(40).optional().default(""),
    title: z.string().trim().min(3).max(160),
    category: z.string().trim().regex(/^[a-z0-9-]{2,40}$/),
    location_id: z.string().max(80).optional().default(""),
    locality: z.string().max(160).default(""),
    address: z.string().trim().max(300).default(""),
    lat: z.coerce.number().min(-90).max(90),
    lng: z.coerce.number().min(-180).max(180),
    area_value: z.coerce.number().positive("Area must be greater than zero").max(1e9),
    area_unit: z.enum(AREA_UNITS),
    price_type: z.enum(["asking", "on-request"]),
    price_pkr: money,
    availability: z.enum(["available", "under-offer", "sold"]),
    documentation_status: z.enum(["not-provided", "provided-unverified", "independently-verified"]),
    documentation_note: z.string().max(2000).default(""),
    summary: z.string().max(600).default(""),
    description: z.string().max(10000).default(""),
    highlights: z.array(z.string().max(200)).max(12).default([]),
    amenities: z.array(z.string().max(80)).max(30).default([]),
    road_access: z.string().max(300).default(""),
    featured_image: z.string().max(1000).default(""),
    // gallery items: { url, alt } (plain URL strings are accepted for older clients)
    gallery: z
      .array(z.union([z.string().max(1000), z.object({ url: z.string().max(1000), alt: z.string().max(300).default("") })]))
      .max(40)
      .default([])
      .transform((list) => list.map((g) => (typeof g === "string" ? { url: g, alt: "" } : g)).filter((g) => g.url)),
    video_url: z.string().max(1000).default(""),
    boundary: optRing,
    boundary_provenance: provenance.default("illustrative"),
    nearby_location_ids: z.array(z.string().max(80)).max(20).default([]),
    featured: z.boolean().default(false),
    is_demo: z.boolean().default(false),
    status,
    // Map & Location tab
    deh: z.string().trim().max(120).default(""),
    district: z.string().trim().max(120).default(""),
    show_on_explorer: z.boolean().default(true),
    show_on_listings: z.boolean().default(true),
    show_on_location_map: z.boolean().default(true),
    explorer_featured: z.boolean().default(false),
    explorer_order: z.coerce.number().int().min(0).max(9999).default(0),
    show_marker: z.boolean().default(true),
    show_boundary: z.boolean().default(true),
    show_label: z.boolean().default(true),
    enable_subdivision: z.boolean().default(false),
    map_camera: z
      .object({
        range: z.coerce.number().min(80).max(200_000).optional(),
        tilt: z.coerce.number().min(0).max(80).optional(),
        heading: z.coerce.number().min(-360).max(360).optional(),
        zoom: z.coerce.number().min(3).max(21).optional(),
      })
      .nullable()
      .optional(),
    seo: z.object({ title: z.string().max(120).default(""), description: z.string().max(320).default(""), ogImage: z.string().max(1000).default(""), noindex: z.boolean().default(false) }).default({ title: "", description: "", ogImage: "", noindex: false }),
  })
  .refine((v) => v.price_type === "on-request" || (v.price_pkr ?? 0) > 0, { path: ["price_pkr"], message: "Enter an asking price, or choose ‘price on request’." })
  .refine((v) => v.boundary_provenance !== "independently-verified" || (v.boundary?.length ?? 0) > 3, { path: ["boundary_provenance"], message: "A verified provenance needs a boundary." });

export async function saveProperty(id: string | null, input: unknown): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    const { staff, db } = await requireAction("properties");
    const v = propertySchema.parse(input);
    checkRing(v.boundary);
    if (!(await db.propertyCategory.findUnique({ where: { id: v.category } }))) throw new z.ZodError([{ code: "custom", path: ["category"], message: "Unknown category.", input: v.category }]);
    if (v.location_id && !(await db.mapLocation.findUnique({ where: { id: v.location_id } }))) throw new z.ZodError([{ code: "custom", path: ["location_id"], message: "Unknown location.", input: v.location_id }]);
    const pricePkr = v.price_type === "asking" ? (v.price_pkr ?? null) : null;
    const fields = {
      slug: v.slug,
      propertyCode: v.property_code || null,
      title: v.title,
      categoryId: v.category,
      locationId: v.location_id || null,
      locality: v.locality,
      address: v.address,
      lat: v.lat,
      lng: v.lng,
      areaValue: v.area_value,
      areaUnit: v.area_unit,
      areaAcres: toAcres(v.area_value, v.area_unit),
      priceType: v.price_type,
      pricePkr,
      availability: v.availability,
      documentationStatus: v.documentation_status,
      documentationNote: v.documentation_note,
      summary: v.summary,
      description: v.description,
      highlights: v.highlights,
      amenities: v.amenities,
      roadAccess: v.road_access,
      featuredImage: v.featured_image,
      videoUrl: v.video_url,
      boundary: jsonOrNull(v.boundary?.length ? v.boundary : null),
      boundaryProvenance: v.boundary_provenance,
      nearbyLocationIds: v.nearby_location_ids,
      featured: v.featured,
      isDemo: v.is_demo,
      status: v.status,
      deh: v.deh,
      district: v.district,
      showOnExplorer: v.show_on_explorer,
      showOnListings: v.show_on_listings,
      showOnLocationMap: v.show_on_location_map,
      explorerFeatured: v.explorer_featured,
      explorerOrder: v.explorer_order,
      showMarker: v.show_marker,
      showBoundary: v.show_boundary,
      showLabel: v.show_label,
      enableSubdivision: v.enable_subdivision,
      mapCamera: jsonOrNull(v.map_camera && Object.values(v.map_camera).some((x) => x != null) ? v.map_camera : null),
    };
    const seo = { title: v.seo.title, description: v.seo.description, ogImage: v.seo.ogImage, noindex: v.seo.noindex };
    const pid = await db.$transaction(async (tx) => {
      let pid: string;
      if (id) {
        const cur = await tx.property.findUniqueOrThrow({ where: { id }, select: { slug: true } });
        await tx.property.update({ where: { id }, data: fields });
        if (cur.slug !== v.slug) {
          const from = `/properties/${cur.slug}`;
          await tx.redirect.upsert({ where: { fromPath: from }, create: { fromPath: from, toPath: `/properties/${v.slug}`, statusCode: 308 }, update: { toPath: `/properties/${v.slug}` } });
          await tx.seoMetadata.deleteMany({ where: { entityType: "property", entityKey: v.slug } });
          await tx.seoMetadata.updateMany({ where: { entityType: "property", entityKey: cur.slug }, data: { entityKey: v.slug } });
        }
        pid = id;
      } else {
        pid = (await tx.property.create({ data: fields, select: { id: true } })).id;
      }
      await tx.propertyImage.deleteMany({ where: { propertyId: pid } });
      if (v.gallery.length) await tx.propertyImage.createMany({ data: v.gallery.map((g, i) => ({ propertyId: pid, url: g.url, alt: g.alt || `${v.title} — image ${i + 1}`, position: i })) });
      await tx.seoMetadata.upsert({ where: { entityType_entityKey: { entityType: "property", entityKey: v.slug } }, create: { entityType: "property", entityKey: v.slug, ...seo }, update: seo });
      return pid;
    });
    await syncMediaRefs("property", pid, "media", [v.featured_image, v.gallery.map((g) => g.url), v.video_url, v.seo.ogImage]);
    await audit(db, staff, id ? "property.update" : "property.create", "property", pid, { slug: v.slug, status: v.status, price: pricePkr, availability: v.availability });
    invalidate("properties", "land", "seo");
    return ok(v.status === "published" ? "Saved — live on the website." : "Saved (not published).", { id: pid });
  });
}

export async function setPropertyStatus(id: string, s: "draft" | "published" | "archived"): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("properties");
    await db.property.update({ where: { id }, data: { status: status.parse(s) } });
    await audit(db, staff, `property.${s}`, "property", id);
    invalidate("properties", "land");
    return ok(`Property ${s === "published" ? "published" : s === "archived" ? "archived" : "unpublished"}.`);
  });
}

/** Admin -> Maps -> Land Explorer quick actions (map visibility only; the property record stays the source of truth). */
const mapFlags = z
  .object({
    show_on_explorer: z.boolean(),
    explorer_featured: z.boolean(),
    explorer_order: z.coerce.number().int().min(0).max(9999),
    show_marker: z.boolean(),
    show_boundary: z.boolean(),
    show_label: z.boolean(),
  })
  .partial()
  .strict();
export async function setPropertyMapFlags(id: string, input: unknown): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("map");
    const v = mapFlags.parse(input);
    const data = {
      ...(v.show_on_explorer !== undefined ? { showOnExplorer: v.show_on_explorer } : {}),
      ...(v.explorer_featured !== undefined ? { explorerFeatured: v.explorer_featured } : {}),
      ...(v.explorer_order !== undefined ? { explorerOrder: v.explorer_order } : {}),
      ...(v.show_marker !== undefined ? { showMarker: v.show_marker } : {}),
      ...(v.show_boundary !== undefined ? { showBoundary: v.show_boundary } : {}),
      ...(v.show_label !== undefined ? { showLabel: v.show_label } : {}),
    };
    if (!Object.keys(data).length) throw new Error("Nothing to update.");
    await db.property.update({ where: { id: z.string().uuid().parse(id) }, data });
    await audit(db, staff, "property.map", "property", id, v);
    invalidate("properties", "land", "map");
    return ok("Land explorer updated — live on the website.");
  });
}

export async function deleteProperty(id: string): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("properties");
    if (staff.role !== "super_admin") throw new Error("Only a Super Admin can permanently delete. Archive it instead.");
    const docs = await db.propertyDocument.findMany({ where: { propertyId: id }, select: { storagePath: true } });
    await db.property.delete({ where: { id } });
    for (const d of docs) await removePrivateFile(d.storagePath);
    await dropMediaRefs("property", id);
    await audit(db, staff, "property.delete", "property", id);
    invalidate("properties", "land");
    return ok("Property deleted.");
  });
}

/* ------------------------------ rentals ------------------------------ */

const rentalSchema = z.object({
  slug,
  title: z.string().trim().min(3).max(160),
  category: z.enum(["industrial", "commercial", "warehouse", "storage-yard", "agricultural"]),
  location_id: z.string().max(80).optional().default(""),
  locality: z.string().max(160).default(""),
  lat: z.coerce.number().min(-90).max(90).nullable().optional(),
  lng: z.coerce.number().min(-180).max(180).nullable().optional(),
  area_label: z.string().max(80).default(""),
  area_sqft: z.coerce.number().min(0).max(1e10).default(0),
  rent_type: z.enum(["amount", "on-request"]),
  rent_pkr: money,
  rent_term: z.enum(["monthly", "yearly"]),
  lease_terms: z.string().max(2000).default(""),
  deposit: z.string().max(300).default(""),
  available_from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")).optional(),
  image: z.string().max(1000).default(""),
  images: z.array(z.string().max(1000)).max(30).default([]),
  description: z.string().max(6000).default(""),
  facilities: z.array(z.string().max(80)).max(30).default([]),
  property_status: z.enum(["available", "reserved", "leased"]),
  is_demo: z.boolean().default(false),
  status,
});

export async function saveRental(id: string | null, input: unknown): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    const { staff, db } = await requireAction("rentals");
    const v = rentalSchema.parse(input);
    if (v.rent_type === "amount" && !(v.rent_pkr && v.rent_pkr > 0)) throw new z.ZodError([{ code: "custom", path: ["rent_pkr"], message: "Enter the rent, or choose ‘on request’.", input: v.rent_pkr }]);
    const fields = {
      slug: v.slug,
      title: v.title,
      category: v.category,
      locationId: v.location_id || null,
      locality: v.locality,
      lat: v.lat ?? null,
      lng: v.lng ?? null,
      areaLabel: v.area_label,
      areaSqft: v.area_sqft,
      rentType: v.rent_type,
      rentPkr: v.rent_type === "amount" ? (v.rent_pkr ?? null) : null,
      rentTerm: v.rent_term,
      leaseTerms: v.lease_terms,
      deposit: v.deposit,
      availableFrom: day(v.available_from),
      image: v.image || v.images[0] || "",
      description: v.description,
      facilities: v.facilities,
      propertyStatus: v.property_status,
      isDemo: v.is_demo,
      status: v.status,
    };
    const rid = await db.$transaction(async (tx) => {
      const rid = id ? (await tx.rental.update({ where: { id }, data: fields, select: { id: true } })).id : (await tx.rental.create({ data: fields, select: { id: true } })).id;
      await tx.rentalImage.deleteMany({ where: { rentalId: rid } });
      if (v.images.length) await tx.rentalImage.createMany({ data: v.images.map((url, i) => ({ rentalId: rid, url, alt: `${v.title} — image ${i + 1}`, position: i })) });
      return rid;
    });
    await syncMediaRefs("rental", rid, "media", [v.image, v.images]);
    await audit(db, staff, id ? "rental.update" : "rental.create", "rental", rid, { slug: v.slug, status: v.status });
    invalidate("rentals");
    return ok("Rental saved.", { id: rid });
  });
}

export async function deleteRental(id: string): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("rentals");
    await db.rental.update({ where: { id }, data: { status: "archived" } });
    await audit(db, staff, "rental.archive", "rental", id);
    invalidate("rentals");
    return ok("Rental archived.");
  });
}

/* ------------------------------ land cutting ------------------------------ */

const projectSchema = z.object({
  slug,
  name: z.string().trim().min(3).max(160),
  property_id: z.string().uuid().nullable().or(z.literal("")).optional(),
  provenance,
  boundary: z.array(z.tuple([z.number(), z.number()])).min(4, "Draw or import the outer boundary."),
  camera: z.object({ zoom: z.coerce.number().min(10).max(20), pitch: z.coerce.number().min(0).max(70), bearing: z.coerce.number().min(-180).max(180) }),
  images: z.array(z.string().max(1000)).max(20).default([]),
  is_demo: z.boolean().default(false),
  status,
});

export async function saveLandProject(id: string | null, input: unknown): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    const { staff, db } = await requireAction("land");
    const v = projectSchema.parse(input);
    const c = checkRing(v.boundary as Ring)!;
    const [lng, lat] = ringCentroid(c.ring);
    const fields = { slug: v.slug, name: v.name, propertyId: v.property_id || null, provenance: v.provenance, boundary: json(c.ring), centerLng: lng, centerLat: lat, camera: v.camera, images: v.images, isDemo: v.is_demo, status: v.status };
    const pid = id ? (await db.landProject.update({ where: { id }, data: fields, select: { id: true } })).id : (await db.landProject.create({ data: fields, select: { id: true } })).id;
    await syncMediaRefs("land_project", pid, "images", v.images);
    await audit(db, staff, id ? "land.update" : "land.create", "land_project", pid, { provenance: v.provenance, status: v.status });
    invalidate("land", "properties");
    return ok("Land project saved.", { id: pid });
  });
}

const parcelSchema = z.object({
  id: z.string().uuid().optional(),
  plot_number: z.string().trim().min(1).max(20),
  ring: z.array(z.tuple([z.number(), z.number()])).min(4),
  dimensions: z.string().max(80).default(""),
  category: z.enum(["industrial", "commercial", "residential", "agricultural", "investment"]),
  price_type: z.enum(["asking", "on-request"]),
  price_pkr: money,
  availability: z.enum(["available", "under-offer", "sold"]),
  road_frontage: z.string().max(120).default(""),
  documentation_status: z.enum(["not-provided", "provided-unverified", "independently-verified"]),
  area_sqm: z.coerce.number().min(0).optional(),
});

export async function saveParcel(projectId: string, input: unknown): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    const { staff, db } = await requireAction("land");
    const v = parcelSchema.parse(input);
    const c = checkRing(v.ring as Ring, "ring")!;
    const pricePkr = v.price_type === "asking" ? (v.price_pkr ?? null) : null;
    const fields = {
      plotNumber: v.plot_number,
      ring: json(c.ring),
      areaSqm: v.area_sqm && v.area_sqm > 0 ? v.area_sqm : Math.round(c.areaSqm),
      dimensions: v.dimensions,
      category: v.category,
      priceType: v.price_type,
      pricePkr,
      availability: v.availability,
      roadFrontage: v.road_frontage,
      documentationStatus: v.documentation_status,
    };
    let pid: string;
    if (v.id) {
      const r = await db.landParcel.updateMany({ where: { id: v.id, projectId }, data: fields });
      if (!r.count) throw new Error("That plot no longer exists.");
      pid = v.id;
    } else pid = (await db.landParcel.create({ data: { ...fields, projectId, position: 999 }, select: { id: true } })).id;
    await audit(db, staff, v.id ? "parcel.update" : "parcel.create", "land_parcel", pid, { plot: v.plot_number, availability: v.availability, price: pricePkr });
    invalidate("land");
    return ok(`Plot ${v.plot_number} saved.`, { id: pid });
  });
}

export async function setParcelAvailability(parcelId: string, availability: "available" | "under-offer" | "sold"): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("land");
    await db.landParcel.update({ where: { id: parcelId }, data: { availability: z.enum(["available", "under-offer", "sold"]).parse(availability) } });
    await audit(db, staff, "parcel.availability", "land_parcel", parcelId, { availability });
    invalidate("land");
    return ok(`Plot marked ${availability.replace("-", " ")} — the public explorer is updated.`);
  });
}

export async function deleteParcel(parcelId: string): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("land");
    await db.landParcel.delete({ where: { id: parcelId } });
    await audit(db, staff, "parcel.delete", "land_parcel", parcelId);
    invalidate("land");
    return ok("Plot deleted.");
  });
}

/** Bulk import of plots from parsed GeoJSON/KML features. Invalid polygons are reported, never silently saved. */
export async function importParcels(projectId: string, features: { ring: Ring; props: Record<string, unknown> }[]): Promise<ActionResult<{ created: number }>> {
  return run(async () => {
    const { staff, db } = await requireAction("land");
    if (!Array.isArray(features) || features.length < 1 || features.length > 500) throw new Error("Import between 1 and 500 polygons.");
    await db.landProject.findUniqueOrThrow({ where: { id: projectId }, select: { id: true } });
    const rows: { plotNumber: string; ring: Prisma.InputJsonValue; areaSqm: number; availability: string; position: number }[] = [];
    const problems: string[] = [];
    for (const [i, f] of features.entries()) {
      const c = validateRing(f.ring);
      const plot = String(f.props?.plot ?? f.props?.plot_number ?? f.props?.name ?? f.props?.id ?? i + 1).slice(0, 20);
      if (!c.ok) {
        problems.push(`${plot}: ${c.errors[0]}`);
        continue;
      }
      rows.push({
        plotNumber: plot,
        ring: json(c.ring),
        areaSqm: Math.round(c.areaSqm),
        availability: ["available", "under-offer", "sold"].includes(String(f.props?.availability)) ? String(f.props.availability) : "available",
        position: i,
      });
    }
    await db.$transaction(
      rows.map((r) =>
        db.landParcel.upsert({
          where: { projectId_plotNumber: { projectId, plotNumber: r.plotNumber } },
          create: { projectId, ...r },
          update: { ring: r.ring, areaSqm: r.areaSqm, availability: r.availability, position: r.position },
        })
      )
    );
    await audit(db, staff, "parcel.import", "land_project", projectId, { created: rows.length, rejected: problems.length });
    invalidate("land");
    return ok(`Imported ${rows.length} plot${rows.length === 1 ? "" : "s"}${problems.length ? `; rejected ${problems.length}: ${problems.slice(0, 3).join("; ")}` : ""}.`, { created: rows.length });
  });
}

/** Survey documents are never public: they are streamed only through an authorised endpoint. */
export async function landDocumentLink(docId: string): Promise<ActionResult<{ url: string }>> {
  return run(async () => {
    const { db } = await requireAction("land");
    const doc = await db.propertyDocument.findUniqueOrThrow({ where: { id: docId }, select: { id: true } });
    return ok("Opening document.", { url: `/api/admin/documents/${doc.id}` });
  });
}

export async function deleteLandDocument(docId: string): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("land");
    const doc = await db.propertyDocument.findUniqueOrThrow({ where: { id: docId } });
    await db.propertyDocument.delete({ where: { id: docId } });
    await removePrivateFile(doc.storagePath);
    await audit(db, staff, "land.document_delete", "land_project", doc.landProjectId ?? "", { name: doc.name });
    return ok("Document deleted.");
  });
}
