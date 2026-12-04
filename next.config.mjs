// @ts-check
// Plain ESM config (no TypeScript transpile needed when the production server starts).
//
// Admin-uploaded media is stored on the local filesystem (UPLOAD_DIR) and served same-origin from /media/…,
// so no remote image hosts are needed.
//
// Production builds use Webpack (`npm run build` = `next build --webpack`). On cPanel/CloudLinux, node_modules
// is a symlink into ~/nodevenv/… OUTSIDE the application root; Turbopack does not resolve dependencies outside
// its root and fails with "Could not find the Next.js package". Reproduced locally with a junctioned
// node_modules: Turbopack failed, Webpack built and ran. `next dev` keeps Turbopack.
const site = process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || "";
const httpsSite = site.startsWith("https://");

/** @type {import("next").NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,
  serverExternalPackages: ["sharp", "busboy", "nodemailer", "mariadb"],
  // Shared hosting caps memory per account: reduce peak build memory (documented as low-risk in
  // docs/01-app/02-guides/memory-usage.md). Measured locally: peak ≈ 1.3 GB → ≈ 0.95 GB.
  experimental: {
    webpackMemoryOptimizations: true,
  },
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 828, 1080, 1440, 1920, 2560],
  },
  // Seven-page structure (2026-12): retired URLs move permanently to their replacements. No chains, no loops.
  async redirects() {
    return [
      { source: "/about", destination: "/why-gharo", permanent: true },
      { source: "/map", destination: "/location-intelligence", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "no-store" }] },
      { source: "/api/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "no-store" }] },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
          // HSTS only when the site is configured for HTTPS (never on local http development)
          ...(httpsSite ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }] : []),
        ],
      },
    ];
  },
};

export default nextConfig;
