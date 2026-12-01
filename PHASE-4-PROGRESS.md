# Phase 4 progress (Google Maps integration) — working notes

Status: in progress (local only — nothing pushed, nothing deployed).

## Done
- Keys added to .env.local (git-ignored); live API checks: Maps JS ✓, 2D Hybrid ✓, maps3d ✓, 3D Hybrid ✓, Embed ✓, Places (New) via dedicated key ✓.
  Places through the shared Maps JS key → PERMISSION_DENIED (key not authorised for Places API New) → site uses the dedicated Places key (REST).
- Shared loader `src/lib/google/maps.ts` (official @googlemaps/js-api-loader, no retries after failure), `useMapSurface` provider selection, SmartMap fallback to MapLibre.
- Land explorer: Google 3D (fly-in, boundary draw, plots, brand pins, plot panel, accessible plot selector), 2D Hybrid/Satellite/Street, Architectural = existing MapLibre explorer.
- Properties listing map (markers, card sync, bottom sheet), property detail map (2D/3D, boundary only when stored, directions/open/copy/share), rentals map on demand, /map explorer (layers, Places search, my location, 3D), Contact = Maps Embed.
- Admin: Map settings page + integration status (no keys shown), location picker (Places + click/drag), Google boundary editor (editable polygons), location field in property/rental/location/settings forms.
- Policy drafts (privacy, cookie) updated for Google Maps as UNPUBLISHED drafts.
- Fixed: Polyline3D empty-coordinates crash, fly-in stall (timeout fallback), Places radius > 50 km (400), fallback note, admin crash (Polygon with paths: [] has no path).

## Remaining
- Rerun live Google site suite (last full: 46/49; admin crash since fixed).
- Full regression suite, perf, docs (GOOGLE-MAPS-SETUP.md, GOOGLE-MAPS-API-USAGE.md), CPANEL-DEPLOYMENT.md, report, ZIP.
