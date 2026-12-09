"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AutoForm, Badge, Button, ConfirmButton, Fields, Select, useAction, type FieldSpec } from "./ui";
import { deleteLayer, deleteLocation, saveChapters, saveLocation, saveRoute, saveZone, setPrimaryLocation } from "@/app/admin/actions/map";
import { parseGeoJSON } from "@/lib/geometry";
import GeoEditor from "./GeoEditor";

const KINDS = ["city", "town", "port", "industrial", "energy", "coastal", "heritage", "airport", "railway", "highway", "agricultural", "landmark", "recreation"];
const o = (xs: string[]) => xs.map((x) => ({ value: x, label: x.replace(/-/g, " ") }));
const LAYER_CATEGORY_OPTIONS = [{ value: "existing", label: "Existing operational infrastructure" }, { value: "cpec", label: "Official CPEC project" }, { value: "supporting", label: "Regional supporting infrastructure" }, { value: "proposed", label: "Proposed / developing" }];

export function LocationForm({ isNew, initial, isPrimary }: { isNew: boolean; initial: Record<string, unknown>; isPrimary: boolean }) {
  const router = useRouter();
  const { exec } = useAction();
  const specs: FieldSpec[] = [
    { name: "h", label: "Identity", type: "heading" },
    { name: "id", label: "Location id", type: "text", disabled: !isNew, hint: "Lowercase, used in chapters and listings" },
    { name: "name", label: "Location name", type: "text" },
    { name: "short", label: "Short map label", type: "text" },
    { name: "kind", label: "Category", type: "select", options: o(KINDS) },
    { name: "lat", label: "Latitude", type: "number", step: 0.000001 },
    { name: "lng", label: "Longitude", type: "number", step: 0.000001 },
    { name: "__location", label: "Pick on the map", type: "location", latName: "lat", lngName: "lng", hint: "Search, click or drag the pin — synchronised with latitude/longitude." },
    { name: "precision", label: "Position precision", type: "select", options: [{ value: "exact", label: "Mapped feature (exact)" }, { value: "approximate", label: "Approximate (locality only)" }] },
    { name: "infra_status", label: "Infrastructure status", type: "select", options: o(["existing", "under-construction", "planned"]) },
    { name: "category", label: "Layer category", type: "select", options: LAYER_CATEGORY_OPTIONS, hint: "CPEC and proposed items need an official source URL and a verification date." },
    { name: "h2", label: "Information panel", type: "heading", hint: "No investment-return claims. Only verifiable facts." },
    { name: "heading", label: "Panel heading", type: "text" },
    { name: "summary", label: "Overview", type: "textarea", rows: 3 },
    { name: "significance", label: "Significance", type: "textarea", rows: 2 },
    { name: "relation", label: "Relationship to Gharo", type: "textarea", rows: 2 },
    { name: "facts", label: "Verified facts (2–4)", type: "stringList", max: 6 },
    { name: "infrastructure", label: "Relevant infrastructure", type: "stringList" },
    { name: "image_url", label: "Location image (optional)", type: "media" },
    { name: "h3", label: "Area", type: "heading", hint: "Only enter an official figure. Never present a project's acreage as a town's area — choose the scope." },
    { name: "area_value", label: "Area value", type: "number", min: 0 },
    { name: "area_unit", label: "Unit", type: "select", options: [{ value: "", label: "—" }, ...o(["acres", "hectares", "sq_km"])] },
    { name: "area_scope", label: "Scope", type: "select", options: [{ value: "", label: "—" }, { value: "administrative", label: "Administrative area (town/district)" }, { value: "project", label: "Project allocation (e.g. SEZ)" }, { value: "facility", label: "Facility area" }] },
    { name: "area_source_name", label: "Area source name", type: "text" },
    { name: "area_source_url", label: "Area source URL", type: "url" },
    { name: "h4", label: "Distance", type: "heading", hint: "Road distance only from reliable routing/geometry; straight-line distance is calculated automatically." },
    { name: "road_distance_km", label: "Road distance from primary location (km)", type: "number", min: 0, step: 0.1 },
    { name: "road_distance_note", label: "How it was measured", type: "text" },
    { name: "h5", label: "Sources", type: "heading" },
    { name: "source_name", label: "Primary source name", type: "text" },
    { name: "source_url", label: "Primary source URL", type: "url" },
    { name: "sources", label: "Additional sources", type: "objectList", itemLabel: "Source", fields: [{ name: "name", label: "Name", type: "text" }, { name: "url", label: "URL", type: "url" }] },
    { name: "verified_on", label: "Last verified", type: "date" },
    { name: "h6", label: "Marker", type: "heading" },
    { name: "marker_color", label: "Marker colour (blank = default)", type: "color" },
    { name: "marker_size", label: "Marker size", type: "select", options: o(["sm", "md", "lg"]) },
    { name: "priority", label: "Display priority (0 = highest)", type: "number", min: 0, max: 10, step: 1 },
    { name: "visible", label: "Visible on maps", type: "toggle" },
    { name: "featured", label: "Featured location", type: "toggle" },
    { name: "status", label: "Publish status", type: "select", options: o(["draft", "published", "archived"]) },
    { name: "boundary", label: "Boundary (verified data only)", type: "geo" },
  ];
  return (
    <AutoForm
      initial={initial}
      specs={specs}
      save={(v) => saveLocation(isNew, { ...v, area_unit: v.area_unit || null, area_scope: v.area_scope || null, area_source_url: v.area_source_url || null })}
      afterSave={(r) => isNew && r.ok && router.replace(`/admin/map/locations/${String(initial.id || (r.data as { id: string })?.id)}`)}
      extraActions={(v) => (
        <>
          {!isNew && !isPrimary && (
            <Button type="button" variant="secondary" onClick={() => exec(() => setPrimaryLocation(String(v.id)))}>
              Make primary focus
            </Button>
          )}
          {!isNew && !isPrimary && (
            <ConfirmButton label="Delete this location?" onConfirm={() => exec(() => deleteLocation(String(v.id)), { onOk: () => router.push("/admin/map") })}>
              Delete
            </ConfirmButton>
          )}
        </>
      )}
    />
  );
}

export function ChaptersEditor({ initial, locationIds, routeIds = [], zoneIds = [] }: { initial: Record<string, unknown>[]; locationIds: string[]; routeIds?: string[]; zoneIds?: string[] }) {
  const spec: FieldSpec[] = [
    {
      name: "chapters",
      label: "Chapters (in scroll order — numbering updates automatically)",
      hint: "Use ↑ ↓ to reorder. 1–16 chapters; 8–10 keep the scroll length comfortable. Hidden chapters are kept as drafts.",
      type: "objectList",
      itemLabel: "Chapter",
      max: 16,
      fields: [
        { name: "title", label: "Title", type: "text" },
        { name: "subtitle", label: "Heading (shown under the title)", type: "text" },
        { name: "text", label: "Description", type: "textarea", rows: 2 },
        { name: "facts", label: "Facts (verified)", type: "stringList", max: 4 },
        { name: "focus_location_id", label: "Focus location", type: "select", options: [{ value: "", label: "—" }, ...locationIds.map((l) => ({ value: l, label: l }))] },
        { name: "labels", label: "Visible labels (location ids; add * to also label every other published location, e.g. a regional overview)", type: "stringList", hint: ["*", ...locationIds].join(", ") },
        { name: "routes", label: "Emphasised routes (route ids — animated routes draw in)", type: "stringList", max: 20, hint: routeIds.join(", ") || "n5, m9, ml1" },
        { name: "zones", label: "Highlighted zones (zone kinds or zone ids)", type: "stringList", max: 30, hint: ["industrial", "port", "energy", "wind", "heritage", ...zoneIds].join(", ") },
        { name: "target_lng", label: "Camera target longitude", type: "number", step: 0.001 },
        { name: "target_lat", label: "Camera target latitude", type: "number", step: 0.001 },
        { name: "distance", label: "Camera distance (zoom)", type: "number", min: 4, max: 160, step: 1 },
        { name: "mobile_distance", label: "Mobile distance (0 = auto)", type: "number", min: 0, max: 200, step: 1 },
        { name: "polar", label: "Tilt (0–80°; 0 = top-down)", type: "number", min: 0, max: 80 },
        { name: "azimuth", label: "Rotation (−180–180°)", type: "number", min: -180, max: 180 },
        { name: "route", label: "N-5 route drawn (0–1)", type: "number", min: 0, max: 1, step: 0.05 },
        { name: "duration", label: "Transition duration (relative, 0.4–3)", type: "number", min: 0.4, max: 3, step: 0.1 },
        { name: "visible", label: "Published (shown in the story)", type: "toggle" },
      ],
    },
  ];
  return <AutoForm initial={{ chapters: initial }} specs={spec} save={(v) => saveChapters(v.chapters as unknown[])} submitLabel="Save chapters" />;
}

type Layer = {
  id: string;
  name: string;
  kind?: string;
  ref?: string;
  infra_status: string;
  source_url: string;
  visible: boolean;
  status: string;
  category?: string;
  summary?: string;
  color?: string;
  mode?: string;
  width?: number;
  dashed?: boolean;
  animated?: boolean;
  anim_ms?: number;
  opacity?: number;
  verified_on?: string | null;
  lines?: [number, number][][];
  rings?: [number, number][][];
};

export function LayerTable({ kind, layers }: { kind: "route" | "zone"; layers: Layer[] }) {
  const { pending, exec } = useAction();
  const [edit, setEdit] = useState<Layer | null>(null);
  const [geo, setGeo] = useState<string>("");
  const save = (v: Record<string, unknown>) => (kind === "route" ? saveRoute(v) : saveZone(v));
  return (
    <div className="space-y-4">
      <ul className="divide-y divide-slate-100 text-sm">
        {layers.map((l) => (
          <li key={l.id} className="flex flex-wrap items-center gap-2 py-2">
            <span className="flex-1 font-medium">
              {l.name} <span className="text-xs text-slate-400">{l.kind ?? l.ref}</span>
            </span>
            {l.category && l.category !== "existing" && <Badge tone="blue">{l.category}</Badge>}
            <Badge tone={l.infra_status === "existing" ? "green" : "amber"}>{l.infra_status}</Badge>
            {l.status !== "published" && <Badge tone="amber">{l.status}</Badge>}
            {!l.visible && <Badge>hidden</Badge>}
            <Button size="sm" variant="secondary" onClick={() => setEdit(l)}>
              Edit
            </Button>
            <ConfirmButton label="Delete this layer?" onConfirm={() => exec(() => deleteLayer(kind, l.id))}>
              Delete
            </ConfirmButton>
          </li>
        ))}
      </ul>
      <Button size="sm" variant="secondary" onClick={() => setEdit({ id: "", name: "", kind: kind === "zone" ? "industrial" : undefined, ref: "", infra_status: "planned", source_url: "", visible: true, status: "draft", category: "proposed", mode: "road", width: 1, dashed: true, animated: false, anim_ms: 2500, opacity: 0.12, color: "", summary: "" })}>
        + Add {kind}
      </Button>
      {edit && (
        <div className="rounded-md border border-slate-200 p-4">
          <LayerForm
            kind={kind}
            initial={edit}
            pending={pending}
            geo={geo}
            setGeo={setGeo}
            onSave={(v) => exec(() => save(v), { onOk: () => setEdit(null) })}
            onCancel={() => setEdit(null)}
          />
        </div>
      )}
    </div>
  );
}

function LayerForm({ kind, initial, onSave, onCancel, pending, geo, setGeo }: { kind: "route" | "zone"; initial: Layer; onSave: (v: Record<string, unknown>) => void; onCancel: () => void; pending: boolean; geo: string; setGeo: (s: string) => void }) {
  const [v, setV] = useState<Record<string, unknown>>({ ...(initial as unknown as Record<string, unknown>), verified_on: initial.verified_on ?? "" });
  const [err, setErr] = useState("");
  // map editor works on one polyline / polygon at a time; multi-part layers can also be replaced via GeoJSON below
  const parts = (kind === "route" ? initial.lines : initial.rings) ?? [];
  const [part, setPart] = useState(0);
  const [edited, setEdited] = useState<[number, number][][] | null>(null);
  const cur = edited ?? parts;
  const specs: FieldSpec[] = [
    { name: "id", label: "Id", type: "text", disabled: !!initial.id },
    { name: "name", label: "Name", type: "text" },
    ...(kind === "route"
      ? ([
          { name: "ref", label: "Reference (e.g. N-5)", type: "text" },
          { name: "mode", label: "Type", type: "select", options: [{ value: "road", label: "Road / highway" }, { value: "motorway", label: "Motorway" }, { value: "rail", label: "Railway" }] },
        ] as FieldSpec[])
      : [{ name: "kind", label: "Zone type", type: "select", options: o(["industrial", "port", "energy", "wind", "heritage", "agricultural"]) } as FieldSpec]),
    { name: "category", label: "Category", type: "select", options: LAYER_CATEGORY_OPTIONS },
    { name: "infra_status", label: "Status", type: "select", options: o(["existing", "under-construction", "planned"]), hint: "Planned/under-construction layers render dashed and need an official source." },
    { name: "summary", label: "Details (shown in legends / panels)", type: "textarea", rows: 2 },
    { name: "source_url", label: "Source URL", type: "url" },
    ...(kind === "zone" ? ([{ name: "verified_on", label: "Verified on", type: "date" }] as FieldSpec[]) : []),
    { name: "color", label: "Colour (blank = category default)", type: "color" },
    ...(kind === "route"
      ? ([
          { name: "width", label: "Line width (0.3–6)", type: "number", min: 0.3, max: 6, step: 0.1 },
          { name: "dashed", label: "Dashed line", type: "toggle" },
          { name: "animated", label: "Animate (draw in when a chapter lists this route)", type: "toggle" },
          { name: "anim_ms", label: "Animation duration (ms, 300–15000)", type: "number", min: 300, max: 15000, step: 100 },
        ] as FieldSpec[])
      : ([{ name: "opacity", label: "Fill opacity (0–0.8)", type: "number", min: 0, max: 0.8, step: 0.02 }] as FieldSpec[])),
    { name: "visible", label: "Visible", type: "toggle" },
    { name: "status", label: "Publish status", type: "select", options: o(["draft", "published", "archived"]) },
  ];
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        setErr("");
        const out: Record<string, unknown> = { ...v };
        if (edited) {
          if (kind === "route") out.lines = edited.filter((l) => l.length >= 2);
          else out.rings = edited.filter((r) => r.length >= 4);
        }
        if (geo.trim()) {
          try {
            const j = JSON.parse(geo);
            if (kind === "route") {
              const geoms = j.type === "FeatureCollection" ? j.features.map((f: { geometry: unknown }) => f.geometry) : [j.type === "Feature" ? j.geometry : j];
              out.lines = geoms.flatMap((g: { type: string; coordinates: unknown }) => (g.type === "LineString" ? [g.coordinates] : g.type === "MultiLineString" ? (g.coordinates as unknown[]) : []));
            } else out.rings = parseGeoJSON(geo).map((f) => f.ring);
          } catch {
            return setErr("GeoJSON could not be parsed.");
          }
        } else if (!initial.id && !edited) return setErr(`Draw the ${kind === "route" ? "line" : "polygon"} on the map or paste GeoJSON for a new layer.`);
        onSave(out);
      }}
    >
      <Fields specs={specs} value={v} onChange={setV} />
      <div className="space-y-2 rounded-md border border-slate-200 p-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-slate-700">{kind === "route" ? "Line" : "Polygon"} editor</span>
          {cur.length > 1 && (
            <Select aria-label="Part" value={String(part)} onChange={(e) => setPart(Number(e.target.value))} options={cur.map((_, i) => ({ value: String(i), label: `Part ${i + 1} of ${cur.length}` }))} className="w-40" />
          )}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setEdited([...cur, []]);
              setPart(cur.length);
            }}
          >
            + Add part
          </Button>
          {cur.length > 1 && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setEdited(cur.filter((_, i) => i !== part));
                setPart(0);
              }}
            >
              Remove this part
            </Button>
          )}
        </div>
        <GeoEditor
          key={`${part}-${cur.length}`}
          kind={kind === "route" ? "line" : "polygon"}
          value={cur[part]?.length ? cur[part] : null}
          onChange={(r) => setEdited(cur.map((x, i) => (i === part ? (r ?? []) : x)).concat(cur.length ? [] : [r ?? []]))}
          height={320}
        />
      </div>
      <label className="block text-xs font-medium text-slate-700">
        Geometry (GeoJSON {kind === "route" ? "LineString/MultiLineString" : "Polygon/MultiPolygon"}) {initial.id && "— leave empty to keep the current geometry"}
        <textarea value={geo} onChange={(e) => setGeo(e.target.value)} rows={4} className="mt-1 w-full rounded-md border border-slate-300 p-2 font-mono text-[11px]" />
      </label>
      {err && <p className="text-xs text-red-600">{err}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button disabled={pending}>Save layer</Button>
      </div>
    </form>
  );
}

export function PrimaryPicker({ locations, current }: { locations: { id: string; name: string }[]; current: string }) {
  const { pending, exec } = useAction();
  const [v, setV] = useState(current);
  return (
    <div className="flex flex-wrap items-end gap-2">
      <Select aria-label="Primary location" value={v} onChange={(e) => setV(e.target.value)} options={locations.map((l) => ({ value: l.id, label: l.name }))} className="w-60" />
      <Button disabled={pending || v === current} onClick={() => exec(() => setPrimaryLocation(v))}>
        Set primary focus
      </Button>
    </div>
  );
}
