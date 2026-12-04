"use client";
import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";
import { COUNTRY_SUGGESTIONS, enquirySchema, INQUIRY_TYPES, LAND_CATEGORIES, OVERSEAS_PURPOSES, OVERSEAS_TYPE, type InquiryType, type OverseasPurpose } from "@/lib/enquiry";
import MagneticButton from "@/components/ui/MagneticButton";

type Status =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "success"; stored: boolean; notification: string }
  | { kind: "error"; message: string; offline?: boolean };
type Fields = "name" | "email" | "phone" | "type" | "property" | "message" | "consent" | "country" | "purpose" | "preferredLocation" | "landCategory" | "preferredTime";
type Option = { slug: string; label: string; demo: boolean };

/** types for which location / land-category preferences are useful */
const WANTS_PREFERENCES: InquiryType[] = [OVERSEAS_TYPE, "land-purchase", "industrial-land", "development-planning"];

export default function EnquiryForm({
  initialType,
  initialPurpose,
  initialProperty,
  service,
  plot,
  properties,
  rentals,
  whatsapp,
  phone,
  email,
}: {
  initialType?: InquiryType;
  initialPurpose?: OverseasPurpose;
  initialProperty?: string;
  service?: string;
  plot?: string;
  properties: Option[];
  rentals: Option[];
  /** "" when no confirmed WhatsApp number is configured */
  whatsapp: string;
  phone: string;
  email: string;
}) {
  const uid = useId();
  const [errors, setErrors] = useState<Partial<Record<Fields, string>>>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [type, setType] = useState<string>(initialType ?? "");
  const overseas = type === OVERSEAS_TYPE;
  const prefs = WANTS_PREFERENCES.includes(type as InquiryType);
  // legacy categories are offered only when a link pre-selects them (e.g. /rent → rental enquiry)
  const types = INQUIRY_TYPES.filter((t) => !("legacy" in t && t.legacy) || t.value === initialType);
  const defaultMessage = plot
    ? `I'm interested in plot ${plot}.`
    : service
      ? `I'm interested in your ${service.replace(/-/g, " ")} service.`
      : initialPurpose === "virtual-site-visit"
        ? "I would like to request a virtual site visit."
        : "";

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const val = (k: string) => String(fd.get(k) ?? "");
    const data = {
      name: val("name"),
      email: val("email"),
      phone: val("phone"),
      type: val("type"),
      property: val("property") + (plot ? ` · plot ${plot}` : ""),
      country: overseas ? val("country") : "",
      purpose: overseas ? val("purpose") : "",
      preferredLocation: prefs ? val("preferredLocation") : "",
      landCategory: prefs ? val("landCategory") : "",
      preferredTime: overseas ? val("preferredTime") : "",
      message: val("message"),
      consent: fd.get("consent") === "on",
      company: val("company"),
    };
    const parsed = enquirySchema.safeParse(data);
    if (!parsed.success) {
      const fe: Partial<Record<Fields, string>> = {};
      parsed.error.issues.forEach((i) => {
        const k = i.path[0] as Fields;
        if (!fe[k]) fe[k] = i.message;
      });
      setErrors(fe);
      form.querySelector<HTMLElement>(`[name="${Object.keys(fe)[0]}"]`)?.focus();
      return;
    }
    setErrors({});
    setStatus({ kind: "sending" });
    try {
      const res = await fetch("/api/enquiry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...data, sourcePath: window.location.pathname + window.location.search }) });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string; code?: string; stored?: boolean; notification?: string; fieldErrors?: Record<string, string> };
      // confirmation is shown ONLY after the server reports the enquiry stored (or emailed)
      if (res.ok && json.ok && (json.stored || json.notification === "sent")) {
        setStatus({ kind: "success", stored: !!json.stored, notification: json.notification ?? "" });
        form.reset();
        setType("");
        return;
      }
      if (json.fieldErrors) setErrors(json.fieldErrors as Partial<Record<Fields, string>>);
      setStatus({ kind: "error", message: json.message ?? "Something went wrong. Please try again.", offline: json.code === "not_configured" });
    } catch {
      setStatus({ kind: "error", message: "Network error — please check your connection and try again." });
    }
  };

  const err = (k: Fields) =>
    errors[k] ? (
      <p id={`${uid}-${k}-err`} className="mt-2 text-xs text-[#d89a8b]" role="alert">
        {errors[k]}
      </p>
    ) : null;
  const a11y = (k: Fields) => ({ "aria-invalid": !!errors[k] || undefined, "aria-describedby": errors[k] ? `${uid}-${k}-err` : undefined });

  if (status.kind === "success") {
    return (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="border hairline p-8 md:p-10" role="status" data-enquiry-success>
        <p className="t-label text-gold">Enquiry received</p>
        <p className="t-sub mt-4">Thank you. Our team will be in touch shortly.</p>
        <p className="mt-4 text-xs text-mist">
          {status.stored ? "Your enquiry has been recorded securely." : "Your enquiry has been sent."}
          {status.stored && status.notification === "sent" && " Our team has been notified by email."}
        </p>
        <button onClick={() => setStatus({ kind: "idle" })} className="t-label mt-8 text-mist underline-offset-4 hover:text-bone hover:underline">
          Send another enquiry
        </button>
      </motion.div>
    );
  }

  const input = "field text-[16px] md:text-base"; // 16px avoids iOS zoom-on-focus
  return (
    <form onSubmit={onSubmit} noValidate className="grid grid-cols-1 gap-x-10 gap-y-7 md:grid-cols-2 md:gap-y-8" aria-describedby={`${uid}-note`} data-enquiry-form>
      <div>
        <label htmlFor={`${uid}-name`} className="t-label text-mist">Full name *</label>
        <input id={`${uid}-name`} name="name" autoComplete="name" className={input} {...a11y("name")} />
        {err("name")}
      </div>
      <div>
        <label htmlFor={`${uid}-email`} className="t-label text-mist">Email address *</label>
        <input id={`${uid}-email`} name="email" type="email" autoComplete="email" inputMode="email" className={input} {...a11y("email")} />
        {err("email")}
      </div>
      <div>
        <label htmlFor={`${uid}-phone`} className="t-label text-mist">{overseas ? "International phone / WhatsApp *" : "Phone number *"}</label>
        <input id={`${uid}-phone`} name="phone" type="tel" autoComplete="tel" inputMode="tel" placeholder={overseas ? "+971 …, +44 …" : "+92 …"} className={input} {...a11y("phone")} />
        {err("phone")}
      </div>
      <div>
        <label htmlFor={`${uid}-type`} className="t-label text-mist">Enquiry type *</label>
        <select id={`${uid}-type`} name="type" value={type} onChange={(e) => setType(e.target.value)} className={input} {...a11y("type")}>
          <option value="" disabled>Select…</option>
          {types.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
        {err("type")}
      </div>

      {overseas && (
        <fieldset className="contents" aria-label="Overseas consultation details" data-overseas-fields>
          <div>
            <label htmlFor={`${uid}-country`} className="t-label text-mist">Country of residence *</label>
            <input id={`${uid}-country`} name="country" list={`${uid}-countries`} autoComplete="country-name" className={input} {...a11y("country")} />
            <datalist id={`${uid}-countries`}>
              {COUNTRY_SUGGESTIONS.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
            {err("country")}
          </div>
          <div>
            <label htmlFor={`${uid}-purpose`} className="t-label text-mist">Enquiry purpose *</label>
            <select id={`${uid}-purpose`} name="purpose" defaultValue={initialPurpose ?? ""} className={input} {...a11y("purpose")}>
              <option value="" disabled>Select…</option>
              {OVERSEAS_PURPOSES.map((p) => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </select>
            {err("purpose")}
          </div>
          <div className="md:col-span-2">
            <label htmlFor={`${uid}-time`} className="t-label text-mist">Preferred consultation time / timezone</label>
            <input id={`${uid}-time`} name="preferredTime" placeholder="e.g. weekday evenings, GMT+4" className={input} {...a11y("preferredTime")} />
            {err("preferredTime")}
          </div>
        </fieldset>
      )}

      {prefs && (
        <>
          <div>
            <label htmlFor={`${uid}-loc`} className="t-label text-mist">Preferred property location</label>
            <input id={`${uid}-loc`} name="preferredLocation" placeholder="e.g. Gharo, Dhabeji, Thatta" className={input} {...a11y("preferredLocation")} />
            {err("preferredLocation")}
          </div>
          <div>
            <label htmlFor={`${uid}-cat`} className="t-label text-mist">Preferred land category</label>
            <select id={`${uid}-cat`} name="landCategory" defaultValue="" className={input} {...a11y("landCategory")}>
              <option value="">Any / not sure</option>
              {LAND_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
        </>
      )}

      <div className="md:col-span-2">
        <label htmlFor={`${uid}-property`} className="t-label text-mist">Property interest{plot ? ` · plot ${plot}` : ""}</label>
        <select id={`${uid}-property`} name="property" defaultValue={initialProperty ?? ""} className={input} {...a11y("property")}>
          <option value="">Not specific / general</option>
          {properties.length > 0 && (
            <optgroup label={`For sale${properties.every((p) => p.demo) ? " (demonstration listings)" : ""}`}>
              {properties.map((p) => (
                <option key={p.slug} value={p.slug}>{p.label}{p.demo ? " · demo" : ""}</option>
              ))}
            </optgroup>
          )}
          {rentals.length > 0 && (
            <optgroup label={`For rent${rentals.every((p) => p.demo) ? " (demonstration listings)" : ""}`}>
              {rentals.map((r) => (
                <option key={r.slug} value={r.slug}>{r.label}{r.demo ? " · demo" : ""}</option>
              ))}
            </optgroup>
          )}
        </select>
      </div>
      <div className="md:col-span-2">
        <label htmlFor={`${uid}-message`} className="t-label text-mist">Message *</label>
        <textarea id={`${uid}-message`} name="message" rows={5} defaultValue={defaultMessage} className={`${input} resize-none`} {...a11y("message")} />
        {err("message")}
        {overseas && <p className="mt-2 text-xs text-mist">Please do not send passport, CNIC or ownership documents through this form — we will tell you what is needed and how to share it securely.</p>}
      </div>
      <div className="hidden" aria-hidden>
        <label>
          Company <input name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="md:col-span-2">
        <label className="flex min-h-11 items-start gap-3 text-sm text-mist">
          <input type="checkbox" name="consent" className="mt-1 h-5 w-5 shrink-0 accent-[#B9A17C]" {...a11y("consent")} />
          I agree that Gharo Properties may contact me about this enquiry.
        </label>
        {err("consent")}
      </div>
      <div className="flex flex-col gap-5 md:col-span-2 md:flex-row md:items-center md:justify-between">
        <p id={`${uid}-note`} className="text-xs text-mist">* Required. We use your details only to respond to this enquiry.</p>
        <MagneticButton type="submit" size="lg" disabled={status.kind === "sending"} className="w-full sm:w-auto [&>*]:w-full">
          {status.kind === "sending" ? "Sending…" : "Submit enquiry"}
        </MagneticButton>
      </div>
      <AnimatePresence>
        {status.kind === "error" && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="alert" className="border border-[#d89a8b]/40 bg-[#d89a8b]/5 p-5 text-sm md:col-span-2">
            <p className="text-bone">{status.message}</p>
            {status.offline && (
              <div className="mt-4 flex flex-wrap gap-4 text-mist">
                {whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="text-gold underline underline-offset-4">WhatsApp us</a>}
                {phone && <a href={`tel:${phone.replace(/[^+0-9]/g, "")}`} className="underline underline-offset-4 hover:text-bone">{phone}</a>}
                {email && <a href={`mailto:${email}`} className="underline underline-offset-4 hover:text-bone">{email}</a>}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  );
}
