// Fetches the open OpenStreetMap (ODbL) source data for the CPEC / regional-connectivity layers:
//  - railway lines (railway=rail) in the Gharo region bbox — the existing ML-1 (Karachi–Kotri) passes Dhabeji and Jhimpir
//  - named places for verification: Steel Town, Ghaggar (Phatak), Banbhore, and any OSM-mapped Dhabeji SEZ area
// Output: scripts/raw/cpec-*.json (inspected, then simplified into src/data/geo/rail.json by build-cpec-geodata.mjs)
import fs from "node:fs/promises";
import path from "node:path";

const RAW = path.resolve("scripts/raw");
const UA = "geodata-fetch/1.0";
const BBOX = "24.40,66.95,25.30,68.30"; // S,W,N,E
const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://overpass.private.coffee/api/interpreter"];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function overpass(name, query) {
  const out = path.join(RAW, `${name}.json`);
  try {
    await fs.access(out);
    console.log(`skip ${name} (cached)`);
    return;
  } catch {}
  let wait = 4000;
  for (let attempt = 0; attempt < 6; attempt++) {
    const url = OVERPASS[attempt % OVERPASS.length];
    try {
      const res = await fetch(url, { method: "POST", headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(query), signal: AbortSignal.timeout(180000) });
      const text = await res.text();
      if (res.ok && text.trim().startsWith("{")) {
        const json = JSON.parse(text);
        await fs.writeFile(out, JSON.stringify(json));
        console.log(`ok ${name}: ${json.elements.length} elements (${url})`);
        return;
      }
      console.log(`retry ${name} (${res.status}) via ${url}`);
    } catch (e) {
      console.log(`retry ${name} (${e.message})`);
    }
    await sleep(wait);
    wait *= 1.6;
  }
  throw new Error(`failed ${name}`);
}

await fs.mkdir(RAW, { recursive: true });
await overpass("cpec-rail", `[out:json][timeout:170];way["railway"="rail"](${BBOX});out tags geom;`);
await overpass(
  "cpec-places",
  `[out:json][timeout:120];(
  nwr["name"~"Steel Town|Ghaggar|Banbhore|Bhambore|Bhanbhore|Dhabeji Special|Dhabeji SEZ|Special Economic Zone",i](${BBOX});
  nwr["railway"="station"](${BBOX});
);out tags center;`
);
