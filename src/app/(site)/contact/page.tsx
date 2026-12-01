import type { Metadata } from "next";
import EnquiryForm from "@/components/contact/EnquiryForm";
import ContactMap from "@/components/gmap/ContactMap";
import { Eyebrow, Reveal, RevealText } from "@/components/ui/Reveal";
import { getPageSections, getProperties, getRentals, getSeo, getSettings, pick } from "@/lib/content";
import { defaultSeo } from "@/lib/content/defaults";
import { headlineLines } from "@/lib/content/schema";
import { INQUIRY_TYPES, type InquiryType } from "@/lib/enquiry";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [seo, s] = await Promise.all([getSeo("page", "contact"), getSettings()]);
  return pageMetadata({ title: defaultSeo.contact.title, description: defaultSeo.contact.description, path: "/contact", seo, brand: s.brand.name });
}

type SP = Promise<{ type?: string; property?: string; service?: string; plot?: string }>;
const tel = (p: string) => `tel:${p.replace(/[^+0-9]/g, "")}`;

export default async function ContactPage({ searchParams }: { searchParams: SP }) {
  const [sp, settings, sections, properties, rentals] = await Promise.all([searchParams, getSettings(), getPageSections("contact"), getProperties(), getRentals()]);
  const hero = pick(sections, "hero")?.content;
  const type = INQUIRY_TYPES.find((t) => t.value === sp.type)?.value as InquiryType | undefined;
  const property = typeof sp.property === "string" ? sp.property.slice(0, 120) : undefined;
  const service = typeof sp.service === "string" ? sp.service.replace(/[^a-z-]/g, "").slice(0, 60) : undefined;
  const plot = typeof sp.plot === "string" ? sp.plot.replace(/[^A-Za-z0-9-]/g, "").slice(0, 20) : undefined;
  const lines = hero ? headlineLines(hero) : ["Let's Explore", "What's Next."];
  const muted = hero?.mutedFrom ?? 1;
  const c = settings.contact;
  const wa = `https://wa.me/${c.whatsapp}?text=${encodeURIComponent(`Hello ${settings.brand.name}, I would like to enquire about`)}`;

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
              <div>
                <p className="t-label text-gold">WhatsApp</p>
                <a href={wa} target="_blank" rel="noopener noreferrer" className="t-sub mt-2 block hover:text-gold">
                  Message us →
                </a>
              </div>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div>
                  <p className="t-label text-gold">Phone</p>
                  <a href={tel(c.phone)} className="mt-2 block hover:text-gold">
                    {c.phone}
                  </a>
                </div>
                <div>
                  <p className="t-label text-gold">Email</p>
                  <a href={`mailto:${c.email}`} className="mt-2 block break-all hover:text-gold">
                    {c.email}
                  </a>
                </div>
                <div className="sm:col-span-2">
                  <p className="t-label text-gold">Office</p>
                  <p className="mt-2 text-mist">{c.address}</p>
                  <p className="mt-1 text-sm text-mist">{c.hours}</p>
                </div>
              </div>
              {c.isPlaceholder && <p className="border-l border-gold/60 pl-4 text-xs text-mist">Contact details are placeholders until official information is supplied (Admin → Global Settings).</p>}
            </Reveal>
          </div>
          <div className="col-span-12 lg:col-span-6 lg:col-start-7 lg:pt-28">
            <EnquiryForm
              initialType={type}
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
      <section className="pad-x pb-20 md:pb-24" aria-label="Office location map">
        <ContactMap />
      </section>
    </>
  );
}
