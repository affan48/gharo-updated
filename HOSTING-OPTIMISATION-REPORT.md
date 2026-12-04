# Hosting optimisation report — cPanel (1 GB RAM · 2.3 GB disk)

Target account: cPanel Node.js deployment interface, 1 GB physical memory, 100 % CPU, 10 MB/s disk I/O, 20 entry processes, 2.3 GB storage, 23.7 GB bandwidth, valid SSL, domain gharoproperties.pk.

**Labels:** **Measured** values come from local tests (Windows 10, Node 24, MariaDB 10.11) on a clean installation of the final package. **Estimate** marks a calculated value. Local measurements are not a guarantee of production-hosting performance.

## 1. Deployment strategy

| Option | Assessment |
| --- | --- |
| Source-only package, build on the server (previous release) | **Rejected for 1 GB RAM.** `next build` peaked at ≈ 0.95–1.3 GB locally (measured, Webpack, with `webpackMemoryOptimizations`), so the build would likely be killed on the server |
| Next.js `standalone` output | **Not adopted.** It would need re-verifying Prisma's runtime files, sharp's native binary, the media route, `server.js` and Passenger. It also ships a traced `node_modules` built on Windows, i.e. Windows native binaries for sharp, which the brief forbids |
| **Prebuilt runtime package + production install on the server** | **Chosen.** The ZIP holds the compiled site (`.next`, no caches), the pre-generated Prisma client (`src/generated`) and the source. The server only runs `npm install` (production mode), which downloads the Linux builds of the native packages. Nothing is built on the server |

What made prebuilt possible:
- **Runtime browser config.** Google browser keys were build-time `NEXT_PUBLIC_*` values, so a prebuilt package would have needed real keys inside it. They are now read from the server environment at runtime and delivered by `/gp-config.js`. Keys can be added or rotated in cPanel without a rebuild, and no key is compiled into the build (verified by the package secret scan and the `final-content` test).
- **Runtime site URL.** `SITE_URL` is read at runtime; the sitemap and `robots.txt` are rendered per request.
- **Clean release build.** `scripts/release-build.mjs` builds against a database freshly imported from `database/gharo-properties.sql`, so prerendered pages contain production content only (no demo listings, no local contact data). The package records the release in `.next/release.json` and refuses a stale build.
- **Plain config.** `next.config.mjs` (plain ESM) means no TypeScript transpile on server start.
- **Lean production install.** Build-only packages (TypeScript, Tailwind/PostCSS, `@types/*`, Prisma CLI) are dev dependencies. `postinstall` uses the pre-generated client when the CLI is absent.
- **Webpack build.** CloudLinux symlinks `node_modules` outside the app root (reproduced in the previous release).

The Linux path was verified by analysis, not on a Linux host:
- The lockfile contains the `linux-x64-gnu` builds (sharp, Next SWC, lightningcss).
- ZIP paths are POSIX.
- The build output uses relative chunk paths. Absolute Windows paths appear only as opaque module IDs, consistently on both sides.
- The clean-install test moves `node_modules` outside the app folder, as on CloudLinux.

## 2. Measurements (final package, clean installation)

| Item | Value | Type |
| --- | --- | --- |
| Deployment ZIP | ≈ 8.2 MB, ≈ 800 files | measured |
| Extracted package (without dependencies) | 28 MB: `.next` 19 MB · `src` 4.5 MB · `public` 3.5 MB · `database` 0.7 MB | measured |
| Production dependencies (`npm ci --omit=dev`) | 943 MB on Windows. The Linux builds of the native packages are of similar size | measured / estimate for Linux |
| **Installed runtime footprint** | **≈ 0.97 GB** (dependencies + extracted package) | measured |
| Persistent media | 0 at launch. Grows ≈ 1–3 MB per photo (WebP master ≤ 2560 px + 640/1280/1920 variants + thumbnail) | estimate |
| Database | < 5 MB at launch (39 tables) | measured |
| Peak storage during installation | ≈ 1.3 GB. ZIP 8 MB + extracted 28 MB + dependencies 0.94 GB + npm download cache in `~/.npm` (≈ 0.3 GB, compressed packages) | estimate |
| Free disk after installation (2.3 GB account) | ≈ 1.0–1.3 GB, depending on whether the npm cache is cleared | estimate |
| Runtime memory, idle (`server.js`) | ≈ 90 MB working set / ≈ 99 MB private | measured |
| Runtime memory, peak under the full test load | ≈ 300 MB working set / ≈ 370 MB private | measured |
| Server start → first response | 2.6 s | measured |
| Build memory (never on the server) | ≈ 0.95–1.3 GB | measured |

### Compatibility

| Limit | Assessment |
| --- | --- |
| 1 GB RAM | **The runtime fits** (peak ≈ 0.37 GB of 1 GB). The build would not fit reliably, so it is not run on the server |
| 2.3 GB storage | **Fits** at ≈ 0.97 GB installed (≈ 1.3 GB peak during install), leaving ≈ 1 GB for media, email and backups. Keep backups off the account and prefer images over long videos |
| Below 1 GB installed (target) | **Met, narrowly** (0.97 GB). The Prisma CLI and TypeScript (≈ 0.17 GB) are installed even in production mode, because `@prisma/client` declares them as optional peer dependencies. They can be removed after installation with `npm uninstall prisma typescript --no-save` (Terminal or **[Host]**) |
| 20 entry processes | One Node process (Passenger); DB pool limited by `DB_CONNECTION_LIMIT` (3 recommended) |
| 10 MB/s disk I/O | The install is the heaviest I/O (≈ 0.9 GB written, a few minutes). Runtime I/O is small |

## 3. Server performance review

| Area | Status |
| --- | --- |
| Database pool | `DB_CONNECTION_LIMIT` (default 5, 3 recommended on shared hosting); the single Prisma client is reused |
| Background processes | None. No cron jobs, workers or polling. Map-provider health uses browser beacons only |
| Caching | Content uses the Next.js data cache with tag revalidation (instant updates after admin saves). `.next/cache` is not shipped; it grows modestly with optimised images |
| Image processing | sharp: cache disabled, **one worker thread** (`sharp.concurrency(1)`), input limited to **50 MP** (was 80 MP; still accepts 48 MP phone photos), WebP output ≤ 2560 px, safe type and signature checks, per-type size limits (`MAX_IMAGE_UPLOAD_MB` 10, `MAX_VIDEO_UPLOAD_MB` 100) |
| API limits | Enquiries: 5 per 10 min per IP + honeypot. Map-health beacons: 30 per 10 min per IP, 2 KB cap |
| Map telemetry storage | `map_health_events`, pruned after 90 days automatically |
| Log growth | Passenger writes `stderr.log` in the app folder. The site logs only errors and short warnings; check its size occasionally (step 29 of the deployment guide) |
| Heavy work in the browser | The cinematic Three.js map and MapLibre/Google maps render in the visitor's browser, lazy-loaded near the viewport |
| Performance (local production build, Chrome, software WebGL) | Homepage LCP ≈ 0.7 s desktop / ≈ 1.2 s mobile emulation, CLS ≈ 0. These local numbers are not a guarantee for the hosting server |

## 4. Media

- Uploads are stored in `UPLOAD_DIR` outside the application root. They survive redeployments and restarts (verified: an image uploaded on the clean install was still served after restarting `server.js`).
- The package contains **no development uploads** (`storage/` is excluded).
- Approved site imagery (`public/`) is unchanged; map assets are included.
