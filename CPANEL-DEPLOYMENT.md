# cPanel deployment guide

Step-by-step deployment of Gharo Properties to Linux cPanel hosting with **Setup Node.js App** (Phusion Passenger) and **MySQL/MariaDB**. Database details are also covered in [MYSQL-SETUP.md](MYSQL-SETUP.md).

> Status: prepared and verified locally. It has **not** been deployed — that happens only once the hosting credentials and production domain are provided and approved.

## 0. What you need

| Requirement | Detail |
| --- | --- |
| Node.js | **20.19 or newer** (22 LTS recommended) in cPanel's Node.js selector |
| Database | MySQL 8.0+ or MariaDB 10.6+ |
| cPanel tools | MySQL Databases, phpMyAdmin, Setup Node.js App, File Manager, **Terminal or SSH** |
| SSL | AutoSSL / Let's Encrypt certificate on the domain — the site must be served over **HTTPS** (secure admin cookies + HSTS depend on it) |
| Resources | ~1.5 GB disk for code + dependencies, plus uploads; ~2 GB RAM for `npm run build` (or build locally, see §6) |
| Email (optional) | A cPanel mailbox for SMTP notifications |

## 1. The deployment package

`deploy/gharo-properties-cpanel-<date>.zip` (created by `node scripts/package-deploy.mjs`, with a `.sha256` checksum next to it).

It is a **source package**: dependencies are installed and the site is built **on the Linux server**, so no Windows-built native modules (`sharp`, Prisma engines) are shipped. It deliberately excludes `node_modules`, `.next`, `.env*` (except `.env.example`), the local development database (`.devdb`), uploads (`storage`), test output, screenshots and browser test scripts. The packaging script scans the archive for local secrets and refuses to create it if any are found.

## 2. Back up first (existing sites)

If anything is already installed on the account: **phpMyAdmin → Export** the database and download the existing uploads folder before changing anything. Never import over a production database without a backup and explicit approval.

## 3. Database

cPanel → **MySQL Databases**:
1. Create a database (e.g. `cpaneluser_gharo`).
2. Create a user (e.g. `cpaneluser_app`) with a long generated password.
3. Add the user to the database with **ALL PRIVILEGES**.

Then either:
- **New install:** phpMyAdmin → select the database → **Import** → `database/gharo-properties.sql` (structure, indexes, foreign keys, roles/permissions and all content incl. the four policy pages; no users, no passwords).
- **Existing install from an earlier release:** after backing up, import `database/upgrades/20261130191132_policy_pages.sql` (adds the policy columns and the policy pages; keeps all existing content). Or, from the terminal later: `npm run db:deploy && npm run db:seed`.

## 4. Upload the code

1. Upload the ZIP to your home directory with File Manager and **Extract** it to e.g. `/home/cpaneluser/gharo-app` (outside `public_html`).
2. Create the uploads folder outside `public_html`, e.g. `/home/cpaneluser/gharo-uploads` (permissions `755`; the app creates its sub-folders).

## 5. Create the Node.js application

cPanel → **Setup Node.js App → Create Application**:

| Field | Value |
| --- | --- |
| Node.js version | 22.x (≥ 20.19) |
| Application mode | Production |
| Application root | `gharo-app` |
| Application URL | your domain |
| Application startup file | `server.js` |

**Environment variables** (same screen):

| Name | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `DATABASE_URL` | `mysql://cpaneluser_app:URL_ENCODED_PASSWORD@localhost:3306/cpaneluser_gharo` |
| `AUTH_SECRET` | 32+ random characters — generate with `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"` |
| `NEXT_PUBLIC_SITE_URL` | `https://www.yourdomain.com` (**must be set before building** — it is compiled into the site) |
| `UPLOAD_DIR` | `/home/cpaneluser/gharo-uploads` |
| `MAX_IMAGE_UPLOAD_MB` / `MAX_VIDEO_UPLOAD_MB` | `10` / `100` |
| `DB_CONNECTION_LIMIT` | `5` (lower if your host limits connections) |
| `SMTP_*`, `ENQUIRY_TO_EMAIL` | optional — see `.env.example` |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Maps JavaScript API browser key (2D/3D maps) — optional, see §5a |
| `NEXT_PUBLIC_GOOGLE_MAPS_EMBED_API_KEY` | Maps Embed API browser key (Contact map) — optional |
| `NEXT_PUBLIC_GOOGLE_PLACES_API_KEY` | Places API (New) browser key (location search) — optional |
| `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID` | optional production Map ID |

URL-encode special characters in the DB password (`@`→`%40`, `:`→`%3A`, `/`→`%2F`, `#`→`%23`, `?`→`%3F`, `%`→`%25`). Alternatively put the variables in a `.env` file in the application root with permissions `600`.

## 5a. Google Maps (optional, recommended)

Full details: [GOOGLE-MAPS-SETUP.md](GOOGLE-MAPS-SETUP.md) and [GOOGLE-MAPS-API-USAGE.md](GOOGLE-MAPS-API-USAGE.md).

1. In Google Cloud Console enable **Maps JavaScript API**, **Maps Embed API** and **Places API (New)**, and link a billing account.
2. Create (or **rotate** — the development keys were shared and must be replaced) three browser keys, each restricted to its own API and to the production referrers `https://yourdomain.com/*` and `https://www.yourdomain.com/*`.
3. Optionally create a Map ID and set `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID`.
4. Set the variables in the app's environment **before building** — they are compiled into the site; changing them later requires `npm run build` + restart.
5. Set daily quotas and budget alerts (alerts do not stop charges; quotas do). Without keys, or if Google fails, the site uses the open-data MapLibre maps automatically.

## 6. Install dependencies and build — on the server

Open **Terminal**, enter the app's virtual environment (cPanel shows the exact `source /home/cpaneluser/nodevenv/gharo-app/22/bin/activate && cd /home/cpaneluser/gharo-app` command at the top of the app page), then:

```bash
npm ci                 # installs dependencies for Linux; runs `prisma generate`
npm run db:deploy      # only if you did NOT import the SQL file (safe to run either way)
npm run build          # production build — NEXT_PUBLIC_SITE_URL must already be set
```

Then click **Restart** on the app page.

*If the build is killed for lack of memory:* build on a Linux machine (or WSL/Docker) with the same Node major version and the same `NEXT_PUBLIC_SITE_URL`, upload the resulting `.next` folder, and run only `npm ci` on the server. Do **not** upload a `node_modules` folder built on Windows.

## 7. First administrator

```bash
npm run admin:create      # prompts for email, name and a hidden password (typed twice)
```

There is no default admin and no default password. Sign in at `https://yourdomain.com/admin`. If your terminal has no TTY: `ADMIN_EMAIL=… ADMIN_NAME=… ADMIN_PASSWORD=… npm run admin:create`, then clear the shell history.

## 8. SMTP (optional)

Create a mailbox (e.g. `no-reply@yourdomain.com`) and set `SMTP_HOST=mail.yourdomain.com`, `SMTP_PORT=465`, `SMTP_SECURE=true`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `ENQUIRY_TO_EMAIL`, then restart the app. Without SMTP every enquiry is still stored and shown in **Admin → Enquiries**, and password resets are issued by a Super Admin (Users & Roles → *Reset link*).

## 9. File permissions

| Path | Permission |
| --- | --- |
| Application files | `644` files / `755` folders (owned by your cPanel user) |
| `.env` (if used) | `600` |
| `UPLOAD_DIR` | `755`, writable by your cPanel user; keep it outside `public_html` |

Private survey/title documents live in `UPLOAD_DIR/survey-documents` and `private-documents`; they are never served by `/media/…` and can only be downloaded by signed-in staff with permission.

## 10. Deployment verification checklist

- [ ] `https://yourdomain.com` loads over HTTPS with a valid certificate; hero 3D landscape animates.
- [ ] All seven pages load: `/`, `/about`, `/properties`, `/map`, `/rent`, `/services`, `/contact`.
- [ ] The four policy pages load and appear in the footer; the "draft pending legal review" notice is shown until approved.
- [ ] `/sitemap.xml` uses `https://yourdomain.com` URLs; `/robots.txt` disallows `/admin` and `/api/`.
- [ ] `/admin` redirects to the login page; the Super Admin can sign in; the dashboard shows real counts.
- [ ] Upload an image in **Media Library**; it displays from `/media/…`; restart the app and it is still there.
- [ ] Submit a test enquiry on `/contact`; it appears in **Admin → Enquiries** (and arrives by email if SMTP is set). Delete it afterwards.
- [ ] Edit a policy, save the draft (not visible publicly), publish (visible immediately).
- [ ] `https://yourdomain.com/media/survey-documents/x` returns 404; `/api/admin/media` returns 401 when signed out.
- [ ] Google Maps: the homepage land explorer shows Google 3D imagery and flies to the land; `/properties` Map view, a property's location map, `/map` (with place search) and the `/contact` embed show Google imagery; Admin → Map & Locations → Map settings → **Run live check** reports success. No `RefererNotAllowedMapError` in the browser console.
- [ ] Browser console on the homepage shows no errors.

## 11. Backups and restore

**Back up regularly — both parts are needed:**
- **Database:** cPanel → Backup → *Download a MySQL Database Backup*, or phpMyAdmin → Export → SQL.
- **Media:** download/compress `UPLOAD_DIR` (or include your home directory in cPanel backups).

**Restore:** create an empty database (or empty the existing one after taking a fresh backup), phpMyAdmin → Import the SQL backup, copy the uploads folder back to `UPLOAD_DIR`, restart the app.

## 12. Updating to a new release

```bash
# back up database + uploads first
# upload & extract the new package over gharo-app (keep .env and do not touch UPLOAD_DIR)
npm ci
npm run db:deploy        # applies only new migrations
npm run db:seed          # adds any new default content; never overwrites edits
npm run build
# Restart the app
```

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| 503 / app won't start | Check the app's `stderr.log` in the application root; confirm `npm run build` completed and the startup file is `server.js` |
| "no database connection configured" | `DATABASE_URL` missing in the app's environment — add it, restart |
| Sign-in fails with a server error | DB password not URL-encoded, or `AUTH_SECRET` missing/too short/placeholder |
| Sitemap shows the wrong domain | `NEXT_PUBLIC_SITE_URL` was not set when building — set it and rebuild |
| Uploads fail | `UPLOAD_DIR` missing or not writable |
| `Too many connections` | Lower `DB_CONNECTION_LIMIT` to 3 |
| Admin works on `http://` but not `https://` (or vice versa) | Serve the site on HTTPS only and set `NEXT_PUBLIC_SITE_URL` to the https address |
