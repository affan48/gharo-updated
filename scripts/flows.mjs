// Interaction tests for the main user flows. Usage: node scripts/flows.mjs [baseUrl]
import { chromium } from "playwright-core";
import { config } from "dotenv";
config({ path: ".env" });
config({ path: ".env.local", override: false });
import fs from "node:fs/promises";

const BASE = process.argv[2] ?? "http://localhost:3200";
const OUT = "scripts/raw/flows";
await fs.mkdir(OUT, { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe",
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript(() => sessionStorage.setItem("gp-intro", "1"));
const p = await ctx.newPage();
const errors = [];
let step = "start";
p.on("pageerror", (e) => errors.push(`[${step}] ${e.message} @ ${(e.stack ?? "").split(/\r?\n/).slice(1, 3).join(" | ").slice(0, 300)}`));
p.on("console", (m) => m.type() === "error" && errors.push(`[${step}] ${m.text().slice(0, 200)}`));
const results = [];
const check = (name, ok, extra = "") => results.push(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? " — " + extra : ""}`);

// 1. Menu overlay navigation
step = "1 Menu overlay navigation";
await p.goto(BASE + "/", { waitUntil: "load" });
await p.waitForTimeout(3000);
await p.click('button[aria-controls="site-menu"]');
await p.waitForTimeout(1500);
check("menu opens", await p.isVisible("#site-menu"));
await p.screenshot({ path: `${OUT}/menu.png`, timeout: 90000 }).catch(() => {});
await p.click('#site-menu a[href="/services"]');
await p.waitForURL("**/services", { timeout: 20000 });
await p.waitForTimeout(1500);
check("menu link navigates to /services", p.url().endsWith("/services"));
await p.waitForSelector("#site-menu", { state: "hidden", timeout: 6000 }).catch(() => {}); // close animation can lag under software WebGL
check("menu closes after navigation", !(await p.isVisible("#site-menu")));

// 2. Property filters
step = "2 Property filters";
await p.goto(BASE + "/properties", { waitUntil: "load" });
await p.waitForTimeout(2500);
const count = async () => p.locator('ul >> li:has(a[href^="/properties/"])').count();
const all = await count();
await p.selectOption('select:near(:text("Category"))', "agricultural");
await p.waitForTimeout(1500);
const agri = await count();
check("category filter narrows results", agri > 0 && agri < all, `${all} → ${agri}`);
await p.fill('input[type="search"]', "zzzz-nothing");
await p.waitForTimeout(1200);
check("search shows empty state", await p.isVisible("text=No land matches these filters."));
await p.click("text=Clear filters");
await p.waitForTimeout(1200);
check("clear restores all", (await count()) === all);
await p.click('role=radio[name="Map"]');
await p.waitForTimeout(8000);
check("map view renders canvas", (await p.locator(".maplibregl-canvas").count()) > 0);
await p.screenshot({ path: `${OUT}/properties-map.png`, timeout: 90000 }).catch(() => {});

// 3. Property detail CTAs
step = "3 Property detail CTAs";
await p.goto(BASE + "/properties/dhabeji-industrial-plot", { waitUntil: "load" });
await p.waitForTimeout(3000);
const req = await p.getAttribute('a:has-text("Request Details")', "href");
check("Request Details links to prefilled contact", req === "/contact?type=land-purchase&property=dhabeji-industrial-plot", req ?? "");
const wa = await p.getAttribute('a:has-text("Enquire on WhatsApp")', "href");
check("WhatsApp link present", !!wa && wa.startsWith("https://wa.me/"));

// 4. Interactive map page
step = "4 Interactive map page";
await p.goto(BASE + "/location-intelligence", { waitUntil: "load" });
await p.waitForTimeout(3000);
await p.evaluate(() => window.scrollTo(0, 560));
await p.waitForTimeout(10000);
const h = await p.evaluate(() => document.querySelector(".maplibregl-canvas")?.clientHeight ?? 0);
check("map canvas has height", h > 300, `${h}px`);
await p.fill("#map-search", "Gharo");
await p.waitForTimeout(500);
await p.keyboard.press("Enter");
await p.waitForTimeout(4000);
check("search selects Gharo and opens panel", await p.isVisible('#map-panel h3:has-text("Gharo")'));
await p.click('role=radio[name="Satellite"]');
await p.waitForTimeout(5000);
await p.screenshot({ path: `${OUT}/map-satellite.png`, timeout: 90000 }).catch(() => {});
await p.click('role=radio[name="3D Terrain"]');
await p.waitForTimeout(7000);
await p.screenshot({ path: `${OUT}/map-terrain.png`, timeout: 90000 }).catch(() => {});
check("3D terrain toggle active", (await p.getAttribute('role=radio[name="3D Terrain"]', "aria-checked")) === "true");

// 5. Contact form validation + honest outcome
step = "5 Contact form validation + honest outcome";
await p.goto(BASE + "/contact?type=site-visit&property=gharo-commercial-corner", { waitUntil: "load" });
await p.waitForTimeout(3000);
check("inquiry type prefilled", (await p.inputValue('select[name="type"]')) === "site-visit");
check("property prefilled", (await p.inputValue('select[name="property"]')) === "gharo-commercial-corner");
await p.click('button[type="submit"]');
await p.waitForTimeout(800);
check("client validation shows errors", (await p.locator('[role="alert"]').count()) >= 3);
await p.fill('input[name="name"]', "Test Visitor");
const flowEmail = `flows-test-${Date.now()}@example.com`;
await p.fill('input[name="email"]', flowEmail);
await p.fill('input[name="phone"]', "+92 300 1234567");
await p.fill('textarea[name="message"]', "I would like to arrange a site visit next week.");
await p.check('input[name="consent"]');
await p.click('button[type="submit"]');
await p.waitForTimeout(3000);
{
  // With a database the enquiry must really be stored; without one the form must say it was NOT sent.
  const stored = await p.locator("text=Your enquiry has been recorded securely").first().isVisible().catch(() => false);
  const failed = await p.locator("text=has not been sent").first().isVisible().catch(() => false);
  let inDb = null;
  if (stored && process.env.DATABASE_URL) {
    const { default: mariadb } = await import("mariadb");
    const u = new URL(process.env.DATABASE_URL);
    const c = await mariadb.createConnection({ host: u.hostname, port: Number(u.port || 3306), user: decodeURIComponent(u.username), password: decodeURIComponent(u.password), database: u.pathname.slice(1) });
    inDb = Number((await c.query("SELECT COUNT(*) AS n FROM enquiries WHERE email = ?", [flowEmail]))[0].n) === 1;
    await c.query("DELETE FROM enquiries WHERE email = ?", [flowEmail]); // test data cleanup
    await c.end();
  }
  check("enquiry outcome is truthful (stored in DB, or clearly not sent)", (stored && inDb !== false) || failed, stored ? `stored, verified in DB: ${inDb}` : failed ? "not sent (no backend)" : "no outcome shown");
}
await p.screenshot({ path: `${OUT}/contact-result.png`, timeout: 90000 }).catch(() => {});

// 6. Home: connectivity interactive mode + land explorer
step = "6 Home: connectivity interactive mode + land explorer";
await p.goto(BASE + "/", { waitUntil: "load" });
await p.waitForTimeout(4000);
const conn = await p.evaluate(() => {
  const el = document.getElementById("connectivity");
  return el.offsetTop + el.offsetHeight - window.innerHeight - 5;
});
await p.evaluate((y) => window.scrollTo(0, y), conn);
await p.waitForTimeout(9000);
await p.screenshot({ path: `${OUT}/connectivity-final.png`, timeout: 90000 }).catch(() => {});
const enter = p.locator('button:has-text("Interactive map")');
check("interactive CTA visible at final stage", await enter.isVisible());
check("Explore Gharo Properties CTA at final stage", await p.isVisible('a:has-text("Explore Gharo Properties")'));
check("Gharo primary card visible", await p.locator("text=At the Centre of Connectivity.").first().isVisible().catch(() => false));
if (await enter.isVisible()) {
  await enter.click();
  await p.waitForTimeout(6000);
  await p.click('button[aria-label="Show details for Thatta"]', { timeout: 10000 }).catch(() => {});
  await p.waitForTimeout(5000);
  check("location panel opens in interactive mode", await p.isVisible('aside h3:has-text("Thatta")'));
  await p.screenshot({ path: `${OUT}/connectivity-interactive.png`, timeout: 90000 }).catch(() => {});
  await p.click('button:has-text("Reset")');
  await p.waitForTimeout(1500);
  await p.click('button:has-text("Exit")');
  await p.waitForTimeout(1500);
  check("exit returns to page", !(await p.isVisible('text=Interactive corridor')));
}
const lx = await p.evaluate(() => {
  const h = [...document.querySelectorAll("h2")].find((x) => x.textContent?.includes("See The Land"));
  return h ? h.getBoundingClientRect().top + window.scrollY - 80 : 0;
});
await p.evaluate((y) => window.scrollTo(0, y), lx);
await p.waitForTimeout(9000);
// Interactive Land Explorer (section 06): database-driven — markers, filters with counts, dropdown, info panel
await p.locator("[data-land-explorer]").first().scrollIntoViewIfNeeded().catch(() => {});
await p.waitForTimeout(9000);
check("land explorer section label", await p.isVisible("text=/Interactive Land Explorer/i"));
check("land explorer map controls present", await p.isVisible('[aria-label="Map controls"]'));
const items = Number(await p.getAttribute("[data-land-explorer]", "data-items"));
check("explorer driven by database properties", items > 0, `items=${items}`);
check("no hard-coded demo grid on the homepage", !(await p.isVisible('button:has-text("Fly to the land")')));
check("property markers rendered", (await p.locator(".lx-mk, .lx-cluster").count()) > 0);
const sold = p.locator('[aria-label="Filter properties"] button', { hasText: "Sold" }).first();
await sold.click();
await p.waitForTimeout(800);
check("availability filter toggles", (await sold.getAttribute("aria-pressed")) === "false");
await sold.click();
await p.locator('select[aria-label="Select a property"]').selectOption({ index: 1 });
await p.waitForTimeout(4000);
check("selecting a property opens its panel", await p.isVisible("[data-explorer-panel]"));
check("panel shows the non-cadastral disclaimer", await p.isVisible("text=/not cadastral records/i"));
await p.screenshot({ path: `${OUT}/land-explorer.png`, timeout: 90000 }).catch(() => {});

// React hydration mismatches (minified #418/#423/#425 in production) are regressions, not noise
check("no React hydration errors on any page", !errors.some((e) => /Minified React error #(418|423|425)|Hydration failed/i.test(e)), errors.find((e) => /#418|#423|#425|Hydration/i.test(e))?.slice(0, 120) ?? "");
console.log(results.join("\n"));
console.log("\nERRORS:", errors.filter((e) => !e.includes("GL Driver") && !e.includes("503")).length ? errors : "none");
await b.close();
