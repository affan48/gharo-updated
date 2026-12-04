// rendered per request: always uses the runtime SITE_URL and current published content
export const dynamic = "force-dynamic";

import type { MetadataRoute } from "next";
import { getProperties } from "@/lib/content";
import { getSitemapData, listPublishedCustomPages } from "@/lib/content/pages";
import { POLICY_DRAFT_DATE } from "@/lib/content/policies";
import { SYSTEM_PAGES } from "@/lib/content/defaults";
import { SITE_URL } from "@/lib/seo";

/**
 * Published, indexable content only. Excluded: /admin, /api, drafts, archived items, pages marked
 * noindex, and demonstration (unverified) listings. lastmod comes from real content changes.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [data, custom, props] = await Promise.all([getSitemapData(), listPublishedCustomPages(), getProperties()]);
  const noindex = new Set(data?.noindex ?? []);
  const base = SITE_URL.replace(/\/$/, "");
  const fallbackDate = new Date(`${POLICY_DRAFT_DATE}T00:00:00Z`);
  const date = (iso?: string | null) => (iso ? new Date(iso) : fallbackDate);
  const updated = new Map((data?.properties ?? []).map((p) => [p.slug, p]));

  // the seven primary pages plus the retained /rent route (redirected URLs are not listed)
  const system = SYSTEM_PAGES.map((p) => p.slug as string)
    .filter((slug) => !noindex.has(`page:${slug}`))
    .map((slug, i) => {
      let last = date(data?.pages[slug]);
      // listing pages change whenever their listings change
      if (slug === "properties" && data?.properties.length) last = new Date(Math.max(last.getTime(), ...data.properties.map((p) => new Date(p.updatedAt).getTime())));
      if (slug === "rent" && data?.rentalsUpdatedAt) last = new Date(Math.max(last.getTime(), new Date(data.rentalsUpdatedAt).getTime()));
      return { url: `${base}${slug ? `/${slug}` : ""}`, lastModified: last, changeFrequency: "weekly" as const, priority: i === 0 ? 1 : 0.8 };
    });

  const pages = custom
    .filter((c) => !c.noindex)
    .map((c) => ({ url: `${base}/${c.slug}`, lastModified: new Date(c.updatedAt), changeFrequency: (c.kind === "policy" ? "yearly" : "monthly") as "yearly" | "monthly", priority: c.kind === "policy" ? 0.3 : 0.6 }));

  const listings = props
    .filter((p) => !p.isDemo && !noindex.has(`property:${p.slug}`))
    .map((p) => ({ url: `${base}/properties/${p.slug}`, lastModified: date(updated.get(p.slug)?.updatedAt ?? (p.listedOn ? `${p.listedOn}T00:00:00Z` : null)), changeFrequency: "monthly" as const, priority: 0.5 }));

  return [...system, ...pages, ...listings];
}
