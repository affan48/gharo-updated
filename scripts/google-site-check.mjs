// Live Google Maps checks on the real site pages (production build on http://localhost:3000 —
// the origin allowed by the key's website restriction).   node scripts/google-site-check.mjs [baseUrl]
// Distinguishes REAL Google rendering from the MapLibre fallback, and tests the fallback by blocking Google.
import { chromium } from "playwright-core";
import fs from "node:fs/promises";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });
const KEYS = ["NEXT_PUBLIC_GOOGLE_MAPS_API_KEY", "NEXT_PUBLIC_GOOGLE_MAPS_EMBED_API_KEY", "NEXT_PUBLIC_GOOGLE_PLACES_API_KEY"].map((k) => process.env[k]).filter(Boolean);
const redact = (s) => KEYS.reduce((t, k) => t.split(k).join("[KEY]"), String(s));
const BASE = process.argv[2] ?? "http://localhost:3000";
const OUT = "scripts/raw/google";
await fs.mkdir(OUT, { recursive: true });
const results = [];
const check = (name, ok, extra = "") => {
  results.push({ name, ok: !!ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? " — " + redact(extra) : ""}`);
};
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });

async function ctxFor(mobile, { blockGoogle = false } = {}) {
  const ctx = await b.newContext(mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => sessionStorage.setItem("gp-intro", "1"));
  const counts = { mapsJs: 0, tiles: 0, places: 0, embed: 0 };
  await ctx.route(/googleapis\.com|gstatic\.com|google\.com\/maps/, (route) => {
    const u = route.request().url();
    if (blockGoogle) return route.abort();
    if (/maps\.googleapis\.com\/maps\/api\/js\?/.test(u) && u.includes("callback=")) counts.mapsJs++; // bootstrap script only
    if (u.includes("places.googleapis.com")) counts.places++;
    if (u.includes("/maps/embed")) counts.embed++;
    return route.continue();
  });
  return { ctx, counts };
}
const watch = (p) => {
  const errs = [];
  p.on("pageerror", (e) => errs.push(`pageerror: ${e.message}`));
  p.on("console", (m) => {
    const t = m.text();
    if (m.type() === "error" && !/status of 404/.test(t)) errs.push(`console: ${t.slice(0, 200)}`);
    if (/MapError|RefererNotAllowed|ApiNotActivated|InvalidKey|BillingNotEnabled|ApiTargetBlocked/.test(t)) errs.push(`google: ${t.slice(0, 200)}`);
  });
  return errs;
};
const googleState = (p) =>
  p.evaluate(() => ({
    map2d: document.querySelectorAll(".gm-style").length,
    map3d: document.querySelectorAll("gmp-map-3d").length,
    tiles: [...document.querySelectorAll(".gm-style img")].filter((i) => /googleapis|google\.com|gstatic/.test(i.src)).length,
    fallbackNote: !!document.querySelector('[role="note"]') && /Open-data map/.test(document.body.innerText),
    maplibre: document.querySelectorAll(".maplibregl-map").length,
  }));

try {
  /* ---------------- 1. homepage land explorer: Google 3D + fly-in + plots ---------------- */
  for (const mobile of [false, true]) {
    const tag = mobile ? "mobile" : "desktop";
    const { ctx, counts } = await ctxFor(mobile);
    const p = await ctx.newPage();
    const errs = watch(p);
    await p.goto(BASE + "/", { waitUntil: "load", timeout: 90000 });
    await p.waitForTimeout(3000);
    check(`[${tag}] homepage does not load Google Maps on first render`, counts.mapsJs === 0, `${counts.mapsJs} Maps JS requests before scrolling`);
    const y = await p.evaluate(() => { const h = [...document.querySelectorAll("h2")].find((e) => /See The Land/i.test(e.textContent ?? "")); return h ? h.getBoundingClientRect().top + scrollY - 80 : 0; });
    await p.evaluate((y) => window.scrollTo(0, y), y);
    await p.waitForSelector("[data-land-explorer]", { timeout: 30000 }).catch(() => {});
    const ex = await p.evaluate(() => { const e = document.querySelector("[data-land-explorer]"); return e ? e.getBoundingClientRect().top + scrollY - 60 : 0; });
    await p.evaluate((y) => window.scrollTo(0, y), ex);
    await p.waitForFunction(() => document.querySelector("gmp-map-3d"), null, { timeout: 30000 }).catch(() => {});
    await p.waitForTimeout(16000); // fly-in + boundary + plot reveal
    const s = await googleState(p);
    const prov = await p.getAttribute("[data-land-explorer]", "data-provider").catch(() => null);
    const plots3d = await p.evaluate(() => document.querySelectorAll("gmp-polygon-3d-interactive, gmp-polygon-3d").length);
    check(`[${tag}] land explorer renders Google 3D (not the fallback)`, prov === "google" && s.map3d >= 1 && !s.fallbackNote, `provider=${prov} 3d=${s.map3d} maplibre=${s.maplibre}`);
    check(`[${tag}] plot polygons + boundary drawn in 3D`, plots3d >= 10, `${plots3d} 3D polygons`);
    await p.screenshot({ path: `${OUT}/${tag}-land-explorer-3d.png`, timeout: 90000 }).catch(() => {});
    // select a plot via the accessible selector → panel opens
    const opt = await p.$$eval('select[aria-label="Select plot"] option', (o) => o.map((x) => x.value).filter(Boolean)[0]).catch(() => null);
    if (opt) {
      await p.selectOption('select[aria-label="Select plot"]', opt);
      await p.waitForTimeout(3500);
      const panel = await p.isVisible('aside[aria-label^="Plot"]');
      check(`[${tag}] selecting a plot opens its information panel`, panel);
      await p.screenshot({ path: `${OUT}/${tag}-land-selected-plot.png`, timeout: 90000 }).catch(() => {});
      await p.click('aside[aria-label^="Plot"] button[aria-label="Close plot details"]').catch(() => {});
    } else check(`[${tag}] selecting a plot opens its information panel`, false, "plot selector not found");
    // 2D hybrid mode keeps the same land
    await p.click('[role="toolbar"] button:text-is("Hybrid")').catch(() => {});
    await p.waitForTimeout(6000);
    const s2 = await googleState(p);
    check(`[${tag}] switching to 2D Hybrid renders Google tiles`, s2.map2d >= 1 && s2.tiles > 0, `${s2.tiles} tiles`);
    await p.screenshot({ path: `${OUT}/${tag}-land-explorer-hybrid.png`, timeout: 90000 }).catch(() => {});
    if (!mobile) {
      await p.click('[role="toolbar"] button:text-is("Architectural")').catch(() => {});
      // the MapLibre explorer loads on demand; under software WebGL this can take ~15–20 s
      await p.waitForSelector(".maplibregl-map", { state: "attached", timeout: 30000 }).catch(() => {});
      check(`[desktop] Architectural mode uses the existing MapLibre explorer`, (await googleState(p)).maplibre >= 1);
    }
    check(`[${tag}] no runtime / Google errors on the homepage`, errs.length === 0, errs.slice(0, 3).join(" | "));
    check(`[${tag}] exactly one Maps JS script request`, counts.mapsJs <= 1, `${counts.mapsJs}`);
    await ctx.close();
  }

  /* ---------------- 2. properties listing (map view) ---------------- */
  {
    const { ctx, counts } = await ctxFor(false);
    const p = await ctx.newPage();
    const errs = watch(p);
    await p.goto(BASE + "/properties", { waitUntil: "load" });
    await p.waitForTimeout(2000);
    check("properties grid view does not load Google Maps", counts.mapsJs === 0);
    await p.getByRole("radio", { name: "Map" }).filter({ visible: true }).first().click().catch(() => {});
    await p.waitForTimeout(7000);
    const s = await googleState(p);
    const markers = await p.evaluate(() => document.querySelectorAll(".gm-mk--property").length);
    check("listing map is a Google Hybrid map with property markers", s.map2d >= 1 && s.tiles > 0 && markers >= 1, `${markers} markers, ${s.tiles} tiles`);
    const firstCard = p.locator('ul[aria-label="Listings on the map"] button').first();
    await firstCard.click();
    await p.waitForTimeout(2500);
    const sel = await p.evaluate(() => document.querySelectorAll(".gm-mk.is-selected").length);
    const panel = await p.isVisible('aside[aria-label^="Selected:"]');
    check("card ↔ marker sync: selecting a card highlights its marker and opens the info panel", sel === 1 && panel);
    const dir = await p.getAttribute('aside[aria-label^="Selected:"] a:has-text("Get directions")', "href").catch(() => "");
    check("Get directions uses an official Google Maps URL with coordinates", /^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=-?\d+\.\d+%2C-?\d+\.\d+$/.test(dir ?? ""), dir ?? "");
    // filter change must not re-create the map
    const before = counts.mapsJs;
    await p.locator("select").first().selectOption({ index: 1 }).catch(() => {});
    await p.waitForTimeout(1500);
    check("changing filters keeps the same map instance (no new script/map)", counts.mapsJs === before && (await googleState(p)).map2d === s.map2d);
    await p.screenshot({ path: `${OUT}/desktop-properties-map.png` }).catch(() => {});
    check("no errors on /properties", errs.length === 0, errs.slice(0, 2).join(" | "));
    await ctx.close();
  }

  /* ---------------- 3. property detail + mobile bottom sheet ---------------- */
  for (const mobile of [false, true]) {
    const tag = mobile ? "mobile" : "desktop";
    const { ctx } = await ctxFor(mobile);
    const p = await ctx.newPage();
    const errs = watch(p);
    // a property WITHOUT land plots: its single map is the property-location map (land-project properties show the explorer instead)
    await p.goto(BASE + "/properties/dhabeji-industrial-plot", { waitUntil: "load" });
    await p.waitForTimeout(3500); // let Lenis initialise first (it resets scroll on mount)
    const loc = p.locator('[aria-label^="Map — "]').first();
    await p.locator('a:has-text("Open in Google Maps")').first().scrollIntoViewIfNeeded({ timeout: 20000 }).catch(() => {});
    await p.waitForSelector('[aria-label^="Map — "] .gm-style img', { state: "attached", timeout: 25000 }).catch(() => {});
    await loc.scrollIntoViewIfNeeded({ timeout: 10000 }).catch(() => {});
    await p.waitForTimeout(3000);
    const s = await googleState(p);
    const polys = await p.evaluate(() => document.querySelectorAll(".gm-style svg path, .gm-style canvas").length);
    check(`[${tag}] property detail shows a Google map`, s.map2d >= 1 && s.tiles > 0, `${s.tiles} tiles`);
    const actions = await p.$$eval('a:has-text("Get directions"), a:has-text("Open in Google Maps")', (a) => a.map((x) => x.getAttribute("href")));
    check(`[${tag}] directions + open-in-maps links present`, actions.length >= 2 && actions.every((h) => h?.startsWith("https://www.google.com/maps/")));
    await loc.screenshot({ path: `${OUT}/${tag}-property-detail-map.png` }).catch(() => {});
    if (!mobile) {
      await p.locator('[role="toolbar"]:has(button:text-is("Top")) button:text-is("3D")').first().click({ force: true }).catch(() => {});
      await p.waitForSelector("gmp-map-3d", { state: "attached", timeout: 25000 }).catch(() => {});
      await p.waitForTimeout(6000);
      check("[desktop] property detail 3D mode renders Map3DElement", (await googleState(p)).map3d >= 1);
      await p.locator('[aria-label^="3D map"]').first().screenshot({ path: `${OUT}/desktop-property-detail-3d.png` }).catch(() => {});
    }
    void polys;
    check(`[${tag}] no errors on property detail`, errs.length === 0, errs.slice(0, 2).join(" | "));
    await ctx.close();
  }

  /* ---------------- 4. /map explorer + Places search ---------------- */
  for (const mobile of [false, true]) {
    const tag = mobile ? "mobile" : "desktop";
    const { ctx, counts } = await ctxFor(mobile);
    const p = await ctx.newPage();
    const errs = watch(p);
    await p.goto(BASE + "/map", { waitUntil: "load" });
    await p.waitForTimeout(3000);
    await p.locator('[aria-label="Google map of the Gharo corridor"]').scrollIntoViewIfNeeded().catch(() => {});
    await p.waitForTimeout(6000);
    const s = await googleState(p);
    const mk = await p.evaluate(() => document.querySelectorAll(".gm-mk").length);
    check(`[${tag}] /map renders Google Hybrid with location + property markers`, s.map2d >= 1 && s.tiles > 0 && mk >= 10, `${mk} markers`);
    const input = p.locator('input[role="combobox"]').first();
    await input.click();
    await input.pressSequentially("Dhabeji", { delay: 60 });
    await p.waitForSelector('[role="listbox"] [role="option"]', { timeout: 15000 }).catch(() => {});
    const n = await p.locator('[role="listbox"] [role="option"]').count();
    check(`[${tag}] Places autocomplete returns suggestions`, n > 0, `${n} suggestions, ${counts.places} Places requests`);
    if (n) {
      await p.keyboard.press("ArrowDown");
      await p.keyboard.press("Enter");
      await p.waitForSelector('aside[aria-label="Selected location"]', { timeout: 15000 }).catch(() => {});
      const shown = await p.isVisible('aside[aria-label="Selected location"]');
      check(`[${tag}] selecting a place (keyboard) moves the map and shows it`, shown);
    }
    check(`[${tag}] autocomplete is debounced (≤ 3 requests for a 7-letter word + details)`, counts.places <= 4, `${counts.places} requests`);
    await p.waitForTimeout(2500);
    await p.screenshot({ path: `${OUT}/${tag}-map-page.png` }).catch(() => {});
    check(`[${tag}] no errors on /map`, errs.length === 0, errs.slice(0, 2).join(" | "));
    await ctx.close();
  }

  /* ---------------- 5. contact embed ---------------- */
  for (const mobile of [false, true]) {
    const tag = mobile ? "mobile" : "desktop";
    const { ctx, counts } = await ctxFor(mobile);
    const p = await ctx.newPage();
    await p.goto(BASE + "/contact", { waitUntil: "load" });
    const f = p.locator('iframe[title^="Map — "]');
    await f.scrollIntoViewIfNeeded({ timeout: 20000 }).catch(() => {});
    await p.waitForTimeout(6000);
    const frame = p.frames().find((x) => x.url().includes("/maps/embed"));
    const txt = frame ? await frame.evaluate(() => document.body.innerText.slice(0, 400)).catch(() => "") : "";
    check(`[${tag}] contact page uses the Maps Embed API and it renders`, counts.embed >= 1 && /Imagery|Map data/.test(txt) && !/not authorized|API key|Oops/i.test(txt), txt.replace(/\s+/g, " ").slice(0, 100));
    check(`[${tag}] placeholder office is labelled unverified`, await p.isVisible("text=Unverified placeholder location"));
    await f.screenshot({ path: `${OUT}/${tag}-contact-embed.png` }).catch(() => {});
    await ctx.close();
  }

  /* ---------------- 6. rentals map on demand ---------------- */
  {
    const { ctx, counts } = await ctxFor(false);
    const p = await ctx.newPage();
    await p.goto(BASE + "/rent", { waitUntil: "load" });
    await p.waitForTimeout(2000);
    check("/rent does not load Google until the map is opened", counts.mapsJs === 0);
    await p.click('button:has-text("Show on map")');
    await p.waitForTimeout(7000);
    const s = await googleState(p);
    check("/rent map opens with Google tiles and rental markers", s.map2d >= 1 && s.tiles > 0 && (await p.evaluate(() => document.querySelectorAll(".gm-mk--property").length)) > 0);
    await ctx.close();
  }

  /* ---------------- 7. fallback when Google is blocked ---------------- */
  {
    const { ctx } = await ctxFor(false, { blockGoogle: true });
    const p = await ctx.newPage();
    const errs = watch(p);
    await p.goto(BASE + "/properties/dhabeji-industrial-plot", { waitUntil: "load" });
    await p.waitForTimeout(3500); // Lenis resets scroll on mount
    await p.locator("#map-h").scrollIntoViewIfNeeded({ timeout: 10000 }).catch(() => {});
    await p.waitForTimeout(8000);
    const s = await googleState(p);
    check("Google blocked → property map falls back to MapLibre (with an honest note)", s.maplibre >= 1 && s.map2d === 0 && s.fallbackNote, JSON.stringify(s));
    await p.goto(BASE + "/", { waitUntil: "load" });
    await p.waitForTimeout(3500); // let Lenis initialise (it resets scroll on mount)
    const ex = await p.evaluate(() => { const h = [...document.querySelectorAll("h2")].find((e) => /See The Land/i.test(e.textContent ?? "")); return h ? h.getBoundingClientRect().top + scrollY : 0; });
    await p.evaluate((y) => window.scrollTo(0, y), ex);
    await p.waitForTimeout(3000);
    const ex2 = await p.evaluate(() => { const e = document.querySelector("[data-land-explorer], [aria-label^=\"Land cutting explorer\"]"); return e ? e.getBoundingClientRect().top + scrollY - 60 : 0; });
    if (ex2) await p.evaluate((y) => window.scrollTo(0, y), ex2);
    await p.waitForTimeout(8000);
    const s2 = await googleState(p);
    check("Google blocked → land explorer falls back to the MapLibre explorer", s2.maplibre >= 1 && s2.map3d === 0, JSON.stringify(s2));
    await p.screenshot({ path: `${OUT}/fallback-land-explorer.png` }).catch(() => {});
    check("no uncaught errors while falling back", errs.filter((e) => e.startsWith("pageerror")).length === 0, errs.filter((e) => e.startsWith("pageerror")).slice(0, 2).join(" | "));
    await ctx.close();
  }
  /* ---------------- 8. admin: location picker, boundary editor, map settings ---------------- */
  {
    const { readFileSync, existsSync } = await import("node:fs");
    const env = existsSync(".devdb/credentials.local") ? Object.fromEntries(readFileSync(".devdb/credentials.local", "utf8").split(/\r?\n/).filter((l) => l.startsWith("TEST_")).map((l) => l.split(/=(.*)/s).slice(0, 2))) : {};
    const email = process.env.TEST_ADMIN_EMAIL ?? env.TEST_ADMIN_EMAIL, password = process.env.TEST_ADMIN_PASSWORD ?? env.TEST_ADMIN_PASSWORD;
    if (!email) check("admin Google tools", false, "TEST_ADMIN_EMAIL not set");
    else for (const mobile of [false, true]) {
      const tag = mobile ? "mobile" : "desktop";
      const { ctx } = await ctxFor(mobile);
      const p = await ctx.newPage();
      const errs = watch(p);
      await p.goto(BASE + "/admin/login", { waitUntil: "load" });
      await p.fill("#email", email);
      await p.fill("#password", password);
      await p.click('button:has-text("Sign in")');
      await p.waitForURL("**/admin", { timeout: 30000, waitUntil: "commit" });
      // property edit → location picker
      await p.goto(BASE + "/admin/properties", { waitUntil: "load" });
      const href = await p.locator('main a[href^="/admin/properties/"]').first().getAttribute("href");
      await p.goto(BASE + href, { waitUntil: "load" });
      const picker = p.locator('[aria-label^="Location picker map"]');
      await picker.scrollIntoViewIfNeeded({ timeout: 20000 }).catch(() => {});
      await p.waitForTimeout(6000);
      const pickerMap = await picker.evaluate((el) => !!el.querySelector(".gm-style")).catch(() => false);
      check(`[${tag}] admin location picker renders a Google map`, pickerMap);
      const latBefore = await p.inputValue("#f-lat");
      const search = p.locator('input[aria-label="Search for a place to position the pin"], label:has-text("Search for a place") + input').first();
      const box = p.locator('input[role="combobox"]').first();
      await box.click().catch(() => {});
      await box.pressSequentially("Gharo", { delay: 50 }).catch(() => {});
      await p.waitForSelector('[role="option"]', { timeout: 15000 }).catch(() => {});
      await p.locator('[role="option"]').first().click().catch(() => {});
      await p.waitForTimeout(2500);
      const latAfterSearch = await p.inputValue("#f-lat");
      check(`[${tag}] picking a Places result updates latitude/longitude`, latAfterSearch !== latBefore && Number.isFinite(Number(latAfterSearch)), `${latBefore} → ${latAfterSearch}`);
      void search;
      const bb = await picker.boundingBox();
      if (bb) {
        await p.mouse.click(bb.x + bb.width * 0.3, bb.y + bb.height * 0.6);
        await p.waitForTimeout(1500);
      }
      const latAfterClick = await p.inputValue("#f-lat");
      check(`[${tag}] clicking the picker map moves the pin and updates the fields`, latAfterClick !== latAfterSearch, `${latAfterSearch} → ${latAfterClick}`);
      await picker.screenshot({ path: `${OUT}/${tag}-admin-location-picker.png` }).catch(() => {});
      // land project → Google boundary editor
      await p.goto(BASE + "/admin/land", { waitUntil: "load" });
      const lh = await p.locator('main a[href^="/admin/land/"]').first().getAttribute("href");
      await p.goto(BASE + lh, { waitUntil: "load" });
      const ed = p.locator('[aria-label="Boundary editor on Google satellite imagery"]').first();
      await ed.scrollIntoViewIfNeeded({ timeout: 20000 }).catch(() => {});
      await p.waitForTimeout(7000);
      const edMap = await ed.evaluate((el) => !!el.querySelector(".gm-style")).catch(() => false);
      check(`[${tag}] admin boundary editor renders Google satellite with the boundary`, edMap);
      await ed.screenshot({ path: `${OUT}/${tag}-admin-polygon-editor.png` }).catch(() => {});
      if (!mobile) {
        await p.goto(BASE + "/admin/map/settings", { waitUntil: "load" });
        await p.click('button:has-text("Run live check from this browser")');
        await p.waitForSelector("text=Maps JavaScript API:", { timeout: 30000 }).catch(() => {});
        const txt = await p.textContent("main");
        check("[desktop] Map settings: live check reports Maps JS + Places working", /Loaded successfully/.test(txt ?? "") && /Places API \(New\): Working/.test(txt ?? ""), (txt ?? "").match(/Maps JavaScript API:[^\n]{0,80}/)?.[0] ?? "");
        check("[desktop] Map settings page never displays a raw key", !KEYS.some((k) => (txt ?? "").includes(k)));
        await p.screenshot({ path: `${OUT}/desktop-admin-map-settings.png`, fullPage: true }).catch(() => {});
      }
      check(`[${tag}] no errors in admin map tools`, errs.filter((e) => !/status of 4\d\d/.test(e)).length === 0, errs.slice(0, 2).join(" | "));
      await ctx.close();
    }
  }
} catch (e) {
  check("google site check completed", false, e.stack?.split("\n").slice(0, 3).join(" "));
} finally {
  await b.close();
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
await fs.writeFile(`${OUT}/site-check.json`, JSON.stringify(results, null, 2));
process.exit(failed ? 1 : 0);
