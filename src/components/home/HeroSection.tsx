"use client";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { assets } from "@/lib/assets";
import { useIsMobile, useReducedMotion } from "@/lib/hooks";
import { RevealText, Reveal } from "@/components/ui/Reveal";
import MagneticButton from "@/components/ui/MagneticButton";
import { formatCoord } from "@/lib/geo";
import { headlineLines, type SectionContent } from "@/lib/content/schema";
import { usePinnedScale, usePrimaryLocation } from "@/components/layout/SiteData";
import ErrorBoundary from "@/components/ui/ErrorBoundary";

const HeroTerrain = dynamic(() => import("@/components/three/HeroTerrain"), { ssr: false });

function StillImage({ c, priority = true }: { c: SectionContent; priority?: boolean }) {
  const desktop = c.desktopImage || c.backgroundImage || "/images/aerial/gharo.webp";
  const mobile = c.mobileImage || desktop;
  return (
    <div className="absolute inset-0">
      <Image src={mobile} alt={c.imageAlt} fill preload={priority} loading="eager" sizes="(max-width: 767px) 100vw, 1px" className="object-cover md:hidden" />
      <Image src={desktop} alt={c.imageAlt} fill preload={priority} loading="eager" sizes="(min-width: 768px) 100vw, 1px" className="hidden object-cover md:block" />
    </div>
  );
}

export default function HeroSection({ content: c, total = "09" }: { content: SectionContent; total?: string }) {
  const reduced = useReducedMotion();
  const mobile = useIsMobile();
  const scale = usePinnedScale(mobile);
  const gharo = usePrimaryLocation();
  const section = useRef<HTMLElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const mode = c.heroMode;
  const lines = headlineLines(c);
  const muted = c.mutedFrom;

  // Only the 3D mode is a preloader dependency (above-the-fold WebGL).
  useEffect(() => {
    if (mode === "3d") assets.register("hero");
    return () => assets.resolve("hero");
  }, [mode]);

  useGSAP(
    () => {
      if (!section.current) return;
      const st = ScrollTrigger.create({
        trigger: section.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (s) => (progress.current = s.progress),
      });
      if (!reduced && copy.current) {
        gsap.to(copy.current, {
          yPercent: -14,
          opacity: 0,
          ease: "none",
          scrollTrigger: { trigger: section.current, start: "30% top", end: "70% top", scrub: 0.4 },
        });
      }
      return () => st.kill();
    },
    { scope: section, dependencies: [reduced] }
  );

  const pinned = mode === "3d" && !reduced;
  const height = pinned ? `${Math.round(100 + 110 * scale)}svh` : "100svh";

  return (
    <section ref={section} className="relative" style={{ height }} data-chapter="01" data-chapter-title="The Arrival" data-chapter-hide aria-label="The Arrival">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div className="absolute inset-0">
          <StillImage c={c} />
          {mode === "3d" && (
            <ErrorBoundary fallback={null}>
              <HeroTerrain progress={progress} reduced={reduced} fallback={<StillImage c={c} />} />
            </ErrorBoundary>
          )}
          {mode === "video" && c.video && !reduced && (
            <video
              className="absolute inset-0 h-full w-full object-cover"
              src={c.video}
              poster={c.thumbnail || c.backgroundImage || undefined}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              aria-hidden
            />
          )}
        </div>
        {/* legibility gradient, intensity editable from the admin */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `linear-gradient(180deg, rgba(7,19,33,${0.55 * c.overlayOpacity * 1.6}) 0%, rgba(7,19,33,0) 32%, rgba(7,19,33,0) 48%, rgba(7,19,33,${Math.min(0.95, 0.9 * c.overlayOpacity * 1.6)}) 100%)`,
          }}
        />
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-[70%] md:w-[55%]"
          style={{ background: `linear-gradient(90deg, rgba(7,19,33,${0.5 * c.overlayOpacity}) 0%, rgba(7,19,33,0) 100%)` }}
        />

        <div ref={copy} className="pad-x pointer-events-none absolute inset-x-0 bottom-[max(13svh,96px)] md:bottom-[14svh]">
          <p className="t-label mb-4 flex items-center gap-3 text-bone/80 md:mb-6">
            <span className="gold-dot" />
            {c.eyebrow && <span>{c.eyebrow}</span>}
            {gharo && <span className="hidden text-bone/60 md:inline">— {formatCoord(gharo.lng, gharo.lat)}</span>}
          </p>
          <RevealText
            as="h1"
            waitForIntro
            stagger={0.12}
            className="t-hero-banner max-w-[13ch] uppercase [text-shadow:0_2px_30px_rgba(7,19,33,0.35)]"
            lines={lines.map((l, i) => (i >= muted ? <span key={i} className="text-bone/60">{l}</span> : l))}
          />
          <div className="mt-6 flex flex-col gap-5 md:mt-9 md:flex-row md:items-center md:gap-12">
            {c.subheadline && (
              <Reveal delay={0.5} className="max-w-md text-sm text-bone/80 md:text-base">
                <p>{c.subheadline}</p>
              </Reveal>
            )}
            {(c.ctaLabel || c.cta2Label) && (
              <Reveal delay={0.7} className="pointer-events-auto flex flex-wrap items-center gap-3">
                {c.ctaLabel && (
                  <MagneticButton href={c.ctaHref || "/properties"} size={mobile ? "md" : "lg"}>
                    {c.ctaLabel}
                  </MagneticButton>
                )}
                {c.cta2Label && (
                  <MagneticButton href={c.cta2Href || "/contact"} variant="outline" size={mobile ? "md" : "lg"}>
                    {c.cta2Label}
                  </MagneticButton>
                )}
              </Reveal>
            )}
          </div>
        </div>

        <div className="pad-x pointer-events-none absolute inset-x-0 bottom-5 flex items-end justify-between">
          <div className="flex items-center gap-4">
            <span className="relative block h-10 w-px overflow-hidden bg-line md:h-12">
              <span className="absolute inset-x-0 top-0 h-1/2 animate-[gp-scroll_2.4s_cubic-bezier(.65,0,.35,1)_infinite] bg-gold" />
            </span>
            <span className="t-label text-bone/70">Scroll to descend</span>
          </div>
          <span className="t-coord text-bone/70">
            <span className="text-bone">01</span> / {total}
          </span>
        </div>
        {mode === "3d" && (
          <p className="pad-x pointer-events-none absolute right-0 top-[calc(var(--nav-h)+8px)] hidden text-[9px] text-bone/45 md:block">
            Terrain: Sentinel-2 cloudless 2016 © EOX (CC BY 4.0) · elevation AWS Terrain Tiles · N-5 © OpenStreetMap
          </p>
        )}
      </div>
      <style>{`@keyframes gp-scroll{0%{transform:translateY(-100%)}100%{transform:translateY(200%)}}`}</style>
    </section>
  );
}
