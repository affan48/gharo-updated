import { notFound } from "next/navigation";
import { requirePage } from "@/lib/admin/auth";
import { row } from "@/lib/rows";
import { Card, PageHeader } from "@/components/admin/ui";
import { PropertyForm } from "@/components/admin/ListingEditors";

export const metadata = { title: "Edit property" };

export default async function EditProperty({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db } = await requirePage("properties");
  if (id !== "new" && !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const locations = await db.mapLocation.findMany({ select: { id: true, name: true }, orderBy: [{ priority: "asc" }, { name: "asc" }] });
  let initial: Record<string, unknown> = {
    title: "", slug: "", property_code: "", category: "industrial", status: "draft", availability: "available", featured: false, is_demo: false,
    area_value: 1, area_unit: "acres", price_type: "on-request", price_pkr: null, location_id: "gharo", locality: "Gharo, District Thatta",
    address: "", lat: 24.7409, lng: 67.581, road_access: "", nearby_location_ids: [], boundary: null, boundary_provenance: "illustrative",
    summary: "", description: "", highlights: [], amenities: [], featured_image: "", gallery: [], video_url: "",
    documentation_status: "not-provided", documentation_note: "", seo: { title: "", description: "", ogImage: "", noindex: false },
    deh: "", district: "Thatta", show_on_explorer: true, show_on_listings: true, show_on_location_map: true, explorer_featured: false, explorer_order: 0,
    show_marker: true, show_boundary: true, show_label: true, enable_subdivision: false, map_camera: { range: null, tilt: null, heading: null },
  };
  if (id !== "new") {
    const found = await db.property.findFirst({ where: { id, deletedAt: null }, include: { images: { orderBy: { position: "asc" } } } });
    if (!found) notFound();
    const p = row(found);
    const seo = await db.seoMetadata.findUnique({ where: { entityType_entityKey: { entityType: "property", entityKey: found.slug } } });
    const { images: property_images, category_id, ...rest } = p;
    initial = {
      ...initial,
      ...rest,
      property_code: rest.property_code ?? "",
      location_id: rest.location_id ?? "",
      price_pkr: rest.price_pkr === null ? null : Number(rest.price_pkr),
      area_value: Number(rest.area_value),
      category: category_id,
      boundary: rest.boundary ?? null,
      address: rest.address ?? "",
      map_camera: { range: null, tilt: null, heading: null, ...((rest.map_camera as object | null) ?? {}) },
      gallery: (property_images as { url: string; alt: string }[]).map((i) => ({ url: i.url, alt: i.alt ?? "" })),
      seo: { title: seo?.title ?? "", description: seo?.description ?? "", ogImage: seo?.ogImage ?? "", noindex: !!seo?.noindex },
    };
  }
  return (
    <>
      <PageHeader title={id === "new" ? "New property" : String(initial.title)} back={{ href: "/admin/properties", label: "Properties" }} />
      <Card>
        <PropertyForm id={id === "new" ? null : id} initial={initial} locations={locations} />
      </Card>
    </>
  );
}
