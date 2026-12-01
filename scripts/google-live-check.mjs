// Live Google Maps Platform check with the configured browser keys (never printed).
//   node scripts/google-live-check.mjs
// The keys are referrer-restricted, so the probe page is served AT http://localhost:3000 via request
// interception (no server needed). Output: scripts/raw/google/*.png + a redacted report.
import { chromium } from "playwright-core";
import { config } from "dotenv";
import fs from "node:fs/promises";

config({ path: ".env.local", quiet: true });
const K = { maps: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "", embed: process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_API_KEY ?? "", places: process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY ?? "" };
const redact = (s) => Object.values(K).filter(Boolean).reduce((t, k) => t.split(k).join("[KEY]"), String(s));
const ORIGIN = process.env.PROBE_ORIGIN ?? "http://localhost:3000";
await fs.mkdir("scripts/raw/google", { recursive: true });

const page = (body) => `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;height:100%;background:#071321}#m{width:1280px;height:760px}</style></head><body>${body}</body></html>`;
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
const results = [];
const check = (name, ok, extra = "") => {
  results.push({ name, ok: !!ok, extra: redact(extra) });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? " — " + redact(extra) : ""}`);
};

async function probe(path, html, fn) {
  await ctx.route(`${ORIGIN}${path}`, (r) => r.fulfill({ contentType: "text/html", body: page(html) }));
  const p = await ctx.newPage();
  const logs = [];
  p.on("console", (m) => logs.push(`${m.type()}: ${m.text()}`));
  p.on("pageerror", (e) => logs.push(`pageerror: ${e.message}`));
  await p.goto(`${ORIGIN}${path}`, { waitUntil: "load" });
  try {
    await fn(p, logs);
  } finally {
    await p.close();
  }
}
const loader = (lib, extra = "") => `
<script>(g=>{var h,a,k,p="The Google Maps JavaScript API",c="google",l="importLibrary",q="__ib__",m=document,b=window;b=b[c]||(b[c]={});var d=b.maps||(b.maps={}),r=new Set,e=new URLSearchParams,u=()=>h||(h=new Promise(async(f,n)=>{await (a=m.createElement("script"));e.set("libraries",[...r]+"");for(k in g)e.set(k.replace(/[A-Z]/g,t=>"_"+t[0].toLowerCase()),g[k]);e.set("callback",c+".maps."+q);a.src=\`https://maps.\${c}apis.com/maps/api/js?\`+e;d[q]=f;a.onerror=()=>h=n(Error(p+" could not load."));a.nonce=m.querySelector("script[nonce]")?.nonce||"";m.head.append(a)}));d[l]?console.warn(p+" only loads once. Ignoring:",g):d[l]=(f,...n)=>r.add(f)&&u().then(()=>d[l](f,...n))})({key:${JSON.stringify(K.maps)},v:"weekly"});
window.gm_authFailure=()=>{window.__authFail=true};</script>${extra}`;

// 1+2. Maps JS + 2D hybrid
await probe("/__probe/2d", `<div id="m"></div>${loader()}<script>
(async()=>{try{const {Map}=await google.maps.importLibrary("maps");
const m=new Map(document.getElementById("m"),{center:{lat:24.742,lng:67.5931},zoom:16,mapTypeId:"hybrid",tilt:0,heading:0});
google.maps.event.addListenerOnce(m,"tilesloaded",()=>{window.__tiles=true});window.__ok=true;
const mz = await google.maps.importLibrary("core"); window.__ver=google.maps.version;
}catch(e){window.__err=String(e)}})();</script>`, async (p, logs) => {
  await p.waitForFunction(() => window.__tiles || window.__err || window.__authFail, null, { timeout: 30000 }).catch(() => {});
  await p.waitForTimeout(4000);
  const s = await p.evaluate(() => ({ ok: !!window.__ok, tiles: !!window.__tiles, err: window.__err ?? "", auth: !!window.__authFail, ver: window.__ver ?? "", errorOverlay: !!document.querySelector(".gm-err-container"), imgs: [...document.querySelectorAll("#m img")].filter((i) => i.src.includes("googleapis.com") || i.src.includes("google.com")).length }));
  const gmErr = logs.filter((l) => /MapError|Google Maps JavaScript API error|ApiNotActivated|RefererNotAllowed|InvalidKey|BillingNotEnabled|ApiTargetBlocked|ExpiredKey/i.test(l));
  check("Maps JavaScript API loads", s.ok && !s.err, s.err || `version ${s.ver}`);
  check("2D HYBRID map renders tiles (no auth failure)", s.tiles && !s.auth && !s.errorOverlay, gmErr.join(" | ") || `${s.imgs} Google tile images`);
  await p.screenshot({ path: "scripts/raw/google/2d-hybrid-gharo.png" });
  results.push({ name: "_2d_logs", ok: true, extra: redact(logs.slice(0, 8).join(" | ")) });
});

// 3+4. maps3d
await probe("/__probe/3d", `<div id="m"></div>${loader()}<script>
(async()=>{try{const {Map3DElement}=await google.maps.importLibrary("maps3d");
const el=new Map3DElement({center:{lat:24.742,lng:67.5931,altitude:0},range:6600,tilt:0,heading:0,mode:"HYBRID"});
el.style.width="1280px";el.style.height="760px";document.getElementById("m").append(el);
el.addEventListener("gmp-error",e=>{window.__3derr="gmp-error"});
el.addEventListener("gmp-steadychange",e=>{if(e.isSteady)window.__steady=true});
window.__ok=true}catch(e){window.__err=String(e)}})();</script>`, async (p, logs) => {
  await p.waitForFunction(() => window.__steady || window.__err || window.__authFail || window.__3derr, null, { timeout: 60000 }).catch(() => {});
  await p.waitForTimeout(6000);
  const s = await p.evaluate(() => ({ ok: !!window.__ok, err: window.__err ?? window.__3derr ?? "", steady: !!window.__steady, auth: !!window.__authFail }));
  const gmErr = logs.filter((l) => /error|MapError/i.test(l)).slice(0, 4);
  check("maps3d library loads (Map3DElement)", s.ok && !String(s.err).includes("Error"), s.err);
  check("Google 3D HYBRID map reaches a steady rendered state", s.steady && !s.auth, gmErr.join(" | ") || (s.steady ? "steady" : "never steady"));
  await p.screenshot({ path: "scripts/raw/google/3d-hybrid-gharo.png" });
});

// 7. Embed
await probe("/__probe/embed", `<iframe id="f" width="1280" height="760" style="border:0" loading="eager" referrerpolicy="strict-origin-when-cross-origin" src="https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(K.embed)}&q=24.7418,67.5853&zoom=15&maptype=satellite"></iframe>`, async (p) => {
  await p.waitForTimeout(8000);
  const f = p.frames().find((x) => x.url().includes("/maps/embed"));
  const txt = f ? await f.evaluate(() => document.body.innerText.slice(0, 300)).catch(() => "") : "no frame";
  const bad = /not authorized|API key|has not been used|not activated|blocked|referer|Oops|went wrong/i.test(txt) || !/Imagery|Map data/.test(txt);
  check("Maps Embed API renders (satellite place)", f && !bad, bad ? txt.replace(/\s+/g, " ").slice(0, 160) : "embed loaded");
  await p.screenshot({ path: "scripts/raw/google/embed-contact.png" });
});

// 8a. Places API (New) REST with the dedicated Places key
await probe("/__probe/places", `<p>places</p>`, async (p) => {
  const r = await p.evaluate(async (key) => {
    const res = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key },
      body: JSON.stringify({ input: "Gharo", sessionToken: crypto.randomUUID(), includedRegionCodes: ["pk"], locationBias: { circle: { center: { latitude: 24.742, longitude: 67.5931 }, radius: 50000 } } }),
    });
    const j = await res.json().catch(() => ({}));
    return { status: res.status, n: j.suggestions?.length ?? 0, first: j.suggestions?.[0]?.placePrediction?.text?.text ?? "", id: j.suggestions?.[0]?.placePrediction?.placeId ?? "", err: j.error?.message ?? "" };
  }, K.places);
  check("Places API (New) autocomplete — dedicated Places key", r.status === 200 && r.n > 0, r.err || `${r.n} suggestions, first: ${r.first}`);
  if (r.id) {
    const d = await p.evaluate(async ([key, id]) => {
      const res = await fetch(`https://places.googleapis.com/v1/places/${id}`, { headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": "id,location,displayName" } });
      const j = await res.json().catch(() => ({}));
      return { status: res.status, lat: j.location?.latitude, lng: j.location?.longitude, err: j.error?.message ?? "" };
    }, [K.places, r.id]);
    check("Places API (New) place details (location only)", d.status === 200 && Number.isFinite(d.lat), d.err || `lat ${d.lat?.toFixed(3)}, lng ${d.lng?.toFixed(3)}`);
  }
});

// 8b. Places via the shared Maps JS loader key
await probe("/__probe/places-js", `${loader()}<script>
(async()=>{try{const {AutocompleteSuggestion,AutocompleteSessionToken}=await google.maps.importLibrary("places");
const r=await AutocompleteSuggestion.fetchAutocompleteSuggestions({input:"Gharo",sessionToken:new AutocompleteSessionToken(),includedRegionCodes:["pk"]});
window.__n=r.suggestions.length}catch(e){window.__err=String(e.message||e)}})();</script>`, async (p) => {
  await p.waitForFunction(() => window.__n !== undefined || window.__err, null, { timeout: 30000 }).catch(() => {});
  const s = await p.evaluate(() => ({ n: window.__n, err: window.__err ?? "" }));
  check("Places (New) through the shared Maps JS key", s.n > 0, s.err || `${s.n} suggestions`);
});

await b.close();
await fs.writeFile("scripts/raw/google/live-check.json", JSON.stringify(results, null, 2));
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.filter((r) => !r.name.startsWith("_")).length - failed}/${results.filter((r) => !r.name.startsWith("_")).length} live checks passed (origin ${ORIGIN})`);
