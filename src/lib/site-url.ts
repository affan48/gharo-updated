/**
 * Public origin of the website, read at RUNTIME on the server (bracket access is not inlined at build time),
 * so a prebuilt deployment package is not tied to the URL used when it was built.
 *   SITE_URL (preferred) → NEXT_PUBLIC_SITE_URL (legacy name) → https://gharoproperties.pk
 */
const env = (k: string): string | undefined => (typeof process !== "undefined" ? process.env[k] : undefined);

export const PRODUCTION_URL = "https://gharoproperties.pk";

export function siteUrl(): string {
  return (env("SITE_URL") || env("NEXT_PUBLIC_" + "SITE_URL") || PRODUCTION_URL).replace(/\/$/, "");
}
