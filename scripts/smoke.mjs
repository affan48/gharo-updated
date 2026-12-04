// Browser smoke test: visits every route, collects console errors / page errors, saves screenshots.
// Usage: node scripts/smoke.mjs [baseUrl] [outDir]
import { chromium } from "playwright-core";
import fs from "node:fs/promises";

const BASE = process.argv[2] ?? "http://localhost:3100";
const OUT = process.argv[3] ?? "scripts/raw/shots";
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
await fs.mkdir(OUT, { recursive: true });

const routes = ["/", "/why-gharo", "/properties", "/properties/gharo-n5-industrial-frontage", "/location-intelligence", "/investment-insights", "/rent", "/services", "/contact", "/does-not-exist"];
const browser = await chromium.launch({ executablePath: CHROME, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const problems = [];

const extra = process.env.WIDTHS ? process.env.WIDTHS.split(",").map((w) => [`w${w}`, { width: Number(w), height: 800 }]) : [];
for (const [label, viewport] of [["desktop", { width: 1440, height: 900 }], ["mobile", { width: 390, height: 844 }], ...extra]) {
  const touch = label === "mobile" || (label.startsWith("w") && viewport.width < 1024);
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: touch, hasTouch: touch });
  const page = await ctx.newPage();
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") problems.push(`[${label}] ${page.url()} console.${m.type()}: ${m.text().slice(0, 300)}`);
  });
  page.on("pageerror", (e) => problems.push(`[${label}] ${page.url()} pageerror: ${e.message.slice(0, 300)}`));
  for (const r of routes) {
    const res = await page.goto(BASE + r, { waitUntil: "load", timeout: 120000 });
    await page.waitForTimeout(r === "/" ? Number(process.env.HOME_WAIT ?? 20000) : Number(process.env.PAGE_WAIT ?? 9000));
    const name = `${label}${r.replace(/\//g, "_") || "_home"}`;
    await page.screenshot({ path: `${OUT}/${name}.png`, timeout: 90000 }).catch(() => {});
    if (r === "/" && label === "desktop") {
      for (const [i, y] of [1200, 2600, 4200, 6400, 8600].entries()) {
        await page.evaluate((yy) => window.scrollTo(0, yy), y);
        await page.waitForTimeout(Number(process.env.SCROLL_WAIT ?? 4000));
        await page.screenshot({ path: `${OUT}/${name}-s${i}.png`, timeout: 90000 }).catch(() => {});
      }
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 1) problems.push(`[${label}] ${r} horizontal overflow ${overflow}px`);
    console.log(label, r, res?.status());
  }
  await ctx.close();
}
await browser.close();
console.log("\nPROBLEMS (" + problems.length + ")");
for (const p of [...new Set(problems)]) console.log(p);
