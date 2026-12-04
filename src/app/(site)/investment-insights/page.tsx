import type { Metadata } from "next";
import SectionRenderer from "@/components/sections/SectionRenderer";
import { getPageSections, getSeo, getSettings } from "@/lib/content";
import { defaultSeo } from "@/lib/content/defaults";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [seo, s] = await Promise.all([getSeo("page", "investment-insights"), getSettings()]);
  const d = defaultSeo["investment-insights"];
  return pageMetadata({ title: d.title, description: d.description, path: "/investment-insights", seo, brand: s.brand.name });
}

/** 05 — Investment Insights: due-diligence checklist, documentation and industrial guidance, overseas guidance. */
export default async function InvestmentInsightsPage() {
  const sections = (await getPageSections("investment-insights")) ?? [];
  return <SectionRenderer sections={sections} data={{ pageNumber: "05" }} />;
}
