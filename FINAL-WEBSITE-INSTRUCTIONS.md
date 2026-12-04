# GHARO PROPERTIES — FINAL WEBSITE CONTENT, OVERSEAS SECTION, PRODUCTION QA & CPANEL DEPLOYMENT PACKAGE

## 1. Project Context

Work on the existing Gharo Properties website.

Project directory:
`C:\Users\Brandimg2go\Desktop\ghari new`

Production domain:
`https://gharoproperties.pk`

Brand:
Gharo Properties

Established:
2003

Tagline:
Beyond Land. Towards Opportunity.

The website has already undergone extensive development, including cinematic animations, interactive maps, CPEC connectivity, a database-driven Land Explorer, Google Maps fallback management, property management and a custom admin panel.

This is the final website completion phase before production deployment.

The objective is to complete all remaining content updates, introduce the Overseas Pakistanis section, verify the entire website, optimise it for the existing cPanel hosting environment and generate the final updated deployment ZIP.

Do not restart development from scratch.

Do not redesign the website.

Do not remove existing working functionality.

---

# PART A — SOURCE CONTENT AND EXISTING WEBSITE AUDIT

## A1. Review Reference Materials

Use the supplied content references from the conversation titled:

"Search areas near Gharo"

Reference prototype:

"GHARO PROPERTIES — Complete Animated Website Preview"

Also inspect the supplied website content plans, pasted text documents, screenshots and any locally available prototype files, including:

- gharo-website-prototype.html
- Gharo_Properties_Website_Content_Plan.md
- Gharo_Properties_Video_Scripts.md
- Pasted text content references

The reference prototype contains the approved seven-page content direction, regional investment information, documentation assistance, industrial development information, map context and investor-focused messaging.

Extract the actual available reference copy and compare it against the current website section by section.

Create a content mapping identifying:

- Existing page.
- Existing section.
- Current content.
- Reference content.
- Required replacement.
- Required new content.
- Existing admin editing capability.
- Any information requiring client confirmation.

Do not falsely claim access to a reference file or conversation that is not available locally.

If the exact prototype source is unavailable, use the supplied content and detailed copy in this prompt.

## A2. Content Priority

Where older reference content conflicts with the latest implemented functionality, prioritise the latest approved website functionality.

Specifically:

- Retain the new multi-location Interactive Land Explorer.
- Do not restore the old fixed A-1, A-2 and B-1 demonstration plot grid.
- Do not move the homepage Land Explorer to another page.
- Do not replace actual map geometry with schematic prototype maps.
- Retain optional subdivisions for individual properties.
- Preserve the latest CPEC implementation.
- Preserve Google Maps quota detection and MapLibre fallback.

The reference mockup is a content and communication guide, not a replacement for the actual website design.

## A3. Preserve Existing Architecture

Retain:

- Next.js.
- React and TypeScript.
- Tailwind CSS.
- Three.js and React Three Fiber.
- GSAP.
- Lenis.
- Google Maps.
- MapLibre.
- Prisma.
- MySQL / MariaDB.
- Existing admin authentication.
- Existing content management.
- Persistent local media storage.
- Existing database records.

Inspect all current Git changes and previous local commits before editing.

Do not discard existing uncommitted work.

---

# PART B — FINAL WEBSITE NAVIGATION

## B1. Final Seven-Page Structure

The final primary navigation must contain exactly:

01 — Home

02 — Why Gharo?

03 — Properties

04 — Location Intelligence

05 — Investment Insights

06 — Our Services

07 — Contact

Use clean and consistent URLs.

Preferred URLs:

- /
- /why-gharo
- /properties
- /location-intelligence
- /investment-insights
- /services
- /contact

Inspect the existing routing architecture before changing routes.

Reuse existing pages and components wherever appropriate.

## B2. Existing Route Migration

The existing website may contain:

- /about
- /map
- /rent

Integrate the company introduction into Home.

Replace the primary About navigation item with Why Gharo?

Replace the primary Map navigation item with Location Intelligence.

Introduce Investment Insights as the investor education page.

Remove Rent from the primary seven-page navigation unless required elsewhere by confirmed business needs.

Do not delete existing rental data, rental functionality or admin modules.

Preserve valid existing URLs through appropriate redirects or retained secondary routes.

Do not create redirect loops.

Update all internal links, menus, mobile navigation, footer links, breadcrumbs, buttons and sitemap entries.

Preserve the existing navigation animations and visual appearance.

## B3. Policy Pages

Retain the existing:

- Privacy Policy.
- Terms & Conditions.
- Investment Disclaimer.
- Cookie Policy.

These pages remain secondary footer links and are not counted among the seven primary pages.

Verify that their content is complete and editable through the admin panel.

Clearly report any legal wording still requiring professional approval.

---

# PART C — HOMEPAGE FINAL CONTENT UPDATE

## C1. Hero Section

Keep the existing cinematic satellite terrain, animated roads, moving traffic, camera movements and hero composition.

Main heading:

**Beyond Land. Towards Opportunity.**

Supporting content:

Explore agricultural, residential, commercial and industrial land opportunities across Gharo and surrounding regions through local expertise, regional knowledge and informed real estate guidance.

Small brand identifier:

GHARO PROPERTIES | EST. 2003

Primary CTA:

Explore Opportunities

Secondary CTA, where supported by the existing layout:

Schedule a Consultation

Do not overcrowd the hero.

Keep the existing premium typography and animations.

## C2. Company Introduction

Keep heading:

**Land Is Only The Beginning.**

Replace supporting content with:

Established in 2003, Gharo Properties brings over two decades of on-ground experience in land transactions and consultancy across Gharo, Dhabeji and Thatta.

We help landowners, investors and businesses navigate property decisions through local market knowledge, documentation assistance and professional coordination.

Supporting statement:

**Local Experience. Informed Decisions.**

Use the established year as the source of truth.

Calculate years of experience dynamically rather than hardcoding a number that becomes outdated.

Do not invent founder details, team size, transaction volumes or client numbers.

## C3. Brand Credibility

Where suitable within the existing layout, communicate:

- Established in 2003.
- Local and regional land expertise.
- Documentation and transfer assistance.
- Agricultural, residential, commercial and industrial land solutions.
- Investor and landowner support.

Do not introduce fake statistics, fake reviews, unverified achievements or guaranteed outcomes.

## C4. Animated Regional Connectivity Map

Keep the complete existing cinematic Regional Connectivity Map.

Supporting heading:

**Connected by Geography. Shaped by Opportunity.**

Description:

Explore how Gharo connects to Karachi's industrial economy through major highways, transport networks and surrounding commercial centres.

Preserve every existing working chapter, including the newly implemented CPEC chapter.

Enrich chapter content using the supplied references.

National Highway Connectivity:

N-5 connects Gharo with Dhabeji, Karachi and Thatta, providing a major regional route for commercial transport, industrial movement and agricultural distribution.

Port Connectivity:

Port Qasim is an established maritime and industrial hub. Businesses evaluating sites in the wider corridor should consider actual transport routes, travel costs and operational requirements.

Industrial Connectivity:

The region includes established industrial areas and developing manufacturing projects. Their relevance depends on actual operations, infrastructure and business demand.

CPEC Connectivity:

Dhabeji Special Economic Zone is a priority project under the China-Pakistan Economic Corridor. Its location near the N-5 corridor makes it relevant to regional industrial development and infrastructure planning.

CTA:

Explore Location Intelligence

Maintain the current verified regional route geometry, camera movements and chapter navigation.

Do not duplicate existing chapters or CPEC layers.

## C5. Why Gharo Section

Retain the existing four-card layout and animations.

Card 01 — Regional Connectivity

Gharo connects to the Karachi–Thatta corridor through N-5 and surrounding regional roads, making accessibility an important consideration for agricultural, residential, commercial and industrial land.

Card 02 — Industrial Development

Dhabeji SEZ and developing manufacturing initiatives contribute to the region's evolving industrial landscape.

Card 03 — Port Accessibility

Port Qasim provides an established shipping and industrial ecosystem relevant to businesses assessing logistics and manufacturing locations.

Card 04 — Infrastructure & Regional Activity

Transport links, industrial developments and established renewable-energy activity are important factors to evaluate. Project progress and site-level infrastructure should be independently assessed.

CTA:

Understand Why Gharo Matters

Link this CTA to the Why Gharo? page.

## C6. Documentation Assistance Section

Add a dedicated, compact, premium homepage section highlighting one of the company's important lead-generating services.

Section eyebrow:

DOCUMENTATION & TRANSFER ASSISTANCE

Heading:

**Documents Cancelled? Mutation Stuck?**

Description:

Land ownership and transfer complications can delay important property decisions. Gharo Properties helps landowners understand documentation issues and coordinate the appropriate next steps.

Show the following service areas:

- Cancelled or disputed documents.
- Rejected or pending mutations.
- Ownership-record discrepancies.
- Pending land transfers.
- Documentation review and coordination.

Supporting statement:

Every case is different. Assistance is provided subject to document review, applicable procedures and the requirements of relevant authorities.

Primary CTA:

Discuss Your Documentation Issue

Secondary CTA:

Explore Documentation Services

Use the existing WhatsApp integration where configured.

Link to the Documentation & Transfer Assistance service.

Keep the visual treatment consistent with the existing premium architecture.

A warm ivory contrast section may be used if it integrates naturally with the existing dark theme. Do not introduce a disconnected visual identity.

Do not promise document restoration, successful mutation or guaranteed legal outcomes.

## C7. Selected Opportunities

Keep heading:

**Selected Opportunities.**

Description:

Explore available agricultural, residential, commercial and industrial land with information on location, area, accessibility, intended use and available documentation.

Retain existing property card designs and animations.

For actual property listings, display:

- Property name.
- Reference ID.
- Location.
- Deh.
- Land area.
- Land category.
- Road access.
- Asking price or Price on Request.
- Availability.
- Documentation review status.
- Featured image.

CTA:

View All Properties

Only display genuine, published and eligible properties in production.

If genuine inventory is not available, display an elegant empty state:

"New land opportunities coming soon."

Do not display invented prices, fake availability counts or misleading demonstration listings.

Preserve existing development demonstration records separately where necessary.

## C8. Interactive Land Explorer

Keep the existing Section 06.

Section label:

INTERACTIVE LAND EXPLORER

Main heading:

**See The Land Differently.**

Description:

Explore independent land opportunities across Gharo and surrounding regions. Select a property to discover its location, boundaries, accessibility and surrounding infrastructure.

Preserve the recently implemented multi-location land explorer.

Each property must appear at its actual database-managed coordinates.

Keep:

- Google 3D.
- Hybrid.
- Satellite.
- Street.
- Architectural mode where supported.
- Top view.
- Zoom controls.
- Boundary toggle.
- Region view.
- Reset.
- Fullscreen.
- Directions.
- Property selector.
- Property information panels.
- Smooth camera fly-to.
- MapLibre fallback.

Do not restore the old fixed demonstration layout.

If no real inventory is available, show the regional map with a professional empty state.

Optional property subdivisions must remain property-specific and disabled by default.

For approximate boundaries, clearly communicate that map overlays are indicative and subject to survey and documentation.

## C9. Services Section

Keep heading:

**Expertise Beyond Land.**

Description:

Our services address different stages of land ownership, acquisition, development and marketing.

Use the following official five services.

01 — Land Sales & Transactions

Buying, selling, site visits, negotiations and transaction coordination.

02 — Land Marketing & Sales

Drone videography, professional property presentations, targeted advertising and buyer acquisition.

03 — Documentation & Transfer Assistance

Assistance with cancelled documents, mutation objections, ownership-record discrepancies and pending land transfers through appropriate departmental and professional coordination.

04 — Industrial & Commercial Land Solutions

Sourcing suitable locations for factories, warehouses, logistics operations and commercial business requirements.

05 — Land Development & Planning

Preliminary feasibility, land-use concepts and coordination with relevant planning professionals.

Retain current hover effects, transitions and service animations.

The listed order is the default reference order. Preserve any deliberate service order already saved by the administrator.

Ensure service order remains editable from the admin panel.

Do not hardcode the display order inside individual frontend components.

CTA:

Explore Our Services

## C10. Investment Philosophy

Keep heading:

**Invest With Perspective.**

Description:

An informed land decision requires more than location and asking price.

Ownership records, legal access, permitted land use, utilities, physical site conditions and total acquisition costs should all be evaluated before purchasing property.

CTA:

Explore Investment Insights

Link directly to the Investment Insights page.

## C11. Overseas Pakistanis Section

Insert the new Overseas Pakistanis section after the investment philosophy section and before the final enquiry CTA.

Follow all requirements in Part D.

## C12. Final CTA

Keep heading:

**Your Next Opportunity Starts Here.**

Description:

Tell us whether you're looking to buy land, sell property, source an industrial site, explore development opportunities or seek assistance with a documentation issue.

Primary CTA:

Schedule a Consultation

Secondary CTA:

Arrange a Site Visit

Include an overseas enquiry option through the relevant enquiry flow.

Preserve existing CTA styling and animation.

## C13. Footer

Retain the existing footer design.

Update brand description:

Gharo Properties provides land consultancy, transaction coordination, documentation assistance and development guidance across Gharo, Dhabeji, Thatta and surrounding regions.

Include:

Established 2003.

Final seven-page navigation.

Official five services.

Confirmed contact details.

Business enquiries email.

Policy links.

Add a concise disclaimer:

Property information, boundaries and infrastructure details are provided for general guidance and remain subject to independent verification, applicable approvals and documentation review.

Do not overload the footer with excessive text.

---

# PART D — NEW OVERSEAS PAKISTANIS SECTION

## D1. Objective

Create a dedicated lead-generation section for overseas Pakistanis interested in purchasing, selling, managing or reviewing land in Pakistan.

This section should communicate how Gharo Properties can support clients who are unable to visit Pakistan personally.

It must be relevant to all land categories, not only industrial properties.

## D2. Homepage Section Content

Eyebrow:

FOR OVERSEAS PAKISTANIS

Main heading:

**Closer to Home. Wherever You Are.**

Supporting description:

Living abroad should not prevent you from making informed property decisions in Pakistan.

Gharo Properties helps overseas Pakistanis explore land opportunities, understand documentation requirements and coordinate local property activities through transparent communication and on-ground assistance.

Supporting services:

### Remote Property Guidance

Explore suitable land opportunities based on your location preferences, requirements and intended use.

### Virtual Site Visits

Request available site photography, video walkthroughs and location context to understand a property before arranging an in-person visit.

### Documentation Assistance

Receive guidance on ownership records, mutations, transfer requirements and documentation-related concerns.

### Local Coordination

Coordinate site visits, property enquiries and appropriate next steps with local representatives and relevant professionals.

Primary CTA:

Book an Overseas Consultation

Secondary CTA:

Request a Virtual Site Visit

Trust statement:

Local expertise since 2003. Support wherever you are.

Disclaimer:

Remote assistance is subject to property availability, documentation review, applicable legal requirements and relevant authorisations.

Do not claim that a purchase or transfer can always be completed entirely remotely.

## D3. Visual Direction

Create a premium editorial section consistent with the existing Gharo Properties website.

Desktop layout:

- Two-column composition.
- Strong editorial heading.
- Short supporting copy.
- Four compact service highlights.
- Refined imagery or an existing approved satellite/location asset.
- Clear consultation CTA.

Mobile layout:

- Stacked content.
- Readable typography.
- Optimised image height.
- Easily accessible CTA buttons.
- No horizontal overflow.

Use:

- Existing deep navy colour palette.
- Muted gold accents.
- Existing typography.
- Subtle architectural lines.
- Refined scroll-reveal effects.
- Existing spacing system.

Avoid:

- Generic travel illustrations.
- Fake testimonials.
- Artificial trust badges.
- Excessive flags and icons.
- Heavy decorative elements.
- Additional Google Maps instances solely for visual decoration.

Reuse approved media where appropriate.

Provide a replaceable image through the admin panel.

## D4. Overseas Consultation Workflow

Integrate overseas consultations into the existing enquiry system.

Do not create a disconnected enquiry system.

Add an enquiry type:

"Overseas Property Consultation"

Support the following fields:

- Full name.
- Country of residence.
- International phone or WhatsApp number.
- Email address.
- Enquiry purpose.
- Preferred property location.
- Preferred land category.
- Preferred consultation time or timezone.
- Message.

Enquiry purpose options:

- Buy land.
- Sell land.
- Property documentation.
- Mutation or transfer assistance.
- Industrial or commercial requirements.
- Virtual site visit.
- General consultation.

Avoid collecting sensitive identity documents through the public contact form.

Do not request passport scans, CNIC images, financial credentials or ownership documents during the initial enquiry.

Do not make non-essential fields mandatory.

Apply server-side validation, spam protection and appropriate rate limits.

Display a professional confirmation only after the enquiry is successfully saved.

## D5. WhatsApp Integration

Where a confirmed WhatsApp number is configured, provide an overseas enquiry CTA with a prefilled message:

"Hello Gharo Properties, I am based overseas and would like assistance regarding a property in Pakistan. Please share the consultation process."

Generate the WhatsApp URL from the existing central contact settings.

Do not hardcode a phone number.

If no confirmed WhatsApp number is available, use the existing contact form instead.

## D6. Admin Panel — Overseas Management

Add the Overseas Pakistanis section to the existing homepage Sections Manager.

Allow administrators to edit:

- Section eyebrow.
- Main heading.
- Description.
- Service highlights.
- Service highlight order.
- Supporting image.
- Image alt text.
- Trust statement.
- Primary CTA label.
- Primary CTA destination.
- Secondary CTA label.
- Secondary CTA destination.
- WhatsApp prefilled message.
- Disclaimer.
- Section visibility.
- Section position.

Preserve existing draft, preview and publish functionality.

Add Overseas Property Consultation as an enquiry category.

Allow administrators to filter enquiries by:

- Overseas enquiry.
- Country.
- Enquiry purpose.
- Consultation status.

Reuse the existing enquiry management architecture.

All changes must persist in MySQL and reflect on the website without rebuilding or redeploying.

## D7. Investment Insights Integration

Add a concise supporting subsection:

**Managing Property Decisions From Abroad**

Explain:

- Independent ownership verification.
- Reviewing available land documentation.
- Requesting current site photographs and videos.
- Verifying access and boundaries.
- Reviewing transfer requirements.
- Coordinating with appropriately authorised local representatives.
- Seeking qualified legal advice where necessary.

CTA:

Speak With Our Team

Link to the overseas consultation form.

Do not duplicate the full homepage Overseas section.

---

# PART E — WHY GHARO? PAGE

## E1. Page Hero

Eyebrow:

THE GHARO ADVANTAGE

Heading:

**Why Gharo? A Region Worth Understanding.**

Description:

Gharo's relevance comes from its geography, transport connectivity, industrial development activity and variety of land requirements across the wider Karachi–Thatta corridor.

CTA:

Explore the Regional Map

Use the existing interior page design system.

Ensure sufficient contrast between heading text and dark backgrounds.

## E2. Investor Perspective

Heading:

**Location Is Only One Part of the Decision.**

Content:

Gharo offers a regional context worth evaluating, but individual land opportunities should be assessed according to accessibility, ownership records, permitted land use, available infrastructure and intended purpose.

Introduce four key evaluation perspectives:

- Regional accessibility.
- Industrial and commercial activity.
- Site-level infrastructure.
- Documentation and lawful land use.

## E3. Regional Connectivity

Explain the significance of:

- N-5 National Highway.
- N-110 connectivity.
- Karachi–Hyderabad M-9.
- Karachi.
- Dhabeji.
- Thatta.
- Port Qasim.
- Surrounding agricultural and industrial areas.

Retain relevant existing regional map visuals.

Avoid adding unnecessary duplicate live Google Maps instances.

Reuse existing map assets and components where appropriate.

## E4. Industrial and Regional Development

Create verified information panels for:

- Dhabeji Special Economic Zone.
- Bin Qasim Industrial Park.
- Port Qasim.
- Pakistan Steel Mills and Steel Town.
- BYD-related manufacturing development, subject to verification.
- Foundation Renewable & Technologies development, subject to verification.
- Gharo–Jhimpir renewable-energy activity.

For each project, include where available:

- Project name.
- Location.
- Description.
- Development status.
- Regional relevance.
- Official source.
- Last verification date.

Do not publish unverified project status, acreage, completion dates or employment figures.

Do not present developing projects as operational without evidence.

## E5. Land Categories

Explain how different investors or landowners may evaluate:

Agricultural Land:

Water availability, soil conditions, access, existing use and ownership documentation.

Residential Land:

Access, surrounding settlements, utilities, permitted use and development requirements.

Commercial Land:

Road frontage, accessibility, nearby demand and permitted commercial activity.

Industrial Land:

Transport access, power, water, zoning, operational requirements and site feasibility.

## E6. Closing CTA

Heading:

**Explore the Region. Understand the Opportunity.**

Buttons:

View Properties

Speak With Our Team

---

# PART F — PROPERTIES PAGE

## F1. Property Page Introduction

Heading:

**Land Opportunities, Grounded in Location.**

Description:

Explore agricultural, residential, commercial and industrial properties across Gharo and surrounding regions. Review available information on location, land size, accessibility and documentation before taking the next step.

Retain the existing premium property listing layout.

## F2. Property Filters

Verify existing working filters.

Support:

- All properties.
- Agricultural.
- Residential.
- Commercial.
- Industrial.
- Existing additional categories where relevant.
- Location.
- Land area.
- Asking price.
- Availability.

Use database-driven filter options and counts.

Do not create redundant filters.

## F3. Property Cards

Use genuine property data.

Display the available:

- Featured image.
- Property reference.
- Property title.
- Location.
- Land category.
- Total area.
- Road access.
- Documentation status.
- Asking price or Price on Request.
- Availability.

CTA:

View Property

Where appropriate, include an enquiry action.

Do not invent missing property details.

## F4. Individual Property Pages

Preserve:

- Existing property hero.
- Featured image.
- Image gallery.
- Property details.
- Related properties.
- Enquiry CTA.
- Existing bottom property map.

Do not add any map above the property hero.

The bottom map must display the exact saved coordinates of that individual property.

Show the recorded property boundary where available.

Clearly distinguish approximate and independently verified boundaries.

Display subdivisions only when enabled for that specific property.

Do not show unrelated property plots or generic demonstration land.

## F5. Genuine Inventory Management

Review all existing records.

Keep genuine records intact.

The previously identified demo properties, rentals and land projects must not appear as genuine inventory in production.

Use the existing genuine-only production seed or implement equivalent safe publication rules.

Do not delete local development demonstration records unnecessarily.

Ensure that a database connection failure does not cause public production pages to display bundled fake property listings.

If no genuine properties are published, display a professional empty state with an enquiry CTA.

---

# PART G — LOCATION INTELLIGENCE PAGE

## G1. Page Introduction

Eyebrow:

REGIONAL LOCATION INTELLIGENCE

Heading:

**Understand the Geography Behind the Opportunity.**

Description:

Explore Gharo's regional connections, surrounding industrial activity, transport infrastructure and major development locations through an interactive geographic experience.

## G2. Preserve Interactive Map

Retain the existing Location Intelligence map.

Support the existing working:

- Satellite and standard views.
- Regional location markers.
- Industrial zone markers.
- Property markers where enabled.
- Road overlays.
- CPEC layers.
- Location categories.
- Filters.
- Project information panels.
- Map controls.
- Provider fallback.

Do not replace actual geography with the prototype's schematic map.

## G3. Regional Locations

Review the following locations and add only missing, geographically verified entries:

- Gharo.
- Dhabeji.
- Thatta.
- Karachi.
- Babra Road.
- Ghaggar Phatak.
- Gujjo.
- Mirpur Sakro.
- Banbhore.
- Steel Town.
- Pakistan Steel Mills.
- Bin Qasim Industrial Park.
- Port Qasim.
- Dhabeji SEZ.
- Jhimpir.
- Keti Bandar.
- Verified automotive development locations.
- Verified renewable-energy development locations.

Avoid duplicate markers.

If a location cannot be verified, leave it unpublished or mark it appropriately in the admin.

Do not guess coordinates.

## G4. CPEC and Infrastructure

Retain the recently implemented CPEC functionality.

Clearly distinguish:

- Official CPEC projects.
- Existing operational infrastructure.
- Regional supporting infrastructure.
- Proposed infrastructure.

Show N-5 and M-9 as distinct routes.

Maintain existing verified geometry.

Do not create invented proposed routes.

Where exact route geometry is unavailable, use a verified project location marker.

## G5. Project Information

Ensure map information panels include:

- Project or location name.
- Category.
- Location.
- Description.
- Status.
- Regional significance.
- Official source where applicable.
- Last verification date.

Distances must identify the reference points and measurement method.

Do not publish unsupported distances.

## G6. Admin Integration

Preserve the existing Regional Connectivity admin module, including:

- Locations.
- Routes.
- Zones.
- Chapter management.
- Camera settings.
- CPEC layer management.
- Map settings.

Do not create duplicate management modules.

---

# PART H — INVESTMENT INSIGHTS PAGE

## H1. Hero

Eyebrow:

INFORMED PROPERTY DECISIONS

Heading:

**Invest With Understanding.**

Description:

Land decisions require a clear understanding of location, documentation, accessibility, infrastructure and intended use. Explore the factors that matter before making a commitment.

## H2. Investor Due Diligence Checklist

Create an interactive checklist covering:

1. Ownership and title records.
2. Relevant mutation records.
3. Transfer documentation.
4. Legal access to the property.
5. Permitted land use.
6. Property boundaries and survey.
7. Water and utility availability.
8. Road frontage and transport connectivity.
9. Physical site conditions.
10. Total acquisition and development costs.
11. Relevant permissions and approvals.
12. Independent professional verification.

Use a minimal, premium interactive design.

Checklist selections must not be represented as an official legal verification or certification.

## H3. Documentation and Transfer Insights

Create educational content explaining common concerns:

- Cancelled documents.
- Rejected mutations.
- Ownership-record discrepancies.
- Pending transfer matters.
- Inconsistent property information.
- Boundary and access concerns.

Explain that each case requires individual assessment.

Encourage appropriate professional and departmental verification.

Do not provide misleading legal guarantees.

CTA:

Discuss Your Documentation Issue

## H4. Industrial Land Considerations

Include:

- Logistics requirements.
- Highway access.
- Port connectivity.
- Power and water.
- Permitted industrial use.
- Development costs.
- Operational feasibility.

Avoid guaranteed appreciation claims or speculative price projections.

## H5. Overseas Property Guidance

Include the supporting overseas guidance described in Part D.

## H6. Investment Disclaimer

Include a concise and visible disclaimer:

Information provided on this website is intended for general guidance and does not constitute a guarantee of investment performance, legal ownership or future land value. Independent verification and qualified professional advice are recommended before completing any transaction.

Link to the full Investment Disclaimer page.

---

# PART I — OUR SERVICES PAGE

## I1. Page Introduction

Heading:

**Expertise Beyond Land.**

Description:

From initial property enquiries to documentation, marketing, transaction coordination and development planning, Gharo Properties supports different stages of land ownership and decision-making.

## I2. Official Five Services

Use the following five services across the entire website.

### Land Sales & Transactions

Support for landowners, buyers and investors exploring agricultural, residential, commercial and industrial opportunities.

Include:

- Property sourcing.
- Buying and selling coordination.
- Site visits.
- Negotiation support.
- Transaction coordination.
- Relevant documentation guidance.

CTA:

Discuss Your Property Requirements

### Land Marketing & Sales

Professional property positioning and targeted marketing support for landowners and businesses.

Include:

- Property photography.
- Drone videography where available.
- Professional property presentations.
- Digital marketing.
- Targeted buyer engagement.
- Enquiry and site-visit coordination.

CTA:

Market Your Property

### Documentation & Transfer Assistance

Guidance and coordination for landowners facing documentation, mutation or transfer complications.

Include:

- Cancelled documents.
- Rejected mutations.
- Pending transfers.
- Ownership-record discrepancies.
- Documentation review.
- Appropriate professional and departmental coordination.

CTA:

Discuss Your Documentation Issue

### Industrial & Commercial Land Solutions

Location sourcing and regional guidance for businesses evaluating land for commercial or industrial requirements.

Include:

- Factories.
- Warehouses.
- Logistics operations.
- Commercial developments.
- Site accessibility.
- Preliminary location assessment.

CTA:

Discuss Your Business Requirements

### Land Development & Planning

Preliminary guidance for landowners considering development opportunities and future land use.

Include:

- Land-use concepts.
- Preliminary feasibility.
- Site accessibility.
- Conceptual layouts.
- Planning coordination.
- Relevant professional consultation.

CTA:

Explore Development Planning

## I3. Service Administration

Ensure administrators can:

- Edit service titles.
- Edit short descriptions.
- Edit full descriptions.
- Edit service highlights.
- Upload service imagery.
- Upload or link service videos.
- Edit CTA labels.
- Edit CTA destinations.
- Change service order.
- Publish or unpublish services.

Service numbering must update dynamically according to the saved order.

Homepage and Services page must use the same source of truth.

Preserve current service animations.

---

# PART J — CONTACT PAGE AND GLOBAL CONTACT SETTINGS

## J1. Contact Page Hero

Heading:

**Let's Discuss Your Next Opportunity.**

Description:

Whether you are buying land, selling property, exploring a business location or seeking documentation assistance, our team can help you understand the appropriate next steps.

## J2. Confirmed Business Details

Brand:
Gharo Properties

Established:
2003

Official business and collaboration email:
admin@gharoproperties.pk

Karachi office address:

Shop No. 9, Plot C-16, Burhani Avenue Road, Jetpur Terrace, near Bohri Jamat Khana, Baloch Colony Flyover, Karachi, Pakistan.

Label the address appropriately as the Karachi office.

Do not invent a separate Gharo office.

Phone, WhatsApp number and business hours:

Use confirmed information already available in the current admin settings.

If not available, do not invent these details.

Hide unconfigured contact actions or use the existing enquiry form.

Do not publish:

- +92 300 0000000.
- info@example.com.
- Placeholder WhatsApp numbers.
- Fake office hours.
- "Address to be confirmed."

The official business email must be identified appropriately for business and collaboration enquiries.

Verify the configured customer enquiry routing separately.

## J3. Contact Form

Support enquiry types:

- Buy Land.
- Sell Land.
- Land Marketing.
- Documentation & Transfer.
- Industrial & Commercial Land.
- Development & Planning.
- Overseas Property Consultation.
- Arrange a Site Visit.
- General Enquiry.
- Business & Collaboration.

Use the existing database-backed contact form.

Verify actual submission persistence.

If SMTP is configured, verify email delivery.

If SMTP is not configured, retain the database enquiry workflow and report email delivery as unverified.

Never display a false successful submission.

## J4. Office Map

Preserve the existing contact map.

Use the correct office coordinates only after confirmation.

Do not place the Karachi office marker at generic Gharo coordinates.

If exact coordinates remain unverified, show the confirmed written address and a suitable address-based directions link instead of a false exact pin.

## J5. Global Settings

Ensure the following are centrally managed through the admin panel:

- Phone number.
- WhatsApp number.
- Business email.
- Enquiry email.
- Office address.
- Office coordinates.
- Business hours.
- Instagram.
- Facebook.
- Other social links.
- Default enquiry message.

Changes must reflect across:

- Header.
- Footer.
- Contact page.
- Floating WhatsApp button.
- Property enquiries.
- Overseas consultations.
- Service enquiries.
- Documentation assistance.
- Directions links.

Remove duplicate hardcoded contact details.

---

# PART K — VIDEO CONTENT MANAGEMENT

The reference content includes video placements for:

- Video 01 — Brand introduction.
- Video 03 — Documentation and mutation assistance.
- Video 04 — Overseas property guidance.
- Existing five service video placements.

Provide editable video fields within the relevant existing sections.

Support suitable local uploads or approved external video URLs according to the current architecture.

Include:

- Video URL or media selection.
- Poster image.
- Caption.
- Accessibility information.
- Visibility control.

Do not display blank video containers or broken embeds.

If actual video files are not supplied, keep the relevant video placement hidden until configured.

Do not use invented client videos.

Avoid excessive autoplay media.

Use lazy loading and appropriate video compression.

Respect reduced-motion and mobile performance preferences.

---

# PART L — COMPLETE ADMIN CONTENT MANAGEMENT

## L1. Content Editability

Every new or updated content section must be manageable through the existing admin panel.

This includes:

- Page headings.
- Descriptions.
- Eyebrow text.
- Images.
- Videos.
- CTA labels.
- CTA URLs.
- Section visibility.
- Section position.
- Service order.
- Overseas section.
- Documentation section.
- Investment Insights.
- Why Gharo content.
- Regional project descriptions.
- Contact details.
- Footer content.
- SEO metadata.

Reuse the existing Sections Manager, AutoForm components, publishing system and content schema.

Do not hardcode content that administrators should be able to update.

## L2. Existing Map Admin Modules

Preserve:

- Regional Connectivity.
- Land Explorer.
- API Health & Usage.
- General Map Settings.
- Property location picker.
- Boundary editor.
- Optional subdivision management.

Ensure existing admin routes remain functional.

## L3. Safe Content Migration

Existing production and development data must not be reset.

Before modifying content:

- Identify existing admin-edited records.
- Back up relevant data.
- Compare current content against the approved reference.
- Apply targeted updates to intended website content.
- Preserve unrelated administrator modifications.
- Preserve properties, enquiries, users, media and settings.
- Preserve section visibility and ordering unless explicitly updated.

Do not rely solely on an idempotent seed that inserts missing rows but fails to update existing content.

Implement a controlled content-upgrade mechanism for this release.

The latest approved copy must appear both:

1. On the existing local website with its current database.
2. On a fresh installation using the final cPanel SQL file.

Where appropriate, provide a preview of changes before publication.

---

# PART M — MAP SYSTEM REGRESSION AND GOOGLE API MANAGEMENT

Both existing homepage maps must remain fully operational.

## M1. Cinematic Regional Connectivity Map

Preserve:

- Three.js terrain.
- Existing satellite assets.
- Animated roads.
- Traffic animations.
- Regional chapters.
- CPEC chapter.
- Camera movements.
- Information panels.
- Chapter navigation.
- Existing map legend.

Do not add duplicate live Google Maps instances.

Verify the complete animation sequence from beginning to end.

## M2. Interactive Land Explorer

Preserve:

- Independent property locations.
- Database-managed coordinates.
- Real property markers.
- Optional property boundaries.
- Admin map visibility.
- Property selection.
- Camera fly-to.
- Property panels.
- Region reset.
- Existing map modes.
- Empty inventory handling.

Do not restore the old dummy plot grid.

## M3. Google Maps Availability

Google Maps must remain the preferred provider whenever operational.

Check Google 2D and Google 3D independently.

When the requested Google service becomes unavailable:

- Detect the failure.
- Preserve the current map state.
- Activate the appropriate MapLibre fallback.
- Prevent repeated provider-switching loops.
- Prevent repeated unsuccessful requests.
- Maintain stable camera position.
- Preserve selected property and boundaries.
- Avoid visible flickering or fluctuation.

MapLibre terrain should remain the supported alternative 3D experience when available.

Do not claim that fallback imagery is identical to Google photorealistic 3D.

## M4. Quota Recovery

Preserve controlled recovery logic.

Do not continuously poll Google Maps.

Avoid unnecessary requests after quota exhaustion.

Use available documented error signals and appropriate cooldown periods.

When Google becomes available again, restore it through a controlled, stable transition.

## M5. API Health

Retain the existing API Health & Usage dashboard.

Clearly distinguish:

- Browser-reported map initialisations.
- Observed provider status.
- Official Google Cloud usage.
- Technical quota limits.
- Monthly free usage allowance.
- Billable usage.

If authorised official monitoring access is unavailable, clearly display that limitation.

Do not display fabricated remaining quota figures.

Do not change Google Cloud billing, pricing plans or quota settings.

## M6. API Testing

Use mocked provider responses for repetitive automated tests.

Only perform essential live API smoke tests if the actual quota is available.

Report live Google rendering as unverified if the available quota or browser key restrictions prevent testing.

Do not exhaust the demo quota through repetitive tests.

---

# PART N — FINAL DESIGN AND USER EXPERIENCE AUDIT

Review the entire website at desktop, tablet and mobile sizes.

Preserve:

- Existing premium typography.
- Dark navy visual identity.
- Muted gold accents.
- Cinematic design.
- Page transitions.
- Scroll animations.
- Hero animations.
- Map animations.
- Header behaviour.
- Service hover effects.
- Property cards.
- Existing footer style.

The reference mockup contains useful content but must not override the actual website's established visual system.

Check for:

- Invisible or low-contrast headings.
- Black text on dark backgrounds.
- Overlapping text.
- Excessive empty spaces.
- Unnecessary padding.
- Broken layouts.
- Horizontal overflow.
- Unresponsive buttons.
- Incorrect navigation links.
- Broken images.
- Missing content.
- Repeated content.
- Mobile menu issues.
- Header flickering.
- Map flickering.
- Incorrect map heights.
- Footer alignment.
- Unwanted scroll behaviour.
- Animation conflicts.
- Loading states.
- Empty states.

Ensure the new Overseas and Documentation sections integrate naturally into the existing homepage.

Do not make the website excessively text-heavy.

Use concise editorial copy and progressive disclosure for detailed information.

---

# PART O — SEO AND PRODUCTION CONTENT VERIFICATION

## O1. SEO Titles

Use appropriate unique SEO titles for the seven pages.

Homepage suggested title:

Gharo Properties | Land Consultants in Gharo, Dhabeji & Thatta

Homepage suggested meta description:

Established in 2003, Gharo Properties provides land sales, documentation assistance, industrial and commercial land solutions, and development guidance across Gharo and surrounding regions.

Provide relevant unique metadata for:

- Why Gharo?
- Properties.
- Location Intelligence.
- Investment Insights.
- Our Services.
- Contact.

Use natural search-relevant terminology.

Avoid keyword stuffing.

## O2. Technical SEO

Verify:

- Canonical URLs.
- Production domain configuration.
- Open Graph metadata.
- Social sharing previews.
- Favicon.
- Dynamic sitemap.
- Robots.txt.
- Breadcrumbs.
- Semantic headings.
- Image alt text.
- Structured data where appropriate.
- Correct HTTP status codes.
- Proper redirects.
- Mobile accessibility.

Ensure admin pages and private endpoints are not indexed.

Exclude demonstration inventory, unpublished properties and draft pages from the sitemap.

Remove hardcoded Vercel preview URLs from production metadata.

Use:

https://gharoproperties.pk

## O3. Content Accuracy

Verify:

- No placeholder phone numbers.
- No placeholder email addresses.
- No lorem ipsum.
- No fabricated property prices.
- No fake reviews.
- No fake achievements.
- No unverified infrastructure claims.
- No unsupported distances.
- No unsupported CPEC routes.
- No guaranteed investment returns.
- No misleading legal assurances.

Verify external infrastructure facts against reliable official sources.

Use existing verified information where current and adequately supported.

If information cannot be verified, use neutral wording or leave it unpublished.

---

# PART P — CPANEL HOSTING OPTIMISATION

The actual existing hosting account limits are:

- Total disk storage: 2.3 GB.
- Physical memory: 1 GB.
- CPU allocation: 100%.
- Disk I/O: 10 MB/s.
- Entry processes: 20.
- Bandwidth: 23.7 GB.
- File count: Unlimited.
- Node.js deployment interface: Available.
- SSL: Valid.
- Production domain: gharoproperties.pk.

The deployment must be optimised for these constraints.

## P1. Review Existing Deployment Approach

Inspect:

- Current package.json.
- Current lockfile.
- Next.js configuration.
- Existing server.js.
- Prisma configuration.
- Existing deployment packaging scripts.
- Previous cPanel ZIP packages.
- Current build size.
- Existing storage optimisation work.
- Production dependency requirements.

Do not repeat completed optimisation work unnecessarily.

## P2. Production Build Strategy

Evaluate the safest compatible deployment approach:

- Existing source-only deployment.
- Linux-compatible prebuilt deployment.
- Next.js standalone output.
- Production dependency pruning.

Choose the most reliable approach for the confirmed cPanel environment.

Do not ship Windows-built native dependencies as Linux-compatible runtime files.

Do not blindly switch to standalone output without verifying:

- Prisma client generation.
- MariaDB adapter.
- Sharp.
- Media uploads.
- Next.js image optimisation.
- Static assets.
- Server actions.
- Database connectivity.
- Existing custom startup requirements.
- cPanel application-manager compatibility.

Where possible, avoid heavy production builds directly on the 1 GB RAM hosting server.

Do not simply increase the Node.js heap limit beyond available hosting memory.

## P3. Storage Optimisation

Targets, where technically feasible:

- Installed runtime footprint below 1 GB.
- Normal initial runtime memory below 500 MB.
- Sufficient remaining disk capacity for database growth, property images, media, business emails and backups.

Measure the actual:

- Source assets.
- Production dependencies.
- Runtime build.
- Static assets.
- Build caches.
- Deployment ZIP.
- Estimated installation peak storage.
- Persistent media usage.
- Runtime memory.

Clearly label actual measurements and estimates.

Do not claim that the 1 GB RAM or 2.3 GB storage hosting is sufficient unless adequately verified.

## P4. Media Optimisation

Verify existing media upload behaviour.

Implement or retain:

- Appropriate image size limits.
- WebP compression where supported.
- Image dimension optimisation.
- Safe file type validation.
- Persistent media storage.
- Proper error handling.
- Optimised video handling.

Do not visibly degrade property imagery or important map assets.

Do not include temporary development uploads in the production package.

Preserve genuine approved media.

## P5. Server Performance

Review:

- Database connection pooling.
- Unnecessary server processes.
- Cache management.
- Image processing memory usage.
- API request limits.
- Heavy server-side tasks.
- Map telemetry storage.
- Log growth.

Avoid unnecessary background processes.

Retain visitor-browser rendering for cinematic visualisations where already implemented.

---

# PART Q — FINAL DATABASE AND SQL PACKAGE

## Q1. Database Compatibility

Use the existing MySQL / MariaDB architecture.

Verify compatibility with the required database version.

Retain all existing non-destructive migrations.

Do not reset the database.

Do not delete genuine records.

## Q2. Updated SQL File

Regenerate:

`database/gharo-properties.sql`

The fresh installation SQL must contain:

- Complete current database schema.
- Latest migration history.
- Final seven-page navigation.
- Updated homepage content.
- Why Gharo content.
- Properties page content.
- Location Intelligence content.
- Investment Insights content.
- Updated five services.
- Contact information.
- Overseas section.
- Documentation section.
- Updated enquiry categories.
- Regional connectivity chapters.
- Existing verified CPEC content.
- Land Explorer configuration.
- Global settings.
- Policy pages.
- Admin roles and permissions.
- API Health configuration.

Do not include private credentials or test administrators.

Do not include fabricated public property inventory.

If development demo inventory is useful, provide a separately identified optional development seed.

## Q3. Existing Installation Upgrade

Generate a non-destructive upgrade mechanism containing the necessary:

- Schema changes.
- Content updates.
- New sections.
- Navigation changes.
- Enquiry categories.
- Settings changes.

Preserve existing administrator edits that are unrelated to this release.

Ensure existing installations can be updated without importing the fresh-install SQL over an existing database.

Provide clear instructions for both:

A. Fresh cPanel installation.

B. Updating an existing installation.

## Q4. Database Testing

Verify:

- Fresh SQL import.
- Migration status.
- Required tables.
- Default content.
- Admin role creation.
- Production administrator creation.
- Content editing.
- Property creation.
- Media uploads.
- Enquiry submissions.
- Overseas enquiries.
- Data persistence after restart.

Ensure all updated content appears correctly after a fresh installation.

---

# PART R — COMPLETE FINAL WEBSITE TESTING

Do not simply rely on previous test reports.

Run targeted regression tests for all changes in this final phase.

Update outdated tests where legitimate requirements changed.

Do not remove assertions or weaken test coverage just to achieve passing results.

## R1. Code Quality

Run:

- TypeScript checks.
- ESLint.
- Production build.
- Existing relevant unit tests.
- Database schema validation.
- Existing integration tests.

Resolve all newly introduced errors.

Report any remaining warnings or limitations.

## R2. Public Page Testing

Test all seven primary pages:

1. Home.
2. Why Gharo?
3. Properties.
4. Location Intelligence.
5. Investment Insights.
6. Our Services.
7. Contact.

Also test:

- Individual property pages.
- Existing secondary routes.
- Redirects.
- Policy pages.
- Sitemap.
- Robots.txt.
- Not-found pages.

Verify each route against the actual production build.

## R3. Homepage Testing

Verify:

- Hero content.
- Establishment year.
- Existing hero animation.
- Company introduction.
- Regional connectivity map.
- CPEC chapter.
- Why Gharo section.
- Documentation section.
- Selected Opportunities.
- Interactive Land Explorer.
- Services.
- Investment philosophy.
- New Overseas section.
- Final CTA.
- Footer.

Verify that all previously working animations remain intact.

## R4. Overseas Section Testing

Test:

- Desktop layout.
- Mobile layout.
- Section visibility.
- Admin content editing.
- Image replacement.
- CTA destinations.
- Overseas enquiry form.
- International phone input.
- Country selection.
- Enquiry validation.
- Database persistence.
- Admin enquiry filtering.
- WhatsApp link generation.
- Missing WhatsApp configuration handling.
- Confirmation messages.
- Draft and publish behaviour.

## R5. Admin Testing

Test:

- Admin authentication.
- User permissions.
- Sections Manager.
- Page management.
- Navigation.
- Global contact settings.
- Services management.
- Service reordering.
- Overseas section editing.
- Documentation section editing.
- Investment Insights editing.
- Property creation.
- Property image upload.
- Property location picker.
- Property boundary editing.
- Land Explorer management.
- Regional Connectivity management.
- CPEC settings.
- API Health & Usage.
- Enquiry management.
- SEO settings.
- Policy editing.
- Logout.

Verify that data survives application restarts.

## R6. Map Testing

Simulate:

- Google Maps available.
- Google 3D unavailable.
- Google 2D unavailable.
- Both Google services unavailable.
- Quota exhaustion.
- Temporary network failure.
- Provider recovery.
- MapLibre fallback.
- Rapid map mode switching.
- Property selection.
- Boundary toggling.
- Region reset.
- Fullscreen.
- Mobile map controls.
- Empty inventory.
- Multiple independent property locations.

Verify no:

- Flickering.
- Repeated loading.
- Infinite provider switching.
- Unexpected camera jumps.
- Broken boundaries.
- Missing markers.
- Unhandled JavaScript errors.

## R7. Responsive Testing

Test representative viewport widths from small mobile to large desktop.

Include:

320px, 375px, 390px, 430px, 768px, 1024px, 1280px, 1440px and 1920px.

Check:

- Navigation.
- Hero.
- Typography.
- Cards.
- Forms.
- Both homepage maps.
- Overseas section.
- Documentation section.
- Service animations.
- Property pages.
- Footer.
- Admin interfaces.

Verify touch interactions and no horizontal page overflow.

## R8. Performance Testing

Measure relevant production-build performance.

Review:

- Largest Contentful Paint.
- Cumulative Layout Shift.
- Interaction responsiveness where measurable.
- JavaScript bundle size.
- Image loading.
- Map lazy loading.
- Animation smoothness.
- Runtime memory.
- Server startup.
- Database query behaviour.

Report the actual test environment.

Do not present local desktop measurements as guaranteed production-hosting performance.

## R9. Security Testing

Verify:

- Admin authorisation.
- Server action authorisation.
- Protected API routes.
- File upload validation.
- Input validation.
- CSRF protections where applicable.
- Rate limits.
- Contact form spam protection.
- Sensitive environment variable handling.
- No credential leakage.
- No test admin credentials in production.
- No public access to private uploaded documents.

## R10. Final Acceptance

Before packaging:

- Resolve remaining critical failures.
- Re-run failed tests.
- Confirm the latest production build.
- Confirm all intended content appears correctly.
- Confirm new content is editable through the admin panel.
- Confirm all seven navigation destinations work.
- Confirm no demonstration properties appear as genuine production inventory.
- Confirm both existing maps remain functional under supported conditions.

Where a live service cannot be verified, explicitly report the limitation.

Do not mark an unverified test as passed.

---

# PART S — FINAL SCREENSHOTS

Save permanent screenshots inside:

`deploy/screenshots/final/`

Do not rely solely on temporary operating-system folders.

Provide screenshots of:

- Homepage desktop.
- Homepage mobile.
- Why Gharo desktop and mobile.
- Properties desktop and mobile.
- Location Intelligence desktop and mobile.
- Investment Insights desktop and mobile.
- Services desktop and mobile.
- Contact desktop and mobile.
- New Documentation section.
- New Overseas section desktop.
- New Overseas section mobile.
- Overseas consultation form.
- Regional Connectivity Map.
- CPEC chapter.
- Interactive Land Explorer.
- MapLibre fallback.
- Admin Overseas section editor.
- Admin enquiry management.
- Admin services order.
- Admin property location picker.
- Admin API Health dashboard.

If Google quota is unavailable, clearly label fallback screenshots as MapLibre.

Do not claim they demonstrate live Google Maps rendering.

Keep QA screenshots outside the production ZIP unless explicitly needed.

---

# PART T — FINAL UPDATED CPANEL DEPLOYMENT ZIP

## T1. Replace the Previous Deployment Package

The existing deployment ZIP is outdated after these final content and feature changes.

Generate a new final archive named:

`gharo-properties-cpanel-final.zip`

Expected location:

`C:\Users\Brandimg2go\Desktop\ghari new\deploy\gharo-properties-cpanel-final.zip`

Preserve a previous verified release or checksum for rollback if available.

Do not accidentally package an old build.

The new package must contain the latest final website state after all changes in this prompt.

## T2. Required Package Contents

Include all files required by the selected and verified deployment strategy:

- Latest application source or verified Linux-compatible runtime build.
- Required runtime assets.
- Package.json.
- Package lockfile.
- Compatible production startup file.
- Next.js configuration.
- Public assets.
- Required map assets.
- Prisma schema.
- Required generated client or generation instructions.
- All required migrations.
- Updated database/gharo-properties.sql.
- Database upgrade SQL files.
- Production administrator creation script.
- Environment variable template.
- CPANEL-DEPLOYMENT.md.
- ADMIN-GUIDE.md.
- FINAL-ACCEPTANCE-REPORT.md.
- Content update report.
- Hosting optimisation report.

Ensure archive paths are Linux-compatible.

Ensure extracted files have the correct application root structure.

## T3. Exclude Unnecessary Files

Exclude:

- .git.
- Local database binaries.
- Local environment secrets.
- Actual API keys.
- Test admin passwords.
- Development caches.
- Windows-specific binaries.
- Temporary files.
- Raw test logs.
- Unnecessary screenshots.
- Old deployment ZIPs.
- Unnecessary development dependencies.
- Unapproved test media.
- Demo inventory not required for production.

Do not exclude required runtime assets.

## T4. Environment Configuration

Provide a secure .env.example covering the variables actually required by the current application.

Include configuration placeholders for:

- DATABASE_URL.
- Production website URL.
- Authentication secrets.
- Google Maps browser API key.
- Google Places API key.
- Google Maps Embed API key.
- Persistent upload directory.
- SMTP configuration where applicable.
- Node.js runtime configuration.

Do not include actual secrets.

Clearly explain which NEXT_PUBLIC variables must be configured before the production build.

Document the required Google Maps production domain restrictions.

Do not modify Google Cloud settings automatically.

## T5. Package Verification

Verify:

- ZIP integrity.
- Correct path separators.
- Flat application root where required.
- Required files.
- Secret scan.
- Correct startup configuration.
- Runtime dependencies.
- Database compatibility.
- Latest SQL content.
- Migration completeness.
- Production build success.
- Fresh installation compatibility.
- Updated content and overseas functionality.

Generate a SHA-256 checksum for the final archive.

Report exact archive size.

Estimate the actual installed footprint and peak installation storage requirements.

---

# PART U — UPDATED CPANEL DEPLOYMENT GUIDE

Update:

`CPANEL-DEPLOYMENT.md`

The guide must be specific to the available cPanel Node.js deployment interface and current hosting limitations.

Document the exact steps for:

1. Backing up existing website files and database if applicable.
2. Preserving the existing domain.
3. Preserving existing SSL configuration.
4. Preserving existing email accounts.
5. Creating a MySQL database.
6. Creating a database user.
7. Assigning database permissions.
8. Importing the latest SQL file.
9. Uploading the final deployment ZIP.
10. Extracting or deploying the package.
11. Configuring the Node.js application.
12. Selecting a compatible Node.js version.
13. Setting the correct application root.
14. Setting the startup file.
15. Configuring production environment variables.
16. Installing required dependencies where applicable.
17. Generating the Prisma client where applicable.
18. Building the application only where required.
19. Configuring persistent media storage.
20. Creating the production administrator.
21. Configuring Google Maps domain restrictions.
22. Starting and restarting the application.
23. Verifying HTTPS.
24. Verifying the public website.
25. Verifying the admin panel.
26. Testing property uploads.
27. Testing overseas enquiries.
28. Verifying database persistence.
29. Monitoring memory and disk usage.
30. Rolling back if deployment fails.

Do not assume SSH or terminal access is available.

Clearly identify any step requiring hosting-provider support.

The guide must explicitly distinguish a fresh deployment from updating an existing installation.

Do not recommend importing the fresh database SQL over an existing production database.

---

# PART V — FINAL COMPLETION REPORT

Generate:

`FINAL-ACCEPTANCE-REPORT.md`

Include the following sections.

## V1. Website Content

Report:

- All seven pages.
- Updated sections.
- New content.
- New Documentation section.
- New Overseas section.
- Final navigation.
- Admin-editable fields.
- Remaining unconfirmed content.

## V2. Existing Functionality

Confirm the status of:

- Cinematic hero.
- Regional Connectivity Map.
- CPEC chapter.
- Interactive Land Explorer.
- Google Maps fallback.
- Property management.
- Boundary editing.
- Admin panel.
- Existing animations.

## V3. Testing

Provide:

- Test suite names.
- Total tests.
- Passed tests.
- Failed tests.
- Skipped tests.
- Live API verification status.
- Production build result.
- Responsive test results.
- Database test results.
- Security test results.

Do not hide failed or skipped tests.

## V4. Hosting Readiness

Provide:

- Required Node.js version.
- Database requirements.
- Recommended deployment strategy.
- Final ZIP size.
- Uncompressed package size.
- Installed dependency footprint.
- Installed runtime footprint.
- Peak installation storage estimate.
- Measured runtime memory.
- Compatibility with 1 GB RAM.
- Compatibility with 2.3 GB disk storage.
- Remaining hosting limitations.

## V5. Remaining Client Inputs

Clearly identify any missing:

- Confirmed phone number.
- Confirmed WhatsApp number.
- Office hours.
- Exact office map coordinates.
- Actual property inventory.
- Property photos.
- Surveyed boundaries.
- Approved service videos.
- Social media links.
- SMTP configuration.
- Final legal approval.

Do not fabricate missing information.

Use professional empty states or hide unconfigured features where appropriate.

## V6. Final Deployment Files

Provide:

- Exact ZIP location.
- Exact ZIP filename.
- File size.
- SHA-256 checksum.
- SQL file location.
- Deployment guide location.
- Admin guide location.
- Final acceptance report location.
- Screenshot directory.

Clearly identify whether the application is ready for manual cPanel deployment or whether a critical blocker remains.

---

# PART W — STRICT FINAL RESTRICTIONS

Do not redesign the website.

Do not rebuild the project from scratch.

Do not replace the established visual identity.

Do not remove existing working animations.

Do not remove existing maps.

Do not restore the old fixed plot grid.

Do not downgrade Google Maps imagery.

Do not fabricate properties, prices or availability.

Do not fabricate infrastructure information.

Do not invent contact details.

Do not delete genuine property records.

Do not reset the database.

Do not overwrite unrelated admin changes.

Do not expose credentials.

Do not activate Google Cloud billing.

Do not modify Google Cloud quota settings.

Do not push to GitHub.

Do not modify the remote repository.

Do not deploy to Vercel.

Do not deploy directly to cPanel.

Do not change DNS records.

Do not delete the existing hosted website or email accounts.

A local Git commit may be created after successful verification.

All deployment files must remain local for manual review.

---

# FINAL EXECUTION ORDER

Execute the work in the following order:

Phase 1 — Inspect the existing website and reference content.

Phase 2 — Finalise the seven-page website structure and navigation.

Phase 3 — Update the complete website content.

Phase 4 — Add the Documentation Assistance section.

Phase 5 — Add the Overseas Pakistanis section.

Phase 6 — Complete admin content management and enquiry integration.

Phase 7 — Verify both existing map systems and preserve all functionality.

Phase 8 — Finalise global contact settings, SEO and policy links.

Phase 9 — Apply non-destructive database and content updates.

Phase 10 — Optimise deployment for the confirmed cPanel resource limits.

Phase 11 — Complete production-build, responsive, integration, security and regression testing.

Phase 12 — Resolve remaining critical failures.

Phase 13 — Capture permanent final screenshots.

Phase 14 — Regenerate the final database SQL.

Phase 15 — Generate and verify the latest cPanel deployment ZIP.

Phase 16 — Complete the final acceptance report and deployment guide.

Do not stop after producing a plan.

Implement the required changes.

Complete the remaining verification.

Reuse previous successful work to avoid unnecessary repeated development.

Prioritise completion of the final deployment candidate today, without skipping critical tests or misrepresenting incomplete verification.

The final objective is a complete, polished, content-ready and technically verified Gharo Properties website with seven primary pages, the new Overseas Pakistanis section, complete admin management, preserved cinematic maps and animations, and an updated deployment package suitable for manual upload to the existing cPanel hosting account.

Finish by providing the final ZIP path, exact package size, checksum, hosting requirements, test summary and remaining blockers.