# Final acceptance report — Gharo Properties (final content release + regional map update)

Date: 2026-12-04, updated 2026-12-09 for the regional map update (§V7) · Domain: https://gharoproperties.pk · **Local only**: nothing has been pushed to GitHub, the remote is unchanged, and nothing is deployed (no Vercel, no cPanel). No DNS, Google Cloud billing or quota changes.

**Companion documents:**
- [CONTENT-UPDATE-REPORT.md](CONTENT-UPDATE-REPORT.md): content mapping and verification of regional facts.
- [HOSTING-OPTIMISATION-REPORT.md](HOSTING-OPTIMISATION-REPORT.md): deployment strategy and measurements.
- [CPANEL-DEPLOYMENT.md](CPANEL-DEPLOYMENT.md): 30-step guide for a fresh install, plus the update path.
- [ADMIN-GUIDE.md](ADMIN-GUIDE.md).
- [REGIONAL-MAP-UPDATE-REPORT.md](REGIONAL-MAP-UPDATE-REPORT.md): the 2026-12-09 map update (five locations, sources, tests).

**Status:** ready for manual cPanel deployment. There are no critical blockers. The client inputs in §V5 can be added after launch in the admin panel.

## V1. Website content

### Final navigation and pages

01 Home `/` · 02 Why Gharo? `/why-gharo` · 03 Properties `/properties` · 04 Location Intelligence `/location-intelligence` · 05 Investment Insights `/investment-insights` · 06 Our Services `/services` · 07 Contact `/contact`

- **Redirects:** `/about` → `/why-gharo` and `/map` → `/location-intelligence` (308, no loops).
- **Retained:** `/rent` stays as a secondary route; rental data and admin are kept.
- **Policy pages** (Privacy, Terms, Investment Disclaimer, Cookie) are secondary footer links.
- **Updated everywhere:** the menu, footer, sitemap and internal links.

### Homepage, in saved order; numbering follows the order automatically

1. Hero: "Beyond Land. Towards Opportunity.", "Gharo Properties | Est. 2003", Explore Opportunities and Schedule a Consultation; the cinematic terrain is unchanged.
2. Introduction: the brief's copy; years of experience calculated from 2003; credibility points.
3. Regional Connectivity map: new heading and description, "Explore Location Intelligence"; chapters 03, 04, 05 and 09 (CPEC) use the brief's copy.
4. Why Gharo: four cards plus "Understand Why Gharo Matters".
5. **Documentation & Transfer Assistance** (new, warm ivory panel).
6. Selected Opportunities: the "New land opportunities coming soon." empty state when there is no genuine inventory.
7. Interactive Land Explorer: unchanged; multi-location.
8. Services: the official five, with editable order and derived numbering.
9. Investment Philosophy, plus "Explore Investment Insights".
10. **Overseas Pakistanis** (new): two-column editorial layout, four highlights, image, trust statement, disclaimer, CTAs, WhatsApp only when a number is configured.
11. Final CTA, including the overseas consultation link.

**Footer:** the new description, Established 2003, the seven pages, the five services, confirmed contact details, policy links and the disclaimer.

### New pages and sections

- **Why Gharo?:** hero, investor perspective, connectivity, corridor map, verified project panels, land categories, CTA.
- **Investment Insights:** interactive 12-item checklist, documentation insights, industrial considerations, overseas guidance, disclaimer.
- **Updated:** Properties, Location Intelligence, Services and Contact heroes.
- **Contact:** Karachi office, admin@gharoproperties.pk, ten enquiry types, overseas fields.
- **Videos:** optional video slots on the introduction, documentation, overseas and each service. They stay hidden until a video is set: no empty players, no autoplay.

### Admin-editable

Everything above can be edited:
- **Sections Manager** (draft → preview → publish, visibility, position): every section's copy, images, CTA labels and URLs, video, the WhatsApp message and the disclaimer. This includes the overseas highlights and their order, and the regional project panels (linked to the verified map locations).
- **Services:** order, CTA and video fields.
- **Global Settings:** established year, contact, business and enquiry emails, address and label, office-coordinates confirmation, WhatsApp message.
- **Navigation, Header & Footer, SEO Manager.**
- **Enquiries:** filters for overseas, country, purpose and status; CSV export.

All changes persist in MySQL and appear without a rebuild (verified).

**Remaining unconfirmed content:** see §V5.

## V2. Existing functionality

| Feature | Status |
| --- | --- |
| Cinematic hero (Three.js terrain, roads, traffic) | Working; unchanged |
| Regional Connectivity Map | Working: 9 chapters, cameras, legend, info panels; forward and reverse scrolling re-verified on desktop and mobile in the 2026-12-09 update (§V7) |
| CPEC chapter (09) | Working, with the new copy; verified layers only, nothing invented |
| Interactive Land Explorer | Working: database coordinates, markers and clustering, boundaries, filters, panels, fly-to, region reset, modes, empty state |
| Google Maps fallback | Working: per-provider circuit breaker, MapLibre fallback, no flicker or repeated requests (map-health suite 23/23, mocked). Live Google rendering is **not verified** (see §V3) |
| Property management | Working; property image upload and persistence verified on the clean install |
| Boundary editing, location picker, optional subdivision | Working (admin suites) |
| Admin panel | Working: 45/45 admin checks, plus the new admin checks in `final-content` |
| Animations (GSAP, Lenis, section reveals, service chapters) | Kept; responsive and flows suites pass |

## V3. Testing

Production builds (Webpack) were tested with Google requests blocked or unauthorised, so live Google quota was never used.

| Suite | Result | Notes |
| --- | --- | --- |
| TypeScript · ESLint · production build | pass · pass (0 problems) · pass | |
| Unit: curve, sanitize | 8/8 · 12/12 | |
| Authorisation audit | PASS | Every server action and admin API route checks permissions |
| DB CRUD | 14/14 | |
| Integration (admin UI → MySQL → public pages, media security, restart persistence) | **67/67** | |
| Admin | **45/45** | |
| Smoke (every route, desktop and mobile) | pass | Expected messages only: the 404 test route and Google rejecting the local test port |
| Responsive (320 → 1920 px, menu, footer, overflow) | **187/187** | The first run found one new footer link under 32 px; fixed and re-run |
| Flows (filters, CTAs, location map, contact form, Land Explorer, hydration) | **30/30** | |
| Final checks | **44/44** | |
| Map health and fallback (mocked quota, providers independent, breaker, beacons) | **23/23** | |
| **Final content release** (seven pages, redirects, sitemap, copy, placeholders, keys, overseas validation + MySQL persistence, WhatsApp generation, checklist, form, admin draft/publish, enquiry filters, admin modules) | **65/65** | Also **65/65 on the clean prebuilt installation** |
| Clean install of the final ZIP (fresh SQL as restricted user → production-only install → no build → admin:create → `server.js`) | 29/30 live checks + restart persistence 3/3 | The one failure (sitemap followed the build URL) was fixed by rendering the sitemap per request; it is re-verified in the final package run |
| Dev mode (hydration and runtime warnings) | 5/5 | |
| Content upgrade (existing installation) | Verified | Previous release installed → simulated admin edits → upgrade file imported: edits kept, defaults updated, no schema drift |

**Totals:** 0 failed tests outstanding, 0 skipped. Live Google rendering checks are not run (below).

**Live API verification:** Google 2D, 3D, Places and Embed rendering on the production domain is **unverified**. The test keys are restricted to the developer's `localhost:3000` and must be replaced (§V5). Rejection and fallback behaviour was verified with mocked and blocked providers.

**Database:** the fresh install of `database/gharo-properties.sql` gives 39 tables, 5 migrations, 0 users and 0 listings; Prisma migrate status is up to date; no drift.

**Security:** permission audit; CSRF-protected uploads; upload type and signature checks; enquiry rate limits and honeypot; no credentials or keys in the package (secret scan) or in page HTML (tested); no test admin in the SQL; private documents never served publicly; admin and API excluded from the sitemap and robots.

## V4. Hosting readiness

| Item | Value |
| --- | --- |
| Node.js | 22.x recommended (20.19+, 22.12+ or 24+) |
| Database | MariaDB 10.6+ / MySQL 8.0+ (tested on MariaDB 10.11) |
| Strategy | **Prebuilt runtime package**: production-only `npm install` on the server, no build |
| ZIP size | ≈ 8–9 MB (exact size and SHA-256 in `deploy/gharo-properties-cpanel-final.zip.sha256` and the release notes) |
| Uncompressed package | 28 MB |
| Installed dependencies | 943 MB (measured, production mode) |
| Installed runtime footprint | ≈ 0.97 GB |
| Peak installation storage | ≈ 1.3 GB, including npm's temporary download cache (estimate) |
| Runtime memory (measured locally) | ≈ 99 MB idle, ≈ 370 MB peak (private) under the full test load |
| 1 GB RAM | **Compatible for running.** Building is not required and not recommended on the server |
| 2.3 GB disk | **Compatible** (≈ 1 GB left for media, email and backups) |

**Remaining hosting limitations:**
- Linux was not tested on a real host (simulated).
- The cPanel "Run NPM Install" button may time out on slow hosts; retry, or ask the host.
- The installed footprint is close to the 1 GB target (optional pruning is described in the hosting report).

## V5. Remaining client inputs (none fabricated)

| Item | Status |
| --- | --- |
| Phone number, WhatsApp number | **Not configured for production.** Hidden until entered in Global Settings. The local development admin contains values entered on 2026-12-01; they were **not** copied into the production SQL, because they couldn't be confirmed as business numbers |
| Office hours | Not configured (hidden) |
| Exact office coordinates | Unconfirmed. The written Karachi address and an address-based directions link are shown; there is no map pin |
| Property inventory, photos, surveyed boundaries | None genuine yet. The production install has no listings ("New land opportunities coming soon."); the demo records are in `database/optional/demo-listings.sql` (staging only) |
| Approved videos (brand, documentation, overseas, five services) | Not supplied; the slots are hidden |
| Social media links | Not supplied (none shown) |
| SMTP | Not configured. Enquiries are stored in MySQL and shown in the admin; email delivery is unverified |
| Google Maps production keys | New keys restricted to gharoproperties.pk are required; the development keys must be rotated |
| BYD plant site | Exact site and access road not published. Shown as an **indicative** marker at Gharo (STZA: 73.4 acres, under construction; production targeted, not confirmed). Enter the coordinates in Admin once published |
| Dhabeji SEZ boundary | Not published in georeferenced form. Indicative marker + 1,530-acre indicative circle (legend: "not a boundary") |
| Legal approval | The four policy pages, the investment disclaimer and the site disclaimers need professional legal review. The policy pages still display "draft pending legal review" |

## V6. Final deployment files

| File | Location |
| --- | --- |
| Deployment ZIP | `C:\Users\Brandimg2go\Desktop\ghari new\deploy\gharo-properties-cpanel-final.zip` |
| Checksum | `deploy\gharo-properties-cpanel-final.zip.sha256` |
| Previous verified release (rollback) | `deploy\previous\gharo-properties-cpanel-final-20261204.zip` (+ `.sha256`, SHA-256 52df0089…242f); older: `deploy\previous\gharo-properties-cpanel-final-20261203.zip` |
| Fresh-install SQL | `database/gharo-properties.sql` (inside the ZIP and the project) |
| Upgrade SQL | `database/upgrades/` — migration files (only the newest carries content) + the content-only `20261209120000_regional_map_content.sql` (regional map update) |
| Deployment guide | `CPANEL-DEPLOYMENT.md` |
| Admin guide | `ADMIN-GUIDE.md` |
| Final acceptance report | `FINAL-ACCEPTANCE-REPORT.md` |
| Screenshots | `deploy\screenshots\final\` (MapLibre-labelled captures show the fallback, not live Google); regional map update: `deploy\screenshots\regional\` |
| Local database backups (local only; not in the ZIP) | `deploy\backups\gharodev-before-final-content-20261204-2105.sql`, `deploy\backups\gharodev-before-regional-map-20261209.sql` |

## V7. Regional map update (2026-12-09)

Details, sources and the full test table: [REGIONAL-MAP-UPDATE-REPORT.md](REGIONAL-MAP-UPDATE-REPORT.md).

- **New map locations (verified coordinates):** Café Imran (OSM), Big Tree Farmhouse and Arabian Sea Country Club (supplied Google Maps links, cross-checked with OSM).
- **Indicative locations:** the BYD – Mega Motor NEV plant (site unpublished) and the existing Dhabeji SEZ record (boundary unpublished). No coordinates, boundaries or roads were invented.
- **Road:** the existing N-5 Dhabeji – Gharo stretch (full-resolution OSM, 11.28 km) is drawn on in the Industrial and CPEC chapters.
- **Cinematic map:** readable, non-overlapping labels; markers for all 28 published locations; an overview chapter; mobile framing kept on the satellite terrain. Same Three.js architecture, nine chapters, no Google requests.
- **Database:**
  - Install SQL regenerated.
  - Content-only, non-destructive upgrade: `database/upgrades/20261209120000_regional_map_content.sql`.
  - Chapters change only while they still hold the previous default; tested with simulated admin edits.
- **Tests:**
  - Regional map suite 51/51 on the production build.
  - Corridor captures, desktop and mobile, forward and reverse: no issues.
  - Final content 65/65 · integration 67/67 · admin 45/45 · map health 23/23 · smoke pass · TypeScript, ESLint and build pass.
