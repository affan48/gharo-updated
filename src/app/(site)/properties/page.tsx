import type { PropertyFull } from "@/lib/content/mappers";
import type { Metadata } from "next";
import SectionRenderer from "@/components/sections/SectionRenderer";
import PropertyBrowser from "@/components/properties/PropertyBrowser";
import { getPageSections, getProperties, getSeo, getSettings } from "@/lib/content";
import { defaultSeo } from "@/lib/content/defaults";
import { pageMetadata } from "@/lib/seo";
import type { PropertyCategory } from "@/data/types";

export async function generateMetadata(): Promise<Metadata> {
  const [seo, s] = await Promise.all([getSeo("page", "properties"), getSettings()]);
  return pageMetadata({ title: defaultSeo.properties.title, description: defaultSeo.properties.description, path: "/properties", seo, brand: s.brand.name });
}

const CATS: PropertyCategory[] = ["industrial", "commercial", "residential", "agricultural", "investment"];

export default async function PropertiesPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const [{ category }, sections, all] = await Promise.all([searchParams, getPageSections("properties"), getProperties()]);
  // Admin → property → Map & Location → "Show on the Properties page"
  const properties = (all as PropertyFull[]).filter((p) => p.map?.listings !== false);
  const listing = sections?.find((s) => s.type === "listing")?.content;
  const anyDemo = properties.some((p) => p.isDemo);
  return (
    <SectionRenderer
      sections={sections ?? []}
      data={{
        pageNumber: "03",
        slots: {
          listing: (
            <section className="pad-x pb-24 md:pb-28" aria-label="Property listings">
              {anyDemo && listing?.supporting && <p className="mb-6 max-w-2xl text-sm text-mist">{listing.supporting}</p>}
              <PropertyBrowser items={properties} initialCategory={CATS.find((c) => c === category)} />
            </section>
          ),
        },
      }}
    />
  );
}
