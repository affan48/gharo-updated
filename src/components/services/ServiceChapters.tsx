"use client";
import Image from "next/image";
import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import MagneticButton from "@/components/ui/MagneticButton";
import { SectionVideo } from "@/components/sections/FinalSections";
import type { Service } from "@/data/types";

/** Five full-height chapters that pin and stack; each reveals its own geography and line work. */
export default function ServiceChapters({ services }: { services: Service[] }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>("[data-svc]").forEach((el, i, all) => {
          const img = el.querySelector("[data-img]");
          const lines = el.querySelectorAll("[data-line]");
          const copy = el.querySelectorAll("[data-copy]");
          const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 75%", end: "top 15%", scrub: 0.6 } });
          tl.fromTo(img, { scale: 1.25, opacity: 0.2 }, { scale: 1.05, opacity: 0.55, ease: "none" }, 0)
            .fromTo(lines, { strokeDashoffset: 1 }, { strokeDashoffset: 0, stagger: 0.05, ease: "none" }, 0)
            .fromTo(copy, { y: 60, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, ease: "power2.out" }, 0.1);
          // previous chapter recedes as the next arrives
          if (i < all.length - 1) {
            gsap.to(el.querySelector("[data-inner]"), {
              scale: 0.94,
              opacity: 0.35,
              ease: "none",
              scrollTrigger: { trigger: all[i + 1], start: "top bottom", end: "top top", scrub: true },
            });
          }
        });
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [services.length] }
  );

  return (
    <div ref={root}>
      {services.map((s, i) => (
        <section
          key={s.slug}
          id={s.slug}
          data-svc
          className="sticky top-0 h-[100svh] scroll-mt-0 overflow-hidden bg-ink"
          style={{ zIndex: i + 1 }}
          aria-labelledby={`${s.slug}-h`}
        >
          <div data-inner className="relative h-full w-full origin-top">
            <div data-img className="absolute inset-0">
              <Image src={s.image} alt="" fill sizes="100vw" className="object-cover" />
            </div>
            <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/80 to-ink/30" />
            <svg className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden>
              {[18, 42, 66, 90].map((x) => (
                <line key={x} data-line x1={x} y1="0" x2={x} y2="100" stroke="rgba(255,255,255,0.08)" strokeWidth="0.1" pathLength={1} strokeDasharray="1" />
              ))}
              <line data-line x1="0" y1="72" x2="100" y2="72" stroke="#B9A17C" strokeOpacity="0.4" strokeWidth="0.12" pathLength={1} strokeDasharray="1" />
              <circle data-line cx={66} cy={72} r="6" fill="none" stroke="#B9A17C" strokeOpacity="0.35" strokeWidth="0.12" pathLength={1} strokeDasharray="1" />
            </svg>
            <span
              aria-hidden
              className="pointer-events-none absolute right-[3vw] top-[8vh] font-display text-[42vw] font-extralight leading-none tracking-[-0.07em] text-bone/[0.05] md:text-[30vw]"
            >
              {s.number}
            </span>
            <div className="pad-x relative flex h-full flex-col justify-end pb-[12vh]">
              <p data-copy className="t-coord text-gold">
                {s.number} / {String(services.length).padStart(2, "0")}
              </p>
              <h2 id={`${s.slug}-h`} data-copy className="t-section mt-5 max-w-4xl">
                {s.title}
              </h2>
              <div className="mt-6 grid max-w-5xl gap-6 md:mt-8 md:grid-cols-2 md:gap-8">
                <div data-copy>
                  <p className="t-sub text-bone/85">{s.short}</p>
                  <p className="mt-4 hidden text-mist sm:block">{s.description}</p>
                </div>
                <div data-copy className="flex flex-col justify-between gap-8">
                  <ul className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                    {s.points.map((p) => (
                      <li key={p} className="flex gap-3 border-t hairline pt-3">
                        <span className="text-gold">—</span>
                        {p}
                      </li>
                    ))}
                  </ul>
                  <MagneticButton href={s.ctaHref || `/contact?type=general-consultation&service=${s.slug}#enquiry`} variant="outline" className="self-start">
                    {s.ctaLabel || "Enquire about this service"}
                  </MagneticButton>
                  {s.videoUrl && (
                    <SectionVideo
                      c={{ showVideo: true, video: s.videoUrl, thumbnail: s.videoPoster ?? "", videoTitle: s.title, videoCaption: s.videoCaption ?? "" }}
                      className="hidden max-w-sm md:block"
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}
