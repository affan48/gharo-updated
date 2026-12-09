// Regional map update (2026-12-09) — targeted tests: five locations, coordinates, chapter integration, N-5 link,
// public representation (homepage map + Location Intelligence), admin editing + persistence + revalidation.
// Google requests are blocked (no quota use). The admin edit is reverted at the end.
//   node scripts/regional-map-test.mjs [baseUrl]
import { chromium } from "playwright-core";
import fs from "node:fs";
import mariadb from "mariadb";
import { config } from "dotenv";

config({ path: ".env.local", override: false });
const BASE = process.argv[2] ?? "http://localhost:3200";
const cred = {};
if (fs.existsSync(".devdb/credentials.local"))
  for (const l of fs.readFileSync(".devdb/credentials.local", "utf8").split(/\r?\n/)) {
    const m = /^(TEST_ADMIN_[A-Z]+)=(.*)$/.exec(l.trim());
    if (m) cred[m[1]] = m[2];
  }
for (const k of ["TEST_ADMIN_EMAIL", "TEST_ADMIN_PASSWORD"]) if (process.env[k]) cred[k] = process.env[k];
let pass = 0, fail = 0;
const check = (name, ok, info = "") => (ok ? pass++ : fail++, console.log(`${ok ? "PASS" : "FAIL"}  ${name}${info ? `  (${info})` : ""}`));
const get = (p) => fetch(BASE + p, { redirect: "manual" });
const text = (html) => html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ").replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ");

const u = new URL(process.env.DATABASE_URL);
const db = await mariadb.createConnection({ host: u.hostname, port: Number(u.port || 3306), user: decodeURIComponent(u.username), password: decodeURIComponent(u.password), database: u.pathname.slice(1), bigIntAsNumber: true, decimalAsNumber: true });

/* ---------------- 1. database: the five locations ---------------- */
const EXPECT = [
  { id: "cafe-imran", lat: 24.7410053, lng: 67.5889364, precision: "exact", kind: "landmark" },
  { id: "big-tree-farmhouse", lat: 24.7436466, lng: 67.7307531, precision: "exact", kind: "recreation" },
  { id: "arabian-sea-country-club", lat: 24.8302625, lng: 67.3868594, precision: "exact", kind: "recreation" },
  { id: "byd-plant", lat: 24.7409, lng: 67.581, precision: "approximate", kind: "industrial", status: "under-construction" },
  { id: "dhabeji-sez", lat: 24.8116, lng: 67.4991, precision: "approximate", kind: "industrial", status: "under-construction" },
];
for (const e of EXPECT) {
  const r = (await db.query("SELECT * FROM map_locations WHERE id = ?", [e.id]))[0];
  check(`DB ${e.id}: present, published, visible`, !!r && r.status === "published" && r.visible === 1);
  if (!r) continue;
  check(`DB ${e.id}: coordinates ${e.lat}, ${e.lng}`, Math.abs(r.lat - e.lat) < 1e-6 && Math.abs(r.lng - e.lng) < 1e-6, `${r.lat}, ${r.lng}`);
  check(`DB ${e.id}: precision ${e.precision}, kind ${e.kind}`, r.precision === e.precision && r.kind === e.kind);
  if (e.status) check(`DB ${e.id}: status ${e.status}`, r.infra_status === e.status);
  if (e.precision === "approximate") check(`DB ${e.id}: no invented boundary`, r.boundary === null);
}
const dupNames = await db.query("SELECT name, COUNT(*) c FROM map_locations GROUP BY name HAVING c > 1");
check("DB: no duplicate location names", dupNames.length === 0, dupNames.map((d) => d.name).join(", "));
const near = await db.query(
  "SELECT a.id a, b.id b FROM map_locations a JOIN map_locations b ON a.id < b.id WHERE ABS(a.lat - b.lat) < 0.0005 AND ABS(a.lng - b.lng) < 0.0005"
);
check("DB: co-located markers are only the documented indicative ones", near.every((n) => ["dhabeji|dhabeji-sez", "byd-plant|gharo"].includes([n.a, n.b].sort().join("|"))), near.map((n) => `${n.a}=${n.b}`).join(", "));
const route = (await db.query("SELECT * FROM map_routes WHERE id = 'n5-dhabeji-gharo'"))[0];
const line = route ? (typeof route.lines === "string" ? JSON.parse(route.lines) : route.lines)[0] : [];
check("DB route n5-dhabeji-gharo: existing, animated, OSM geometry (≥100 vertices)", !!route && route.infra_status === "existing" && route.animated === 1 && line.length >= 100, `${line.length} vertices`);
const km = line.reduce((s, p, i) => (i ? s + Math.hypot((p[0] - line[i - 1][0]) * 101.2, (p[1] - line[i - 1][1]) * 111.0) : 0), 0);
check("route length matches the corridor's Dhabeji→Gharo leg (11.2 km ± 0.5)", Math.abs(km - 11.2) < 0.5, `${km.toFixed(2)} km`);
const ends = line.length ? [line[0], line[line.length - 1]] : [];
check("route starts at Dhabeji and ends at Gharo on the N-5 (≤ 0.3 km)", ends.length === 2 && Math.hypot((ends[0][0] - 67.50126) * 101.2, (ends[0][1] - 24.81141) * 111) < 0.3 && Math.hypot((ends[1][0] - 67.58144) * 101.2, (ends[1][1] - 24.74192) * 111) < 0.3);
const chapters = await db.query("SELECT n, title, labels, routes FROM connectivity_chapters WHERE status = 'published' AND visible = 1 ORDER BY position");
const parse = (v) => (typeof v === "string" ? JSON.parse(v) : v) ?? [];
const chap = (t) => chapters.find((c) => c.title === t);
check("Industrial chapter lists BYD + DSEZ and animates the N-5 link", parse(chap("Industrial Connectivity")?.labels).includes("byd-plant") && parse(chap("Industrial Connectivity")?.labels).includes("dhabeji-sez") && parse(chap("Industrial Connectivity")?.routes).includes("n5-dhabeji-gharo"));
check("CPEC chapter lists BYD + DSEZ and animates the N-5 link", parse(chap("CPEC & Industrial Connectivity")?.labels).includes("byd-plant") && parse(chap("CPEC & Industrial Connectivity")?.labels).includes("dhabeji-sez") && parse(chap("CPEC & Industrial Connectivity")?.routes).includes("n5-dhabeji-gharo"));
check("Surrounding Region chapter reveals Café Imran + Big Tree Farmhouse", ["cafe-imran", "big-tree-farmhouse"].every((id) => parse(chap("The Surrounding Region")?.labels).includes(id)));
check("Port chapter reveals Arabian Sea Country Club", parse(chap("Port Connectivity")?.labels).includes("arabian-sea-country-club"));
check("Greater Regional chapter is the all-locations overview (*)", parse(chap("Greater Regional Connectivity")?.labels).includes("*"));
check("still nine chapters (no extra chapters for the new locations)", chapters.length === 9, String(chapters.length));
const allIds = new Set((await db.query("SELECT id FROM map_locations")).map((r) => r.id));
const missing = chapters.flatMap((c) => parse(c.labels).filter((id) => id !== "*" && !allIds.has(id)));
check("every chapter label refers to an existing location", missing.length === 0, missing.join(", "));

/* ---------------- 2. public pages ---------------- */
const eligible = (await db.query("SELECT id, name FROM map_locations WHERE status = 'published' AND visible = 1")).map((r) => r);
const home = await (await get("/")).text();
const homeMissing = eligible.filter((l) => !home.includes(l.id));
check(`homepage map receives all ${eligible.length} eligible locations`, homeMissing.length === 0, homeMissing.map((l) => l.id).join(", "));
const li = text(await (await get("/location-intelligence")).text());
for (const name of ["Café Imran", "Big Tree Farmhouse", "Arabian Sea Country Club", "BYD – Mega Motor NEV Plant", "Dhabeji Special Economic Zone"]) check(`Location Intelligence lists "${name}"`, li.includes(name));
const geo = await (await get("/api/geo")).json();
check("/api/geo serves the N-5 link route", geo.routes.some((r) => r.id === "n5-dhabeji-gharo" && r.animated));

/* ---------------- 3. admin editing, persistence and live update ---------------- */
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route(/googleapis\.com|gstatic\.com|google\.com\/maps|maps\.google/, (r) => r.abort());
const p = await ctx.newPage();
const errors = [];
p.on("pageerror", (e) => errors.push(e.message.slice(0, 160)));
if (cred.TEST_ADMIN_EMAIL) {
  await p.goto(BASE + "/admin/login", { waitUntil: "load" });
  await p.fill("#email", cred.TEST_ADMIN_EMAIL);
  await p.fill("#password", cred.TEST_ADMIN_PASSWORD);
  await p.click('button:has-text("Sign in")');
  await p.waitForURL("**/admin", { timeout: 60000, waitUntil: "commit" });
  await p.waitForTimeout(1000);
  for (const path of ["/admin/map", "/admin/map/chapters", "/admin/map/layers", "/admin/map/locations/byd-plant", "/admin/map/locations/dhabeji-sez"]) {
    const res = await p.goto(BASE + path, { waitUntil: "load" });
    check(`admin ${path} loads`, res?.status() === 200 && !(await p.isVisible("text=/This page couldn.t load/")));
  }
  await p.goto(BASE + "/admin/map", { waitUntil: "load" });
  const list = await p.locator("body").innerText();
  check("admin location list shows all five", ["Café Imran", "Big Tree Farmhouse", "Arabian Sea Country Club", "BYD – Mega Motor NEV Plant", "Dhabeji Special Economic Zone"].every((n) => list.includes(n)));
  await p.goto(BASE + "/admin/map/layers", { waitUntil: "load" });
  check("admin layers list the N-5 link route", (await p.locator("body").innerText()).includes("Dhabeji – Gharo industrial link"));

  await p.goto(BASE + "/admin/map/locations/cafe-imran", { waitUntil: "load" });
  await p.waitForTimeout(1500);
  check("editor loads Café Imran (name, category, coordinates)", (await p.inputValue("#f-name")) === "Café Imran" && (await p.inputValue("#f-kind")) === "landmark" && Math.abs(Number(await p.inputValue("#f-lat")) - 24.7410053) < 1e-6);
  const original = await p.inputValue("#f-summary");
  const marker = `zz-regional-test-${Date.now()}`;
  const save = async () => {
    await Promise.all([p.waitForResponse((res) => res.request().method() === "POST" && res.url().includes("/admin/map/locations/"), { timeout: 30000 }), p.click("button:has-text('Save changes')")]);
    await p.waitForTimeout(800);
  };
  await p.fill("#f-summary", `${original} ${marker}`);
  await save();
  const persisted = (await db.query("SELECT summary FROM map_locations WHERE id = 'cafe-imran'"))[0].summary;
  check("admin edit persisted to the database", persisted.includes(marker));
  check("edit appears on Location Intelligence without a rebuild", text(await (await get("/location-intelligence")).text()).includes(marker));
  check("edit reaches the homepage map data without a rebuild", (await (await get("/")).text()).includes(marker));
  await p.fill("#f-summary", original);
  await save();
  check("admin edit reverted", (await db.query("SELECT summary FROM map_locations WHERE id = 'cafe-imran'"))[0].summary === original && !text(await (await get("/location-intelligence")).text()).includes(marker));
} else check("admin checks (TEST_ADMIN_* not set)", false);
check("no page errors in admin", errors.length === 0, errors[0]);
await b.close();
await db.end();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
