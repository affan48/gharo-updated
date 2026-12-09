/**
 * Controlled content upgrade for the 2026-12-04 final content release and the 2026-12-09 regional map update.
 *
 * Existing installations keep every administrator edit: each statement changes a value ONLY while it still equals
 * the previous release's shipped default (prisma/content-snapshots/2026-12-03.json). Anything an administrator has
 * changed is left untouched (the dry run reports it as "skipped"). Statements are idempotent — once applied, the
 * guard no longer matches — so they are safely part of `npm run db:seed` and of database/upgrades/*.sql.
 *
 *   pre:  run BEFORE the seed inserts (renames that keep row identity: /map → /location-intelligence, navigation)
 *   post: run AFTER the seed inserts (field-level content updates, section order for the two new home sections)
 *
 * Preview without changing anything:  npm run content:upgrade -- --dry-run
 */
import prev from "./content-snapshots/2026-12-03.json";
import prev1204 from "./content-snapshots/2026-12-04.json";
import { allDefaultSections, defaultChapters, defaultNavigation, defaultSeo, defaultSettings, pageKeyOf } from "../src/lib/content/defaults";
import { services } from "../src/data/services";
import { sid } from "./seed-data-ids";

export interface UpgradeStatement {
  sql: string;
  /** human-readable description for the dry-run report */
  label: string;
}

const q = (v: string) => `'${v.replace(/\\/g, "\\\\").replace(/'/g, "''")}'`;
const jsonLit = (v: unknown) => q(JSON.stringify(v));
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** SQL condition: JSON document `col` has `path` equal to `old` (a missing key counts as equal when `old` is the empty default). */
function jsonEquals(col: string, path: string, old: unknown, missingOk: boolean) {
  const at = `JSON_EXTRACT(${col}, ${q(path)})`;
  const eq = `(JSON_CONTAINS(${at}, ${jsonLit(old)}) AND JSON_CONTAINS(${jsonLit(old)}, ${at}))`;
  return missingOk ? `(${at} IS NULL OR ${eq})` : eq;
}
/** SQL value for JSON_SET: plain strings stay SQL strings, everything else is inserted as JSON. */
const jsonValue = (v: unknown) => (typeof v === "string" ? q(v) : `JSON_EXTRACT(${jsonLit(v)}, '$')`);
const isEmptyDefault = (v: unknown) => v === "" || (Array.isArray(v) && v.length === 0) || v === false;

type Content = Record<string, unknown>;

export function contentUpgradeStatements(): { pre: UpgradeStatement[]; post: UpgradeStatement[] } {
  const pre: UpgradeStatement[] = [];
  const post: UpgradeStatement[] = [];

  /* ---------------- pre: page rename (keeps the page row and its sections) ---------------- */
  pre.push({
    label: "Page /map → /location-intelligence (URL)",
    sql: `UPDATE \`pages\` SET \`slug\` = 'location-intelligence' WHERE \`id\` = ${q(sid("page:map"))} AND \`slug\` = 'map';`,
  });
  for (const [key, from, to] of [
    ["map", "Map", "Location Intelligence"],
    ["services", "Services", "Our Services"],
  ] as const)
    pre.push({ label: `Page title "${from}" → "${to}"`, sql: `UPDATE \`pages\` SET \`title\` = ${q(to)} WHERE \`id\` = ${q(sid(`page:${key}`))} AND \`title\` = ${q(from)};` });
  pre.push({
    label: "SEO record of /map moves to /location-intelligence",
    sql: `UPDATE \`seo_metadata\` SET \`entity_key\` = 'location-intelligence' WHERE \`entity_type\` = 'page' AND \`entity_key\` = 'map' AND (SELECT c FROM (SELECT COUNT(*) AS c FROM \`seo_metadata\` WHERE \`entity_type\` = 'page' AND \`entity_key\` = 'location-intelligence') t) = 0;`,
  });

  /* ---------------- pre: navigation (About → Why Gharo?, Map → Location Intelligence, Rent → Investment Insights) ---------------- */
  for (const n of defaultNavigation) {
    const old = (prev.navigation as { label: string; href: string; position: number }[]).find((o) => o.href === n.seedKey);
    if (!old || (old.href === n.href && old.label === n.label)) continue;
    pre.push({
      label: `Navigation "${old.label}" (${old.href}) → "${n.label}" (${n.href})`,
      sql: `UPDATE \`navigation_items\` SET \`label\` = ${q(n.label)}, \`href\` = ${q(n.href)} WHERE \`id\` = ${q(sid(`nav:${n.seedKey}`))} AND \`href\` = ${q(old.href)} AND \`label\` = ${q(old.label)};`,
    });
  }

  /* ---------------- pre: home section order (insert Documentation after Why Gharo, Overseas after Philosophy) ---------------- */
  const homeNew = allDefaultSections().filter((s) => s.page === "");
  const homePrev = (prev.sections as { page: string; key: string; position: number }[]).filter((s) => s.page === "").sort((a, b) => a.position - b.position);
  const prevOrder = homePrev.map((s) => s.key).join(",");
  for (const col of ["position", "draft_position"] as const) {
    const cases = homeNew
      .filter((s) => homePrev.some((p) => p.key === s.key))
      .map((s) => `WHEN ${q(s.key)} THEN ${s.position}`)
      .join(" ");
    pre.push({
      label: `Home section ${col === "position" ? "order" : "draft order"} (only if still the default order: ${prevOrder})`,
      sql: `UPDATE \`page_sections\` SET \`${col}\` = CASE \`key\` ${cases} ELSE \`${col}\` END WHERE \`page_id\` = ${q(sid("page:"))} AND (SELECT o FROM (SELECT GROUP_CONCAT(\`key\` ORDER BY \`${col}\` SEPARATOR ',') AS o FROM \`page_sections\` WHERE \`page_id\` = ${q(sid("page:"))}) t) = ${q(prevOrder)};`,
    });
  }

  /* ---------------- post: section content (field level) ---------------- */
  const prevSections = prev.sections as { page: string; key: string; content: Content }[];
  for (const s of allDefaultSections()) {
    const pageKey = pageKeyOf(s.page);
    // previous release stored system pages by slug; the map page's slug was "map"
    const old = prevSections.find((p) => pageKeyOf(p.page === "map" ? "location-intelligence" : p.page) === pageKey && p.key === s.key);
    if (!old) continue; // new section — inserted by the seed
    const id = sid(`section:${pageKey}:${s.key}`);
    const now = s.content as unknown as Content;
    for (const field of Object.keys(now)) {
      const before = field in old.content ? old.content[field] : undefined;
      if (before !== undefined && same(before, now[field])) continue;
      if (before === undefined && isEmptyDefault(now[field])) continue;
      const oldValue = before === undefined ? (typeof now[field] === "string" ? "" : Array.isArray(now[field]) ? [] : now[field]) : before;
      for (const col of ["content", "draft_content"]) {
        post.push({
          label: `${s.page === "" ? "home" : s.page}/${s.key}: ${field} (${col === "content" ? "published" : "draft"})`,
          sql: `UPDATE \`page_sections\` SET \`${col}\` = JSON_SET(\`${col}\`, '$.${field}', ${jsonValue(now[field])}) WHERE \`id\` = ${q(id)} AND ${jsonEquals(`\`${col}\``, `$.${field}`, oldValue, before === undefined || isEmptyDefault(oldValue))};`,
        });
      }
    }
  }

  /* ---------------- post: connectivity chapter text ---------------- */
  for (const c of defaultChapters) {
    const old = (prev.chapters as { n: string; text: string; subtitle?: string }[]).find((o) => o.n === c.n);
    if (!old || old.text === c.text) continue;
    post.push({ label: `Chapter ${c.n} "${c.title}": text`, sql: `UPDATE \`connectivity_chapters\` SET \`text\` = ${q(c.text)} WHERE \`id\` = ${q(sid(`chapter:${c.n}`))} AND \`text\` = ${q(old.text)};` });
  }

  /* ---------------- post: regional map update (2026-12-09) — chapter labels / routes / facts ---------------- */
  // New locations (Café Imran, Big Tree Farmhouse, Arabian Sea Country Club, BYD plant) and the animated N-5
  // Dhabeji – Gharo link are inserted by the seed; chapters reference them only while each list still equals the
  // 2026-12-04 default (set comparison), so chapters edited in the admin are left alone.
  for (const c of defaultChapters) {
    const old = (prev1204.chapters as { n: string; labels: string[]; routes?: string[]; facts: string[] }[]).find((o) => o.n === c.n);
    if (!old) continue;
    const id = q(sid(`chapter:${c.n}`));
    for (const field of ["labels", "facts", "routes"] as const) {
      const before = old[field] ?? [];
      const now = c[field] ?? [];
      if (same(before, now)) continue;
      const guard = before.length === 0 ? `(\`${field}\` IS NULL OR JSON_LENGTH(\`${field}\`) = 0)` : jsonEquals(`\`${field}\``, "$", before, false);
      post.push({
        label: `Chapter ${c.n} "${c.title}": ${field}`,
        sql: `UPDATE \`connectivity_chapters\` SET \`${field}\` = ${now.length || field !== "routes" ? jsonLit(now) : "NULL"} WHERE \`id\` = ${id} AND ${guard};`,
      });
    }
  }

  /* ---------------- post: services (official five) ---------------- */
  for (const sv of services) {
    const old = (prev.services as Record<string, unknown>[]).find((o) => o.slug === sv.slug);
    const id = q(sid(`service:${sv.slug}`));
    for (const [col, field] of [
      ["title", "title"],
      ["short", "short"],
      ["description", "description"],
    ] as const) {
      if (!old || old[field] === sv[field]) continue;
      post.push({ label: `Service ${sv.slug}: ${col}`, sql: `UPDATE \`services\` SET \`${col}\` = ${q(String(sv[field]))} WHERE \`id\` = ${id} AND \`${col}\` = ${q(String(old[field]))};` });
    }
    if (old && !same(old.points, sv.points))
      post.push({ label: `Service ${sv.slug}: highlights`, sql: `UPDATE \`services\` SET \`points\` = ${jsonLit(sv.points)} WHERE \`id\` = ${id} AND ${jsonEquals("`points`", "$", old.points, false)};` });
    // new CTA columns: fill only while empty
    if (sv.ctaLabel) post.push({ label: `Service ${sv.slug}: CTA label`, sql: `UPDATE \`services\` SET \`cta_label\` = ${q(sv.ctaLabel)} WHERE \`id\` = ${id} AND \`cta_label\` = '';` });
    if (sv.ctaHref) post.push({ label: `Service ${sv.slug}: CTA destination`, sql: `UPDATE \`services\` SET \`cta_href\` = ${q(sv.ctaHref)} WHERE \`id\` = ${id} AND \`cta_href\` = '';` });
  }

  /* ---------------- post: SEO titles / descriptions ---------------- */
  const prevSeo = prev.seo as Record<string, { title: string; description: string }>;
  for (const [slug, seo] of Object.entries(defaultSeo)) {
    const old = prevSeo[slug === "location-intelligence" ? "map" : slug];
    if (!old) continue;
    for (const col of ["title", "description"] as const) {
      if (old[col] === seo[col]) continue;
      post.push({
        label: `SEO /${slug}: ${col}`,
        sql: `UPDATE \`seo_metadata\` SET \`${col}\` = ${q(seo[col])} WHERE \`entity_type\` = 'page' AND \`entity_key\` = ${q(slug)} AND \`${col}\` = ${q(old[col])};`,
      });
    }
  }

  /* ---------------- post: global settings ---------------- */
  const S = "`value`";
  const setting = (path: string, now: unknown, old: unknown, label: string, missingOk = false) =>
    post.push({ label, sql: `UPDATE \`site_settings\` SET ${S} = JSON_SET(${S}, ${q(path)}, ${jsonValue(now)}) WHERE \`id\` = 'global' AND ${jsonEquals(S, path, old, missingOk)};` });
  const ps = prev.settings as { brand: { description: string }; footer: { description: string }; contact: Record<string, unknown> };
  setting("$.brand.description", defaultSettings.brand.description, ps.brand.description, "Settings: brand description");
  setting("$.footer.description", defaultSettings.footer.description, ps.footer.description, "Settings: footer description");
  // placeholder contact values from earlier releases → confirmed details or "not configured"
  setting("$.contact.email", defaultSettings.contact.email, "info@example.com", "Settings: contact email (placeholder → admin@gharoproperties.pk)");
  setting("$.contact.address", defaultSettings.contact.address, ps.contact.address, "Settings: office address (placeholder → Karachi office)");
  setting("$.contact.phone", "", ps.contact.phone, "Settings: phone (placeholder → not configured)");
  setting("$.contact.whatsapp", "", ps.contact.whatsapp, "Settings: WhatsApp (placeholder → not configured)");
  setting("$.contact.hours", "", ps.contact.hours, "Settings: office hours (placeholder → not configured)");
  setting("$.contact.isPlaceholder", false, true, "Settings: placeholder notice off");
  for (const [k, v] of [
    ["officeLat", ps.contact.officeLat],
    ["officeLng", ps.contact.officeLng],
  ] as const)
    setting(`$.contact.${k}`, 0, v, `Settings: unconfirmed office ${k} (Gharo placeholder) cleared`);

  return { pre, post };
}
