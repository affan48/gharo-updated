import { siteUrl } from "@/lib/site-url";
import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";

/**
 * Database-backed sessions.
 *  - Cookie holds a random 256-bit token; the DB stores only HMAC-SHA256(AUTH_SECRET, token).
 *  - HttpOnly, SameSite=Lax, Secure on HTTPS; idle timeout with sliding renewal + absolute lifetime.
 *  - Each session has its own CSRF secret for route-handler mutations.
 */

export const SESSION_COOKIE = "gp_session";
const IDLE_MS = 8 * 60 * 60 * 1000; // 8 h idle
const ABSOLUTE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days maximum
const RENEW_AFTER_MS = 15 * 60 * 1000;

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32 || /CHANGE_ME/i.test(s)) throw new Error("AUTH_SECRET must be set to a random string of at least 32 characters (not the .env.example placeholder).");
  return s;
}
export const hashToken = (token: string) => createHmac("sha256", secret()).update(token).digest("hex");
export const hashIp = (ip: string) => createHmac("sha256", secret()).update("ip:" + ip).digest("hex").slice(0, 32);

export async function clientInfo() {
  const h = await headers();
  return { ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local", ua: (h.get("user-agent") ?? "").slice(0, 255) };
}

const secureCookie = () => process.env.NODE_ENV === "production" && siteUrl().startsWith("https://");

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const { ip, ua } = await clientInfo();
  const now = Date.now();
  await db().session.create({
    data: { tokenHash: hashToken(token), userId, csrfSecret: randomBytes(32).toString("hex"), ipHash: hashIp(ip), userAgent: ua, expiresAt: new Date(now + IDLE_MS) },
  });
  (await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: secureCookie(), path: "/", maxAge: ABSOLUTE_MS / 1000 });
  // housekeeping: drop expired sessions
  await db().session.deleteMany({ where: { expiresAt: { lt: new Date() } } }).catch(() => {});
}

export interface SessionUser {
  sessionId: string;
  csrfSecret: string;
  id: string;
  email: string;
  fullName: string;
  roles: string[];
  permissions: Set<string>;
}

/** Validates the session cookie (once per request). Returns null when absent, expired or revoked. */
export const getSession = cache(async (): Promise<SessionUser | null> => {
  if (!process.env.DATABASE_URL) return null;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const s = await db().session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { include: { roles: { include: { role: { include: { permissions: true } } } } } } },
  });
  const now = Date.now();
  if (!s || s.expiresAt.getTime() < now || s.createdAt.getTime() + ABSOLUTE_MS < now || !s.user.active || s.user.deletedAt) {
    if (s) await db().session.delete({ where: { id: s.id } }).catch(() => {});
    return null;
  }
  // sessions issued before a password change are invalid
  if (s.user.passwordChangedAt && s.createdAt < s.user.passwordChangedAt) {
    await db().session.delete({ where: { id: s.id } }).catch(() => {});
    return null;
  }
  if (now - s.lastSeenAt.getTime() > RENEW_AFTER_MS) {
    await db().session.update({ where: { id: s.id }, data: { lastSeenAt: new Date(now), expiresAt: new Date(Math.min(now + IDLE_MS, s.createdAt.getTime() + ABSOLUTE_MS)) } }).catch(() => {});
  }
  const roles = s.user.roles.map((r) => r.roleId);
  const permissions = new Set(s.user.roles.flatMap((r) => r.role.permissions.map((p) => p.permissionId)));
  return { sessionId: s.id, csrfSecret: s.csrfSecret, id: s.user.id, email: s.user.email, fullName: s.user.fullName, roles, permissions };
});

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db().session.deleteMany({ where: { tokenHash: hashToken(token) } }).catch(() => {});
  jar.delete(SESSION_COOKIE);
}

/** Revokes every session of a user (optionally keeping the current one). */
export async function revokeUserSessions(userId: string, keepSessionId?: string) {
  await db().session.deleteMany({ where: { userId, ...(keepSessionId ? { id: { not: keepSessionId } } : {}) } });
}

/** CSRF check for route handlers: same-origin + per-session token header. */
export async function verifyCsrf(req: Request, session: SessionUser) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (origin && host && new URL(origin).host !== host) return false;
  const sent = req.headers.get("x-csrf-token") ?? "";
  const a = Buffer.from(sent);
  const b = Buffer.from(session.csrfSecret);
  return a.length === b.length && timingSafeEqual(a, b);
}
