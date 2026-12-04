"use client";
import Image from "next/image";
import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { Eyebrow, ImageReveal, Reveal, RevealText } from "@/components/ui/Reveal";
import MagneticButton from "@/components/ui/MagneticButton";
import MiniCorridor from "@/components/ui/MiniCorridor";
import { ContourField } from "@/components/about/AboutSections";
import { headlineLines, type SectionContent } from "@/lib/content/schema";

const lineNodes = (c: SectionContent) => headlineLines(c).map((l, i) => (i >= c.mutedFrom ? <span key={i} className="text-bone/50">{l}</span> : l));
const alignCls = (c: SectionContent) => (c.align === "center" ? "text-center mx-auto" : c.align === "right" ? "text-right ml-auto" : "");

/** Inner-page hero. With a background image it becomes a full-height layered-parallax hero. */
export function PageHeroBlock({ content: c, n, children }: { content: SectionContent; n?: string; children?: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const lines = lineNodes(c);
  useGSAP(
    () => {
      if (!c.backgroundImage || !document.documentElement.classList.contains("motion-ok")) return;
      ref.current?.querySelectorAll<HTMLElement>("[data-depth]").forEach((el) => {
        gsap.to(el, { yPercent: Number(el.dataset.depth) * 30, ease: "none", scrollTrigger: { trigger: ref.current, start: "top top", end: "bottom top", scrub: 0.5 } });
      });
    },
    { scope: ref }
  );
  if (c.backgroundImage) {
    return (
      <section ref={ref} className="relative flex min-h-[88svh] items-end overflow-hidden pb-[12vh] md:min-h-[100svh]" style={c.backgroundColor ? { background: c.backgroundColor } : undefined}>
        <div className="absolute inset-0 overflow-hidden" aria-hidden>
          <div data-depth="0.6" className="absolute inset-[-10%]">
            <Image src={c.mobileImage || c.backgroundImage} alt="" fill preload loading="eager" sizes="(max-width: 767px) 100vw, 1px" className="object-cover md:hidden" style={{ opacity: 1 - c.overlayOpacity * 0.7 }} />
            <Image src={c.desktopImage || c.backgroundImage} alt="" fill preload loading="eager" sizes="(min-width: 768px) 100vw, 1px" className="hidden object-cover md:block" style={{ opacity: 1 - c.overlayOpacity * 0.7 }} />
          </div>
          <svg data-depth="0.25" viewBox="0 0 1600 600" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[45%] w-full">
            <path d="M0,480 C260,410 420,440 640,400 C860,360 1080,430 1280,395 C1420,372 1520,388 1600,380 L1600,600 L0,600Z" fill="#071321" stroke="#B9A17C" strokeOpacity="0.35" vectorEffect="non-scaling-stroke" />
          </svg>
          <div className="absolute inset-0 bg-gradient-to-b from-ink/70 via-transparent to-ink" />
        </div>
        <div className="pad-x relative">
          <Eyebrow n={n}>{c.eyebrow}</Eyebrow>
          <RevealText as="h1" waitForIntro className="t-hero mt-8 md:mt-10" stagger={0.13} lines={lines} />
          {c.description && <p className="mt-6 max-w-lg text-mist">{c.description}</p>}
          {c.ctaLabel && (
            <MagneticButton href={c.ctaHref || "/contact"} variant="outline" className="mt-8">
              {c.ctaLabel}
            </MagneticButton>
          )}
        </div>
      </section>
    );
  }
  return (
    <section className="relative overflow-hidden pb-14 pt-[calc(var(--nav-h)+9vh)] md:pb-24 md:pt-[calc(var(--nav-h)+12vh)]">
      <div className="arch-grid pointer-events-none absolute inset-0 opacity-40" />
      <div className="pad-x relative grid grid-cols-12 gap-y-8 md:gap-y-10">
        <div className="col-span-12 lg:col-span-9">
          <Eyebrow n={n}>{c.eyebrow}</Eyebrow>
          <RevealText as="h1" waitForIntro className="t-hero mt-8 md:mt-10" stagger={0.12} lines={lines} />
        </div>
        <div className="col-span-12 flex flex-col justify-end gap-6 lg:col-span-3">
          {c.supporting && <p className="t-coord text-mist">{c.supporting}</p>}
          {c.description && (
            <Reveal delay={0.4}>
              <p className="text-mist">{c.description}</p>
            </Reveal>
          )}
          {c.ctaLabel && (
            <Reveal delay={0.5}>
              <MagneticButton href={c.ctaHref || "/contact"} variant="outline">
                {c.ctaLabel}
              </MagneticButton>
            </Reveal>
          )}
          {children}
        </div>
        {c.image && <ImageReveal src={c.image} alt={c.imageAlt} priority className="col-span-12 mt-4 aspect-[16/10] md:mt-6 md:aspect-[16/7]" sizes="100vw" />}
      </div>
    </section>
  );
}

export function RichTextBlock({ content: c }: { content: SectionContent }) {
  return (
    <section className="pad-x py-section grid grid-cols-12 gap-y-10" style={c.backgroundColor ? { background: c.backgroundColor } : undefined}>
      <div className="col-span-12 md:col-span-4">{c.eyebrow && <Eyebrow>{c.eyebrow}</Eyebrow>}</div>
      <div className={`col-span-12 md:col-span-8 ${alignCls(c)}`}>
        {headlineLines(c).length > 0 && <RevealText as="h2" className="t-section mb-8" lines={lineNodes(c)} />}
        {c.subheadline && (
          <Reveal>
            <p className="t-sub max-w-3xl">{c.subheadline}</p>
          </Reveal>
        )}
        {c.description && (
          <Reveal delay={0.1}>
            <div className="mt-8 max-w-xl space-y-4 text-mist">
              {c.description.split(/\n{2,}/).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </Reveal>
        )}
        {c.ctaLabel && (
          <MagneticButton href={c.ctaHref || "/contact"} variant="outline" className="mt-8">
            {c.ctaLabel}
          </MagneticButton>
        )}
      </div>
    </section>
  );
}

export function ImageTextBlock({ content: c }: { content: SectionContent }) {
  const flip = c.align === "right";
  return (
    <section className="pad-x py-section grid grid-cols-12 items-end gap-y-10 border-t hairline">
      <div className={`col-span-12 md:col-span-6 ${flip ? "md:order-2 md:col-start-7" : ""}`}>
        {c.eyebrow && <Eyebrow>{c.eyebrow}</Eyebrow>}
        <RevealText as="h2" className="t-section mt-6 md:mt-8" lines={lineNodes(c)} />
        {c.description && <p className="mt-6 max-w-md text-mist">{c.description}</p>}
        {c.ctaLabel && (
          <MagneticButton href={c.ctaHref || "/contact"} className="mt-8">
            {c.ctaLabel}
          </MagneticButton>
        )}
      </div>
      {c.image && <ImageReveal src={c.image} alt={c.imageAlt} className={`col-span-12 aspect-[4/3] md:col-span-5 ${flip ? "md:order-1" : "md:col-start-8"}`} sizes="(min-width: 768px) 40vw, 100vw" />}
    </section>
  );
}

export function StatementBlock({ content: c }: { content: SectionContent }) {
  return (
    <section className="pad-x py-section grid grid-cols-12 gap-6 border-t hairline">
      {c.items.slice(0, 2).map((it, i) => (
        <div key={i} className={`col-span-12 md:col-span-6 ${i === 1 ? "mt-8 md:mt-40" : ""}`}>
          <p className="t-label text-gold">{it.title}</p>
          <RevealText as="h2" className="t-sub mt-5 max-w-xl md:mt-6" lines={[it.text]} />
        </div>
      ))}
      {c.image && <ImageReveal src={c.image} alt={c.imageAlt} className="col-span-12 mt-10 aspect-[16/10] md:mt-16 md:aspect-[21/9]" />}
    </section>
  );
}

export function RegionBlock({ content: c }: { content: SectionContent }) {
  return (
    <section className="py-section relative overflow-hidden" aria-label={c.eyebrow}>
      <ContourField className="pointer-events-none absolute left-1/2 top-1/2 h-[140%] w-[140%] -translate-x-1/2 -translate-y-1/2 opacity-60" />
      <div className="pad-x relative grid grid-cols-12 gap-y-10">
        <div className="col-span-12 lg:col-span-5">
          <Eyebrow>{c.eyebrow}</Eyebrow>
          <RevealText as="h2" className="t-section mt-6 md:mt-8" lines={lineNodes(c)} />
          {c.description && (
            <Reveal>
              <p className="mt-6 max-w-md text-mist md:mt-8">{c.description}</p>
            </Reveal>
          )}
        </div>
        <Reveal className="col-span-12 lg:col-span-7">
          <MiniCorridor highlight={["gharo", "dhabeji", "thatta", "port-qasim"]} zonesOf={["industrial", "port", "wind"]} className="w-full" />
          <p className="t-coord mt-3 text-mist">Geometry: OpenStreetMap (ODbL) · Web Mercator</p>
        </Reveal>
      </div>
    </section>
  );
}

export function CtaBlock({ content: c }: { content: SectionContent }) {
  return (
    <section className={`pad-x py-section relative z-10 border-t hairline bg-ink ${c.align === "center" ? "text-center" : ""}`} style={c.backgroundColor ? { background: c.backgroundColor } : undefined}>
      {c.eyebrow && <Eyebrow className={c.align === "center" ? "justify-center" : ""}>{c.eyebrow}</Eyebrow>}
      <RevealText as="h2" className={`t-section mt-6 md:mt-8 ${c.align === "center" ? "mx-auto" : ""}`} lines={lineNodes(c)} />
      {c.subheadline && <p className={`mt-6 max-w-md text-mist ${c.align === "center" ? "mx-auto" : ""}`}>{c.subheadline}</p>}
      <div className={`mt-10 flex flex-col gap-3 sm:flex-row sm:gap-4 ${c.align === "center" ? "items-center justify-center" : ""}`}>
        {c.ctaLabel && (
          <MagneticButton href={c.ctaHref || "/contact"} size="lg">
            {c.ctaLabel}
          </MagneticButton>
        )}
        {c.cta2Label && (
          <MagneticButton href={c.cta2Href || "/contact"} variant="outline" size="lg">
            {c.cta2Label}
          </MagneticButton>
        )}
      </div>
    </section>
  );
}
