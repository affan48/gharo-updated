import { requirePage } from "@/lib/admin/auth";
import { rows } from "@/lib/rows";
import { Card, PageHeader } from "@/components/admin/ui";
import { LayerTable } from "@/components/admin/MapEditors";

export const metadata = { title: "Routes & zones" };

export default async function LayersAdmin() {
  const { db } = await requirePage("map");
  const [routes, zones] = await Promise.all([
    db.mapRoute
      .findMany({ orderBy: { name: "asc" }, select: { id: true, ref: true, name: true, infraStatus: true, sourceUrl: true, visible: true, status: true, category: true, mode: true, summary: true, color: true, width: true, dashed: true, animated: true, animMs: true, lines: true } })
      .then(rows),
    db.mapZone
      .findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, kind: true, infraStatus: true, sourceUrl: true, visible: true, status: true, category: true, summary: true, color: true, opacity: true, verifiedOn: true, rings: true } })
      .then(rows),
  ]);
  return (
    <>
      <PageHeader
        title="Routes & zones"
        description="Highways, motorway, railway and CPEC routes; industrial, port, energy, wind and agricultural zones. Draw on the map, drag/insert/remove vertices, or import GeoJSON. Existing infrastructure renders solid; planned, proposed or under-construction layers render dashed and need an official source. Never draw a route that has not been officially published."
        back={{ href: "/admin/map", label: "Regional Connectivity" }}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Routes">
          <LayerTable kind="route" layers={routes as never} />
        </Card>
        <Card title="Zones">
          <LayerTable kind="zone" layers={zones as never} />
        </Card>
      </div>
    </>
  );
}
