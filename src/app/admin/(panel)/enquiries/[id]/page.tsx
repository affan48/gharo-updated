import { notFound } from "next/navigation";
import { requirePage } from "@/lib/admin/auth";
import { row } from "@/lib/rows";
import { Badge, Card, PageHeader } from "@/components/admin/ui";
import { EnquiryControls, NoteForm } from "@/components/admin/OpsEditors";
import { INQUIRY_TYPES, purposeLabel } from "@/lib/enquiry";

export const metadata = { title: "Enquiry" };

export default async function EnquiryDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { staff, db } = await requirePage("enquiries");
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const found = await db.enquiry.findUnique({ where: { id } });
  if (!found) notFound();
  if (!found.isRead) await db.enquiry.update({ where: { id }, data: { isRead: true } });
  const e = row(found);
  const [notes, team, history] = await Promise.all([
    db.enquiryNote.findMany({ where: { enquiryId: id }, orderBy: { createdAt: "asc" }, include: { author: { select: { email: true, fullName: true } } } }),
    db.user.findMany({ where: { active: true, deletedAt: null, roles: { some: { role: { permissions: { some: { permissionId: "enquiries" } } } } } }, select: { id: true, email: true, fullName: true } }),
    db.enquiryAssignment.findMany({ where: { enquiryId: id }, orderBy: { createdAt: "desc" }, take: 10, include: { user: { select: { email: true, fullName: true } }, by: { select: { email: true, fullName: true } } } }),
  ]);
  const staffList = (team.length ? team : [{ id: staff.id, email: staff.email, fullName: staff.fullName }]).map((p) => ({ id: p.id, label: p.fullName || p.email }));
  return (
    <>
      <PageHeader title={e.name} description={`${INQUIRY_TYPES.find((t) => t.value === e.type)?.label ?? e.type} · received ${new Date(e.created_at).toLocaleString("en-GB")}`} back={{ href: "/admin/enquiries", label: "Enquiries" }} />
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-6">
          <Card title="Message">
            <dl className="mb-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-slate-500">Email</dt>
                <dd>
                  <a href={`mailto:${e.email}`} className="hover:underline">
                    {e.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Phone</dt>
                <dd>
                  <a href={`tel:${e.phone.replace(/[^+0-9]/g, "")}`} className="hover:underline">
                    {e.phone}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Property</dt>
                <dd>{e.property_ref ? <a href={`/properties/${e.property_ref.split(" ")[0]}`} target="_blank" className="hover:underline">{e.property_ref}</a> : "—"}</dd>
              </div>
              {(
                [
                  ["Country of residence", e.country],
                  ["Enquiry purpose", e.purpose ? purposeLabel(e.purpose) : ""],
                  ["Preferred location", e.preferred_location],
                  ["Land category", e.land_category],
                  ["Preferred time / timezone", e.preferred_time],
                ] as [string, string][]
              )
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs text-slate-500">{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
            </dl>
            <p className="whitespace-pre-wrap rounded-md bg-slate-50 p-4 text-sm">{e.message}</p>
            <p className="mt-3 text-xs text-slate-500">
              Submitted from {e.source_path || "—"} · Email notification: <Badge tone={e.notification_status === "sent" ? "green" : e.notification_status === "failed" ? "red" : "slate"}>{e.notification_status.replace("_", " ")}</Badge>
              {e.notification_error && <span className="ml-1 text-red-600">({e.notification_error})</span>}
            </p>
          </Card>
          <Card title="Internal notes">
            <ul className="mb-4 space-y-3">
              {notes.map((n) => (
                <li key={n.id} className="rounded-md border border-slate-200 p-3 text-sm">
                  <p className="whitespace-pre-wrap">{n.body}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {n.author?.fullName || n.author?.email || "Former staff"} · {n.createdAt.toLocaleString("en-GB")}
                  </p>
                </li>
              ))}
              {!notes.length && <li className="text-sm text-slate-500">No notes yet.</li>}
            </ul>
            <NoteForm id={id} />
          </Card>
        </div>
        <Card title="Handling" className="self-start">
          <EnquiryControls id={id} status={e.status} isRead={true} assignedTo={e.assigned_to} staff={staffList} />
          {history.length > 0 && (
            <div className="mt-5 border-t border-slate-100 pt-3">
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Assignment history</p>
              <ul className="space-y-1 text-xs text-slate-600">
                {history.map((h) => (
                  <li key={h.id}>
                    {h.createdAt.toLocaleString("en-GB")} · {h.user ? h.user.fullName || h.user.email : "Unassigned"} <span className="text-slate-400">by {h.by?.fullName || h.by?.email || "—"}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {history.length > 0 && (
            <div className="mt-5 border-t border-slate-100 pt-3">
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Assignment history</p>
              <ul className="space-y-1 text-xs text-slate-600">
                {history.map((h) => (
                  <li key={h.id}>
                    {h.createdAt.toLocaleString("en-GB")} · {h.user ? h.user.fullName || h.user.email : "Unassigned"} <span className="text-slate-400">by {h.by?.fullName || h.by?.email || "—"}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
