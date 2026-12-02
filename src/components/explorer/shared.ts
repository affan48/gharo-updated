"use client";
import type { SiteSettings } from "@/lib/content/schema";
import { boundsExtentM, itemsBounds, ringCentroid, type ExplorerItem, type LngLat } from "@/lib/explorer";

export type ExplorerSettings = SiteSettings["landExplorer"];
export type ExplorerMode = "3d" | "hybrid" | "satellite" | "roadmap" | "architectural";

/** Camera state shared by every renderer, so switching provider/mode keeps the view. */
export interface View {
  lat: number;
  lng: number;
  zoom: number;
  heading: number;
  tilt: number;
}
export type Cmd = { seq: number; type: "fit" | "focus" | "region" | "reset" | "zoomIn" | "zoomOut" | "top" | "boundary"; id?: string };

export interface RendererProps {
  items: ExplorerItem[];
  selected: ExplorerItem | null;
  onSelect: (id: string | null) => void;
  mode: ExplorerMode;
  showBoundaries: boolean;
  cfg: ExplorerSettings;
  view: React.RefObject<View | null>;
  cmd: Cmd;
  /** first renderer of the page: play the intro (regional view → gradual reveal → fit) */
  intro: boolean;
  reduced: boolean;
  mobile: boolean;
  /** renderer could not start / broke — the shell picks the next provider (once) */
  onFail: (reason: string) => void;
  /** intro finished or skipped — markers fully revealed */
  onReady: () => void;
  routes: { id: string; lines: LngLat[][]; color: string; dashed: boolean }[];
}

/* ------------------------------ camera maths ------------------------------ */

const mpp = (zoom: number, lat: number) => (156_543.033_92 * Math.cos((lat * Math.PI) / 180)) / 2 ** zoom;
/** Google 3D camera range (m) equivalent to a 2D zoom level (approximate, ~700 px tall viewport). */
export const zoomToRange = (zoom: number, lat: number) => mpp(zoom, lat) * 1100;
export const rangeToZoom = (range: number, lat: number) => Math.log2((156_543.033_92 * Math.cos((lat * Math.PI) / 180) * 1100) / Math.max(50, range));

/** Camera that frames a set of items (or one property). */
export function frameFor(items: ExplorerItem[], mobile: boolean): View | null {
  const b = itemsBounds(items);
  if (!b) return null;
  const lat = (b[0][1] + b[1][1]) / 2, lng = (b[0][0] + b[1][0]) / 2;
  const ext = Math.max(items.length === 1 ? 260 : 900, boundsExtentM(b));
  const zoom = Math.min(17, Math.max(7, Math.log2((156_543 * Math.cos((lat * Math.PI) / 180) * (mobile ? 320 : 640)) / (ext * 1.35))));
  return { lat, lng, zoom, heading: 0, tilt: 0 };
}

/** Camera focused on one property: its saved camera override, else framed on its boundary / marker. */
export function focusFor(it: ExplorerItem, mobile: boolean, tilt = 50): View {
  const f = frameFor([it], mobile)!;
  const c = it.camera ?? {};
  const center = it.boundary ? ringCentroid(it.boundary) : ([it.lng, it.lat] as LngLat);
  return {
    lat: center[1],
    lng: center[0],
    zoom: c.zoom ?? (c.range ? rangeToZoom(c.range, center[1]) : Math.min(17.5, f.zoom)),
    heading: c.heading ?? 0,
    tilt: c.tilt ?? tilt,
  };
}

/* ------------------------------ clustering ------------------------------ */

export interface Cluster {
  key: string;
  lat: number;
  lng: number;
  items: ExplorerItem[];
}
/**
 * Greedy screen-distance clustering (no extra library): markers closer than `px` at the current zoom merge into
 * one cluster. Deterministic (stable keys) so markers are updated in place rather than recreated.
 */
export function cluster(items: ExplorerItem[], zoom: number, px = 46, keepId?: string | null): Cluster[] {
  const out: Cluster[] = [];
  for (const it of items) {
    if (it.id === keepId) {
      out.push({ key: it.id, lat: it.lat, lng: it.lng, items: [it] });
      continue;
    }
    const lim = px * mpp(zoom, it.lat);
    const near = out.find((c) => c.key !== keepId && Math.hypot((c.lng - it.lng) * 111_320 * Math.cos((it.lat * Math.PI) / 180), (c.lat - it.lat) * 111_320) < lim);
    if (near) near.items.push(it);
    else out.push({ key: it.id, lat: it.lat, lng: it.lng, items: [it] });
  }
  for (const c of out) {
    if (c.items.length > 1) {
      c.key = "c:" + c.items.map((i) => i.id).sort().join("|");
      c.lat = c.items.reduce((s, i) => s + i.lat, 0) / c.items.length;
      c.lng = c.items.reduce((s, i) => s + i.lng, 0) / c.items.length;
    }
  }
  return out;
}

/* ------------------------------ marker DOM (Google 2D + MapLibre) ------------------------------ */

export function propertyMarkerEl(it: ExplorerItem, opts: { selected: boolean; style: ExplorerSettings["markerStyle"]; delay?: number }) {
  const el = document.createElement("button");
  el.type = "button";
  el.className = `lx-mk lx-mk--${opts.style}${opts.selected ? " is-selected" : ""}`;
  el.dataset.status = it.availability;
  el.setAttribute("aria-label", `${it.name}${it.isDemo ? " (demonstration listing)" : ""} — ${it.categoryLabel}, ${it.availability.replace("-", " ")}`);
  if (opts.delay != null) el.style.animationDelay = `${opts.delay}ms`;
  const dot = document.createElement("span");
  dot.className = "lx-mk-dot";
  el.appendChild(dot);
  if (it.showLabel) {
    const label = document.createElement("span");
    label.className = "lx-mk-label";
    label.textContent = it.name;
    el.appendChild(label);
  }
  return el;
}
export function updatePropertyMarkerEl(el: HTMLElement, selected: boolean) {
  el.classList.toggle("is-selected", selected);
}
export function clusterEl(n: number) {
  const el = document.createElement("button");
  el.type = "button";
  el.className = "lx-cluster";
  el.textContent = String(n);
  el.setAttribute("aria-label", `${n} properties — zoom in`);
  return el;
}

export const STATUS_HEX: Record<string, string> = { available: "#B9A17C", "under-offer": "#7F93A8", sold: "#6B7280" };
export const hexA = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
