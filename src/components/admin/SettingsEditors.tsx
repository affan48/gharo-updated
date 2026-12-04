"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AutoForm, Button, ConfirmButton, Input, Select, useAction, type FieldSpec } from "./ui";
import { deleteRedirect, deleteService, reorderServices, saveAnimationSettings, saveGlobalSettings, saveHeaderFooter, saveNavigation, saveRedirect, saveSeo, saveService } from "@/app/admin/actions/content";

const link = (label = "Link"): FieldSpec => ({ name: "links", label, type: "objectList", itemLabel: "Link", max: 12, fields: [{ name: "label", label: "Label", type: "text" }, { name: "href", label: "URL", type: "url" }] });

export function GlobalSettingsForm({ initial, locations }: { initial: Record<string, unknown>; locations: { id: string; name: string }[] }) {
  const specs: FieldSpec[] = [
    { name: "hb", label: "Branding", type: "heading" },
    { name: "brand.name", label: "Brand name", type: "text" },
    { name: "brand.tagline", label: "Tagline", type: "text" },
    { name: "brand.description", label: "Description (SEO & footer fallback)", type: "textarea", rows: 2 },
    { name: "brand.logoUrl", label: "Primary logo", type: "media", hint: "Leave empty to use the built-in mark." },
    { name: "brand.logoAltUrl", label: "Alternate logo (footer)", type: "media" },
    { name: "brand.mobileLogoUrl", label: "Mobile logo", type: "media" },
    { name: "brand.faviconUrl", label: "Favicon (SVG/PNG)", type: "media" },
    { name: "brand.established", label: "Year established", type: "number", min: 1900, max: 2100, step: 1, hint: "Years of experience are calculated from this year. Copy can use {established} and {years}." },
    { name: "hc", label: "Contact information", type: "heading", hint: "Enter CONFIRMED details only. A field left empty is hidden everywhere on the site (header, footer, contact page, WhatsApp buttons) — visitors then use the enquiry form." },
    { name: "contact.phone", label: "Telephone (leave empty until confirmed)", type: "text" },
    { name: "contact.whatsapp", label: "WhatsApp number — digits only with country code, e.g. 9230xxxxxxxx (leave empty until confirmed)", type: "text" },
    { name: "contact.whatsappMessage", label: "Default WhatsApp opening message", type: "textarea", rows: 2 },
    { name: "contact.email", label: "Business email", type: "email" },
    { name: "contact.emailLabel", label: "Business email label", type: "text", hint: "e.g. Business & collaboration enquiries" },
    { name: "contact.enquiryEmail", label: "Enquiry notification email (optional)", type: "email", hint: "Receives website enquiries when SMTP is configured. The server setting ENQUIRY_TO_EMAIL takes precedence." },
    { name: "contact.addressLabel", label: "Address label", type: "text", hint: "e.g. Karachi office" },
    { name: "contact.address", label: "Office address", type: "textarea", rows: 2 },
    { name: "contact.hours", label: "Business hours (leave empty until confirmed)", type: "text" },
    { name: "contact.officeCoordsConfirmed", label: "Office coordinates are confirmed", type: "toggle", hint: "Off: the Contact page shows the written address with an address-based directions link (no map pin). On: the office is pinned at the coordinates below." },
    { name: "contact.officeLat", label: "Office latitude", type: "number", step: 0.000001 },
    { name: "contact.officeLng", label: "Office longitude", type: "number", step: 0.000001 },
    { name: "__officeLocation", label: "Office location on the map", type: "location", latName: "contact.officeLat", lngName: "contact.officeLng", hint: "Used by the Contact page map and directions only when “Office coordinates are confirmed” is on." },
    { name: "social", label: "Social media links", type: "objectList", itemLabel: "Link", max: 12, fields: [{ name: "label", label: "Network", type: "text" }, { name: "href", label: "URL", type: "url" }] },
    { name: "ha", label: "Appearance", type: "heading", hint: "Colours apply site-wide. Keep strong contrast between background and text." },
    { name: "appearance.ink", label: "Primary background", type: "color" },
    { name: "appearance.ink2", label: "Secondary background", type: "color" },
    { name: "appearance.surface", label: "Surface", type: "color" },
    { name: "appearance.deep", label: "Deep accent", type: "color" },
    { name: "appearance.bone", label: "Primary text", type: "color" },
    { name: "appearance.mist", label: "Secondary text", type: "color" },
    { name: "appearance.gold", label: "Accent (gold)", type: "color" },
    { name: "appearance.headingFont", label: "Heading font", type: "select", options: [{ value: "manrope", label: "Manrope" }, { value: "sora", label: "Sora" }] },
    { name: "appearance.bodyFont", label: "Body font", type: "select", options: [{ value: "dm-sans", label: "DM Sans" }, { value: "inter", label: "Inter" }] },
    { name: "appearance.sectionSpacing", label: "Section spacing", type: "select", options: ["compact", "default", "airy"].map((v) => ({ value: v, label: v })) },
    { name: "appearance.buttonStyle", label: "Button style", type: "select", options: [{ value: "pill", label: "Pill" }, { value: "square", label: "Square" }] },
    { name: "hm", label: "Map", type: "heading" },
    { name: "map.primaryLocationId", label: "Primary map focus", type: "select", options: locations.map((l) => ({ value: l.id, label: l.name })) },
  ];
  return <AutoForm initial={initial} specs={specs} save={(v) => saveGlobalSettings(v)} />;
}

export function HeaderFooterForm({ initial }: { initial: Record<string, unknown> }) {
  const specs: FieldSpec[] = [
    { name: "hh", label: "Header", type: "heading" },
    { name: "header.ctaLabel", label: "Header CTA label", type: "text" },
    { name: "header.ctaHref", label: "Header CTA destination", type: "url" },
    { name: "header.showCurrentPage", label: "Show current-page indicator", type: "toggle" },
    { name: "hf", label: "Footer", type: "heading" },
    { name: "footer.description", label: "Footer description", type: "textarea", rows: 2 },
    { name: "footer.copyright", label: "Copyright text", type: "text", hint: "{year} is replaced automatically." },
    { name: "footer.columns", label: "Extra footer columns", type: "objectList", itemLabel: "Column", max: 4, fields: [{ name: "title", label: "Column title", type: "text" }, link("Links")] },
    { name: "social", label: "Social links", type: "objectList", itemLabel: "Link", max: 12, fields: [{ name: "label", label: "Network", type: "text" }, { name: "href", label: "URL", type: "url" }] },
  ];
  return <AutoForm initial={initial} specs={specs} save={(v) => saveHeaderFooter(v)} />;
}

export function AnimationForm({ initial }: { initial: Record<string, unknown> }) {
  const specs: FieldSpec[] = [
    { name: "h1", label: "Global", type: "heading", hint: "All values are validated and clamped to ranges that keep the site usable." },
    { name: "cursor", label: "Custom cursor (desktop only)", type: "toggle" },
    { name: "preloader", label: "First-visit preloader", type: "toggle" },
    { name: "preloaderStyle", label: "Preloader style", type: "select", options: [{ value: "contour", label: "Contour lines" }, { value: "minimal", label: "Minimal" }] },
    { name: "intensity", label: "Animation intensity (0–1.5)", type: "number", min: 0, max: 1.5, step: 0.1 },
    { name: "reducedMotion", label: "Reduced-motion behaviour", type: "select", options: [{ value: "respect", label: "Respect the visitor’s setting (recommended)" }, { value: "minimal", label: "Minimal motion for everyone" }] },
    { name: "h2", label: "Desktop scrolling", type: "heading" },
    { name: "smoothScroll", label: "Smooth scrolling", type: "toggle" },
    { name: "lerp", label: "Scroll smoothing (0.06 heavy – 0.20 responsive)", type: "number", min: 0.06, max: 0.2, step: 0.01 },
    { name: "wheelMultiplier", label: "Wheel speed (0.6–1.6)", type: "number", min: 0.6, max: 1.6, step: 0.05 },
    { name: "scrub", label: "Scroll-linked animation lag (s, 0–2)", type: "number", min: 0, max: 2, step: 0.1 },
    { name: "desktopPinnedScale", label: "Pinned storytelling length (0.5–1.2)", type: "number", min: 0.5, max: 1.2, step: 0.05 },
    { name: "h3", label: "Mobile", type: "heading" },
    { name: "mobileSmoothScroll", label: "Smooth scrolling on touch devices", type: "toggle", hint: "Off = native touch scrolling (most responsive)." },
    { name: "touchMultiplier", label: "Touch speed (0.6–2)", type: "number", min: 0.6, max: 2, step: 0.05 },
    { name: "mobilePinnedScale", label: "Pinned storytelling length on mobile (0.35–1)", type: "number", min: 0.35, max: 1, step: 0.05 },
    { name: "mobileReduced3D", label: "Reduced 3D complexity on mobile", type: "toggle" },
  ];
  return <AutoForm initial={initial} specs={specs} save={(v) => saveAnimationSettings(v)} />;
}

export function NavigationForm({ initial }: { initial: Record<string, unknown>[] }) {
  const specs: FieldSpec[] = [
    {
      name: "items",
      label: "Menu items (in order)",
      type: "objectList",
      itemLabel: "Item",
      max: 12,
      fields: [
        { name: "label", label: "Label", type: "text" },
        { name: "href", label: "URL", type: "url" },
        { name: "image", label: "Menu preview image", type: "media" },
        { name: "visible", label: "Visible", type: "toggle" },
      ],
    },
  ];
  return <AutoForm initial={{ items: initial }} specs={specs} save={(v) => saveNavigation(v.items as unknown[])} submitLabel="Save navigation" />;
}

export function ServiceForm({ id, initial }: { id: string | null; initial: Record<string, unknown> }) {
  const router = useRouter();
  const { exec } = useAction();
  const specs: FieldSpec[] = [
    { name: "title", label: "Title", type: "text", hint: "The service number (01, 02 …) follows the order on the Services list." },
    { name: "slug", label: "Anchor slug", type: "text" },
    { name: "status", label: "Status", type: "select", options: ["draft", "published", "archived"].map((v) => ({ value: v, label: v })) },
    { name: "short", label: "Short description", type: "textarea", rows: 2 },
    { name: "description", label: "Description", type: "textarea", rows: 4 },
    { name: "points", label: "Service highlights", type: "stringList", max: 10 },
    { name: "image", label: "Background image", type: "media" },
    { name: "hcta", label: "Call to action", type: "heading" },
    { name: "ctaLabel", label: "CTA label", type: "text", hint: "e.g. Discuss Your Documentation Issue" },
    { name: "ctaHref", label: "CTA destination", type: "url", hint: "e.g. /contact?type=documentation#enquiry" },
    { name: "hvid", label: "Video (optional)", type: "heading", hint: "Upload an MP4/WebM or paste a YouTube / Vimeo link. Hidden until a video is set — never an empty player." },
    { name: "videoUrl", label: "Video file or link", type: "media", accept: "video" },
    { name: "videoPoster", label: "Video poster image", type: "media" },
    { name: "videoCaption", label: "Video caption", type: "text" },
  ];
  return (
    <AutoForm
      initial={initial}
      specs={specs}
      save={(v) => saveService(id, v)}
      afterSave={(r) => !id && r.ok && r.data && router.replace(`/admin/services?edit=${(r.data as { id: string }).id}`)}
      extraActions={() => id && <ConfirmButton label="Delete this service?" onConfirm={() => exec(() => deleteService(id), { onOk: () => router.push("/admin/services") })}>Delete</ConfirmButton>}
    />
  );
}

export function ServiceOrder({ items }: { items: { id: string; title: string; number: string; status: string }[] }) {
  const [list, setList] = useState(items);
  const { pending, exec } = useAction();
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    setList(next);
  };
  return (
    <div>
      <ul className="divide-y divide-slate-100 text-sm">
        {list.map((s, i) => (
          <li key={s.id} className="flex items-center gap-2 py-2">
            <span className="w-8 text-slate-400">{String(i + 1).padStart(2, "0")}</span>
            <Link href={`/admin/services?edit=${s.id}`} className="flex-1 hover:underline">
              {s.title} {s.status !== "published" && <span className="text-xs text-amber-700">({s.status})</span>}
            </Link>
            <Button size="sm" variant="ghost" onClick={() => move(i, -1)} aria-label="Move up">
              ↑
            </Button>
            <Button size="sm" variant="ghost" onClick={() => move(i, 1)} aria-label="Move down">
              ↓
            </Button>
          </li>
        ))}
      </ul>
      <Button size="sm" className="mt-3" disabled={pending} onClick={() => exec(() => reorderServices(list.map((s) => s.id)))}>
        Save order
      </Button>
    </div>
  );
}

export function SeoForm({ type, entityKey, initial }: { type: "page" | "property" | "rental"; entityKey: string; initial: Record<string, unknown> }) {
  const specs: FieldSpec[] = [
    { name: "title", label: "SEO title", type: "text", hint: "~50–60 characters" },
    { name: "description", label: "Meta description", type: "textarea", rows: 2, hint: "~140–160 characters" },
    { name: "canonical", label: "Canonical URL (optional)", type: "url" },
    { name: "ogTitle", label: "Open Graph title", type: "text" },
    { name: "ogDescription", label: "Open Graph description", type: "textarea", rows: 2 },
    { name: "ogImage", label: "Social sharing image (1200×630)", type: "media" },
    { name: "noindex", label: "Hide from search engines (noindex)", type: "toggle" },
  ];
  return <AutoForm key={`${type}-${entityKey}`} initial={initial} specs={specs} save={(v) => saveSeo(type, entityKey, v)} />;
}

export function RedirectsManager({ items }: { items: { id: string; from_path: string; to_path: string; status_code: number }[] }) {
  const [v, setV] = useState({ from: "", to: "", code: 308 });
  const { pending, exec } = useAction();
  return (
    <div className="space-y-3">
      <ul className="divide-y divide-slate-100 text-sm">
        {items.map((r) => (
          <li key={r.id} className="flex items-center gap-2 py-2 font-mono text-xs">
            <span className="flex-1">
              {r.from_path} → {r.to_path} <span className="text-slate-400">({r.status_code})</span>
            </span>
            <ConfirmButton label="Remove this redirect?" onConfirm={() => exec(() => deleteRedirect(r.id))}>
              Remove
            </ConfirmButton>
          </li>
        ))}
        {!items.length && <li className="py-2 text-slate-500">No redirects. They are created automatically when a published slug changes.</li>}
      </ul>
      <form
        className="grid gap-2 sm:grid-cols-[1fr_1fr_110px_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          exec(() => saveRedirect(v), { onOk: () => setV({ from: "", to: "", code: 308 }) });
        }}
      >
        <Input placeholder="/old-path" value={v.from} onChange={(e) => setV({ ...v, from: e.target.value })} aria-label="From path" />
        <Input placeholder="/new-path" value={v.to} onChange={(e) => setV({ ...v, to: e.target.value })} aria-label="To path" />
        <Select value={String(v.code)} onChange={(e) => setV({ ...v, code: Number(e.target.value) })} options={["308", "301", "307", "302"].map((c) => ({ value: c, label: c }))} aria-label="Status code" />
        <Button disabled={pending}>Add</Button>
      </form>
    </div>
  );
}
