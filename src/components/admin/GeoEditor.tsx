"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type * as ML from "maplibre-gl";
import { getMaplibre, withTileFallback } from "@/lib/maplibre";
import { baseStyle, ARCH_LAYERS } from "@/components/map/mapStyle";
import { closeRing, parseCoordinateText, parseGeoJSON, parseKML, validateRing, type Ring } from "@/lib/geometry";
import { googleConfigured } from "@/lib/google/maps";
import GoogleGeoCanvas from "./GoogleGeoCanvas";

const maplibregl = getMaplibre();

/**
 * Boundary editor: draw on satellite imagery, drag vertices, import GeoJSON/KML, or paste coordinates.
 * Imported/drawn boundaries are never marked as verified — provenance is set separately.
 */
export default function GeoEditor({ value, onChange, center = [67.581, 24.7409], height = 380 }: { value: Ring | null; onChange: (r: Ring | null) => void; center?: [number, number]; height?: number }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<ML.Map | null>(null);
  const markers = useRef<ML.Marker[]>([]);
  const [drawing, setDrawing] = useState<Ring | null>(null);
  const [paste, setPaste] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  // Google satellite imagery when configured (sharper for plot work); the open-data map remains available
  const [provider, setProvider] = useState<"google" | "open">(googleConfigured() ? "google" : "open");
  const [fitKey, setFitKey] = useState(0);
  const ring = useMemo(() => (value && value.length ? closeRing(value) : null), [value]);
  const check = ring ? validateRing(ring) : null;
  const valueRef = useRef(ring);
  const drawRef = useRef(drawing);
  useEffect(() => {
    valueRef.current = ring;
    drawRef.current = drawing;
  });

  const fit = (r: Ring) => {
    setFitKey((k) => k + 1);
    const xs = r.map((p) => p[0]), ys = r.map((p) => p[1]);
    map.current?.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { padding: 50, duration: 600, maxZoom: 18 });
  };

  const redraw = () => {
    const m = map.current;
    if (!m || !m.getSource("ring")) return;
    const d = drawRef.current;
    const r = valueRef.current;
    const features = d
      ? d.length > 1
        ? [{ type: "Feature" as const, properties: {}, geometry: { type: "LineString" as const, coordinates: d } }]
        : []
      : r
        ? [{ type: "Feature" as const, properties: {}, geometry: { type: "Polygon" as const, coordinates: [r] } }]
        : [];
    (m.getSource("ring") as ML.GeoJSONSource).setData({ type: "FeatureCollection", features });
    markers.current.forEach((mk) => mk.remove());
    const pts = d ?? (r ? r.slice(0, -1) : []);
    markers.current = pts.map((p, i) => {
      const dot = document.createElement("div");
      dot.style.cssText = "width:11px;height:11px;border-radius:50%;background:#fff;border:2px solid #B9A17C;cursor:grab";
      const mk = new maplibregl.Marker({ element: dot, draggable: !d }).setLngLat(p).addTo(m);
      mk.on("dragend", () => {
        const ll = mk.getLngLat();
        const base = valueRef.current ? valueRef.current.slice(0, -1) : [];
        base[i] = [+ll.lng.toFixed(7), +ll.lat.toFixed(7)];
        onChange(closeRing(base));
      });
      return mk;
    });
  };

  useEffect(() => {
    if (provider !== "open" || !el.current) return;
    let m: ML.Map;
    try {
      m = withTileFallback(new maplibregl.Map({ container: el.current, style: baseStyle(), center: ring ? ring[0] : center, zoom: ring ? 15 : 13, attributionControl: { compact: true } }));
    } catch {
      return;
    }
    map.current = m;
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    m.on("load", () => {
      ARCH_LAYERS.forEach((id) => m.setLayoutProperty(id, "visibility", "none"));
      m.setLayoutProperty("base-satellite", "visibility", "visible");
      m.addSource("ring", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "ring-fill", type: "fill", source: "ring", filter: ["==", ["geometry-type"], "Polygon"], paint: { "fill-color": "#B9A17C", "fill-opacity": 0.2 } });
      m.addLayer({ id: "ring-line", type: "line", source: "ring", paint: { "line-color": "#F3D9A4", "line-width": 2 } });
      redraw();
      if (valueRef.current) fit(valueRef.current);
    });
    m.on("click", (e) => {
      if (!drawRef.current) return;
      setDrawing([...drawRef.current, [+e.lngLat.lng.toFixed(7), +e.lngLat.lat.toFixed(7)]]);
    });
    m.doubleClickZoom.disable();
    return () => {
      m.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- map is created once per provider
  }, [provider]);

  useEffect(redraw, [ring, drawing]); // eslint-disable-line react-hooks/exhaustive-deps

  const importFile = async (f: File) => {
    try {
      const text = await f.text();
      const feats = /\.kml$/i.test(f.name) || text.includes("<kml") ? parseKML(text) : parseGeoJSON(text);
      if (!feats.length) throw new Error("No polygon found in file");
      onChange(closeRing(feats[0].ring));
      fit(feats[0].ring);
      setMsg(feats.length > 1 ? `Imported the first of ${feats.length} polygons.` : "Boundary imported — review it before saving.");
    } catch (e) {
      setMsg("Import failed: " + (e as Error).message);
    }
  };

  const btn = "h-8 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40";
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1 text-xs">
        <span className="text-slate-500">Imagery:</span>
        {googleConfigured() && (
          <button type="button" aria-pressed={provider === "google"} onClick={() => setProvider("google")} className={`rounded px-2 py-1 ${provider === "google" ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"}`}>
            Google satellite
          </button>
        )}
        <button type="button" aria-pressed={provider === "open"} onClick={() => setProvider("open")} className={`rounded px-2 py-1 ${provider === "open" ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"}`}>
          Open-data map
        </button>
        {provider === "google" && <span className="ml-auto text-[11px] text-slate-500">Drag vertices · drag a mid-point to add · right-click a vertex to delete</span>}
      </div>
      {provider === "google" ? (
        <GoogleGeoCanvas
          ring={ring}
          drawing={drawing}
          center={center}
          height={height}
          fitKey={fitKey}
          onAddPoint={(p) => setDrawing((d) => (d ? [...d, p] : d))}
          onEdit={(open) => open.length >= 3 && onChange(closeRing(open))}
          onFail={() => setProvider("open")}
        />
      ) : (
        <div ref={el} className="w-full overflow-hidden rounded-md border border-slate-300" style={{ height }} />
      )}
      <div className="flex flex-wrap items-center gap-2">
        {!drawing ? (
          <button type="button" className={btn} onClick={() => setDrawing([])}>
            {ring ? "Redraw boundary" : "Draw boundary"}
          </button>
        ) : (
          <>
            <span className="text-xs text-slate-600">Click on the map to add points ({drawing.length})</span>
            <button type="button" className={btn} disabled={!drawing.length} onClick={() => setDrawing(drawing.slice(0, -1))}>
              Undo
            </button>
            <button
              type="button"
              className={btn}
              disabled={drawing.length < 3}
              onClick={() => {
                onChange(closeRing(drawing));
                setDrawing(null);
              }}
            >
              Finish
            </button>
            <button type="button" className={btn} onClick={() => setDrawing(null)}>
              Cancel
            </button>
          </>
        )}
        <label className={btn + " inline-flex cursor-pointer items-center"}>
          Import GeoJSON / KML
          <input type="file" accept=".geojson,.json,.kml,application/geo+json,application/vnd.google-earth.kml+xml" className="hidden" onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} />
        </label>
        {ring && (
          <button type="button" className={btn + " text-red-700"} onClick={() => onChange(null)}>
            Clear
          </button>
        )}
      </div>
      <details className="text-xs text-slate-600">
        <summary className="cursor-pointer">Enter coordinates manually</summary>
        <textarea
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
          rows={4}
          placeholder={"One point per line: longitude, latitude\n67.5980, 24.7480\n67.6010, 24.7480\n…"}
          className="mt-2 w-full rounded-md border border-slate-300 p-2 font-mono text-[11px]"
        />
        <button
          type="button"
          className={btn + " mt-1"}
          onClick={() => {
            const r = parseCoordinateText(paste);
            if (r.length < 3) return setMsg("Enter at least three points.");
            onChange(closeRing(r));
            fit(r);
          }}
        >
          Apply coordinates
        </button>
      </details>
      {check && (
        <p className={`text-xs ${check.ok ? "text-emerald-700" : "text-red-600"}`}>
          {check.ok
            ? `Valid boundary · ${(check.areaSqm / 4046.8564).toLocaleString("en-PK", { maximumFractionDigits: 2 })} acres · ${Math.round(check.areaSqm * 1.19599).toLocaleString("en-PK")} sq yd · ${(check.areaSqm / 10000).toFixed(2)} ha`
            : check.errors.join(" ")}
        </p>
      )}
      {msg && <p className="text-xs text-slate-600">{msg}</p>}
    </div>
  );
}
