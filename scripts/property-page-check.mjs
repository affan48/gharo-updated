// Property detail page + admin listing corrections — end-to-end check (local only).
// Creates temporary "zz-test-*" properties through the admin UI, verifies the public pages, edits one,
// and leaves cleanup to scripts/property-page-cleanup.mts. Never prints API keys.
// Usage: node scripts/property-page-check.mjs   (server on BASE, default http://localhost:3000)
import { chromium } from "playwright-core";
import fs from "node:fs/promises";
import { readFileSync, existsSync } from "node:fs";

const BASE = process.env.BASE ?? "http://localhost:3000";
const OUT = process.env.SHOTS ?? "deploy/screenshots/property-corrections";
await fs.mkdir(OUT, { recursive: true });
const env = existsSync(".devdb/credentials.local") ? Object.fromEntries(readFileSync(".devdb/credentials.local", "utf8").split(/\r?\n/).filter((l) => l.startsWith("TEST_")).map((l) => l.split(/=(.*)/s).slice(0, 2))) : {};
const email = process.env.TEST_ADMIN_EMAIL ?? env.TEST_ADMIN_EMAIL;
const password = process.env.TEST_ADMIN_PASSWORD ?? env.TEST_ADMIN_PASSWORD;
if (!email || !password) throw new Error("TEST_ADMIN_EMAIL / TEST_ADMIN_PASSWORD not set");

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  ok ? pass++ : fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail && !ok ? " — " + detail : ""}`);
};

const b = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const desktop = { viewport: { width: 1440, height: 900 } };
const mobile = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };

const TESTS = [
  { slug: "zz-test-coords-only", title: "ZZ Test Coordinates Only", lat: 24.801234, lng: 67.612345, address: "Plot 7, Deh Test, Gharo (TEST)", featured: "/images/aerial/coast.webp", gallery: 2 },
  { slug: "zz-test-with-boundary", title: "ZZ Test With Boundary", lat: 24.705, lng: 67.705, address: "", featured: "/images/aerial/dhabeji.webp", gallery: 1, boundary: "67.7040, 24.7040\n67.7060, 24.7040\n67.7060, 24.7060\n67.7040, 24.7060" },
  { slug: "zz-test-no-location", title: "ZZ Test No Location", lat: 0, lng: 0, address: "", featured: "/images/aerial/thatta.webp", gallery: 0 },
];

/* ---------------------------------- admin: create ---------------------------------- */
const ctx = await b.newContext(desktop);
const a = await ctx.newPage();
await a.goto(BASE + "/admin/login", { waitUntil: "load" });
await a.fill("#email", email);
await a.fill("#password", password);
await a.click('button:has-text("Sign in")');
await a.waitForURL("**/admin", { timeout: 30000, waitUntil: "commit" });

const ids = {};
for (const t of TESTS) {
  await a.goto(BASE + "/admin/properties/new", { waitUntil: "load" });
  await a.fill("#f-title", t.title);
  await a.fill("#f-slug", t.slug);
  await a.selectOption("#f-status", "published");
  await a.fill("#f-area_value", "2");
  await a.fill("#f-locality", "Gharo (TEST)");
  await a.fill("#f-address", t.address);
  await a.fill("#f-lat", String(t.lat));
  await a.fill("#f-lng", String(t.lng));
  await a.fill("#f-summary", `Temporary test listing ${t.slug}.`);
  await a.locator('#f-featured_image').fill(t.featured);
  if (t.boundary) {
    await a.locator('summary:has-text("Enter coordinates manually")').click();
    await a.locator('textarea[placeholder^="One point per line"]').fill(t.boundary);
    await a.locator('button:has-text("Apply coordinates")').click();
  }
  for (let g = 0; g < t.gallery; g++) {
    // upload a uniquely named temporary image (auto-selected after a single-file upload)
    await a.locator('button:has-text("Add gallery image (upload or library)")').click();
    const dlg = a.locator('[role="dialog"][aria-label="Media library"]');
    const src = ["gharo", "port-qasim", "corridor"][g % 3];
    await dlg.locator('input[type="file"]').setInputFiles({ name: `zz-test-${t.slug.slice(8)}-${g + 1}.webp`, mimeType: "image/webp", buffer: readFileSync(`public/images/aerial/${src}.webp`) });
    await dlg.waitFor({ state: "detached", timeout: 60000 });
    await a.fill(`input[aria-label="Alt text for image ${g + 1}"]`, `${t.title} gallery ${g + 1} alt`);
  }
  if (t.gallery === 2) {
    // reorder: move image 2 earlier, check order swapped in the editor
    const before = await a.locator('img[class*="aspect-[4/3]"]').evaluateAll((els) => els.map((e) => e.getAttribute("src")));
    await a.click('button[aria-label="Move image 2 earlier"]');
    const after = await a.locator('img[class*="aspect-[4/3]"]').evaluateAll((els) => els.map((e) => e.getAttribute("src")));
    check(`[admin] gallery reorder swaps images (${t.slug})`, before.length === 2 && after[0] === before[1] && after[1] === before[0]);
    t.galleryOrder = after;
  }
  await a.click('button[type="submit"]');
  await a.waitForURL(/\/admin\/properties\/[0-9a-f-]{36}$/, { timeout: 30000 }).catch(() => {});
  const m = a.url().match(/properties\/([0-9a-f-]{36})$/);
  check(`[admin] created ${t.slug}`, !!m, a.url());
  if (m) ids[t.slug] = m[1];
  if (t.slug === "zz-test-coords-only") await a.screenshot({ path: `${OUT}/admin-property-form.png`, fullPage: true });
}

/* ---------------------------------- frontend checks ---------------------------------- */
async function inspect(slug, vp, tag) {
  const c = await b.newContext(vp);
  const p = await c.newPage();
  const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  const res = await p.goto(`${BASE}/properties/${slug}`, { waitUntil: "load" });
  await p.waitForTimeout(3500);
  const heroImg = await p.locator('[aria-roledescription="carousel"] img').first().getAttribute("src");
  const heroAlt = await p.locator('[aria-roledescription="carousel"] img').first().getAttribute("alt");
  const heroBottom = await p.locator('[aria-roledescription="carousel"]').evaluate((e) => e.getBoundingClientRect().bottom + scrollY);
  // any map/iframe/map placeholder positioned over the hero = the reported bug
  const overlay = await p.evaluate((hb) => {
    const els = [...document.querySelectorAll(".gm-style, .maplibregl-map, iframe, [class*='animate-pulse']")];
    return els.filter((e) => { const r = e.getBoundingClientRect(); return r.height > 50 && r.top + scrollY < hb - 10; }).length;
  }, heroBottom);
  const mapH = await p.locator("#map-h").textContent().catch(() => null);
  const dir = await p.locator('a:has-text("Get directions")').first().getAttribute("href").catch(() => null);
  const text = await p.locator("main, article").first().innerText();
  // scroll the map section into view so it mounts
  await p.locator("#map-h").scrollIntoViewIfNeeded().catch(() => {});
  await p.waitForTimeout(7000);
  const maps = await p.evaluate(() => document.querySelectorAll(".gm-style, .maplibregl-map, gmp-map-3d").length);
  await p.screenshot({ path: `${OUT}/${slug}-${tag}.png`, fullPage: false });
  await p.evaluate(() => scrollTo(0, 0));
  await p.waitForTimeout(800);
  await p.screenshot({ path: `${OUT}/${slug}-${tag}-hero.png` });
  await c.close();
  return { status: res?.status(), heroImg, heroAlt, overlay, mapH, dir, text, maps, errs };
}

for (const t of TESTS) {
  for (const [vp, tag] of [[desktop, "desktop"], [mobile, "mobile"]]) {
    const r = await inspect(t.slug, vp, tag);
    const k = `[${tag}] ${t.slug}`;
    check(`${k} page 200`, r.status === 200, String(r.status));
    check(`${k} hero shows its own featured image`, (r.heroImg ?? "").includes(encodeURIComponent(t.featured)) || (r.heroImg ?? "").includes(t.featured), r.heroImg);
    check(`${k} no map above or over the hero`, r.overlay === 0, `${r.overlay} element(s)`);
    check(`${k} no page errors`, r.errs.length === 0, r.errs.join(" | "));
    if (t.lat === 0 && t.lng === 0) {
      check(`${k} location-unavailable message`, /Location unavailable/.test(r.text));
      check(`${k} no directions link without coordinates`, r.dir === null);
      check(`${k} no map rendered without coordinates`, r.maps === 0, String(r.maps));
    } else {
      check(`${k} map heading "Explore the Property Location"`, r.mapH?.trim() === "Explore the Property Location", r.mapH);
      check(`${k} no land cutting explorer / fake plots`, !/Land cutting explorer|Select plot/i.test(r.text));
      check(`${k} directions use this property's coordinates`, !!r.dir && r.dir.includes(`destination=${t.lat}`) && r.dir.includes(`${t.lng}`), r.dir);
      check(`${k} exactly one map on the page`, r.maps === 1, String(r.maps));
      if (t.address) check(`${k} full address shown`, r.text.includes(t.address));
    }
    if (t.galleryOrder && tag === "desktop") check(`${k} 3 images in slider (featured + 2)`, /01 \/ 03/.test(r.text), "counter");
  }
}

// existing property with a real land project → land cutting explorer, directions to the property
{
  const r = await inspect("gharo-n5-industrial-frontage", desktop, "desktop");
  check("[desktop] land project property keeps 'Fly to the land' explorer", r.mapH?.trim() === "Fly to the land and explore its layout", r.mapH);
  check("[desktop] land project property: no map over hero", r.overlay === 0);
  check("[desktop] land project property: one map", r.maps === 1, String(r.maps));
  const r2 = await inspect("dhabeji-industrial-plot", mobile, "mobile");
  check("[mobile] boundary-only property shows 'Explore the Property Location' (no fake plots)", r2.mapH?.trim() === "Explore the Property Location" && !/Select plot/.test(r2.text), r2.mapH);
}

/* ---------------------------------- edit → frontend updates (no rebuild) ---------------------------------- */
{
  const id = ids["zz-test-coords-only"];
  if (id) {
    await a.goto(`${BASE}/admin/properties/${id}`, { waitUntil: "load" });
    await a.fill("#f-lat", "24.811111");
    await a.locator("#f-featured_image").fill("/images/aerial/fields.webp");
    await a.fill("#f-address", "Plot 9, Deh Test, Gharo (TEST, edited)");
    await a.click('button[type="submit"]');
    await a.waitForTimeout(3000);
    const r = await inspect("zz-test-coords-only", desktop, "desktop-after-edit");
    check("[edit] featured image updated on frontend", (r.heroImg ?? "").includes("fields.webp"), r.heroImg);
    check("[edit] directions follow the edited latitude", (r.dir ?? "").includes("destination=24.811111"), r.dir);
    check("[edit] edited address shown", r.text.includes("Plot 9, Deh Test, Gharo (TEST, edited)"));
  }
}

await b.close();
await fs.writeFile(`${OUT}/ids.json`, JSON.stringify(ids, null, 2));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
