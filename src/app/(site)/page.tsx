import type { Metadata } from "next";
import SectionRenderer from "@/components/sections/SectionRenderer";
import { ChapterIndicator } from "@/components/home/HomeSections";
import { getExplorerItems, getPageSections, getProperties, getServices, getSeo, getSettings } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [seo, s] = await Promise.all([getSeo("page", ""), getSettings()]);
  return {
    ...pageMetadata({ title: s.brand.tagline, description: s.brand.description, path: "/", seo, brand: s.brand.name }),
    title: { absolute: seo?.title && seo.title !== s.brand.tagline ? seo.title : `${s.brand.name} — ${s.brand.tagline}` },
  };
}

export default async function HomePage() {
  const [sections, properties, services, explorerItems] = await Promise.all([getPageSections(""), getProperties(), getServices(), getExplorerItems()]);
  return (
    <>
      <SectionRenderer sections={sections ?? []} data={{ properties, services, explorerItems, isHome: true }} />
      <ChapterIndicator />
    </>
  );
}
