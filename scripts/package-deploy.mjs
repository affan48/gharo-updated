/**
 * Builds a clean cPanel deployment ZIP:  node scripts/package-deploy.mjs
 * Output: deploy/gharo-properties-cpanel-<date>.zip (+ a SHA-256 checksum file)
 *
 * Source-only package — dependencies are installed and the app is built ON THE SERVER (Linux), so no
 * Windows-built native modules (sharp, Prisma engines, etc.) are shipped. Excludes node_modules, .next,
 * local MariaDB (.devdb), uploads (storage), every .env file except .env.example, test output,
 * screenshots, browser test scripts and geodata build tooling. The finished archive is scanned for
 * known local secrets before it is kept.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
const outDir = path.join(root, "deploy");
const name = process.env.PACKAGE_NAME || `gharo-properties-cpanel-${date}`;
const staging = path.join(outDir, name);
const zip = path.join(outDir, `${name}.zip`);

// tracked + untracked-but-not-ignored files (respects .gitignore)
const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard"], { encoding: "utf8" }).split(/\r?\n/).filter(Boolean);

const EXCLUDE = [
  /^deploy\//,
  /^\.devdb\//,
  /^storage\//,
  /^node_modules\//,
  /^\.next\//,
  /^src\/generated\//,
  /^scripts\/raw\//,
  /^\.env(?!\.example$)/,
  /(^|\/)\.env\.[^/]*local$/,
  /^\.vscode\/launch\.json$/,
  /^\.claude\//,
  // browser/visual test tooling and geodata pipelines are not needed on the server
  /^scripts\/(smoke|flows|responsive|admin-test|integration-test|screens|devdb|fetch-geodata|build-assets|final-checks|perf|dev-check|google-site-check|google-live-check|property-page-check|link-audit|authz-audit|map-health-test|fetch-cpec-geodata|build-cpec-geodata)\.mjs$/,
  /^scripts\/property-page-cleanup\.mts$/,
  /^scripts\/run-all-tests\.sh$/,
];
const KEEP_IMAGES_UNDER = /^public\//; // site assets are needed; screenshots elsewhere are not
const selected = files.filter((f) => {
  const p = f.replace(/\\/g, "/");
  if (!fs.existsSync(path.join(root, p))) return false;
  if (EXCLUDE.some((re) => re.test(p))) return false;
  if (/\.(png|jpe?g)$/i.test(p) && !KEEP_IMAGES_UNDER.test(p) && !p.startsWith("src/")) return false;
  return true;
});

fs.rmSync(staging, { recursive: true, force: true });
fs.rmSync(zip, { force: true });
for (const f of selected) {
  const dst = path.join(staging, f);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(path.join(root, f), dst);
}

// ---- secret scan: values from local credential files must never appear in the package ----
const secrets = [];
for (const file of [".env.local", ".env", ".devdb/credentials.local"]) {
  if (!fs.existsSync(file)) continue;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (!m) continue;
    const v = m[2].replace(/^["']|["']$/g, "");
    if (/(PASSWORD|SECRET|PASS|DATABASE_URL|API_KEY|_KEY$)/.test(m[1]) && v.length >= 8) secrets.push({ key: m[1], value: v });
    if (m[1] === "DATABASE_URL") {
      try {
        const pw = decodeURIComponent(new URL(v).password);
        if (pw.length >= 6) secrets.push({ key: "DATABASE_URL password", value: pw });
      } catch {}
    }
  }
}
const leaks = [];
(function scan(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) scan(p);
    else if (fs.statSync(p).size < 20_000_000) {
      const text = fs.readFileSync(p, "latin1");
      for (const s of secrets) if (text.includes(s.value)) leaks.push(`${path.relative(staging, p)} contains ${s.key}`);
      if (/^\.env/.test(e.name) && e.name !== ".env.example") leaks.push(`${path.relative(staging, p)} is an env file`);
    }
  }
})(staging);
if (leaks.length) {
  fs.rmSync(staging, { recursive: true, force: true });
  console.error("✗ Secret scan failed — package NOT created:\n  " + leaks.join("\n  "));
  process.exit(1);
}

// ---- zip (PowerShell on Windows, `zip` elsewhere) ----
if (process.platform === "win32") {
  execFileSync("powershell", ["-NoProfile", "-Command", `Compress-Archive -Path '${staging}\\*' -DestinationPath '${zip}' -CompressionLevel Optimal -Force`], { stdio: "inherit" });
} else {
  execFileSync("zip", ["-qr", zip, "."], { cwd: staging, stdio: "inherit" });
}
const sha = createHash("sha256").update(fs.readFileSync(zip)).digest("hex");
fs.writeFileSync(`${zip}.sha256`, `${sha}  ${path.basename(zip)}\n`);
const size = fs.statSync(zip).size;
fs.rmSync(staging, { recursive: true, force: true });
console.log(`✓ ${path.relative(root, zip)} — ${selected.length} files, ${(size / 1048576).toFixed(1)} MB, secret scan passed (${secrets.length} local secrets checked)`);
console.log(`  SHA-256 ${sha}`);
