import { requirePage } from "@/lib/admin/auth";
import { Card, PageHeader } from "@/components/admin/ui";
import { GoogleStatusPanel, MapSettingsForm } from "@/components/admin/MapSettingsEditors";
import { parseSettings } from "@/lib/content/schema";

export const metadata = { title: "General Map Settings" };

export default async function MapSettingsAdmin() {
  const { db } = await requirePage("map");
  const row = await db.siteSetting.findUnique({ where: { id: "global" } });
  const s = parseSettings(row?.value ?? {});
  const configured = {
    maps: !!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY,
    embed: !!process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_API_KEY,
    places: !!process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY,
    mapId: !!process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID,
  };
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
