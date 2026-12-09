// Regional Connectivity ("The Corridor") stage-by-stage captures + checks → deploy/screenshots/regional/
// Scrolls the pinned section to every keyframe (forward, then a reverse pass), on desktop and mobile, and records:
//   - a screenshot per stage, the visible location labels, label boxes clipped by the viewport edge,
//   - horizontal overflow, page errors and console errors.
//   node scripts/corridor-screens.mjs [baseUrl] [desktop|mobile]
import { chromium } from "playwright-core";
import fs from "node:fs";

const BASE = process.argv[2] ?? "http://localhost:3200";
const ONLY = process.argv[3] ?? "";
const OUT = process.env.SHOT_DIR ?? "deploy/screenshots/regional";
const PREFIX = process.env.SHOT_PREFIX ?? "";
fs.mkdirSync(OUT, { recursive: true });

const b = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const report = { base: BASE, runs: [] };
const fail = [];

for (const mobile of [false, true]) {
  const tag = mobile ? "mobile" : "desktop";
  if (ONLY && ONLY !== tag) continue;
  const ctx = await b.newContext(mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => sessionStorage.setItem("gp-intro", "1"));
  // the cinematic map must not use Google at all — block it and count attempts
  let googleHits = 0;
  await ctx.route(/googleapis\.com|gstatic\.com|google\.com\/maps|maps\.google/, (r) => {
    googleHits++;
    return r.abort();
  });
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(`pageerror: ${e.message.slice(0, 200)}`));
  p.on("console", (m) => m.type() === "error" && !/Failed to load resource|ERR_FAILED|net::/.test(m.text()) && errors.push(`console: ${m.text().slice(0, 200)}`));
  await p.goto(BASE + "/", { waitUntil: "load", timeout: 180000 });
  await p.waitForTimeout(2500);
  const sec = await p.evaluate(() => {
    const s = document.getElementById("connectivity");
    if (!s) return null;
    const r = s.getBoundingClientRect();
    return { top: r.top + scrollY, height: s.offsetHeight };
  });
  if (!sec) {
    fail.push(`${tag}: #connectivity not found`);
    await ctx.close();
    continue;
  }
  // approach the section so the canvas mounts (MountWhenNear) and the region loads
  await p.evaluate((y) => window.scrollTo(0, y), sec.top - 300);
  await p.waitForTimeout(2500);
  await p.evaluate((y) => window.scrollTo(0, y), sec.top + 2);
  await p.waitForTimeout(9000);
  const vh = mobile ? 844 : 900;
  const span = sec.height - vh;
  // number of stages = chapter ticks + intro
  const stages = await p.evaluate(() => document.querySelectorAll("#connectivity ol li").length + 1);
  const run = { tag, stages, frames: [], googleHits: 0, errors };
  const capture = async (i, pass) => {
    const y = sec.top + Math.round((span * i) / (stages - 1));
    await p.evaluate((v) => window.scrollTo(0, v), y);
    await p.waitForTimeout(i === 0 && pass === "fwd" ? 2500 : 3800);
    const measure = () => p.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      const labels = [...document.querySelectorAll("#connectivity [data-loc-label]")]
        .filter((el) => parseFloat(getComputedStyle(el).opacity) > 0.9 && el.getBoundingClientRect().width > 0)
        .map((el) => {
          const r = el.getBoundingClientRect();
          return { id: el.getAttribute("data-loc-label"), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
        });
      const clipped = labels.filter((l) => l.x < 0 || l.x + l.w > vw).map((l) => l.id);
      const overlaps = [];
      for (let a = 0; a < labels.length; a++)
        for (let c = a + 1; c < labels.length; c++) {
          const A = labels[a], B = labels[c];
          if (A.x < B.x + B.w && A.x + A.w > B.x && A.y < B.y + B.h && A.y + A.h > B.y) overlaps.push(`${A.id}×${B.id}`);
        }
      const title = document.querySelector("#connectivity h3")?.textContent ?? "";
      return { labels: labels.map((l) => l.id), clipped, overlaps, title, overflowX: document.documentElement.scrollWidth > vw + 1 };
    });
    // labels cross-fade (0.5 s) while the camera settles: report only what persists across two samples 1.2 s apart
    const first = await measure();
    await p.waitForTimeout(1200);
    const info = await measure();
    info.overlaps = info.overlaps.filter((o) => first.overlaps.includes(o));
    info.clipped = info.clipped.filter((c) => first.clipped.includes(c));
    const name = `${PREFIX}${tag}-${pass}-${String(i).padStart(2, "0")}`;
    if (pass === "fwd") await p.screenshot({ path: `${OUT}/${name}.png`, timeout: 120000 }).catch((e) => errors.push(`shot ${name}: ${e.message.slice(0, 80)}`));
    run.frames.push({ i, pass, ...info });
    if (info.clipped.length) fail.push(`${tag} ${pass} stage ${i}: labels clipped by viewport: ${info.clipped.join(", ")}`);
    if (info.overlaps.length) fail.push(`${tag} ${pass} stage ${i}: overlapping labels: ${info.overlaps.join(", ")}`);
    if (info.overflowX) fail.push(`${tag} ${pass} stage ${i}: horizontal overflow`);
  };
  for (let i = 0; i < stages; i++) await capture(i, "fwd");
  for (let i = stages - 2; i >= 0; i -= 2) await capture(i, "rev");
  // interactive explorer: overview + the information panels of the two industrial projects
  await capture(stages - 1, "fwd-final");
  const btn = p.locator("#connectivity button:has-text('Interactive map')").first();
  if (await btn.isVisible().catch(() => false)) {
    await btn.click();
    await p.waitForTimeout(5000);
    await p.screenshot({ path: `${OUT}/${PREFIX}${tag}-interactive-overview.png`, timeout: 120000 });
    for (const id of ["dhabeji-sez", "byd-plant"]) {
      const lab = p.locator(`[data-loc-label="${id}"]`);
      const shown = await lab.evaluate((el) => parseFloat(getComputedStyle(el).opacity) > 0.9).catch(() => false);
      if (!shown) {
        console.log(`  (interactive: ${id} label not shown at this zoom — skipped)`);
        continue;
      }
      await lab.click({ force: true });
      await p.waitForTimeout(3500);
      await p.screenshot({ path: `${OUT}/${PREFIX}${tag}-interactive-${id}.png`, timeout: 120000 });
      const panel = await p.locator("body").innerText();
      if (!panel.includes(id === "byd-plant" ? "BYD" : "Dhabeji Special Economic Zone")) fail.push(`${tag}: ${id} information panel did not open`);
      await p.keyboard.press("Escape").catch(() => {});
      await p.waitForTimeout(400);
      if (!(await btn.isVisible().catch(() => false))) {
        // Escape exits interactive mode entirely; re-enter for the next location
      } else {
        await btn.click();
        await p.waitForTimeout(4000);
      }
    }
  }
  run.googleHits = googleHits;
  if (googleHits) fail.push(`${tag}: ${googleHits} Google request(s) attempted on the homepage`);
  if (errors.length) fail.push(...errors.map((e) => `${tag}: ${e}`));
  report.runs.push(run);
  await ctx.close();
}
await b.close();
report.fail = fail;
fs.writeFileSync(`${OUT}/${PREFIX}report.json`, JSON.stringify(report, null, 2));
for (const r of report.runs) {
  console.log(`\n== ${r.tag}: ${r.stages} stages`);
  for (const f of r.frames) console.log(`  ${f.pass} ${String(f.i).padStart(2)} ${f.title.padEnd(34).slice(0, 34)} labels(${f.labels.length}): ${f.labels.join(", ")}`);
}
console.log(fail.length ? `\nISSUES (${fail.length}):\n  ${fail.join("\n  ")}` : "\nNo issues.");
