# Google Maps Platform setup

How the site uses Google Maps, which keys it needs, and how to restrict them. All values below are **placeholders** — real keys live only in `.env.local` (development) or the server environment (production) and are never committed.

## 1. Keys and what uses them

| Environment variable | API(s) | Used by |
| --- | --- | --- |
| `GOOGLE_MAPS_API_KEY` | **Maps JavaScript API** (2D maps, Advanced Markers, `maps3d` 3D maps) | Land cutting explorer, Properties/Rentals maps, property detail map, `/map` explorer, admin location picker & boundary editor |
| `GOOGLE_MAPS_EMBED_API_KEY` | **Maps Embed API** | Contact page office map |
| `GOOGLE_PLACES_API_KEY` | **Places API (New)** (web service: Autocomplete + Place Details) | Location search on `/map`, admin location pickers |
| `GOOGLE_MAPS_MAP_ID` *(optional)* | Map ID for vector maps / Advanced Markers | All 2D maps. If unset, Google's test ID `DEMO_MAP_ID` is used — create your own Map ID for production (Cloud Console → Google Maps Platform → Map management) |

```env
GOOGLE_MAPS_API_KEY="YOUR_MAPS_JS_KEY"
GOOGLE_MAPS_EMBED_API_KEY="YOUR_EMBED_KEY"
GOOGLE_PLACES_API_KEY="YOUR_PLACES_KEY"
# GOOGLE_MAPS_MAP_ID="YOUR_MAP_ID"
```

These are **browser keys**: they are visible in page requests by design. Security comes from the restrictions below, not from secrecy. They are read **at runtime** from the server environment (cPanel → Environment variables) and delivered to browsers by `/gp-config.js` — after adding or changing a key, **restart the app**; no rebuild is needed. The legacy `NEXT_PUBLIC_GOOGLE_*` names are still accepted.

**Required APIs (enable in Cloud Console → APIs & Services → Library):** Maps JavaScript API, Maps Embed API, Places API (New). **Not used:** Routes/Directions API, Geocoding API, Distance Matrix, Map Tiles API — directions open the official Google Maps URL instead (no API call).

## 2. Places and the shared loader

The site loads the Maps JavaScript API once through the official `@googlemaps/js-api-loader`. Places search does **not** go through that loader: it calls the Places API (New) web service directly with the dedicated Places key. Reason (verified live on 2026-12-01): requesting Places through the shared loader with the Maps JavaScript key returns `PERMISSION_DENIED`, because that key's API restriction does not include Places API (New). No Cloud Console change is required for the current design. *If you ever want to use Google's Places UI components through the shared loader, add "Places API (New)" to the Maps JavaScript key's API restrictions.*

## 3. Restrictions (Cloud Console → APIs & Services → Credentials → each key)

**Application restrictions → Websites (HTTP referrers):**

| Stage | Referrers |
| --- | --- |
| Local development | `http://localhost:3000/*`, `http://127.0.0.1:3000/*` |
| Existing preview | `https://gharoproperties.vercel.app/*` |
| Production (add when the domain is final) | `https://yourdomain.com/*`, `https://www.yourdomain.com/*` |

Testing on any other port (e.g. 3200) fails with `RefererNotAllowedMapError` unless that origin is added — the automated Google checks therefore run on port 3000.

**API restrictions (one API set per key):**

| Key | Allowed APIs |
| --- | --- |
| Maps JS key | Maps JavaScript API |
| Embed key | Maps Embed API |
| Places key | Places API (New) |

Never leave a key unrestricted in production.

## 4. Billing, free usage and quotas

A billing account must be linked to the Cloud project (Google requires it even for free usage). Under Google's pricing in effect since March 2025, each SKU has a monthly free allowance (Essentials 10,000, Pro 5,000, Enterprise 1,000; Embed unlimited) — see [GOOGLE-MAPS-API-USAGE.md](GOOGLE-MAPS-API-USAGE.md) for the SKUs this site triggers and how usage is kept low. Verify current figures on the [official pricing page](https://developers.google.com/maps/billing-and-pricing/pricing) before launch.

**Recommended:**
1. **Budget alerts** — Billing → Budgets & alerts → e.g. alerts at 50 %, 90 %, 100 % of a small monthly budget. Alerts **notify only; they do not stop charges.**
2. **Quotas (the only hard cap)** — APIs & Services → each API → Quotas & System Limits → lower "requests per day" (e.g. Maps JavaScript API map loads, Places Autocomplete requests). When a quota is reached Google refuses further requests that day; the site then shows the open-data MapLibre map automatically.
3. Rotate keys if they were ever shared (the development keys used during this project were shared in chat and **must be rotated before production**).

## 5. Fallback behaviour

| Situation | What visitors see |
| --- | --- |
| Key missing, invalid, referrer/API not allowed, billing disabled, quota exceeded, network failure | The existing open-data MapLibre map, with the note "Open-data map shown (Google Maps unavailable)". The decision is made **before** a map is mounted, so visitors see one stable map (no switching back and forth). Each provider — Google 2D, Google 3D, Places, Embed, MapLibre satellite, MapLibre terrain — has its own circuit breaker stored in the browser (`localStorage`), so later page views do not retry a provider that is down. Cooldowns: quota 1 h, key/configuration 6 h, temporary 2 min, no WebGL2 7 days, doubling on repeated failures (capped). After a cooldown a single re-check is made; Admin → Maps → API Health & Usage → *Retry Google now* forces one re-check in every browser.  Detected through `gm_authFailure`, a loader error, Google's documented console error codes (`Google Maps JavaScript API error: …`, quota messages — 3D maps report key problems only this way), a 3D `gmp-error`, Google's error overlay, or 2D tiles not loading within ~20 s of visible time. |
| No WebGL2 / 3D error | Google 2D Hybrid at the same place (3D and 2D are tracked separately: a 2D quota error never removes a working 3D map) |
| Places search error | The search box shows a short message; maps keep working |
| Admin → Map settings → provider "Open-data map" | MapLibre everywhere (no Google requests) |
| Any case | "Get directions" / "Open in Google Maps" links (plain URLs, no API) |

## 6. Common errors

| Console error | Fix |
| --- | --- |
| `RefererNotAllowedMapError` | Add the site origin to the key's website restrictions |
| `ApiNotActivatedMapError` | Enable the Maps JavaScript API in the project |
| `ApiTargetBlockedMapError` | Add the API to the key's API restrictions |
| `InvalidKeyMapError` | Wrong/deleted key in the environment — fix it and restart the app |
| `BillingNotEnabledMapError` | Link a billing account to the project |
| Places `PERMISSION_DENIED` | Places key lacks Places API (New) in its API restrictions, or the origin is not allowed |
| Places `Invalid circle.radius` | Location bias radius must be ≤ 50,000 m (the site clamps it) |
| `Maps Demo Key limit reached: Your daily quota for Maps JavaScript 2D has been met` | The key is a limited demo/trial key. Use a key from a project with a billing account linked (free monthly usage still applies) for production. Until the quota resets the site shows the open-data map. |

## 7. Rotating a key

1. Cloud Console → Credentials → create a new key with the same restrictions.
2. Put it in the server environment (`NEXT_PUBLIC_…`), run `npm run build`, restart the app.
3. Confirm Admin → Map & Locations → **Map settings → Run live check** reports success.
4. Delete the old key.

## 8. Configuring the production domain

1. Add `https://yourdomain.com/*` and `https://www.yourdomain.com/*` to **all three** keys' website restrictions (remove origins you no longer need).
2. Set `NEXT_PUBLIC_SITE_URL=https://www.yourdomain.com`, rebuild, restart.
3. Run the live check in Admin → Map settings and open the homepage land explorer, `/map` and `/contact`.

## Attribution and terms

Google's logo, copyright and "Report a map error" links are shown by the Google renderers and must not be hidden. Google imagery is displayed only in Google's own renderers (never as Three.js textures or inside MapLibre). The site's own layers (OSM routes/zones, plot boundaries) are drawn on top as overlays. Places suggestions show "Powered by Google".
