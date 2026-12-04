import Link from "next/link";
import type { NavItem, SiteSettings } from "@/lib/content/schema";
import Logo from "./Logo";
import FooterLegal from "./FooterLegal";
import { telLink, whatsappLink } from "@/lib/contact";
import { SITE_DISCLAIMER } from "@/lib/content/defaults";

const IMAGE_CREDIT = "Imagery: Sentinel-2 cloudless 2016 by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2016), CC BY 4.0";

/** Small brand glyphs for common networks; anything else falls back to its label. */
function SocialIcon({ href }: { href: string }) {
  const h = href.toLowerCase();
  const p = { width: 16, height: 16, viewBox: "0 0 24 24", fill: "currentColor", "aria-hidden": true } as const;
  if (h.includes("facebook.")) return <svg {...p}><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21h3Z" /></svg>;
  if (h.includes("instagram.")) return <svg {...p}><path d="M12 7.3A4.7 4.7 0 1 0 12 16.7 4.7 4.7 0 0 0 12 7.3Zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm6-7.9a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0ZM21 8c-.1-1.5-.4-2.8-1.5-3.9S17 2.6 15.5 2.5C14 2.4 10 2.4 8.5 2.5 7 2.6 5.7 2.9 4.6 4S3.1 6.5 3 8c-.1 1.5-.1 6.5 0 8 .1 1.5.4 2.8 1.5 3.9s2.4 1.4 3.9 1.5c1.5.1 5.5.1 7 0 1.5-.1 2.8-.4 3.9-1.5s1.4-2.4 1.5-3.9c.1-1.5.1-6.5 0-8Zm-2 9.8c-.3.8-1 1.5-1.8 1.8-1.2.5-4.2.4-5.6.4s-4.4.1-5.6-.4a3.1 3.1 0 0 1-1.8-1.8c-.5-1.2-.4-4.2-.4-5.6s-.1-4.4.4-5.6c.3-.8 1-1.5 1.8-1.8 1.2-.5 4.2-.4 5.6-.4s4.4-.1 5.6.4c.8.3 1.5 1 1.8 1.8.5 1.2.4 4.2.4 5.6s.1 4.4-.4 5.6Z" /></svg>;
  if (h.includes("linkedin.")) return <svg {...p}><path d="M6.9 21H3.3V9h3.6v12ZM5.1 7.4a2.1 2.1 0 1 1 0-4.2 2.1 2.1 0 0 1 0 4.2ZM21 21h-3.6v-5.8c0-1.4 0-3.2-2-3.2s-2.2 1.5-2.2 3.1V21H9.6V9H13v1.6h.1c.5-.9 1.7-1.9 3.4-1.9 3.6 0 4.3 2.4 4.3 5.5V21Z" /></svg>;
  if (h.includes("youtube.") || h.includes("youtu.be")) return <svg {...p}><path d="M21.6 7.2a2.6 2.6 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4a2.6 2.6 0 0 0-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8c.2.9.9 1.6 1.8 1.8 1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4a2.6 2.6 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8ZM10 15V9l5.2 3L10 15Z" /></svg>;
  if (h.includes("twitter.") || h.includes("x.com")) return <svg {...p}><path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.2-8.3L2 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z" /></svg>;
  if (h.includes("tiktok.")) return <svg {...p}><path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.8 5.8 0 1 0 5 5.7V9.1a7.4 7.4 0 0 0 4.3 1.4V7.4a4.3 4.3 0 0 1-3.3-1.6Z" /></svg>;
  return null;
}

export default function Footer({
  settings,
  nav,
  services = [],
  legal = [],
}: {
  settings: SiteSettings;
  nav: NavItem[];
  services?: { slug: string; title: string }[];
  legal?: { label: string; href: string }[];
}) {
  const { brand, contact, footer, social } = settings;
  const year = new Date().getFullYear();
  // only confirmed details render; unconfigured actions are hidden
  const wa = whatsappLink(contact);
  const telHref = telLink(contact.phone);
  const heading = "t-label mb-4 text-gold md:mb-5";
  const link = "inline-flex min-h-9 items-center py-1 text-[0.875rem] leading-snug text-bone/80 sm:text-[0.95rem] underline-offset-4 transition-colors hover:text-bone focus-visible:text-bone focus-visible:underline lg:min-h-0 lg:py-1";
  return (
    <footer className="relative border-t hairline bg-ink">
      <div className="pad-x grid grid-cols-2 gap-x-6 gap-y-10 pb-12 pt-14 md:grid-cols-12 md:gap-y-12 md:py-24">
        {/* Brand */}
        <div className="col-span-2 md:col-span-4">
          <Logo name={brand.name} logoUrl={brand.logoAltUrl || brand.logoUrl} />
          <p className="mt-6 max-w-sm text-[1.05rem] font-light leading-snug text-bone/90 md:mt-8 md:text-xl">{brand.tagline}</p>
          <p className="t-label mt-4 text-gold">Established {brand.established}</p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-mist">{footer.description || brand.description}</p>
          {social.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-2" aria-label="Social media">
              {social.map((l) => (
                <li key={l.href}>
                  <a
                    href={l.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={l.label}
                    title={l.label}
                    className="inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-full border hairline px-3 text-xs text-mist transition-colors hover:border-gold/60 hover:text-gold focus-visible:border-gold/60 focus-visible:text-gold"
                  >
                    {SocialIcon({ href: l.href }) ?? <span>{l.label}</span>}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Quick links */}
        <nav className="col-span-1 md:col-span-2 md:col-start-6" aria-label="Quick links">
          <p className={heading}>Quick Links</p>
          <ul className="space-y-0.5 md:space-y-1">
            {nav.map((n) => (
              <li key={n.id || n.href}>
                <Link href={n.href} className={link} data-cursor="link">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Services */}
        {services.length > 0 && (
          <nav className="col-span-1 md:col-span-3" aria-label="Our services">
            <p className={heading}>Our Services</p>
            <ul className="space-y-0.5 md:space-y-1">
              {services.map((s) => (
                <li key={s.slug}>
                  <Link href={`/services#${s.slug}`} className={`${link} leading-snug`}>
                    {s.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {/* Admin-defined extra columns */}
        {footer.columns.map((col) => (
          <nav key={col.title} className="col-span-1 md:col-span-2" aria-label={col.title}>
            <p className={heading}>{col.title}</p>
            <ul className="space-y-0.5 md:space-y-1">
              {col.links.map((l) => (
                <li key={l.href + l.label}>
                  <Link href={l.href} className={link}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        {/* Contact */}
        <div className="col-span-2 md:col-span-3">
          <p className={heading}>Contact</p>
          <address className="not-italic">
            {contact.address && (
              <>
                {contact.addressLabel && <p className="t-label !text-[9px] text-mist">{contact.addressLabel}</p>}
                <p className="mt-1 max-w-xs text-sm leading-relaxed text-mist">{contact.address}</p>
              </>
            )}
            <ul className="mt-3 space-y-0.5 md:space-y-1">
              {telHref && (
                <li>
                  <a href={telHref} className={link}>
                    {contact.phone}
                  </a>
                </li>
              )}
              {contact.email && (
                <li>
                  <a href={`mailto:${contact.email}`} className={`${link} break-all`}>
                    {contact.email}
                  </a>
                  {contact.emailLabel && <span className="block text-[11px] text-mist">{contact.emailLabel}</span>}
                </li>
              )}
              {contact.hours && <li className="pt-1 text-sm text-mist">{contact.hours}</li>}
            </ul>
          </address>
          {(telHref || wa) && (
            <div className="mt-5 grid grid-cols-2 gap-2 sm:max-w-xs">
              {telHref && (
                <a href={telHref} className="inline-flex h-11 items-center justify-center border hairline text-xs uppercase tracking-[0.14em] text-bone transition-colors hover:border-gold/60 hover:text-gold">
                  Call
                </a>
              )}
              {wa && (
                <a
                  href={wa}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center justify-center border border-gold/50 text-xs uppercase tracking-[0.14em] text-gold transition-colors hover:bg-gold hover:text-ink"
                >
                  WhatsApp
                </a>
              )}
            </div>
          )}
          <Link href="/contact#enquiry" className="t-label mt-4 inline-flex min-h-11 items-center text-bone/80 hover:text-gold">
            Send an enquiry →
          </Link>
        </div>
      </div>

      {/* Bottom row: copyright + legal links + data credits */}
      <div className="pad-x border-t hairline py-6 text-xs text-mist">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-8">
          <p className="order-2 md:order-1">{footer.copyright.replace("{year}", String(year))}</p>
          <div className="order-1 md:order-2">
            <FooterLegal links={legal} />
          </div>
        </div>
        <p className="mt-4 max-w-4xl text-[11px] leading-relaxed text-mist/75">{SITE_DISCLAIMER}</p>
        <p className="mt-2 max-w-4xl text-[11px] leading-relaxed text-mist/75">
          Map data © OpenStreetMap contributors (ODbL). {IMAGE_CREDIT}. Elevation: AWS Terrain Tiles (SRTM, GMTED, ETOPO1).{" "}
          <Link href="/location-intelligence#sources" className="underline underline-offset-2 hover:text-bone">
            Sources
          </Link>
        </p>
      </div>
    </footer>
  );
}
