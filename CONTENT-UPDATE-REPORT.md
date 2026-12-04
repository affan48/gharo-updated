# Content update report — final content release (2026-12-04)

## Reference material

The brief refers to the conversation "Search areas near Gharo", the prototype "GHARO PROPERTIES — Complete Animated Website Preview", `gharo-website-prototype.html`, `Gharo_Properties_Website_Content_Plan.md` and `Gharo_Properties_Video_Scripts.md`. **None of these are available locally** (the project folder and the user profile were searched), and the conversation is not accessible. As the brief instructs, the detailed copy in `FINAL-WEBSITE-INSTRUCTIONS.md` was used as the content source. Where it conflicts with the implemented functionality, the latest functionality was kept (multi-location Land Explorer, real map geometry, CPEC layers, Google/MapLibre fallback).

## How the copy was applied

- **New installations:** `database/gharo-properties.sql` contains the final copy.
- **Existing installations (including the local database):** a guarded content upgrade (`prisma/content-upgrade.ts`). A value is replaced **only while it still equals the previous release's default** (snapshot `prisma/content-snapshots/2026-12-03.json`); administrator edits are kept and reported as "skipped". Preview: `npm run content:upgrade` (dry run, rolls back). The local database was backed up first (`deploy/backups/gharodev-before-final-content-20261204-2105.sql`), then upgraded: 130 guarded updates applied, 3 skipped. The skipped items are the phone, WhatsApp and email values entered in the local admin on 2026-12-01; they were kept, as administrator edits.

## Content mapping

**Editable:**
- **Sections:** every section below is editable in Admin → Sections Manager (draft → preview → publish), including visibility and position.
- **Elsewhere:** services in Admin → Services, contact details in Global Settings, map content in Maps.

### Navigation and structure

| Before | After |
| --- | --- |
| Home · About · Properties · Map · Rent · Services · Contact | 01 Home · 02 Why Gharo? · 03 Properties · 04 Location Intelligence · 05 Investment Insights · 06 Our Services · 07 Contact |

- `/about` and `/map` now give a 308 redirect to `/why-gharo` and `/location-intelligence`.
- `/rent` is retained as a secondary route: rental data and the admin module are unchanged.
- The About page record remains in the database but is unused.

### Home

| Section | Before | After | Notes / confirmation |
| --- | --- | --- | --- |
| Hero | "Gharo, Sindh" · "Discover the potential of emerging investment corridors." · 1 CTA | "Gharo Properties \| Est. 2003" · new supporting copy · Explore Opportunities + **Schedule a Consultation** | Animation unchanged |
| Introduction | "We connect people with strategically positioned land…" | Established in {established}… / We help landowners… / **Local Experience. Informed Decisions.** / credibility points (Est. 2003 · {years} years; local expertise; documentation assistance; land categories; investor and landowner support) | Years calculated; no invented figures |
| Regional Connectivity | "Connected By Geography. Defined By Opportunity." | "Connected by Geography. Shaped by Opportunity." + description + **Explore Location Intelligence** | Chapters 03, 04, 05 and 09 texts replaced with the brief's copy; the geometry, cameras and 9 chapters are unchanged |
| Why Gharo | 5 cards (incl. km figures, "Long-Term Land Potential") | 4 cards from the brief + **Understand Why Gharo Matters** → /why-gharo | Horizontal animation kept |
| **Documentation** (new) | — | Eyebrow, heading, description, 5 service areas, statement, 2 CTAs, WhatsApp message | WhatsApp only when a confirmed number is set |
| Selected Opportunities | Demonstration note | Brief's description; "New land opportunities coming soon." when no genuine listing exists | Production install has no listings |
| Land Explorer | — | Unchanged ("Interactive Land Explorer" / "See The Land Differently.") | Multi-location explorer kept |
| Services | "Expertise Beyond Land." | + description, **Explore Our Services**; numbering from the saved order | — |
| Investment philosophy | One sentence | Two sentences + **Explore Investment Insights** | — |
| **Overseas Pakistanis** (new) | — | Full section per Part D | No claim that purchases can be completed remotely |
| Final CTA | No description | Brief's description, Schedule a Consultation / Arrange a Site Visit + overseas link | — |
| Footer | Research-driven description | Brief's description, Established 2003, the seven pages, the five services, confirmed contact details, policy links, disclaimer | — |

### New and updated pages

| Page | Content | Notes |
| --- | --- | --- |
| Why Gharo? (new) | Hero (E1), investor perspective with four evaluation perspectives (E2), regional connectivity cards for N-5, N-110, M-9, Karachi, Dhabeji, Thatta, Port Qasim and surroundings (E3), corridor map visual, **verified project panels** (E4), land categories (E5), closing CTA (E6) | See *Verification* below |
| Properties | Hero F1 copy | Filters and cards unchanged; data-driven |
| Location Intelligence (was Map) | Hero G1 copy | The map, layers, CPEC and fallback are unchanged |
| Investment Insights (new) | Hero (H1), interactive 12-item checklist (H2), documentation insights + CTA (H3), industrial considerations (H4), "Managing Property Decisions From Abroad" + **Speak With Our Team** (D7/H5), disclaimer + link to the full Investment Disclaimer (H6) | The checklist is marked as not a legal verification |
| Our Services | Hero I1 copy; the official five services with the brief's short/full descriptions, highlights and CTA labels and destinations | Order editable; numbering derived from it |
| Contact | Hero J1; Karachi office address; business email labelled "Business & collaboration enquiries"; ten enquiry types; overseas fields | Phone, WhatsApp and hours are shown only if confirmed |

### Contact details

| Field | Production value |
| --- | --- |
| Email | admin@gharoproperties.pk |
| Address | Karachi office: Shop No. 9, Plot C-16, Burhani Avenue Road, Jetpur Terrace, near Bohri Jamat Khana, Baloch Colony Flyover, Karachi, Pakistan. |
| Phone / WhatsApp / hours | **not configured.** No confirmed values were supplied for production. Placeholders such as +92 300 0000000, info@example.com and fake hours are removed and suppressed even if old data still contains them |
| Office map pin | **not shown.** The coordinates are unconfirmed (earlier releases used generic Gharo coordinates). An address-based directions link is shown instead |

## Verification of regional facts

| Item | Treatment | Source |
| --- | --- | --- |
| N-110 | Gharo–Keti Bandar highway | NHA national highways list (public listings) |
| Dhabeji SEZ, Bin Qasim Industrial Park, Port Qasim, Pakistan Steel Mills, Steel Town, Jhimpir, Three Gorges wind farm | Panels drawn from the existing verified map-location records (status, source, verification date) | Sources shown on each panel |
| BYD vehicle assembly plant (Mega Motor Company) | Shown as **"Reported"**, with "Status and location not independently verified"; **no map marker** | Media reports disagree on the site (Port Qasim vs Gharo) and the timeline |
| "Foundation Renewable & Technologies" | **Not published.** No record was found | Foundation Wind Energy's Gharo wind farms (PPIB) are shown instead, as an operational project |
| Babra Road, Ghaggar Phatak | **Not added.** Coordinates could not be verified, and the brief forbids guessing | — |

## Information requiring client confirmation

- Phone, WhatsApp number and business hours for production.
- Exact office coordinates.
- Social media links.
- Genuine property listings, photos and surveyed boundaries.
- Approved videos: brand, documentation and overseas sections, and the five services. Video slots stay hidden until configured.
- The BYD plant's site and status.
- Legal approval of the four policy pages and the disclaimers. They are still marked as drafts pending legal review.
