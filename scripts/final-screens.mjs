// Final acceptance screenshots → deploy/screenshots/final/ (kept outside the deployment ZIP).
// All Google requests are blocked, so map captures show the MapLibre fallback (labelled "maplibre" in the file name).
//   node scripts/final-screens.mjs [baseUrl] [only-substring]
import { chromium } from "playwright-core";
import fs from "node:fs";

const BASE = process.argv[2] ?? "http://localhost:3200";
const ONLY = process.argv[3] ?? "";
const OUT = "deploy/screenshots/final";
fs.mkdirSync(OUT, { recursive: true });
const cred = {};
if (fs.existsSync(".devdb/credentials.local"))
  for (const l of fs.readFileSync(".devdb/credentials.local", "utf8").split(/\r?\n/)) {
    const m = /^(TEST_ADMIN_[A-Z]+)=(.*)$/.exec(l.trim());
    if (m) cred[m[1]] = m[2];
  }
// explicit environment values win (e.g. a clean installation with its own administrator)
for (const k of ["TEST_ADMIN_EMAIL", "TEST_ADMIN_PASSWORD"]) if (process.env[k]) cred[k] = process.env[k];
const PREFIX = process.env.SHOT_PREFIX ?? "";

const b = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const errors = [];
const made = [];
async function ctxFor(mobile) {
  const ctx = await b.newContext(mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => sessionStorage.setItem("gp-intro", "1"));
  await ctx.route(/googleapis\.com|gstatic\.com|google\.com\/maps|maps\.google/, (r) => r.abort());
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${p.url()} ${e.message.slice(0, 160)}`));
  return { ctx, p };
}
const want = (n) => !ONLY || n.includes(ONLY);
async function shot(p, name, opts = {}) {
  if (!want(name)) return;
  await p.screenshot({ path: `${OUT}/${PREFIX}${name}.png`, timeout: 120000, ...opts }).catch((e) => errors.push(`${name}: ${e.message.slice(0, 100)}`));
  made.push(name);
}
async function go(p, path, wait = 2500) {
  await p.goto(BASE + path, { waitUntil: "load", timeout: 120000 });
  await p.waitForTimeout(wait);
}
async function toSection(p, sel, wait = 2500) {
  await p.locator(sel).first().scrollIntoViewIfNeeded({ timeout: 60000 }).catch(() => {});
  await p.waitForTimeout(wait);
}
/** full-page capture of long pages, revealing scroll-triggered content first */
async function fullPage(p, name) {
  if (!want(name)) return;
  const h = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += 700) {
    await p.evaluate((v) => window.scrollTo(0, v), y);
    await p.waitForTimeout(120);
  }
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(800);
  await shot(p, name, { fullPage: true });
}

const pages = [
  ["why-gharo", "/why-gharo"],
  ["properties", "/properties"],
  ["location-intelligence", "/location-intelligence"],
  ["investment-insights", "/investment-insights"],
  ["services", "/services"],
  ["contact", "/contact"],
];

for (const mobile of [false, true]) {
  const tag = mobile ? "mobile" : "desktop";
  const { ctx, p } = await ctxFor(mobile);
  // homepage hero + key sections
  await go(p, "/", 3500);
  await shot(p, `01-home-${tag}`);
  await toSection(p, "#documentation-assistance");
  await shot(p, `02-documentation-section-${tag}`);
  await toSection(p, "#overseas");
  await shot(p, `03-overseas-section-${tag}`);
  if (!mobile) {
    await toSection(p, "#land-explorer", 9000);
    await shot(p, `04-land-explorer-maplibre-${tag}`);
  }
  for (const [name, path] of pages) {
    await go(p, path, 3000);
    if (name === "services" || name === "location-intelligence") await shot(p, `10-${name}-${tag}`);
    else await fullPage(p, `10-${name}-${tag}`);
  }
  await ctx.close();
}

// regional connectivity map: scroll through to the CPEC chapter (desktop)
{
  const { ctx, p } = await ctxFor(false);
  await go(p, "/", 3000);
  const sec = p.locator("#connectivity");
  await sec.scrollIntoViewIfNeeded().catch(() => {});
  const box = await sec.evaluate((el) => ({ top: el.getBoundingClientRect().top + scrollY, h: el.offsetHeight }));
  await p.evaluate((y) => window.scrollTo(0, y), box.top + (box.h - 900) * 0.22);
  await p.waitForTimeout(4000);
  await shot(p, "05-regional-connectivity-map-desktop");
  for (let i = 0; i <= 30; i++) {
    await p.evaluate((y) => window.scrollTo(0, y), box.top + ((box.h - 900) * i) / 30);
    await p.waitForTimeout(300);
    const t = await sec.innerText().catch(() => "");
    if (/CPEC & Industrial Connectivity/i.test(t)) {
      await p.waitForTimeout(3500);
      await shot(p, "06-cpec-chapter-desktop");
      break;
    }
  }
  // overseas consultation form (overseas type preselected)
  await go(p, "/contact?type=overseas-consultation#enquiry", 3000);
  await p.locator("[data-enquiry-form]").scrollIntoViewIfNeeded().catch(() => {});
  await p.waitForTimeout(1200);
  await shot(p, "07-overseas-consultation-form-desktop");
  await ctx.close();
}

// admin
if (cred.TEST_ADMIN_EMAIL) {
  const { ctx, p } = await ctxFor(false);
  await go(p, "/admin/login", 1000);
  await p.fill("#email", cred.TEST_ADMIN_EMAIL);
  await p.fill("#password", cred.TEST_ADMIN_PASSWORD);
  await p.click('button:has-text("Sign in")');
  await p.waitForURL("**/admin", { timeout: 30000, waitUntil: "commit" }).catch(() => {});
  await p.waitForTimeout(1500);
  // Sections Manager → Home → Overseas Pakistanis
  await go(p, "/admin/sections", 1500);
  const overseasLink = p.locator("tr", { hasText: "Overseas Pakistanis" }).locator('a[href^="/admin/sections/"]').first();
  if (await overseasLink.count()) {
    await overseasLink.click();
    await p.waitForLoadState("load");
    await p.waitForTimeout(1500);
    await shot(p, "20-admin-overseas-section-editor", { fullPage: true });
  } else errors.push("admin: overseas section link not found");
  await go(p, "/admin/enquiries", 1500);
  await shot(p, "21-admin-enquiry-management", { fullPage: true });
  await go(p, "/admin/services", 1500);
  await shot(p, "22-admin-services-order");
  await p.goto(BASE + "/admin/properties", { waitUntil: "load" });
  const links = p.locator('a[href^="/admin/properties/"]:not([href$="/new"])');
  // a clean installation has no listings yet: the new-property form shows the same location picker
  const prop = (await links.count()) ? await links.first().getAttribute("href") : "/admin/properties/new";
  if (prop) {
    await go(p, prop, 2500);
    await p.locator("text=Map & Location").first().scrollIntoViewIfNeeded().catch(() => {});
    await p.waitForTimeout(2500);
    await shot(p, "23-admin-property-location-picker");
  }
  await go(p, "/admin/map-health", 1500);
  await shot(p, "24-admin-api-health", { fullPage: true });
  await go(p, "/admin/settings", 1500);
  await shot(p, "25-admin-global-contact-settings", { fullPage: true });
  await ctx.close();
}

await b.close();
console.log(`saved ${made.length} screenshots to ${OUT}`);
console.log(made.join("\n"));
console.log(errors.length ? `ERRORS:\n${errors.join("\n")}` : "no page errors");
