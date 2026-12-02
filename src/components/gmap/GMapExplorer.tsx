/// <reference types="google.maps" />
"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { kindLabel } from "@/data/locations";
import { useSiteData } from "@/components/layout/SiteData";
import { useGeoLayers } from "@/components/map/useGeoLayers";
import type { GeoLocation, Property, PropertyCategory } from "@/data/types";
import { categoryLabel, formatAcres, formatPrice } from "@/lib/format";
import { formatCoord } from "@/lib/geo";
import { boundsOf, loadGoogle } from "@/lib/google/maps";
import { useIsMobile } from "@/lib/hooks";
import PlacesSearch, { type PlacePick } from "./PlacesSearch";
import { brandPin, LocationActions, markerEl, ModeToolbar, ToolButton, useGoogleMap2D, useGoogleMap3D, type AnyMode } from "./shared";

type Layer = "locations" | "properties" | "roads" | "zones";
type Sel = { t: "loc"; l: GeoLocation } | { t: "prop"; p: Property } | { t: "place"; p: PlacePick } | null;
const ZONE_COLORS: Record<string, string> = { industrial: "#A9B6C6", port: "#EAE8E1", energy: "#A9B6C6", wind: "#B9A17C", heritage: "#C9B48F", agricultural: "#8FA67F" };
const CATS: PropertyCategory[] = ["industrial", "commercial", "residential", "agricultural", "investment"];
/** Removes an Advanced Marker from the map (imperative Google object, not React state). */
const detach = (m: google.maps.marker.AdvancedMarkerElement) => {
  m.map = null;
};

/** /map — Google Hybrid geographical explorer with the site's own verified layers drawn on top. */
export default function GMapExplorer({ properties, mode: startMode = "hybrid", onFail }: { properties: Property[]; mode?: AnyMode; onFail?: () => void }) {
  const { locations, settings } = useSiteData();
  const geo = useGeoLayers();
  const mobile = useIsMobile();
  const box = useRef<HTMLDivElement>(null);
  const ref2d = useRef<HTMLDivElement>(null);
  const ref3d = useRef<HTMLDivElement>(null);
  const cfg = settings.maps;
  const [rawMode, setMode] = useState<AnyMode>(startMode === "3d" ? "hybrid" : startMode);
  const [want3d, setWant3d] = useState(false);
  const { map, failed } = useGoogleMap2D(ref2d, { center: { lat: cfg.lat, lng: cfg.lng }, zoom: 10, mode: rawMode === "3d" ? "hybrid" : rawMode });
  const { map3d, failed: failed3d } = useGoogleMap3D(ref3d, { center: { lat: cfg.lat, lng: cfg.lng }, range: 40_000, tilt: 45, heading: 0, mode: "HYBRID" }, want3d);
  const mode: AnyMode = failed3d && rawMode === "3d" ? "hybrid" : rawMode;
  const [layers, setLayers] = useState<Record<Layer, boolean>>({ locations: true, properties: true, roads: true, zones: true });
  const [cats, setCats] = useState<PropertyCategory[]>(CATS);
  const [sel, setSel] = useState<Sel>(null);
  const [geoMsg, setGeoMsg] = useState("");
  const objs = useRef<{ loc: google.maps.marker.AdvancedMarkerElement[]; prop: Map<string, google.maps.marker.AdvancedMarkerElement>; roads: google.maps.Polyline[]; zones: google.maps.Polygon[]; place: google.maps.marker.AdvancedMarkerElement | null; me: google.maps.marker.AdvancedMarkerElement | null }>({ loc: [], prop: new Map(), roads: [], zones: [], place: null, me: null });
  const visibleProps = useMemo(() => properties.filter((p) => cats.includes(p.category)), [properties, cats]);

  useEffect(() => {
    if (failed) onFail?.();
  }, [failed, onFail]);

  // static layers: locations, roads, zones (created once per data set)
  useEffect(() => {
    if (!map) return;
    const o = objs.current;
    o.loc = locations.map((l) => {
      const m = new google.maps.marker.AdvancedMarkerElement({ map, position: { lat: l.lat, lng: l.lng }, title: l.name, content: markerEl({ kind: l.isBrand ? "brand" : "location", label: l.short || l.name }), gmpClickable: true, zIndex: l.isBrand ? 50 : 10 });
      m.addListener("click", () => setSel({ t: "loc", l }));
      return m;
    });
    o.roads = geo.routes.flatMap((r) =>
      r.lines.map(
        (line) =>
          new google.maps.Polyline({
            map,
            path: line.map(([lng, lat]) => ({ lat, lng })),
            strokeColor: r.ref === "N-5" || r.id === "n5" ? "#B9A17C" : "#EAE8E1",
            strokeOpacity: r.status === "existing" ? 0.85 : 0,
            strokeWeight: r.ref === "N-5" || r.id === "n5" ? 3.5 : 2,
            // planned / under-construction alignments are dashed
            icons: r.status === "existing" ? undefined : [{ icon: { path: "M 0,-1 0,1", strokeOpacity: 0.9, strokeColor: "#EAE8E1", scale: 2.5 }, offset: "0", repeat: "12px" }],
            clickable: false,
            zIndex: 5,
          })
      )
    );
    o.zones = geo.zones.map(
      (z) =>
        new google.maps.Polygon({
          map,
          paths: z.rings.map((ring) => ring.map(([lng, lat]) => ({ lat, lng }))),
          strokeColor: ZONE_COLORS[z.kind] ?? "#EAE8E1",
          strokeWeight: 1.2,
          strokeOpacity: 0.85,
          fillColor: ZONE_COLORS[z.kind] ?? "#EAE8E1",
          fillOpacity: 0.12,
          clickable: false,
          zIndex: 2,
        })
    );
    const all = [...locations.map((l) => ({ lat: l.lat, lng: l.lng })), ...properties.map((p) => ({ lat: p.lat, lng: p.lng }))];
    if (all.length > 1) map.fitBounds(boundsOf(all), mobile ? 20 : 60);
    return () => {
      o.loc.forEach((m) => (m.map = null));
      o.roads.forEach((r) => r.setMap(null));
      o.zones.forEach((z) => z.setMap(null));
      o.loc = [];
      o.roads = [];
      o.zones = [];
    };
  }, [map, locations, geo, properties, mobile]);

  // property markers follow the category filter (diffed, no map re-creation)
  useEffect(() => {
    if (!map) return;
    const o = objs.current.prop;
    const keep = new Set(visibleProps.map((p) => p.slug));
    for (const [k, m] of o) if (!keep.has(k)) {
      detach(m);
      o.delete(k);
    }
    visibleProps.forEach((p) => {
      if (o.has(p.slug)) return;
      const m = new google.maps.marker.AdvancedMarkerElement({ map: layers.properties ? map : null, position: { lat: p.lat, lng: p.lng }, title: p.title, content: markerEl({ kind: "property", status: p.availability, label: p.title }), gmpClickable: true, zIndex: 30 });
      m.addListener("click", () => setSel({ t: "prop", p }));
      o.set(p.slug, m);
    });
  }, [map, visibleProps, layers.properties]);

  // layer toggles
  useEffect(() => {
    if (!map) return;
    const o = objs.current;
    o.loc.forEach((m) => (m.map = layers.locations ? map : null));
    o.prop.forEach((m) => (m.map = layers.properties ? map : null));
    o.roads.forEach((r) => r.setVisible(layers.roads));
    o.zones.forEach((z) => z.setVisible(layers.zones));
  }, [map, layers]);

  const flyTo = (lat: number, lng: number, zoom = 15) => {
    if (mode === "3d" && map3d) map3d.flyCameraTo({ endCamera: { center: { lat, lng, altitude: 0 }, range: zoom >= 15 ? 1500 : 12_000, tilt: 50, heading: 0 }, durationMillis: 1800 });
    else if (map) {
      map.panTo({ lat, lng });
      map.setZoom(zoom);
    }
  };
  useEffect(() => {
    if (!sel) return;
    if (sel.t === "loc") flyTo(sel.l.lat, sel.l.lng, 13);
    else flyTo(sel.p.lat, sel.p.lng, 15);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fly only when the selection changes
  }, [sel]);

  const onPlace = async (p: PlacePick) => {
    const o = objs.current;
    if (map) {
      if (o.place) o.place.map = null;
      o.place = new google.maps.marker.AdvancedMarkerElement({ map, position: { lat: p.lat, lng: p.lng }, title: p.name, content: markerEl({ kind: "location", label: p.name }), zIndex: 60 });
    }
    setSel({ t: "place", p });
  };
  const myLocation = () => {
    if (!navigator.geolocation) return setGeoMsg("Location is not available in this browser.");
    setGeoMsg("Locating…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        const o = objs.current;
        if (map) {
          if (o.me) o.me.map = null;
          o.me = new google.maps.marker.AdvancedMarkerElement({ map, position: { lat, lng }, title: "Your location", content: markerEl({ kind: "location", label: "You" }), zIndex: 70 });
        }
        flyTo(lat, lng, 14);
        setGeoMsg("");
      },
      () => setGeoMsg("Location permission was not granted."),
      { enableHighAccuracy: false, timeout: 10_000 }
    );
  };
  const choose = (m: AnyMode | "architectural") => {
    if (m === "architectural") return;
    if (m === "3d") {
      setWant3d(true);
      const c = map?.getCenter();
      if (c && map3d) map3d.flyCameraTo({ endCamera: { center: { lat: c.lat(), lng: c.lng(), altitude: 0 }, range: 25_000, tilt: 45, heading: 0 }, durationMillis: 900 });
    } else map?.setMapTypeId(m);
    setMode(m);
  };
  const reset = () => {
    setSel(null);
    const all = [...locations.map((l) => ({ lat: l.lat, lng: l.lng })), ...properties.map((p) => ({ lat: p.lat, lng: p.lng }))];
    if (mode === "3d" && map3d) map3d.flyCameraTo({ endCamera: { center: { lat: cfg.lat, lng: cfg.lng, altitude: 0 }, range: 40_000, tilt: 45, heading: 0 }, durationMillis: 1500 });
    else if (map && all.length > 1) map.fitBounds(boundsOf(all), mobile ? 20 : 60);
  };
  // 3D overlays: locations + properties as 3D markers
  useEffect(() => {
    if (!map3d) return;
    let cancelled = false;
    const added: Element[] = [];
    (async () => {
      const lib = await loadGoogle("maps3d");
      if (!lib || cancelled) return;
      [...locations.map((l) => ({ lat: l.lat, lng: l.lng, label: l.short || l.name, prop: false })), ...properties.map((p) => ({ lat: p.lat, lng: p.lng, label: p.title, prop: true }))].forEach((x) => {
        const m = new lib.Marker3DElement({ position: { lat: x.lat, lng: x.lng, altitude: 0 }, altitudeMode: "CLAMP_TO_GROUND", label: x.label, extruded: true, collisionBehavior: "OPTIONAL_AND_HIDES_LOWER_PRIORITY" } as google.maps.maps3d.Marker3DElementOptions);
        void brandPin({ gold: x.prop, scale: 0.8 }).then((pin) => pin && m.append(pin));
        map3d.append(m);
        added.push(m);
      });
    })();
    return () => {
      cancelled = true;
      added.forEach((e) => e.remove());
    };
  }, [map3d, locations, properties]);

  const panel = sel && (
    <div className="space-y-3">
      {sel.t === "loc" && (
        <>
          <p className="t-label !text-[9px] text-gold">{kindLabel[sel.l.kind] ?? sel.l.kind}</p>
          <h3 className="font-display text-2xl font-light">{sel.l.name}</h3>
          <p className="t-coord text-mist">
            {formatCoord(sel.l.lng, sel.l.lat)} {sel.l.precision === "approximate" && "· approximate"}
          </p>
          <p className="text-sm text-mist">{sel.l.summary}</p>
          {sel.l.status !== "existing" && <p className="text-xs text-gold">{sel.l.status === "planned" ? "Planned — not yet operational" : "Under development"}</p>}
          <LocationActions lat={sel.l.lat} lng={sel.l.lng} label={sel.l.name} compact />
        </>
      )}
      {sel.t === "prop" && (
        <>
          {sel.p.isDemo && <p className="t-label !text-[9px] text-gold">Demonstration</p>}
          <h3 className="font-display text-2xl font-light">{sel.p.title}</h3>
          <p className="text-sm text-mist">
            {categoryLabel[sel.p.category]} · {formatAcres(sel.p.areaAcres)} · {formatPrice(sel.p.price)}
          </p>
          <Link href={`/properties/${sel.p.slug}`} className="t-label inline-flex min-h-11 items-center rounded-full bg-gold px-5 !text-[10px] text-ink hover:bg-bone">
            View property
          </Link>
          <LocationActions lat={sel.p.lat} lng={sel.p.lng} label={sel.p.title} compact />
        </>
      )}
      {sel.t === "place" && (
        <>
          <p className="t-label !text-[9px] text-gold">Search result</p>
          <h3 className="font-display text-2xl font-light">{sel.p.name}</h3>
          <p className="text-sm text-mist">{sel.p.address}</p>
          <LocationActions lat={sel.p.lat} lng={sel.p.lng} label={sel.p.name} compact />
        </>
      )}
    </div>
  );

  return (
    <div ref={box} className="relative h-[78svh] min-h-[520px] overflow-hidden border hairline bg-ink-2 md:h-[82svh]" data-provider="google">
      <div ref={ref2d} className={`absolute inset-0 ${mode === "3d" ? "invisible" : ""}`} role="region" aria-label="Google map of the Gharo corridor" />
      <div ref={ref3d} className={`absolute inset-0 ${mode === "3d" ? "" : "invisible"}`} aria-label="Google 3D map of the Gharo corridor" />

      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col gap-2 p-2 pr-14 md:flex-row md:items-start md:justify-between md:p-3 md:pr-16">
        <PlacesSearch onPick={onPlace} className="pointer-events-auto w-full md:w-80" />
        <ModeToolbar
          mode={mode}
          onMode={choose}
          modes={[
            { id: "hybrid", label: "Hybrid" },
            { id: "satellite", label: "Satellite" },
            { id: "roadmap", label: "Map" },
            ...(failed3d ? [] : [{ id: "3d" as const, label: "3D" }]),
          ]}
          extra={
            <>
              <ToolButton onClick={myLocation} label="Show my location">
                My location
              </ToolButton>
              <ToolButton onClick={reset} label="Reset view">
                Reset
              </ToolButton>
              <ToolButton onClick={() => (document.fullscreenElement ? void document.exitFullscreen() : void box.current?.requestFullscreen?.())} label="Fullscreen">
                ⛶
              </ToolButton>
            </>
          }
        />
      </div>

      {/* layers + categories */}
      <div className="pointer-events-auto absolute bottom-3 left-2 z-10 flex max-w-[calc(100%-1rem)] flex-wrap gap-1.5 md:bottom-4 md:left-3" aria-label="Map layers">
        {(["locations", "properties", "roads", "zones"] as Layer[]).map((k) => (
          <button key={k} type="button" aria-pressed={layers[k]} onClick={() => setLayers((l) => ({ ...l, [k]: !l[k] }))} className={`min-h-9 rounded-full border px-3 text-[11px] capitalize backdrop-blur ${layers[k] ? "border-bone/30 bg-ink/85 text-bone" : "border-line bg-ink/50 text-mist line-through"}`}>
            {k === "zones" ? "Zones" : k === "roads" ? "Highways" : k}
          </button>
        ))}
        {CATS.map((c) => (
          <button key={c} type="button" aria-pressed={cats.includes(c)} onClick={() => setCats((cs) => (cs.includes(c) ? cs.filter((x) => x !== c) : [...cs, c]))} className={`hidden min-h-9 rounded-full border px-3 text-[11px] backdrop-blur sm:block ${cats.includes(c) ? "border-gold/50 bg-ink/85 text-gold" : "border-line bg-ink/50 text-mist line-through"}`}>
            {categoryLabel[c]}
          </button>
        ))}
      </div>
      {geoMsg && <p className="absolute left-1/2 top-28 z-10 -translate-x-1/2 rounded-full bg-ink/85 px-3 py-1 text-[11px] text-bone md:top-16">{geoMsg}</p>}

      {sel && (
        <aside
          className="absolute inset-x-0 bottom-0 z-20 max-h-[62%] overflow-y-auto rounded-t-2xl border-t hairline bg-ink/95 p-5 backdrop-blur-md md:inset-x-auto md:bottom-4 md:right-3 md:top-16 md:max-h-none md:w-[360px] md:rounded-none md:border"
          data-lenis-prevent
          aria-label="Selected location"
        >
          <button type="button" onClick={() => setSel(null)} className="absolute right-3 top-3 grid h-9 w-9 place-items-center text-mist hover:text-bone" aria-label="Close">
            ✕
          </button>
          {panel}
        </aside>
      )}
    </div>
  );
}
