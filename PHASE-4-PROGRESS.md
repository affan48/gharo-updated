# Phase 4 progress (Google Maps integration) — working notes

Status: development complete locally (2026-12-02). Nothing pushed, nothing deployed. Results and limitations are in FINAL-ACCEPTANCE-REPORT.md.

## Done
- Shared Google loader with fallback signals (gm_authFailure, console error codes, 3D gmp-error, error overlay, 2D tiles watchdog). SmartMap falls back to MapLibre with an honest note.
- Land explorer (Google 3D/2D, Architectural = MapLibre), listings map, /map explorer, rentals, contact (Embed), Places (dedicated key, REST).
- Property detail corrections: no map over the hero, one data-driven map, location-unavailable state, no fabricated plots, balanced Location & connectivity, property marker and directions in the land explorer.
- Admin: gallery editor (alt, reorder, replace), address field, location picker, boundary editor, map settings.

## Open items (need the owner)
- Google keys: billing-enabled project, rotation, production-domain restrictions; re-run `node scripts/google-site-check.mjs` on port 3000 once the daily quota resets.
- Legal approval of the policy drafts (privacy/cookie Google wording is an unpublished draft).
