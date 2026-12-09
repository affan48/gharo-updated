import { LAND_EXPLORER_DESCRIPTION } from "@/lib/explorer";
import type { Chapter, NavItem, SectionType, SeoMeta } from "./schema";
import { DEFAULT_POLICIES, policyContent } from "./policies";
import { parseSectionContent, parseSettings, chapterSchema, seoSchema } from "./schema";
import type { LandParcel, LandProject } from "@/data/types";
import { properties } from "@/data/properties";
import { CORRIDOR_FIGURES, legKm } from "./figures";

/**
 * Default content (final 2026-12 content release). Used as
 *  (1) the fallback when the MySQL database (DATABASE_URL) is not configured, and
 *  (2) the seed for the database (prisma/seed-data.ts → prisma/seed.ts and database/gharo-properties.sql).
 */

const totalKm = CORRIDOR_FIGURES.totalKm;
export { CORRIDOR_FIGURES };

export const FOOTER_DESCRIPTION =
  "Gharo Properties provides land consultancy, transaction coordination, documentation assistance and development guidance across Gharo, Dhabeji, Thatta and surrounding regions.";
export const SITE_DISCLAIMER =
  "Property information, boundaries and infrastructure details are provided for general guidance and remain subject to independent verification, applicable approvals and documentation review.";
export const OVERSEAS_WA_MESSAGE =
  "Hello Gharo Properties, I am based overseas and would like assistance regarding a property in Pakistan. Please share the consultation process.";
export const DOCUMENTATION_WA_MESSAGE = "Hello Gharo Properties, I would like to discuss a land documentation / mutation issue.";

export const defaultSettings = parseSettings({
  brand: {
    description:
      "Established in 2003, Gharo Properties provides land sales, documentation assistance, industrial and commercial land solutions, and development guidance across Gharo and surrounding regions.",
  },
  footer: {
    description: FOOTER_DESCRIPTION,
    copyright: "© {year} Gharo Properties. All rights reserved.",
    columns: [],
  },
});

/** Seven primary pages. `seedKey` keeps the database row identity of the item it replaces (About → Why Gharo?, Map → Location Intelligence, Rent → Investment Insights). */
export const defaultNavigation: (NavItem & { seedKey: string })[] = [
  { label: "Home", href: "/", image: "/images/aerial/gharo.webp", seedKey: "/" },
  { label: "Why Gharo?", href: "/why-gharo", image: "/images/aerial/thatta.webp", seedKey: "/about" },
  { label: "Properties", href: "/properties", image: "/images/aerial/dhabeji.webp", seedKey: "/properties" },
  { label: "Location Intelligence", href: "/location-intelligence", image: "/images/aerial/region.webp", seedKey: "/map" },
  { label: "Investment Insights", href: "/investment-insights", image: "/images/aerial/port-qasim.webp", seedKey: "/rent" },
  { label: "Our Services", href: "/services", image: "/images/aerial/fields.webp", seedKey: "/services" },
  { label: "Contact", href: "/contact", image: "/images/aerial/coast.webp", seedKey: "/contact" },
].map((n, i) => ({ id: `nav-${i + 1}`, visible: true, position: i, ...n }));

/* ------------------------------ Pages ------------------------------ */

/**
 * System pages. `key` is the permanent identity used for database ids (sections, page rows); `slug` is the public URL.
 * Location Intelligence keeps key "map" so existing installations keep their map page content after the URL change.
 * Rent is a retained secondary route (not in the primary navigation).
 */
export const SYSTEM_PAGES = [
  { key: "", slug: "", title: "Home", n: "01" },
  { key: "why-gharo", slug: "why-gharo", title: "Why Gharo?", n: "02" },
  { key: "properties", slug: "properties", title: "Properties", n: "03" },
  { key: "map", slug: "location-intelligence", title: "Location Intelligence", n: "04" },
  { key: "investment-insights", slug: "investment-insights", title: "Investment Insights", n: "05" },
  { key: "services", slug: "services", title: "Our Services", n: "06" },
  { key: "contact", slug: "contact", title: "Contact", n: "07" },
  { key: "rent", slug: "rent", title: "Rent", n: "" },
] as const;
/** Old URLs that now redirect (kept reserved so no custom page can take them). */
export const RETIRED_SLUGS = ["about", "map"] as const;
export const pageKeyOf = (slug: string) => SYSTEM_PAGES.find((p) => p.slug === slug)?.key ?? slug;

type Seed = { key: string; type: SectionType; content: Record<string, unknown> };

const home: Seed[] = [
  {
    key: "hero",
    type: "hero",
    content: {
      heroMode: "3d",
      eyebrow: "Gharo Properties | Est. 2003",
      headline: "Beyond Land.\nTowards\nOpportunity.",
      mutedFrom: 1,
      subheadline:
        "Explore agricultural, residential, commercial and industrial land opportunities across Gharo and surrounding regions through local expertise, regional knowledge and informed real estate guidance.",
      ctaLabel: "Explore Opportunities",
      ctaHref: "/properties",
      cta2Label: "Schedule a Consultation",
      cta2Href: "/contact?type=general-consultation#enquiry",
      backgroundImage: "/images/aerial/gharo.webp",
      imageAlt: "Satellite view of Gharo, Gharo Creek and the N-5",
      overlayOpacity: 0.45,
    },
  },
  {
    key: "intro",
    type: "intro",
    content: {
      eyebrow: "A Different Perspective",
      headline: "Land Is Only\nThe Beginning.",
      subheadline:
        "Established in {established}, Gharo Properties brings over two decades of on-ground experience in land transactions and consultancy across Gharo, Dhabeji and Thatta.",
      description:
        "We help landowners, investors and businesses navigate property decisions through local market knowledge, documentation assistance and professional coordination.",
      statement: "Local Experience. Informed Decisions.",
      items: [
        { n: "", title: "Established in {established} · {years} years of local experience" },
        { n: "", title: "Local and regional land expertise" },
        { n: "", title: "Documentation and transfer assistance" },
        { n: "", title: "Agricultural, residential, commercial and industrial land" },
        { n: "", title: "Support for investors and landowners" },
      ],
      image: "/images/aerial/corridor.webp",
      imageAlt: "Satellite view of the N-5 corridor near Gharo",
      image2: "/images/aerial/gharo.webp",
      image2Alt: "Satellite view of Gharo town and Gharo Creek",
      showCounters: true,
    },
  },
  {
    key: "connectivity",
    type: "connectivity",
    content: {
      eyebrow: "The Corridor",
      headline: "Connected by Geography.\nShaped by Opportunity.",
      subheadline: "Explore how Gharo connects to Karachi's industrial economy through major highways, transport networks and surrounding commercial centres.",
      ctaLabel: "Explore Gharo Properties",
      ctaHref: "/properties",
      cta2Label: "Explore Location Intelligence",
      cta2Href: "/location-intelligence",
    },
  },
  {
    key: "why",
    type: "why",
    content: {
      eyebrow: "Why Gharo",
      items: [
        {
          n: "01",
          title: "Regional Connectivity",
          text: "Gharo connects to the Karachi–Thatta corridor through N-5 and surrounding regional roads, making accessibility an important consideration for agricultural, residential, commercial and industrial land.",
          image: "/images/aerial/corridor.webp",
          highlight: ["karachi", "thatta"],
        },
        { n: "02", title: "Industrial Development", text: "Dhabeji SEZ and developing manufacturing initiatives contribute to the region's evolving industrial landscape.", image: "/images/aerial/dhabeji.webp", highlight: ["dhabeji", "port-qasim", "z:industrial"] },
        { n: "03", title: "Port Accessibility", text: "Port Qasim provides an established shipping and industrial ecosystem relevant to businesses assessing logistics and manufacturing locations.", image: "/images/aerial/port-qasim.webp", highlight: ["port-qasim", "z:port"] },
        {
          n: "04",
          title: "Infrastructure & Regional Activity",
          text: "Transport links, industrial developments and established renewable-energy activity are important factors to evaluate. Project progress and site-level infrastructure should be independently assessed.",
          image: "/images/aerial/fields.webp",
          highlight: ["jhimpir", "z:wind"],
        },
      ],
      ctaLabel: "Understand Why Gharo Matters",
      ctaHref: "/why-gharo",
    },
  },
  {
    key: "documentation",
    type: "documentation",
    content: {
      eyebrow: "Documentation & Transfer Assistance",
      headline: "Documents Cancelled?\nMutation Stuck?",
      mutedFrom: 1,
      description:
        "Land ownership and transfer complications can delay important property decisions. Gharo Properties helps landowners understand documentation issues and coordinate the appropriate next steps.",
      items: [
        { n: "01", title: "Cancelled or disputed documents" },
        { n: "02", title: "Rejected or pending mutations" },
        { n: "03", title: "Ownership-record discrepancies" },
        { n: "04", title: "Pending land transfers" },
        { n: "05", title: "Documentation review and coordination" },
      ],
      statement: "Every case is different. Assistance is provided subject to document review, applicable procedures and the requirements of relevant authorities.",
      ctaLabel: "Discuss Your Documentation Issue",
      ctaHref: "/contact?type=documentation#enquiry",
      cta2Label: "Explore Documentation Services",
      cta2Href: "/services#documentation-transfer",
      whatsappMessage: DOCUMENTATION_WA_MESSAGE,
    },
  },
  {
    key: "featured",
    type: "featured",
    content: {
      eyebrow: "Featured Land",
      headline: "Selected\nOpportunities.",
      description:
        "Explore available agricultural, residential, commercial and industrial land with information on location, area, accessibility, intended use and available documentation.",
      ctaLabel: "View All Properties",
      ctaHref: "/properties",
      limit: 4,
    },
  },
  {
    key: "land",
    type: "landExplorer",
    content: {
      eyebrow: "Interactive Land Explorer",
      headline: "See The Land\nDifferently.",
      description: LAND_EXPLORER_DESCRIPTION,
    },
  },
  {
    key: "services",
    type: "services",
    content: {
      eyebrow: "Our Services",
      headline: "Expertise\nBeyond Land.",
      description: "Our services address different stages of land ownership, acquisition, development and marketing.",
      ctaLabel: "Explore Our Services",
      ctaHref: "/services",
    },
  },
  {
    key: "philosophy",
    type: "philosophy",
    content: {
      eyebrow: "Investment Philosophy",
      headline: "Invest With\nPerspective.",
      subheadline: "An informed land decision requires more than location and asking price.",
      description:
        "Ownership records, legal access, permitted land use, utilities, physical site conditions and total acquisition costs should all be evaluated before purchasing property.",
      ctaLabel: "Explore Investment Insights",
      ctaHref: "/investment-insights",
      backgroundImage: "/images/aerial/coast.webp",
      align: "center",
      overlayOpacity: 0.6,
    },
  },
  {
    key: "overseas",
    type: "overseas",
    content: {
      eyebrow: "For Overseas Pakistanis",
      headline: "Closer to Home.\nWherever You Are.",
      mutedFrom: 1,
      subheadline: "Living abroad should not prevent you from making informed property decisions in Pakistan.",
      description:
        "Gharo Properties helps overseas Pakistanis explore land opportunities, understand documentation requirements and coordinate local property activities through transparent communication and on-ground assistance.",
      items: [
        { n: "01", title: "Remote Property Guidance", text: "Explore suitable land opportunities based on your location preferences, requirements and intended use." },
        { n: "02", title: "Virtual Site Visits", text: "Request available site photography, video walkthroughs and location context to understand a property before arranging an in-person visit." },
        { n: "03", title: "Documentation Assistance", text: "Receive guidance on ownership records, mutations, transfer requirements and documentation-related concerns." },
        { n: "04", title: "Local Coordination", text: "Coordinate site visits, property enquiries and appropriate next steps with local representatives and relevant professionals." },
      ],
      image: "/images/aerial/region.webp",
      imageAlt: "Satellite view of the Karachi–Thatta region around Gharo",
      statement: "Local expertise since {established}. Support wherever you are.",
      ctaLabel: "Book an Overseas Consultation",
      ctaHref: "/contact?type=overseas-consultation#enquiry",
      cta2Label: "Request a Virtual Site Visit",
      cta2Href: "/contact?type=overseas-consultation&purpose=virtual-site-visit#enquiry",
      whatsappMessage: OVERSEAS_WA_MESSAGE,
      disclaimer: "Remote assistance is subject to property availability, documentation review, applicable legal requirements and relevant authorisations.",
    },
  },
  {
    key: "cta",
    type: "cta",
    content: {
      eyebrow: "Begin",
      headline: "Your Next Opportunity\nStarts Here.",
      subheadline:
        "Tell us whether you're looking to buy land, sell property, source an industrial site, explore development opportunities or seek assistance with a documentation issue.",
      ctaLabel: "Schedule a Consultation",
      ctaHref: "/contact?type=general-consultation#enquiry",
      cta2Label: "Arrange a Site Visit",
      cta2Href: "/contact?type=site-visit#enquiry",
      cta3Label: "Based overseas? Book an overseas consultation",
      cta3Href: "/contact?type=overseas-consultation#enquiry",
      align: "center",
    },
  },
];

const pageHero = (eyebrow: string, headline: string, description: string, image = "", extra: Record<string, unknown> = {}) => ({
  key: "hero",
  type: "pageHero" as const,
  content: { eyebrow, headline, description, image, ...extra },
});

const whyGharo: Seed[] = [
  pageHero(
    "The Gharo Advantage",
    "Why Gharo?\nA Region Worth Understanding.",
    "Gharo's relevance comes from its geography, transport connectivity, industrial development activity and variety of land requirements across the wider Karachi–Thatta corridor.",
    "/images/aerial/corridor.webp",
    { imageAlt: "Satellite view of the N-5 corridor through Gharo", ctaLabel: "Explore the Regional Map", ctaHref: "/location-intelligence" }
  ),
  {
    key: "perspective",
    type: "cards",
    content: {
      eyebrow: "Investor Perspective",
      headline: "Location Is Only One Part\nof the Decision.",
      mutedFrom: 1,
      description:
        "Gharo offers a regional context worth evaluating, but individual land opportunities should be assessed according to accessibility, ownership records, permitted land use, available infrastructure and intended purpose.",
      items: [
        { n: "01", title: "Regional accessibility", text: "How the site connects to the N-5, regional roads, markets and the wider Karachi–Thatta corridor." },
        { n: "02", title: "Industrial and commercial activity", text: "Nearby industrial areas, ports and commercial centres — and whether they are relevant to the intended use." },
        { n: "03", title: "Site-level infrastructure", text: "Access roads, power, water and other services available at the specific site, not just in the region." },
        { n: "04", title: "Documentation and lawful land use", text: "Ownership records, mutations and the land use permitted for the property." },
      ],
    },
  },
  {
    key: "connectivity",
    type: "cards",
    content: {
      eyebrow: "Regional Connectivity",
      headline: "Roads, Ports and\nRegional Centres.",
      mutedFrom: 1,
      description: "The corridor's main transport links and surrounding centres, as recorded in public road data and official sources.",
      items: [
        { n: "N-5", title: "N-5 National Highway", text: "The main regional route through Gharo, linking it with Dhabeji and Karachi to the west and Thatta to the east." },
        { n: "N-110", title: "N-110 connectivity", text: "The Gharo–Keti Bandar highway (N-110) runs from Gharo south towards Keti Bandar on the Indus-delta coast.", meta: "National highway listed by the National Highway Authority" },
        { n: "M-9", title: "Karachi–Hyderabad M-9", text: "The motorway north of Karachi, providing regional context for movement towards Hyderabad and upper Sindh." },
        { n: "KHI", title: "Karachi", text: "Pakistan's largest commercial and industrial centre, to the west along the N-5." },
        { n: "DHB", title: "Dhabeji", text: "A town and industrial area on the N-5 west of Gharo, near the developing Dhabeji Special Economic Zone." },
        { n: "TTA", title: "Thatta", text: "The district headquarters to the east, along the N-5 towards the Indus." },
        { n: "PQ", title: "Port Qasim", text: "An established deep-water port and industrial hub east of Karachi, west of Gharo along the N-5." },
        { n: "AG", title: "Agricultural and industrial surroundings", text: "Cultivated plains around Gharo and Thatta, with industrial activity concentrated towards Bin Qasim and Dhabeji." },
      ],
    },
  },
  {
    key: "region",
    type: "region",
    content: {
      eyebrow: "The corridor",
      headline: "Gharo, at the\ncentre of the corridor.",
      description:
        "Between Karachi's port-industrial east and historic Thatta, Gharo sits on the N-5 at the head of Gharo Creek — with the wind corridor to the north and the Indus delta coast to the south.",
    },
  },
  {
    key: "projects",
    type: "projects",
    content: {
      eyebrow: "Industrial & Regional Development",
      headline: "Verified Regional\nDevelopments.",
      mutedFrom: 1,
      description:
        "Information panels drawn from the verified location records used by our maps. Each shows its development status, official source and the date it was last checked. Developing projects are labelled as such.",
      locationIds: ["dhabeji-sez", "bin-qasim-industrial", "port-qasim", "steel-mills", "steel-town", "jhimpir", "three-gorges-wind"],
      items: [
        {
          n: "Reported",
          title: "BYD vehicle assembly plant (Mega Motor Company)",
          text: "Media reports describe a BYD electric-vehicle assembly plant being developed by Mega Motor Company, a Hub Power subsidiary, in the Karachi region. Reported site details and timelines differ between sources.",
          meta: "Status and location not independently verified — not shown on the map",
        },
        {
          n: "Operational",
          title: "Foundation Wind Energy — Gharo",
          text: "Foundation Wind Energy's wind farms are located at Gharo, District Thatta, as listed by the Private Power & Infrastructure Board.",
          href: "https://www.ppib.gov.pk/Wind_Foundation_Wind-1.htm",
          meta: "Source: PPIB project page",
        },
      ],
      disclaimer: "Project information is summarised from the sources shown and may change. Verify current status with the relevant authority before relying on it.",
    },
  },
  {
    key: "categories",
    type: "cards",
    content: {
      eyebrow: "Land Categories",
      headline: "Different Land.\nDifferent Questions.",
      mutedFrom: 1,
      items: [
        { n: "01", title: "Agricultural Land", text: "Water availability, soil conditions, access, existing use and ownership documentation." },
        { n: "02", title: "Residential Land", text: "Access, surrounding settlements, utilities, permitted use and development requirements." },
        { n: "03", title: "Commercial Land", text: "Road frontage, accessibility, nearby demand and permitted commercial activity." },
        { n: "04", title: "Industrial Land", text: "Transport access, power, water, zoning, operational requirements and site feasibility." },
      ],
    },
  },
  {
    key: "cta",
    type: "cta",
    content: {
      headline: "Explore the Region.\nUnderstand the Opportunity.",
      ctaLabel: "View Properties",
      ctaHref: "/properties",
      cta2Label: "Speak With Our Team",
      cta2Href: "/contact?type=general-consultation#enquiry",
      align: "center",
    },
  },
];

const insights: Seed[] = [
  pageHero(
    "Informed Property Decisions",
    "Invest With\nUnderstanding.",
    "Land decisions require a clear understanding of location, documentation, accessibility, infrastructure and intended use. Explore the factors that matter before making a commitment."
  ),
  {
    key: "checklist",
    type: "checklist",
    content: {
      eyebrow: "Investor Due Diligence Checklist",
      headline: "Before You Commit.",
      description: "Use this list to keep track of what you have reviewed. It stays in your browser and is never sent to us.",
      items: [
        { n: "01", title: "Ownership and title records" },
        { n: "02", title: "Relevant mutation records" },
        { n: "03", title: "Transfer documentation" },
        { n: "04", title: "Legal access to the property" },
        { n: "05", title: "Permitted land use" },
        { n: "06", title: "Property boundaries and survey" },
        { n: "07", title: "Water and utility availability" },
        { n: "08", title: "Road frontage and transport connectivity" },
        { n: "09", title: "Physical site conditions" },
        { n: "10", title: "Total acquisition and development costs" },
        { n: "11", title: "Relevant permissions and approvals" },
        { n: "12", title: "Independent professional verification" },
      ],
      statement: "This checklist is a personal planning aid. Ticking an item is not a legal verification or certification of any property.",
    },
  },
  {
    key: "documentation",
    type: "cards",
    content: {
      eyebrow: "Documentation & Transfer Insights",
      headline: "Common Documentation\nConcerns.",
      mutedFrom: 1,
      description: "Each case requires individual assessment. Records should be verified with the relevant department and, where needed, a qualified legal professional.",
      items: [
        { n: "01", title: "Cancelled documents", text: "A cancelled or disputed entry needs its history and current standing reviewed before any transaction." },
        { n: "02", title: "Rejected mutations", text: "The reasons recorded for a rejection determine which documents or steps may be required." },
        { n: "03", title: "Ownership-record discrepancies", text: "Differences in names, shares or areas across records should be resolved before relying on them." },
        { n: "04", title: "Pending transfer matters", text: "Transfers awaiting completion should be confirmed with the relevant office and the parties involved." },
        { n: "05", title: "Inconsistent property information", text: "Area, location or khasra details that differ between documents need checking against official records." },
        { n: "06", title: "Boundary and access concerns", text: "Physical boundaries and legal access should match the documented property — a survey may be needed." },
      ],
      ctaLabel: "Discuss Your Documentation Issue",
      ctaHref: "/contact?type=documentation#enquiry",
    },
  },
  {
    key: "industrial",
    type: "cards",
    content: {
      eyebrow: "Industrial Land Considerations",
      headline: "Evaluating Industrial\nSites.",
      mutedFrom: 1,
      items: [
        { n: "01", title: "Logistics requirements", text: "Inbound and outbound movement, vehicle sizes and frequency." },
        { n: "02", title: "Highway access", text: "Distance and route to the N-5 and the condition of the access road." },
        { n: "03", title: "Port connectivity", text: "Actual routes, travel times and costs to Port Qasim or Karachi Port where relevant." },
        { n: "04", title: "Power and water", text: "Connection availability, capacity and the cost of bringing services to the site." },
        { n: "05", title: "Permitted industrial use", text: "Whether the intended activity is allowed on the land and what approvals it needs." },
        { n: "06", title: "Development costs", text: "Site preparation, boundary walls, internal roads and utility connections." },
        { n: "07", title: "Operational feasibility", text: "Workforce access, environmental requirements and long-term operating conditions." },
      ],
      statement: "We do not make appreciation claims or price projections.",
    },
  },
  {
    key: "overseas",
    type: "cards",
    content: {
      eyebrow: "Overseas Property Guidance",
      headline: "Managing Property Decisions\nFrom Abroad.",
      mutedFrom: 1,
      items: [
        { n: "01", title: "Independent ownership verification", text: "Confirm ownership through official records rather than copies alone." },
        { n: "02", title: "Review available documentation", text: "Ask for the documents that exist for the property and review them carefully." },
        { n: "03", title: "Current site photographs and videos", text: "Request recent, dated media of the site before deciding on a visit." },
        { n: "04", title: "Verify access and boundaries", text: "Check legal access and that physical boundaries match the documents." },
        { n: "05", title: "Review transfer requirements", text: "Understand which steps need your presence or an authorised representative." },
        { n: "06", title: "Authorised local representatives", text: "Coordinate only through appropriately authorised representatives." },
        { n: "07", title: "Qualified legal advice", text: "Seek independent legal advice where necessary, especially before payment." },
      ],
      ctaLabel: "Speak With Our Team",
      ctaHref: "/contact?type=overseas-consultation#enquiry",
    },
  },
  {
    key: "disclaimer",
    type: "richText",
    content: {
      eyebrow: "Investment Disclaimer",
      description:
        "Information provided on this website is intended for general guidance and does not constitute a guarantee of investment performance, legal ownership or future land value. Independent verification and qualified professional advice are recommended before completing any transaction.",
      ctaLabel: "Read the full Investment Disclaimer",
      ctaHref: "/investment-disclaimer",
    },
  },
];

const pages: Record<string, Seed[]> = {
  "": home,
  "why-gharo": whyGharo,
  properties: [
    pageHero(
      "Property Discovery",
      "Land Opportunities,\nGrounded in Location.",
      "Explore agricultural, residential, commercial and industrial properties across Gharo and surrounding regions. Review available information on location, land size, accessibility and documentation before taking the next step.",
      "/images/aerial/fields.webp"
    ),
    { key: "listing", type: "listing", content: { supporting: "Demonstration content. All listings below are illustrative placeholders until verified property data is supplied. They do not represent properties offered for sale." } },
  ],
  map: [
    pageHero(
      "Regional Location Intelligence",
      "Understand the Geography\nBehind the Opportunity.",
      "Explore Gharo's regional connections, surrounding industrial activity, transport infrastructure and major development locations through an interactive geographic experience."
    ),
    { key: "map", type: "mapEmbed", content: {} },
  ],
  "investment-insights": insights,
  rent: [
    pageHero("Rental & Leasing", "Space For\nYour Next Move.", "Yards, warehouses, roadside plots and farmland — leased on monthly or yearly terms.", "/images/aerial/port-qasim.webp"),
    { key: "listing", type: "listing", content: { supporting: "Demonstration content. Categories and listings shown are illustrative until the rental offering is confirmed." } },
    {
      key: "requirements",
      type: "imageText",
      content: {
        eyebrow: "Tailored requirements",
        headline: "Need a specific\nfootprint?",
        description: "Share your operational brief — area, access, power, timeline — and we will shortlist suitable space.",
        ctaLabel: "Send a requirement",
        ctaHref: "/contact?type=rental-inquiry#enquiry",
        image: "/images/aerial/dhabeji.webp",
        imageAlt: "Satellite view of Dhabeji",
      },
    },
  ],
  services: [
    pageHero(
      "Our Services",
      "Expertise\nBeyond Land.",
      "From initial property enquiries to documentation, marketing, transaction coordination and development planning, Gharo Properties supports different stages of land ownership and decision-making."
    ),
    { key: "chapters", type: "serviceChapters", content: {} },
    {
      key: "cta",
      type: "cta",
      content: {
        eyebrow: "Consultation",
        headline: "Start with a\nconversation.",
        subheadline: "Tell us what you are looking for and we will outline how we can help — without obligation.",
        ctaLabel: "Book a service consultation",
        ctaHref: "/contact?type=general-consultation#enquiry",
        cta2Label: "Browse land",
        cta2Href: "/properties",
        align: "center",
      },
    },
  ],
  contact: [
    pageHero(
      "Contact",
      "Let's Discuss Your\nNext Opportunity.",
      "Whether you are buying land, selling property, exploring a business location or seeking documentation assistance, our team can help you understand the appropriate next steps."
    ),
    { key: "form", type: "contactForm", content: {} },
  ],
};

/** Default sections for a public page slug (system pages are stored under their permanent key). */
export function defaultSections(page: string) {
  const policy = DEFAULT_POLICIES.find((p) => p.slug === page);
  const key = pageKeyOf(page);
  if (!pages[key] && policy)
    return [{ id: `default-${page}-policy`, page, key: "policy", type: "policy" as const, position: 0, visible: true, content: parseSectionContent(policyContent(policy)) }];
  return (pages[key] ?? []).map((s, i) => ({
    id: `default-${key || "home"}-${s.key}`,
    page,
    key: s.key,
    type: s.type,
    position: i,
    visible: true,
    content: parseSectionContent(s.content),
  }));
}
export const allDefaultSections = () => SYSTEM_PAGES.flatMap((p) => defaultSections(p.slug));

export const defaultSeo: Record<string, SeoMeta> = Object.fromEntries(
  (
    [
      ["", "Gharo Properties | Land Consultants in Gharo, Dhabeji & Thatta", "Established in 2003, Gharo Properties provides land sales, documentation assistance, industrial and commercial land solutions, and development guidance across Gharo and surrounding regions."],
      ["why-gharo", "Why Gharo? Regional Connectivity & Land Context", "Understand Gharo's position on the Karachi–Thatta corridor: N-5 and N-110 connectivity, Port Qasim, Dhabeji SEZ, regional industry and what to evaluate for each land category."],
      ["properties", "Land for Sale in Gharo, Dhabeji & Thatta", "Agricultural, residential, commercial and industrial land across Gharo and surrounding regions, with location, area, access and documentation details."],
      ["location-intelligence", "Location Intelligence — Interactive Regional Map", "Interactive satellite map of the Karachi–Port Qasim–Dhabeji–Gharo–Thatta corridor: roads, industrial zones, CPEC projects and verified regional locations."],
      ["investment-insights", "Investment Insights — Land Due Diligence Guide", "A due-diligence checklist and practical guidance on land documentation, mutations, transfers, industrial sites and managing property decisions from abroad."],
      ["services", "Our Services — Land Sales, Documentation & Development", "Land sales and transactions, land marketing, documentation and transfer assistance, industrial and commercial land solutions, and land development planning."],
      ["contact", "Contact Gharo Properties — Karachi Office", "Contact Gharo Properties about buying or selling land, documentation assistance, industrial sites, overseas consultations or business collaboration."],
      ["rent", "Rent", "Industrial land, commercial plots, warehouses, open storage yards and agricultural leases along the Gharo corridor."],
    ] as const
  )
    .map(([slug, title, description]) => [slug as string, title as string, description as string])
    .concat(DEFAULT_POLICIES.map((p) => [p.slug, p.title, p.description]))
    .map(([slug, title, description]) => [slug, seoSchema.parse({ title, description })])
);

/* --------------------------- Connectivity chapters --------------------------- */

export const defaultChapters: Chapter[] = [
  {
    n: "01",
    title: "Discover Gharo",
    text: "From the regional view, the camera settles on Gharo — on the N-5 at the head of Gharo Creek.",
    facts: ["24.7409°N, 67.5810°E", "District Thatta, Sindh"],
    targetLng: 67.581, targetLat: 24.7409, distance: 30, polar: 38, azimuth: 0, mobileDistance: 40, route: 0,
    labels: ["gharo"], zones: [], focusLocationId: "gharo",
  },
  {
    n: "02",
    title: "The Surrounding Region",
    text: "Cultivated plains to the south and east, the creek to the west, Dhabeji and Gujjo along the highway.",
    facts: ["Gharo Creek — Indus-delta tidal channel", "Taluka Mirpur Sakro"],
    targetLng: 67.6, targetLat: 24.73, distance: 46, polar: 42, azimuth: -6, mobileDistance: 60, route: 0,
    labels: ["gharo", "gharo-creek", "dhabeji", "gujjo", "mirpur-sakro", "cafe-imran", "big-tree-farmhouse"], zones: [], focusLocationId: "gharo",
  },
  {
    n: "03",
    title: "National Highway Connectivity",
    text: "N-5 connects Gharo with Dhabeji, Karachi and Thatta, providing a major regional route for commercial transport, industrial movement and agricultural distribution.",
    facts: [`Quaidabad → Thatta ≈ ${totalKm} km along the mapped N-5`, `Gharo → Thatta ≈ ${legKm("gharo", "thatta")} km`, `Gharo → Dhabeji ≈ ${legKm("dhabeji", "gharo")} km`],
    targetLng: 67.5, targetLat: 24.79, distance: 78, polar: 44, azimuth: 0, mobileDistance: 100, route: 1,
    labels: ["gharo", "karachi", "dhabeji", "gujjo", "thatta", "n5", "cafe-imran", "big-tree-farmhouse", "arabian-sea-country-club"], zones: [], focusLocationId: "gharo",
  },
  {
    n: "04",
    title: "Industrial Connectivity",
    text: "The region includes established industrial areas and developing manufacturing projects. Their relevance depends on actual operations, infrastructure and business demand.",
    facts: [
      "Dhabeji SEZ: 1,530-acre project allocation (SEZMC / CPEC)",
      "Groundbreaking 15 July 2023 — development in progress",
      "BYD–Mega Motor NEV plant at Gharo: under construction (STZA)",
      "SEZ boundary and BYD site not published — markers are indicative",
    ],
    targetLng: 67.53, targetLat: 24.79, distance: 22, polar: 50, azimuth: 14, mobileDistance: 30, route: 1,
    labels: ["gharo", "dhabeji", "dhabeji-sez", "dhabeji-station", "byd-plant"], zones: ["industrial"], routes: ["n5-dhabeji-gharo", "n5"], focusLocationId: "dhabeji-sez",
  },
  {
    n: "05",
    title: "Port Connectivity",
    text: "Port Qasim is an established maritime and industrial hub. Businesses evaluating sites in the wider corridor should consider actual transport routes, travel costs and operational requirements.",
    facts: [`Gharo → Port Qasim turn-off ≈ ${legKm("port-qasim", "gharo")} km via N-5`, "Port Qasim Authority — Qasim International Container Terminal", "Dhabeji SEZ–Port Qasim access road: planned"],
    targetLng: 67.42, targetLat: 24.8, distance: 40, polar: 46, azimuth: -10, mobileDistance: 56, route: 1,
    labels: ["gharo", "port-qasim", "steel-mills", "bin-qasim-industrial", "dhabeji", "arabian-sea-country-club"], zones: ["port", "industrial", "energy"], focusLocationId: "port-qasim",
  },
  {
    n: "06",
    title: "Energy & Regional Landscape",
    text: "Wind farms of the Gharo–Jhimpir corridor to the north-east; cultivated plains around Gharo.",
    facts: ["Jhimpir wind cluster — operational wind farms (OSM)", "Agricultural plains between Gharo and Thatta"],
    targetLng: 67.78, targetLat: 24.88, distance: 70, polar: 44, azimuth: -18, mobileDistance: 90, route: 1,
    labels: ["gharo", "jhimpir", "three-gorges-wind", "thatta"], zones: ["wind"], focusLocationId: "jhimpir",
  },
  {
    n: "07",
    title: "Greater Regional Connectivity",
    text: "Karachi to the west, Thatta to the east, the delta coast to the south — with Gharo between them.",
    facts: ["M-9 Motorway — regional context to the north", "Keti Bandar — Indus-delta coast"],
    targetLng: 67.55, targetLat: 24.7, distance: 108, polar: 36, azimuth: -4, mobileDistance: 140, route: 1,
    labels: ["gharo", "karachi", "port-qasim", "dhabeji", "thatta", "jhimpir", "keti-bandar", "m9", "*"], zones: ["port", "industrial", "wind"], focusLocationId: "gharo",
  },
  {
    n: "08",
    title: "Explore Gharo",
    text: "Back to Gharo. Enter the interactive map, or discover land around it.",
    facts: [],
    targetLng: 67.581, targetLat: 24.7409, distance: 26, polar: 40, azimuth: 12, mobileDistance: 36, route: 1,
    labels: ["gharo", "dhabeji", "gujjo", "gharo-creek"], zones: [], focusLocationId: "gharo",
  },
  {
    n: "09",
    title: "CPEC & Industrial Connectivity",
    subtitle: "Connected to a Greater Opportunity.",
    text: "Dhabeji Special Economic Zone is a priority project under the China-Pakistan Economic Corridor. Its location near the N-5 corridor makes it relevant to regional industrial development and infrastructure planning.",
    facts: [
      "Dhabeji SEZ — CPEC priority zone, under development (SEZMC)",
      "Port Qasim — deep-water port and CPEC power project",
      "ML-1 railway via Dhabeji and Gharo — CPEC upgrade proposed",
      "N-5 National Highway and M-9 motorway links",
    ],
    targetLng: 67.46, targetLat: 24.8, distance: 64, polar: 42, azimuth: -8, mobileDistance: 86, route: 1,
    labels: ["gharo", "dhabeji-sez", "byd-plant", "port-qasim", "bin-qasim-industrial", "steel-mills", "dhabeji-station", "gharo-station", "m9"],
    zones: ["industrial", "port", "port-qasim-coal-power"], routes: ["ml1", "n5", "m9", "n5-dhabeji-gharo"], focusLocationId: "dhabeji-sez",
  },
].map((c, i) => chapterSchema.parse({ ...c, id: `chapter-${c.n}`, position: i }));

/* --------------------------- Demo land project --------------------------- */

/** Splits an illustrative rectangular boundary into rows × cols plots (demonstration only). */
function subdivide(ring: [number, number][], rows: number, cols: number, prefix: string, seedProperty: (typeof properties)[number]): LandParcel[] {
  const [A, B, C, D] = ring;
  const lerp = (p: [number, number], q: [number, number], t: number): [number, number] => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const at = (u: number, v: number) => lerp(lerp(A, B, u), lerp(D, C, u), v);
  const out: LandParcel[] = [];
  const statuses: LandParcel["availability"][] = ["available", "available", "under-offer", "available", "sold", "available", "available", "sold", "under-offer", "available"];
  const totalSqm = seedProperty.areaAcres * 4046.8564;
  let k = 0;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const g = 0.012;
      const p: [number, number][] = [at(c / cols + g, r / rows + g), at((c + 1) / cols - g, r / rows + g), at((c + 1) / cols - g, (r + 1) / rows - g), at(c / cols + g, (r + 1) / rows - g)];
      p.push(p[0]);
      const areaSqm = Math.round((totalSqm / (rows * cols)) * (1 - 4 * g) ** 2);
      out.push({
        id: `${prefix}-${k + 1}`,
        plotNumber: `${String.fromCharCode(65 + r)}-${c + 1}`,
        ring: p,
        areaSqm,
        dimensions: "Illustrative",
        category: seedProperty.category,
        price: { type: "on-request" },
        availability: statuses[k % statuses.length],
        roadFrontage: r === 0 ? "N-5 side (illustrative)" : "Internal access (illustrative)",
        documentationStatus: "not-provided",
      });
      k++;
    }
  return out;
}

const demoProp = properties.find((p) => p.slug === "gharo-n5-industrial-frontage")!;
export const defaultLandProjects: LandProject[] = [
  {
    id: "demo-gharo-n5",
    slug: "gharo-n5-frontage-layout",
    name: "N-5 Industrial Frontage — Illustrative Layout",
    propertySlug: demoProp.slug,
    provenance: "illustrative",
    boundary: demoProp.parcel!.polygon,
    center: [demoProp.lng, demoProp.lat],
    camera: { zoom: 15.6, pitch: 45, bearing: -12 },
    parcels: subdivide(demoProp.parcel!.polygon.slice(0, 4) as [number, number][], 2, 5, "demo-gharo-n5", demoProp),
    isDemo: true,
  },
];
