# Final acceptance report — Gharo Properties

Date: 2026-12-01 · Local development and testing only — **not deployed**. A Git checkpoint was taken before any change (`git log`: "Checkpoint before final development pass").

## Phase 4 — Google Maps integration and property page corrections (2026-12-02)

Local only — **nothing pushed, nothing deployed**. Google Maps keys live only in the git-ignored `.env.local`; docs, `.env.example` and the ZIP contain placeholders only.

**Property detail page (corrected).**
- Order: hero/gallery → title and location → specifications → description → Location & connectivity → one interactive map → documentation → enquiry → related.
- The map that covered the hero is gone. Root cause: `MountWhenNear` defaults to `absolute inset-0`, and the property and contact map wrappers did not override it.
- **One map per property, chosen from the property's own data:**

  | Property data | Map shown |
  | --- | --- |
  | Land Cutting project with plots | "Fly to the land and explore its layout", with the property's marker and directions |
  | Coordinates only, or coordinates + boundary | "Explore the Property Location" (Google Hybrid, marker, the boundary if stored, fly-in) |
  | No valid coordinates | "Location unavailable" |

- The fabricated single-plot "project" that was built from a boundary has been removed.
- Location & connectivity: location name, the optional full address, coordinates, and Get directions / Open in Google Maps / Copy / Share for that property. Distances are labelled straight-line; only "via N-5" distances are road distances.

**Admin property form.**
- Featured image (hint).
- Gallery editor: upload or choose from the library, preview, alt text, reorder, replace, remove.
- Location name and full address (new `address` column).
- Latitude/longitude synced with the satellite picker (Places search, click, drag, typed values).
- Optional boundary (draw, edit, import, paste, clear).
- Saving updates the live page without a rebuild.

**Google fallback hardening.**
- A rejected key, exhausted quota or billing problem now switches every surface to the MapLibre map, with the note "Open-data map shown".
- This includes the 3D land explorer, which previously stayed as an empty Google 3D element when the key was rejected.
- Detection signals: `gm_authFailure`, Google's documented console error codes, 3D `gmp-error`, Google's error overlay, or a 2D tiles watchdog.
- Maps receive markers only after Google has delivered tiles.

**Database:** migration `20261201181545_property_address` (`ALTER TABLE properties ADD address VARCHAR(300) NOT NULL DEFAULT ''`). No drops and no reset. `database/upgrades/20261201181545_property_address.sql` was added.

**Tests (final build):**

| Suite | Result |
| --- | --- |
| TypeScript / ESLint / build | pass |
| Property page end-to-end (`scripts/property-page-check.mjs`) | 60/60 on both the live-Google port and the fallback port. Covers 3 temporary properties created through the admin (coordinates only / with boundary / no coordinates), uploads, gallery reorder, desktop and mobile, the edit → live update, the land-project property and a boundary-only property. All temporary records and uploads were removed afterwards (`scripts/property-page-cleanup.mts`). |
| Admin | 45/45 |
| User flows | 25/25 |
| Release checks | 44/44 |
| Responsive | 176/176 |
| Unit and DB suites | curve 8/8 · sanitiser 12/12 · DB CRUD 14/14 · authorisation audit pass |
| Development mode | 5/5 |
| Smoke | no page errors |
| Integration | **65/66** — see the first limitation below |
| Live Google suite (`google-site-check.mjs`, port 3000) | 48/56 on the first run of 2026-12-01 (failures: the property map moved by design, test updated; plus the start of quota exhaustion); 15/30 on the rerun, cut short once the key's **daily Maps JavaScript 2D quota** ran out ("Maps Demo Key limit reached"). Live Google **3D** was verified rendering on 2026-12-02. 2D Hybrid, Places and Embed rendered in earlier runs that day, but could not be re-verified after the quota ran out. |

**Phase 4 limitations.**
- With a *rejected* key (port 3200 is deliberately not on the key's allowed referrers), Google's own script can throw an uncaught `getRootNode`/`keys` TypeError just after it reports the failure. Traces show no site code running in between. The fallback works and nothing visible breaks. Integration check "no uncaught browser errors in admin" fails for this reason. The assertion was not changed.
- The supplied key behaves as a demo/limited key with a small daily 2D quota. Production needs keys from a billing-enabled project, rotated and restricted to the production domain (see GOOGLE-MAPS-SETUP.md).

## Readiness

**Ready for cPanel deployment, pending business inputs** (hosting credentials, production domain, real contact details, legal approval of the policy texts). Every automated test passes against a real MariaDB 10.11 database in both production and development modes.

## Bugs found and fixed

| # | Bug | Root cause | Fix |
| --- | --- | --- | --- |
| 1 | Homepage crash `Cannot read properties of undefined (reading 'x')` in `Traffic.useFrame` | After a tab was hidden for roughly 2½–5 minutes, R3F reports the whole gap as one frame delta. `(t + dir·speed·dt + 1) % 1` then went **negative** (JS `%` keeps the sign), and `getPointAt(t < 0)` indexes past the curve's control points. Reproduced in `scripts/curve-test.ts` with exactly the reported error. | New `src/lib/curve-safe.ts` with delta clamp (≤ 1/15 s), true positive wrap, clamped `pointAt`/`tangentAt` with degenerate-tangent fallback, and validated curves (finite points, duplicates removed, positive length). Applied to traffic, road mesh, hero camera path, connectivity route pulses and camera, About canvas, terrain time uniform and wind-turbine rotors. |
| 2 | Header flicker while scrolling | Show/hide was decided per scroll event with a 2 px threshold. Lenis lerp tails, trackpad noise, ScrollTrigger pin refreshes and mobile address-bar resizes produced opposite micro-deltas, so each flip restarted a 700 ms slide. The blur layer was toggled on and off. | Cumulative-distance hysteresis (hide after 72 px down, show after 28 px up), rAF-throttled evaluation, suppression during resize and ScrollTrigger refresh, state set only on change, always-mounted fading background layer, safe-area padding. |
| 3 | New-policy URL slug corrupted (`debug-policydbg-…`) | Auto-slug ran on blur and raced with typing | Slug follows the title live until the slug field is edited by hand |
| 4 | Seeded timestamps 5 h ahead | Raw-SQL seed used the MySQL server's local time zone; Prisma writes UTC | Every DB session runs `SET time_zone='+00:00'` (app, seed, CLI) |
| 5 | Hidden art-directed hero image downloaded at full width | `sizes="100vw"` on both mobile and desktop variants | Breakpoint-aware `sizes` |
| 6 | Map tile decode errors could surface as page errors | No MapLibre error handler | `withTileFallback`: tile errors logged as warnings; a source that keeps failing is degraded (terrain off / satellite layer hidden, vector base remains) |
| 7 | 8 VS Code CSS warnings (`@theme`, `@utility`) | Editor validator doesn't know Tailwind v4 at-rules; production CSS was fine | `.vscode/tailwind.css-data.json` declares the v4 at-rules, plus Tailwind extension association and recommendation. Unknown-at-rule validation is **not** disabled. |

## New features

- **Footer redesign:** Brand / Quick Links / Our Services / Contact groups; two-column mobile layout; Call and WhatsApp buttons; social icons; bottom row with copyright and legal links (current page marked). All content comes from the admin.
- **Policy pages:** `/privacy-policy`, `/terms-and-conditions`, `/investment-disclaimer`, `/cookie-policy`, with an editorial layout, effective/updated dates, contact block and SEO metadata. Text reflects actual behaviour: no analytics or ads; staff-only cookies `gp_session` and `__prerender_bypass`; one `sessionStorage` flag; map tiles from OpenFreeMap, EOX and AWS. Each shows a **"Draft pending legal review"** notice and `[placeholders]` until approved.
- **Policies & Legal Pages** admin module (`/admin/policies`): create, edit (TipTap H2/H3, bold, italic, lists, links), dates, draft, preview, publish/unpublish, revision restore, footer label/visibility/order, SEO. HTML is sanitised on save and on render (`sanitize-html` allow-list).
- **Sitemap:** real `lastmod` dates; includes the 7 pages, published custom/policy pages and non-demo listings. Excludes admin, API, drafts, archived content, `noindex` pages and demo listings (demo listings also get `noindex`).
- **Security headers:** Permissions-Policy, plus HSTS when the site URL is HTTPS.

## Database changes

Migration `20261130191132_policy_pages`: `ALTER TABLE pages ADD kind, footer_label, show_in_footer, footer_position` and one index. No drops; the database was not reset. Results:
- `database/gharo-properties.sql` was regenerated.
- `database/upgrades/20261130191132_policy_pages.sql` was added for existing installs. It was verified on a copy of the previous release: policies added, an admin edit and an existing enquiry were preserved, and there is no schema drift.

## Test results (final run: `scripts/raw/qa/SUMMARY.txt`)

| Suite | Result |
| --- | --- |
| TypeScript / ESLint / production build | pass / pass / pass (0 warnings) |
| Curve regression (reproduces the old crash, proves the fix) | 8/8 |
| Rich-text sanitiser | 12/12 |
| Authorisation audit (59 actions, 5 admin API routes) | pass |
| DB CRUD (Prisma, FK/unique, rollback, cascades) | 14/14 |
| Integration (auth, publish, uploads, private files, roles, enquiries, restart persistence) | 66/66 |
| Admin security and every module renders | 45/45 |
| Smoke (all routes, desktop and mobile) | no page errors |
| Responsive (320–1920 px × 12 routes, footer, header, menu) | 176/176 |
| User flows | 25/25, no errors |
| Release checks (hero time jumps and tab switch, header stability, policies, footer, sitemap, XSS, revision restore) | 44/44 |
| Development mode (`next dev`) | 5/5, no runtime or hydration errors |
| Link and SEO crawl | 19/19 pages clean, 0 broken links |
| Fresh SQL import / upgrade import | pass / pass, zero drift |

No tests were skipped. Not automatically tested: real SMTP delivery (no mail server), and a real cPanel/Passenger host (`server.js` was verified locally).

## Performance (measured locally, production build, localhost, software WebGL)

| Page | LCP | CLS | JS transferred | Images |
| --- | --- | --- | --- | --- |
| Home (desktop) | 0.82 s | 0.0001 | 561 KB | 1.2 MB |
| Home (mobile) | 1.06 s | 0 | 561 KB | 1.2 MB |
| Properties (desktop) | 1.36 s | 0 | 316 KB | 50 KB |
| Privacy policy (mobile) | 0.20 s | 0 | 313 KB | 0 |

At most 3 WebGL canvases are mounted while scrolling the homepage, and off-screen ones stop rendering. No Lighthouse score is claimed.

## Deployment package

`deploy/gharo-properties-cpanel-<date>.zip` + `.sha256`. It is a source package; dependencies are installed and the site is built on the Linux server. A secret scan passed, and the archive contains no `node_modules`, `.next`, `.env*` (except `.env.example`), `.devdb`, uploads or test output. Instructions: [CPANEL-DEPLOYMENT.md](CPANEL-DEPLOYMENT.md).

## Local admin access

Start the DB with `npm run devdb:start`, then `npm run build && npm start` (or `npm run dev`) and open `http://localhost:3000/admin`. The local test Super Admin's email and password are in `.devdb/credentials.local` (local only, never packaged). Or create your own account with `npm run admin:create`.

## Remaining business inputs

Real phone, WhatsApp, email and address (currently placeholders); real listings to replace the demonstrations; registered business name, hosting provider, data-retention period and governing-court city in the policies; legal approval, then switch off the draft notices; production domain and hosting credentials; SMTP mailbox (optional).

## Known limitations

- `THREE.Clock` deprecation warning from R3F internals (harmless).
- Shared hosting may lack the ~2 GB RAM needed to build; the fallback (build on Linux, upload `.next`) is documented.
- `@electric-sql/pglite` appears in the lockfile only via the Prisma CLI's own tooling and is not used at runtime.
