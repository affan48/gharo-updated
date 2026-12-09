# Regional map update report — Gharo Properties (2026-12-09)

**Scope:** the homepage map, Section 03 "The Corridor" (Three.js), and Location Intelligence.

**Local only:** nothing has been pushed to GitHub, nothing has been deployed (no Vercel, no cPanel), and DNS is unchanged. No Google Maps requests are made by the cinematic map; the test runs counted 0. Google billing and quotas were not changed.

**Companion documents:** [CPANEL-DEPLOYMENT.md](CPANEL-DEPLOYMENT.md) (section B, step 3b, covers this update), [ADMIN-GUIDE.md](ADMIN-GUIDE.md) (Maps), [FINAL-ACCEPTANCE-REPORT.md](FINAL-ACCEPTANCE-REPORT.md) (§V7).

## 1. The five locations

| Location | Coordinates (WGS84) | Precision | How it was verified |
| --- | --- | --- | --- |
| **Café Imran** | 24.7410053 N, 67.5889364 E | Exact | OpenStreetMap restaurant node 6143330484 on the N-5 at Gharo, about 0.8 km east of the town centre. Dawn Images also places it on the National Highway at Gharo |
| **Big Tree Farmhouse** | 24.7436466 N, 67.7307531 E | Exact | The supplied Google Maps link (`goo.gl/maps/GpFYhHuGLC5n3HWe6`) resolves to `?q=24.7436466,67.7307531`. It lies on the N-5 corridor between Gharo and Gujjo |
| **Arabian Sea Country Club** (the official name of the "Arabian Country Club") | 24.8302625 N, 67.3868594 E | Exact | The supplied link (`maps.app.goo.gl/HAhtp3QxZFtuHrEr5`) resolves to plus code R9JP+4P5, Bin Qasim Town, Karachi. The marker is the centre of that plus code. OSM node 4739929374 ("Arabian Sea Country Club") lies about 45 m away, so the two sources agree |
| **BYD – Mega Motor NEV Plant** | 24.7409 N, 67.5810 E | **Indicative** | Every source places the plant "at Gharo, District Thatta". STZA lists a 73.4-acre BYD NEV Production Zone, status Under Construction. HUBCO and Automark (4 Dec 2026) report civil works complete and commercial production *targeted* for December 2026. **No source publishes the exact site or its access road**, and OpenStreetMap has no feature for it. The marker sits on the Gharo locality, is labelled "indicative", and states this in its panel |
| **Dhabeji Special Economic Zone** (existing record, reused) | 24.8116 N, 67.4991 E | **Indicative** | SEZMC gives 1,530 acres, N-5 access 0.5 km, Dhabeji station 9.5 km, Port Qasim 22 km, and a planned Port Qasim access road with a December 2026 target. **The official boundary is not published:** the SEZMC master plan image has no geographic reference, and OSM has no polygon. The existing indicative marker (Dhabeji locality) was kept; no boundary was invented |

**Sources:**
- OpenStreetMap (ODbL): nodes 6143330484 and 4739929374; N-5 relation 3329631 (full-resolution way geometry via the Overpass API, OSM data dated 2026-05-31).
- The two supplied Google Maps links, resolved by URL redirect only (no API key used).
- [Dawn Images — Cafe Imran](https://images.dawn.com/news/1190321).
- [STZA — BYD NEV Production Zone](https://www.stza.gov.pk/byd-nev-production-zone/).
- [Automark, 4 Dec 2026](https://automark.pk/byd-pakistan-gharo-plant-civil-works-completed/).
- [DrivePK, 22 Sep 2026](https://www.drivepk.com/blog/byd-gharo-plant-pakistan-s-ev-revolution-takes-off).
- [SEZMC — Dhabeji SEZ](https://sezmc.gos.pk/projects/dhabeji-sez/).
- [CPEC Secretariat — Dhabeji SEZ](https://cpec.gov.pk/project-details/54).

Each record stores its sources and a verification date (2026-12-09), visible in Admin → Maps.

## 2. BYD road and Dhabeji SEZ integration

**Road shown:** the *existing* N-5 between Dhabeji and Gharo. Route id `n5-dhabeji-gharo`:
- 107 vertices of full-resolution OSM geometry along the eastbound carriageway;
- 11.28 km, matching the corridor's mapped Dhabeji → Gharo leg of 11.2 km;
- ends within 0.07 km and 0.02 km of the two corridor stops.

It is drawn on, in a brighter muted gold above the corridor line, in the Industrial (04) and CPEC (09) chapters, and removed again when scrolling back. It is a real road, not a straight line, and it connects the Dhabeji SEZ area (N-5 access 0.5 km) with Gharo, where the BYD plant is being built.

**Not shown:**
- The BYD plant's own access road, because its site is unpublished.
- The proposed Port Qasim–DSEZ access road, because no geometry is published; it is listed as *planned* in the DSEZ panel and chapter facts.

Proposed roads, when added, render dashed: existing and proposed are kept visually distinct.

**Dhabeji SEZ on the map:**
- prominent dashed muted-gold marker labelled "Dhabeji SEZ · in development · indicative";
- focus location of chapters 04 and 09, with a subtle pulse;
- a muted-gold dashed circle of the official 1,530-acre area (radius ≈ 1.4 km), explained in the legend as *"Indicative project area (not a boundary)"*;
- "in development" status, distinguished from operational facilities (solid ivory markers).

**BYD plant on the map:** shown the same way: an indicative circle of 73.4 acres and "in development · indicative".

**When verified data arrives:** a boundary drawn in Admin replaces the circle automatically. Exact BYD coordinates can simply be entered.

## 3. What changed on the map

**Markers.** Crisp HTML markers with a navy outline:
- gold for the primary location;
- muted gold for industrial and CPEC projects;
- ivory for other places;
- dashed rings for indicative or in-development places.

Every eligible (published and visible) location always has a small marker. Locations named by the current chapter get a full marker and label.

**Labels:**
- dark navy pills with ivory text, and a gold status suffix;
- each label tries eight positions around its marker and takes the first one that is on screen and clear of other labels, markers and the UI panels (chapter card, mobile bottom sheet, legend, headline, Gharo card);
- otherwise it waits: no overlap, no clipping at screen edges;
- distance chips give way to labels.

**Chapters (no new chapters; nine as before):**
- 02 Surrounding Region: + Café Imran, Big Tree Farmhouse.
- 03 National Highway: + Café Imran, Big Tree Farmhouse, Arabian Sea Country Club.
- 04 Industrial: + BYD plant; the N-5 link is drawn; two facts updated.
- 05 Port: + Arabian Sea Country Club.
- 07 Greater Regional: regional **overview**, where every location competes for a label.
- 09 CPEC: + BYD plant; the N-5 link is drawn.

The closing stage and the interactive explorer also represent every location. Chapter descriptions and information panels are unchanged, apart from the two chapter 04 facts.

**Mobile** (portrait; the desktop compositions are unchanged):
- 44° lens instead of 35°;
- each camera position is fitted so the ground it sees stays inside the satellite terrain (no empty dark background), only by sliding or moving closer, never by changing tilt or rotation;
- the map centre is raised above the bottom sheet;
- the intro is framed so Gharo sits below the headline;
- the headline no longer covers the map on the closing stage;
- markers stay beneath the panels;
- routes are clipped at the terrain edge.

No stretching of imagery, no horizontal overflow; header and progress bar unchanged.

**Location count:** **28** published locations (24 before, plus 4 new). All 28 are represented on the cinematic map and listed on Location Intelligence.

## 4. Admin

The existing modules are used; no new modules were added.
- **Admin → Maps → Locations:** name, coordinates (with map picker), category (new: *Landmark*, *Recreation*), description and panel texts, development status, precision (exact / indicative), area, sources, marker colour and size, priority, visibility, boundary, publish status.
- **Chapters:** visible labels (with `*` for an overview), focus location, emphasised routes, zones.
- **Routes & zones:** road connections.

Admin → Maps lists 28 locations; the Dhabeji SEZ record was reused, not duplicated. Changes appear on both public maps on save, without a rebuild (tested).

## 5. Tests

| Check | Result |
| --- | --- |
| TypeScript · ESLint · production build (Webpack) | pass · 0 problems · pass |
| **Regional map suite** (`scripts/regional-map-test.mjs`): coordinates, precision, no invented boundaries, no duplicates, N-5 link geometry and length, chapter integration, all 28 locations on the homepage and Location Intelligence, admin editor, DB persistence, live update without rebuild, revert, no admin page errors | **51/51** on the dev server and **51/51** on the production build |
| **Corridor captures** (`scripts/corridor-screens.mjs`): 10 stages forward plus a reverse pass, desktop 1440×900 and mobile 390×844 | No overlapping labels, no labels clipped by the screen, no horizontal overflow, no page or console errors, **0 Google requests** |
| Final content regression | **65/65** |
| Integration (admin → MySQL → public pages, media, restart persistence) | **67/67** |
| Admin render pass and security | **45/45** |
| Map health and fallback (Google mocked) | **23/23** |
| Smoke (all routes, desktop and mobile) | pass. Expected messages only: the 404 test route, Google rejecting the local test port (fallback used), and a pre-existing Three.js deprecation warning |
| Install SQL (fresh MariaDB 10.11, restricted user) | 39 tables, 28 locations, 4 routes, updated chapters, 0 users, 0 listings |
| Upgrade SQL (previous release + simulated admin edits + enquiry, then content file imported twice) | New rows added, default chapters updated, the admin-edited chapter and location text **kept**, enquiry kept, page sections byte-identical, second import changed nothing |
| Local database | Backed up first (`deploy/backups/gharodev-before-regional-map-20261209.sql`). Upgrade preview, then apply: +4 locations, +1 route, 9 chapter fields. Properties, settings, sections and enquiries unchanged (checksums compared) |

**Not re-run in this update:** responsive 187-check, flows, final checks, unit tests, authorisation audit and dev-mode suites. They passed in the 2026-12-04 release, and this update did not touch the code they cover. Mobile overflow and layout of the changed section are covered by the corridor captures.

**Live Google rendering:** still unverified, as in the previous release (the development key is restricted to localhost:3000).

**Screenshots:** `deploy/screenshots/regional/`. The `desktop-fwd-NN.png` and `mobile-fwd-NN.png` files show each stage:
- 04 Industrial: BYD plant + Dhabeji SEZ;
- 07 regional overview;
- 09 CPEC.

There are also `*-interactive-overview.png`, `mobile-interactive-dhabeji-sez.png` and `report.json`.

## 6. Remaining limitations (nothing fabricated)

- **BYD plant site and access road:** unpublished. The marker is indicative until STZA, HUBCO or BYD publish the location (then edit the coordinates in Admin).
- **Dhabeji SEZ boundary:** unpublished. The marker and 1,530-acre circle are indicative until SEZMC releases georeferenced boundary data.
- **BYD production status:** commercial production is *targeted* for December 2026 and not confirmed. Review the record after the official start.
- **Big Tree Farmhouse:** the coordinates come from the supplied pin. No public description was found, so its panel states only its position.
