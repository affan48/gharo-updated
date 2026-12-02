"use client";
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { AutoForm, Badge, Button, Input, Select, useAction, type FieldSpec } from "./ui";
import { recoverGoogleMaps, saveLandExplorerSettings, saveRegionalMapSettings } from "@/app/admin/actions/content";
import { setPropertyMapFlags, setPropertyStatus } from "@/app/admin/actions/listings";
import { PROVIDER_LABEL, PROVIDERS, STATE_LABEL, snapshot, useMapHealth } from "@/lib/maps/health";

/* ------------------------------ Regional Connectivity → settings ------------------------------ */

export function RegionalMapSettingsForm({ initial, chapters }: { initial: Record<string, unknown>; chapters: { value: string; label: string }[] }) {
  const specs: FieldSpec[] = [
    { name: "regionalMap.visible", label: "Show the Regional Connectivity map on the homepage", type: "toggle" },
    { name: "regionalMap.legend", label: "Show legend", type: "toggle" },
    { name: "regionalMap.markers", label: "Show location markers", type: "toggle" },
    { name: "regionalMap.routes", label: "Show routes", type: "toggle" },
    { name: "regionalMap.zones", label: "Show zones", type: "toggle" },
    { name: "regionalMap.cpecLayer", label: "Show CPEC / proposed layers", type: "toggle", hint: "Hides layers categorised as CPEC or proposed (locations remain if listed in a chapter)." },
    { name: "regionalMap.speed", label: "Route animation speed (0.25–3×)", type: "number", min: 0.25, max: 3, step: 0.05 },
    { name: "regionalMap.defaultChapter", label: "Default chapter (reduced motion & interactive Reset)", type: "select", options: [{ value: "0", label: "Last chapter (default)" }, ...chapters] },
  ];
  return <AutoForm initial={initial} specs={specs} save={(v) => saveRegionalMapSettings({ regionalMap: { ...(v.regionalMap as object), defaultChapter: Number((v.regionalMap as { defaultChapter: unknown }).defaultChapter) } })} submitLabel="Save settings" />;
}

/* ------------------------------ Land Explorer ------------------------------ */

export function LandExplorerSettingsForm({ initial, properties }: { initial: Record<string, unknown>; properties: { value: string; label: string }[] }) {
  const specs: FieldSpec[] = [
    { name: "h0", label: "Section", type: "heading", hint: "The heading and description are edited in Content → Sections Manager → Home → “Interactive land explorer”." },
    { name: "landExplorer.visible", label: "Show the explorer map", type: "toggle" },
    { name: "landExplorer.mode", label: "Default mode", type: "select", options: [{ value: "3d", label: "3D (Google 3D, open-data terrain fallback)" }, { value: "hybrid", label: "Hybrid" }, { value: "satellite", label: "Satellite" }, { value: "roadmap", label: "Street" }] },
    { name: "h1", label: "Opening (regional) camera", type: "heading", hint: "Where the explorer starts before it reveals and frames the properties." },
    { name: "landExplorer.lat", label: "Centre latitude", type: "number", min: -90, max: 90, step: 0.0001 },
    { name: "landExplorer.lng", label: "Centre longitude", type: "number", min: -180, max: 180, step: 0.0001 },
    { name: "landExplorer.zoom", label: "2D zoom (3–21)", type: "number", min: 3, max: 21, step: 0.5 },
    { name: "landExplorer.range", label: "3D range (metres)", type: "number", min: 200, max: 500000, step: 100 },
    { name: "landExplorer.tilt", label: "3D tilt (0–80°)", type: "number", min: 0, max: 80, step: 1 },
    { name: "landExplorer.heading", label: "3D heading (°)", type: "number", min: -360, max: 360, step: 1 },
    { name: "h2", label: "Behaviour", type: "heading" },
    { name: "landExplorer.featuredId", label: "Open this property after the intro", type: "select", options: [{ value: "", label: "None — show the overview" }, ...properties] },
    { name: "landExplorer.autoFit", label: "Auto-fit the camera to all properties", type: "toggle" },
    { name: "landExplorer.flyMs", label: "Selection / fly animation (ms)", type: "number", min: 0, max: 15000, step: 100 },
    { name: "landExplorer.cluster", label: "Cluster nearby markers", type: "toggle" },
    { name: "landExplorer.markerStyle", label: "Marker style", type: "select", options: [{ value: "pin", label: "Dot (label on hover / selection)" }, { value: "label", label: "Dot + always-visible label" }, { value: "dot", label: "Dot only" }] },
    { name: "h3", label: "Boundaries", type: "heading" },
    { name: "landExplorer.showBoundaries", label: "Show boundaries by default", type: "toggle" },
    { name: "landExplorer.boundaryColor", label: "Boundary colour", type: "color" },
    { name: "landExplorer.boundaryOpacity", label: "Boundary fill opacity (0–0.8)", type: "number", min: 0, max: 0.8, step: 0.02 },
    { name: "h4", label: "Panel & lists", type: "heading" },
    { name: "landExplorer.showFilters", label: "Show filters", type: "toggle" },
    { name: "landExplorer.showList", label: "Show the property cards under the map", type: "toggle" },
    { name: "landExplorer.showPrice", label: "Show price in the information panel", type: "toggle" },
    { name: "landExplorer.showDocuments", label: "Show documentation status in the panel", type: "toggle" },
  ];
  return <AutoForm initial={initial} specs={specs} save={(v) => saveLandExplorerSettings({ landExplorer: v.landExplorer as Record<string, unknown> })} submitLabel="Save explorer settings" />;
}

export type ExplorerRow = {
  id: string;
  title: string;
  slug: string;
  code: string;
  category: string;
  status: string;
  availability: string;
  location: string;
  validCoords: boolean;
  boundary: "verified" | "approximate" | "none";
  isDemo: boolean;
  onExplorer: boolean;
  featured: boolean;
  order: number;
};

export function ExplorerPropertyTable({ rows }: { rows: ExplorerRow[] }) {
  const { pending, exec } = useAction();
  const [q, setQ] = useState("");
  const [f, setF] = useState<"all" | "on" | "off" | "draft" | "nocoords">("all");
  const [orders, setOrders] = useState<Record<string, string>>({});
  const list = useMemo(
    () =>
      rows.filter(
        (r) =>
          (!q || `${r.title} ${r.code} ${r.location} ${r.slug}`.toLowerCase().includes(q.toLowerCase())) &&
          (f === "all" || (f === "on" && r.onExplorer && r.status === "published") || (f === "off" && !r.onExplorer) || (f === "draft" && r.status !== "published") || (f === "nocoords" && !r.validCoords))
      ),
    [rows, q, f]
  );
  const live = rows.filter((r) => r.onExplorer && r.status === "published" && r.validCoords).length;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <Input aria-label="Search properties" placeholder="Search by name, reference or location…" value={q} onChange={(e) => setQ(e.target.value)} className="w-72" />
        <Select
          aria-label="Filter"
          value={f}
          onChange={(e) => setF(e.target.value as typeof f)}
          options={[
            { value: "all", label: `All properties (${rows.length})` },
            { value: "on", label: `Live on the explorer (${live})` },
            { value: "off", label: "Removed from the map" },
            { value: "draft", label: "Not published" },
            { value: "nocoords", label: "Missing coordinates" },
          ]}
          className="w-60"
        />
        <a href="/#land-explorer" target="_blank" className="ml-auto h-10 rounded-md border border-slate-300 bg-white px-4 text-sm font-medium leading-10 hover:bg-slate-50">
          Preview on homepage ↗
        </a>
      </div>
      <div className="overflow-x-auto rounded-md border border-slate-200">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500">
            <tr>
              <th className="px-3 py-2">Property</th>
              <th className="px-3 py-2">Published</th>
              <th className="px-3 py-2">Map data</th>
              <th className="px-3 py-2">On explorer</th>
              <th className="px-3 py-2">Featured</th>
              <th className="px-3 py-2">Order</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((r) => (
              <tr key={r.id}>
                <td className="px-3 py-2">
                  <p className="font-medium">
                    {r.title} {r.isDemo && <Badge tone="amber">demo</Badge>}
                  </p>
                  <p className="text-xs text-slate-500">
                    {r.code || r.slug} · {r.category} · {r.location || "—"} · {r.availability}
                  </p>
                </td>
                <td className="px-3 py-2">
                  <Button size="sm" variant="secondary" disabled={pending} onClick={() => exec(() => setPropertyStatus(r.id, r.status === "published" ? "draft" : "published"))}>
                    {r.status === "published" ? "Published · unpublish" : `${r.status} · publish`}
                  </Button>
                </td>
                <td className="px-3 py-2 text-xs">
                  {r.validCoords ? <Badge tone="green">coordinates</Badge> : <Badge tone="red">no coordinates</Badge>}{" "}
                  {r.boundary === "verified" ? <Badge tone="green">verified boundary</Badge> : r.boundary === "approximate" ? <Badge tone="amber">approx. boundary</Badge> : <Badge>marker only</Badge>}
                </td>
                <td className="px-3 py-2">
                  <label className="inline-flex items-center gap-2 text-xs">
                    <input type="checkbox" checked={r.onExplorer} disabled={pending} onChange={(e) => exec(() => setPropertyMapFlags(r.id, { show_on_explorer: e.target.checked }))} />
                    {r.onExplorer ? "Shown" : "Hidden"}
                  </label>
                </td>
                <td className="px-3 py-2">
                  <input type="checkbox" aria-label={`Feature ${r.title}`} checked={r.featured} disabled={pending} onChange={(e) => exec(() => setPropertyMapFlags(r.id, { explorer_featured: e.target.checked }))} />
                </td>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={0}
                      max={9999}
                      aria-label={`Display order for ${r.title}`}
                      value={orders[r.id] ?? String(r.order)}
                      onChange={(e) => setOrders((o) => ({ ...o, [r.id]: e.target.value }))}
                      className="h-8 w-16 rounded border border-slate-300 px-2 text-xs"
                    />
                    {orders[r.id] !== undefined && orders[r.id] !== String(r.order) && (
                      <Button size="sm" variant="ghost" disabled={pending} onClick={() => exec(() => setPropertyMapFlags(r.id, { explorer_order: Number(orders[r.id]) }))}>
                        Save
                      </Button>
                    )}
                  </div>
                </td>
                <td className="px-3 py-2 text-right text-xs">
                  <Link href={`/admin/properties/${r.id}`} className="font-medium hover:underline">
                    Edit map & location →
                  </Link>
                </td>
              </tr>
            ))}
            {!list.length && (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-sm text-slate-500">
                  No properties match.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500">
        Properties appear on the explorer when they are <b>published</b>, <b>shown</b> and have valid coordinates. With none, visitors see “New land opportunities coming soon.” with an enquiry button. Add a property in{" "}
        <Link href="/admin/properties/new" className="underline">
          Listings → Properties
        </Link>
        .
      </p>
    </div>
  );
}

/* ------------------------------ API Health ------------------------------ */

export function RecoverGoogleButton() {
  const { pending, exec } = useAction();
  return (
    <Button disabled={pending} onClick={() => exec(() => recoverGoogleMaps())}>
      Retry Google now (controlled recovery)
    </Button>
  );
}

/** This browser's own health record (localStorage) — useful while testing; never sent with secrets. */
const noopSubscribe = () => () => {};
export function ThisBrowserHealth() {
  useMapHealth(); // re-render on changes
  // browser-only state (localStorage): render after hydration so server and client markup match
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  if (!mounted) return <p className="text-xs text-slate-500">Reading this browser&apos;s map state…</p>;
  const snap = snapshot();
  const fmt = (t?: number) => (t ? new Date(t).toLocaleString() : "—");
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead className="text-left text-slate-500">
          <tr>
            <th className="py-1 pr-3">Provider</th>
            <th className="py-1 pr-3">State</th>
            <th className="py-1 pr-3">Reason</th>
            <th className="py-1 pr-3">Next check</th>
            <th className="py-1 pr-3">Initialisations</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {PROVIDERS.map((p) => {
            const h = snap.providers[p];
            return (
              <tr key={p}>
                <td className="py-1.5 pr-3">{PROVIDER_LABEL[p]}</td>
                <td className="py-1.5 pr-3">
                  <Badge tone={h.state === "available" ? "green" : h.state === "unknown" ? undefined : "amber"}>{STATE_LABEL[h.state]}</Badge>
                </td>
                <td className="py-1.5 pr-3 text-slate-600">{h.reason ?? "—"}</td>
                <td className="py-1.5 pr-3">{h.until ? fmt(h.until) : "—"}</td>
                <td className="py-1.5 pr-3">{snap.counts[p] ?? 0}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-2 text-[11px] text-slate-500">Counted in this browser since {new Date(snap.since).toLocaleString()} (not yet sent to the server).</p>
    </div>
  );
}
