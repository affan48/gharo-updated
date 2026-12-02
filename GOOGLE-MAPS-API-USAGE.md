# Google Maps API usage and cost controls

Which billable Google Maps Platform SKUs the site triggers, when, and how usage is kept within the monthly free allowances. Prices and allowances are from Google's official pages as checked on 2026-12-01 — **verify before launch**; Google changes pricing.

Sources: [core services pricing list](https://developers.google.com/maps/billing-and-pricing/pricing) · [pricing overview](https://developers.google.com/maps/billing-and-pricing/overview) · [Maps and Map Tiles SKU details](https://developers.google.com/maps/billing-and-pricing/sku-details/maps) · [Places (New) SKU details](https://developers.google.com/maps/billing-and-pricing/sku-details/places) · [Maps JavaScript API usage and billing](https://developers.google.com/maps/documentation/javascript/usage-and-billing).

## SKUs used

| Feature on the site | SKU (category) | Free per month* | Billable event |
| --- | --- | --- | --- |
| 2D maps (listings, property detail, `/map`, land explorer 2D modes, admin picker/editor) | **Dynamic Maps** (Essentials) | 10,000 | Each Google 2D map created (map load) |
| Google 3D (land explorer default, optional 3D mode on property detail and `/map`) | **Immersive Maps** (Pro) — 3D Maps in Maps JavaScript API | 5,000 | Each successful 3D map load |
| Contact page map | **Embed** | Unlimited (no charge) | — |
| Location search typing | **Autocomplete Requests** (Essentials) | 10,000 | Each autocomplete request |
| Search session | **Autocomplete Session Usage** | Unlimited | Session ending in Place Details |
| Selecting a search result | **Place Details Essentials** | 10,000 | One details request per selection (fields: id, location, formattedAddress only) |
| Get directions / Open in Google Maps | none (plain URL) | — | — |

\* Essentials 10,000 · Pro 5,000 · Enterprise 1,000 per SKU per month, resetting monthly (Pacific time). Above the allowance, pay-as-you-go rates apply (e.g. Dynamic Maps and Immersive Maps from about US$7 per 1,000 at the first tier; Autocomplete Requests about US$2.83 per 1,000).

**Not used** (and not enabled): Routes/Directions, Geocoding, Distance Matrix, Static Maps, Street View, Map Tiles API / Photorealistic 3D Tiles.

## How usage is minimised

| Rule | Implementation |
| --- | --- |
| No Google on first homepage render | The hero is the existing Three.js scene; Google loads only when the land explorer comes within ~600 px of the viewport (verified: 0 Maps JS requests before scrolling) |
| One script per page | Single shared loader (`src/lib/google/maps.ts`); verified 1 bootstrap request per page |
| Each map created once | Map instances live for the component lifetime; filters, selection and mode switches update overlays only (verified: filter changes create no new map) |
| 2D created only when shown | The land explorer starts in 3D; its 2D map is created only if a 2D mode is chosen |
| On-demand maps | Properties map only in Map view; Rentals map only after "Show on map"; Places only when typing |
| No retries after failure | Per-provider circuit breaker persisted in the browser: a failed provider is not requested again until its cooldown ends (quota 1 h → up to 12 h), then exactly one re-check. No polling. Verified by `scripts/map-health-test.mjs` (Google requests intercepted; quota simulated) |
| Local usage counters | Browsers report map initialisations in batches (at most every 10 min, on page hide) to `/api/map-health` for Admin → Maps → API Health & Usage. These beacons go to this website only, not to Google, and are not official usage figures |
| Places | 250 ms debounce, 2-character minimum, one session token per search, in-flight requests aborted, repeated queries cached, details only on selection with Essentials fields |
| Contact | Embed (free) instead of a JavaScript map |

## Rough volume guide

Each visit that reaches the land explorer uses **one Immersive Maps load** (plus one Dynamic Maps load only if the visitor switches to 2D). Opening the Properties map, a property's location map or `/map` uses one Dynamic Maps load each. With the free allowances above, roughly **5,000 land-explorer views and 10,000 2D map views per month** are covered before charges — actual cost depends on traffic and cannot be guaranteed to be zero.

## Keeping costs under control

- **Quotas are the hard cap**: set daily request limits per API in Cloud Console (see GOOGLE-MAPS-SETUP.md §4). When reached, Google refuses requests and visitors get the MapLibre fallback.
- **Budget alerts** notify but do **not** stop charges.
- **Provider switch**: Admin → Map & Locations → Map settings lets an administrator move any page (or the whole site) to the open-data MapLibre map instantly, without a rebuild — e.g. set the land explorer to 2D Hybrid (Essentials) instead of 3D (Pro), or to MapLibre.
