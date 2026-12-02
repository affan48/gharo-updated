import { requirePage } from "@/lib/admin/auth";
import { rows } from "@/lib/rows";
import { Card, PageHeader } from "@/components/admin/ui";
import { ChaptersEditor } from "@/components/admin/MapEditors";

export const metadata = { title: "Connectivity chapters" };

export default async function ChaptersAdmin() {
  const { db } = await requirePage("map");
  const [chapters, locs, routes, zones] = await Promise.all([
    db.connectivityChapter.findMany({ orderBy: { position: "asc" } }),
    db.mapLocation.findMany({ select: { id: true }, orderBy: { priority: "asc" } }),
    db.mapRoute.findMany({ select: { id: true }, orderBy: { id: "asc" } }),
    db.mapZone.findMany({ select: { id: true }, orderBy: { id: "asc" } }),
  ]);
  const initial = rows(chapters).map((c) => ({ ...c, focus_location_id: c.focus_location_id ?? "", subtitle: c.subtitle ?? "", routes: Array.isArray(c.routes) ? c.routes : [], zones: Array.isArray(c.zones) ? c.zones : [] }));
  return (
    <>
      <PageHeader
        title="Connectivity chapters"
        description="The homepage's scroll-driven Gharo story. Camera target, distance (zoom), tilt, rotation (heading), transition duration, visible labels, emphasised routes and zones are editable within safe limits. Numbering follows the order. Saving publishes immediately — use Preview to check."
        back={{ href: "/admin/map", label: "Regional Connectivity" }}
        actions={
          <a href="/#connectivity" target="_blank" className="h-10 rounded-md border border-slate-300 bg-white px-4 text-sm font-medium leading-10 hover:bg-slate-50">
            Preview on homepage ↗
          </a>
        }
      />
      <Card>
        <ChaptersEditor initial={initial} locationIds={locs.map((l) => l.id)} routeIds={routes.map((r) => r.id)} zoneIds={zones.map((z) => z.id)} />
      </Card>
    </>
  );
}
