"use client";
/* eslint-disable @next/next/no-img-element -- admin-managed location images */
import { AnimatePresence, motion } from "motion/react";
import { haversineKm, formatCoord } from "@/lib/geo";
import { kindLabel } from "@/data/locations";
import type { GeoLocation } from "@/data/types";
import { LAYER_CATEGORY_LABEL } from "@/lib/geo-layers";

const statusLabel = { existing: "Existing", "under-construction": "Under development", planned: "Planned / proposed" };
const unitLabel = { acres: "acres", hectares: "hectares", sq_km: "km²" };
const scopeLabel = { administrative: "Administrative area", project: "Project allocation", facility: "Facility area" };

/** Location details: desktop side card, mobile bottom sheet. */
export default function LocationPanel({ location: l, primary, onClose }: { location: GeoLocation | null; primary: GeoLocation; onClose: () => void }) {
  const straight = l && l.id !== primary.id ? haversineKm([primary.lng, primary.lat], [l.lng, l.lat]) : null;
  return (
    <AnimatePresence>
      {l && (
        <motion.aside
          key={l.id}
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 30, opacity: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="no-scrollbar pointer-events-auto fixed inset-x-0 bottom-0 z-10 max-h-[62svh] overflow-y-auto rounded-t-2xl border-t hairline bg-ink/95 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] backdrop-blur-md md:static md:max-h-[70svh] md:w-[360px] md:rounded-none md:border md:p-6"
          aria-live="polite"
          data-lenis-prevent
        >
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line md:hidden" aria-hidden />
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="t-label text-gold">
                {l.isBrand || l.id === primary.id ? "Primary location · " : ""}
                {kindLabel[l.kind] ?? l.kind}
              </p>
              <h3 className="mt-2 font-display text-2xl font-light tracking-[-0.02em] md:text-3xl">{l.name}</h3>
              {l.id === primary.id && <p className="text-sm text-bone/75">At the Centre of Connectivity.</p>}
              {l.heading && l.id !== primary.id && <p className="mt-1 text-sm text-bone/75">{l.heading}</p>}
            </div>
            <button onClick={onClose} className="t-label grid h-9 w-9 shrink-0 place-items-center text-mist hover:text-bone" aria-label="Close location details">
              ✕
            </button>
          </div>
          {l.imageUrl && <img src={l.imageUrl} alt="" className="mt-4 aspect-[16/9] w-full object-cover" />}
          <p className="t-coord mt-3 text-mist">{formatCoord(l.lng, l.lat)}</p>
          <p className="mt-3 text-sm leading-relaxed text-bone/85">{l.summary}</p>
          {l.significance && (
            <div className="mt-4">
              <p className="t-label !text-[9px] text-mist">Significance</p>
              <p className="mt-1 text-[13px] leading-relaxed text-bone/85">{l.significance}</p>
            </div>
          )}
          {l.relation && l.id !== primary.id && (
            <div className="mt-3">
              <p className="t-label !text-[9px] text-mist">Relation to {primary.name}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-bone/85">{l.relation}</p>
            </div>
          )}
          {l.facts.length > 0 && (
            <ul className="mt-4 space-y-1.5 text-[13px] text-mist">
              {l.facts.slice(0, 4).map((f) => (
                <li key={f} className="flex gap-2">
                  <span className="mt-2 h-px w-3 shrink-0 bg-gold" />
                  {f}
                </li>
              ))}
            </ul>
          )}
          <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 border-t hairline pt-4 text-xs">
            <div>
              <dt className="t-label !text-[9px] text-mist">Status</dt>
              <dd className="mt-1">{statusLabel[l.status]}</dd>
            </div>
            {l.category && l.category !== "existing" && (
              <div className="col-span-2">
                <dt className="t-label !text-[9px] text-mist">Category</dt>
                <dd className="mt-1">{LAYER_CATEGORY_LABEL[l.category]}</dd>
              </div>
            )}
            <div>
              <dt className="t-label !text-[9px] text-mist">Position</dt>
              <dd className="mt-1">{l.precision === "exact" ? "Mapped feature" : "Approximate (locality)"}</dd>
            </div>
            {l.area && (
              <div className="col-span-2">
                <dt className="t-label !text-[9px] text-mist">{scopeLabel[l.area.scope]}</dt>
                <dd className="mt-1">
                  {l.area.value.toLocaleString("en-PK")} {unitLabel[l.area.unit]}{" "}
                  <a href={l.area.source.url} target="_blank" rel="noopener noreferrer" className="text-mist underline">
                    source
                  </a>
                </dd>
              </div>
            )}
            {l.roadDistanceKm != null && l.id !== primary.id && (
              <div className="col-span-2">
                <dt className="t-label !text-[9px] text-mist">Road distance from {primary.name}</dt>
                <dd className="mt-1">
                  ≈ {l.roadDistanceKm} km <span className="text-mist">— {l.roadDistanceNote}</span>
                </dd>
              </div>
            )}
            {straight !== null && (
              <div className="col-span-2">
                <dt className="t-label !text-[9px] text-mist">Straight-line from {primary.name}</dt>
                <dd className="mt-1">≈ {straight.toFixed(1)} km</dd>
              </div>
            )}
            {!!l.infrastructure?.length && (
              <div className="col-span-2">
                <dt className="t-label !text-[9px] text-mist">Infrastructure</dt>
                <dd className="mt-1 text-bone/85">{l.infrastructure.join(" · ")}</dd>
              </div>
            )}
          </dl>
          <p className="mt-5 text-[11px] text-mist">
            Sources:{" "}
            {[l.source, ...(l.sources ?? []).filter((s) => s.url !== l.source.url)].filter((s) => s.url).map((s, i) => (
              <span key={s.url}>
                {i > 0 && " · "}
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-bone">
                  {s.name}
                </a>
              </span>
            ))}
            {l.verifiedOn && <> · checked {l.verifiedOn}</>}
          </p>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
