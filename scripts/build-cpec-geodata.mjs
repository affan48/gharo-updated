// Builds src/data/geo/rail.json from scripts/raw/cpec-rail.json (OpenStreetMap, ODbL):
// the existing ML-1 Karachi–Kotri main line (usage=main, operator Pakistan Railways), simplified for rendering.
import fs from "node:fs/promises";

const raw = JSON.parse(await fs.readFile("scripts/raw/cpec-rail.json", "utf8"));
const main = raw.elements.filter((e) => e.type === "way" && e.tags?.usage === "main" && e.geometry?.length > 1);

/* chain ways into polylines by shared endpoints */
const key = (p) => `${p[0].toFixed(6)},${p[1].toFixed(6)}`;
let segs = main.map((w) => w.geometry.map((g) => [g.lon, g.lat]));
const lines = [];
while (segs.length) {
  let line = segs.shift();
  let grew = true;
  while (grew) {
    grew = false;
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      const [a, b] = [key(line[0]), key(line[line.length - 1])];
      const [c, d] = [key(s[0]), key(s[s.length - 1])];
      if (b === c) line = line.concat(s.slice(1));
      else if (b === d) line = line.concat(s.slice(0, -1).reverse());
      else if (a === d) line = s.concat(line.slice(1));
      else if (a === c) line = s.slice(1).reverse().concat(line);
      else continue;
      segs.splice(i, 1);
      grew = true;
      break;
    }
  }
  lines.push(line);
}

/* Douglas–Peucker simplification (~40 m) */
function dp(pts, eps) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  let idx = 0, max = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    const d = Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
    if (d > max) (max = d), (idx = i);
  }
  if (max <= eps) return [a, b];
  return dp(pts.slice(0, idx + 1), eps).slice(0, -1).concat(dp(pts.slice(idx), eps));
}
const lenKm = (l) => l.reduce((s, p, i) => (i ? s + Math.hypot((p[0] - l[i - 1][0]) * 101, (p[1] - l[i - 1][1]) * 111) : 0), 0);
const out = lines
  .filter((l) => lenKm(l) > 2) // drop yard/siding fragments
  .map((l) => dp(l, 0.0004).map(([x, y]) => [+x.toFixed(5), +y.toFixed(5)]));

await fs.writeFile(
  "src/data/geo/rail.json",
  JSON.stringify({ source: "OpenStreetMap contributors (ODbL), railway=rail usage=main, operator Pakistan Railways", fetched: new Date().toISOString().slice(0, 10), lines: out })
);
console.log(`rail.json: ${out.length} lines, ${out.reduce((s, l) => s + l.length, 0)} points, ${Math.round(out.reduce((s, l) => s + lenKm(l), 0))} km`);
