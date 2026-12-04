import type { Metadata } from "next";
import type { SeoMeta, SiteSettings } from "@/lib/content/schema";

import { siteUrl } from "./site-url";

/** Public origin (runtime; defaults to https://gharoproperties.pk). */
export const SITE_URL = siteUrl();

/** Builds page metadata from admin-managed SEO fields, falling back to the supplied defaults. */
export function pageMetadata(opts: { title: string; description: string; path: string; image?: string; seo?: SeoMeta | null; brand?: string }): Metadata {
  const seo = opts.seo;
  const title = seo?.title || opts.title;
  const description = seo?.description || opts.description;
  const image = seo?.ogImage || opts.image || "/og.jpg";
  const brand = opts.brand ?? "Gharo Properties";
  return {
    title,
    description,
    alternates: { canonical: seo?.canonical || opts.path },
    robots: seo?.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      title: `${seo?.ogTitle || title} — ${brand}`,
      description: seo?.ogDescription || description,
      url: opts.path,
      siteName: brand,
      type: "website",
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title: `${seo?.ogTitle || title} — ${brand}`, description: seo?.ogDescription || description, images: [image] },
  };
}

export function organizationJsonLd(s: SiteSettings) {
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    name: s.brand.name,
    slogan: s.brand.tagline,
    description: s.brand.description,
    url: SITE_URL,
    logo: s.brand.logoUrl || `${SITE_URL}/icon.svg`,
    areaServed: ["Gharo", "Dhabeji", "Thatta", "Karachi", "Sindh, Pakistan"].map((name) => ({ "@type": "Place", name })),
    // confirmed details only (empty fields are omitted)
    ...(s.contact.phone ? { telephone: s.contact.phone } : {}),
    ...(s.contact.email ? { email: s.contact.email } : {}),
    ...(s.contact.address ? { address: { "@type": "PostalAddress", streetAddress: s.contact.address, addressLocality: "Karachi", addressCountry: "PK" } } : {}),
    foundingDate: String(s.brand.established),
    sameAs: s.social.map((l) => l.href).filter(Boolean),
  };
}
