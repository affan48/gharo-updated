import { notFound } from "next/navigation";
import { requirePage } from "@/lib/admin/auth";
import { row } from "@/lib/rows";
import { Card, PageHeader } from "@/components/admin/ui";
import { LocationForm } from "@/components/admin/MapEditors";
import { PropertyMapLazy } from "@/components/map/LazyMaps";

export const metadata = { title: "Edit location" };

export default async function EditLocation({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db } = await requirePage("map");
  let initial: Record<string, unknown> = {
    id: "", name: "", short: "", kind: "town", lat: 24.74, lng: 67.58, precision: "exact", infra_status: "existing", summary: "", facts: [], infrastructure: [],
    image_url: "", area_value: null, area_unit: "", area_scope: "", area_source_name: "", area_source_url: "", road_distance_km: null, road_distance_note: "",
    source_name: "OpenStreetMap", source_url: "", sources: [], verified_on: new Date().toISOString().slice(0, 10), marker_color: "", marker_size: "md", priority: 5,
    visible: true, featured: false, status: "draft", boundary: null, category: "existing", heading: "", significance: "", relation: "",
  };
  let isPrimary = false;
  if (id !== "new") {
    if (!/^[a-z0-9-]{1,80}$/.test(id)) notFound();
    const found = await db.mapLocation.findUnique({ where: { id } });
    if (!found) notFound();
    const data = row(found);
    isPrimary = data.is_primary;
    initial = {
      ...initial,
      ...data,
      area_value: data.area_value === null ? null : Number(data.area_value),
      road_distance_km: data.road_distance_km === null ? null : Number(data.road_distance_km),
      area_unit: data.area_unit ?? "",
      area_scope: data.area_scope ?? "",
      area_source_name: data.area_source_name ?? "",
      area_source_url: data.area_source_url ?? "",
      verified_on: data.verified_on ?? "",
      boundary: data.boundary ?? null,
    };
  }
  return (
    <>
      <PageHeader title={id === "new" ? "New location" : String(initial.name)} description={isPrimary ? "This is the primary map focus." : undefined} back={{ href: "/admin/map", label: "Regional Connectivity" }} />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <Card>
          <LocationForm isNew={id === "new"} initial={initial} isPrimary={isPrimary} />
        </Card>
        {id !== "new" && (
          <Card title="Geographical preview" className="self-start">
            <PropertyMapLazy lng={Number(initial.lng)} lat={Number(initial.lat)} zoom={11} label={String(initial.short || initial.name)} className="h-72" />
            <p className="mt-2 text-xs text-slate-500">Saved position. Save the form to refresh.</p>
          </Card>
        )}
      </div>
    </>
  );
}
