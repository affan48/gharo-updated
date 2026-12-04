import { apiStaff } from "@/lib/admin/api";
import { audit } from "@/lib/admin/audit";
import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** CSV export for authorised staff (Enquiry Manager / Super Admin). Values are escaped against CSV injection. */
export async function GET(req: Request) {
  const auth = await apiStaff(req, ["enquiries"]);
  if ("error" in auth) return auth.error;
  const u = new URL(req.url);
  const where: Prisma.EnquiryWhereInput = {};
  const type = u.searchParams.get("type");
  const status = u.searchParams.get("status");
  if (type) where.type = type.slice(0, 40);
  if (status) where.status = status.slice(0, 32);
  // same filters as the admin list
  if (u.searchParams.get("overseas") === "1") where.type = "overseas-consultation";
  const country = u.searchParams.get("country");
  const purpose = u.searchParams.get("purpose");
  if (country) where.country = { contains: country.trim().slice(0, 80) };
  if (purpose) where.purpose = purpose.slice(0, 40);
  const data = await db().enquiry.findMany({ where, orderBy: { createdAt: "desc" }, take: 10000 });
  const cell = (v: unknown) => {
    let s = v instanceof Date ? v.toISOString() : String(v ?? "");
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // neutralise spreadsheet formulas
    return `"${s.replace(/"/g, '""')}"`;
  };
  const cols = [
    ["created_at", "createdAt"], ["name", "name"], ["email", "email"], ["phone", "phone"], ["type", "type"], ["property_ref", "propertyRef"],
    ["country", "country"], ["purpose", "purpose"], ["preferred_location", "preferredLocation"], ["land_category", "landCategory"], ["preferred_time", "preferredTime"],
    ["status", "status"], ["is_read", "isRead"], ["notification_status", "notificationStatus"], ["message", "message"],
  ] as const;
  const csv = [cols.map((c) => c[0]).join(","), ...data.map((r) => cols.map(([, k]) => cell(r[k])).join(","))].join("\r\n");
  await audit(null, auth.staff, "enquiry.export", "enquiry", "", { rows: data.length });
  return new Response("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="enquiries-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
