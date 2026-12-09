"use client";
import dynamic from "next/dynamic";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { useIsMobile, useReducedMotion } from "@/lib/hooks";
import { useLenis } from "@/components/layout/SmoothScroll";
import { usePinnedScale, usePrimaryLocation, useSiteData } from "@/components/layout/SiteData";
import MagneticButton from "@/components/ui/MagneticButton";
import { RevealText } from "@/components/ui/Reveal";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import MountWhenNear from "@/components/ui/MountWhenNear";
import { headlineLines, type SectionContent } from "@/lib/content/schema";
import { formatCoord } from "@/lib/geo";
import { chapterKeyframes } from "./chapterKeys";
import LocationPanel from "./LocationPanel";
import { LAYER_COLORS } from "@/lib/geo-layers";

/** Chapter numbers follow the published order (01, 02 …), so adding/reordering chapters renumbers automatically. */
const num = (i: number) => String(i + 1).padStart(2, "0");

const ConnectivityCanvas = dynamic(() => import("./ConnectivityCanvas"), { ssr: false });

function Legend({ collapsible, cpec = true }: { collapsible: boolean; cpec?: boolean }) {
  const [open, setOpen] = useState(!collapsible);
  return (
    <div className="pointer-events-auto border hairline bg-ink/80 text-[11px] text-bone/80 backdrop-blur-sm">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="t-label flex w-full items-center justify-between gap-6 px-4 py-3 !text-[9px] text-mist"
        aria-expanded={open}
        disabled={!collapsible}
      >
        Legend {collapsible && <span>{open ? "−" : "+"}</span>}
      </button>
      {open && (
        <ul className="space-y-2 px-4 pb-4">
          <li className="flex items-center gap-3"><span className="h-2.5 w-2.5 rounded-full bg-gold ring-2 ring-gold/30" /> Gharo — primary location</li>
          <li className="flex items-center gap-3"><span className="h-[2px] w-6 bg-gold" /> N-5 corridor (existing, OSM)</li>
          <li className="flex items-center gap-3"><span className="h-px w-6 bg-mist" /> M-9 motorway (existing)</li>
          {cpec && (
            <>
              <li className="flex items-center gap-3"><span className="h-px w-6" style={{ background: LAYER_COLORS.rail }} /> Railway — ML-1 main line (existing)</li>
              <li className="flex items-center gap-3"><span className="w-6 border-t border-dashed" style={{ borderColor: LAYER_COLORS.cpec }} /> CPEC / proposed (dashed)</li>
              <li className="flex items-center gap-3"><span className="h-2.5 w-2.5 border" style={{ borderColor: LAYER_COLORS.cpec, background: `${LAYER_COLORS.cpec}33` }} /> CPEC project zone</li>
            </>
          )}
          <li className="flex items-center gap-3"><span className="h-2.5 w-2.5 border border-mist bg-mist/10" /> Industrial / port zone</li>
          <li className="flex items-center gap-3"><span className="h-2.5 w-2.5 rounded-full border border-dashed border-gold" /> In development / indicative position</li>
          <li className="flex items-center gap-3"><span className="h-3 w-3 rounded-full border border-dashed" style={{ borderColor: "#CDB383", background: "rgba(205,179,131,0.16)" }} /> Indicative project area (not a boundary)</li>
        </ul>
      )}
    </div>
  );
}

function Fallback() {
  return (
    <div className="absolute inset-0">
      <Image src="/images/aerial/region.webp" alt="Satellite view of the Karachi to Thatta region" fill className="object-cover opacity-70" sizes="100vw" />
      <p className="t-label absolute bottom-6 left-6 text-mist">3D view unavailable on this device — showing satellite overview.</p>
    </div>
  );
}

export default function ConnectivitySection({ content: c, n = "03" }: { content: SectionContent; n?: string }) {
  const reduced = useReducedMotion();
  const mobile = useIsMobile();
  const lenis = useLenis();
  const { chapters, locations, settings } = useSiteData();
  const rm = settings.regionalMap;
  const layerOpts = useMemo(() => ({ routes: rm.routes, zones: rm.zones, cpec: rm.cpecLayer, speed: rm.speed }), [rm.routes, rm.zones, rm.cpecLayer, rm.speed]);
  const defaultIdx = rm.defaultChapter > 0 ? Math.min(rm.defaultChapter, chapters.length) : 0;
  const primary = usePrimaryLocation();
  const scale = usePinnedScale(mobile);
  const keys = useMemo(() => chapterKeyframes(chapters, mobile), [chapters, mobile]);
  const section = useRef<HTMLElement>(null);
  const reducedProgress = defaultIdx > 0 && keys.length > 1 ? defaultIdx / (keys.length - 1) : 1;
  const progress = useRef(reduced ? reducedProgress : 0);
  const [stage, setStage] = useState(0);
  const [interactive, setInteractive] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);

  useGSAP(
    () => {
      if (reduced || !section.current) {
        progress.current = reducedProgress;
        return;
      }
      const st = ScrollTrigger.create({
        trigger: section.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => (progress.current = self.progress),
      });
      return () => st.kill();
    },
    { dependencies: [reduced, keys.length, reducedProgress] }
  );

  const enter = useCallback(() => {
    setInteractive(true);
    lenis?.stop();
    document.documentElement.style.overflow = "hidden";
  }, [lenis]);
  const exit = useCallback(() => {
    setInteractive(false);
    setSelected(null);
    lenis?.start();
    document.documentElement.style.overflow = "";
  }, [lenis]);
  useEffect(() => {
    if (!interactive) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && exit();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [interactive, exit]);

  const chapterIdx = Math.max(0, stage - 1);
  const ch = chapters[chapterIdx];
  const isIntro = stage === 0;
  const final = stage >= keys.length - 1 || reduced;
  // the closing stage keeps the headline on desktop; on a phone it would sit on top of the map's markers
  const showHeadline = isIntro || (final && !mobile);
  const lines = headlineLines(c);
  const perStage = (mobile ? 62 : 82) * scale;
  const sel = locations.find((l) => l.id === selected) ?? null;

  if (!rm.visible) return null;
  return (
    <section
      ref={section}
      id="connectivity"
      aria-label="The Gharo connectivity experience"
      data-chapter={n}
      data-chapter-title="Connectivity"
      data-chapter-hide
      className="relative bg-ink"
      style={{ height: reduced ? "100svh" : `${Math.round(100 + keys.length * perStage)}svh` }}
    >
      <div className={interactive ? "fixed inset-0 z-[130] bg-ink" : "sticky top-0 h-[100svh] w-full overflow-hidden"}>
        <div className="absolute inset-0" data-cursor="drag" style={{ touchAction: interactive ? "none" : "pan-y" }}>
          <MountWhenNear placeholder={<Fallback />}>
          <ErrorBoundary fallback={<Fallback />} label="connectivity">
            <ConnectivityCanvas
              progress={progress}
              keys={keys}
              locations={locations}
              primaryId={primary.id}
              interactive={interactive}
              selected={selected}
              onSelect={setSelected}
              resetKey={resetKey}
              onStage={setStage}
              mobile={mobile}
              fallback={<Fallback />}
              layerOpts={layerOpts}
              showMarkers={rm.markers}
              resetIndex={defaultIdx}
            />
          </ErrorBoundary>
          </MountWhenNear>
        </div>

        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(7,19,33,0.7)_100%)]" />

        {!interactive && (
          <>
            {/* Headline (intro) */}
            <div className="pad-x pointer-events-none absolute inset-x-0 top-[calc(var(--nav-h)+3vh)]">
              <motion.div animate={{ opacity: showHeadline ? 1 : 0, y: showHeadline ? 0 : -16 }} transition={{ duration: 0.7 }}>
                <p data-corridor-obstacle className="t-label mb-4 flex w-fit items-center gap-3 text-mist">
                  <span className="text-gold">{n}</span>
                  <span className="h-px w-8 bg-line" /> {c.eyebrow || "The Corridor"}
                </p>
                <div data-corridor-obstacle className="w-fit max-w-4xl">
                  <RevealText
                    as="h2"
                    className="t-section max-w-4xl"
                    lines={lines.map((l, i) => (i >= c.mutedFrom ? <span key={i} className="text-bone/60">{l}</span> : l))}
                  />
                </div>
                {c.subheadline && <p data-corridor-obstacle className="mt-4 w-fit max-w-xl text-sm text-bone/80 md:text-base">{c.subheadline}</p>}
              </motion.div>
            </div>

            {/* Chapter narration — desktop card / mobile bottom sheet */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 md:pad-x md:bottom-10">
              <div className="flex items-end justify-between gap-6">
                <div data-corridor-obstacle className="w-full rounded-t-2xl border-t hairline bg-ink/90 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 backdrop-blur-md md:w-auto md:max-w-md md:rounded-none md:border-0 md:border-l md:border-gold/60 md:bg-transparent md:p-0 md:pl-5 md:backdrop-blur-0">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={isIntro ? "intro" : ch?.id}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    >
                      {isIntro ? (
                        <>
                          <p className="t-coord text-gold">Southern Sindh</p>
                          <h3 className="t-sub mt-1.5">Where is Gharo?</h3>
                          <p className="mt-1.5 text-sm text-mist">
                            {primary.name} · {formatCoord(primary.lng, primary.lat)}
                          </p>
                        </>
                      ) : (
                        ch && (
                          <>
                            <p className="t-coord text-gold">
                              Chapter {num(chapterIdx)} / {num(chapters.length - 1)}
                            </p>
                            <h3 className="t-sub mt-1.5">{ch.title}</h3>
                            {ch.subtitle && <p className="mt-1 font-display text-lg font-light text-bone/90">{ch.subtitle}</p>}
                            <p className="mt-1.5 text-sm text-mist">{ch.text}</p>
                            {ch.facts.length > 0 && (
                              <ul className="mt-3 space-y-1 text-[12.5px] text-bone/85">
                                {ch.facts.slice(0, mobile ? 2 : 4).map((f) => (
                                  <li key={f} className="flex gap-2">
                                    <span className="mt-[9px] h-px w-3 shrink-0 bg-gold" />
                                    {f}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </>
                        )
                      )}
                    </motion.div>
                  </AnimatePresence>
                  <AnimatePresence>
                    {final && (
                      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="pointer-events-auto mt-5 flex flex-wrap gap-3">
                        <MagneticButton href={c.ctaHref || "/properties"} variant="gold" size={mobile ? "sm" : "md"}>
                          {c.ctaLabel || "Explore Gharo Properties"}
                        </MagneticButton>
                        <MagneticButton onClick={enter} variant="outline" size={mobile ? "sm" : "md"}>
                          Interactive map
                        </MagneticButton>
                        {c.cta2Label && (
                          <MagneticButton href={c.cta2Href || "/location-intelligence"} variant="outline" size={mobile ? "sm" : "md"}>
                            {c.cta2Label}
                          </MagneticButton>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                <div data-corridor-obstacle className="hidden flex-col items-end gap-4 md:flex">
                  {rm.legend && <Legend collapsible={false} cpec={rm.cpecLayer} />}
                </div>
              </div>
            </div>

            {/* Chapter ticks (desktop) */}
            <ol data-corridor-obstacle className="pointer-events-none absolute right-[var(--pad)] top-1/2 hidden -translate-y-1/2 flex-col gap-2.5 lg:flex" aria-hidden>
              {chapters.map((x, i) => (
                <li key={x.id} className="flex items-center justify-end gap-3">
                  <span className={`t-coord transition-colors duration-500 ${i === chapterIdx && !isIntro ? "text-gold" : "text-mist/40"}`}>{num(i)}</span>
                  <span className={`h-px transition-all duration-700 ${i === chapterIdx && !isIntro ? "w-10 bg-gold" : "w-4 bg-line"}`} />
                </li>
              ))}
            </ol>
            {/* Progress bar (mobile) */}
            <div className="pointer-events-none absolute inset-x-5 top-[calc(var(--nav-h)+4px)] h-px bg-line md:hidden" aria-hidden>
              <div className="h-px bg-gold transition-[width] duration-500" style={{ width: `${(stage / (keys.length - 1)) * 100}%` }} />
            </div>
          </>
        )}

        {interactive && (
          <div className="pointer-events-none absolute inset-0">
            <div className="pad-x absolute inset-x-0 top-4 flex flex-wrap items-start justify-between gap-3">
              <div className="max-w-md">
                <p className="t-label text-gold">Interactive corridor</p>
                <p className="mt-1 hidden text-xs text-mist sm:block">Drag to rotate · Scroll or pinch to zoom · Right-drag / two-finger drag to pan · Select a label for details</p>
                <p className="mt-1 text-xs text-mist sm:hidden">Drag · pinch · tap a label</p>
              </div>
              <div className="pointer-events-auto flex gap-2">
                <MagneticButton onClick={() => setResetKey((k) => k + 1)} variant="outline" size="sm" arrow={false}>
                  Reset
                </MagneticButton>
                <MagneticButton onClick={exit} variant="gold" size="sm" arrow={false}>
                  Exit
                </MagneticButton>
              </div>
            </div>
            <div className="pad-x absolute bottom-6 right-0 hidden flex-col items-end gap-4 md:flex">
              <LocationPanel location={sel} primary={primary} onClose={() => setSelected(null)} />
              {!sel && rm.legend && <Legend collapsible cpec={rm.cpecLayer} />}
            </div>
            <div className="md:hidden">
              <LocationPanel location={sel} primary={primary} onClose={() => setSelected(null)} />
              {!sel && rm.legend && (
                <div className="pad-x absolute bottom-4 left-0">
                  <Legend collapsible cpec={rm.cpecLayer} />
                </div>
              )}
            </div>
            <p className="t-coord pad-x absolute bottom-2 left-0 hidden text-[9px] text-mist/70 md:block">
              © OpenStreetMap contributors · Sentinel-2 cloudless 2016 © EOX (CC BY 4.0) · Terrain: AWS Terrain Tiles · vertical scale 3.5×
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
