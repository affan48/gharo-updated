import { serverPublicConfig } from "@/lib/public-config";
import { requirePage } from "@/lib/admin/auth";
import { Badge, Card, PageHeader } from "@/components/admin/ui";
import { RecoverGoogleButton, ThisBrowserHealth } from "@/components/admin/MapSystemEditors";
import { PROVIDER_LABEL, PROVIDERS, type Provider } from "@/lib/maps/providers";
import { parseSettings } from "@/lib/content/schema";

export const metadata = { title: "API Health & Usage" };
export const dynamic = "force-dynamic";

const KIND_LABEL: Record<string, string> = {
  quota: "Quota exhausted",
  config: "Configuration / key restriction",
  auth: "Authentication failed",
  unsupported: "Device unsupported (no WebGL2)",
  temporary: "Temporarily unavailable",
};

/**
 * Admin -> Maps -> API Health & Usage. Shows what visitors' browsers observed (state changes and local
 * initialisation counts, sent as small non-billable beacons). These are NOT Google's official metrics.
 * No key values are shown; nothing here calls a Google API.
 */
const ago = (hours: number) => new Date(Date.now() - hours * 3600_000);

export default async function MapHealthAdmin() {
  const { db } = await requirePage("map");
  const d1 = ago(24);
  const d7 = ago(7 * 24);
  const [events, loads1, loads7, settingsRow] = await Promise.all([
    db.mapHealthEvent.findMany({ where: { createdAt: { gte: ago(30 * 24) }, kind: { not: "load" } }, orderBy: { createdAt: "desc" }, take: 400 }),
    db.mapHealthEvent.groupBy({ by: ["provider"], where: { kind: "load", createdAt: { gte: d1 } }, _sum: { count: true } }),
    db.mapHealthEvent.groupBy({ by: ["provider"], where: { kind: "load", createdAt: { gte: d7 } }, _sum: { count: true } }),
    db.siteSetting.findUnique({ where: { id: "global" } }),
  ]);
  const epoch = parseSettings(settingsRow?.value ?? {}).maps.recoveryEpoch;
  const sum = (g: typeof loads1, p: Provider) => g.find((x) => x.provider === p)?._sum.count ?? 0;
  const cfg = serverPublicConfig(); // runtime presence only — key values are never shown
  const configured: Record<Provider, boolean | null> = {
    g2d: !!cfg.mapsKey,
    g3d: !!cfg.mapsKey,
    places: !!cfg.placesKey,
    embed: !!cfg.embedKey,
    mlSat: null,
    mlTerrain: null,
  };
  const fmt = (d?: Date) => (d ? d.toLocaleString("en-GB", { timeZone: "Asia/Karachi" }) + " PKT" : "—");
  return (
    <>
      <PageHeader
        title="API Health & Usage"
        description="Map provider status as observed by visitors' browsers, the fallback in use, and local usage counters. When Google is unavailable the site switches once to the open-data map and stays stable; it re-checks only after a cooldown or when you request recovery."
      />
      <Card title="Providers" className="mb-6">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-slate-500">
              <tr>
                <th className="py-2 pr-3">Provider</th>
                <th className="py-2 pr-3">Configured</th>
                <th className="py-2 pr-3">Status (latest report)</th>
                <th className="py-2 pr-3">Last success</th>
                <th className="py-2 pr-3">Last failure &amp; reason</th>
                <th className="py-2 pr-3">Initialisations 24 h / 7 d*</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PROVIDERS.map((p) => {
                const ok = events.find((e) => e.provider === p && e.kind === "ok");
                const bad = events.find((e) => e.provider === p && e.kind !== "ok");
                const retried = !!epoch && !!bad && bad.createdAt.getTime() < epoch && (!ok || ok.createdAt.getTime() < epoch);
                const failing = !!bad && (!ok || bad.createdAt > ok.createdAt);
                const state = !ok && !bad ? "Unknown" : retried ? "Recovering (retry requested)" : failing ? (KIND_LABEL[bad!.kind] ?? bad!.kind) : "Available";
                const tone = state === "Available" ? "green" : state === "Unknown" ? "slate" : state.startsWith("Recovering") ? "blue" : "amber";
                return (
                  <tr key={p}>
                    <td className="py-2 pr-3">{PROVIDER_LABEL[p]}</td>
                    <td className="py-2 pr-3 text-xs">{configured[p] === null ? "open data" : configured[p] ? <Badge tone="green">key set</Badge> : <Badge tone="red">not configured</Badge>}</td>
                    <td className="py-2 pr-3">
                      <Badge tone={tone as "green"}>{state}</Badge>
                      {failing && !retried && (p === "g2d" || p === "g3d") && <span className="ml-1 text-xs text-slate-500">→ Fallback Active</span>}
                    </td>
                    <td className="py-2 pr-3 text-xs">{fmt(ok?.createdAt)}</td>
                    <td className="py-2 pr-3 text-xs">
                      {bad ? (
                        <>
                          {fmt(bad.createdAt)}
                          <br />
                          <span className="text-slate-500">{bad.reason || KIND_LABEL[bad.kind]}</span>
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-2 pr-3 text-xs">
                      {sum(loads1, p)} / {sum(loads7, p)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          * Local counters: map/library initialisations reported by visitors&apos; browsers (batched, best-effort; ad blockers, private mode and closed tabs reduce them). They are not billing or quota figures.
        </p>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Official Google quota metrics">
          <p className="text-sm font-medium">Official quota metrics unavailable.</p>
          <p className="mt-1 text-sm text-slate-600">This website does not hold Google Cloud credentials, so it cannot read official usage or quota. View them in the Google Cloud Console:</p>
          <a href="https://console.cloud.google.com/google/maps-apis/metrics" target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-medium text-amber-700 underline">
            Google Maps Platform → Metrics ↗
          </a>
          <p className="mt-3 text-xs text-slate-500">Quotas and billing are managed only in Google Cloud. Nothing on this page changes them.</p>
        </Card>
        <Card title="Recovery">
          <p className="text-sm text-slate-600">
            After fixing a key restriction, or when a quota has reset, request a controlled recovery: each visitor&apos;s browser clears its fallback state once and makes a single attempt on its next page view. If Google still fails, the fallback returns with a longer cooldown. There is no automatic polling.
          </p>
          <div className="mt-3">
            <RecoverGoogleButton />
          </div>
          {epoch > 0 && <p className="mt-2 text-xs text-slate-500">Last recovery request: {fmt(new Date(epoch))}</p>}
        </Card>
      </div>
      <Card title="This browser" className="mt-6">
        <ThisBrowserHealth />
      </Card>
      <Card title="Recent events (30 days)" className="mt-6">
        <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto text-xs">
          {events.slice(0, 80).map((e) => (
            <li key={String(e.id)} className="flex flex-wrap gap-2 py-1.5">
              <span className="w-44 text-slate-500">{fmt(e.createdAt)}</span>
              <span className="w-20 font-medium">{e.provider}</span>
              <span className="w-28">{e.kind}</span>
              <span className="flex-1 text-slate-600">{e.reason}</span>
            </li>
          ))}
          {!events.length && <li className="py-3 text-slate-500">No events yet.</li>}
        </ul>
      </Card>
    </>
  );
}
