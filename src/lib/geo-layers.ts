/**
 * Regional map layers (routes + zones) shared by the server (DB → /api/geo) and client map components.
 * Static fallback = the OSM-derived JSON shipped with the site (roads, zones, ML-1 railway).
 */
import roadsJson from "@/data/geo/roads.json";
import zonesJson from "@/data/geo/zones.json";
import railJson from "@/data/geo/rail.json";
import n5LinkJson from "@/data/geo/n5-dhabeji-gharo.json";

/** cpec = official CPEC project · existing = operational · supporting = regional context · proposed = planned / developing */
export type LayerCategory = "cpec" | "existing" | "supporting" | "proposed";
export const LAYER_CATEGORIES: LayerCategory[] = ["cpec", "existing", "supporting", "proposed"];
export const LAYER_CATEGORY_LABEL: Record<LayerCategory, string> = {
  cpec: "Official CPEC project",
  existing: "Existing infrastructure",
  supporting: "Regional supporting infrastructure",
  proposed: "Proposed / developing",
};

export interface GeoRoute {
  id: string;
  ref: string;
  name: string;
  status: string;
  category: LayerCategory;
  mode: "road" | "motorway" | "rail";
  summary: string;
  color: string;
  width: number;
  dashed: boolean;
  animated: boolean;
  animMs: number;
  source: string;
  lines: [number, number][][];
}
export interface GeoZone {
  id: string;
  name: string;
  kind: string;
  status: string;
  category: LayerCategory;
  summary: string;
  color: string;
  opacity: number;
  osm: string;
  centroid: [number, number];
  rings: [number, number][][];
}
export interface GeoLayers {
  routes: GeoRoute[];
  zones: GeoZone[];
}

/** Brand palette for map layers (dark navy / muted gold identity). */
export const LAYER_COLORS = {
  gold: "#B9A17C",
  n5: "#F2EFE6",
  motorway: "#A9B6C6",
  cpec: "#C08A5B", // muted copper
  rail: "#8E9AAB",
  proposed: "#C08A5B",
};

/** Resolved line style: explicit admin values win, otherwise category/mode defaults. */
export function routeStyle(r: Pick<GeoRoute, "id" | "ref" | "category" | "mode" | "color" | "width" | "dashed" | "status">) {
  const isN5 = r.ref === "N-5" || r.id === "n5";
  const color =
    r.color ||
    (r.category === "cpec" ? LAYER_COLORS.cpec : r.category === "proposed" ? LAYER_COLORS.proposed : r.mode === "rail" ? LAYER_COLORS.rail : isN5 ? LAYER_COLORS.n5 : LAYER_COLORS.motorway);
  const dashed = r.dashed || r.category === "proposed" || (r.status !== "existing" && r.status !== "");
  const width = r.width && r.width !== 1 ? r.width : r.mode === "rail" ? 0.8 : isN5 ? 1.3 : 1;
  const opacity = isN5 ? 0.55 : r.mode === "rail" ? 0.55 : 0.42;
  return { color, dashed, width, opacity };
}

/**
 * Existing N-5 carriageway between Dhabeji and Gharo (full-resolution OSM geometry, src/data/geo/n5-dhabeji-gharo.json).
 * Drawn on (animated) in the Industrial and CPEC chapters: it is the verified road connection between the Dhabeji SEZ
 * area (N-5 access 0.5 km per SEZMC) and Gharo, where the BYD–Mega Motor NEV plant is under construction (STZA).
 * The plant's own access road is not drawn — its site and access road are not published.
 */
export const N5_INDUSTRIAL_LINK: GeoRoute = {
  id: "n5-dhabeji-gharo",
  ref: "N-5",
  name: "N-5 · Dhabeji – Gharo industrial link",
  status: "existing",
  category: "existing",
  mode: "road",
  summary: `Existing N-5 National Highway between Dhabeji and Gharo (≈ ${n5LinkJson.km} km, OpenStreetMap). Connects the Dhabeji SEZ area (N-5 access 0.5 km, SEZMC) with Gharo, where the BYD–Mega Motor NEV plant is under construction (STZA). The plant's access road is not shown: its exact site is not published.`,
  color: "#EED6A6",
  width: 4,
  dashed: false,
  animated: true,
  animMs: 2400,
  source: n5LinkJson.source,
  lines: [n5LinkJson.line as [number, number][]],
};

export const staticLayers = (): GeoLayers => ({
  routes: [
    ...roadsJson.roads.map(
      (r): GeoRoute => ({
        id: r.id,
        ref: r.ref,
        name: r.name,
        status: "existing",
        category: r.id === "m9" ? "supporting" : "existing",
        mode: r.id === "m9" ? "motorway" : "road",
        summary: "",
        color: "",
        width: 1,
        dashed: false,
        animated: false,
        animMs: 2500,
        source: r.source,
        lines: r.lines as [number, number][][],
      })
    ),
    {
      id: "ml1",
      ref: "ML-1",
      name: "ML-1 Main Line (Karachi–Kotri section)",
      status: "existing",
      category: "existing",
      mode: "rail",
      summary: "Existing Pakistan Railways main line through Bin Qasim, Gharo, Dhabeji and Jhimpir. Its upgrade (ML-1) is a proposed CPEC project; the line shown is the existing alignment.",
      color: "",
      width: 1,
      dashed: false,
      animated: true,
      animMs: 2600,
      source: "https://www.openstreetmap.org/ (railway=rail, usage=main)",
      lines: railJson.lines as [number, number][][],
    },
    N5_INDUSTRIAL_LINK,
  ],
  zones: zonesJson.zones.map(
    (z): GeoZone => ({
      id: z.id,
      name: z.name,
      kind: z.kind,
      status: "existing",
      category: z.id === "port-qasim-coal-power" ? "cpec" : "existing",
      summary: "",
      color: "",
      opacity: 0.12,
      osm: z.osm,
      centroid: z.centroid as [number, number],
      rings: z.rings as [number, number][][],
    })
  ),
});

const asCat = (v: unknown): LayerCategory => (LAYER_CATEGORIES.includes(v as LayerCategory) ? (v as LayerCategory) : "existing");
const asMode = (v: unknown): GeoRoute["mode"] => (v === "rail" || v === "motorway" ? v : "road");

/** DB rows → layers (server). */
export function layersFromRows(
  routes: { id: string; ref: string; name: string; infraStatus: string; category: string; mode: string; summary: string; color: string; width: number; dashed: boolean; animated: boolean; animMs: number; sourceUrl: string; lines: unknown }[],
  zones: { id: string; name: string; kind: string; infraStatus: string; category: string; summary: string; color: string; opacity: number; sourceUrl: string; centroid: unknown; rings: unknown }[]
): GeoLayers {
  return {
    routes: routes.map((x) => ({
      id: x.id,
      ref: x.ref,
      name: x.name,
      status: x.infraStatus,
      category: asCat(x.category),
      mode: asMode(x.mode),
      summary: x.summary,
      color: x.color,
      width: x.width,
      dashed: x.dashed,
      animated: x.animated,
      animMs: x.animMs,
      source: x.sourceUrl,
      lines: x.lines as [number, number][][],
    })),
    zones: zones.map((x) => ({
      id: x.id,
      name: x.name,
      kind: x.kind,
      status: x.infraStatus,
      category: asCat(x.category),
      summary: x.summary,
      color: x.color,
      opacity: x.opacity,
      osm: x.sourceUrl,
      centroid: (x.centroid as [number, number] | null) ?? [0, 0],
      rings: x.rings as [number, number][][],
    })),
  };
}
