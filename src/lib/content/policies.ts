/**
 * Default legal pages (seed content + fallback when no database is configured).
 *
 * DRAFT TEXT: written from what this website actually does (enquiry storage in MySQL, optional SMTP
 * notification, staff-only cookies, one sessionStorage flag, third-party map tiles, no analytics or
 * advertising). It is NOT legal advice. Items in [square brackets] must be completed by the business,
 * and every policy must be reviewed by the owner and a qualified Pakistani lawyer before relying on it.
 * Each page shows a "draft pending review" notice until an admin switches it off.
 */

export interface DefaultPolicy {
  slug: string;
  title: string;
  footerLabel: string;
  position: number;
  description: string;
  intro: string;
  body: string;
}

const DATE = "2026-12-01";
export const POLICY_DRAFT_DATE = DATE;

const contactLine = `<p>Contact us using the details shown below and on our <a href="/contact">Contact page</a>.</p>`;

export const DEFAULT_POLICIES: DefaultPolicy[] = [
  {
    slug: "privacy-policy",
    title: "Privacy Policy",
    footerLabel: "Privacy Policy",
    position: 0,
    description: "How Gharo Properties collects, uses, stores and protects personal information submitted through this website.",
    intro: "This policy explains what personal information this website collects, why, and how it is protected.",
    body: `<h2>1. Who we are</h2>
<p>This website is operated by <strong>[Registered business name]</strong> (“Gharo Properties”, “we”, “us”), a real estate advisory business based in [office address], Sindh, Pakistan. ${"[Business registration details, if applicable.]"}</p>
<h2>2. Information we collect</h2>
<h3>Information you give us</h3>
<p>When you submit the enquiry form (including property enquiries and site-visit requests) we collect:</p>
<ul>
<li>your name, email address and telephone number;</li>
<li>the type of enquiry and, where you choose one, the property you are asking about;</li>
<li>the message you write;</li>
<li>your confirmation that we may contact you about the enquiry.</li>
</ul>
<p>If you contact us directly by telephone, email or WhatsApp, we receive whatever information you choose to share through that channel.</p>
<h3>Information collected automatically</h3>
<ul>
<li><strong>Technical request data.</strong> Like most websites, our server receives your IP address, browser type and the pages you request. When you submit an enquiry we store a one-way, keyed hash of your IP address (not the address itself) to help prevent spam and abuse, together with the page from which the form was sent.</li>
<li><strong>Browser storage.</strong> We store one small flag in your browser’s session storage so the introductory animation plays only once per visit. See our <a href="/cookie-policy">Cookie Policy</a>.</li>
</ul>
<p>We do <strong>not</strong> use analytics, advertising or social-media tracking tools on this website.</p>
<h2>3. How we use your information</h2>
<ul>
<li>to respond to your enquiry and arrange site visits you request;</li>
<li>to provide information about properties and services you have asked about;</li>
<li>to keep a record of enquiries and our communications;</li>
<li>to protect the website against spam, misuse and security threats;</li>
<li>to comply with applicable legal obligations.</li>
</ul>
<p>We do not sell your personal information, and we do not use it for unrelated marketing without your consent.</p>
<h2>4. How your information is stored</h2>
<p>Enquiries are stored in our website database on servers provided by our hosting provider, <strong>[hosting provider and server location]</strong>. When email notifications are enabled, a copy of the enquiry is also sent to our business email inbox. Access to enquiries in our administration system is restricted to authorised staff with the relevant role.</p>
<h2>5. Security</h2>
<p>We use reasonable technical and organisational measures to protect personal information, including encrypted connections (HTTPS), role-based access for staff, hashed staff passwords and access logs. No method of transmission or storage is completely secure, so we cannot guarantee absolute security.</p>
<h2>6. Third-party services</h2>
<ul>
<li><strong>Hosting and email.</strong> Our hosting provider stores the website and its database; our email provider handles notification emails.</li>
<li><strong>Google Maps Platform.</strong> Our interactive maps, 3D views and the Contact page map are provided by Google (Maps JavaScript API, Maps Embed API). When a map loads, Google receives your IP address and standard request information. If you use a location search box, the text you type is sent to Google Places to suggest locations. Google processes this information under the <a href="https://policies.google.com/privacy">Google Privacy Policy</a> and the <a href="https://cloud.google.com/maps-platform/terms">Google Maps Platform Terms</a>. Maps load only when you scroll to them or open them.</li>
<li><strong>Open map data.</strong> When Google Maps is unavailable, maps load images from OpenFreeMap, EOX (Sentinel-2 cloudless imagery) and Amazon Web Services (terrain data). These providers receive your IP address and standard request information when the images load.</li>
<li><strong>Your location.</strong> The “My location” button on the map page asks your browser for permission first; your position is used only to centre the map in your browser and is not sent to us.</li>
<li><strong>WhatsApp.</strong> If you choose to contact us through a WhatsApp link, your conversation is handled by WhatsApp under its own privacy policy.</li>
</ul>
<h2>7. How long we keep information</h2>
<p>We keep enquiries for as long as needed to respond to them and for our legitimate business records, and then delete them. <strong>[Retention period to be confirmed, e.g. 24 months after the last contact]</strong>. You can ask us to delete your enquiry earlier (see below).</p>
<h2>8. Your choices and rights</h2>
<p>You may ask us to:</p>
<ul>
<li>tell you what personal information we hold about you;</li>
<li>correct inaccurate information;</li>
<li>delete your information, where we are not required to keep it;</li>
<li>stop contacting you.</li>
</ul>
<p>We will respond within a reasonable time and in line with the laws of Pakistan that apply to us.</p>
<h2>9. Children</h2>
<p>This website is intended for adults interested in property transactions. We do not knowingly collect information from children.</p>
<h2>10. Changes to this policy</h2>
<p>We may update this policy. The “Last updated” date above shows when it last changed.</p>
<h2>11. Contact</h2>
${contactLine}`,
  },
  {
    slug: "terms-and-conditions",
    title: "Terms & Conditions",
    footerLabel: "Terms & Conditions",
    position: 1,
    description: "The terms that apply to using the Gharo Properties website, its property information, enquiries and site-visit requests.",
    intro: "Please read these terms carefully. By using this website you agree to them.",
    body: `<h2>1. About these terms</h2>
<p>These terms apply to your use of this website, operated by <strong>[Registered business name]</strong> (“Gharo Properties”, “we”, “us”). If you do not agree with them, please do not use the website.</p>
<h2>2. Use of the website</h2>
<ul>
<li>You may use the website for lawful, personal or business research into property and our services.</li>
<li>You must not misuse the website, attempt to gain unauthorised access to it or its administration area, interfere with its operation, or submit false, abusive or automated enquiries.</li>
<li>We may suspend or restrict access to the website at any time for maintenance or security reasons.</li>
</ul>
<h2>3. Intellectual property</h2>
<p>The website design, text, graphics, logos and original imagery belong to Gharo Properties or its licensors. Map data, satellite imagery and terrain data are provided by third parties under their own licences, credited on the site. You may not copy or reuse our content for commercial purposes without written permission.</p>
<h2>4. Property information</h2>
<ul>
<li>Property descriptions, areas, prices, availability, maps and boundaries are provided for general information and may contain errors or become outdated.</li>
<li>Listings marked <strong>“Demonstration”</strong> are illustrative examples and are not offers of real property.</li>
<li>Maps, plot layouts and boundaries are illustrative unless they are expressly stated to be survey-provided or independently verified.</li>
<li>Nothing on this website is an offer, contract or guarantee. Any transaction is subject to a separate written agreement.</li>
</ul>
<h2>5. Prices and availability</h2>
<p>Prices and availability can change at any time without notice. “Price on request” means the price is provided individually. A property shown as available may already be under offer or sold.</p>
<h2>6. Enquiries and site visits</h2>
<ul>
<li>Submitting an enquiry or site-visit request does not create any obligation on you or on us, and does not reserve a property.</li>
<li>Site visits are subject to confirmation, access arrangements and safety conditions. Please follow any instructions given by our representative during a visit.</li>
</ul>
<h2>7. Documentation and due diligence</h2>
<p>Buyers and investors are responsible for verifying ownership, title, approvals, dimensions, encumbrances and all documentation through the relevant authorities and their own legal advisers before any payment or commitment. See our <a href="/investment-disclaimer">Property &amp; Investment Disclaimer</a>.</p>
<h2>8. Third-party links</h2>
<p>The website links to third-party websites (for example official government project pages and map providers). We are not responsible for their content, accuracy or availability.</p>
<h2>9. Limitation of liability</h2>
<p>To the extent permitted by law, Gharo Properties is not liable for any loss arising from reliance on information on this website, from errors or omissions, or from the website being unavailable. Nothing in these terms limits liability that cannot be limited under applicable law.</p>
<h2>10. Governing law and disputes</h2>
<p>These terms are governed by the laws of Pakistan. Disputes will be subject to the jurisdiction of the courts at <strong>[city — to be confirmed by legal review]</strong>. We encourage you to contact us first so we can try to resolve any concern informally.</p>
<h2>11. Changes</h2>
<p>We may update these terms. The “Last updated” date above shows when they last changed.</p>
<h2>12. Contact</h2>
${contactLine}`,
  },
  {
    slug: "investment-disclaimer",
    title: "Property & Investment Disclaimer",
    footerLabel: "Investment Disclaimer",
    position: 2,
    description: "Important information about property data, maps, prices, development projects and investment risk on the Gharo Properties website.",
    intro: "Property and land investment involves risk. Please read this disclaimer before relying on any information on this website.",
    body: `<h2>1. Information only — not advice</h2>
<p>Content on this website is general information. It is <strong>not</strong> legal, financial, tax or investment advice. Before making any decision, obtain independent advice from qualified legal and financial professionals.</p>
<h2>2. Independent verification is required</h2>
<ul>
<li>All property information — including ownership, title, areas, dimensions, approvals and documentation status — must be independently verified with the relevant land records and authorities before any payment or commitment.</li>
<li>A documentation status of “provided, not independently verified” means documents were supplied to us but have not been checked by an independent party.</li>
</ul>
<h2>3. Prices and availability</h2>
<p>Prices and availability change and are not guaranteed until confirmed in a written agreement. Listings marked “Demonstration” are illustrative and are not real offers.</p>
<h2>4. Maps, boundaries and geographical information</h2>
<ul>
<li>Maps, satellite views, plot layouts and boundaries are <strong>illustrative</strong> unless explicitly labelled as survey-provided or independently verified.</li>
<li>Locations, distances and travel information are based on open data (such as OpenStreetMap) and may be approximate.</li>
<li>Satellite imagery may be several years old and may not show current conditions.</li>
</ul>
<h2>5. Infrastructure and development projects</h2>
<p>References to planned or under-construction infrastructure and projects (for example special economic zones, roads, ports or industrial estates) are based on publicly available official sources at the date stated. Such projects may be delayed, changed or cancelled. They must <strong>not</strong> be treated as guaranteed outcomes or as guarantees of property value.</p>
<h2>6. No guaranteed returns</h2>
<p>Property values can fall as well as rise. Past performance, regional growth or proposed development does not guarantee future returns, rental income or capital appreciation.</p>
<h2>7. Your responsibility</h2>
<p>You are responsible for your own investment decisions and for carrying out appropriate due diligence, including legal checks on ownership and documentation.</p>
<h2>8. Contact</h2>
${contactLine}`,
  },
  {
    slug: "cookie-policy",
    title: "Cookie Policy",
    footerLabel: "Cookie Policy",
    position: 3,
    description: "The cookies and browser storage the Gharo Properties website actually uses — no analytics or advertising cookies.",
    intro: "This policy lists the cookies and similar technologies this website actually uses.",
    body: `<h2>1. Summary</h2>
<p>For visitors browsing the public website, <strong>we</strong> set no cookies. We do not use analytics, advertising, profiling or social-media tracking cookies. Embedded Google maps may set Google’s own cookies (see section 4).</p>
<h2>2. Browser storage used for all visitors</h2>
<ul>
<li><strong>gp-intro</strong> (session storage) — remembers that the introductory animation has already played during this visit, so it is not repeated on every page. It contains no personal information and is deleted when you close the browser tab.</li>
</ul>
<h2>3. Cookies used only by our staff</h2>
<p>These are set only for authorised staff who sign in to the administration area:</p>
<ul>
<li><strong>gp_session</strong> — keeps a staff member signed in securely. Strictly necessary; HTTP-only (not readable by scripts); expires after a period of inactivity or when the staff member signs out.</li>
<li><strong>__prerender_bypass</strong> — set only when a signed-in staff member previews unpublished content. Strictly necessary for that preview; ends with the browser session.</li>
</ul>
<h2>4. Third-party content</h2>
<p>Interactive maps are provided by Google Maps Platform (and, as a fallback, by OpenFreeMap, EOX and Amazon Web Services). These services receive standard request information such as your IP address. The map on our Contact page is embedded from google.com; Google may set or read its own cookies inside that embedded map under the <a href="https://policies.google.com/technologies/cookies">Google cookie policy</a>. We do not control those cookies and do not receive information from them. If you follow a link to Google Maps, WhatsApp or another external website, that website’s own cookie policy applies.</p>
<h2>5. Managing cookies and storage</h2>
<p>You can clear or block cookies and site data in your browser settings. Blocking them will not affect the public website, although the introductory animation may play again.</p>
<h2>6. Changes</h2>
<p>If we add any new cookies or similar technologies (for example analytics), we will update this policy first and, where required, ask for your consent.</p>
<h2>7. Contact</h2>
${contactLine}`,
  },
];

/** Section content for a default policy (shared by the seed and the no-database fallback). */
export const policyContent = (p: DefaultPolicy) => ({
  eyebrow: "Legal",
  title: p.title,
  subheadline: p.intro,
  effectiveDate: DATE,
  lastUpdated: DATE,
  draftNotice: true,
  body: p.body,
});
