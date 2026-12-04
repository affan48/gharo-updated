import type { ReactNode } from "react";
import type { Section, SectionType } from "@/lib/content/schema";
import type { LandProject, Property, Service } from "@/data/types";
import type { ExplorerItem } from "@/lib/explorer";
import HeroSection from "@/components/home/HeroSection";
import ConnectivitySection from "@/components/connectivity/ConnectivitySection";
import { FeaturedSection, FinalCTASection, LandExplorerSection, PerspectiveSection, PhilosophySection, ServicesSection, WhyGharoSection } from "@/components/home/HomeSections";
import { ApproachSequence } from "@/components/about/AboutSections";
import PolicyDocument, { type PolicyContext } from "./PolicyDocument";
import { CtaBlock, ImageTextBlock, PageHeroBlock, RegionBlock, RichTextBlock, StatementBlock } from "./Blocks";
import { CardsBlock, ChecklistBlock, DocumentationSection, OverseasSection, ProjectsBlock } from "./FinalSections";

export interface RenderData {
  properties?: Property[];
  services?: Service[];
  landProject?: LandProject | null;
  /** homepage Interactive Land Explorer (published properties with map visibility ON) */
  explorerItems?: ExplorerItem[];
  pageNumber?: string;
  /** page-specific dynamic modules (listing grids, map, form, service chapters) */
  slots?: Partial<Record<SectionType, ReactNode>>;
  heroChildren?: ReactNode;
  isHome?: boolean;
  /** contact block + related legal links for policy sections */
  policy?: PolicyContext;
}

/**
 * Renders schema-validated sections in their published order. Unknown/broken types are skipped, never fatal.
 * On the homepage each section's chapter number ("01", "02" …) follows its saved position, so adding, hiding or
 * reordering sections in the Sections Manager keeps the numbering consistent.
 */
export default function SectionRenderer({ sections, data }: { sections: Section[]; data: RenderData }) {
  return (
    <>
      {sections.map((s, i) => {
        const c = s.content;
        const n = data.isHome ? String(i + 1).padStart(2, "0") : undefined;
        switch (s.type) {
          case "hero":
            return <HeroSection key={s.id} content={c} total={String(sections.length).padStart(2, "0")} />;
          case "intro":
            return <PerspectiveSection key={s.id} content={c} n={n} />;
          case "connectivity":
            return <ConnectivitySection key={s.id} content={c} n={n} />;
          case "why":
            return <WhyGharoSection key={s.id} content={c} n={n} />;
          case "featured":
            return <FeaturedSection key={s.id} content={c} properties={data.properties ?? []} n={n} />;
          case "landExplorer":
            return data.explorerItems ? <LandExplorerSection key={s.id} content={c} items={data.explorerItems} n={n} /> : null;
          case "services":
            return <ServicesSection key={s.id} content={c} services={data.services ?? []} n={n} />;
          case "philosophy":
            return <PhilosophySection key={s.id} content={c} n={n} />;
          case "documentation":
            return <DocumentationSection key={s.id} content={c} n={n} />;
          case "overseas":
            return <OverseasSection key={s.id} content={c} n={n} />;
          case "cards":
            return <CardsBlock key={s.id} content={c} />;
          case "checklist":
            return <ChecklistBlock key={s.id} content={c} />;
          case "projects":
            return <ProjectsBlock key={s.id} content={c} />;
          case "cta":
            return data.isHome ? <FinalCTASection key={s.id} content={c} n={n} /> : <CtaBlock key={s.id} content={c} />;
          case "pageHero":
            return (
              <PageHeroBlock key={s.id} content={c} n={data.pageNumber}>
                {data.heroChildren}
              </PageHeroBlock>
            );
          case "richText":
            return <RichTextBlock key={s.id} content={c} />;
          case "imageText":
            return <ImageTextBlock key={s.id} content={c} />;
          case "statement":
            return <StatementBlock key={s.id} content={c} />;
          case "approach":
            return <ApproachSequence key={s.id} content={c} />;
          case "region":
            return <RegionBlock key={s.id} content={c} />;
          case "policy":
            return <PolicyDocument key={s.id} content={c} ctx={data.policy} />;
          case "listing":
          case "mapEmbed":
          case "contactForm":
          case "serviceChapters":
            return data.slots?.[s.type] ? <div key={s.id}>{data.slots[s.type]}</div> : null;
          default:
            return null;
        }
      })}
    </>
  );
}
