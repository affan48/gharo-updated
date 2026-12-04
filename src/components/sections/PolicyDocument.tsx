import Link from "next/link";
import type { SectionContent, SiteSettings } from "@/lib/content/schema";
import { sanitizeRichText } from "@/lib/sanitize";

const fmt = (d: string) => (d ? new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : "");
const tel = (p: string) => `tel:${p.replace(/[^+0-9]/g, "")}`;

export interface PolicyContext {
  contact?: SiteSettings["contact"];
  brandName?: string;
  legalLinks?: { label: string; href: string }[];
  currentPath?: string;
}

/** Calm, readable editorial layout for legal pages — no 3D, no scroll-driven animation. */
export default function PolicyDocument({ content: c, ctx = {} }: { content: SectionContent; ctx?: PolicyContext }) {
  const html = sanitizeRichText(c.body); // defence in depth: content is also sanitised when saved
  const others = (ctx.legalLinks ?? []).filter((l) => l.href !== ctx.currentPath);
  return (
    <article className="pad-x pb-20 pt-[calc(var(--nav-h)+env(safe-area-inset-top)+2.5rem)] md:pb-28 md:pt-[calc(var(--nav-h)+4.5rem)]">
      <div className="mx-auto max-w-[46rem]">
        <p className="t-label text-gold">{c.eyebrow || "Legal"}</p>
        <h1 className="mt-4 font-display text-[clamp(2rem,6.4vw,3.5rem)] font-light leading-[1.05] tracking-[-0.01em] text-bone">{c.title}</h1>
        {c.subheadline && <p className="mt-5 text-[clamp(1rem,2.6vw,1.15rem)] leading-relaxed text-bone/80">{c.subheadline}</p>}
        {(c.effectiveDate || c.lastUpdated) && (
          <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-2 border-y hairline py-4 text-sm">
            {c.effectiveDate && (
              <div className="flex gap-2">
                <dt className="text-mist">Effective</dt>
                <dd className="text-bone">
                  <time dateTime={c.effectiveDate}>{fmt(c.effectiveDate)}</time>
                </dd>
              </div>
            )}
            {c.lastUpdated && (
              <div className="flex gap-2">
                <dt className="text-mist">Last updated</dt>
                <dd className="text-bone">
                  <time dateTime={c.lastUpdated}>{fmt(c.lastUpdated)}</time>
                </dd>
              </div>
            )}
          </dl>
        )}
        {c.draftNotice && (
          <p role="note" className="mt-6 border border-gold/40 bg-gold/[0.06] px-4 py-3 text-sm leading-relaxed text-bone/90">
            <strong className="font-medium text-gold">Draft pending review.</strong> This document is a draft prepared for {ctx.brandName || "the business"} and is subject to review and approval by the
            business owner and its legal advisers. Items in [square brackets] are still to be confirmed.
          </p>
        )}
        <div className="policy-prose mt-10" dangerouslySetInnerHTML={{ __html: html }} />
        {ctx.contact && (
          <aside aria-label="Contact details" className="mt-12 border-t hairline pt-8 text-sm">
            <p className="t-label mb-4 text-gold">Contact</p>
            <ul className="grid gap-2 text-bone/85 sm:grid-cols-2">
              {ctx.contact.phone && (
                <li>
                  <a href={tel(ctx.contact.phone)} className="underline-offset-4 hover:text-gold hover:underline">
                    {ctx.contact.phone}
                  </a>
                </li>
              )}
              {ctx.contact.email && (
                <li>
                  <a href={`mailto:${ctx.contact.email}`} className="break-all underline-offset-4 hover:text-gold hover:underline">
                    {ctx.contact.email}
                  </a>
                </li>
              )}
              {ctx.contact.address && <li className="text-mist sm:col-span-2">{ctx.contact.addressLabel ? `${ctx.contact.addressLabel}: ` : ""}{ctx.contact.address}</li>}
            </ul>
          </aside>
        )}
        {others.length > 0 && (
          <nav aria-label="Other legal pages" className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm">
            {others.map((l) => (
              <Link key={l.href} href={l.href} className="text-mist underline-offset-4 hover:text-bone hover:underline">
                {l.label}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </article>
  );
}
