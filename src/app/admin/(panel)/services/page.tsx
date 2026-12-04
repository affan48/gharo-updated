import Link from "next/link";
import { requirePage } from "@/lib/admin/auth";
import { rows } from "@/lib/rows";
import { Card, PageHeader } from "@/components/admin/ui";
import { ServiceForm, ServiceOrder } from "@/components/admin/SettingsEditors";

export const metadata = { title: "Services" };

export default async function ServicesAdmin({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const { db } = await requirePage("services");
  const { edit } = await searchParams;
  const data = rows(await db.service.findMany({ where: { deletedAt: null }, orderBy: { position: "asc" } }));
  const found = edit && edit !== "new" ? data.find((s) => s.id === edit) : null;
  // form fields are camelCase; rows() returns snake_case columns
  const current = found ? ({ ...found, ctaLabel: found.cta_label ?? "", ctaHref: found.cta_href ?? "", videoUrl: found.video_url ?? "", videoPoster: found.video_poster ?? "", videoCaption: found.video_caption ?? "" } as unknown as Record<string, unknown> & { id: string; title: string }) : null;
  const blank = { number: "", title: "", slug: "", status: "draft", short: "", description: "", points: [], image: "", ctaLabel: "", ctaHref: "", videoUrl: "", videoPoster: "", videoCaption: "" };
  return (
    <>
      <PageHeader
        title="Services"
        description="One source for the homepage services section, the Services page chapters and the footer. Numbers (01, 02 …) follow this order — use ↑ ↓ and save."
        actions={
          <Link href="/admin/services?edit=new" className="h-10 rounded-md bg-slate-900 px-4 text-sm font-medium leading-10 text-white hover:bg-slate-700">
            + New service
          </Link>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card title="Order">
          <ServiceOrder items={data.map((s, i) => ({ id: s.id, title: s.title, number: String(i + 1).padStart(2, "0"), status: s.status }))} />
        </Card>
        {(current || edit === "new") && (
          <Card title={current ? `Edit: ${current.title}` : "New service"}>
            <ServiceForm key={edit} id={current?.id ?? null} initial={current ?? blank} />
          </Card>
        )}
        {!current && edit !== "new" && <Card title="Select a service to edit">Choose a service from the list, or create a new one.</Card>}
      </div>
    </>
  );
}
