import { serverPublicConfig } from "@/lib/public-config";

export const dynamic = "force-dynamic";

/**
 * Runtime browser configuration (Google browser keys + Map ID) as a tiny script loaded before hydration.
 * Lets a prebuilt package pick up keys from the server environment without rebuilding.
 */
export function GET() {
  const body = `window.__GP_CONFIG__=${JSON.stringify(serverPublicConfig()).replace(/</g, "\u003c")};`;
  return new Response(body, {
    headers: {
      "content-type": "application/javascript; charset=utf-8",
      "cache-control": "public, max-age=300, stale-while-revalidate=3600",
      "x-content-type-options": "nosniff",
    },
  });
}
