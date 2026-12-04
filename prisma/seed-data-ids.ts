import { createHash } from "node:crypto";

/** Deterministic UUID (v5-style) from a stable name — shared by the seed and the content upgrade. */
export function sid(name: string) {
  const h = createHash("sha1").update("gharo-properties:" + name).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${((parseInt(h.slice(16, 18), 16) & 0x3f) | 0x80).toString(16)}${h.slice(18, 20)}-${h.slice(20, 32)}`;
}
