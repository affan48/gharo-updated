# cPanel deployment guide: gharoproperties.pk

This guide deploys Gharo Properties on cPanel (v138) using **Setup Node.js App** (Phusion Passenger / CloudLinux Node.js Selector) and **MySQL/MariaDB**. You can do every step in the cPanel web interface. Steps marked **[Terminal]** have a cPanel-only route and a faster Terminal route. Steps marked **[Host]** may need your hosting provider if the cPanel route is blocked on your plan.

> **Status:** prepared and verified locally, **not deployed**. Nothing in this guide changes your domain, DNS, email accounts or SSL certificate. The site is served from the same server and domain as today.

**Package:** `gharo-properties-cpanel-final.zip` (plus a `.sha256` file).
- It's a source package: dependencies are installed and the site is built **on the server**, so the right Linux binaries are used.
- Extracting it gives the application root directly (`package.json`, `server.js`, `src/`, `public/`, `prisma/`, `database/` …). There's no extra wrapper folder.

## Requirements

| Item | Value |
| --- | --- |
| Node.js | **22.x** recommended (allowed: 20.19+, 22.12+ or 24+). Node 18 and versions below 20.19 will **not** work |
| Database | MariaDB 10.6+ or MySQL 8.0+ |
| Disk | ≈ 1.4 GB right after building, **≈ 1.0 GB** after deleting the build cache: app 6 MB + dependencies ≈ 970 MB + build ≈ 435 MB (of which ≈ 418 MB is deletable cache) + media. See [§ Storage](#storage-and-memory) |
| Memory | `npm run build` peaked at **≈ 1.0–1.3 GB RAM** in testing (2–5 minutes); allow a **1.5 GB** process memory limit. Running the site needs ~250–400 MB |
| SSL | Your existing certificate (AutoSSL / Let's Encrypt). The site must run on **HTTPS** |
| cPanel tools | MySQL Databases, phpMyAdmin, File Manager, Setup Node.js App; Terminal optional |

Throughout this guide, `cpaneluser` is a placeholder for your cPanel username.

---

## 1. Back up the existing website files

1. cPanel → **File Manager** → `public_html`:
   - select all → **Compress** → ZIP → download the archive;
   - also download `public_html/.htaccess` on its own (Passenger will add lines to it).
2. If a database already exists for the current site: phpMyAdmin → select it → **Export** → *Quick* → SQL → download.
3. Optionally, cPanel → **Backup** → *Download a Full Account Backup* (includes email and settings).

Keep these until the new site has been live and checked for a few days.

## 2. Create the MySQL database

cPanel → **MySQL Databases** → *Create New Database*: enter `gharo`. cPanel names it `cpaneluser_gharo`.

## 3. Create the database user

Same page → *MySQL Users → Add New User*:
- username `app` (becomes `cpaneluser_app`);
- use **Password Generator** for a long password and save it in your password manager.

## 4. Assign database permissions

Same page → *Add User To Database*: `cpaneluser_app` → `cpaneluser_gharo` → **ALL PRIVILEGES** → *Make Changes*.

## 5. Import the SQL file through phpMyAdmin

1. Extract the ZIP on your computer.
2. cPanel → **phpMyAdmin** → click `cpaneluser_gharo` in the left list. It must be **empty**.
3. **Import** → *Choose file* → `database/gharo-properties.sql` (≈ 200 KB) → **Import**. The import completes in seconds.
4. Check the result: the left list shows **39 tables**, including `_prisma_migrations` with 4 rows.

| Included | Not included |
| --- | --- |
| Full structure, indexes and foreign keys; the migration history | Users and passwords (you create the administrator in step 16) |
| Roles and permissions | Demonstration listings: they live in `database/optional/demo-listings.sql`, which is for staging only. **Do not import it on the live site** |
| Global settings, map settings, Land Explorer and regional-map settings | |
| Pages and sections, services, navigation, SEO, the 4 policy pages | |
| 24 map locations, verified routes and zones, the 9 connectivity chapters (including CPEC chapter 09) | |
| The API-health table | |

- The site starts with **no listings**. The Land Explorer shows "New land opportunities coming soon" until you add properties in the admin.
- **Upgrading an existing installation instead?** Don't import the full file. Back up, then import only the files in `database/upgrades/` that are not yet listed in `_prisma_migrations` (`SELECT migration_name FROM _prisma_migrations;`), in date order. Each upgrade is additive and keeps existing content.

## 6. Upload and extract the deployment ZIP

1. **File Manager** → your home directory (`/home/cpaneluser`, **not** `public_html`) → **+ Folder** → `gharo-app`.
2. Open `gharo-app` → **Upload** → `gharo-properties-cpanel-final.zip`.
3. Optional: check the SHA-256 against the `.sha256` file before uploading (Windows: `certutil -hashfile gharo-properties-cpanel-final.zip SHA256`).
4. Right-click the ZIP → **Extract** → into `/home/cpaneluser/gharo-app`.
5. Confirm that `/home/cpaneluser/gharo-app/package.json` and `server.js` exist, then delete the ZIP to save space.
6. There must be **no `node_modules` folder** in `gharo-app`. CloudLinux creates it as a link to the Node.js environment.

## 7. Configure the cPanel Node.js application

cPanel → **Setup Node.js App** → **Create Application**. Fill in steps 8–10 on this screen.

## 8. Select the compatible Node.js version

Choose **22.x** (the highest 22 release offered). If 22 is not offered, use 20.x **only if it is 20.19 or newer**, or 24.x. If only older versions are listed, ask your host to enable Node.js 22 **[Host]**.

## 9. Set the application root

| Field | Value |
| --- | --- |
| Application mode | **Production** |
| Application root | `gharo-app` |
| Application URL | `gharoproperties.pk` (leave the path empty) |

Passenger adds its lines to `public_html/.htaccess`. Your other `public_html` files, email, DNS and SSL are untouched.

## 10. Configure the startup file

**Application startup file:** `server.js`. Click **Create**. The app may show an error page until the build (step 14) is done. That's expected.

## 11. Set the production environment variables

On the app page → **Environment variables** → *Add Variable* for each row. Values are placeholders; full notes are in `.env.example`.

| Name | Value |
| --- | --- |
| `DATABASE_URL` | `mysql://cpaneluser_app:URL_ENCODED_PASSWORD@localhost:3306/cpaneluser_gharo` |
| `AUTH_SECRET` | 32+ random characters (see below) |
| `NEXT_PUBLIC_SITE_URL` | `https://gharoproperties.pk` |
| `UPLOAD_DIR` | `/home/cpaneluser/gharo-uploads` |
| `DB_CONNECTION_LIMIT` | `5` (use `3` if the host limits connections) |
| `MAX_IMAGE_UPLOAD_MB` / `MAX_VIDEO_UPLOAD_MB` | `10` / `100` |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Maps JavaScript API browser key (2D/3D maps) |
| `NEXT_PUBLIC_GOOGLE_MAPS_EMBED_API_KEY` | Maps Embed API key (Contact map) |
| `NEXT_PUBLIC_GOOGLE_PLACES_API_KEY` | Places API (New) key (admin location search) |
| `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID` | optional production Map ID |
| `SMTP_HOST` `SMTP_PORT` `SMTP_SECURE` `SMTP_USER` `SMTP_PASS` `SMTP_FROM` `ENQUIRY_TO_EMAIL` | optional, e.g. `mail.gharoproperties.pk`, `465`, `true`, the mailbox, its password, `Gharo Properties <no-reply@gharoproperties.pk>`, the address that receives enquiries |

- **Don't set `PORT`.** Passenger sets `NODE_ENV=production` from *Application mode* and provides the port.
- **Password encoding:** URL-encode special characters in the database password: `@`→`%40` `:`→`%3A` `/`→`%2F` `#`→`%23` `?`→`%3F` `%`→`%25`.
- **AUTH_SECRET:** generate a random value at <https://www.random.org/strings/> (length 40, alphanumeric), or with `openssl rand -base64 32` in Terminal. Changing it later signs everyone out.
- **`NEXT_PUBLIC_*` are compiled in at build time.** They must be saved **before** step 14. If you change one later, run the build again and restart.
- Click **Save**.

Without Google keys, or whenever Google is unavailable, the site uses the open-data maps automatically.

## 12. Install dependencies

App page → **Run NPM Install**. This takes 2–6 minutes and installs Linux builds of all packages. Its `postinstall` step also runs step 13 automatically.

- **[Terminal] route:** copy the "Enter to the virtual environment" command from the top of the app page, run it, then run `npm install`.
- **If the button reports a timeout:** wait 5 minutes and click it again; npm resumes. If it keeps failing, use the Terminal route or ask your host to run `npm install` in `gharo-app` **[Host]**.

All build tools are normal dependencies, so a production-mode install is enough.

## 13. Generate the Prisma client

This runs automatically at the end of step 12. To run it again: app page → **Run JS script** → `db:generate`, or **[Terminal]** `npx prisma generate`.

Prisma 7 uses a pure-JavaScript MariaDB driver: no native database engine is downloaded, so there are no Linux binary issues.

**Only if you skipped the SQL import in step 5:** run the script `db:deploy` to create the tables, and `db:seed` to load the default content.

## 14. Build the application

App page → **Run JS script** → `build`, or **[Terminal]** `npm run build`.

- It takes 2–8 minutes, and success ends with a list of routes. It uses Webpack on purpose: Turbopack cannot build with cPanel's symlinked `node_modules`.
- **Before building**, confirm `NEXT_PUBLIC_SITE_URL` and the Google keys are saved (step 11).
- **If the build is killed or runs out of memory** (messages like `Killed`, `JavaScript heap out of memory`, or the dialog closing):
  1. Add the variable `NODE_OPTIONS` = `--max-old-space-size=1536` and run the build again.
  2. If it still fails, your plan's memory limit is too low for building. Ask your host to raise the memory limit (LVE) temporarily or run `npm run build` for you **[Host]**.
  3. Alternatively, build on any Linux machine with Node 22 and the **same** `NEXT_PUBLIC_*` values, then upload only the resulting `.next` folder.

  Never upload a `node_modules` folder from Windows.

## 15. Configure persistent media storage

1. **File Manager** → home directory → **+ Folder** → `gharo-uploads`, giving `/home/cpaneluser/gharo-uploads`. Permissions: `755`.
2. This must match `UPLOAD_DIR` from step 11. The app creates its sub-folders (images, variants, private documents).
3. It is **outside** `gharo-app` and `public_html`, so uploads survive redeployments and are never publicly listable.
4. Images are served by the app at `/media/…`. Private survey/title documents are only downloadable by signed-in staff.
5. Include `gharo-uploads` in your backups.

## 16. Create the production administrator

There is no default administrator and no default password.

**Without Terminal (cPanel route):**
1. Add three **temporary** environment variables:
   - `ADMIN_EMAIL`, e.g. `you@gharoproperties.pk`;
   - `ADMIN_NAME`;
   - `ADMIN_PASSWORD`: at least 12 characters, unique.

   Click **Save**.
2. **Run JS script** → `admin:create`. You should see "✓ you@… is created as a Super Admin."
3. **Delete all three variables immediately**, **Save**, then **Restart** (step 18).

**[Terminal] route:** in the virtual environment run `npm run admin:create`. It prompts for email, name and a hidden password.

Then sign in at `https://gharoproperties.pk/admin`. Create other staff accounts in **Admin → Users & Roles**.

## 17. Update Google Maps API domain restrictions

In Google Cloud Console → **APIs & Services → Credentials**, edit each browser key:

1. **Application restrictions → Websites:** add `https://gharoproperties.pk/*` and `https://www.gharoproperties.pk/*`. Remove `localhost` entries from production keys.
2. **API restrictions:**
   - the Maps key → *Maps JavaScript API*;
   - the Embed key → *Maps Embed API*;
   - the Places key → *Places API (New)*.
3. **Rotate the keys used during development**, because they were shared during testing. Put the new values in step 11, then rebuild (step 14).
4. Quotas and budget alerts are managed only in Google Cloud. This site never changes them.

Details: [GOOGLE-MAPS-SETUP.md](GOOGLE-MAPS-SETUP.md). If Google rejects a request, the site switches once to the open-data map, retries only after a cooldown, and reports the cause in **Admin → Maps → API Health & Usage**.

## 18. Start and restart the application

- App page → **Start App**, or **Restart** after any variable change or rebuild.
- **[Terminal] alternative:** `touch /home/cpaneluser/gharo-app/tmp/restart.txt`.
- **Logs:** `stderr.log` in `gharo-app` (File Manager). Check it first if you see a 503 or error page.

## 19. Verify SSL and HTTPS

1. cPanel → **SSL/TLS Status**: `gharoproperties.pk` and `www.gharoproperties.pk` should show a valid certificate. If not, click **Run AutoSSL**.
2. Open `http://gharoproperties.pk`: it should end on `https://`. If it doesn't, cPanel → **Domains** → turn on **Force HTTPS Redirect**.
3. The site sends HSTS once `NEXT_PUBLIC_SITE_URL` is `https://…`. Admin session cookies are `Secure`, so the admin works only on HTTPS.

## 20. Test the live website and admin panel

- [ ] Homepage loads over HTTPS. The hero 3D landscape and the scroll-driven **Regional Connectivity** map animate through chapters 01–09 (09 = CPEC & Industrial Connectivity).
- [ ] **Interactive Land Explorer** (section 06): shows "New land opportunities coming soon" until properties are added; after adding one, its marker, filters and panel appear.
- [ ] Pages load: `/about`, `/properties`, `/map`, `/rent`, `/services`, `/contact`, and the 4 policy pages in the footer.
- [ ] `/sitemap.xml` lists `https://gharoproperties.pk/…`; `/robots.txt` disallows `/admin` and `/api/`.
- [ ] `/admin` → login → dashboard. Check **Maps → Regional Connectivity**, **Land Explorer**, **API Health & Usage** and **General Map Settings**.
- [ ] **Listings → Properties → Add**:
  - set coordinates (paste a Google Maps link or click the map) and upload a featured image;
  - publish → it appears on `/properties`, its detail page and the Land Explorer.
- [ ] Media persistence: **Restart** the app, and the uploaded image still loads from `/media/…`.
- [ ] Submit a test enquiry on `/contact`. It appears in **Admin → Enquiries** (and by email if SMTP is set). Then delete it.
- [ ] Google Maps (if keys are set): the explorer shows Google 3D imagery, and **API Health & Usage** shows Google 2D/3D as *Available*, with no `RefererNotAllowedMapError` in the browser console.
- [ ] `/api/admin/media` returns 401 when signed out.

## 21. Roll back if the deployment fails

1. App page → **Stop App** → **Destroy** (the trash icon) for the `gharo-app` application. This removes Passenger's lines from `public_html/.htaccess`.
2. **File Manager:** restore `public_html/.htaccess` and, if anything changed, the files from your step 1 backup (*Upload* → *Extract*).
3. **Database:**
   - the new site used its own new database, so the old site's database is untouched;
   - to retry later, empty `cpaneluser_gharo` (phpMyAdmin → *Drop all tables*) and repeat from step 5.
4. Optionally delete `/home/cpaneluser/gharo-app`. Keep `gharo-uploads` if it holds media you want.

DNS, email and SSL were never changed, so nothing else needs restoring.

---

## Storage and memory

Estimates for a hosting account with **2.3 GB** total storage:

| Part | Size |
| --- | --- |
| Extracted application (`gharo-app`) | ≈ 6 MB (ZIP 3.5 MB) |
| Dependencies (`~/nodevenv/gharo-app/…/node_modules`) | ≈ 970 MB (measured: production-mode install) |
| Build output (`.next`) | ≈ 435 MB after building, of which ≈ 418 MB is `.next/cache`: delete that folder after a successful build, leaving ≈ 17 MB |
| Database | < 5 MB initially |
| Media (`gharo-uploads`) | grows: ~1–3 MB per uploaded photo, including resized variants; videos up to 100 MB each |
| **Total at launch** | **≈ 1.4 GB** right after the build; **≈ 1.0 GB** after deleting `.next/cache` (≈ 43 % of 2.3 GB), leaving ≈ 1.3 GB for media, email and backups |

**Recommendations:**
- Delete the uploaded ZIP after extracting.
- Delete `.next/cache` after a successful build.
- Keep cPanel backups **off** the account, by downloading them.
- Prefer images over videos.
- Watch **Disk Usage** in cPanel.
- The build needs ≈ 1.0–1.3 GB of RAM for a few minutes (see step 14 if it is stopped).

## Updating to a new release later

1. Back up the database (phpMyAdmin → Export) and `gharo-uploads`.
2. Upload and extract the new ZIP **over** `gharo-app`. The environment variables and `gharo-uploads` are kept.
3. **Run NPM Install** → import any new `database/upgrades/*.sql` that is not yet applied (or **Run JS script** → `db:deploy`) → **Run JS script** → `build` → **Restart**.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| 503 / "We're sorry, but something went wrong" | Read `gharo-app/stderr.log`. Usually the build (step 14) hasn't run, or a variable is missing |
| "node_modules folder exists in the application root" | Delete `gharo-app/node_modules` and run **Run NPM Install** again |
| Build: `Killed` / heap out of memory | Step 14: `NODE_OPTIONS=--max-old-space-size=1536`, or have the host build |
| "AUTH_SECRET must be set…" | Add a 32+ character `AUTH_SECRET`, then restart |
| Login fails with a server error | The database password isn't URL-encoded in `DATABASE_URL` |
| `Too many connections` | Set `DB_CONNECTION_LIMIT` to `3` and restart |
| Sitemap or links show the wrong domain | `NEXT_PUBLIC_SITE_URL` was wrong at build time: fix it, rebuild, restart |
| Uploads fail | `gharo-uploads` is missing or not writable, or `UPLOAD_DIR` doesn't match its path |
| Maps show "Open-data map shown (Google Maps unavailable)" | See **Admin → Maps → API Health & Usage** for the reason (key restriction, quota…). Fix it in Google Cloud, then click *Retry Google now* |
