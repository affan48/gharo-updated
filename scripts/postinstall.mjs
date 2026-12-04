/**
 * npm postinstall (development and cPanel):
 *  1. copies the MapLibre worker into public/maplibre (served statically);
 *  2. generates the Prisma client ONLY when the Prisma CLI is installed (development, or a server-side build with
 *     `npm install --include=dev`). The cPanel deployment package ships the pre-generated client in src/generated and
 *     a prebuilt .next, so a production-only install (`npm install --omit=dev`) needs neither the CLI nor a build.
 */
import fs from "node:fs";
import { execSync } from "node:child_process";

const worker = "node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs";
if (fs.existsSync(worker)) {
  fs.mkdirSync("public/maplibre", { recursive: true });
  fs.copyFileSync(worker, "public/maplibre/maplibre-gl-worker.mjs");
  console.log("maplibre worker copied");
}

if (fs.existsSync("node_modules/prisma/package.json")) {
  execSync("npx prisma generate", { stdio: "inherit" });
} else if (!fs.existsSync("src/generated/prisma/client.ts")) {
  console.warn("! Prisma client not found in src/generated and the Prisma CLI is not installed — run `npm install --include=dev` and `npx prisma generate`.");
} else {
  console.log("using the pre-generated Prisma client (src/generated)");
}
