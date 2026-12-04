// Release checks: hero animation resilience, header stability, policy pages + Policy Manager.
//   node scripts/final-checks.mjs [baseUrl]      (needs DATABASE_URL + TEST_ADMIN_EMAIL/PASSWORD)
// All content changes are reverted through the admin (so the public cache is invalidated) or SQL.
import { existsSync, readFileSync } from "node:fs";
import fs from "node:fs/promises";
import { config } from "dotenv";
import mariadb from "mariadb";
import { chromium } from "playwright-core";

config({ path: ".env" });
config({ path: ".env.local", override: false });
if (existsSync(".devdb/credentials.local"))
  for (const l of readFileSync(".devdb/credentials.local", "utf8").split(/\r?\n/)) {
    const m = /^(TEST_ADMIN_[A-Z]+)=(.*)$/.exec(l.trim());
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
const BASE = process.argv[2] ?? "http://localhost:3200";
const OUT = "scripts/raw/final";
await fs.mkdir(OUT, { recursive: true });
const results = [];
const check = (name, ok, extra = "") => {
  results.push({ name, ok: !!ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? " — " + extra : ""}`);
};
const u = new URL(process.env.DATABASE_URL);
const pool = mariadb.createPool({ host: u.hostname, port: Number(u.port || 3306), user: decodeURIComponent(u.username), password: decodeURIComponent(u.password), database: u.pathname.slice(1), connectionLimit: 2, bigIntAsNumber: true });
const one = async (sql, p = []) => (await pool.query(sql, p))[0];
const html = async (path) => (await fetch(BASE + path, { cache: "no-store" })).text();
const cleanup = [];
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe" });

try {
  /* ---------------- 1. hero: traffic animation survives a long hidden-tab time jump ---------------- */
  {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(() => {
      sessionStorage.setItem("gp-intro", "1");
      // controllable clock: lets the test simulate a tab that was hidden for minutes
      const real = performance.now.bind(performance);
      let offset = 0;
      performance.now = () => real() + offset;
      window.__jump = (ms) => (offset += ms);
      let frames = 0;
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb) => raf((t) => { frames++; cb(t); });
      window.__frames = () => frames;
    });
    const p = await ctx.newPage();
    const errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(BASE + "/", { waitUntil: "load", timeout: 90000 });
    await p.waitForTimeout(8000);
    check("homepage loads without runtime errors", errs.length === 0, errs.slice(0, 2).join(" | "));
    const canvas = await p.locator("canvas").count();
    check("hero WebGL canvas present", canvas > 0, `${canvas} canvas`);
    for (const ms of [250_000, 600_000, 30_000]) {
      await p.evaluate((ms) => window.__jump(ms), ms);
      await p.waitForTimeout(1500);
    }
    // simulate a real tab switch as well
    await p.evaluate(() => {
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await p.waitForTimeout(500);
    await p.evaluate(() => {
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
      document.dispatchEvent(new Event("visibilitychange"));
      window.__jump(420_000);
    });
    const f0 = await p.evaluate(() => window.__frames());
    await p.waitForTimeout(3000);
    const f1 = await p.evaluate(() => window.__frames());
    check("no HeroTerrain error after 4–10 minute time jumps (old crash: getPointAt(t<0))", errs.length === 0, errs.slice(0, 2).join(" | "));
    check("animation keeps rendering after the jumps", f1 - f0 > 10, `${f1 - f0} frames in 3 s`);
    await p.screenshot({ path: `${OUT}/hero-after-time-jump.png` }).catch(() => {});
    // navigate away and back (lifecycle)
    await p.goto(BASE + "/why-gharo", { waitUntil: "load" });
    await p.waitForTimeout(1500);
    await p.goBack({ waitUntil: "load" });
    await p.waitForTimeout(4000);
    check("no errors after navigating away and back", errs.length === 0, errs.slice(0, 2).join(" | "));
    await ctx.close();
  }

  /* ---------------- 2. header stability ---------------- */
  for (const [label, vp] of [["desktop", { width: 1440, height: 900 }], ["mobile", { width: 390, height: 844 }]]) {
    const ctx = await b.newContext({ viewport: vp, isMobile: label === "mobile", hasTouch: label === "mobile" });
    await ctx.addInitScript(() => sessionStorage.setItem("gp-intro", "1"));
    const p = await ctx.newPage();
    await p.goto(BASE + "/", { waitUntil: "load", timeout: 90000 });
    await p.waitForTimeout(5000);
    await p.evaluate(() => {
      const h = document.querySelector("[data-site-header]");
      window.__toggles = 0;
      window.__heights = new Set();
      window.__logoX = new Set();
      new MutationObserver(() => window.__toggles++).observe(h, { attributes: true, attributeFilter: ["data-hidden"] });
      const logo = h.querySelector("a");
      const sample = () => {
        window.__heights.add(Math.round(h.getBoundingClientRect().height));
        window.__logoX.add(Math.round(logo.getBoundingClientRect().left));
        requestAnimationFrame(sample);
      };
      sample();
    });
    const scrollBy = (dy) => p.evaluate((dy) => window.scrollBy(0, dy), dy);
    // slow scroll down, then jitter (simulates lerp tails / trackpad noise / pin refresh nudges)
    for (let i = 0; i < 30; i++) {
      await scrollBy(40);
      await p.waitForTimeout(30);
    }
    await p.waitForTimeout(600);
    const afterDown = await p.evaluate(() => window.__toggles);
    for (let i = 0; i < 60; i++) {
      await scrollBy(i % 2 ? 4 : -4);
      await p.waitForTimeout(25);
    }
    await p.waitForTimeout(600);
    const jitter = (await p.evaluate(() => window.__toggles)) - afterDown;
    check(`[${label}] header does not flicker on small back-and-forth scroll`, jitter === 0, `${jitter} toggles during jitter`);
    // fast scroll through the pinned connectivity section
    const conn = await p.evaluate(() => { const el = document.getElementById("connectivity"); return el ? [el.offsetTop, el.offsetHeight] : [0, 0]; });
    const before = await p.evaluate(() => window.__toggles);
    for (let y = conn[0]; y < conn[0] + conn[1]; y += 180) {
      await p.evaluate((y) => window.scrollTo(0, y), y);
      await p.waitForTimeout(20);
    }
    await p.waitForTimeout(800);
    const pinned = (await p.evaluate(() => window.__toggles)) - before;
    check(`[${label}] header stable while scrolling through the pinned 3D section`, pinned <= 1, `${pinned} toggles`);
    // scrolling up reveals it once
    const b2 = await p.evaluate(() => window.__toggles);
    for (let i = 0; i < 10; i++) {
      await scrollBy(-20);
      await p.waitForTimeout(30);
    }
    await p.waitForTimeout(700);
    const shown = await p.evaluate(() => document.querySelector("[data-site-header]").dataset.hidden);
    const upToggles = (await p.evaluate(() => window.__toggles)) - b2;
    check(`[${label}] scrolling up reveals the header exactly once`, shown === "false" && upToggles <= 1, `hidden=${shown}, toggles=${upToggles}`);
    const m = await p.evaluate(() => ({ heights: [...window.__heights], logo: [...window.__logoX] }));
    check(`[${label}] constant header height and logo position`, m.heights.length === 1 && m.logo.length === 1, JSON.stringify(m));
    await p.screenshot({ path: `${OUT}/header-${label}-scrolled.png` }).catch(() => {});
    await ctx.close();
  }

  /* ---------------- 3. policy pages (public) ---------------- */
  const POL = [
    ["/privacy-policy", "Privacy Policy"],
    ["/terms-and-conditions", "Terms & Conditions"],
    ["/investment-disclaimer", "Property & Investment Disclaimer"],
    ["/cookie-policy", "Cookie Policy"],
  ];
  {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await ctx.addInitScript(() => sessionStorage.setItem("gp-intro", "1"));
    const p = await ctx.newPage();
    for (const [path, title] of POL) {
      const r = await p.goto(BASE + path, { waitUntil: "load" });
      const h1 = await p.textContent("h1");
      const meta = await p.evaluate(() => ({ title: document.title, desc: document.querySelector('meta[name="description"]')?.content ?? "", canonical: document.querySelector('link[rel="canonical"]')?.href ?? "" }));
      const dates = await p.locator("article time").count();
      const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      check(`${path} renders (200, title, dates, SEO, no overflow)`, r.status() === 200 && h1?.trim() === title && dates === 2 && meta.desc.length > 40 && meta.canonical.endsWith(path) && overflow <= 1, `${r.status()} "${h1?.trim()}" dates=${dates} overflow=${overflow}`);
    }
    // footer legal links open the correct pages
    await p.goto(BASE + "/contact", { waitUntil: "load" });
    const links = await p.$$eval('footer nav[aria-label="Legal"] a', (as) => as.map((a) => [a.textContent.trim(), a.getAttribute("href")]));
    check("footer shows the 4 legal links in order", JSON.stringify(links.map((l) => l[1])) === JSON.stringify(POL.map((x) => x[0])), JSON.stringify(links));
    for (const [, href] of links) {
      await p.goto(BASE + "/contact", { waitUntil: "load" });
      await p.click(`footer nav[aria-label="Legal"] a[href="${href}"]`);
      await p.waitForURL(`**${href}`, { timeout: 15000, waitUntil: "commit" });
      await p.waitForSelector("h1");
      const cur = await p.getAttribute(`footer nav[aria-label="Legal"] a[href="${href}"]`, "aria-current");
      check(`footer link → ${href} (current page marked)`, p.url().endsWith(href) && cur === "page");
    }
    await p.goto(BASE + "/privacy-policy", { waitUntil: "load" });
    await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await p.waitForTimeout(800);
    const fo = await p.evaluate(() => [...document.querySelectorAll("footer *")].filter((el) => el.getBoundingClientRect().right > innerWidth + 1).length);
    check("mobile footer has no horizontal overflow", fo === 0, `${fo} overflowing elements`);
    await p.screenshot({ path: `${OUT}/mobile-footer.png` }).catch(() => {});
    await ctx.close();
    const sm = await html("/sitemap.xml");
    check("sitemap lists the 4 published policies", POL.every(([path]) => sm.includes(`${path}</loc>`)));
    check("sitemap excludes admin/api and demonstration listings", !/\/admin|\/api\//.test(sm) && !sm.includes("/properties/gharo-commercial-corner<"));
  }

  /* ---------------- 4. render-time sanitisation (content written straight into the DB) ---------------- */
  {
    const sec = await one("SELECT ps.id, ps.draft_content FROM page_sections ps JOIN pages p ON p.id = ps.page_id WHERE p.slug = 'cookie-policy'");
    const orig = typeof sec.draft_content === "string" ? sec.draft_content : JSON.stringify(sec.draft_content);
    cleanup.push(() => pool.query("UPDATE page_sections SET draft_content = ? WHERE id = ?", [orig, sec.id]));
    const evil = JSON.parse(orig);
    evil.body += '<script>window.__xss=1</script><img src=x onerror="window.__xss=2"><a href="javascript:alert(1)">bad</a><p onclick="x()">ok-xss-test</p><iframe src="https://example.com"></iframe>';
    // written straight into the draft column (bypassing the save-time sanitiser); checked in the staff preview below
    await pool.query("UPDATE page_sections SET draft_content = ? WHERE id = ?", [JSON.stringify(evil), sec.id]);
  }

  /* ---------------- 5. Policy Manager (admin) ---------------- */
  {
    const ctx = await b.newContext({ viewport: { width: 1360, height: 900 } });
    const p = await ctx.newPage();
    const errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(BASE + "/admin/login", { waitUntil: "load" });
    await p.fill("#email", process.env.TEST_ADMIN_EMAIL);
    await p.fill("#password", process.env.TEST_ADMIN_PASSWORD);
    await p.click('button:has-text("Sign in")');
    await p.waitForURL("**/admin", { timeout: 30000, waitUntil: "commit" });
    const toast = (t) => p.waitForSelector(`[role=status]:has-text("${t}")`, { timeout: 20000 });

    // XSS content inserted above must not execute in the staff preview either
    await p.goto(BASE + "/api/preview?path=/cookie-policy", { waitUntil: "load" });
    const xss = await p.evaluate(() => ({ flag: window.__xss ?? 0, script: !!document.querySelector("article script"), iframe: !!document.querySelector("article iframe"), js: [...document.querySelectorAll("article a")].some((a) => a.getAttribute("href")?.startsWith("javascript:")), onclick: !!document.querySelector("article [onclick],article [onerror]"), text: document.body.innerText.includes("ok-xss-test") }));
    check("unsafe HTML stored in the database is stripped at render (script/onerror/javascript:/iframe)", xss.flag === 0 && !xss.script && !xss.iframe && !xss.js && !xss.onclick && xss.text, JSON.stringify(xss));
    await p.goto(BASE + "/api/preview/exit", { waitUntil: "load" }).catch(() => {});

    await p.goto(BASE + "/admin/policies", { waitUntil: "load" });
    check("Policies & Legal Pages module in the sidebar", await p.isVisible('nav[aria-label="Admin"] a[href="/admin/policies"]'));
    const rows = await p.locator("main ul li a[href^='/admin/policies/']").count();
    check("policy list shows the policy pages", rows >= 4, `${rows} links`);

    // edit Privacy Policy content via the rich text editor → draft private → publish → live
    const priv = await one("SELECT p.id, ps.id AS sid, ps.content, ps.draft_content FROM pages p JOIN page_sections ps ON ps.page_id = p.id WHERE p.slug = 'privacy-policy'");
    const S = (v) => (typeof v === "string" ? v : JSON.stringify(v));
    cleanup.push(async () => {
      await pool.query("UPDATE page_sections SET content = ?, draft_content = ?, dirty = ? WHERE id = ?", [S(priv.content), S(priv.draft_content), S(priv.draft_content) === S(priv.content) ? 0 : 1, priv.sid]);
    });
    await p.goto(`${BASE}/admin/policies/${priv.id}`, { waitUntil: "load" });
    const editor = p.locator(".ProseMirror");
    await editor.waitFor({ timeout: 20000 });
    const marker = `Policy edit ${Date.now()}`;
    const marker2 = `Second edit ${Date.now()}`;
    await editor.click();
    await p.keyboard.press("Control+End");
    await p.keyboard.press("Enter");
    await p.click('button[aria-label="Heading"]');
    await p.keyboard.type(marker);
    await p.keyboard.press("Enter");
    await p.keyboard.type("Plain paragraph ");
    await p.click('button[aria-label="Bold"]');
    await p.keyboard.type("bold words");
    await p.click('button:has-text("Save draft")');
    await toast("Draft saved");
    const d = await one("SELECT JSON_UNQUOTE(JSON_EXTRACT(draft_content,'$.body')) AS body, dirty FROM page_sections WHERE id = ?", [priv.sid]);
    check("rich text saved as draft (H2 + bold)", d.dirty === 1 && d.body.includes(`<h2>${marker}</h2>`) && /<strong>bold words<\/strong>/.test(d.body));
    check("draft policy edit is NOT public", !(await html("/privacy-policy")).includes(marker));
    await p.click('button:has-text("Publish latest changes")');
    await toast("Published");
    check("published policy change appears immediately", (await html("/privacy-policy")).includes(marker));

    // second edit + publish, so there are two revisions to choose between
    await p.goto(`${BASE}/admin/policies/${priv.id}`, { waitUntil: "load" });
    await p.locator(".ProseMirror").waitFor({ timeout: 20000 });
    await p.locator(".ProseMirror").click();
    await p.keyboard.press("Control+End");
    await p.keyboard.press("Enter");
    await p.keyboard.type(marker2);
    await p.click('button:has-text("Save draft")');
    await toast("Draft saved");
    await p.click('button:has-text("Publish latest changes")');
    await toast("Published");
    check("second published change is live", (await html("/privacy-policy")).includes(marker2));
    const revs = await one("SELECT COUNT(*) AS n FROM section_revisions WHERE section_id = ?", [priv.sid]);
    check("each publish recorded a revision", revs.n >= 2, `${revs.n} revisions`);

    // reorder footer links: move Cookie Policy (last) to the top, save
    const order0 = (await pool.query("SELECT slug FROM pages WHERE kind='policy' ORDER BY footer_position")).map((r) => r.slug);
    cleanup.push(async () => {
      for (const [i, s] of order0.entries()) await pool.query("UPDATE pages SET footer_position = ? WHERE slug = ?", [i, s]);
    });
    await p.goto(BASE + "/admin/policies", { waitUntil: "load" });
    for (let i = 0; i < 3; i++) await p.click('button[aria-label="Move Cookie Policy up"]');
    await p.click('button:has-text("Save footer order")');
    await toast("Footer order saved");
    const pub = await html("/contact");
    const firstLegal = pub.match(/aria-label="Legal"[\s\S]*?href="([^"]+)"/)?.[1];
    check("reordered footer links appear on the site immediately", firstLegal === "/cookie-policy", `first=${firstLegal}`);
    // put the order back through the admin (keeps the public cache in sync)
    await p.goto(BASE + "/admin/policies", { waitUntil: "load" });
    for (let i = 0; i < 3; i++) await p.click('button[aria-label="Move Cookie Policy down"]');
    await p.click('button:has-text("Save footer order")');
    await toast("Footer order saved");
    const back = (await html("/contact")).match(/aria-label="Legal"[\s\S]*?href="([^"]+)"/)?.[1];
    check("footer order restored", back === "/privacy-policy", `first=${back}`);

    // create → stays hidden → publish → sitemap; unpublish → removed
    const slug = `test-policy-${Date.now().toString(36)}`;
    cleanup.push(() => pool.query("DELETE FROM pages WHERE slug = ?", [slug]));
    await p.fill("#np-title", "Test Policy");
    await p.fill("#np-slug", slug);
    await p.click('button:has-text("Create draft")');
    await p.waitForURL(/\/admin\/policies\/[0-9a-f-]{36}$/, { timeout: 20000, waitUntil: "commit" });
    await p.waitForSelector("text=Draft — hidden from visitors");
    const r1 = await fetch(`${BASE}/${slug}`);
    check("new draft policy returns 404 to visitors", r1.status === 404, String(r1.status));
    check("unpublished policy excluded from sitemap", !(await html("/sitemap.xml")).includes(`/${slug}<`));
    await p.click('button:has-text("Publish policy")');
    await toast("Published");
    const r2 = await fetch(`${BASE}/${slug}`);
    check("published new policy is live", r2.status === 200, String(r2.status));
    check("published policy added to the sitemap", (await html("/sitemap.xml")).includes(`/${slug}</loc>`));
    await p.click('button:has-text("Unpublish")');
    await toast("Unpublished");
    const r3 = await fetch(`${BASE}/${slug}`);
    check("unpublished policy hidden again (404) and removed from sitemap", r3.status === 404 && !(await html("/sitemap.xml")).includes(`/${slug}<`), String(r3.status));

    // revision restore: restore the older of our two revisions (contains marker, not marker2)
    await p.goto(`${BASE}/admin/policies/${priv.id}`, { waitUntil: "load" });
    const restoreBtns = p.locator('button:has-text("Restore")');
    const nRestore = await restoreBtns.count();
    if (nRestore >= 2) {
      p.once("dialog", (dlg) => dlg.accept());
      await restoreBtns.nth(1).click();
      await p.waitForSelector('[role=status]:has-text("restored")', { timeout: 20000 }).catch(() => {});
      const after = await one("SELECT JSON_UNQUOTE(JSON_EXTRACT(draft_content,'$.body')) AS body, dirty FROM page_sections WHERE id = ?", [priv.sid]);
      check("revision restore puts the earlier version into the draft", after.dirty === 1 && after.body.includes(marker) && !after.body.includes(marker2));
      check("restored draft stays private until published", (await html("/privacy-policy")).includes(marker2));
    } else check("revision restore puts the earlier version into the draft", false, `${nRestore} Restore buttons`);
    // republish the ORIGINAL published text through the admin (refreshes the public cache) …
    await pool.query("UPDATE page_sections SET draft_content = ? WHERE id = ?", [S(priv.content), priv.sid]);
    await p.goto(`${BASE}/admin/policies/${priv.id}`, { waitUntil: "load" });
    await p.click('button:has-text("Publish latest changes")');
    await toast("Published");
    const restored = await html("/privacy-policy");
    check("original policy text republished", !restored.includes(marker) && !restored.includes(marker2));
    // … then put back any pending (unapproved) draft exactly as it was — never publish it
    await pool.query("UPDATE page_sections SET draft_content = ?, dirty = ? WHERE id = ?", [S(priv.draft_content), S(priv.draft_content) === S(priv.content) ? 0 : 1, priv.sid]);
    check("no browser errors in the Policy Manager", errs.length === 0, errs.slice(0, 2).join(" | "));
    await p.screenshot({ path: `${OUT}/admin-policy-editor.png`, fullPage: true }).catch(() => {});
    await ctx.close();
  }
} catch (e) {
  check("final checks completed without crashing", false, e.stack?.split("\n").slice(0, 3).join(" "));
} finally {
  for (const fn of cleanup.reverse()) await fn().catch((e) => console.warn("cleanup:", e.message));
  await b.close().catch(() => {});
  await pool.end().catch(() => {});
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
