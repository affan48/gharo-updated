# Admin guide

The admin panel is at **`/admin`** on your website. Everything you change here is stored in the MySQL database; published changes appear on the live site immediately, without a rebuild.

## Signing in

- Sign in with the email and password your Super Admin gave you (the first Super Admin is created on the server with `npm run admin:create`).
- After **5 failed attempts** the account is locked for 15 minutes; repeated failures from one network are also slowed down.
- Sessions end after 8 hours of inactivity (7 days maximum). **Sign out** is at the bottom of the sidebar.
- **Change your password:** sidebar → *Password* (all your other sessions are signed out).
- **Forgot your password?** If email (SMTP) is configured, use *Forgot password?* on the sign-in page. Otherwise ask a Super Admin for a one-time reset link.

Passwords must be at least 12 characters, not repetitive, and must not contain your email name.

## Roles

| Role | Can manage |
| --- | --- |
| **Super Admin** | Everything, including users, global settings and activity logs |
| **Content Manager** | Pages, sections, media, services, navigation, header & footer, SEO, map content, animation settings |
| **Property Manager** | Properties, rentals, land cutting, map locations, media, listing SEO |
| **Enquiry Manager** | Enquiries (inbox, notes, assignment, CSV export) |

Permissions are checked on the server for every page, action, upload and download — hiding a menu item is not the only protection. The live permission matrix is stored in the `roles`, `permissions` and `role_permissions` tables.

## Users & Roles (Super Admin)

- **Add a staff member:** enter email, name and role → *Create account*. A **one-time set-password link** (valid 1 hour) appears — send it to the person over a trusted channel. If SMTP is configured it is also emailed. Nobody, including you, ever sees their password.
- **Reset link:** creates a fresh one-time link for a user who forgot their password (older links stop working).
- **Change role / Deactivate:** takes effect immediately — the user's open sessions are ended.
- You can't change your own role or deactivate yourself, and the last active Super Admin can't be removed.

## Pages and sections — draft → preview → publish

1. **Website Pages** lists the seven core pages and any extra pages you create.
2. Open a page to see its sections. Drag to reorder, toggle visibility, add or duplicate sections.
3. Open a section, edit, and click **Save draft**. Drafts are visible only to signed-in staff.
4. **Preview** shows the draft at desktop, tablet and mobile widths (or use *Preview draft ↗* on the page to browse the whole site with drafts).
5. **Publish** makes it live immediately and stores a revision. *Publish all changes* on the page publishes every changed section.
6. **Revision history** (bottom of a section) restores any earlier published version into the draft — review and publish it again.

Changing a page's URL automatically creates a permanent redirect from the old address.

## Policies & Legal Pages

**Content → Policies & Legal Pages** manages the Privacy Policy, Terms & Conditions, Property & Investment Disclaimer, Cookie Policy and any other legal page you create.

- **Footer legal links:** reorder with ↑ ↓ and *Save footer order*; switch each link on/off with *In footer*; change the label in the policy's settings.
- **Edit a policy:** open it, edit with the rich text editor (paragraph, H2, H3, bold, italic, bulleted/numbered lists, links), set the *Effective* and *Last updated* dates, then **Save draft**. Drafts are invisible to visitors; use **Preview** to check them.
- **Publish latest changes** makes the policy (and its footer link) live immediately; **Unpublish** hides both. Every publish is stored in **Revision history** — *Restore* puts an earlier version back into the draft for review.
- **Draft notice:** the supplied policies are drafts written from what the website actually does. They show a "Draft pending review" notice and contain [square-bracket] placeholders (business name, registration, hosting provider, retention period, governing courts). Have the owner and a qualified lawyer approve the text, fill in the placeholders, then switch the notice off and publish.
- **New policy:** enter a title (the URL slug fills in automatically) → *Create draft*. It stays hidden until published.
- **SEO:** each policy has its own SEO title, description, canonical URL and *no-index* switch; published, indexable policies are added to the sitemap automatically.
- Pasted or typed HTML is cleaned on the server: only safe formatting is kept (no scripts, styles, frames or unsafe links).

## Listings

- **Properties:** title, category, location, area (any unit — converted to acres), price or *price on request*, availability (available / under offer / sold), documentation status, gallery, video, map boundary and SEO. Status *published* makes it live on the Properties page, its detail page, featured sections and maps.
  - **Images:** the *Featured image* is shown first in the property hero and on listing cards. *Gallery images* follow it in the hero slider: add each by uploading or choosing from the media library, then write alt text, reorder with ←/→, *Replace* or remove (✕).
  - **Location:** *Location name* (e.g. "Gharo, District Thatta"), optional *Full address*, and latitude/longitude, which stay in sync with the satellite picker (search a place, click the map or drag the pin, or type the numbers). Leaving coordinates at 0, 0 shows "Location unavailable" instead of a map.
  - **Boundary (optional):** draw, edit, import GeoJSON/KML or paste coordinates; *Clear* removes it. A boundary is drawn on the property map with its provenance label; it never creates plots.
  - **Property map:** each property page has one map. If a Land Cutting project with plots is linked to the property (Admin → Land projects), it shows the Land Cutting Explorer ("Fly to the land and explore its layout"); otherwise it shows the property location ("Explore the Property Location") with the marker and boundary, if any. Saving updates the live page immediately — no rebuild.
- **Rental Listings:** rent or *on request*, term, facilities, gallery, availability.
- **Land Cutting Manager:** draw or import (GeoJSON/KML) the outer boundary and plots. Changing a plot's availability updates the public satellite explorer immediately. **Survey documents** uploaded here are private: they can only be downloaded by signed-in staff with the Land permission.

Demonstration listings carry a "Demonstration" badge on the site until you replace them.

## Map & Locations

Locations (with sources and verification dates), the primary map focus (Gharo by default), routes and zones, and the eight **connectivity chapters** that drive the homepage's scroll story (camera target, distance, tilt, rotation, labels and facts). Area figures require a unit, a scope and a source URL; planned or under-construction items require an official source.

## Media Library

- Drag and drop or click to upload: JPG, PNG, WebP, AVIF, SVG, MP4, WebM and GLB. Size limits are set on the server (images 10 MB and video 100 MB by default).
- Images are converted to WebP with responsive sizes; SVGs are cleaned of scripts. Scripts, PHP, HTML and executable files are always rejected, and every file's content is checked against its type.
- **Replace** swaps a file but keeps its address, so every page using it updates (visitors whose browser cached the old copy see the new one within an hour).
- A file that is still used somewhere (page, listing, setting, location…) **can't be deleted** — the library tells you where it is used.

## Enquiries

Every enquiry from the website is saved here, whether or not email is configured. The *Notification* column shows **Email sent**, **Email failed** or **Stored only** (no SMTP). Open an enquiry to change its status, assign it to a colleague (assignment history is kept), and add internal notes. **Export CSV** downloads the filtered list.

## Settings

- **Global Settings:** branding, contact details (including the *placeholder* flag), appearance, map focus.
- **Header & Footer:** header call-to-action, footer text, link columns and social links.
- **Navigation:** menu labels, links, order, visibility and preview images.
- **Animation Settings:** scrolling feel, cursor, preloader and story lengths, clamped to safe limits.
- **SEO Manager:** titles, descriptions, canonical URLs, social images, no-index and redirects.

## Activity Logs (Super Admin)

Every sign-in, change, publish, upload, download of a private document and export is recorded with who did it and when.
