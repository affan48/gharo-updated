import { NextResponse } from "next/server";
import { z } from "zod";
import { db, isDatabaseConfigured } from "@/lib/db";
import { hit } from "@/lib/auth/ratelimit";

export const runtime = "nodejs";

/**
 * Map-provider health beacons from browsers (src/lib/maps/health.ts): state transitions (quota/config/temporary…),
 * an occasional "ok", and batched local initialisation counts ("load"). Not billable, no Google calls.
 * Stored for Admin → Maps → API Health & Usage. These are LOCAL observations, not official Google metrics.
 * Abuse limits: strict schema, small payload, per-IP rate limit, reason text sanitised and truncated.
 */
const schema = z.object({
  provider: z.enum(["g2d", "g3d", "places", "embed", "mlSat", "mlTerrain"]),
  kind: z.enum(["ok", "load", "quota", "config", "auth", "unsupported", "temporary"]),
  reason: z.string().max(400).default(""),
  count: z.number().int().min(1).max(500).optional(),
});

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (hit(`map-health:${ip}`, 30, 10 * 60_000)) return new NextResponse(null, { status: 429 });
  const len = Number(req.headers.get("content-length") || 0);
  if (len > 2048) return new NextResponse(null, { status: 413 });
  let body: unknown;
  try {
    const text = await req.text();
    if (text.length > 2048) return new NextResponse(null, { status: 413 });
    body = JSON.parse(text);
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  const p = schema.safeParse(body);
  if (!p.success) return new NextResponse(null, { status: 422 });
  if (!isDatabaseConfigured()) return new NextResponse(null, { status: 204 });
  // strip anything that could be a key or URL query; keep plain diagnostic text
  const reason = p.data.reason
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[key]")
    .replace(/[?&]key=[^\s&]+/g, "")
    .replace(/[<>]/g, "")
    .slice(0, 200);
  try {
    await db().mapHealthEvent.create({ data: { provider: p.data.provider, kind: p.data.kind, reason, count: p.data.kind === "load" ? (p.data.count ?? 1) : 1 } });
    // retention: roughly 1 in 200 writes prunes events older than 90 days (keeps the table small without a cron job)
    if (Math.random() < 0.005) await db().mapHealthEvent.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 90 * 24 * 3600_000) } } });
  } catch {
    /* health logging must never affect the site */
  }
  return new NextResponse(null, { status: 204 });
}
