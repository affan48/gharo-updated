import type { Metadata } from "next";
import EnquiryForm from "@/components/contact/EnquiryForm";
import ContactMap from "@/components/gmap/ContactMap";
import { Eyebrow, Reveal, RevealText } from "@/components/ui/Reveal";
import { getPageSections, getProperties, getRentals, getSeo, getSettings, pick } from "@/lib/content";
import { defaultSeo } from "@/lib/content/defaults";
import { headlineLines } from "@/lib/content/schema";
import { INQUIRY_TYPES, OVERSEAS_PURPOSES, type InquiryType, type OverseasPurpose } from "@/lib/enquiry";
import { officeDirectionsLink, telLink, whatsappLink } from "@/lib/contact";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [seo, s] = await Promise.all([getSeo("page", "contact"), getSettings()]);
  return pageMetadata({ title: defaultSeo.contact.title, description: defaultSeo.contact.description, path: "/contact", seo, brand: s.brand.name });
}

type SP = Promise<{ type?: string; property?: string; service?: string; plot?: string; purpose?: string }>;

export default async function ContactPage({ searchParams }: { searchParams: SP }) {
  const [sp, settings, sections, properties, rentals] = await Promise.all([searchParams, getSettings(), getPageSections("contact"), getProperties(), getRentals()]);
  const hero = pick(sections, "hero")?.content;
  const type = INQUIRY_TYPES.find((t) => t.value === sp.type)?.value as InquiryType | undefined;
  const purpose = OVERSEAS_PURPOSES.find((p) => p.value === sp.purpose)?.value as OverseasPurpose | undefined;
  const property = typeof sp.property === "string" ? sp.property.slice(0, 120) : undefined;
  const service = typeof sp.service === "string" ? sp.service.replace(/[^a-z-]/g, "").slice(0, 60) : undefined;
  const plot = typeof sp.plot === "string" ? sp.plot.replace(/[^A-Za-z0-9-]/g, "").slice(0, 20) : undefined;
  const lines = hero ? headlineLines(hero) : ["Let's Discuss Your", "Next Opportunity."];
  const muted = hero?.mutedFrom ?? 1;
  const c = settings.contact;
  // only confirmed details are shown; unconfigured actions are hidden (the enquiry form always works)
  const wa = whatsappLink(c);
  const tel = telLink(c.phone);
  const directions = officeDirectionsLink(c);

  return (
    <>
      <section className="relative overflow-hidden pb-14 pt-[calc(var(--nav-h)+9vh)] md:pb-16 md:pt-[calc(var(--nav-h)+12vh)]">
        <div className="arch-grid pointer-events-none absolute inset-0 opacity-40" />
        <div className="pad-x relative grid grid-cols-12 gap-y-14">
          <div className="col-span-12 lg:col-span-5">
            <Eyebrow n="07">{hero?.eyebrow || "Contact"}</Eyebrow>
            <RevealText as="h1" waitForIntro className="t-hero mt-8 md:mt-10" lines={lines.map((l, i) => (i >= muted ? <span key={i} className="text-bone/50">{l}</span> : l))} />
            {hero?.description && <p className="mt-6 max-w-md text-mist">{hero.description}</p>}
            <Reveal className="mt-10 space-y-8 md:mt-12" delay={0.3}>
              {wa && (
                <div>
                  <p className="t-label text-gold">WhatsApp</p>
                  <a href={wa} target="_blank" rel="noopener noreferrer" className="t-sub mt-2 block hover:text-gold">
                    Message us →
                  </a>
                </div>
              )}
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {tel && (
                  <div>
                    <p className="t-label text-gold">Phone</p>
                    <a href={tel} className="mt-2 block hover:text-gold">
                      {c.phone}
                    </a>
                  </div>
                )}
                {c.email && (
                  <div className={tel ? "" : "sm:col-span-2"}>
                    <p className="t-label text-gold">Email</p>
                    <a href={`mailto:${c.email}`} className="mt-2 block break-all hover:text-gold" data-business-email>
                      {c.email}
                    </a>
                    {c.emailLabel && <p className="mt-1 text-xs text-mist">{c.emailLabel}</p>}
                  </div>
                )}
                {c.address && (
                  <div className="sm:col-span-2">
                    <p className="t-label text-gold">{c.addressLabel || "Office"}</p>
                    <address className="mt-2 not-italic text-mist" data-office-address>
                      {c.address}
                    </address>
                    {c.hours && <p className="mt-1 text-sm text-mist">{c.hours}</p>}
                    {directions && (
                      <a href={directions} target="_blank" rel="noopener noreferrer" className="t-label mt-3 inline-block text-bone hover:text-gold">
                        Get directions →
                      </a>
                    )}
                  </div>
                )}
              </div>
            </Reveal>
          </div>
          <div id="enquiry" className="col-span-12 scroll-mt-28 lg:col-span-6 lg:col-start-7 lg:pt-28">
            <EnquiryForm
              initialType={type}
              initialPurpose={purpose}
              initialProperty={property}
              service={service}
              plot={plot}
              properties={properties.map((p) => ({ slug: p.slug, label: `${p.title} — ${p.locality}`, demo: p.isDemo }))}
              rentals={rentals.map((r) => ({ slug: r.slug, label: `${r.title} — ${r.locality}`, demo: r.isDemo }))}
              whatsapp={wa}
              phone={c.phone}
              email={c.email}
            />
          </div>
        </div>
      </section>
      <section className="pad-x pb-20 md:pb-24" aria-label="Office location">
        <ContactMap />
      </section>
    </>
  );
}
