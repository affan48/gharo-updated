import { serverPublicConfig } from "@/lib/public-config";
import { requirePage } from "@/lib/admin/auth";
import { Card, PageHeader } from "@/components/admin/ui";
import { GoogleStatusPanel, MapSettingsForm } from "@/components/admin/MapSettingsEditors";
import { parseSettings } from "@/lib/content/schema";

export const metadata = { title: "General Map Settings" };

export default async function MapSettingsAdmin() {
  const { db } = await requirePage("map");
  const row = await db.siteSetting.findUnique({ where: { id: "global" } });
  const s = parseSettings(row?.value ?? {});
  // runtime values (never compiled into the build); only presence is shown, never the key itself
  const cfg = serverPublicConfig();
  const configured = { maps: !!cfg.mapsKey, embed: !!cfg.embedKey, places: !!cfg.placesKey, mapId: !!cfg.mapId };
  return (
    <>
      <PageHeader title="General Map Settings" description="Map provider, default camera and per-page map behaviour. Saved changes apply to the live site immediately." back={{ href: "/admin/map", label: "Regional Connectivity" }} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card>
          <MapSettingsForm initial={{ maps: s.maps }} />
        </Card>
        <Card title="Google Maps integration" className="self-start">
          <GoogleStatusPanel configured={configured} />
        </Card>
      </div>
    </>
  );
}
