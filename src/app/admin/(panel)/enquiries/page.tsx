import Link from "next/link";
import { requirePage } from "@/lib/admin/auth";
import { rows } from "@/lib/rows";
import { Badge, PageHeader, Table } from "@/components/admin/ui";
import { INQUIRY_TYPES, OVERSEAS_PURPOSES, OVERSEAS_TYPE, purposeLabel } from "@/lib/enquiry";

export const metadata = { title: "Enquiries" };

const NOTIF: Record<string, [string, "green" | "amber" | "red" | "slate"]> = {
  sent: ["Email sent", "green"],
  pending: ["Email pending", "amber"],
  failed: ["Email failed", "red"],
  not_configured: ["Stored only", "slate"],
};

type Filters = { q?: string; type?: string; status?: string; read?: string; country?: string; purpose?: string; overseas?: string };

export default async function EnquiriesAdmin({ searchParams }: { searchParams: Promise<Filters> }) {
  const { db } = await requirePage("enquiries");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const data = rows(
    await db.enquiry.findMany({
      where: {
        ...(q ? { OR: [{ name: { contains: q } }, { email: { contains: q } }, { phone: { contains: q } }, { message: { contains: q } }] } : {}),
        ...(sp.overseas === "1" ? { type: OVERSEAS_TYPE } : sp.type ? { type: sp.type.slice(0, 40) } : {}),
        ...(sp.country ? { country: { contains: sp.country.trim().slice(0, 80) } } : {}),
        ...(sp.purpose ? { purpose: sp.purpose.slice(0, 40) } : {}),
        ...(sp.status ? { status: sp.status.slice(0, 32) } : {}),
        ...(sp.read === "unread" ? { isRead: false } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 200,
      select: { id: true, name: true, email: true, phone: true, type: true, propertyRef: true, country: true, purpose: true, status: true, isRead: true, notificationStatus: true, createdAt: true },
    })
  );
  // countries seen so far (for the filter list)
  const countries = (await db.enquiry.findMany({ where: { country: { not: "" } }, distinct: ["country"], select: { country: true }, take: 100 })).map((r) => r.country).sort();
  const qs = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]).toString();
  return (
    <>
      <PageHeader
        title="Enquiries"
        description="Every website enquiry is stored here, whether or not email notification is configured. Personal data is visible only to Enquiry Managers and Super Admins."
        actions={
          <a href={`/api/admin/enquiries/export${qs ? `?${qs}` : ""}`} className="h-10 rounded-md border border-slate-300 bg-white px-4 text-sm font-medium leading-10 hover:bg-slate-50">
            Export CSV
          </a>
        }
      />
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={sp.q} placeholder="Search name, email, phone, message…" className="h-10 w-72 rounded-md border border-slate-300 px-3 text-sm" />
        <select name="type" defaultValue={sp.type ?? ""} className="h-10 rounded-md border border-slate-300 px-3 text-sm">
          <option value="">All types</option>
          {INQUIRY_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        <select name="status" defaultValue={sp.status ?? ""} className="h-10 rounded-md border border-slate-300 px-3 text-sm">
          <option value="">All statuses</option>
          {["new", "contacted", "qualified", "site_visit_scheduled", "closed", "archived"].map((s) => (
            <option key={s} value={s}>
              {s.replace(/_/g, " ")}
            </option>
          ))}
        </select>
        <label className="flex h-10 items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-sm">
          <input type="checkbox" name="overseas" value="1" defaultChecked={sp.overseas === "1"} /> Overseas only
        </label>
        <select name="country" defaultValue={sp.country ?? ""} className="h-10 rounded-md border border-slate-300 px-3 text-sm" aria-label="Country">
          <option value="">All countries</option>
          {countries.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select name="purpose" defaultValue={sp.purpose ?? ""} className="h-10 rounded-md border border-slate-300 px-3 text-sm" aria-label="Enquiry purpose">
          <option value="">All purposes</option>
          {OVERSEAS_PURPOSES.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
        <select name="read" defaultValue={sp.read ?? ""} className="h-10 rounded-md border border-slate-300 px-3 text-sm">
          <option value="">Read & unread</option>
          <option value="unread">Unread only</option>
        </select>
        <button className="h-10 rounded-md border border-slate-300 bg-white px-4 text-sm">Filter</button>
      </form>
      <Table head={["Received", "Name", "Type", "Country / purpose", "Property", "Status", "Notification", ""]}>
        {data.map((e) => (
          <tr key={e.id} className={e.is_read ? "" : "bg-amber-50/40"}>
            <td className="px-4 py-2.5 text-xs text-slate-500">{new Date(e.created_at).toLocaleString("en-GB")}</td>
            <td className={`px-4 py-2.5 ${e.is_read ? "" : "font-semibold"}`}>
              {e.name}
              <p className="text-xs font-normal text-slate-500">{e.email}</p>
            </td>
            <td className="px-4 py-2.5 text-xs">
              {INQUIRY_TYPES.find((t) => t.value === e.type)?.label ?? e.type}
              {e.type === OVERSEAS_TYPE && <Badge tone="blue">Overseas</Badge>}
            </td>
            <td className="px-4 py-2.5 text-xs">
              {e.country || "—"}
              {e.purpose && <p className="text-slate-500">{purposeLabel(e.purpose)}</p>}
            </td>
            <td className="px-4 py-2.5 text-xs">{e.property_ref || "—"}</td>
            <td className="px-4 py-2.5">
              <Badge tone={e.status === "new" ? "amber" : e.status === "closed" || e.status === "archived" ? "slate" : "blue"}>{e.status.replace(/_/g, " ")}</Badge>
            </td>
            <td className="px-4 py-2.5">
              <Badge tone={NOTIF[e.notification_status]?.[1] ?? "slate"}>{NOTIF[e.notification_status]?.[0] ?? e.notification_status}</Badge>
            </td>
            <td className="px-4 py-2.5 text-right">
              <Link href={`/admin/enquiries/${e.id}`} className="font-medium hover:underline">
                Open →
              </Link>
            </td>
          </tr>
        ))}
      </Table>
      {!data?.length && <p className="mt-6 text-center text-sm text-slate-500">No enquiries match.</p>}
    </>
  );
}
