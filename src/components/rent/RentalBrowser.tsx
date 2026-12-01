"use client";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import type { Rental, RentalCategory, RentTerm } from "@/data/types";
import { formatPKR, rentalCategoryLabel } from "@/lib/format";
import { getLocation } from "@/data/locations";
import { DemoBadge } from "@/components/ui/Reveal";
import { GListingsMapLazy, SmartMap } from "@/components/gmap/Smart";
import type { MapListing } from "@/components/gmap/GListingsMap";

const SIZE_STEPS = [0, 10_000, 25_000, 50_000, 100_000, 250_000];
const RENT_STEPS = [0, 100_000, 250_000, 500_000, Infinity]; // monthly-equivalent PKR

const monthly = (r: Rental) => ("type" in r.rent ? null : r.rent.term === "monthly" ? r.rent.amountPKR : r.rent.amountPKR / 12);

export default function RentalBrowser({ items }: { items: Rental[] }) {
  const [loc, setLoc] = useState("all");
  const [cat, setCat] = useState<RentalCategory | "all">("all");
  const [minSize, setMinSize] = useState(0);
  const [maxRent, setMaxRent] = useState(RENT_STEPS.length - 1);
  const [term, setTerm] = useState<RentTerm | "all">("all");
  const [showMap, setShowMap] = useState(false); // map loads only when the visitor opens it
  const locs = useMemo(() => Array.from(new Set(items.map((i) => i.locationId))), [items]);
  const cats = useMemo(() => Array.from(new Set(items.map((i) => i.category))), [items]);

  const list = items.filter((r) => {
    if (loc !== "all" && r.locationId !== loc) return false;
    if (cat !== "all" && r.category !== cat) return false;
    if (r.areaSqft < SIZE_STEPS[minSize]) return false;
    if (term !== "all" && ("type" in r.rent || r.rent.term !== term)) return false;
    const m = monthly(r);
    if (m !== null && m > RENT_STEPS[maxRent]) return false;
    return true;
  });

  const f = "field !py-2 text-sm";
  return (
    <div>
      <form onSubmit={(e) => e.preventDefault()} aria-label="Filter rentals" className="grid grid-cols-2 gap-6 border-y hairline py-8 md:grid-cols-5">
        <label>
          <span className="t-label text-mist">Location</span>
          <select className={f} value={loc} onChange={(e) => setLoc(e.target.value)}>
            <option value="all">All</option>
            {locs.map((l) => (
              <option key={l} value={l}>
                {getLocation(l)?.name ?? l}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="t-label text-mist">Property type</span>
          <select className={f} value={cat} onChange={(e) => setCat(e.target.value as RentalCategory | "all")}>
            <option value="all">All</option>
            {cats.map((c) => (
              <option key={c} value={c}>
                {rentalCategoryLabel[c]}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="t-label text-mist">Min. size · {SIZE_STEPS[minSize].toLocaleString()} sq ft</span>
          <input type="range" className="range mt-5" min={0} max={SIZE_STEPS.length - 1} value={minSize} onChange={(e) => setMinSize(+e.target.value)} />
        </label>
        <label>
          <span className="t-label text-mist">
            Max. rent / month · {RENT_STEPS[maxRent] === Infinity ? "Any" : formatPKR(RENT_STEPS[maxRent]).replace("PKR ", "")}
          </span>
          <input type="range" className="range mt-5" min={1} max={RENT_STEPS.length - 1} value={maxRent} onChange={(e) => setMaxRent(+e.target.value)} />
        </label>
        <fieldset>
          <legend className="t-label text-mist">Term</legend>
          <div className="mt-2 flex border hairline p-1">
            {(["all", "monthly", "yearly"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTerm(t)}
                aria-pressed={term === t}
                className={`t-label flex-1 px-2 py-2 !text-[9px] ${term === t ? "bg-bone text-ink" : "text-bone"}`}
              >
                {t}
              </button>
            ))}
          </div>
        </fieldset>
      </form>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="t-coord text-mist" aria-live="polite">
          {list.length} {list.length === 1 ? "space" : "spaces"}
        </p>
        <button type="button" onClick={() => setShowMap((v) => !v)} aria-expanded={showMap} className="t-label min-h-10 rounded-full border border-bone/25 px-4 !text-[10px] text-bone hover:border-gold hover:text-gold">
          {showMap ? "Hide map" : "Show on map"}
        </button>
      </div>
      {showMap && (
        <div className="relative mt-6 h-[60svh] min-h-[380px] border hairline">
          <SmartMap
            surface="rentals"
            fallback={<p className="grid h-full place-items-center p-6 text-sm text-mist">The interactive map is unavailable — use the directions links on each listing.</p>}
            google={({ mode, onFail }) => <GListingsMapLazy items={toRentalListings(list)} mode={mode === "3d" || mode === "inherit" ? "hybrid" : (mode as "hybrid")} onFail={onFail} label="Map of rental spaces" />}
          />
        </div>
      )}
      <motion.ul layout className="mt-8 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {list.map((r) => (
            <motion.li
              key={r.slug}
              layout
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="group"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-surface">
                <Image
                  src={r.image}
                  alt=""
                  fill
                  sizes="(min-width:1024px) 33vw, 50vw"
                  className="object-cover transition-transform duration-[1.4s] ease-[var(--ease-cine)] group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/80 to-transparent" />
                {r.isDemo && <DemoBadge className="absolute left-4 top-4" />}
              </div>
              <div className="mt-5 flex items-start justify-between gap-4">
                <div>
                  <p className="t-label text-gold">{rentalCategoryLabel[r.category]}</p>
                  <h3 className="mt-2 font-display text-2xl font-light tracking-[-0.02em]">{r.title}</h3>
                  <p className="t-coord mt-1 text-mist">
                    {r.locality} · {r.areaLabel}
                  </p>
                </div>
                <p className="text-right text-sm">
                  {"type" in r.rent ? "On request" : formatPKR(r.rent.amountPKR)}
                  {!("type" in r.rent) && <span className="block text-xs text-mist">per {r.rent.term === "monthly" ? "month" : "year"}</span>}
                </p>
              </div>
              <p className="mt-3 text-xs text-mist">
                Available from {new Date(r.availableFrom).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" })}
              </p>
              <div className="mt-5 flex gap-5 border-t hairline pt-4">
                <Link href={`/contact?type=rental-inquiry&property=${r.slug}`} className="t-label text-bone hover:text-gold" data-cursor="link">
                  Request rental details →
                </Link>
                <Link href={`/contact?type=site-visit&property=${r.slug}`} className="t-label text-mist hover:text-gold" data-cursor="link">
                  Schedule a visit
                </Link>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
      {list.length === 0 && <p className="border hairline px-6 py-16 text-center text-mist">No spaces match these filters.</p>}
    </div>
  );
}

/** Rentals with their own coordinates use them; otherwise the locality centre is used and labelled approximate. */
const toRentalListings = (list: Rental[]): MapListing[] =>
  list.flatMap((r) => {
    const own = r as Rental & { lat?: number; lng?: number };
    const l = getLocation(r.locationId);
    const exact = Number.isFinite(own.lat) && Number.isFinite(own.lng);
    const lat = exact ? (own.lat as number) : l?.lat;
    const lng = exact ? (own.lng as number) : l?.lng;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return [];
    return [
      {
        id: r.slug,
        title: r.title,
        lat: lat as number,
        lng: lng as number,
        href: `/contact?type=rental-inquiry&property=${encodeURIComponent(r.slug)}`,
        image: r.image,
        category: rentalCategoryLabel[r.category],
        location: exact ? r.locality : `${r.locality} (approximate — locality centre)`,
        area: r.areaLabel,
        price: "type" in r.rent ? "On request" : `${formatPKR(r.rent.amountPKR)} / ${r.rent.term === "monthly" ? "month" : "year"}`,
        isDemo: r.isDemo,
      },
    ];
  });
