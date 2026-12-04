import type { Metadata } from "next";
import SectionRenderer from "@/components/sections/SectionRenderer";
import { getPageSections, getSeo, getSettings } from "@/lib/content";
import { defaultSeo } from "@/lib/content/defaults";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [seo, s] = await Promise.all([getSeo("page", "why-gharo"), getSettings()]);
  const d = defaultSeo["why-gharo"];
  return pageMetadata({ title: d.title, description: d.description, path: "/why-gharo", seo, brand: s.brand.name });
}

/** 02 — Why Gharo? Regional context, verified developments and land-category guidance (Sections Manager → Why Gharo?). */
export default async function WhyGharoPage() {
  const sections = (await getPageSections("why-gharo")) ?? [];
  return <SectionRenderer sections={sections} data={{ pageNumber: "02" }} />;
}
