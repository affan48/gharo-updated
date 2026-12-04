// Map provider health / fallback test — Google quota and failures are MOCKED; no live Google request ever completes.
// Every request to Google is intercepted and aborted (counted), and quota exhaustion is simulated by seeding the
// browser's persisted circuit breaker (localStorage "gp-map-health-v1"), exactly as health.ts writes it.
// Usage: node scripts/map-health-test.mjs [baseUrl]
import { chromium } from "playwright-core";

const BASE = process.argv[2] ?? "http://localhost:3200";
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
let pass = 0, fail = 0;
const check = (name, ok, info = "") => (ok ? pass++ : fail++, console.log(`${ok ? "✓" : "✗"} ${name}${info ? `  (${info})` : ""}`));

/* ---------------- beacon endpoint (no browser) ---------------- */
const post = (body, headers = {}) => fetch(BASE + "/api/map-health", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.7", ...headers }, body });
check("beacon: valid report accepted", (await post(JSON.stringify({ provider: "g2d", kind: "temporary", reason: `qa-test ${"AI" + "za" + "X".repeat(30)} ?key=abc` }))).status === 204);
check("beacon: malformed JSON rejected", (await post("{not json")).status === 400);
check("beacon: unknown provider rejected", (await post(JSON.stringify({ provider: "evil", kind: "quota" }))).status === 422);
check("beacon: oversized payload rejected", (await post(JSON.stringify({ provider: "g2d", kind: "quota", reason: "x".repeat(3000) }))).status === 413);
check("beacon: GET not allowed", (await fetch(BASE + "/api/map-health")).status === 405);

/* ---------------- browser ---------------- */
const browser = await chromium.launch({ executablePath: CHROME, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const HOUR = 3600_000;
function seed(p) {
  const now = Date.now();
  const all = Object.fromEntries(["g2d", "g3d", "places", "embed", "mlSat", "mlTerrain"].map((k) => [k, { state: "unknown", failures: 0 }]));
  return { v: 1, epoch: 0, p: { ...all, ...p(now) }, counts: {}, since: now };
}
async function session(store) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const google = { js: 0, embed: 0, other: 0 };
  await ctx.route(/googleapis\.com|gstatic\.com|google\.com\/maps|maps\.google/, (r) => {
    const u = r.request().url();
    if (/maps\/api\/js/.test(u)) google.js++;
    else if (/\/maps\/embed/.test(u)) google.embed++;
    else google.other++;
    return r.abort();
  });
  // health beacons from these synthetic sessions are not stored (keeps Admin → API Health clean)
  await ctx.route(/\/api\/map-health/, (r) => r.fulfill({ status: 204 }));
  await ctx.addInitScript((s) => {
    sessionStorage.setItem("gp-intro", "1");
    if (s && !sessionStorage.getItem("seeded")) {
      localStorage.setItem("gp-map-health-v1", JSON.stringify(s));
      sessionStorage.setItem("seeded", "1");
    }
  }, store);
  const page = await ctx.newPage();
  const errors = [];
  const hydration = [];
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 200)));
  // React hydration mismatches (#418/#423/#425) are logged as console errors in production builds
  page.on("console", (m) => m.type() === "error" && /Minified React error #(418|423|425)|Hydration/i.test(m.text()) && hydration.push(`${page.url()} ${m.text().slice(0, 120)}`));
  return { ctx, page, google, errors, hydration };
}
async function openExplorer(page) {
  await page.goto(BASE + "/", { waitUntil: "load", timeout: 120000 });
  await page.waitForTimeout(1500);
  await page.locator("#land-explorer").scrollIntoViewIfNeeded({ timeout: 60000 });
  await page.waitForTimeout(800);
  const ex = page.locator("[data-land-explorer]").first();
  await ex.scrollIntoViewIfNeeded({ timeout: 60000 });
  // record every renderer switch the visitor would see
  await page.evaluate(() => {
    const host = document.querySelector("[data-renderer-active]");
    window.__switches = [host?.getAttribute("data-renderer-active")];
    if (host) new MutationObserver(() => window.__switches.push(host.getAttribute("data-renderer-active"))).observe(host, { attributes: true, attributeFilter: ["data-renderer-active"] });
  });
}
const renderer = (page) => page.locator("[data-renderer-active]").first().getAttribute("data-renderer-active");
const switches = (page) => page.evaluate(() => window.__switches ?? []);

// 1) Quota exhausted for Google 2D + 3D (persisted breaker): no Google map script is requested at all, the open-data
//    map is chosen before mounting, and it never switches.
{
  const s = await session(seed((now) => ({ g2d: { state: "quota", kind: "quota", failures: 1, until: now + HOUR, lastFail: now }, g3d: { state: "quota", kind: "quota", failures: 1, until: now + HOUR, lastFail: now } })));
  await openExplorer(s.page);
  await s.page.waitForTimeout(15000);
  check("quota (2D+3D): no Google Maps JS request", s.google.js === 0, `js=${s.google.js}`);
  check("quota (2D+3D): open-data renderer active", (await renderer(s.page)) === "ml", await renderer(s.page));
  const sw = await switches(s.page);
  check("quota (2D+3D): no renderer switching (no flicker)", new Set(sw).size <= 1, sw.join("→"));
  check("quota (2D+3D): no page errors", s.errors.length === 0, s.errors[0]);
  // the breaker persists across page views
  await s.page.reload({ waitUntil: "load" });
  await s.page.waitForTimeout(6000);
  check("quota (2D+3D): still no Google request after reload", s.google.js === 0, `js=${s.google.js}`);
  // Embed is independent of the JS-API quota: the contact map may still use it
  await s.page.goto(BASE + "/contact", { waitUntil: "load" });
  await s.page.locator("iframe, [data-contact-map], section").last().scrollIntoViewIfNeeded().catch(() => {});
  await s.page.waitForTimeout(6000);
  console.log(`  info: contact page Embed requests while JS-API quota is exhausted: ${s.google.embed} (attempted only when an Embed key is configured)`);
  // the breaker state lives in localStorage (invisible to the server): pages that render maps immediately must
  // still hydrate without a server/client mismatch
  for (const path of ["/location-intelligence", "/contact", "/properties", "/"]) {
    await s.page.goto(BASE + path, { waitUntil: "load", timeout: 120000 });
    await s.page.waitForTimeout(4000);
  }
  check("quota (2D+3D): no React hydration errors on /map, /contact, /properties, /", s.hydration.length === 0, s.hydration[0]);
  check("quota (2D+3D): still no Google Maps JS request on other pages", s.google.js === 0, `js=${s.google.js}`);
  await s.ctx.close();
}

// 2) Only 2D quota exhausted: 3D is still attempted (independent providers) — one script request, no 2D fallback.
{
  const s = await session(seed((now) => ({ g2d: { state: "quota", kind: "quota", failures: 1, until: now + HOUR, lastFail: now } })));
  await openExplorer(s.page);
  await s.page.waitForTimeout(8000);
  const mode = await s.page.locator("[data-renderer-active]").first().getAttribute("data-mode");
  if (mode === "3d") check("2D quota only: Google 3D still attempted", s.google.js >= 1, `js=${s.google.js}`);
  else console.log(`  info: default explorer mode is "${mode}" (not 3D) — 3D independence check skipped`);
  check("2D quota only: Maps JS loaded at most once", s.google.js <= 1, `js=${s.google.js}`);
  await s.ctx.close();
}

// 3) Fresh browser, Google unreachable (script blocked): exactly one attempt, one transition to the fallback,
//    and the next page view does not try again (breaker persisted).
{
  const s = await session(null);
  await openExplorer(s.page);
  await s.page.waitForTimeout(20000);
  const sw = await switches(s.page);
  const final = await renderer(s.page);
  check("Google blocked: ends on the open-data map", final === "ml", final);
  check("Google blocked: at most one visible transition", sw.filter((v, i) => i && v !== sw[i - 1]).length <= 1, sw.join("→"));
  check("Google blocked: Maps JS requested at most once", s.google.js <= 1, `js=${s.google.js}`);
  const before = s.google.js;
  const stored = await s.page.evaluate(() => JSON.parse(localStorage.getItem("gp-map-health-v1") || "null"));
  const opened = stored && ["g2d", "g3d"].some((k) => stored.p[k]?.until > Date.now());
  check("Google blocked: failure persisted in the breaker", before === 0 || !!opened, JSON.stringify(stored?.p?.g3d ?? stored?.p?.g2d ?? {}).slice(0, 120));
  await s.page.reload({ waitUntil: "load" });
  await openExplorer(s.page);
  await s.page.waitForTimeout(8000);
  check("Google blocked: no retry on the next page view", s.google.js === before, `js before=${before} after=${s.google.js}`);
  check("Google blocked: no page errors", s.errors.length === 0, s.errors[0]);
  await s.ctx.close();
}

// 4) Breaker cooldown elapsed: a single controlled re-check is allowed.
{
  const s = await session(seed((now) => ({ g2d: { state: "quota", kind: "quota", failures: 1, until: now - 1000, lastFail: now - HOUR }, g3d: { state: "quota", kind: "quota", failures: 1, until: now - 1000, lastFail: now - HOUR } })));
  await openExplorer(s.page);
  await s.page.waitForTimeout(10000);
  check("cooldown elapsed: one re-check attempt", s.google.js === 1, `js=${s.google.js}`);
  const stored = await s.page.evaluate(() => JSON.parse(localStorage.getItem("gp-map-health-v1") || "null"));
  const g = stored?.p?.g3d?.until > Date.now() ? stored.p.g3d : stored?.p?.g2d;
  check("cooldown elapsed: failed re-check re-opens the breaker with a longer cooldown", !!g && g.until - Date.now() > 2 * 60_000 - 5000 && g.failures >= 2, g ? `failures=${g.failures} cooldown≈${Math.round((g.until - Date.now()) / 60000)}min` : "no state");
  await s.ctx.close();
}

await browser.close();

// rate limit last (it only affects the synthetic IP used above)
let limited = false;
for (let i = 0; i < 40 && !limited; i++) limited = (await post(JSON.stringify({ provider: "mlSat", kind: "ok", reason: "qa-test" }))).status === 429;
check("beacon: per-IP rate limit enforced", limited);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
