"use client";
import { CameraControls, Html, Line } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { clamp01, pointAt, safeCatmullRom, safeDt, wrap01 } from "@/lib/curve-safe";
import type { Line2 } from "three-stdlib";
import CanvasShell from "@/components/three/CanvasShell";
import { KM_PER_UNIT, loadRegion, projector, RegionTerrain, type RegionData, type TerrainUniforms } from "@/components/three/region";
import { corridor, frame } from "@/data/geo";
import type { GeoLocation } from "@/data/types";
import type { Keyframe } from "./chapterKeys";
import { useGeoLayers, type ClientGeoLayers } from "@/components/map/useGeoLayers";
import { formatCoord } from "@/lib/geo";
import { LAYER_COLORS, routeStyle } from "@/lib/geo-layers";

const FOG = new THREE.Color("#0a1726");
const GOLD = "#B9A17C";
const D2R = Math.PI / 180;
const tmp = new THREE.Vector3();

function camFor(region: RegionData, k: Keyframe) {
  const target = region.toWorld(k.target[0], k.target[1]);
  const p = k.polar * D2R;
  const a = k.azimuth * D2R;
  const pos = new THREE.Vector3(target.x + Math.sin(p) * Math.sin(a) * k.dist, target.y + Math.cos(p) * k.dist, target.z + Math.sin(p) * Math.cos(a) * k.dist);
  return { pos, target };
}

const ease = (t: number) => t * t * (3 - 2 * t);
function blend(s: number, n: number) {
  const i = Math.min(n - 2, Math.max(0, Math.floor(s)));
  const f = THREE.MathUtils.clamp(s - i, 0, 1);
  return { i, t: ease(THREE.MathUtils.smoothstep(f, 0.15, 0.85)) };
}

/* ------------------------------ layers ------------------------------ */

export interface LayerOptions {
  routes: boolean;
  zones: boolean;
  cpec: boolean;
  speed: number;
}
const isCpecLayer = (c: string) => c === "cpec" || c === "proposed";

/**
 * Regional routes. Non-animated routes (N-5, M-9 …) are always drawn, exactly as before; a chapter that lists
 * routes emphasises those and dims the rest. Animated routes (e.g. the ML-1 railway) are drawn on when a chapter
 * lists them and un-drawn when scrolling back — progress is integrated per frame, so it is direction-agnostic and
 * never jumps.
 */
const DEFAULT_OPTS: LayerOptions = { routes: true, zones: true, cpec: true, speed: 1 };
const NONE: string[] = [];

/** Splits polylines where they leave the terrain frame (small inset), dropping the outside parts. */
function clipToFrame(lines: [number, number][][]) {
  const inside = ([lng, lat]: [number, number]) => lng > frame.west + 0.004 && lng < frame.east - 0.004 && lat > frame.south + 0.004 && lat < frame.north - 0.004;
  const out: [number, number][][] = [];
  for (const line of lines) {
    let cur: [number, number][] = [];
    for (const p of line) {
      if (inside(p)) cur.push(p);
      else {
        if (cur.length > 1) out.push(cur);
        cur = [];
      }
    }
    if (cur.length > 1) out.push(cur);
  }
  return out;
}

function Roads({ region, layers, active = NONE, interactive = false, opts = DEFAULT_OPTS }: { region: RegionData; layers: ClientGeoLayers; active?: string[]; interactive?: boolean; opts?: LayerOptions }) {
  const sets = useMemo(
    () =>
      layers.routes.map((r) => {
        // clip to the terrain frame: a line running past the satellite edge would float over the empty background
        // animated road highlights (e.g. the N-5 Dhabeji – Gharo link) sit just above the gold corridor line
        const lift = r.mode === "rail" ? 0.035 : r.animated ? 0.09 : 0.03;
        const pts = clipToFrame(r.lines).map((l) => l.map(([lng, lat]) => region.toWorld(lng, lat, lift)));
        return { ...r, style: routeStyle(r), pts, segs: pts.map((p) => p.length - 1) };
      }),
    [region, layers]
  );
  const lines = useRef<Record<string, (Line2 | null)[]>>({});
  const reveal = useRef<Record<string, number>>({});

  useFrame((_, dt) => {
    const d = safeDt(dt);
    const act = active; // R3F keeps the latest useFrame callback, so props are current
    for (const r of sets) {
      const hidden = !opts.routes || (!opts.cpec && isCpecLayer(r.category));
      const listed = act.includes(r.id);
      const want = hidden ? 0 : !r.animated || interactive || listed ? 1 : 0;
      const ms = Math.max(200, r.animMs / Math.max(0.25, opts.speed));
      const cur = reveal.current[r.id] ?? (r.animated ? 0 : want);
      const next = want > cur ? Math.min(want, cur + (d * 1000) / ms) : Math.max(want, cur - (d * 1000) / (ms * 0.6));
      reveal.current[r.id] = next;
      const op = act.length === 0 || interactive ? r.style.opacity : listed ? Math.min(1, r.style.opacity + 0.4) : r.style.opacity * 0.45;
      // distribute the reveal over the route's polylines in order
      const total = r.segs.reduce((a, b) => a + b, 0);
      let budget = Math.round(total * (r.animated ? ease(next) : 1));
      (lines.current[r.id] ?? []).forEach((ln, i) => {
        if (!ln) return;
        const n = Math.min(r.segs[i], Math.max(0, budget));
        budget -= r.segs[i];
        const geo = ln.geometry as THREE.InstancedBufferGeometry & { instanceCount: number };
        geo.instanceCount = n;
        ln.visible = n > 0 && next > 0.001;
        const m = ln.material as THREE.Material & { opacity: number };
        m.opacity += (op * (r.animated ? 1 : Math.min(1, next * 2)) - m.opacity) * (1 - Math.exp(-d * 4));
      });
    }
  });

  return (
    <group>
      {sets.map((r) =>
        r.pts.map((pts, i) => (
          <Line
            key={`${r.id}-${i}`}
            ref={(l) => void ((lines.current[r.id] ??= [])[i] = l as Line2 | null)}
            points={pts}
            color={r.style.color}
            transparent
            opacity={r.style.opacity}
            lineWidth={r.style.width}
            dashed={r.style.dashed}
            dashSize={r.mode === "rail" ? 0.12 : 0.3}
            gapSize={r.mode === "rail" ? 0.12 : 0.2}
          />
        ))
      )}
    </group>
  );
}

function Route({ region, routeRef }: { region: RegionData; routeRef: React.RefObject<number> }) {
  const line = useRef<Line2>(null);
  const pts = useMemo(() => corridor.path.map(([lng, lat]) => region.toWorld(lng, lat, 0.06)), [region]);
  const curve = useMemo(() => safeCatmullRom(pts, false, "centripetal", 0.1), [pts]);
  const pulses = useRef<THREE.Mesh[]>([]);
  const segs = pts.length - 1;
  useFrame((state) => {
    const r = clamp01(routeRef.current); // NaN-safe: getPointAt(NaN) throws
    const geo = line.current?.geometry as (THREE.InstancedBufferGeometry & { instanceCount: number }) | undefined;
    if (geo) geo.instanceCount = Math.max(0, Math.round(segs * r));
    if (line.current) line.current.visible = r > 0.001;
    const t = state.clock.elapsedTime;
    pulses.current.forEach((m, i) => {
      if (!m) return;
      const u = wrap01(t * 0.04 + i / pulses.current.length) * r;
      m.visible = r > 0.02 && !!curve;
      if (!curve) return;
      pointAt(curve, Math.min(0.999, u), m.position);
      m.scale.setScalar(THREE.MathUtils.clamp(m.position.distanceTo(state.camera.position) * 0.004, 0.03, 0.5));
    });
  });
  return (
    <group>
      <Line ref={line} points={pts} color={GOLD} lineWidth={2.2} transparent opacity={0.95} />
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} ref={(m) => void (m && (pulses.current[i] = m))}>
          <sphereGeometry args={[1, 10, 10]} />
          <meshBasicMaterial color="#F3E6CC" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

const zoneColor: Record<string, string> = { industrial: "#A9B6C6", port: "#EAE8E1", energy: "#A9B6C6", wind: GOLD, heritage: "#C9B48F", agricultural: "#8FA67F" };

/** Zone outlines (+ a subtle transparent fill). A chapter activates zones by kind or by zone id; opacity eases. */
function Zones({ region, active, layers, opts }: { region: RegionData; active: string[]; layers: ClientGeoLayers; opts?: LayerOptions }) {
  const data = useMemo(
    () =>
      layers.zones.map((z) => {
        const pts = z.rings.map((ring) => ring.map(([lng, lat]) => region.toWorld(lng, lat, 0.04)));
        const color = z.color || (z.category === "cpec" ? LAYER_COLORS.cpec : zoneColor[z.kind] ?? "#A9B6C6");
        const fills = pts
          .filter((r) => r.length > 3)
          .map((r) => {
            const shape = new THREE.Shape(r.map((p) => new THREE.Vector2(p.x, -p.z)));
            const geo = new THREE.ShapeGeometry(shape);
            geo.rotateX(-Math.PI / 2);
            return { geo, y: Math.max(...r.map((p) => p.y)) + 0.02 };
          });
        return { ...z, pts, color, fills };
      }),
    [region, layers]
  );
  useEffect(() => () => data.forEach((z) => z.fills.forEach((f) => f.geo.dispose())), [data]);
  const outlines = useRef<Record<string, (Line2 | null)[]>>({});
  const fillMats = useRef<Record<string, (THREE.MeshBasicMaterial | null)[]>>({});
  useFrame((_, dt) => {
    const k = 1 - Math.exp(-safeDt(dt) * 4);
    for (const z of data) {
      const hidden = opts ? !opts.zones || (!opts.cpec && isCpecLayer(z.category)) : false;
      const on = active.includes(z.kind) || active.includes(z.id);
      const lineOp = hidden ? 0 : on ? 0.95 : 0.12;
      const fillOp = hidden ? 0 : on ? z.opacity : z.opacity * 0.2;
      (outlines.current[z.id] ?? []).forEach((l) => {
        if (!l) return;
        const m = l.material as THREE.Material & { opacity: number; linewidth: number };
        m.opacity += (lineOp - m.opacity) * k;
        m.linewidth = on ? 1.4 : 0.7;
        l.visible = m.opacity > 0.005;
      });
      (fillMats.current[z.id] ?? []).forEach((m) => m && (m.opacity += (fillOp - m.opacity) * k));
    }
  });
  return (
    <group>
      {data.map((z) => (
        <group key={z.id}>
          {z.pts.map((ring, i) =>
            ring.length > 2 ? (
              <Line
                key={`${z.id}-${i}`}
                ref={(l) => void ((outlines.current[z.id] ??= [])[i] = l as Line2 | null)}
                points={ring}
                color={z.color}
                lineWidth={0.7}
                transparent
                opacity={0.12}
                dashed={z.kind === "wind" || z.status !== "existing"}
                dashSize={0.12}
                gapSize={0.08}
              />
            ) : null
          )}
          {z.fills.map((f, i) => (
            <mesh key={i} geometry={f.geo} position={[0, f.y, 0]} renderOrder={1}>
              <meshBasicMaterial
                ref={(m) => void ((fillMats.current[z.id] ??= [])[i] = m)}
                color={z.color}
                transparent
                opacity={0}
                depthWrite={false}
                side={THREE.DoubleSide}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** Distance chips on the N-5 legs (Chapter 03), from OSM-measured corridor legs. */
function DistanceChips({ region, visible, portal }: { region: RegionData; visible: boolean; portal: React.RefObject<HTMLElement> }) {
  const chips = useMemo(
    () =>
      corridor.legs.map((l) => {
        const a = corridor.stops.find((s) => s.id === l.from)!.at;
        const b = corridor.stops.find((s) => s.id === l.to)!.at;
        return { key: l.from + l.to, km: l.km, p: region.toWorld((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.4) };
      }),
    [region]
  );
  return (
    <>
      {chips.map((c) => (
        <Html key={c.key} position={c.p} center portal={portal} zIndexRange={[20, 0]} style={{ pointerEvents: "none", opacity: visible ? 1 : 0, transition: "opacity .6s" }}>
          <span data-corridor-chip className="whitespace-nowrap rounded-full border border-gold/40 bg-ink/85 px-2 py-0.5 font-mono text-[9px] tracking-[0.08em] text-gold">≈ {c.km} km</span>
        </Html>
      ))}
    </>
  );
}

/* ------------------------------ markers ------------------------------ */

const AREA_GOLD = "#CDB383";
const SQM_PER: Record<string, number> = { acres: 4046.8564, hectares: 10000, sq_km: 1e6 };

/** Marker style class for a location's dot (crisp HTML disc with a navy outline). */
function dotStyle(l: GeoLocation, isPrimary: boolean, full: boolean): { cls: string; style?: React.CSSProperties; indicative: boolean } {
  const indicative = l.precision === "approximate" || l.status !== "existing";
  if (isPrimary) return { cls: "h-[15px] w-[15px] bg-gold ring-[3px] ring-ink/75 shadow-[0_0_0_7px_rgba(185,161,124,0.2)]", indicative: false };
  if (!full) return { cls: "h-[6px] w-[6px] bg-bone/70 ring-1 ring-ink/70", indicative: false };
  const px = l.markerSize === "sm" ? 9 : l.markerSize === "lg" ? 13 : 11;
  const highlight = l.category === "cpec" || l.kind === "industrial";
  const fill = l.markerColor || (highlight ? "#D6BD8E" : "#EFEDE6");
  if (indicative)
    return {
      cls: "rounded-full border-[1.5px] border-dashed bg-ink/60",
      style: { width: px + 5, height: px + 5, borderColor: highlight ? "#D6BD8E" : "#EFEDE6", boxShadow: "0 0 0 2px rgba(7,19,33,0.55)" },
      indicative: true,
    };
  return { cls: "ring-2 ring-ink/80", style: { width: px, height: px, background: fill, boxShadow: "0 0 0 4px rgba(7,19,33,0.28)" }, indicative: false };
}

/** Status suffix shown in a label: development status and/or indicative position. */
function chipFor(l: GeoLocation, mobile: boolean) {
  const parts: string[] = [];
  // phones: one short word (the information panel carries the full status)
  if (mobile && l.precision === "approximate") return "indicative";
  if (l.status === "planned") parts.push("planned");
  else if (l.status === "under-construction") parts.push(mobile ? "in dev." : "in development");
  if (l.precision === "approximate") parts.push("indicative");
  return parts.join(" · ");
}

type Box = [number, number, number, number];
/** Opacity including animated ancestors (a fading headline still has opacity 1 on its children). */
function effectiveOpacity(el: HTMLElement) {
  let o = 1;
  for (let e: HTMLElement | null = el, i = 0; e && i < 6; e = e.parentElement, i++) o *= Number(getComputedStyle(e).opacity);
  return o;
}
const hit = (a: Box, b: Box) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

function Markers({
  region,
  locations,
  primaryId,
  listed,
  overview,
  focus,
  interactive,
  selected,
  onSelect,
  showCard,
  portal,
  mobile,
  maxLabels,
}: {
  region: RegionData;
  locations: GeoLocation[];
  primaryId: string;
  /** location ids named by the current chapter */
  listed: string[];
  /** regional overview: every location is a label candidate (after the chapter's own) */
  overview: boolean;
  focus: string;
  interactive: boolean;
  selected: string | null;
  onSelect: (id: string) => void;
  showCard: boolean;
  portal: React.RefObject<HTMLElement>;
  mobile: boolean;
  maxLabels: number;
}) {
  const items = useMemo(() => locations.map((l) => ({ ...l, p: region.toWorld(l.lng, l.lat, 0.05) })), [region, locations]);
  const labelEls = useRef<Record<string, HTMLElement | null>>({});
  const sizes = useRef<Record<string, [number, number]>>({});
  const rings = useRef<THREE.Mesh[]>([]);
  const primary = items.find((i) => i.id === primaryId) ?? items[0];
  const { size } = useThree();
  const acc = useRef(1);
  const listedSet = useMemo(() => new Set(listed), [listed]);
  const isFull = (id: string) => interactive || overview || listedSet.has(id) || id === primaryId || id === selected;

  useFrame((state, dt) => {
    const cam = state.camera;
    const pd = primary.p.distanceTo(cam.position);
    rings.current.forEach((r, i) => {
      if (!r) return;
      const t = (state.clock.elapsedTime * 0.45 + i * 0.5) % 1;
      r.scale.setScalar(pd * (0.012 + t * 0.03));
      (r.material as THREE.MeshBasicMaterial).opacity = 0.7 * (1 - t);
    });

    // Label placement pass (throttled). Highest rank first; each label tries right → left → above → below of its
    // marker and takes the first slot that stays inside the visible map and clear of other labels, markers and the
    // UI panels (elements marked data-corridor-obstacle). A label with no free slot stays hidden — never clipped.
    acc.current += safeDt(dt);
    if (acc.current < 0.1) return;
    acc.current = 0;
    const host = portal.current;
    if (!host) return;
    const hr = host.getBoundingClientRect();
    const W = size.width;
    const H = size.height;
    const placed: { b: Box; id: string }[] = [];
    let top = mobile ? 58 : 72;
    let bottom = H - 6;
    document.querySelectorAll<HTMLElement>("[data-corridor-obstacle]").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || effectiveOpacity(el) < 0.3) return;
      const b: Box = [r.left - hr.left - 6, r.top - hr.top - 6, r.right - hr.left + 6, r.bottom - hr.top + 6];
      // a full-width bottom sheet (mobile) simply lowers the usable area
      if (b[2] - b[0] > W * 0.8 && b[1] > H * 0.4) bottom = Math.min(bottom, b[1]);
      else if (b[2] - b[0] > W * 0.8 && b[3] < H * 0.4) top = Math.max(top, b[3]);
      else placed.push({ b, id: "" });
    });
    const order = items
      .filter((l) => isFull(l.id))
      .map((l) => ({ l, rank: l.id === primaryId ? -3 : l.id === selected ? -2 : l.id === focus ? -1 : listedSet.has(l.id) || interactive ? (l.priority ?? 5) : 20 + (l.priority ?? 5) }))
      .sort((a, b) => a.rank - b.rank);
    // markers first: labels must not cover another visible marker (small context dots sit in a lower layer instead)
    const pts: Record<string, [number, number]> = {};
    for (const { l } of order) {
      tmp.copy(l.p).project(cam);
      if (tmp.z > 1 || Math.abs(tmp.x) > 1.05 || Math.abs(tmp.y) > 1.05) continue;
      const x = (tmp.x * 0.5 + 0.5) * W;
      const y = (-tmp.y * 0.5 + 0.5) * H;
      pts[l.id] = [x, y];
      const r = l.id === primaryId ? 9 : 6;
      placed.push({ b: [x - r, y - r, x + r, y + r], id: l.id });
    }
    const shown: Record<string, [number, number]> = {};
    let count = 0;
    for (const { l, rank } of order) {
      const pt = pts[l.id];
      const el = labelEls.current[l.id];
      if (!pt || !el) continue;
      if (rank >= 0 && count >= maxLabels) break;
      const [x, y] = pt;
      if (y < top || y > bottom) continue; // marker under the header or the bottom sheet
      let wh = sizes.current[l.id];
      if (!wh || wh[0] === 0) wh = sizes.current[l.id] = [el.offsetWidth, el.offsetHeight];
      const [w, h] = wh;
      if (!w) continue;
      const gap = l.id === primaryId ? 14 : 12;
      const vg = gap + 3; // vertical slots clear the labels placed beside neighbouring markers
      const slots: [number, number][] = [
        [gap, -h / 2],
        [-gap - w, -h / 2],
        [-w / 2, -h - vg],
        [-w / 2, vg],
        [gap - 4, -h - vg + 2],
        [gap - 4, vg - 2],
        [-w - gap + 4, -h - vg + 2],
        [-w - gap + 4, vg - 2],
      ];
      for (const [dx, dy] of slots) {
        const b: Box = [x + dx - 1, y + dy - 1, x + dx + w + 1, y + dy + h + 1];
        if (b[0] < 4 || b[2] > W - 4 || b[1] < top || b[3] > bottom) continue;
        if (placed.some((o) => o.id !== l.id && hit(b, o.b))) continue;
        placed.push({ b, id: l.id });
        shown[l.id] = [dx, dy];
        count++;
        break;
      }
    }
    // distance chips give way to labels and to UI panels (information card, chapter panel, legend)
    const labelBoxes = placed.filter((o) => o.id === "" || (shown[o.id] && o.b[2] - o.b[0] > 20)).map((o) => o.b);
    document.querySelectorAll<HTMLElement>("[data-corridor-chip]").forEach((el) => {
      const r = el.getBoundingClientRect();
      const b: Box = [r.left - hr.left, r.top - hr.top, r.right - hr.left, r.bottom - hr.top];
      el.style.visibility = labelBoxes.some((o) => hit(b, o)) ? "hidden" : "";
    });
    for (const l of items) {
      const el = labelEls.current[l.id];
      if (!el) continue;
      const s = shown[l.id];
      const on = !!s && !(showCard && l.id === primaryId);
      if (s) el.style.transform = `translate(${Math.round(s[0])}px, ${Math.round(s[1])}px)`;
      el.style.opacity = on ? "1" : "0";
      el.style.pointerEvents = on && interactive ? "auto" : "none";
      el.tabIndex = on && interactive ? 0 : -1;
      el.setAttribute("aria-hidden", on ? "false" : "true");
    }
  });

  return (
    <group>
      {/* Primary location: refined gold marker with concentric rings */}
      <group position={primary.p}>
        {[0, 1].map((i) => (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} ref={(m) => void (m && (rings.current[i] = m))}>
            <ringGeometry args={[0.92, 1, 64]} />
            <meshBasicMaterial color={GOLD} transparent opacity={0.6} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        ))}
      </group>

      {items.map((l) => {
        const isPrimary = l.id === primaryId;
        const full = isFull(l.id);
        const d = dotStyle(l, isPrimary, full);
        const active = !isPrimary && (l.id === focus || l.id === selected) && full;
        const chip = chipFor(l, mobile);
        const strong = isPrimary || l.id === focus || l.id === selected;
        return (
          <Html key={l.id} position={l.p} center={false} portal={portal} zIndexRange={isPrimary ? [60, 56] : active ? [55, 52] : full ? [50, 21] : [12, 0]} style={{ pointerEvents: "none" }}>
            <div className="relative h-0 w-0">
              {active && <span className="gp-ping" aria-hidden />}
              <span className={`absolute left-0 top-0 block -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-500 ${d.cls}`} style={d.style} aria-hidden>
                {d.indicative && <span className="absolute left-1/2 top-1/2 block h-[4px] w-[4px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: l.category === "cpec" || l.kind === "industrial" ? "#D6BD8E" : "#EFEDE6" }} />}
              </span>
              {/* Html stays mounted (unmounting inside the R3F loop races React); the placement pass sets position + opacity. */}
              <button
                type="button"
                data-loc-label={l.id}
                ref={(el) => void (labelEls.current[l.id] = el)}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(l.id);
                }}
                onPointerDown={(e) => e.stopPropagation()}
                className={`group absolute left-0 top-0 flex items-center gap-1.5 whitespace-nowrap rounded-[3px] border px-[7px] py-[4px] text-left font-mono uppercase leading-none opacity-0 shadow-[0_2px_12px_rgba(4,12,22,0.5)] transition-opacity duration-500 ${
                  isPrimary
                    ? "border-gold/60 bg-ink/90 text-[11px] font-medium tracking-[0.2em] text-gold"
                    : strong
                      ? "border-gold/45 bg-ink/88 text-[10px] tracking-[0.13em] text-bone"
                      : "border-bone/15 bg-ink/80 text-[10px] tracking-[0.12em] text-bone/95"
                } ${interactive ? "hover:border-gold/60 hover:text-gold" : ""}`}
                style={{ transform: "translate(10px,-50%)" }}
                aria-label={`Show details for ${l.name}`}
                aria-hidden
                tabIndex={-1}
              >
                {l.short || l.name}
                {chip && <span className="normal-case tracking-normal text-[9.5px] text-gold/90">{chip}</span>}
              </button>
            </div>
          </Html>
        );
      })}

      {/* Floating information card for the primary location */}
      <Html position={primary.p} portal={portal} zIndexRange={[64, 61]} style={{ pointerEvents: showCard ? "auto" : "none", opacity: showCard ? 1 : 0, transition: "opacity .7s cubic-bezier(.22,1,.36,1)", transform: "translate(18px,-100%)" }}>
        <div data-corridor-obstacle className="w-[260px] border border-gold/30 bg-ink/88 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.35)] backdrop-blur-md">
          <p className="t-label !text-[9px] text-gold">Primary location</p>
          <p className="mt-2 font-display text-2xl font-light tracking-[0.04em] text-bone">{primary.name.toUpperCase()}</p>
          <p className="text-sm text-bone/75">At the Centre of Connectivity.</p>
          <p className="t-coord mt-3 !text-[10px] text-mist">{formatCoord(primary.lng, primary.lat)}</p>
          <ul className="mt-3 space-y-1 text-[11.5px] leading-snug text-mist">
            {primary.facts.slice(0, 2).map((f) => (
              <li key={f} className="flex gap-2">
                <span className="mt-[7px] h-px w-2.5 shrink-0 bg-gold" />
                {f}
              </li>
            ))}
          </ul>
          {interactive && (
            <button className="t-label mt-3 !text-[9px] text-bone underline-offset-4 hover:text-gold hover:underline" onClick={() => onSelect(primary.id)}>
              Full details →
            </button>
          )}
        </div>
      </Html>
    </group>
  );
}

/**
 * Location areas on the terrain. A verified boundary (Admin → location → Boundary) is drawn as an outline + soft fill.
 * Without one, a location with an official area figure and an approximate position (e.g. Dhabeji SEZ, the BYD plant)
 * gets a dashed circle of the same area around its indicative marker — labelled "indicative", never presented as a
 * boundary. Shown while the chapter names the location (always in interactive mode); the focus location pulses.
 */
function Areas({ region, locations, active, focus, interactive }: { region: RegionData; locations: GeoLocation[]; active: string[]; focus: string; interactive: boolean }) {
  const data = useMemo(
    () =>
      locations.flatMap((l) => {
        const highlight = l.category === "cpec" || l.kind === "industrial";
        const color = highlight ? AREA_GOLD : "#EFEDE6";
        if (l.boundary && l.boundary.length && l.boundary[0].length > 3) {
          const rings = l.boundary.map((ring) => ring.map(([lng, lat]) => region.toWorld(lng, lat, 0.06)));
          const fills = rings.map((r) => {
            const shape = new THREE.Shape(r.map((p) => new THREE.Vector2(p.x, -p.z)));
            const geo = new THREE.ShapeGeometry(shape);
            geo.rotateX(-Math.PI / 2);
            return { geo, y: Math.max(...r.map((p) => p.y)) + 0.02 };
          });
          return [{ id: l.id, rings, fills, dashed: false, color }];
        }
        if (l.precision !== "approximate" || !l.area || !SQM_PER[l.area.unit]) return [];
        const rKm = Math.sqrt((l.area.value * SQM_PER[l.area.unit]) / Math.PI) / 1000;
        if (rKm / KM_PER_UNIT < 0.05) return [];
        const ring: THREE.Vector3[] = [];
        for (let i = 0; i <= 72; i++) {
          const a = (i / 72) * Math.PI * 2;
          ring.push(region.toWorld(l.lng + (Math.cos(a) * rKm) / (111.32 * Math.cos(l.lat * D2R)), l.lat + (Math.sin(a) * rKm) / 110.57, 0.06));
        }
        const shape = new THREE.Shape(ring.map((p) => new THREE.Vector2(p.x, -p.z)));
        const geo = new THREE.ShapeGeometry(shape);
        geo.rotateX(-Math.PI / 2);
        return [{ id: l.id, rings: [ring], fills: [{ geo, y: Math.max(...ring.map((p) => p.y)) + 0.02 }], dashed: true, color }];
      }),
    [region, locations]
  );
  useEffect(() => () => data.forEach((z) => z.fills.forEach((f) => f.geo.dispose())), [data]);
  const lines = useRef<Record<string, (Line2 | null)[]>>({});
  const under = useRef<Record<string, (Line2 | null)[]>>({});
  const mats = useRef<Record<string, (THREE.MeshBasicMaterial | null)[]>>({});
  useFrame((state, dt) => {
    const k = 1 - Math.exp(-safeDt(dt) * 4);
    const pulse = 0.75 + 0.25 * Math.sin(state.clock.elapsedTime * 2.4);
    for (const z of data) {
      const on = interactive || active.includes(z.id) || z.id === focus;
      const f = z.id === focus && !interactive ? pulse : 1;
      const lineOp = on ? 1 * f : 0;
      const fillOp = on ? 0.3 * f : 0;
      for (const [list, target] of [
        [lines.current[z.id], lineOp],
        [under.current[z.id], lineOp * 0.45],
      ] as const)
        (list ?? []).forEach((l) => {
          if (!l) return;
          const m = l.material as THREE.Material & { opacity: number };
          m.opacity += (target - m.opacity) * k;
          l.visible = m.opacity > 0.005;
        });
      (mats.current[z.id] ?? []).forEach((m) => m && (m.opacity += (fillOp - m.opacity) * k));
    }
  });
  return (
    <group>
      {data.map((z) => (
        <group key={z.id}>
          {/* dark underlay keeps the outline legible on bright desert sand */}
          {z.rings.map((ring, i) => (
            <Line key={`u${i}`} ref={(l) => void ((under.current[z.id] ??= [])[i] = l as Line2 | null)} points={ring} color="#071321" lineWidth={4.2} transparent opacity={0} />
          ))}
          {z.rings.map((ring, i) => (
            <Line
              key={i}
              ref={(l) => void ((lines.current[z.id] ??= [])[i] = l as Line2 | null)}
              points={ring}
              color={z.color}
              lineWidth={2.2}
              transparent
              opacity={0}
              dashed={z.dashed}
              dashSize={0.09}
              gapSize={0.06}
            />
          ))}
          {z.fills.map((f, i) => (
            <mesh key={i} geometry={f.geo} position={[0, f.y, 0]} renderOrder={2}>
              <meshBasicMaterial ref={(m) => void ((mats.current[z.id] ??= [])[i] = m)} color={z.color} transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/* ------------------------------ director ------------------------------ */

/** Mobile (portrait) camera: wider field of view, and the map's centre raised above the chapter bottom sheet. */
const MOBILE_FOV = 44;
const MOBILE_SHIFT = 0.12;
const fitCam = new THREE.PerspectiveCamera();
const ndc = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
  [0, 1],
] as const;
const ray = new THREE.Vector3();

/**
 * Keeps a keyframe's view on the satellite terrain: the ground footprint of the view frustum must stay inside the
 * terrain frame (no empty background around the map). First slides the target, then moves the camera closer. The
 * camera direction (tilt / rotation) is unchanged, so the chapter's composition is preserved.
 */
function fitToTerrain(base: { pos: THREE.Vector3; target: THREE.Vector3 }, aspect: number, fov: number, shift: number) {
  const target = base.target.clone();
  const dir = base.pos.clone().sub(base.target);
  fitCam.fov = fov;
  fitCam.aspect = aspect;
  fitCam.near = 0.1;
  fitCam.far = 2000;
  if (shift) fitCam.setViewOffset(1000 * aspect, 1000, 0, 1000 * shift, 1000 * aspect, 1000);
  else fitCam.clearViewOffset();
  fitCam.updateProjectionMatrix();
  const hw = (projector.width / 2) * 0.985;
  const hh = (projector.height / 2) * 0.985;
  for (let it = 0; it < 40; it++) {
    fitCam.position.copy(target).add(dir);
    fitCam.lookAt(target);
    fitCam.updateMatrixWorld();
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, horizon = false;
    for (const [x, y] of ndc) {
      ray.set(x, y, 0.5).unproject(fitCam).sub(fitCam.position);
      if (ray.y > -1e-3) {
        horizon = true;
        break;
      }
      const t = (target.y - fitCam.position.y) / ray.y;
      const px = fitCam.position.x + ray.x * t;
      const pz = fitCam.position.z + ray.z * t;
      minX = Math.min(minX, px);
      maxX = Math.max(maxX, px);
      minZ = Math.min(minZ, pz);
      maxZ = Math.max(maxZ, pz);
    }
    if (!horizon && minX >= -hw && maxX <= hw && minZ >= -hh && maxZ <= hh) break;
    if (!horizon && maxX - minX <= 2 * hw && maxZ - minZ <= 2 * hh) {
      target.x += minX < -hw ? -hw - minX : maxX > hw ? hw - maxX : 0;
      target.z += minZ < -hh ? -hh - minZ : maxZ > hh ? hh - maxZ : 0;
      continue;
    }
    if (dir.length() < 8) break;
    dir.multiplyScalar(0.93);
  }
  return { pos: target.clone().add(dir), target };
}

function Director({
  region,
  keys,
  progress,
  interactive,
  selected,
  locations,
  resetKey,
  routeRef,
  uniforms,
  onStage,
  resetIndex,
  mobile = false,
}: {
  resetIndex?: number;
  mobile?: boolean;
  region: RegionData;
  keys: Keyframe[];
  progress: React.RefObject<number>;
  interactive: boolean;
  selected: string | null;
  locations: GeoLocation[];
  resetKey: number;
  routeRef: React.RefObject<number>;
  uniforms: React.RefObject<TerrainUniforms | null>;
  onStage: (i: number) => void;
}) {
  const { camera, size } = useThree();
  const controls = useRef<CameraControls>(null);
  const portrait = mobile && size.width < size.height;
  const aspect = size.width / Math.max(1, size.height);
  const cams = useMemo(
    () => keys.map((k) => (portrait ? fitToTerrain(camFor(region, k), aspect, MOBILE_FOV, MOBILE_SHIFT) : camFor(region, k))),
    [region, keys, portrait, aspect]
  );
  // portrait story mode: wider lens + map centre raised above the bottom sheet (Html labels use the same projection)
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    if (portrait && !interactive) {
      cam.fov = MOBILE_FOV;
      cam.setViewOffset(size.width, size.height, 0, size.height * MOBILE_SHIFT, size.width, size.height);
    } else {
      cam.fov = portrait ? MOBILE_FOV : 35;
      cam.clearViewOffset();
    }
    cam.updateProjectionMatrix();
  }, [camera, portrait, interactive, size.width, size.height]);
  const cur = useRef({ pos: cams[0].pos.clone(), target: cams[0].target.clone() });
  const last = useRef(-2);
  const goal = useMemo(() => ({ pos: new THREE.Vector3(), target: new THREE.Vector3() }), []);
  const final = cams[resetIndex && resetIndex > 0 ? Math.min(resetIndex, cams.length - 1) : cams.length - 1];

  useEffect(() => {
    const c = controls.current;
    if (!interactive || !c) return;
    c.setLookAt(cur.current.pos.x, cur.current.pos.y, cur.current.pos.z, cur.current.target.x, cur.current.target.y, cur.current.target.z, false);
    // The story ends on a close-up of Gharo; for free exploration, ease out to a regional overview that
    // frames the key locations so their labels are on screen (the collision pass then keeps the
    // highest-priority ones readable).
    const key = locations.filter((l) => (l.priority ?? 5) <= 6);
    const pts = (key.length >= 3 ? key : locations).map((l) => region.toWorld(l.lng, l.lat));
    if (pts.length < 2) return;
    const box = new THREE.Box3().setFromPoints(pts);
    const ctr = box.getCenter(new THREE.Vector3());
    const aspect = (camera as THREE.PerspectiveCamera).aspect || 1.6;
    const ext = Math.max(box.max.x - box.min.x, (box.max.z - box.min.z) * Math.max(1, aspect * 0.8));
    const d = THREE.MathUtils.clamp((ext * 0.95) / Math.min(1, aspect), 24, 165);
    const id = window.setTimeout(() => void c.setLookAt(ctr.x, ctr.y + d * 0.78, ctr.z + d * 0.62, ctr.x, ctr.y, ctr.z, true), 80);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once when interactive mode starts
  }, [interactive]);
  useEffect(() => {
    const c = controls.current;
    if (!c || resetKey === 0) return;
    c.setLookAt(final.pos.x, final.pos.y, final.pos.z, final.target.x, final.target.y, final.target.z, true);
  }, [resetKey, final]);
  useEffect(() => {
    const c = controls.current;
    if (!c || !interactive || !selected) return;
    const l = locations.find((x) => x.id === selected);
    if (!l) return;
    const t = region.toWorld(l.lng, l.lat);
    c.setLookAt(t.x + 3, t.y + 12, t.z + 14, t.x, t.y, t.z, true);
  }, [selected, interactive, region, locations]);

  useFrame((_, dt) => {
    const s = clamp01(progress.current) * (keys.length - 1);
    const { i, t } = blend(s, keys.length);
    const stage = Math.round(s);
    if (stage !== last.current) {
      last.current = stage;
      onStage(stage);
    }
    routeRef.current = THREE.MathUtils.lerp(keys[i].route, keys[i + 1].route, t);
    const u = uniforms.current;
    if (u) {
      u.uRevealRadius.value = interactive ? 999 : THREE.MathUtils.lerp(70, 260, THREE.MathUtils.clamp(s, 0, 1));
      const g = region.toWorld(keys[1]?.target[0] ?? 67.58, keys[1]?.target[1] ?? 24.74);
      u.uRevealCenter.value.set(g.x, g.z);
      u.uContours.value = 0.35;
    }
    if (interactive) return;
    goal.pos.lerpVectors(cams[i].pos, cams[i + 1].pos, t);
    goal.target.lerpVectors(cams[i].target, cams[i + 1].target, t);
    const k = 1 - Math.exp(-safeDt(dt) * 3.2);
    cur.current.pos.lerp(goal.pos, k);
    cur.current.target.lerp(goal.target, k);
    camera.position.copy(cur.current.pos);
    camera.lookAt(cur.current.target);
  });

  return interactive ? (
    <CameraControls ref={controls} makeDefault minDistance={3} maxDistance={170} maxPolarAngle={Math.PI * 0.46} smoothTime={0.55} draggingSmoothTime={0.12} />
  ) : null;
}

/* ------------------------------ scene ------------------------------ */

type Props = {
  progress: React.RefObject<number>;
  keys: Keyframe[];
  locations: GeoLocation[];
  primaryId: string;
  interactive: boolean;
  selected: string | null;
  onSelect: (id: string | null) => void;
  resetKey: number;
  onStage: (i: number) => void;
  mobile: boolean;
  fallback?: React.ReactNode;
  /** Admin → Maps → Regional Connectivity → Settings */
  layerOpts?: LayerOptions;
  showMarkers?: boolean;
  /** keyframe index targeted by Reset (default: last) */
  resetIndex?: number;
};
const INTERACTIVE_ZONES = ["industrial", "port", "wind", "heritage", "energy"];

function Scene(props: Props & { portal: React.RefObject<HTMLElement> }) {
  const [region, setRegion] = useState<RegionData | null>(null);
  const [stage, setStage] = useState(0);
  const routeRef = useRef(0);
  const uniforms = useRef<TerrainUniforms | null>(null);
  const layers = useGeoLayers();
  const { onStage } = props;
  useEffect(() => {
    let alive = true;
    loadRegion().then((r) => alive && setRegion(r));
    return () => {
      alive = false;
    };
  }, []);
  if (!region) return null;
  const k = props.keys[Math.min(props.keys.length - 1, Math.max(0, stage))];
  // regional overview chapters ("*" in their labels) and the closing stage represent every published location
  const overview = k.overview || stage >= props.keys.length - 1;
  const focusPrimary = k.focus === props.primaryId || stage === 0;
  const markerLocations = props.showMarkers === false && !props.interactive ? props.locations.filter((l) => l.id === props.primaryId) : props.locations;
  return (
    <>
      <RegionTerrain region={region} fog={FOG} uniformsRef={uniforms} segments={props.mobile ? 180 : 256} />
      <Roads region={region} layers={layers} active={k.routes} interactive={props.interactive} opts={props.layerOpts ?? DEFAULT_OPTS} />
      <Zones region={region} layers={layers} opts={props.layerOpts ?? DEFAULT_OPTS} active={props.interactive ? INTERACTIVE_ZONES : k.zones} />
      <Route region={region} routeRef={routeRef} />
      <DistanceChips region={region} portal={props.portal} visible={!props.interactive && k.route >= 1 && stage === 3} />
      <Areas region={region} locations={markerLocations} active={k.labels} focus={k.focus} interactive={props.interactive} />
      <Markers
        region={region}
        locations={markerLocations}
        primaryId={props.primaryId}
        listed={k.labels}
        overview={overview}
        mobile={props.mobile}
        maxLabels={props.mobile ? (overview ? 8 : 6) : overview ? 18 : 12}
        focus={k.focus}
        interactive={props.interactive}
        selected={props.selected}
        onSelect={(id) => props.onSelect(id)}
        showCard={!props.mobile && ((props.interactive && props.selected === null) || (!props.interactive && focusPrimary && stage > 0 && !k.overview))}
        portal={props.portal}
      />
      <Director
        region={region}
        keys={props.keys}
        progress={props.progress}
        interactive={props.interactive}
        selected={props.selected}
        locations={props.locations}
        resetKey={props.resetKey}
        resetIndex={props.resetIndex}
        mobile={props.mobile}
        routeRef={routeRef}
        uniforms={uniforms}
        onStage={(i) => {
          setStage(i);
          onStage(i);
        }}
      />
    </>
  );
}

export default function ConnectivityCanvas(props: Props) {
  // Stable overlay for drei <Html>, outside the R3F-managed container.
  const portal = useRef<HTMLDivElement>(null);
  return (
    <div className="relative h-full w-full">
      <CanvasShell
        fallback={props.fallback}
        camera={{ fov: 35, near: 0.1, far: 1400, position: [0, 120, 60] }}
        onCreated={({ scene, gl }) => {
          scene.background = FOG.clone();
          gl.toneMapping = THREE.NoToneMapping;
        }}
        onPointerMissed={() => props.interactive && props.onSelect(null)}
      >
        <Suspense fallback={null}>
          <Scene {...props} portal={portal as React.RefObject<HTMLElement>} />
        </Suspense>
      </CanvasShell>
      {/* isolate: marker/label z-indices stay inside the map, below the chapter panel and header */}
      <div ref={portal} className="pointer-events-none absolute inset-0 isolate overflow-hidden [&>div]:pointer-events-none [&_button]:pointer-events-auto" />
    </div>
  );
}

export { Roads, Zones, Route };
