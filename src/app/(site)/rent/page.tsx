import type { Metadata } from "next";
import SectionRenderer from "@/components/sections/SectionRenderer";
import RentalBrowser from "@/components/rent/RentalBrowser";
import { getPageSections, getRentals, getSeo, getSettings } from "@/lib/content";
import { defaultSeo } from "@/lib/content/defaults";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [seo, s] = await Promise.all([getSeo("page", "rent"), getSettings()]);
  return pageMetadata({ title: defaultSeo.rent.title, description: defaultSeo.rent.description, path: "/rent", seo, brand: s.brand.name });
}

export default async function RentPage() {
  const [sections, rentals] = await Promise.all([getPageSections("rent"), getRentals()]);
  const listing = sections?.find((s) => s.type === "listing")?.content;
  return (
    <SectionRenderer
      sections={sections ?? []}
      data={{
        pageNumber: undefined, // secondary route — not one of the seven primary pages
        slots: {
          listing: (
            <section className="pad-x pb-20 md:pb-24" aria-label="Rental listings">
              {rentals.some((r) => r.isDemo) && listing?.supporting && <p className="mb-6 max-w-2xl text-sm text-mist">{listing.supporting}</p>}
              <RentalBrowser items={rentals} />
            </section>
          ),
        },
      }}
    />
  );
}
