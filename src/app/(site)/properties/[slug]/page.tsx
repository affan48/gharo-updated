import type { Metadata } from "next";
import { whatsappLink } from "@/lib/contact";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import Gallery from "@/components/properties/Gallery";
import PropertyCard from "@/components/properties/PropertyCard";
import PropertyLocation from "@/components/gmap/PropertyLocation";
import LandCuttingLazy from "@/components/land/LandCuttingLazy";
import { LocationActions } from "@/components/gmap/shared";
import MagneticButton from "@/components/ui/MagneticButton";
import { DemoBadge, Eyebrow, Reveal, RevealText } from "@/components/ui/Reveal";
import { corridor } from "@/data/geo";
import { getLandProjectForProperty, getLocations, getProperties, getProperty, getRedirect, getSeo, getSettings } from "@/lib/content";
import type { PropertyFull } from "@/lib/content/mappers";
import { availabilityLabel, categoryLabel, formatAcres, formatPrice } from "@/lib/format";
import { formatCoord, haversineKm } from "@/lib/geo";
import { seoSchema } from "@/lib/content/schema";
import { pageMetadata, SITE_URL } from "@/lib/seo";
import { AREA_UNIT_LABEL } from "@/lib/units";

type Params = { slug: string };

export async function generateStaticParams(): Promise<Params[]> {
  return (await getProperties()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const [p, seo, s] = await Promise.all([getProperty(slug), getSeo("property", slug), getSettings()]);
  if (!p) return { title: "Property not found" };
  return pageMetadata({
    title: `${p.title}${p.isDemo ? " (Demonstration)" : ""}`,
    description: `${categoryLabel[p.category]} · ${formatAcres(p.areaAcres)} · ${p.locality}. ${p.summary}`,
    path: `/properties/${p.slug}`,
    image: p.images[0],
    // demonstration (unverified) listings are kept out of search indexes
    seo: p.isDemo ? seoSchema.parse({ ...(seo ?? {}), noindex: true }) : seo,
    brand: s.brand.name,
  });
}

const docLabel = { "not-provided": "Not provided", "provided-unverified": "Provided — not independently verified", "independently-verified": "Independently verified" };

function distanceToCorridorKm(lng: number, lat: number) {
  let best = Infinity;
  for (let i = 1; i < corridor.path.length; i++) {
    const [a, b] = [corridor.path[i - 1], corridor.path[i]];
    for (let t = 0; t <= 1; t += 0.1) best = Math.min(best, haversineKm([lng, lat], [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]));
  }
  return best;
}

/** Coordinates are usable only when finite, in range and not the 0,0 "unset" default. */
function hasCoords(lat: number, lng: number) {
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);
}

export default async function PropertyPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const p = (await getProperty(slug)) as PropertyFull | null;
  if (!p) {
    const r = await getRedirect(`/properties/${slug}`);
    if (r) permanentRedirect(r.to);
    notFound();
  }
  const [all, locations, project, settings] = await Promise.all([getProperties(), getLocations(), getLandProjectForProperty(p.slug), getSettings()]);
  const primary = locations.find((l) => l.id === settings.map.primaryLocationId) ?? locations.find((l) => l.isBrand) ?? locations[0];
  const loc = locations.find((l) => l.id === p.locationId);
  // land cutting (subdivision) explorer only when the admin enabled subdivision for THIS property and it has a
  // real land project with plots — independent properties are never subdivided automatically, nothing is fabricated
  const land = p.map?.subdivision && project && project.parcels.length > 0 ? project : null;
  const located = hasCoords(p.lat, p.lng);
  const toCorridor = located ? distanceToCorridorKm(p.lng, p.lat) : null;
  const nearby = locations
    .filter((l) => located && ["karachi", "port-qasim", "dhabeji", "gharo", "thatta"].includes(l.id) && l.id !== p.locationId)
    .map((l) => ({ l, km: haversineKm([p.lng, p.lat], [l.lng, l.lat]) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, 4);
  const related = all.filter((x) => x.slug !== p.slug && (x.category === p.category || x.locationId === p.locationId)).slice(0, 3);
  const enquiry = `Hello ${settings.brand.name}, I would like details on "${p.title}" (${p.slug}).`;
  const wa = whatsappLink(settings.contact, enquiry); // "" when no confirmed WhatsApp number is configured
  const jsonLd = !p.isDemo && {
    "@context": "https://schema.org",
    "@type": "Place",
    name: p.title,
    description: p.summary,
    url: `${SITE_URL}/properties/${p.slug}`,
    image: p.images.map((i) => (i.startsWith("http") ? i : `${SITE_URL}${i}`)),
    ...(located ? { geo: { "@type": "GeoCoordinates", latitude: p.lat, longitude: p.lng } } : {}),
    address: { "@type": "PostalAddress", ...(p.address ? { streetAddress: p.address } : {}), addressLocality: p.locality, addressRegion: "Sindh", addressCountry: "PK" },
  };

  return (
    <article>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
      <div className="relative">
        <Gallery images={p.images} alts={p.imageAlts} title={p.title} />
        <div className="pad-x pointer-events-none absolute inset-x-0 bottom-24 md:bottom-16">
          <div className="flex flex-wrap items-center gap-3">
            {p.isDemo && <DemoBadge />}
            <span className="t-label text-mist">{categoryLabel[p.category]}</span>
            <span className={`t-label ${p.availability === "available" ? "text-gold" : "text-mist"}`}>● {availabilityLabel[p.availability]}</span>
            {p.propertyCode && <span className="t-coord text-mist">ID {p.propertyCode}</span>}
          </div>
          <RevealText as="h1" waitForIntro className="t-hero mt-5 max-w-5xl md:mt-6" lines={[p.title]} />
          <p className="t-coord mt-4 text-mist">
            {p.locality}
            {located && <> · {formatCoord(p.lng, p.lat)}</>}
          </p>
        </div>
      </div>

      <section className="pad-x grid grid-cols-12 gap-y-12 py-16 md:py-28">
        <div className="col-span-12 lg:col-span-7">
          <Eyebrow>Overview</Eyebrow>
          <p className="t-sub mt-6 max-w-2xl md:mt-8">{p.summary}</p>
          {p.description && p.description !== p.summary && (
            <div className="mt-6 max-w-2xl space-y-4 text-mist">
              {p.description.split(/\n{2,}/).map((t, i) => (
                <p key={i}>{t}</p>
              ))}
            </div>
          )}
          {p.highlights.length > 0 && (
            <ul className="mt-8 space-y-3 text-mist md:mt-10">
              {p.highlights.map((h) => (
                <li key={h} className="flex gap-4">
                  <span className="mt-3 h-px w-6 shrink-0 bg-gold" />
                  {h}
                </li>
              ))}
            </ul>
          )}
          {!!p.amenities?.length && (
            <div className="mt-10">
              <p className="t-label text-mist">Amenities</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {p.amenities.map((a) => (
                  <li key={a} className="rounded-full border hairline px-3 py-1 text-sm">
                    {a}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {p.isDemo && (
            <p className="mt-10 border-l border-gold/60 pl-5 text-sm text-mist">
              This is a <span className="text-gold">demonstration listing</span>. Details, price and boundaries are illustrative and do not describe a property offered for sale.
            </p>
          )}
        </div>

        <aside className="col-span-12 lg:col-span-4 lg:col-start-9">
          <dl className="divide-y divide-[var(--color-line)] border-y hairline">
            {(
              [
                ["Property type", categoryLabel[p.category]],
                ["Land size", p.areaValue && p.areaUnit && p.areaUnit !== "acres" ? `${p.areaValue.toLocaleString("en-PK")} ${AREA_UNIT_LABEL[p.areaUnit]} (${formatAcres(p.areaAcres)})` : formatAcres(p.areaAcres)],
                ["Price", formatPrice(p.price)],
                ["Availability", availabilityLabel[p.availability]],
                ["Location", `${p.locality}${loc ? ` (${loc.name})` : ""}`],
                ...(p.roadAccess ? ([["Road access", p.roadAccess]] as [string, string][]) : []),
              ] as [string, string][]
            ).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-6 py-4">
                <dt className="t-label text-mist">{k}</dt>
                <dd className="text-right">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-8 flex flex-col gap-3">
            <MagneticButton href={`/contact?type=land-purchase&property=${p.slug}`} className="w-full [&>*]:w-full">
              Request Details
            </MagneticButton>
            <MagneticButton href={`/contact?type=site-visit&property=${p.slug}`} variant="outline" className="w-full [&>*]:w-full">
              Schedule Site Visit
            </MagneticButton>
            {wa && (
              <MagneticButton href={wa} external variant="ghost" className="w-full [&>*]:w-full">
                Enquire on WhatsApp
              </MagneticButton>
            )}
          </div>
        </aside>
      </section>

      {p.videoUrl && (
        <section className="pad-x pb-16" aria-label="Property video">
          <video className="aspect-video w-full bg-ink-2 object-cover" src={p.videoUrl} controls preload="metadata" playsInline />
        </section>
      )}

      <section className="pad-x grid grid-cols-12 gap-y-10 border-t hairline py-16 md:py-20" aria-labelledby="loc-h">
        <div className="col-span-12 lg:col-span-5">
          <Eyebrow>Location &amp; connectivity</Eyebrow>
          <h2 id="loc-h" className="t-sub mt-6">
            {p.locality}
          </h2>
          {p.address && <p className="mt-4 max-w-md text-mist">{p.address}</p>}
          {located ? (
            <>
              <p className="t-coord mt-4 text-mist">{formatCoord(p.lng, p.lat)}</p>
              <LocationActions lat={p.lat} lng={p.lng} label={p.title} className="mt-8" />
            </>
          ) : (
            <p className="mt-6 max-w-md text-sm text-mist">Exact coordinates for this property have not been published yet. Contact us for directions or to arrange a site visit.</p>
          )}
        </div>
        {located && (
          <div className="col-span-12 lg:col-span-6 lg:col-start-7">
            <dl className="space-y-4 text-sm">
              {toCorridor != null && (
                <div className="flex justify-between gap-4 border-b hairline pb-3">
                  <dt className="text-mist">To mapped N-5 alignment</dt>
                  <dd className="text-right">≈ {toCorridor.toFixed(1)} km (straight-line)</dd>
                </div>
              )}
              {loc?.roadDistanceKm != null && primary && loc.id !== primary.id && (
                <div className="flex justify-between gap-4 border-b hairline pb-3">
                  <dt className="text-mist">
                    {loc.name} ↔ {primary.name} via N-5
                  </dt>
                  <dd>≈ {loc.roadDistanceKm} km</dd>
                </div>
              )}
              {nearby.map(({ l, km }) => (
                <div key={l.id} className="flex justify-between gap-4 border-b hairline pb-3">
                  <dt className="text-mist">To {l.name}</dt>
                  <dd className="text-right">≈ {km.toFixed(1)} km (straight-line)</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-[11px] text-mist/70">Straight-line distances are computed from the property coordinates; only distances labelled “via N-5” are road distances. Use Get directions for an exact route.</p>
          </div>
        )}
      </section>

      {/* the single per-property map: land cutting explorer when plots exist, otherwise the property location */}
      <section className="pad-x pb-16 md:pb-20" aria-labelledby="map-h">
        {land ? (
          <>
            <Eyebrow>Land cutting explorer</Eyebrow>
            <h2 id="map-h" className="t-sub mb-6 mt-6 md:mb-8">
              Fly to the land and explore its layout
            </h2>
            <LandCuttingLazy project={land} propertyTitle={p.title} height="min(78svh, 760px)" site={located ? { lat: p.lat, lng: p.lng, label: p.title } : undefined} />
          </>
        ) : (
          <>
            <Eyebrow>Interactive location</Eyebrow>
            <h2 id="map-h" className="t-sub mb-6 mt-6 md:mb-8">
              Explore the Property Location
            </h2>
            {located ? (
              <PropertyLocation lat={p.lat} lng={p.lng} label={p.title} polygon={p.map?.boundary === false ? undefined : p.parcel?.polygon} surveyed={p.parcel?.surveyed} showActions={false} className="h-[60svh] min-h-[380px] md:h-[72svh] md:min-h-[480px]" />
            ) : (
              <div role="status" className="grid min-h-[220px] place-items-center border hairline bg-ink-2 p-8 text-center">
                <div>
                  <p className="font-display text-xl font-light">Location unavailable</p>
                  <p className="mt-2 text-sm text-mist">The map location for this property has not been published yet.</p>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      <section className="pad-x grid grid-cols-12 gap-y-8 border-t hairline py-16 md:py-20" aria-labelledby="doc-h">
        <div className="col-span-12 lg:col-span-4">
          <Eyebrow>Documentation</Eyebrow>
          <h2 id="doc-h" className="t-sub mt-6">
            {docLabel[p.documentation.status]}
          </h2>
        </div>
        <Reveal className="col-span-12 lg:col-span-7 lg:col-start-6">
          <p className="text-mist">{p.documentation.note || "Documentation details will be shared on request."}</p>
          <p className="mt-4 text-sm text-mist/80">
            {settings.brand.name} does not represent ownership verification or legal approval. We guide you through documentation and coordinate with licensed professionals — see{" "}
            <Link href="/services#documentation-transfer" className="text-bone underline underline-offset-4 hover:text-gold">
              Documentation &amp; Transfer Assistance
            </Link>
            .
          </p>
        </Reveal>
      </section>

      <section className="pad-x border-t hairline py-16 md:py-20" aria-labelledby="enq-h">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <Eyebrow>Enquiry</Eyebrow>
            <h2 id="enq-h" className="t-sub mt-6 max-w-xl">
              Interested in {p.title}?
            </h2>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <MagneticButton href={`/contact?type=land-purchase&property=${p.slug}`}>Request Details</MagneticButton>
            <MagneticButton href={`/contact?type=site-visit&property=${p.slug}`} variant="outline">
              Schedule Site Visit
            </MagneticButton>
            {wa && (
              <MagneticButton href={wa} external variant="ghost">
                Enquire on WhatsApp
              </MagneticButton>
            )}
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="pad-x border-t hairline py-16 md:py-20" aria-labelledby="rel-h">
          <h2 id="rel-h" className="t-sub mb-10">
            Related land
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => (
              <PropertyCard key={r.slug} p={r} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
