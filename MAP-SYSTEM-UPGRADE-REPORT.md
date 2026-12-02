# Map system upgrade and admin management: acceptance report

Date: 2026-12-03 · **Local only.** Nothing has been pushed to GitHub, the remote is unchanged, and nothing is deployed (no Vercel, no cPanel). No Google billing or quota settings were touched. API keys exist only in the git-ignored `.env.local`.

## 1. What changed

### A. Regional Connectivity map (homepage cinematic map)

- **Chapter 09 "CPEC & Industrial Connectivity"** is added after the existing eight chapters. All existing chapters, routes, animations and the section order are unchanged.
- **Layers in chapter 09 are verified data only:**
  - routes: ML-1 railway (existing), N-5, M-9;
  - zones: Bin Qasim industrial, Port Qasim, and the Port Qasim coal power plant (CPEC Early Harvest, PPIB);
  - Dhabeji SEZ: shown as *under development / approximate*.
- **No proposed CPEC route geometry was added**, because no verifiable geometry was available. The admin blocks CPEC or proposed items that lack a source URL and a verification date.
- **Styling:**
  - CPEC is copper; proposed layers are dashed;
  - rail is a thin line; zones are subtle fills with outlines;
  - the legend is extended (rail, CPEC/proposed, CPEC zone);
  - routes draw in on scroll and un-draw on reverse scroll.
- **Info panel:** heading, significance, relation to the primary location, and category.
- **Chapter numbering** follows the chapter order automatically.

### B. Interactive Land Explorer (homepage section 06)

- **Label and text:** the section label is "INTERACTIVE LAND EXPLORER", with the new description.
- **Data:** the hard-coded demo grid is gone. The explorer is driven by property records (published properties with valid coordinates and *Show on Land Explorer* on).
- **Features:**
  - markers and clustering;
  - saved boundaries: verified ones solid, approximate ones dashed;
  - filters with database counts;
  - a "Select a property…" dropdown;
  - an info panel (a bottom sheet on mobile) and a card strip.
- **Controls:** 3D, Hybrid, Satellite, Street, Architectural, Top, zoom ±, Boundary, Region, Reset, Fullscreen, Directions and Compass. On mobile they sit in a single horizontally scrolling row.
- **Subdivision:** OFF by default, and on only per property.
- **Empty state:** "New land opportunities coming soon."

### C. Admin → Maps

| Page | Purpose |
| --- | --- |
| Regional Connectivity `/admin/map` | Display settings (visibility, legend, markers, routes, zones, CPEC layer, speed, default chapter), locations, chapters, routes & zones (draw, vertex edit/insert/remove, undo/redo, import, validation, multi-part) |
| Land Explorer `/admin/map-explorer` | Property table (publish / explorer / featured toggles, order, edit, preview) and explorer settings |
| API Health & Usage `/admin/map-health` | Per-provider status, last success and failure, local counters (clearly not billing figures), "Official quota metrics unavailable." with a link to Google Cloud metrics, *Retry Google now*, this browser's state, recent events |
| General Map Settings `/admin/map/settings` | Provider, default camera, per-page behaviour |

The property form has a **Map & Location** group:

- Deh and District;
- visibility toggles: explorer, listings, location map, marker, boundary, label;
- featured flag and order;
- *Enable subdivision*;
- camera.

The location picker accepts full Google Maps URLs, decimal coordinates or DMS. It falls back to an open-data satellite picker when Google is unavailable.

All changes go live through cache revalidation, with no rebuild.

### D. Google availability and the 3D flicker

- **Root cause of the flicker:** one global failure flag. A 2D quota error unmounted a working 3D map, and every page view retried, so the map kept swapping.
- **Fix: independent health per provider.** Google 2D, Google 3D, Places, Embed, MapLibre satellite and MapLibre terrain are tracked separately.
- **Errors are attributed** to the renderer that produced them.
- **Persistent circuit breaker** in `localStorage`:
  - cooldowns: quota 1 h, configuration 6 h, temporary 2 min, no WebGL2 7 days;
  - cooldowns double on repeated failures, up to a cap;
  - after a cooldown, exactly one re-check is made;
  - no polling.
- **The provider is chosen before mounting**, so a visitor sees at most one transition.
- **Admin recovery:** *Retry Google now* makes every browser try once on its next page view.
- **Beacons** to `/api/map-health`: schema-validated, 2 KB cap, rate limit per IP, key-like strings stripped, events older than 90 days pruned.

### E. Property page

- The map always uses the property's own coordinates; there is no Gharo substitution anywhere.
- The saved boundary is shown unless *Show boundary* is off.
- The subdivision explorer appears only when *Enable subdivision* is on **and** a land project with plots is linked.

## 2. Database migration status

| Migration | Status (local DB) |
| --- | --- |
| `20261128142944_init` | applied 2026-11-28 |
| `20261130191132_policy_pages` | applied 2026-11-30 |
| `20261201181545_property_address` | applied 2026-12-01 |
| `20261202185337_map_system` | **applied 2026-12-02** · `prisma migrate status`: "Database schema is up to date!" |

- **The `map_system` migration is additive only:**
  - new columns with defaults on `map_locations`, `map_routes`, `map_zones`, `connectivity_chapters` and `properties`;
  - the new table `map_health_events`;
  - one index;
  - one `INSERT IGNORE` category row.
- **No data was reset, deleted or overwritten.**
- **Seed:** `npm run db:seed` was re-run. It is idempotent: 227 statements, existing rows untouched. Its guarded update changed only the land section's eyebrow and description, and only while they still had the old text.
- **SQL for cPanel:** `database/upgrades/20261202185337_map_system.sql`, regenerated with `npm run db:sql`. Back up before applying (see `DATABASE-SCHEMA.md`).
- **Property count:** 8, the same as before. All 8 are still the existing demo records.

## 3. Test results (final run, production build)

| Suite | Result |
| --- | --- |
| Typecheck | pass |
| Lint | pass (0 errors, 0 warnings) |
| Production build | pass |
| Curve unit / sanitize unit | 8/8 · 12/12 |
| Authorization audit | PASS: every server action and admin API route checks permissions |
| DB CRUD | 14/14 |
| Integration (own server, admin UI → MySQL → public pages) | **67/67** |
| Admin | 45/45 |
| Smoke (all routes, desktop + mobile) | pass; only expected warnings (see below) |
| Responsive | **176/176** |
| Flows (incl. new Land Explorer checks) | **29/29** |
| Final checks | 44/44 |
| **Map health / fallback (new, mocked quota)** | **21/21** |
| Screenshots | no page errors |
| Performance | homepage LCP 396 ms desktop / 892 ms mobile, CLS 0, at most 3 live canvases |
| Dev mode (against the running `next dev`) | 5/5 |

**Changes to the tests:**

- **Integration test:** updated for the new rule. It now verifies that a property page shows **no** plots while subdivision is off, then turns subdivision on and checks that the sold plot appears. The original value is restored afterwards.
- **Flows test:** the old homepage demo-grid assertions were replaced with checks for the database-driven explorer: section label, controls, database items, no demo grid, markers, filter toggle, dropdown → panel, disclaimer.
- **New test `scripts/map-health-test.mjs`.** Every Google request is intercepted and aborted, and quota is simulated by seeding the breaker. It verifies:
  - quota on 2D + 3D → no Google JS request and no switching, including after a reload;
  - quota on 2D only → 3D is still attempted (providers are independent);
  - Google unreachable → one attempt, at most one transition, no retry on the next page view;
  - cooldown elapsed → one re-check, then a longer cooldown;
  - beacon validation, size cap and rate limit.

**Expected smoke warnings:**

- **Google from `localhost:3200`.** The smoke suite doesn't block Google, and the key's referrer restriction rejects `localhost:3200` (`RefererNotAllowedMapError`). This confirmed the breaker in real conditions: one attempt per fresh browser, classified as *configuration*, fallback active, next check in 360 min.
- **Other warnings:** a 404 on `/does-not-exist` (intended), the three.js `Clock` deprecation notice, and software-WebGL driver messages.

**API consumption:**

- **Before:** a failed Google provider was retried on every page view, and a 2D error remounted the 3D map.
- **After (measured, Google blocked):**
  - 0 Maps JS requests while a breaker is open;
  - at most 1 per page when healthy;
  - 0 on the next page view after a failure;
  - 1 re-check after the cooldown.

## 4. Screenshots

Desktop 1440×900 and mobile 390×844, all with Google blocked, so the open-data fallback is shown. Taken against the production build. They are in the session scratchpad at `C:\Users\BRANDI~1\AppData\Local\Temp\claude\5fecb84400ccc9b2\cd098ac0-8f10-4ae1-8c79-1caabf9e280d\scratchpad\qa\shots\`:

1. `01-cinematic-ch09-cpec`: chapter 09 with the extended legend
2. `02-cinematic-reverse-scroll`: reverse scroll back to chapter 06
3. `03-explorer-overview`
4. `04-explorer-selected-panel`
5. `05-explorer-architectural`
6. `06-property-location-map`
7. `07-admin-regional-connectivity`
8. `08-admin-chapters`
9. `09-admin-routes-zones`
10. `10-admin-land-explorer`
11. `11-admin-api-health`
12. `12-admin-general-map-settings`
13. `13-admin-property-map-location`
14. `14-mobile-explorer-bottom-sheet`

## 5. Remaining limitations

1. **Live Google rendering of the new explorer was not verified.** All tests block Google to avoid quota use, and the key does not allow `localhost:3200`. The Google 2D/3D explorer paths are covered by typecheck, build and the mocked fallback tests only. Check them on an authorised domain before go-live.
2. **Restart your `next dev` (port 3000).** It still holds the Prisma client from before the migration, so `/admin/map/layers`, `/admin/map-explorer` and `/admin/map-health` return 500 there. The production build is fine. Restart with Ctrl+C, then `npm run dev`.
3. **CPEC:** only verified layers are shown, and no proposed CPEC routes are drawn. Add them in Admin → Maps → Regional Connectivity → Routes & zones only from an official source.
4. **Properties are still demo records.** All 8 properties are demonstration listings with illustrative boundaries; rentals have no coordinates, so they are not on the explorer. Replace them with genuine records and surveyed boundaries.
5. **Open-data fallback imagery:** Sentinel-2 at 10 m is soft at close zoom. Google imagery is used whenever Google is available.
6. **The empty state was not screenshotted.** That would require unpublishing all properties; it was covered by code review only.
7. **Local counters are browser reports**, not official usage. For official usage, see Google Cloud → Google Maps Platform → Metrics.
8. **`map_health_events` contains local QA observations** from today's test runs (synthetic `qa-test` beacons were removed). Clear the table before go-live if you want a clean history.
