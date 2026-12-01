"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import type { Availability, BoundaryProvenance, LandParcel, LandProject } from "@/data/types";
import { categoryLabel, formatPrice } from "@/lib/format";
import { formatCoord } from "@/lib/geo";
import { sqmToAcres } from "@/lib/units";
import { directionsUrl } from "@/lib/google/maps";

/** Shared by the Google and MapLibre land explorers. */
export const COLORS: Record<Availability, string> = { available: "#B9A17C", "under-offer": "#7F93A8", sold: "#6B7280" };
export const STATUS_LABEL: Record<Availability, string> = { available: "Available", "under-offer": "Under offer", sold: "Sold" };
export const PROVENANCE_LABEL: Record<BoundaryProvenance, string> = {
  illustrative: "Illustrative layout — not available land",
  "user-provided": "User-provided boundary — not surveyed",
  "survey-provided": "Survey-provided boundary",
  "independently-verified": "Independently verified boundary",
};
export const DOC_LABEL = { "not-provided": "Not provided", "provided-unverified": "Provided — not independently verified", "independently-verified": "Independently verified" };

export const centroid = (ring: [number, number][]) => {
  const pts = ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1] ? ring.slice(0, -1) : ring;
  return [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length] as [number, number];
};

export function PlotLegend({ counts, filters, onToggle }: { counts: Record<Availability, number>; filters: Record<Availability, boolean>; onToggle: (k: Availability) => void }) {
  return (
    <div className="pointer-events-auto absolute bottom-3 left-3 z-10 flex flex-wrap gap-1.5 md:bottom-4 md:left-4" aria-label="Filter plots by availability">
      {(Object.keys(COLORS) as Availability[]).map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => onToggle(k)}
          aria-pressed={filters[k]}
          className={`flex min-h-9 items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] backdrop-blur ${filters[k] ? "border-bone/30 bg-ink/80 text-bone" : "border-line bg-ink/50 text-mist line-through"}`}
        >
          <span className="h-2.5 w-2.5 rounded-sm border" style={{ borderColor: COLORS[k], background: COLORS[k] + "55" }} />
          {STATUS_LABEL[k]} · {counts[k]}
        </button>
      ))}
    </div>
  );
}

export function PlotPanel({ sel, project, propertyTitle, mobile, onClose }: { sel: LandParcel | null; project: LandProject; propertyTitle?: string; mobile: boolean; onClose: () => void }) {
  const contactHref = (type: string, p: LandParcel) => `/contact?type=${type}&property=${encodeURIComponent(project.propertySlug ?? project.slug)}&plot=${encodeURIComponent(p.plotNumber)}`;
  const c = sel ? centroid(sel.ring) : null;
  const dir = c ? directionsUrl(c[1], c[0]) : null;
  return (
    <AnimatePresence>
      {sel && (
        <motion.aside
          key={sel.id}
          initial={mobile ? { y: 40, opacity: 0 } : { x: 40, opacity: 0 }}
          animate={{ x: 0, y: 0, opacity: 1 }}
          exit={mobile ? { y: 40, opacity: 0 } : { x: 40, opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="no-scrollbar absolute inset-x-0 bottom-0 z-20 max-h-[64%] overflow-y-auto rounded-t-2xl border-t hairline bg-ink/95 p-5 backdrop-blur-md md:inset-x-auto md:bottom-4 md:right-4 md:top-20 md:max-h-none md:w-[350px] md:rounded-none md:border"
          data-lenis-prevent
          aria-label={`Plot ${sel.plotNumber} details`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="t-label text-gold">Plot {sel.plotNumber}</p>
              <h3 className="mt-1.5 font-display text-2xl font-light">{propertyTitle ?? project.name}</h3>
            </div>
            <button type="button" onClick={onClose} className="grid h-9 w-9 place-items-center text-mist hover:text-bone" aria-label="Close plot details">
              ✕
            </button>
          </div>
          {project.provenance === "illustrative" && <p className="mt-2 text-[11px] text-gold/90">Illustrative plot — not an available parcel.</p>}
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            {(
              [
                ["Plot area", `${sqmToAcres(sel.areaSqm).toLocaleString("en-PK", { maximumFractionDigits: 2 })} acres · ${Math.round(sel.areaSqm * 1.19599).toLocaleString("en-PK")} sq yd`],
                ["Dimensions", sel.dimensions || "—"],
                ["Category", categoryLabel[sel.category]],
                ["Price", formatPrice(sel.price)],
                ["Availability", STATUS_LABEL[sel.availability]],
                ["Road frontage", sel.roadFrontage || "—"],
                ["Documentation", DOC_LABEL[sel.documentationStatus]],
                ["Coordinates", formatCoord(...centroid(sel.ring))],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className={k === "Plot area" || k === "Coordinates" || k === "Documentation" ? "col-span-2" : ""}>
                <dt className="t-label !text-[9px] text-mist">{k}</dt>
                <dd className="mt-1">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 flex flex-col gap-2">
            {project.propertySlug && (
              <Link href={`/properties/${project.propertySlug}`} className="t-label rounded-full bg-gold px-5 py-3 text-center !text-[10px] text-ink hover:bg-bone">
                View details
              </Link>
            )}
            <Link href={contactHref("land-purchase", sel)} className="t-label rounded-full border border-bone/25 px-5 py-3 text-center !text-[10px] text-bone hover:border-gold hover:text-gold">
              Enquire about this plot
            </Link>
            {dir && (
              <a href={dir} target="_blank" rel="noopener noreferrer" className="t-label rounded-full border border-bone/25 px-5 py-3 text-center !text-[10px] text-bone hover:border-gold hover:text-gold">
                Get directions
              </a>
            )}
            <Link href={contactHref("site-visit", sel)} className="t-label px-5 py-2 text-center !text-[10px] text-mist hover:text-gold">
              Schedule site visit →
            </Link>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
