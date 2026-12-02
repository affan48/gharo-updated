"use client";
/* eslint-disable @next/next/no-img-element -- admin-managed property images */
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { directionsUrl } from "@/lib/google/maps";
import { availabilityLabel, formatPrice } from "@/lib/format";
import { DOC_TEXT, PROVENANCE_TEXT, type ExplorerItem } from "@/lib/explorer";
import type { ExplorerSettings } from "./shared";

const btn = "t-label inline-flex min-h-10 items-center justify-center rounded-full border px-3 !text-[9px] transition-colors";

/** Selected property: side card (desktop) / bottom sheet (mobile). Enquiries go to the central contact form. */
export default function ExplorerPanel({ it, cfg, onClose }: { it: ExplorerItem | null; cfg: ExplorerSettings; onClose: () => void }) {
  return (
    <AnimatePresence>
      {it && (
        <motion.aside
          key={it.id}
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 24, opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="no-scrollbar pointer-events-auto absolute inset-x-0 bottom-0 z-30 max-h-[70%] overflow-y-auto rounded-t-2xl border-t hairline bg-ink/95 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-md md:inset-x-auto md:bottom-4 md:right-4 md:top-16 md:max-h-none md:w-[340px] md:rounded-none md:border md:p-5"
          aria-live="polite"
          aria-label={`Property details — ${it.name}`}
          data-lenis-prevent
          data-explorer-panel
        >
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line md:hidden" aria-hidden />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="t-label !text-[9px] text-gold">
                {it.categoryLabel}
                {it.kind === "rent" ? " · For rent" : ""}
                {it.isDemo ? " · Demonstration listing" : ""}
              </p>
              <h3 className="mt-1.5 font-display text-xl font-light leading-tight tracking-[-0.01em] md:text-2xl">{it.name}</h3>
              <p className="t-coord mt-1 !text-[10px] text-mist">Ref. {it.ref}</p>
            </div>
            <button type="button" onClick={onClose} className="t-label grid h-9 w-9 shrink-0 place-items-center text-mist hover:text-bone" aria-label="Close property details">
              ✕
            </button>
          </div>
          {it.image && <img src={it.image} alt={it.imageAlt} className="mt-3 aspect-[2/1] w-full object-cover" loading="lazy" />}
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
            <Row k="Location" v={[it.location || it.locality, it.district].filter(Boolean).join(", ") || "—"} wide />
            {it.deh && <Row k="Deh" v={it.deh} />}
            <Row k="Area" v={it.areaLabel} />
            {cfg.showPrice && <Row k="Price" v={formatPrice(it.price)} />}
            <Row k="Availability" v={availabilityLabel[it.availability] ?? it.availability} />
            {it.roadAccess && <Row k="Road access" v={it.roadAccess} wide />}
            {cfg.showDocuments && <Row k="Documentation" v={DOC_TEXT[it.documentation]} wide />}
            <Row k="Boundary" v={it.boundary ? PROVENANCE_TEXT[it.provenance] : "Not mapped — location marker only"} wide />
          </dl>
          {it.plots?.length ? (
            <p className="mt-3 text-[11px] text-mist">
              {it.plots.length} plots shown{it.plotsConceptual ? " — conceptual layout, not a surveyed subdivision" : ""}.
            </p>
          ) : null}
          <p className="mt-3 text-[10.5px] leading-snug text-mist/80">Boundaries are indicative and are not cadastral records. Verify title and measurements before any transaction.</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Link href={it.href} className={`${btn} border-gold bg-gold text-ink hover:bg-bone`}>
              View property
            </Link>
            <Link href={`/contact?type=${it.kind === "rent" ? "rental-inquiry" : "land-purchase"}&property=${encodeURIComponent(it.slug)}`} className={`${btn} border-bone/25 text-bone hover:border-gold hover:text-gold`}>
              Enquire now
            </Link>
            <Link href={`/contact?type=site-visit&property=${encodeURIComponent(it.slug)}`} className={`${btn} border-bone/25 text-bone hover:border-gold hover:text-gold`}>
              Arrange site visit
            </Link>
            {directionsUrl(it.lat, it.lng) && (
              <a href={directionsUrl(it.lat, it.lng)!} target="_blank" rel="noopener noreferrer" className={`${btn} border-bone/25 text-bone hover:border-gold hover:text-gold`}>
                Get directions
              </a>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function Row({ k, v, wide }: { k: string; v: string; wide?: boolean }) {
  return (
    <div className={wide ? "col-span-2" : ""}>
      <dt className="t-label !text-[9px] text-mist">{k}</dt>
      <dd className="mt-0.5 text-bone/90">{v}</dd>
    </div>
  );
}
