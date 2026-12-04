/**
 * Release build for the cPanel package (prebuilt — no build on the 1 GB hosting server).
 *
 *   RELEASE_DATABASE_URL=mysql://user:pass@host:port/clean_db  node scripts/release-build.mjs
 *
 * RELEASE_DATABASE_URL must point to a database freshly imported from database/gharo-properties.sql, so the pages
 * prerendered into .next contain the production install content only (no development data, no demo listings).
 * The build runs with SITE_URL=https://gharoproperties.pk and WITHOUT Google keys (they are read at runtime from the
 * server environment via /gp-config.js). Writes .next/release.json, which scripts/package-deploy.mjs requires.
 */
import { execFileSync, execSync } from "node:child_process";
import fs from "node:fs";

const db = process.env.RELEASE_DATABASE_URL;
if (!db) throw new Error("Set RELEASE_DATABASE_URL to a clean database imported from database/gharo-properties.sql.");
const SITE = process.env.RELEASE_SITE_URL || "https://gharoproperties.pk";
const env = {
  ...process.env,
  NODE_ENV: "production",
  DATABASE_URL: db,
  SITE_URL: SITE,
  NEXT_PUBLIC_SITE_URL: SITE,
  // browser keys are runtime-only: never compiled into the release
  NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: "",
  NEXT_PUBLIC_GOOGLE_MAPS_EMBED_API_KEY: "",
  NEXT_PUBLIC_GOOGLE_PLACES_API_KEY: "",
  GOOGLE_MAPS_API_KEY: "",
  GOOGLE_MAPS_EMBED_API_KEY: "",
  GOOGLE_PLACES_API_KEY: "",
};
fs.rmSync(".next", { recursive: true, force: true });
execSync("npx prisma generate", { stdio: "inherit", env });
execFileSync(process.execPath, ["node_modules/next/dist/bin/next", "build", "--webpack"], { stdio: "inherit", env });
const buildId = fs.readFileSync(".next/BUILD_ID", "utf8").trim();
let commit = "";
try {
  commit = execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
} catch {}
fs.writeFileSync(".next/release.json", JSON.stringify({ buildId, siteUrl: SITE, builtAt: new Date().toISOString(), commit, googleKeys: "runtime" }, null, 2));
console.log(`✓ release build ${buildId} for ${SITE} (commit ${commit || "?"})`);
