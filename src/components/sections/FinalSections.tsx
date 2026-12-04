"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { Eyebrow, ImageReveal, Reveal, RevealText } from "@/components/ui/Reveal";
import MagneticButton from "@/components/ui/MagneticButton";
import { useSiteData } from "@/components/layout/SiteData";
import { fillTokens, whatsappLink } from "@/lib/contact";
import { headlineLines, type SectionContent } from "@/lib/content/schema";

/* -------------------------------------------------------------------------------------------------
 * Final content release sections: Documentation assistance, Overseas Pakistanis, generic key-point cards,
 * the interactive due-diligence checklist, verified regional project panels and an optional video block.
 * All copy comes from the Sections Manager; nothing here invents data.
 * ------------------------------------------------------------------------------------------------- */

function useTokens() {
  const { settings } = useSiteData();
  return (t: string) => fillTokens(t, settings.brand);
}
const lineNodes = (c: SectionContent, fill: (t: string) => string, muted = "text-bone/50") =>
  headlineLines(c).map((l, i) => (i >= c.mutedFrom ? <span key={i} className={muted}>{fill(l)}</span> : fill(l)));

/* ------------------------------------------- video ------------------------------------------- */

const youtubeId = (u: string) => /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,20})/.exec(u)?.[1] ?? "";
const vimeoId = (u: string) => /vimeo\.com\/(?:video\/)?(\d{5,12})/.exec(u)?.[1] ?? "";

/**
 * Optional section video: a local upload (MP4/WebM) or a YouTube / Vimeo link. Rendered only when the section's
 * "Show video" toggle is on AND a video is set — never an empty frame. Nothing loads until the visitor presses play
 * (no autoplay); external players use privacy-enhanced embeds.
 */
export function SectionVideo({ c, className = "" }: { c: Pick<SectionContent, "showVideo" | "video" | "thumbnail" | "videoTitle" | "videoCaption">; className?: string }) {
  const [play, setPlay] = useState(false);
  if (!c.showVideo || !c.video) return null;
  const yt = youtubeId(c.video);
  const vm = vimeoId(c.video);
  const title = c.videoTitle || "Video";
  const external = yt ? `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0` : vm ? `https://player.vimeo.com/video/${vm}?autoplay=1&dnt=1` : "";
  return (
    <figure className={className}>
      <div className="relative aspect-video overflow-hidden border hairline bg-ink-2">
        {external ? (
          play ? (
            <iframe src={external} title={title} className="absolute inset-0 h-full w-full" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen loading="lazy" />
          ) : (
            <button type="button" onClick={() => setPlay(true)} className="group absolute inset-0 flex items-center justify-center" aria-label={`Play video: ${title}`}>
              {c.thumbnail && <Image src={c.thumbnail} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover opacity-70" />}
              <span className="relative flex h-16 w-16 items-center justify-center rounded-full border border-gold/70 bg-ink/60 text-gold transition-transform duration-500 group-hover:scale-110">▶</span>
            </button>
          )
        ) : (
          <video controls preload="none" playsInline poster={c.thumbnail || undefined} className="absolute inset-0 h-full w-full object-cover" aria-label={title}>
            <source src={c.video} />
          </video>
        )}
      </div>
      {c.videoCaption && <figcaption className="t-coord mt-3 text-mist">{c.videoCaption}</figcaption>}
    </figure>
  );
}

/* ----------------------------------- Documentation assistance ----------------------------------- */

export function DocumentationSection({ content: c, n }: { content: SectionContent; n?: string }) {
  const { settings } = useSiteData();
  const fill = useTokens();
  // primary CTA opens WhatsApp when a confirmed number is configured, otherwise the enquiry form
  const wa = whatsappLink(settings.contact, c.whatsappMessage);
  return (
    <section id="documentation-assistance" className="pad-x py-section relative overflow-hidden" data-chapter={n} data-chapter-title="Documentation" aria-label={c.eyebrow || "Documentation assistance"}>
      <div className="arch-grid pointer-events-none absolute inset-0 opacity-30" />
      <div className="relative grid grid-cols-12 gap-y-10 md:gap-x-10">
        <div className="col-span-12 lg:col-span-6">
          <Eyebrow n={n}>{c.eyebrow}</Eyebrow>
          <RevealText as="h2" className="t-section mt-6 md:mt-8" lines={lineNodes(c, fill)} />
          {c.description && (
            <Reveal>
              <p className="mt-6 max-w-lg text-mist md:mt-8">{fill(c.description)}</p>
            </Reveal>
          )}
          <Reveal className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4 md:mt-10">
            {c.ctaLabel && (
              <MagneticButton href={wa || c.ctaHref || "/contact?type=documentation#enquiry"} external={!!wa}>
                {c.ctaLabel}
              </MagneticButton>
            )}
            {c.cta2Label && (
              <MagneticButton href={c.cta2Href || "/services#documentation-transfer"} variant="outline">
                {c.cta2Label}
              </MagneticButton>
            )}
          </Reveal>
          {wa && c.ctaHref && (
            <p className="mt-4 text-xs text-mist">
              Prefer a form? <a href={c.ctaHref} className="text-gold underline-offset-4 hover:underline">Send your details instead</a>.
            </p>
          )}
          <SectionVideo c={c} className="mt-10 max-w-xl" />
        </div>
        {/* warm ivory panel: the one light surface on the page, framed by the existing dark grid */}
        <Reveal className="col-span-12 lg:col-span-5 lg:col-start-8">
          <div className="bg-bone p-7 text-ink md:p-10">
            <p className="t-label !text-ink/60">How we can help</p>
            <ul className="mt-6 divide-y divide-ink/10 border-y border-ink/10">
              {c.items.map((it, i) => (
                <li key={i} className="flex items-baseline gap-4 py-4">
                  <span className="font-mono text-xs text-[#8a7350]">{it.n || String(i + 1).padStart(2, "0")}</span>
                  <span className="font-display text-lg font-light leading-snug tracking-[-0.01em] md:text-xl">{fill(it.title)}</span>
                </li>
              ))}
            </ul>
            {c.statement && <p className="mt-6 text-sm leading-relaxed text-ink/70">{fill(c.statement)}</p>}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* -------------------------------------- Overseas Pakistanis -------------------------------------- */

export function OverseasSection({ content: c, n }: { content: SectionContent; n?: string }) {
  const { settings } = useSiteData();
  const fill = useTokens();
  const wa = whatsappLink(settings.contact, c.whatsappMessage);
  return (
    <section id="overseas" className="py-section relative overflow-hidden" data-chapter={n} data-chapter-title="Overseas" aria-label={c.eyebrow || "For overseas Pakistanis"}>
      <div className="pad-x relative grid grid-cols-12 gap-y-12 md:gap-x-10">
        <div className="col-span-12 lg:col-span-6">
          <Eyebrow n={n}>{c.eyebrow}</Eyebrow>
          <RevealText as="h2" className="t-section mt-6 md:mt-8" lines={lineNodes(c, fill, "italic text-gold/90")} />
          {c.subheadline && (
            <Reveal>
              <p className="t-sub mt-6 max-w-xl text-bone/85 md:mt-8">{fill(c.subheadline)}</p>
            </Reveal>
          )}
          {c.description && (
            <Reveal delay={0.05}>
              <p className="mt-5 max-w-xl text-mist">{fill(c.description)}</p>
            </Reveal>
          )}
          <ul className="mt-10 grid gap-x-8 gap-y-7 border-t hairline pt-8 sm:grid-cols-2">
            {c.items.map((it, i) => (
              <Reveal as="li" key={i} delay={i * 0.06} className="relative pl-5">
                <span className="absolute left-0 top-2 h-px w-3 bg-gold" aria-hidden />
                <h3 className="font-display text-lg font-light tracking-[-0.01em]">{fill(it.title)}</h3>
                {it.text && <p className="mt-2 text-sm text-mist">{fill(it.text)}</p>}
              </Reveal>
            ))}
          </ul>
          <Reveal className="mt-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
            {c.ctaLabel && <MagneticButton href={c.ctaHref || "/contact?type=overseas-consultation#enquiry"}>{c.ctaLabel}</MagneticButton>}
            {c.cta2Label && (
              <MagneticButton href={c.cta2Href || "/contact?type=overseas-consultation#enquiry"} variant="outline">
                {c.cta2Label}
              </MagneticButton>
            )}
          </Reveal>
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="t-label mt-5 inline-flex items-center gap-2 text-gold hover:text-bone" data-overseas-whatsapp>
              Message us on WhatsApp →
            </a>
          )}
          {c.statement && <p className="t-coord mt-8 text-bone/80">{fill(c.statement)}</p>}
          {c.disclaimer && <p className="mt-3 max-w-xl text-xs text-mist/80">{fill(c.disclaimer)}</p>}
        </div>
        <div className="col-span-12 lg:col-span-5 lg:col-start-8">
          {c.image && (
            <div className="relative">
              <ImageReveal src={c.image} alt={c.imageAlt} className="aspect-[4/5] max-h-[70svh] w-full md:aspect-[4/5]" sizes="(min-width: 1024px) 40vw, 100vw" />
              <span aria-hidden className="pointer-events-none absolute -left-3 -top-3 h-16 w-16 border-l border-t border-gold/50" />
              <span aria-hidden className="pointer-events-none absolute -bottom-3 -right-3 h-16 w-16 border-b border-r border-gold/50" />
            </div>
          )}
          <SectionVideo c={c} className="mt-8" />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------ cards ------------------------------------------ */

/** Key points in a responsive grid (Why Gharo, Investment Insights …). Long lists stay compact. */
export function CardsBlock({ content: c }: { content: SectionContent }) {
  const fill = useTokens();
  const cols = c.items.length >= 6 ? "sm:grid-cols-2 lg:grid-cols-3" : c.items.length === 4 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-2 lg:grid-cols-3";
  return (
    <section className="pad-x py-section relative border-t hairline" aria-label={c.eyebrow || undefined}>
      <div className="grid grid-cols-12 gap-y-6">
        <div className="col-span-12 lg:col-span-7">
          {c.eyebrow && <Eyebrow>{c.eyebrow}</Eyebrow>}
          {headlineLines(c).length > 0 && <RevealText as="h2" className="t-section mt-6 md:mt-8" lines={lineNodes(c, fill)} />}
        </div>
        {c.description && (
          <Reveal className="col-span-12 self-end lg:col-span-4 lg:col-start-9">
            <p className="text-mist">{fill(c.description)}</p>
          </Reveal>
        )}
      </div>
      <ul className={`mt-10 grid border-l border-t hairline md:mt-14 ${cols}`}>
        {c.items.map((it, i) => (
          <Reveal as="li" key={i} delay={(i % 4) * 0.05} className="border-b border-r hairline p-6 md:p-8">
            {it.n && <p className="t-coord text-gold">{it.n}</p>}
            <h3 className="mt-3 font-display text-xl font-light leading-snug tracking-[-0.02em]">{fill(it.title)}</h3>
            {it.text && <p className="mt-3 text-sm text-mist">{fill(it.text)}</p>}
            {(it.meta || it.href) && (
              <p className="mt-4 text-[11px] text-mist/80">
                {it.href ? (
                  <a href={it.href} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:text-gold hover:underline">
                    {it.meta || "Source"} ↗
                  </a>
                ) : (
                  it.meta
                )}
              </p>
            )}
          </Reveal>
        ))}
      </ul>
      {(c.statement || c.ctaLabel) && (
        <div className="mt-10 flex flex-col gap-6 md:mt-12 md:flex-row md:items-center md:justify-between">
          {c.statement ? <p className="max-w-xl text-sm text-mist">{fill(c.statement)}</p> : <span />}
          {c.ctaLabel && (
            <MagneticButton href={c.ctaHref || "/contact"} variant="outline">
              {c.ctaLabel}
            </MagneticButton>
          )}
        </div>
      )}
    </section>
  );
}

/* ---------------------------------------- checklist ---------------------------------------- */

const CHECK_KEY = "gp-due-diligence-v1";

/** Interactive due-diligence checklist. Ticks stay in this browser only; nothing is submitted. */
export function ChecklistBlock({ content: c }: { content: SectionContent }) {
  const fill = useTokens();
  const [done, setDone] = useState<Record<string, boolean>>({});
  useEffect(() => {
    try {
      const raw = localStorage.getItem(CHECK_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore of a browser-only preference after hydration
      if (raw) setDone(JSON.parse(raw) as Record<string, boolean>);
    } catch {
      /* private mode — start empty */
    }
  }, []);
  const toggle = (k: string) =>
    setDone((d) => {
      const next = { ...d, [k]: !d[k] };
      try {
        localStorage.setItem(CHECK_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  const total = c.items.length;
  const count = c.items.filter((it) => done[it.title]).length;
  return (
    <section className="pad-x py-section relative border-t hairline" aria-label={c.eyebrow || "Checklist"} data-checklist>
      <div className="grid grid-cols-12 gap-y-8">
        <div className="col-span-12 lg:col-span-4">
          {c.eyebrow && <Eyebrow>{c.eyebrow}</Eyebrow>}
          {headlineLines(c).length > 0 && <RevealText as="h2" className="t-section mt-6 md:mt-8" lines={lineNodes(c, fill)} />}
          {c.description && <p className="mt-6 max-w-sm text-mist">{fill(c.description)}</p>}
          <div className="mt-8 max-w-sm" aria-live="polite">
            <p className="t-coord text-bone">
              <span className="text-gold">{String(count).padStart(2, "0")}</span> / {String(total).padStart(2, "0")} reviewed
            </p>
            <div className="mt-3 h-px w-full bg-line">
              <div className="h-px bg-gold transition-[width] duration-700 ease-[var(--ease-cine)]" style={{ width: total ? `${(count / total) * 100}%` : 0 }} />
            </div>
            {count > 0 && (
              <button type="button" onClick={() => (setDone({}), localStorage.removeItem(CHECK_KEY))} className="t-label mt-4 text-mist hover:text-bone">
                Clear ticks
              </button>
            )}
          </div>
        </div>
        <ol className="col-span-12 grid border-l border-t hairline sm:grid-cols-2 lg:col-span-7 lg:col-start-6">
          {c.items.map((it, i) => {
            const on = !!done[it.title];
            return (
              <li key={i} className="border-b border-r hairline">
                <button type="button" role="checkbox" aria-checked={on} onClick={() => toggle(it.title)} className="group flex min-h-16 w-full items-center gap-4 p-5 text-left md:p-6">
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center border transition-colors ${on ? "border-gold bg-gold text-ink" : "border-line text-transparent group-hover:border-gold/60"}`} aria-hidden>
                    ✓
                  </span>
                  <span className="t-coord w-6 shrink-0 text-mist">{it.n || String(i + 1).padStart(2, "0")}</span>
                  <span className={`transition-colors ${on ? "text-bone/60 line-through decoration-gold/60" : "text-bone"}`}>{fill(it.title)}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      {c.statement && <p className="mt-8 max-w-2xl text-xs text-mist/80 lg:ml-[41.66%]">{fill(c.statement)}</p>}
    </section>
  );
}

/* ------------------------------------ verified projects ------------------------------------ */

const STATUS_LABEL: Record<string, string> = {
  existing: "Operational / existing",
  "under-construction": "Under development",
  planned: "Planned",
  proposed: "Proposed",
};

/**
 * Regional projects. Panels come from the PUBLISHED map locations (Admin → Maps → Regional Connectivity), so the
 * description, status, official source and verification date are the same verified records the maps use. Manual
 * items cover entries that have no verified map location (shown with their verification note).
 */
export function ProjectsBlock({ content: c }: { content: SectionContent }) {
  const { locations } = useSiteData();
  const fill = useTokens();
  const panels = c.locationIds.map((id) => locations.find((l) => l.id === id)).filter((l): l is NonNullable<typeof l> => !!l);
  return (
    <section className="pad-x py-section relative border-t hairline" aria-label={c.eyebrow || "Regional projects"} data-projects>
      <div className="grid grid-cols-12 gap-y-6">
        <div className="col-span-12 lg:col-span-7">
          {c.eyebrow && <Eyebrow>{c.eyebrow}</Eyebrow>}
          {headlineLines(c).length > 0 && <RevealText as="h2" className="t-section mt-6 md:mt-8" lines={lineNodes(c, fill)} />}
        </div>
        {c.description && <p className="col-span-12 self-end text-mist lg:col-span-4 lg:col-start-9">{fill(c.description)}</p>}
      </div>
      <ul className="mt-10 grid border-l border-t hairline sm:grid-cols-2 lg:grid-cols-3 md:mt-14">
        {panels.map((l) => {
          const src = l.sources?.[0] ?? l.source;
          return (
            <li key={l.id} className="flex flex-col border-b border-r hairline p-6 md:p-8">
              <p className="t-label !text-[9px] text-gold">{STATUS_LABEL[l.status] ?? l.status}</p>
              <h3 className="mt-3 font-display text-xl font-light tracking-[-0.02em]">{l.name}</h3>
              {l.heading && <p className="mt-1 text-xs text-mist">{l.heading}</p>}
              <p className="mt-3 text-sm text-mist">{l.significance || l.summary}</p>
              <dl className="mt-auto space-y-1 pt-5 text-[11px] text-mist/80">
                <div className="flex gap-2">
                  <dt>Location</dt>
                  <dd className="text-bone/80">{l.precision === "approximate" ? "Approximate (locality)" : "Mapped coordinate"}</dd>
                </div>
                {src?.url && (
                  <div className="flex gap-2">
                    <dt>Source</dt>
                    <dd>
                      <a href={src.url} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:text-gold hover:underline">
                        {src.name || "Official source"} ↗
                      </a>
                    </dd>
                  </div>
                )}
                {l.verifiedOn && (
                  <div className="flex gap-2">
                    <dt>Last verified</dt>
                    <dd>{l.verifiedOn}</dd>
                  </div>
                )}
              </dl>
            </li>
          );
        })}
        {c.items.map((it, i) => (
          <li key={`m-${i}`} className="flex flex-col border-b border-r hairline p-6 md:p-8">
            {it.n && <p className="t-label !text-[9px] text-gold">{it.n}</p>}
            <h3 className="mt-3 font-display text-xl font-light tracking-[-0.02em]">{fill(it.title)}</h3>
            {it.text && <p className="mt-3 text-sm text-mist">{fill(it.text)}</p>}
            {(it.meta || it.href) && (
              <p className="mt-auto pt-5 text-[11px] text-mist/80">
                {it.href ? (
                  <a href={it.href} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:text-gold hover:underline">
                    {it.meta || "Source"} ↗
                  </a>
                ) : (
                  it.meta
                )}
              </p>
            )}
          </li>
        ))}
      </ul>
      {c.disclaimer && <p className="mt-8 max-w-2xl text-xs text-mist/80">{fill(c.disclaimer)}</p>}
    </section>
  );
}
