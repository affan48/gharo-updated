import Link from "next/link";
import { requirePage } from "@/lib/admin/auth";
import { rows } from "@/lib/rows";
import { Badge, Card, LinkButton, PageHeader, Table } from "@/components/admin/ui";
import { statusTone } from "@/components/admin/tone";
import { PrimaryPicker } from "@/components/admin/MapEditors";
import { RegionalMapSettingsForm } from "@/components/admin/MapSystemEditors";
import { parseSettings } from "@/lib/content/schema";

export const metadata = { title: "Regional Connectivity" };

export default async function MapAdmin() {
  const { db } = await requirePage("map");
  const [locRows, chapters, routes, zones, chapterRows, settingsRow] = await Promise.all([
    db.mapLocation.findMany({
      orderBy: [{ priority: "asc" }, { name: "asc" }],
      select: { id: true, name: true, kind: true, infraStatus: true, precision: true, status: true, visible: true, isPrimary: true, priority: true, verifiedOn: true, areaValue: true },
    }),
    db.connectivityChapter.count(),
    db.mapRoute.count(),
    db.mapZone.count(),
    db.connectivityChapter.findMany({ where: { status: "published" }, orderBy: { position: "asc" }, select: { title: true } }),
    db.siteSetting.findUnique({ where: { id: "global" } }),
  ]);
  const regionalMap = parseSettings(settingsRow?.value ?? {}).regionalMap;
  const locs = rows(locRows);
  const primary = locs.find((l) => l.is_primary)?.id ?? "gharo";
  return (
    <>
      <PageHeader
        title="Regional Connectivity"
        description="The homepage's cinematic connectivity map: locations, information panels, routes, zones (including verified CPEC layers) and the scroll-driven chapters. Gharo is the default primary focus."
        actions={
          <>
            <LinkButton href="/admin/map/settings">General Map Settings</LinkButton>
            <LinkButton href="/admin/map/chapters">Connectivity chapters ({chapters ?? 0})</LinkButton>
            <LinkButton href="/admin/map/layers">Routes ({routes ?? 0}) & zones ({zones ?? 0})</LinkButton>
            <LinkButton href="/admin/map/locations/new" variant="primary">+ New location</LinkButton>
          </>
        }
      />
      <Card title="Primary map focus" className="mb-6">
        <PrimaryPicker locations={locs.map((l) => ({ id: l.id, name: l.name }))} current={primary} />
      </Card>
      <Card title="Regional map display" className="mb-6">
        <RegionalMapSettingsForm
          initial={{ regionalMap: { ...regionalMap, defaultChapter: String(regionalMap.defaultChapter) } }}
          chapters={chapterRows.map((c, i) => ({ value: String(i + 1), label: `${String(i + 1).padStart(2, "0")} — ${c.title}` }))}
        />
      </Card>
      <Table head={["Location", "Category", "Status", "Precision", "Verified", "Published", ""]}>
        {locs.map((l) => (
          <tr key={l.id}>
            <td className="px-4 py-2.5 font-medium">
              {l.name} {l.is_primary && <Badge tone="amber">Primary</Badge>} {l.area_value != null && <Badge tone="blue">Area</Badge>}
            </td>
            <td className="px-4 py-2.5 text-xs">{l.kind}</td>
            <td className="px-4 py-2.5 text-xs">{l.infra_status}</td>
            <td className="px-4 py-2.5 text-xs">{l.precision}</td>
            <td className="px-4 py-2.5 text-xs">{l.verified_on ?? <span className="text-red-600">not set</span>}</td>
            <td className="px-4 py-2.5">
              <Badge tone={statusTone(l.status)}>{l.status}</Badge> {!l.visible && <Badge>hidden</Badge>}
            </td>
            <td className="px-4 py-2.5 text-right">
              <Link href={`/admin/map/locations/${l.id}`} className="font-medium hover:underline">
                Edit →
              </Link>
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
