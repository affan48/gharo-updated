import type { Service } from "./types";

/**
 * The official five services (default reference order). The live order, numbering, copy, CTAs and media come from
 * Admin → Services; numbers are derived from the saved order, never hard-coded in components.
 */
export const services: Service[] = [
  {
    number: "01",
    slug: "land-sales-transactions",
    title: "Land Sales & Transactions",
    short: "Buying, selling, site visits, negotiations and transaction coordination.",
    description: "Support for landowners, buyers and investors exploring agricultural, residential, commercial and industrial opportunities.",
    points: ["Property sourcing", "Buying and selling coordination", "Site visits", "Negotiation support", "Transaction coordination", "Relevant documentation guidance"],
    image: "/images/aerial/gharo.webp",
    ctaLabel: "Discuss Your Property Requirements",
    ctaHref: "/contact?type=land-purchase&service=land-sales-transactions#enquiry",
  },
  {
    number: "02",
    slug: "land-marketing-sales",
    title: "Land Marketing & Sales",
    short: "Drone videography, professional property presentations, targeted advertising and buyer acquisition.",
    description: "Professional property positioning and targeted marketing support for landowners and businesses.",
    points: ["Property photography", "Drone videography where available", "Professional property presentations", "Digital marketing", "Targeted buyer engagement", "Enquiry and site-visit coordination"],
    image: "/images/aerial/fields.webp",
    ctaLabel: "Market Your Property",
    ctaHref: "/contact?type=land-marketing&service=land-marketing-sales#enquiry",
  },
  {
    number: "03",
    slug: "documentation-transfer",
    title: "Documentation & Transfer Assistance",
    short:
      "Assistance with cancelled documents, mutation objections, ownership-record discrepancies and pending land transfers through appropriate departmental and professional coordination.",
    description: "Guidance and coordination for landowners facing documentation, mutation or transfer complications.",
    points: ["Cancelled documents", "Rejected mutations", "Pending transfers", "Ownership-record discrepancies", "Documentation review", "Appropriate professional and departmental coordination"],
    image: "/images/aerial/thatta.webp",
    ctaLabel: "Discuss Your Documentation Issue",
    ctaHref: "/contact?type=documentation&service=documentation-transfer#enquiry",
  },
  {
    number: "04",
    slug: "industrial-commercial-solutions",
    title: "Industrial & Commercial Land Solutions",
    short: "Sourcing suitable locations for factories, warehouses, logistics operations and commercial business requirements.",
    description: "Location sourcing and regional guidance for businesses evaluating land for commercial or industrial requirements.",
    points: ["Factories", "Warehouses", "Logistics operations", "Commercial developments", "Site accessibility", "Preliminary location assessment"],
    image: "/images/aerial/port-qasim.webp",
    ctaLabel: "Discuss Your Business Requirements",
    ctaHref: "/contact?type=industrial-land&service=industrial-commercial-solutions#enquiry",
  },
  {
    number: "05",
    slug: "land-development-planning",
    title: "Land Development & Planning",
    short: "Preliminary feasibility, land-use concepts and coordination with relevant planning professionals.",
    description: "Preliminary guidance for landowners considering development opportunities and future land use.",
    points: ["Land-use concepts", "Preliminary feasibility", "Site accessibility", "Conceptual layouts", "Planning coordination", "Relevant professional consultation"],
    image: "/images/aerial/dhabeji.webp",
    ctaLabel: "Explore Development Planning",
    ctaHref: "/contact?type=development-planning&service=land-development-planning#enquiry",
  },
];
