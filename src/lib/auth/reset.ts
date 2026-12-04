import { siteUrl } from "@/lib/site-url";
import "server-only";
import { headers } from "next/headers";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { hashToken } from "./session";

async function origin() {
  const site = siteUrl();
  if (site) return site;
  const h = await headers();
  const host = h.get("host");
  return host ? `${process.env.NODE_ENV === "production" ? "https" : "http"}://${host}` : "";
}

/** Creates a one-time password-reset token (1 hour) and returns the link. Only the HMAC hash is stored. */
export async function issueResetToken(userId: string, createdBy: string | null) {
  const token = randomBytes(32).toString("base64url");
  await db().passwordResetToken.create({ data: { tokenHash: hashToken(token), userId, createdBy, expiresAt: new Date(Date.now() + 60 * 60 * 1000) } });
  return `${await origin()}/admin/reset-password?token=${token}`;
}
