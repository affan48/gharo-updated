# Local development

## 1. A local MySQL or MariaDB server

Any of these works — just point `DATABASE_URL` at it:

- **MySQL 8 / MariaDB 10.6+** installed normally, or via XAMPP / Laragon / MAMP / Homebrew.
- **Docker:** `docker run -d --name gharo-db -p 3306:3306 -e MARIADB_ROOT_PASSWORD=… mariadb:10.11`
- **Portable MariaDB (what this project was developed and tested with):** an unzipped MariaDB 10.11 in `.devdb/` (git-ignored) with its data directory and `my.ini` (port 3307). Start it with `npm run devdb:start`.

To mirror cPanel, create the database and a user that has privileges **only on that database** (the app never needs `CREATE DATABASE`):

```sql
-- as an administrative user, once
CREATE DATABASE gharodev_site CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE gharodev_shadow CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;  -- only for `prisma migrate dev`
CREATE USER 'gharodev_app'@'localhost' IDENTIFIED BY '…';
GRANT ALL PRIVILEGES ON gharodev_site.*   TO 'gharodev_app'@'localhost';
GRANT ALL PRIVILEGES ON gharodev_shadow.* TO 'gharodev_app'@'localhost';
```

## 2. Environment

```bash
cp .env.example .env.local
```

Set at least `DATABASE_URL`, `AUTH_SECRET` (32+ random chars) and `NEXT_PUBLIC_SITE_URL=http://localhost:3000`. Set `SHADOW_DATABASE_URL` if you will create migrations. `.env.local` is git-ignored.

## 3. Schema, content and an admin

```bash
npm install            # runs `prisma generate` (client is generated into src/generated/prisma, git-ignored)
npm run db:deploy      # apply migrations
npm run db:seed        # roles, permissions, all website content (idempotent)
SEED_LISTINGS=all npm run db:seed   # also the demonstration listings (needed by the integration/flows tests)
npm run admin:create   # your Super Admin
npm run dev            # http://localhost:3000, admin at /admin
```

Alternatively import `database/gharo-properties.sql` into the empty database instead of `db:deploy` + `db:seed`.

## 4. Changing the schema

1. Edit `prisma/schema.prisma`.
2. `npm run db:migrate -- --name describe_change` — creates `prisma/migrations/<timestamp>_describe_change/migration.sql` and applies it (uses the shadow database).
3. If the change affects default content, update `prisma/seed-data.ts`.
4. `npm run db:sql` — regenerate the phpMyAdmin file `database/gharo-properties.sql`.
5. Commit the migration folder, the schema and the regenerated SQL file together.

Never edit an applied migration; create a new one.

## 5. How the pieces fit

| Area | Location |
| --- | --- |
| Prisma schema / migrations / seed | `prisma/` (`seed-data.ts` is the single source for both the seed and the SQL file) |
| Database client (server-only) | `src/lib/db.ts` |
| Auth: passwords, sessions, rate limiting, reset links | `src/lib/auth/` |
| Admin guards, permissions, audit log | `src/lib/admin/` |
| Public content loaders (cached, tag-invalidated) | `src/lib/content/` |
| Media storage, multipart streaming, serving, references | `src/lib/media/` |
| Server Actions (admin mutations) | `src/app/admin/actions/` |
| Admin API routes (uploads, documents, CSV) | `src/app/api/admin/` |
| Public media route | `src/app/media/[...path]/route.ts` |
| Edge redirect for signed-out admin visitors | `src/proxy.ts` |

## 6. Tests

Run the browser suites one at a time (they use software WebGL).

```bash
npm run typecheck && npm run lint && npm run build
npm run db:test                 # Prisma CRUD, FK/unique enforcement, transactions, cascades
npm run test:integration        # starts `next start` on :3300 itself; needs TEST_ADMIN_EMAIL / TEST_ADMIN_PASSWORD
npx next start -p 3200          # in another terminal, then:
npm run test:admin -- http://localhost:3200
node scripts/smoke.mjs      http://localhost:3200
node scripts/responsive.mjs http://localhost:3200
node scripts/flows.mjs      http://localhost:3200
```

`TEST_ADMIN_EMAIL` / `TEST_ADMIN_PASSWORD` must belong to a Super Admin in your **local** database (create one with `npm run admin:create`). The integration test reverts every change it makes through the admin UI and removes the users, enquiries and files it creates.

## 7. Troubleshooting

- **`Cannot find module '@/generated/prisma/client'`** → run `npm run db:generate`.
- **`AUTH_SECRET must be set…`** → set a random value of 32+ characters in `.env.local`.
- **`P1001` / `ECONNREFUSED`** → the database server isn't running or the port in `DATABASE_URL` is wrong.
- **Migration drift warnings in `db:migrate`** → someone changed the database by hand; reset your *local* database and re-run `db:deploy` + `db:seed`.
