import { requirePage } from "@/lib/admin/auth";
import { Card, LinkButton, PageHeader } from "@/components/admin/ui";
import { ExplorerPropertyTable, LandExplorerSettingsForm, type ExplorerRow } from "@/components/admin/MapSystemEditors";
import { parseSettings } from "@/lib/content/schema";

export const metadata = { title: "Land Explorer" };

const validLL = (lat: number, lng: number) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);

/** Admin → Maps → Land Explorer. Property records stay the single source of truth; this page only manages map display. */
export default async function LandExplorerAdmin() {
  const { db } = await requirePage("map");
  const [props, settingsRow, locs] = await Promise.all([
    db.property.findMany({
      where: { deletedAt: null },
      orderBy: [{ explorerFeatured: "desc" }, { explorerOrder: "asc" }, { title: "asc" }],
      select: { id: true, title: true, slug: true, propertyCode: true, categoryId: true, status: true, availability: true, locationId: true, locality: true, lat: true, lng: true, boundary: true, boundaryProvenance: true, isDemo: true, showOnExplorer: true, explorerFeatured: true, explorerOrder: true },
    }),
    db.siteSetting.findUnique({ where: { id: "global" } }),
    db.mapLocation.findMany({ select: { id: true, name: true } }),
  ]);
  const locName = new Map(locs.map((l) => [l.id, l.name]));
  const s = parseSettings(settingsRow?.value ?? {});
  const rows: ExplorerRow[] = props.map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    code: p.propertyCode ?? "",
    category: p.categoryId,
    status: p.status,
    availability: p.availability,
    location: (p.locationId && locName.get(p.locationId)) || p.locality,
    validCoords: validLL(Number(p.lat), Number(p.lng)),
    boundary: Array.isArray(p.boundary) && p.boundary.length > 3 ? (p.boundaryProvenance === "survey-provided" || p.boundaryProvenance === "independently-verified" ? "verified" : "approximate") : "none",
    isDemo: p.isDemo,
    onExplorer: p.showOnExplorer,
    featured: p.explorerFeatured,
    order: p.explorerOrder,
  }));
  return (
    <>
      <PageHeader
        title="Land Explorer"
        description="The homepage Interactive Land Explorer shows every published property that is switched on here, at its saved coordinates, with its saved boundary when one exists. Changes are live immediately (cache revalidation — no redeploy)."
        actions={<LinkButton href="/admin/properties/new" variant="primary">+ Add property</LinkButton>}
      />
      <Card title="Properties on the map" className="mb-6">
        <ExplorerPropertyTable rows={rows} />
      </Card>
      <Card title="Explorer settings">
        <LandExplorerSettingsForm initial={{ landExplorer: s.landExplorer }} properties={props.filter((p) => p.status === "published").map((p) => ({ value: p.id, label: p.title }))} />
      </Card>
    </>
  );
}
