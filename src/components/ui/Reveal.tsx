"use client";
import Image from "next/image";
import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { intro } from "@/lib/assets";

const motionOk = () => typeof document !== "undefined" && document.documentElement.classList.contains("motion-ok");

type Tag = "h1" | "h2" | "h3" | "p" | "div" | "li";

/** Headline with masked per-line reveal. Lines are server-rendered text (SEO-safe). */
export function RevealText({
  as: TagName = "h2",
  lines,
  className = "",
  delay = 0,
  stagger = 0.1,
  start = "top 88%",
  waitForIntro = false,
  lineClassName = "",
}: {
  as?: Tag;
  lines: React.ReactNode[];
  className?: string;
  delay?: number;
  stagger?: number;
  start?: string;
  waitForIntro?: boolean;
  lineClassName?: string;
}) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || !motionOk()) return;
      const inners = el.querySelectorAll<HTMLElement>(".line-inner");
      gsap.set(inners, { y: 0, yPercent: 112 });
      const play = () =>
        gsap.to(inners, { yPercent: 0, duration: 1.5, ease: "expo.out", stagger, delay, overwrite: true });
      if (waitForIntro) {
        return intro.onDone(play);
      }
      const st = ScrollTrigger.create({ trigger: el, start, once: true, onEnter: play });
      return () => st.kill();
    },
    { scope: ref }
  );

  const Comp = TagName as React.ElementType;
  return (
    <Comp ref={ref} className={className} data-reveal="line">
      {lines.map((l, i) => (
        <span key={i} className="line-mask">
          <span className={`line-inner ${lineClassName}`}>{l}</span>
        </span>
      ))}
    </Comp>
  );
}

/** Fade + rise reveal for any block. */
export function Reveal({
  children,
  className = "",
  delay = 0,
  y = 24,
  as: TagName = "div",
  start = "top 90%",
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  as?: Tag;
  start?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const el = ref.current;
      if (!el || !motionOk()) return;
      gsap.set(el, { opacity: 0, y });
      const st = ScrollTrigger.create({
        trigger: el,
        start,
        once: true,
        onEnter: () => gsap.to(el, { opacity: 1, y: 0, duration: 1.3, ease: "expo.out", delay }),
      });
      return () => st.kill();
    },
    { scope: ref }
  );
  const Comp = TagName as React.ElementType;
  return (
    <Comp ref={ref} className={className} data-reveal="fade">
      {children}
    </Comp>
  );
}

/** Clip-path image reveal with gentle scroll parallax. */
export function ImageReveal({
  src,
  alt,
  className = "",
  sizes = "100vw",
  priority = false,
  parallax = 8,
  overlay = true,
}: {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  parallax?: number;
  overlay?: boolean;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      if (!wrap.current || !motionOk()) return;
      gsap.set(wrap.current, { clipPath: "inset(100% 0% 0% 0%)" });
      const st = ScrollTrigger.create({
        trigger: wrap.current,
        start: "top 88%",
        once: true,
        onEnter: () => gsap.to(wrap.current, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.6, ease: "expo.inOut" }),
      });
      const tw = gsap.fromTo(
        img.current,
        { yPercent: -parallax, scale: 1.18 },
        {
          yPercent: parallax,
          scale: 1.08,
          ease: "none",
          scrollTrigger: { trigger: wrap.current, start: "top bottom", end: "bottom top", scrub: true },
        }
      );
      return () => {
        st.kill();
        tw.scrollTrigger?.kill();
        tw.kill();
      };
    },
    { scope: wrap }
  );
  return (
    <div ref={wrap} className={`relative overflow-hidden ${className}`} data-reveal="clip">
      <div ref={img} className="absolute inset-0 will-change-transform">
        <Image src={src} alt={alt} fill sizes={sizes} preload={priority} loading={priority ? "eager" : undefined} className="object-cover" />
      </div>
      {overlay && <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-ink/20" />}
    </div>
  );
}

/** Number that counts up when visible. Final value is server-rendered. */
export function Counter({
  value,
  decimals = 0,
  suffix = "",
  prefix = "",
  className = "",
}: {
  value: number;
  decimals?: number;
  suffix?: string;
  prefix?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const fmt = (n: number) => `${prefix}${n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`;
  useGSAP(
    () => {
      const el = ref.current;
      if (!el || !motionOk()) return;
      const o = { v: 0 };
      el.textContent = fmt(0);
      const st = ScrollTrigger.create({
        trigger: el,
        start: "top 92%",
        once: true,
        onEnter: () =>
          gsap.to(o, {
            v: value,
            duration: 2.2,
            ease: "power3.out",
            onUpdate: () => {
              el.textContent = fmt(o.v);
            },
          }),
      });
      return () => st.kill();
    },
    { scope: ref, dependencies: [value] }
  );
  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {fmt(value)}
    </span>
  );
}

export function Eyebrow({ n, children, className = "" }: { n?: string; children: React.ReactNode; className?: string }) {
  return (
    <p className={`t-label flex items-center gap-3 text-mist ${className}`}>
      {n && <span className="text-gold">{n}</span>}
      {n && <span className="h-px w-8 bg-line" />}
      <span>{children}</span>
    </p>
  );
}

export function DemoBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`t-label inline-flex items-center gap-2 rounded-full border border-gold/40 bg-ink/70 px-3 py-1 !text-[9px] text-gold backdrop-blur ${className}`}
    >
      <span className="h-1 w-1 rounded-full bg-gold" />
      Demonstration
    </span>
  );
}
