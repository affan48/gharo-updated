"use client";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import type { Availability, Property, PropertyCategory } from "@/data/types";
import { availabilityLabel, categoryLabel, formatAcres, formatPKR, formatPrice } from "@/lib/format";
import { getLocation } from "@/data/locations";
import PropertyCard from "./PropertyCard";
import { ListingsMapLazy } from "@/components/map/LazyMaps";
import { GListingsMapLazy, SmartMap } from "@/components/gmap/Smart";
import type { MapListing } from "@/components/gmap/GListingsMap";

type Sort = "newest" | "price-asc" | "price-desc" | "area-desc" | "area-asc";
const AREA_STEPS = [0, 2, 5, 10, 25, 50];
const PRICE_STEPS = [0, 25_000_000, 50_000_000, 100_000_000, Infinity];

const priceOf = (p: Property) => (p.price.type === "asking" ? p.price.amountPKR : null);

export default function PropertyBrowser({ items, initialCategory }: { items: Property[]; initialCategory?: PropertyCategory }) {
  const [view, setView] = useState<"grid" | "map">("grid");
  const [q, setQ] = useState("");
  const [loc, setLoc] = useState("all");
  const [cat, setCat] = useState<PropertyCategory | "all">(initialCategory ?? "all");
  const [minArea, setMinArea] = useState(0);
  const [maxPrice, setMaxPrice] = useState(PRICE_STEPS.length - 1);
  const [avail, setAvail] = useState<Availability | "all">("all");
  const [includeOnRequest, setIncludeOnRequest] = useState(true);
  const [sort, setSort] = useState<Sort>("newest");
  const [drawer, setDrawer] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  const locOptions = useMemo(() => Array.from(new Set(items.map((p) => p.locationId))), [items]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const cap = PRICE_STEPS[maxPrice];
    const list = items.filter((p) => {
      if (term && !`${p.title} ${p.locality} ${categoryLabel[p.category]}`.toLowerCase().includes(term)) return false;
      if (loc !== "all" && p.locationId !== loc) return false;
      if (cat !== "all" && p.category !== cat) return false;
      if (p.areaAcres < AREA_STEPS[minArea]) return false;
      if (avail !== "all" && p.availability !== avail) return false;
      const pr = priceOf(p);
      if (pr === null) return includeOnRequest;
      return pr <= cap;
    });
    const by: Record<Sort, (a: Property, b: Property) => number> = {
      newest: (a, b) => b.listedOn.localeCompare(a.listedOn),
      "price-asc": (a, b) => (priceOf(a) ?? Infinity) - (priceOf(b) ?? Infinity),
      "price-desc": (a, b) => (priceOf(b) ?? -1) - (priceOf(a) ?? -1),
      "area-desc": (a, b) => b.areaAcres - a.areaAcres,
      "area-asc": (a, b) => a.areaAcres - b.areaAcres,
    };
    return [...list].sort(by[sort]);
  }, [items, q, loc, cat, minArea, maxPrice, avail, includeOnRequest, sort]);

  const reset = () => {
    setQ("");
    setLoc("all");
    setCat("all");
    setMinArea(0);
    setMaxPrice(PRICE_STEPS.length - 1);
    setAvail("all");
    setIncludeOnRequest(true);
    setSort("newest");
  };

  const sel = "field !py-2 text-[16px] md:text-sm";
  const active = [q, loc !== "all", cat !== "all", minArea > 0, maxPrice < PRICE_STEPS.length - 1, avail !== "all", !includeOnRequest].filter(Boolean).length;
  return (
    <div>
      {/* mobile: compact bar + drawer */}
      <div className="flex items-center justify-between gap-3 border-y hairline py-4 md:hidden">
        <button type="button" onClick={() => setDrawer(true)} className="t-label flex h-11 items-center gap-2 rounded-full border border-bone/25 px-5 text-bone" aria-expanded={drawer} aria-controls="property-filters">
          Filters{active ? ` · ${active}` : ""}
        </button>
        <p className="t-coord text-mist" aria-live="polite">
          {filtered.length} {filtered.length === 1 ? "result" : "results"}
        </p>
        <div className="flex border hairline p-1" role="radiogroup" aria-label="View mode">
          {(["grid", "map"] as const).map((v) => (
            <button key={v} type="button" role="radio" aria-checked={view === v} onClick={() => setView(v)} className={`t-label h-9 px-3 !text-[9px] ${view === v ? "bg-bone text-ink" : "text-bone"}`}>
              {v === "grid" ? "Grid" : "Map"}
            </button>
          ))}
        </div>
      </div>
      <form
        id="property-filters"
        data-lenis-prevent
        role="search"
        aria-label="Filter properties"
        onSubmit={(e) => e.preventDefault()}
        className={`${drawer ? "fixed inset-0 z-[140] grid content-start overflow-y-auto bg-ink p-5 pt-6" : "hidden"} grid-cols-2 gap-x-6 gap-y-6 md:static md:z-auto md:grid md:overflow-visible md:border-y md:border-line md:bg-transparent md:px-0 md:py-8 md:grid-cols-4 lg:grid-cols-8`}
      >
        <div className="col-span-2 flex items-center justify-between md:hidden">
          <p className="t-label text-gold">Filter land</p>
          <button type="button" onClick={() => setDrawer(false)} className="grid h-11 w-11 place-items-center text-mist" aria-label="Close filters">✕</button>
        </div>
        <label className="col-span-2">
          <span className="t-label text-mist">Search</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Title, locality…" className={sel} />
        </label>
        <label>
          <span className="t-label text-mist">Location</span>
          <select value={loc} onChange={(e) => setLoc(e.target.value)} className={sel}>
            <option value="all">All</option>
            {locOptions.map((id) => (
              <option key={id} value={id}>
                {getLocation(id)?.name ?? id}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="t-label text-mist">Category</span>
          <select value={cat} onChange={(e) => setCat(e.target.value as PropertyCategory | "all")} className={sel}>
            <option value="all">All</option>
            {(Object.keys(categoryLabel) as PropertyCategory[]).map((c) => (
              <option key={c} value={c}>
                {categoryLabel[c]}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="t-label text-mist">Min. area · {AREA_STEPS[minArea]} ac</span>
          <input type="range" min={0} max={AREA_STEPS.length - 1} value={minArea} onChange={(e) => setMinArea(+e.target.value)} className="range mt-5" />
        </label>
        <label>
          <span className="t-label text-mist">
            Max. price · {PRICE_STEPS[maxPrice] === Infinity ? "Any" : formatPKR(PRICE_STEPS[maxPrice]).replace("PKR ", "")}
          </span>
          <input type="range" min={1} max={PRICE_STEPS.length - 1} value={maxPrice} onChange={(e) => setMaxPrice(+e.target.value)} className="range mt-5" />
        </label>
        <label>
          <span className="t-label text-mist">Availability</span>
          <select value={avail} onChange={(e) => setAvail(e.target.value as Availability | "all")} className={sel}>
            <option value="all">All</option>
            {(Object.keys(availabilityLabel) as Availability[]).map((a) => (
              <option key={a} value={a}>
                {availabilityLabel[a]}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="t-label text-mist">Sort</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={sel}>
            <option value="newest">Newest</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="area-desc">Area: largest</option>
            <option value="area-asc">Area: smallest</option>
          </select>
        </label>
        <button type="button" onClick={() => setDrawer(false)} className="t-label col-span-2 mt-2 h-12 rounded-full bg-gold text-ink md:hidden">
          Show {filtered.length} {filtered.length === 1 ? "result" : "results"}
        </button>
        <div className="col-span-2 hidden flex-wrap items-center justify-between gap-4 md:col-span-4 md:flex lg:col-span-8">
          <label className="flex items-center gap-3 text-sm text-mist">
            <input type="checkbox" checked={includeOnRequest} onChange={(e) => setIncludeOnRequest(e.target.checked)} className="h-4 w-4 accent-[#B9A17C]" />
            Include “price on request”
          </label>
          <div className="flex items-center gap-4">
            <p className="t-coord text-mist" aria-live="polite">
              {filtered.length} {filtered.length === 1 ? "result" : "results"}
            </p>
            <button type="button" onClick={reset} className="t-label text-mist underline-offset-4 hover:text-bone hover:underline">
              Clear
            </button>
            <div className="flex border hairline p-1" role="radiogroup" aria-label="View mode">
              {(["grid", "map"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={view === v}
                  onClick={() => setView(v)}
                  className={`t-label px-4 py-2 !text-[9px] ${view === v ? "bg-bone text-ink" : "text-bone"}`}
                >
                  {v === "grid" ? "Grid" : "Map"}
                </button>
              ))}
            </div>
          </div>
        </div>
      </form>

      <div className="mt-12">
        {view === "grid" ? (
          filtered.length ? (
            <motion.ul layout className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 md:gap-8">
              <AnimatePresence mode="popLayout">
                {filtered.map((p) => (
                  <motion.li
                    key={p.slug}
                    layout
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <PropertyCard p={p} />
                  </motion.li>
                ))}
              </AnimatePresence>
            </motion.ul>
          ) : (
            <div className="border hairline px-6 py-20 text-center">
              <p className="t-sub">No land matches these filters.</p>
              <button onClick={reset} className="t-label mt-6 text-gold underline-offset-4 hover:underline">
                Clear filters
              </button>
            </div>
          )
        ) : (
          <div>
            <div className="relative h-[68svh] min-h-[440px] border hairline">
              <SmartMap
                surface="listings"
                fallback={<ListingsMapLazy items={filtered} />}
                google={({ mode, onFail }) => (
                  <GListingsMapLazy items={toMapListings(filtered)} mode={mode === "3d" || mode === "inherit" ? "hybrid" : (mode as "hybrid")} selectedId={selected} onSelect={setSelected} onFail={onFail} />
                )}
              />
            </div>
            {/* listings synchronised with the map markers */}
            <ul className="no-scrollbar mt-3 flex snap-x gap-3 overflow-x-auto pb-2" aria-label="Listings on the map">
              {filtered.map((p) => (
                <li key={p.slug} className="snap-start">
                  <button
                    type="button"
                    onClick={() => setSelected((s) => (s === p.slug ? null : p.slug))}
                    aria-pressed={selected === p.slug}
                    className={`block w-60 border px-4 py-3 text-left transition-colors ${selected === p.slug ? "border-gold bg-ink-2" : "hairline hover:border-bone/40"}`}
                  >
                    <span className="block truncate text-sm text-bone">{p.title}</span>
                    <span className="mt-1 block text-xs text-mist">
                      {formatAcres(p.areaAcres)} · {formatPrice(p.price)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

const toMapListings = (list: Property[]): MapListing[] =>
  list.map((p) => ({
    id: p.slug,
    title: p.title,
    lat: p.lat,
    lng: p.lng,
    href: `/properties/${p.slug}`,
    image: p.images[0],
    category: categoryLabel[p.category],
    location: p.locality,
    area: formatAcres(p.areaAcres),
    price: formatPrice(p.price),
    availability: p.availability,
    isDemo: p.isDemo,
  }));
