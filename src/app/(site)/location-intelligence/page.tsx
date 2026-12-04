import type { PropertyFull } from "@/lib/content/mappers";
import type { Metadata } from "next";
import SectionRenderer from "@/components/sections/SectionRenderer";
import MapPageExplorer from "@/components/gmap/MapPageExplorer";
import { Eyebrow, Reveal } from "@/components/ui/Reveal";
import { corridor, dataSources } from "@/data/geo";
import { kindLabel } from "@/data/locations";
import { getLocations, getPageSections, getProperties, getSeo, getSettings } from "@/lib/content";
import { defaultSeo } from "@/lib/content/defaults";
import { CORRIDOR_FIGURES } from "@/lib/content/figures";
import { formatCoord } from "@/lib/geo";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [seo, s] = await Promise.all([getSeo("page", "location-intelligence"), getSettings()]);
  const d = defaultSeo["location-intelligence"];
  return pageMetadata({ title: d.title, description: d.description, path: "/location-intelligence", seo, brand: s.brand.name });
}

const statusText = { existing: "Existing", "under-construction": "Under development", planned: "Planned" };

/** 04 — Location Intelligence (formerly /map; the page row keeps its permanent key "map"). */
export default async function LocationIntelligencePage() {
  const [sections, all, locations] = await Promise.all([getPageSections("location-intelligence"), getProperties(), getLocations()]);
  // Admin → property → Map & Location → "Show on the Location Intelligence map"
  const properties = (all as PropertyFull[]).filter((p) => p.map?.locationMap !== false);
  const slots = {
    mapEmbed: (
      <>
        <section className="pad-x" aria-label="Interactive map">
          <MapPageExplorer properties={properties} />
        </section>

        <section className="pad-x py-section grid grid-cols-12 gap-y-10" aria-labelledby="corridor-h">
          <div className="col-span-12 lg:col-span-4">
            <Eyebrow>Corridor distances</Eyebrow>
            <h2 id="corridor-h" className="t-sub mt-6 max-w-sm">
              Measured along the mapped N-5 — ≈ {CORRIDOR_FIGURES.totalKm} km from Quaidabad to Thatta.
            </h2>
            <p className="mt-4 max-w-sm text-sm text-mist">{corridor.method}</p>
          </div>
          <div className="col-span-12 overflow-x-auto lg:col-span-7 lg:col-start-6">
            <table className="w-full min-w-[420px] text-left text-sm">
              <caption className="sr-only">Road distances between corridor stops</caption>
              <thead>
                <tr className="t-label border-b hairline text-mist">
                  <th className="py-3 font-normal">From</th>
                  <th className="py-3 font-normal">To</th>
                  <th className="py-3 text-right font-normal">Distance</th>
                </tr>
              </thead>
              <tbody>
                {corridor.legs.map((l) => (
                  <tr key={l.from + l.to} className="border-b hairline">
                    <td className="py-4">{corridor.stops.find((s) => s.id === l.from)?.label}</td>
                    <td className="py-4">{corridor.stops.find((s) => s.id === l.to)?.label}</td>
                    <td className="py-4 text-right font-mono">≈ {l.km} km</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="pad-x border-t hairline py-20 md:py-24" aria-labelledby="loc-h">
          <Eyebrow>Location index</Eyebrow>
          <h2 id="loc-h" className="t-sub mt-6">
            Mapped locations
          </h2>
          <ul className="mt-10 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
            {locations.map((l) => (
              <li key={l.id} className="border-t hairline py-5">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className={`font-display text-xl font-light ${l.isBrand ? "text-gold" : ""}`}>{l.name}</h3>
                  <span className="t-label !text-[9px] text-mist">{kindLabel[l.kind] ?? l.kind}</span>
                </div>
                <p className="t-coord mt-1 text-mist">
                  {formatCoord(l.lng, l.lat)} {l.precision === "approximate" && "· approx."}
                </p>
                <p className="mt-2 text-sm text-mist">{l.summary}</p>
                {l.area && (
                  <p className="mt-2 text-sm">
                    {l.area.scope === "project" ? "Project allocation" : l.area.scope === "administrative" ? "Administrative area" : "Facility area"}: {l.area.value.toLocaleString("en-PK")}{" "}
                    {l.area.unit === "sq_km" ? "km²" : l.area.unit}
                  </p>
                )}
                <p className="mt-2 text-[11px] text-mist/70">
                  {statusText[l.status]} ·{" "}
                  <a className="underline" href={l.source.url} target="_blank" rel="noopener noreferrer">
                    source
                  </a>{" "}
                  · checked {l.verifiedOn}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section id="sources" className="pad-x scroll-mt-24 border-t hairline py-20 md:py-24" aria-labelledby="src-h">
          <Eyebrow>Data attribution</Eyebrow>
          <h2 id="src-h" className="t-sub mt-6">
            Sources &amp; last updated
          </h2>
          <Reveal>
            <ul className="mt-10 divide-y divide-[var(--color-line)] border-y hairline">
              {[
                ...dataSources,
                { name: "Sindh Economic Zones Management Company", use: "Dhabeji SEZ — 1,530-acre allocation, status and published distances", license: "Official source", url: "https://sezmc.gos.pk/projects/dhabeji-sez/", retrieved: "2026-11-28" },
                { name: "CPEC Secretariat", use: "Dhabeji SEZ project details (groundbreaking 15 July 2023)", license: "Official source", url: "https://cpec.gov.pk/project-details/54", retrieved: "2026-11-28" },
              ].map((s) => (
                <li key={s.name} className="grid gap-2 py-5 md:grid-cols-12">
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="hover:text-gold md:col-span-4">
                    {s.name}
                  </a>
                  <span className="text-sm text-mist md:col-span-5">{s.use}</span>
                  <span className="t-coord text-mist md:col-span-2">{s.license}</span>
                  <span className="t-coord text-mist md:col-span-1 md:text-right">{s.retrieved}</span>
                </li>
              ))}
            </ul>
          </Reveal>
          <p className="mt-6 max-w-2xl text-sm text-mist">
            Existing infrastructure is drawn from OpenStreetMap. Planned or proposed alignments are displayed only when linked to an official published source, and are styled as dashed lines.
            Development status for designated zones should be confirmed with the responsible authority.
          </p>
        </section>
      </>
    ),
  };
  return <SectionRenderer sections={sections ?? []} data={{ pageNumber: "04", slots }} />;
}
