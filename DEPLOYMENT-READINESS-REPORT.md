# Deployment readiness report: gharoproperties.pk

Date: 2026-12-03 · Package: `gharo-properties-cpanel-final.zip` · Target: cPanel v138, Setup Node.js App (Passenger/CloudLinux), MariaDB/MySQL, 2.3 GB storage.

**Status:** ready for manual deployment. Nothing has been pushed, uploaded or deployed. Follow [CPANEL-DEPLOYMENT.md](CPANEL-DEPLOYMENT.md).

## 1. Requirements

| Item | Value |
| --- | --- |
| Node.js | **22.x recommended.** Supported: 20.19+, 22.12+ or 24+, set by Prisma 7 (`package.json` engines `^20.19 \|\| ^22.12 \|\| >=24.0`). Node 18 is not supported |
| Database | MariaDB 10.6+ / MySQL 8.0+ (tested on MariaDB 10.11) |
| Startup file | `server.js` (Passenger provides the port) |
| Build | `npm run build` = `next build --webpack` (see §3) |
| Build memory | measured peak ≈ 0.95–1.3 GB; allow a 1.5 GB process limit |
| Disk | ≈ 1.4 GB right after the build; ≈ 1.0 GB after deleting `.next/cache`; see §6 |

## 2. Package contents

**Included:**
- the application source (`src/`), `public/` (map textures and imagery);
- `package.json` and `package-lock.json`, `server.js`, `next.config.ts`, `prisma/` (schema plus 4 migrations), `prisma.config.ts`;
- `database/gharo-properties.sql` (fresh install), `database/upgrades/*.sql` (3), and `database/optional/demo-listings.sql` (staging only);
- `scripts/create-admin.ts` and the other runtime scripts;
- `.env.example`, `CPANEL-DEPLOYMENT.md`, this report, `FINAL-ACCEPTANCE-REPORT.md`, `MAP-SYSTEM-UPGRADE-REPORT.md`, and the admin/Google/database guides.

**Layout:** extracting gives the application root directly (`package.json`, `server.js` … at the top level). Entries use POSIX `/` paths, and the packager verifies this.

**Excluded:**
- dependencies and build output: `node_modules`, `.next`, `src/generated`;
- version control and secrets: `.git`, every `.env*` except `.env.example`, `.devdb` (the local MariaDB binaries and credentials);
- media: `storage/` (uploads);
- development material: `deploy/`, test scripts and logs, screenshots, editor settings, historical development reports.

**Secret scan:** the packager checks every value from `.env.local` and `.devdb/credentials.local` against the archive (10 values), and an independent scan finds no Google-key-shaped strings.

## 3. Problems found and fixed during packaging

| Problem | Impact on cPanel | Fix |
| --- | --- | --- |
| The ZIP was created with backslash (`\`) path separators (Windows PowerShell `Compress-Archive`). **Earlier packages, including `gharo-properties-cpanel-phase4.zip`, have this defect** | Linux extracts files named `src\app\page.tsx` instead of folders, so the site cannot build | The packager uses Windows' built-in `tar.exe` (bsdtar) and refuses to keep an archive with non-POSIX entries or missing files |
| Turbopack (Next 16's default bundler) cannot build when `node_modules` is a symlink outside the app folder, which is exactly CloudLinux's `~/nodevenv` layout | `npm run build` fails: "Could not find the Next.js package" | Reproduced with a junctioned `node_modules`: Turbopack failed, Webpack built and served correctly. `npm run build` is now `next build --webpack`; development keeps Turbopack |
| Build tools (TypeScript, Tailwind/PostCSS, `@types/*`) were `devDependencies` | A production-mode "Run NPM Install" would skip them, and the build would fail | Moved to `dependencies` (no version changes). Lint and browser-test tools remain dev-only |
| Demonstration listings were part of the install SQL | Fake inventory on the live site | The install SQL contains genuine listings only (there are none yet). Demo listings moved to `database/optional/demo-listings.sql`. If a database query fails, the site no longer falls back to demo listings |
| React hydration error on `/map` after a Google failure earlier in the same browser | Console error; React re-renders the page client-side | Map-provider checks made during render are now hydration-safe. `flows` fails on any hydration error (30/30 pass) |
| Build peak memory ≈ 1.3 GB | Risk of the build being killed on shared hosting | `experimental.webpackMemoryOptimizations`: measured ≈ 0.95 GB |

## 4. Verification

### 4.1 QA suite (production Webpack build, Google blocked or unauthorised)

| Suite | Result |
| --- | --- |
| TypeScript / ESLint | pass / pass (0 problems) |
| Production build (`next build --webpack`) | pass |
| Unit (curve, sanitize) · permissions audit · DB CRUD | 8/8 · 12/12 · PASS · 14/14 |
| Integration (admin UI → MySQL → public pages, media security, restart persistence) | **67/67** |
| Admin modules | **45/45** |
| Smoke (every route, desktop + mobile) | pass; only expected Google referrer messages (see §7) |
| Responsive (multiple widths) | **176/176** |
| Flows (filters, CTAs, map page, contact form, Land Explorer, hydration) | **30/30** |
| Final checks | **44/44** |
| Map health / fallback (mocked quota; Google requests intercepted) | **23/23** |
| Performance (homepage) | LCP 0.67 s desktop / 1.18 s mobile, CLS ≈ 0 |
| Dev mode | 4/5. The `/contact` Google Embed returned 403 because the key doesn't authorise port 3400; no hydration or runtime errors |

### 4.2 Clean install from the ZIP (simulating cPanel)

1. Extracted the ZIP into an empty folder: 265 files, flat root, no `node_modules`.
2. Imported `database/gharo-properties.sql` with the **restricted app user** into a **new empty database**:
   - 39 tables, 4 migration records, 0 users, 0 listings, 9 chapters, 4 policy pages;
   - `prisma migrate status`: up to date; `prisma migrate diff`: empty (no drift).
3. `npm ci --omit=dev` (production mode): OK. Dev-only packages were omitted, and the Prisma client was generated by `postinstall`.
4. Moved `node_modules` outside the app folder and linked it back, like CloudLinux. `next build --webpack`: OK.
5. `admin:create` with `ADMIN_EMAIL`/`ADMIN_NAME`/`ADMIN_PASSWORD` (non-interactive, the cPanel "Run JS script" route): Super Admin created.
6. `node server.js` (`NODE_ENV=production`): 30/30 live checks passed:
   - pages: the 7 main pages and the policy pages; chapter 09 CPEC present;
   - fresh install: no demonstration listings; Land Explorer "New land opportunities coming soon";
   - SEO and security: sitemap uses `NEXT_PUBLIC_SITE_URL`; `robots.txt`; `/api/admin/media` returns 401 signed out;
   - admin: login with the created admin; all Maps modules (Regional Connectivity, chapters, routes & zones, Land Explorer, API Health & Usage, General Map Settings), properties, media, users;
   - **image upload** stored in an external `UPLOAD_DIR` and served from `/media/…`.
7. **Restarted `server.js`:** the uploaded image is still served, so persistent storage works.

### 4.3 Linux compatibility

- No native binaries are shipped. The lockfile lists the Linux x64 (glibc) builds that npm installs on the server: `@img/sharp-linux-x64` 0.35.5, `@next/swc-linux-x64-gnu` 16.4.6, `lightningcss-linux-x64-gnu`, `@tailwindcss/oxide-linux-x64-gnu`.
- Prisma 7 uses the pure-JavaScript MariaDB driver (`@prisma/adapter-mariadb`), so no query-engine binary is needed. `prisma generate` and `migrate status` worked in the clean install.
- The ZIP uses POSIX paths and has a flat root. `server.js` is CommonJS and uses only `node:http` + `next`.
- Not tested on an actual Linux host (no Linux machine was available here). The Linux-specific risks were addressed by analysis and simulation as above.

## 5. Database

| File | Purpose |
| --- | --- |
| `database/gharo-properties.sql` (≈ 200 KB) | Fresh install. Structure + migration history; roles (4) and permissions (17); global, map, Land Explorer and regional-map settings; pages and sections (31); services (5); navigation; SEO; 4 policy pages; 24 map locations; verified routes (3) and zones (9, including the CPEC Port Qasim coal power zone); 9 connectivity chapters including **09 CPEC & Industrial Connectivity**; the API-health table. **No users, no passwords, no test credentials, no listings** |
| `database/upgrades/*.sql` | For an existing install: policy pages → property address → map system. Additive, never overwrite admin edits, never add demo listings |
| `database/optional/demo-listings.sql` | **Demonstration records, kept separate:** 8 properties, 6 rentals, 1 illustrative land-cutting layout, all `is_demo = 1`. For staging only; not for the live site |

**Genuine vs demonstration records:** every listing in the project data and the local database is a demonstration record. There are no genuine property records yet, so the production site starts empty and real listings are added in **Admin → Listings**. The local development database was not modified or reduced.

## 6. Storage and memory (2.3 GB account)

| Part | Measured |
| --- | --- |
| ZIP / extracted app | 3.5 MB / 6 MB |
| `node_modules` (production install) | ≈ 970 MB |
| `.next` (Webpack) | ≈ 435 MB, of which ≈ 418 MB is `.next/cache` (deletable after building) → ≈ 17 MB |
| Database | < 5 MB |
| Media | grows; ≈ 1–3 MB per photo with variants |
| **Total** | **≈ 1.4 GB** right after building → **≈ 1.0 GB** with `.next/cache` deleted (≈ 43 % of 2.3 GB) |

The remaining ≈ 1.3 GB (after deleting the cache) must cover media, email and any on-account backups. Keep backups off the account and prefer images over video. Build memory peaked at ≈ 0.95–1.3 GB; if the build is stopped, the guide gives the `NODE_OPTIONS` setting and host-assisted options.

## 7. Remaining deployment blockers and risks

1. **[Must do] Google API keys:**
   - restrict the keys to `https://gharoproperties.pk/*` and `https://www.gharoproperties.pk/*`, and **rotate** the development keys;
   - set the `NEXT_PUBLIC_*` values **before** building;
   - until then, Google requests are rejected (as seen locally on unauthorised ports), and the site uses the open-data maps automatically.
2. **[Check with host] Node.js 22** must be available in Setup Node.js App, and the account's memory limit should allow ≈ 1.3 GB during the build. If not, the guide's step 14 lists the alternatives.
3. **[Check with host] "Run JS script" timeouts:** long scripts (`npm install`, `build`) can exceed the cPanel dialog's time limit on some hosts. The Terminal or host-assisted route is documented.
4. **[Content] No genuine listings.** The site launches with an empty Land Explorer and Properties page until real records are added.
5. **[Legal] Policy pages** still show the "draft pending legal review" notice until approved and published in the admin.
6. **Not verified live:**
   - Google 2D/3D/Places/Embed rendering on the production domain (the keys don't authorise local test ports);
   - SMTP delivery (no mailbox credentials);
   - a real CloudLinux host.

   Check them using the guide's step 20 checklist after deployment.
7. **Intermittent third-party error:** in one of three full screenshot runs, Chrome logged `Failed to execute 'attachShadow'` on the homepage while Google's 3D map script was loading under a rejected key. Nothing in the site's code or bundle makes that call, and it did not recur in two more full runs and three targeted attempts.
8. **Old packages:** `deploy/gharo-properties-cpanel-20261130.zip` and `-phase4.zip` have the backslash-path defect. Use only `gharo-properties-cpanel-final.zip`.

Restrictions observed: nothing pushed to GitHub, the remote is unchanged, nothing deployed to cPanel or Vercel, no Google Cloud billing or quota changes, no database records deleted, no redesign.
