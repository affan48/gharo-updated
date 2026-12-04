import { z } from "zod";

/**
 * Enquiry categories. `legacy` types stay valid for existing links and stored enquiries (e.g. rental enquiries
 * from /rent) but are not offered in the type selector unless pre-selected by a link.
 */
export const INQUIRY_TYPES = [
  { value: "land-purchase", label: "Buy Land" },
  { value: "property-sale", label: "Sell Land" },
  { value: "land-marketing", label: "Land Marketing" },
  { value: "documentation", label: "Documentation & Transfer" },
  { value: "industrial-land", label: "Industrial & Commercial Land" },
  { value: "development-planning", label: "Development & Planning" },
  { value: "overseas-consultation", label: "Overseas Property Consultation" },
  { value: "site-visit", label: "Arrange a Site Visit" },
  { value: "general-consultation", label: "General Enquiry" },
  { value: "business-collaboration", label: "Business & Collaboration" },
  { value: "rental-inquiry", label: "Rental Enquiry", legacy: true },
] as const;

export type InquiryType = (typeof INQUIRY_TYPES)[number]["value"];
export const OVERSEAS_TYPE = "overseas-consultation" satisfies InquiryType;

export const OVERSEAS_PURPOSES = [
  { value: "buy-land", label: "Buy land" },
  { value: "sell-land", label: "Sell land" },
  { value: "documentation", label: "Property documentation" },
  { value: "mutation-transfer", label: "Mutation or transfer assistance" },
  { value: "industrial-commercial", label: "Industrial or commercial requirements" },
  { value: "virtual-site-visit", label: "Virtual site visit" },
  { value: "general", label: "General consultation" },
] as const;
export type OverseasPurpose = (typeof OVERSEAS_PURPOSES)[number]["value"];

export const LAND_CATEGORIES = [
  { value: "agricultural", label: "Agricultural" },
  { value: "residential", label: "Residential" },
  { value: "commercial", label: "Commercial" },
  { value: "industrial", label: "Industrial" },
  { value: "investment", label: "Investment / not sure yet" },
] as const;

/** Countries most relevant to overseas Pakistani enquiries; "Other" accepts any country name. */
export const COUNTRY_SUGGESTIONS = [
  "United Arab Emirates", "Saudi Arabia", "United Kingdom", "United States", "Canada", "Qatar", "Oman", "Kuwait", "Bahrain",
  "Australia", "Germany", "Italy", "Spain", "France", "Norway", "Sweden", "Netherlands", "Malaysia", "China", "Japan", "Pakistan",
];

const optionalText = (max: number) => z.string().trim().max(max, "Too long.").optional().default("");

export const enquirySchema = z
  .object({
    name: z.string().trim().min(2, "Please enter your full name.").max(120, "Name is too long."),
    email: z.string().trim().email("Please enter a valid email address.").max(200),
    phone: z
      .string()
      .trim()
      .min(7, "Please enter a contact number (with country code if outside Pakistan).")
      .max(25, "Phone number is too long.")
      .regex(/^[+()\d\s-]+$/, "Use digits, spaces, +, ( ) or - only."),
    type: z.enum(INQUIRY_TYPES.map((t) => t.value) as [InquiryType, ...InquiryType[]], { message: "Please choose an enquiry type." }),
    property: optionalText(120),
    country: optionalText(80),
    purpose: z.union([z.enum(OVERSEAS_PURPOSES.map((p) => p.value) as [OverseasPurpose, ...OverseasPurpose[]]), z.literal("")]).optional().default(""),
    preferredLocation: optionalText(120),
    landCategory: z.union([z.enum(LAND_CATEGORIES.map((c) => c.value) as [string, ...string[]]), z.literal("")]).optional().default(""),
    preferredTime: optionalText(120),
    message: z.string().trim().min(10, "Please add a few words about your enquiry.").max(3000, "Message is too long."),
    consent: z.literal(true, { message: "Please confirm we may contact you about this enquiry." }),
    /** honeypot — must stay empty */
    company: z.string().max(0).optional().default(""),
  })
  .superRefine((v, ctx) => {
    // overseas consultations: country and purpose are the only extra essentials
    if (v.type === OVERSEAS_TYPE) {
      if (!v.country) ctx.addIssue({ code: "custom", path: ["country"], message: "Please tell us which country you live in." });
      if (!v.purpose) ctx.addIssue({ code: "custom", path: ["purpose"], message: "Please choose the purpose of your enquiry." });
    }
  });

export type EnquiryInput = z.input<typeof enquirySchema>;
export type Enquiry = z.output<typeof enquirySchema>;

export const inquiryLabel = (v: string) => INQUIRY_TYPES.find((t) => t.value === v)?.label ?? v;
export const purposeLabel = (v: string) => OVERSEAS_PURPOSES.find((p) => p.value === v)?.label ?? v;
