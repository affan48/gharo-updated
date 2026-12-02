"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AutoForm, Badge, Button, Card, ConfirmButton, Fields, Select, useAction, type FieldSpec } from "./ui";
import GeoEditor from "./GeoEditor";
import { deleteLandDocument, deleteParcel, deleteProperty, deleteRental, importParcels, landDocumentLink, saveLandProject, saveParcel, saveProperty, saveRental, setParcelAvailability, setPropertyStatus } from "@/app/admin/actions/listings";
import { AREA_UNITS, AREA_UNIT_LABEL, convertArea, type AreaUnit } from "@/lib/units";
import { parseGeoJSON, parseKML } from "@/lib/geometry";
import { uploadPrivateDocument } from "./upload";

const opt = (xs: readonly string[], label?: (s: string) => string) => xs.map((x) => ({ value: x, label: label ? label(x) : x.replace(/-/g, " ") }));
const STATUS = opt(["draft", "published", "archived"]);
const PROVENANCE = [
  { value: "illustrative", label: "Illustrative (demonstration layout)" },
  { value: "user-provided", label: "User-provided (not surveyed)" },
  { value: "survey-provided", label: "Survey-provided" },
  { value: "independently-verified", label: "Independently verified" },
];
const DOCS = [
  { value: "not-provided", label: "Not provided" },
  { value: "provided-unverified", label: "Provided — not independently verified" },
  { value: "independently-verified", label: "Independently verified" },
];

/* ------------------------------ property ------------------------------ */

export function PropertyForm({ id, initial, locations }: { id: string | null; initial: Record<string, unknown>; locations: { id: string; name: string }[] }) {
  const router = useRouter();
  const { exec } = useAction();
  const locOpts = [{ value: "", label: "—" }, ...locations.map((l) => ({ value: l.id, label: l.name }))];
  const specs: FieldSpec[] = [
    { name: "h1", label: "Listing", type: "heading" },
    { name: "title", label: "Property title", type: "text" },
    { name: "slug", label: "URL slug", type: "text", hint: "Changing it creates a redirect from the old URL." },
    { name: "property_code", label: "Property ID", type: "text", hint: "Internal reference, e.g. GP-0012" },
    { name: "category", label: "Category", type: "select", options: opt(["industrial", "commercial", "residential", "agricultural", "investment"]) },
    { name: "status", label: "Publish status", type: "select", options: STATUS },
    { name: "availability", label: "Availability", type: "select", options: opt(["available", "under-offer", "sold"]) },
    { name: "featured", label: "Featured on the homepage", type: "toggle" },
    { name: "is_demo", label: "Demonstration listing (shows a ‘Demonstration’ badge)", type: "toggle" },
    { name: "h2", label: "Area & price", type: "heading", hint: "The original unit is retained; acres are calculated for filtering." },
    { name: "area_value", label: "Area", type: "number", min: 0, step: 0.01 },
    { name: "area_unit", label: "Area unit", type: "select", options: AREA_UNITS.map((u) => ({ value: u, label: AREA_UNIT_LABEL[u] })) },
    { name: "price_type", label: "Pricing", type: "select", options: [{ value: "asking", label: "Asking price" }, { value: "on-request", label: "Price on request" }] },
    { name: "price_pkr", label: "Asking price (PKR)", type: "number", min: 0, step: 1000 },
    { name: "h3", label: "Map & Location", type: "heading", hint: "This record is the single source of truth for the homepage Interactive Land Explorer, the listings map and this property's page." },
    { name: "location_id", label: "Nearest mapped location", type: "select", options: locOpts },
    { name: "locality", label: "Location name", type: "text", hint: "e.g. Gharo, District Thatta" },
    { name: "deh", label: "Deh (revenue estate)", type: "text", hint: "Only if known from documents" },
    { name: "district", label: "District", type: "text" },
    { name: "address", label: "Full address (optional)", type: "text", hint: "Street / plot / deh address shown on the property page." },
    { name: "lat", label: "Latitude", type: "number", step: 0.000001 },
    { name: "lng", label: "Longitude", type: "number", step: 0.000001 },
    { name: "__location", label: "Pick on the map", type: "location", latName: "lat", lngName: "lng", hint: "Search, click or drag the pin — synchronised with latitude/longitude." },
    { name: "road_access", label: "Road access / frontage", type: "text" },
    { name: "nearby_location_ids", label: "Nearby locations (ids)", type: "stringList", hint: "e.g. gharo, dhabeji" },
    { name: "boundary", label: "Land boundary", type: "geo", hint: "Draw, import GeoJSON/KML or enter coordinates. Never mark a boundary as surveyed unless it comes from a survey." },
    { name: "boundary_provenance", label: "Boundary provenance", type: "select", options: PROVENANCE },
    { name: "hmap", label: "Map visibility & display", type: "heading", hint: "A property without a boundary shows as a marker only. Boundaries are never generated automatically." },
    { name: "show_on_explorer", label: "Show on the homepage Interactive Land Explorer", type: "toggle" },
    { name: "show_on_listings", label: "Show on the Properties page", type: "toggle" },
    { name: "show_on_location_map", label: "Show on the Location Intelligence map (/map)", type: "toggle" },
    { name: "explorer_featured", label: "Featured in the explorer (listed first)", type: "toggle" },
    { name: "explorer_order", label: "Explorer display order (0 = first)", type: "number", min: 0, max: 9999, step: 1 },
    { name: "show_marker", label: "Show marker", type: "toggle" },
    { name: "show_boundary", label: "Show boundary", type: "toggle" },
    { name: "show_label", label: "Show label", type: "toggle" },
    { name: "enable_subdivision", label: "Enable subdivision (show the linked Land Cutting plots inside this property)", type: "toggle", hint: "Off by default. Plots come only from Listings → Land Cutting Manager; conceptual layouts are labelled as such." },
    { name: "map_camera.range", label: "Explorer camera range (m, blank = automatic)", type: "number", min: 80, max: 200000, step: 10 },
    { name: "map_camera.tilt", label: "Camera tilt (0–80°, blank = automatic)", type: "number", min: 0, max: 80, step: 1 },
    { name: "map_camera.heading", label: "Camera heading (°, blank = north)", type: "number", min: -360, max: 360, step: 1 },
    { name: "h4", label: "Description & media", type: "heading" },
    { name: "summary", label: "Summary", type: "textarea", rows: 2 },
    { name: "description", label: "Full description", type: "textarea", rows: 6 },
    { name: "highlights", label: "Highlights", type: "stringList" },
    { name: "amenities", label: "Amenities", type: "stringList" },
    { name: "featured_image", label: "Featured image", type: "media", hint: "Shown first in the property hero and on the listing card. Upload from your computer or choose from the media library." },
    { name: "gallery", label: "Gallery images", type: "gallery", hint: "Shown in the property image slider after the featured image. Add alt text for accessibility and SEO." },
    { name: "video_url", label: "Property video", type: "media", accept: "video" },
    { name: "h5", label: "Documentation", type: "heading", hint: "Do not record legal approval or ownership verification unless independently confirmed." },
    { name: "documentation_status", label: "Documentation status", type: "select", options: DOCS },
    { name: "documentation_note", label: "Documentation note", type: "textarea", rows: 3 },
    { name: "h6", label: "SEO", type: "heading" },
    { name: "seo.title", label: "SEO title", type: "text" },
    { name: "seo.description", label: "Meta description", type: "textarea", rows: 2 },
    { name: "seo.ogImage", label: "Social sharing image", type: "media" },
    { name: "seo.noindex", label: "Hide from search engines", type: "toggle" },
  ];
  return (
    <AutoForm
      initial={initial}
      specs={specs}
      save={(v) => {
        const cam = (v.map_camera ?? {}) as Record<string, unknown>;
        const clean = Object.fromEntries(Object.entries(cam).filter(([, x]) => x !== null && x !== "" && x !== undefined && Number.isFinite(Number(x))).map(([k, x]) => [k, Number(x)]));
        return saveProperty(id, { ...v, map_camera: Object.keys(clean).length ? clean : null });
      }}
      afterSave={(r) => {
        if (!id && r.ok && r.data) router.replace(`/admin/properties/${(r.data as { id: string }).id}`);
      }}
      extraActions={(v) => (
        <>
          <ConversionHint value={Number(v.area_value)} unit={v.area_unit as AreaUnit} />
          {id && (
            <>
              <a href={`/properties/${v.slug}`} target="_blank" className="px-2 text-xs text-slate-600 hover:underline">
                View ↗
              </a>
              <Button type="button" variant="secondary" onClick={() => exec(() => setPropertyStatus(id, v.status === "archived" ? "draft" : "archived"))}>
                {v.status === "archived" ? "Unarchive" : "Archive"}
              </Button>
              <ConfirmButton label="Permanently delete this property? (Super Admin only)" onConfirm={() => exec(() => deleteProperty(id), { onOk: () => router.push("/admin/properties") })}>
                Delete
              </ConfirmButton>
            </>
          )}
        </>
      )}
    />
  );
}

function ConversionHint({ value, unit }: { value: number; unit: AreaUnit }) {
  if (!value || !unit) return null;
  const acres = convertArea(value, unit, "acres");
  return (
    <span className="mr-auto hidden text-xs text-slate-500 md:inline">
      = {acres.toLocaleString("en-PK", { maximumFractionDigits: 3 })} acres · {convertArea(value, unit, "sq_yd").toLocaleString("en-PK", { maximumFractionDigits: 0 })} sq yd · {convertArea(value, unit, "hectares").toLocaleString("en-PK", { maximumFractionDigits: 3 })} ha
    </span>
  );
}

/* ------------------------------ rental ------------------------------ */

export function RentalForm({ id, initial, locations }: { id: string | null; initial: Record<string, unknown>; locations: { id: string; name: string }[] }) {
  const router = useRouter();
  const { exec } = useAction();
  const specs: FieldSpec[] = [
    { name: "title", label: "Rental title", type: "text" },
    { name: "slug", label: "Slug", type: "text" },
    { name: "category", label: "Category", type: "select", options: opt(["industrial", "commercial", "warehouse", "storage-yard", "agricultural"]) },
    { name: "status", label: "Publish status", type: "select", options: STATUS },
    { name: "property_status", label: "Property status", type: "select", options: opt(["available", "reserved", "leased"]) },
    { name: "is_demo", label: "Demonstration listing", type: "toggle" },
    { name: "location_id", label: "Location", type: "select", options: [{ value: "", label: "—" }, ...locations.map((l) => ({ value: l.id, label: l.name }))] },
    { name: "locality", label: "Locality", type: "text" },
    { name: "lat", label: "Latitude", type: "number", step: 0.000001 },
    { name: "lng", label: "Longitude", type: "number", step: 0.000001 },
    { name: "__location", label: "Pick on the map", type: "location", latName: "lat", lngName: "lng", hint: "Search, click or drag the pin — synchronised with latitude/longitude." },
    { name: "area_label", label: "Area (display)", type: "text", hint: "e.g. 2 acres, 24,000 sq ft" },
    { name: "area_sqft", label: "Area in sq ft (for filtering)", type: "number", min: 0 },
    { name: "rent_type", label: "Rent", type: "select", options: [{ value: "amount", label: "Fixed rent" }, { value: "on-request", label: "On request" }] },
    { name: "rent_pkr", label: "Rent (PKR)", type: "number", min: 0, step: 1000 },
    { name: "rent_term", label: "Term", type: "select", options: opt(["monthly", "yearly"]) },
    { name: "deposit", label: "Deposit requirement", type: "text" },
    { name: "available_from", label: "Available from", type: "date" },
    { name: "lease_terms", label: "Lease terms", type: "textarea", rows: 3 },
    { name: "description", label: "Description", type: "textarea", rows: 4 },
    { name: "facilities", label: "Facilities", type: "stringList" },
    { name: "images", label: "Images", type: "mediaList" },
  ];
  return (
    <AutoForm
      initial={initial}
      specs={specs}
      save={(v) => saveRental(id, v)}
      afterSave={(r) => !id && r.ok && r.data && router.replace(`/admin/rentals/${(r.data as { id: string }).id}`)}
      extraActions={() => id && <ConfirmButton label="Archive this rental?" onConfirm={() => exec(() => deleteRental(id), { onOk: () => router.push("/admin/rentals") })}>Archive</ConfirmButton>}
    />
  );
}

/* ------------------------------ land cutting ------------------------------ */

export function LandProjectForm({ id, initial, properties }: { id: string | null; initial: Record<string, unknown>; properties: { id: string; title: string }[] }) {
  const router = useRouter();
  const specs: FieldSpec[] = [
    { name: "name", label: "Project name", type: "text" },
    { name: "slug", label: "Slug", type: "text" },
    { name: "property_id", label: "Assigned property", type: "select", options: [{ value: "", label: "— none —" }, ...properties.map((p) => ({ value: p.id, label: p.title }))] },
    { name: "status", label: "Publish status", type: "select", options: STATUS },
    { name: "provenance", label: "Boundary provenance", type: "select", options: PROVENANCE, hint: "Uploads are never treated as legally verified automatically." },
    { name: "is_demo", label: "Demonstration layout", type: "toggle" },
    { name: "boundary", label: "Outer land boundary", type: "geo" },
    { name: "hc", label: "Default camera", type: "heading" },
    { name: "camera.zoom", label: "Zoom (10–20)", type: "number", min: 10, max: 20, step: 0.1 },
    { name: "camera.pitch", label: "Pitch (0–70°)", type: "number", min: 0, max: 70, step: 1 },
    { name: "camera.bearing", label: "Bearing (−180–180°)", type: "number", min: -180, max: 180, step: 1 },
    { name: "images", label: "Project images", type: "mediaList" },
  ];
  return <AutoForm initial={initial} specs={specs} save={(v) => saveLandProject(id, v)} afterSave={(r) => !id && r.ok && r.data && router.replace(`/admin/land/${(r.data as { id: string }).id}`)} />;
}

type Parcel = Record<string, unknown> & { id: string; plot_number: string; availability: string; area_sqm: number; ring: [number, number][] };

export function ParcelManager({ projectId, parcels, center, docs }: { projectId: string; parcels: Parcel[]; center: [number, number]; docs: { id: string; name: string; created_at: string }[] }) {
  const { pending, exec } = useAction();
  const router = useRouter();
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const parcelSpecs: FieldSpec[] = [
    { name: "plot_number", label: "Plot number", type: "text" },
    { name: "availability", label: "Availability", type: "select", options: opt(["available", "under-offer", "sold"]) },
    { name: "category", label: "Category", type: "select", options: opt(["industrial", "commercial", "agricultural", "investment"]) },
    { name: "dimensions", label: "Dimensions", type: "text", hint: "e.g. 60 m × 120 m" },
    { name: "area_sqm", label: "Area (m²) — leave 0 to calculate from the boundary", type: "number", min: 0 },
    { name: "road_frontage", label: "Road frontage", type: "text" },
    { name: "price_type", label: "Pricing", type: "select", options: [{ value: "asking", label: "Asking price" }, { value: "on-request", label: "On request" }] },
    { name: "price_pkr", label: "Price (PKR)", type: "number", min: 0, step: 1000 },
    { name: "documentation_status", label: "Documentation", type: "select", options: DOCS },
    { name: "ring", label: "Plot boundary", type: "geo", center },
  ];
  const importFile = async (f: File) => {
    try {
      const t = await f.text();
      const feats = /\.kml$/i.test(f.name) || t.includes("<kml") ? parseKML(t) : parseGeoJSON(t);
      if (!feats.length) throw new Error("No polygons found");
      await exec(() => importParcels(projectId, feats));
    } catch (e) {
      setMsg((e as Error).message);
    }
  };
  return (
    <div className="space-y-6">
      <Card
        title={`Plots (${parcels.length})`}
        actions={
          <div className="flex gap-2">
            <label className="inline-flex h-8 cursor-pointer items-center rounded-md border border-slate-300 px-3 text-xs font-medium hover:bg-slate-50">
              Import GeoJSON / KML
              <input type="file" className="hidden" accept=".geojson,.json,.kml" onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} />
            </label>
            <Button size="sm" onClick={() => setEditing({ plot_number: "", availability: "available", category: "investment", price_type: "on-request", documentation_status: "not-provided", ring: null, area_sqm: 0 })}>
              + Add plot
            </Button>
          </div>
        }
      >
        {msg && <p className="mb-3 text-xs text-red-600">{msg}</p>}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2">Plot</th>
                <th>Area</th>
                <th>Availability</th>
                <th></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {parcels.map((p) => (
                <tr key={p.id}>
                  <td className="py-2 font-medium">{p.plot_number}</td>
                  <td className="text-slate-600">{(p.area_sqm / 4046.8564).toFixed(2)} ac</td>
                  <td>
                    <Select
                      aria-label={`Availability of plot ${p.plot_number}`}
                      value={p.availability}
                      disabled={pending}
                      onChange={(e) => exec(() => setParcelAvailability(p.id, e.target.value as "available" | "under-offer" | "sold"))}
                      options={opt(["available", "under-offer", "sold"])}
                      className="h-8 w-36 py-1"
                    />
                  </td>
                  <td className="space-x-2 text-right">
                    <Button size="sm" variant="secondary" onClick={() => setEditing(p)}>
                      Edit
                    </Button>
                    <ConfirmButton label={`Delete plot ${p.plot_number}?`} onConfirm={() => exec(() => deleteParcel(p.id))}>
                      Delete
                    </ConfirmButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!parcels.length && <p className="py-6 text-center text-sm text-slate-500">No plots yet — draw them or import a GeoJSON/KML with one polygon per plot.</p>}
        </div>
      </Card>

      {editing && (
        <Card title={editing.id ? `Edit plot ${String(editing.plot_number)}` : "New plot"} actions={<Button size="sm" variant="ghost" onClick={() => setEditing(null)}>Close</Button>}>
          <ParcelForm key={String(editing.id ?? "new")} projectId={projectId} initial={editing} specs={parcelSpecs} onDone={() => setEditing(null)} />
        </Card>
      )}

      <Card title="Private survey documents" actions={<Badge tone="slate">Never public</Badge>}>
        <ul className="mb-3 divide-y divide-slate-100 text-sm">
          {docs.map((d) => (
            <li key={d.id} className="flex items-center justify-between py-2">
              <span>
                {d.name} <span className="text-xs text-slate-400">{new Date(d.created_at).toLocaleDateString("en-GB")}</span>
              </span>
              <span className="flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => exec(() => landDocumentLink(d.id), { refresh: false, silent: true, onOk: (r) => r.ok && r.data && window.open((r.data as { url: string }).url, "_blank") })}>
                  Download
                </Button>
                <ConfirmButton label={`Delete ${d.name}?`} onConfirm={() => exec(() => deleteLandDocument(d.id))}>
                  Delete
                </ConfirmButton>
              </span>
            </li>
          ))}
          {!docs.length && <li className="py-2 text-slate-500">No documents.</li>}
        </ul>
        <label className="inline-flex h-9 cursor-pointer items-center rounded-md border border-slate-300 px-3 text-xs font-medium hover:bg-slate-50">
          Upload survey document (PDF, image, KML, GeoJSON)
          <input
            type="file"
            className="hidden"
            accept=".pdf,.png,.jpg,.jpeg,.kml,.geojson"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                await uploadPrivateDocument(f, projectId);
                setMsg("");
                router.refresh();
              } catch (err) {
                setMsg((err as Error).message);
              }
            }}
          />
        </label>
      </Card>
    </div>
  );
}

function ParcelForm({ projectId, initial, specs, onDone }: { projectId: string; initial: Record<string, unknown>; specs: FieldSpec[]; onDone: () => void }) {
  const [v, setV] = useState(initial);
  const { pending, exec } = useAction();
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        exec(() => saveParcel(projectId, v), { onOk: onDone });
      }}
    >
      <Fields specs={specs} value={v} onChange={setV} />
      <div className="flex justify-end">
        <Button disabled={pending}>{pending ? "Saving…" : "Save plot"}</Button>
      </div>
    </form>
  );
}

export { GeoEditor };
