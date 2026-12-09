"use server";
import { z } from "zod";
import { requireAction } from "@/lib/admin/auth";
import { audit, invalidate } from "@/lib/admin/audit";
import { ok, run, type ActionResult } from "@/lib/admin/result";
import { ringCentroid, validateRing } from "@/lib/geometry";
import { day } from "@/lib/rows";
import { syncMediaRefs, dropMediaRefs } from "@/lib/media/refs";
import { Prisma } from "@/generated/prisma/client";

const json = (v: unknown) => JSON.parse(JSON.stringify(v)) as Prisma.InputJsonValue;
import { parseSettings } from "@/lib/content/schema";

const id = z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens.").max(80);
const url = z.string().trim().max(500).regex(/^(https?:\/\/|$)/, "Use a full https:// URL");

const locationSchema = z
  .object({
    id,
    name: z.string().trim().min(2).max(120),
    short: z.string().max(40).default(""),
    kind: z.enum(["city", "town", "port", "industrial", "energy", "coastal", "heritage", "airport", "railway", "highway", "agricultural", "landmark", "recreation"]),
    lat: z.coerce.number().min(-90).max(90),
    lng: z.coerce.number().min(-180).max(180),
    summary: z.string().max(1200).default(""),
    facts: z.array(z.string().max(200)).max(6).default([]),
    infrastructure: z.array(z.string().max(120)).max(12).default([]),
    infra_status: z.enum(["existing", "under-construction", "planned"]),
    precision: z.enum(["exact", "approximate"]),
    area_value: z.coerce.number().positive().nullable().optional(),
    area_unit: z.enum(["acres", "hectares", "sq_km"]).nullable().optional(),
    area_scope: z.enum(["administrative", "project", "facility"]).nullable().optional(),
    area_source_name: z.string().max(160).nullable().optional(),
    area_source_url: url.nullable().optional(),
    road_distance_km: z.coerce.number().min(0).max(2000).nullable().optional(),
    road_distance_note: z.string().max(300).default(""),
    source_name: z.string().max(160).default(""),
    source_url: url.default(""),
    sources: z.array(z.object({ name: z.string().max(160), url })).max(8).default([]),
    verified_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")).optional(),
    image_url: z.string().max(1000).default(""),
    boundary: z.array(z.tuple([z.number(), z.number()])).nullable().optional(),
    marker_color: z.string().regex(/^(#[0-9a-fA-F]{6})?$/).default(""),
    marker_size: z.enum(["sm", "md", "lg"]),
    visible: z.boolean().default(true),
    priority: z.coerce.number().int().min(0).max(10),
    featured: z.boolean().default(false),
    status: z.enum(["draft", "published", "archived"]),
    category: z.enum(["cpec", "existing", "supporting", "proposed"]).default("existing"),
    heading: z.string().max(160).default(""),
    significance: z.string().max(800).default(""),
    relation: z.string().max(800).default(""),
  })
  .refine((v) => v.area_value == null || (v.area_unit && v.area_scope && v.area_source_url), { path: ["area_source_url"], message: "An area figure needs a unit, a scope (town vs project) and a source URL." })
  .refine((v) => v.infra_status === "existing" || !!v.source_url, { path: ["source_url"], message: "Planned / under-construction items need an official source URL." })
  .refine((v) => (v.category !== "cpec" && v.category !== "proposed") || (!!v.source_url && !!v.verified_on), { path: ["source_url"], message: "CPEC and proposed items need an official source URL and a verification date." });

export async function saveLocation(isNew: boolean, input: unknown): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    const { staff, db } = await requireAction("map");
    const v = locationSchema.parse(input);
    if (v.boundary?.length) {
      const c = validateRing(v.boundary);
      if (!c.ok) throw new z.ZodError([{ code: "custom", path: ["boundary"], message: c.errors.join(" "), input: v.boundary }]);
    }
    const fields = {
      name: v.name, short: v.short, kind: v.kind, lat: v.lat, lng: v.lng, summary: v.summary, facts: v.facts, infrastructure: v.infrastructure,
      infraStatus: v.infra_status, precision: v.precision, areaValue: v.area_value ?? null, areaUnit: v.area_value != null ? (v.area_unit ?? null) : null,
      areaScope: v.area_value != null ? (v.area_scope ?? null) : null, areaSourceName: v.area_source_name ?? null, areaSourceUrl: v.area_source_url ?? null,
      roadDistanceKm: v.road_distance_km ?? null, roadDistanceNote: v.road_distance_note, sourceName: v.source_name, sourceUrl: v.source_url, sources: v.sources,
      verifiedOn: day(v.verified_on), imageUrl: v.image_url, boundary: v.boundary?.length ? json(v.boundary) : Prisma.DbNull, markerColor: v.marker_color,
      markerSize: v.marker_size, visible: v.visible, priority: v.priority, featured: v.featured, status: v.status,
      category: v.category, heading: v.heading, significance: v.significance, relation: v.relation,
    };
    if (isNew) await db.mapLocation.create({ data: { id: v.id, ...fields } });
    else await db.mapLocation.update({ where: { id: v.id }, data: fields });
    await syncMediaRefs("map_location", v.id, "image_url", v.image_url);
    await audit(db, staff, isNew ? "location.create" : "location.update", "map_location", v.id, { status: v.status });
    invalidate("map");
    return ok("Location saved.", { id: v.id });
  });
}

export async function deleteLocation(locId: string): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("map");
    const loc = await db.mapLocation.findUniqueOrThrow({ where: { id: locId }, select: { isPrimary: true } });
    if (loc.isPrimary) throw new Error("Choose a different primary location before deleting this one.");
    await db.mapLocation.delete({ where: { id: locId } });
    await dropMediaRefs("map_location", locId);
    await audit(db, staff, "location.delete", "map_location", locId);
    invalidate("map");
    return ok("Location deleted.");
  });
}

/** Primary map focus (Gharo by default). Stored on the location and in settings. */
export async function setPrimaryLocation(locId: string): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("map");
    const target = id.parse(locId);
    const row = await db.siteSetting.findUnique({ where: { id: "global" } });
    const cur = (row?.value ?? {}) as Record<string, unknown>;
    const { animation, ...rest } = parseSettings({ ...cur, map: { ...((cur.map as object) ?? {}), primaryLocationId: target } });
    void animation;
    await db.$transaction([
      db.mapLocation.updateMany({ where: { isPrimary: true }, data: { isPrimary: false } }),
      db.mapLocation.update({ where: { id: target }, data: { isPrimary: true, visible: true, status: "published" } }),
      db.siteSetting.upsert({ where: { id: "global" }, create: { id: "global", value: json(rest), updatedBy: staff.id }, update: { value: json(rest), updatedBy: staff.id } }),
    ]);
    await audit(db, staff, "location.primary", "map_location", locId);
    invalidate("map", "settings");
    return ok("Primary map focus updated.");
  });
}

const layerBase = {
  name: z.string().trim().min(2).max(160),
  infra_status: z.enum(["existing", "under-construction", "planned"]),
  source_url: url.default(""),
  visible: z.boolean().default(true),
  status: z.enum(["draft", "published", "archived"]),
  category: z.enum(["cpec", "existing", "supporting", "proposed"]).default("existing"),
  summary: z.string().max(600).default(""),
  color: z.string().regex(/^(#[0-9a-fA-F]{6})?$/, "Use a #RRGGBB colour or leave blank").default(""),
};
/** Safe geometry: finite in-range coordinates, bounded size (request limits). */
const lngLat = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]);
const MAX_POINTS = 20_000;

export async function saveRoute(input: unknown): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("map");
    const v = z
      .object({
        id,
        ref: z.string().max(20).default(""),
        ...layerBase,
        mode: z.enum(["road", "motorway", "rail"]).default("road"),
        width: z.coerce.number().min(0.3).max(6).default(1),
        dashed: z.boolean().default(false),
        animated: z.boolean().default(false),
        anim_ms: z.coerce.number().int().min(300).max(15_000).default(2500),
        lines: z.array(z.array(lngLat).min(2, "A line needs at least 2 points")).min(1).max(200).optional(),
      })
      .refine((x) => x.infra_status === "existing" || !!x.source_url, { path: ["source_url"], message: "Proposed or under-construction routes need an official source URL." })
      .refine((x) => (x.category !== "cpec" && x.category !== "proposed") || !!x.source_url, { path: ["source_url"], message: "CPEC and proposed routes need an official source URL." })
      .refine((x) => !x.lines || x.lines.reduce((n, l) => n + l.length, 0) <= MAX_POINTS, { path: ["lines"], message: `Too many points (max ${MAX_POINTS}). Simplify the line first.` })
      .parse(input);
    const fields = {
      ref: v.ref, name: v.name, infraStatus: v.infra_status, sourceUrl: v.source_url, visible: v.visible, status: v.status,
      category: v.category, mode: v.mode, summary: v.summary, color: v.color, width: v.width, dashed: v.dashed, animated: v.animated, animMs: v.anim_ms,
    };
    const exists = await db.mapRoute.findUnique({ where: { id: v.id }, select: { id: true } });
    if (exists) await db.mapRoute.update({ where: { id: v.id }, data: { ...fields, ...(v.lines ? { lines: json(v.lines) } : {}) } });
    else {
      if (!v.lines) throw new Error("Draw or import the route line first.");
      await db.mapRoute.create({ data: { id: v.id, ...fields, lines: json(v.lines) } });
    }
    await audit(db, staff, "route.save", "map_route", v.id, { status: v.infra_status });
    invalidate("map");
    return ok("Route saved.");
  });
}

export async function saveZone(input: unknown): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("map");
    const v = z
      .object({
        id,
        kind: z.enum(["industrial", "port", "energy", "wind", "heritage", "agricultural"]),
        ...layerBase,
        opacity: z.coerce.number().min(0).max(0.8).default(0.12),
        verified_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")).optional(),
        rings: z.array(z.array(lngLat).min(4)).max(50).optional(),
      })
      .refine((x) => x.infra_status === "existing" || !!x.source_url, { path: ["source_url"], message: "Planned zones need an official source URL." })
      .refine((x) => (x.category !== "cpec" && x.category !== "proposed") || !!x.source_url, { path: ["source_url"], message: "CPEC and proposed zones need an official source URL." })
      .refine((x) => !x.rings || x.rings.reduce((n, r) => n + r.length, 0) <= MAX_POINTS, { path: ["rings"], message: `Too many points (max ${MAX_POINTS}).` })
      .parse(input);
    if (v.rings)
      for (const r of v.rings) {
        const c = validateRing(r);
        if (!c.ok) throw new Error(`Zone polygon invalid: ${c.errors.join(" ")}`);
      }
    const fields = {
      name: v.name, kind: v.kind, infraStatus: v.infra_status, sourceUrl: v.source_url, visible: v.visible, status: v.status,
      category: v.category, summary: v.summary, color: v.color, opacity: v.opacity, verifiedOn: day(v.verified_on),
    };
    const geo = v.rings ? { rings: json(v.rings), centroid: json(ringCentroid(v.rings[0] as [number, number][])) } : {};
    const exists = await db.mapZone.findUnique({ where: { id: v.id }, select: { id: true } });
    if (exists) await db.mapZone.update({ where: { id: v.id }, data: { ...fields, ...geo } });
    else {
      if (!v.rings) throw new Error("Draw or import the zone polygon first.");
      await db.mapZone.create({ data: { id: v.id, ...fields, rings: json(v.rings), centroid: json(ringCentroid(v.rings[0] as [number, number][])) } });
    }
    await audit(db, staff, "zone.save", "map_zone", v.id);
    invalidate("map");
    return ok("Zone saved.");
  });
}

export async function deleteLayer(kind: "route" | "zone", layerId: string): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("map");
    if (kind === "route") await db.mapRoute.delete({ where: { id: layerId } });
    else await db.mapZone.delete({ where: { id: layerId } });
    await audit(db, staff, `${kind}.delete`, `map_${kind}`, layerId);
    invalidate("map");
    return ok("Layer deleted.");
  });
}

const chapterSchema = z.object({
  id: z.string().optional(),
  n: z.string().max(4).default(""),
  title: z.string().trim().min(2).max(80),
  subtitle: z.string().max(160).default(""),
  text: z.string().max(400).default(""),
  facts: z.array(z.string().max(160)).max(4).default([]),
  target_lng: z.coerce.number().min(60).max(75),
  target_lat: z.coerce.number().min(20).max(30),
  distance: z.coerce.number().min(4).max(160),
  polar: z.coerce.number().min(0).max(80),
  azimuth: z.coerce.number().min(-180).max(180),
  mobile_distance: z.coerce.number().min(0).max(200).default(0),
  route: z.coerce.number().min(0).max(1),
  labels: z.array(z.string().max(80)).max(30).default([]),
  /** zone kinds (industrial, port, energy, wind, heritage) or individual zone ids */
  zones: z.array(z.string().trim().regex(/^[a-z0-9-]+$/).max(80)).max(30).default([]),
  /** route ids emphasised / animated in this chapter */
  routes: z.array(z.string().trim().regex(/^[a-z0-9-]+$/).max(80)).max(20).default([]),
  focus_location_id: z.string().max(80).default(""),
  duration: z.coerce.number().min(0.4).max(3).default(1),
  visible: z.boolean().default(true),
});

/**
 * Replaces the full ordered chapter list (1-16; 8-10 recommended for scroll length). Numbering is derived from the
 * order (01, 02 ...), so adding, removing or reordering renumbers automatically. Hidden chapters are kept as drafts.
 */
export async function saveChapters(list: unknown[]): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("map");
    const v = z.array(chapterSchema).min(1).max(16).parse(list);
    if (!v.some((c) => c.visible)) throw new Error("Keep at least one chapter visible.");
    let shown = 0;
    await db.$transaction([
      db.connectivityChapter.deleteMany({}),
      db.connectivityChapter.createMany({
        data: v.map((c, i) => ({
          n: c.visible ? String(++shown).padStart(2, "0") : "--", title: c.title, subtitle: c.subtitle, text: c.text, facts: c.facts, targetLng: c.target_lng, targetLat: c.target_lat, distance: c.distance, polar: c.polar,
          azimuth: c.azimuth, mobileDistance: c.mobile_distance, route: c.route, labels: c.labels, zones: c.zones, routes: c.routes, focusLocationId: c.focus_location_id || null,
          duration: c.duration, visible: c.visible, position: i, status: c.visible ? ("published" as const) : ("draft" as const),
        })),
      }),
    ]);
    await audit(db, staff, "chapters.update", "connectivity_chapters", "", { count: v.length });
    invalidate("map");
    return ok("Connectivity chapters saved — the homepage story is updated.");
  });
}
