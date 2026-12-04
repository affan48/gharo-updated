import { siteUrl } from "@/lib/site-url";
import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { DM_Sans, Inter, Manrope, Sora, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { getSettings } from "@/lib/content";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", weight: ["200", "300", "400", "500"] });
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", weight: ["300", "400", "500"] });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk", weight: ["400", "500"] });
// Alternative brand fonts selectable in Admin → Global Settings (not preloaded unless chosen)
const sora = Sora({ subsets: ["latin"], variable: "--font-sora", weight: ["200", "300", "400"], preload: false });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", weight: ["300", "400", "500"], preload: false });

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const url = siteUrl();
  return {
    metadataBase: new URL(url),
    title: { default: `${s.brand.name} — ${s.brand.tagline}`, template: `%s — ${s.brand.name}` },
    description: s.brand.description,
    applicationName: s.brand.name,
    openGraph: { type: "website", siteName: s.brand.name, locale: "en_PK", images: [{ url: "/og.jpg", width: 1200, height: 630, alt: s.brand.name }] },
    twitter: { card: "summary_large_image", images: ["/og.jpg"] },
    icons: { icon: s.brand.faviconUrl || "/icon.svg" },
  };
}

export const viewport: Viewport = { themeColor: "#071321", width: "device-width", initialScale: 1, viewportFit: "cover" };

/** Runs before paint: enables reveal styles only when motion is allowed (content stays visible otherwise). */
const bootScript = `(function(){try{var d=document.documentElement;if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){d.classList.add('motion-ok')}if(d.dataset.preloader!=='off'&&!sessionStorage.getItem('gp-intro')&&location.pathname.indexOf('/admin')!==0){d.classList.add('intro-pending')}}catch(e){}})();`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  const a = s.appearance;
  const vars = {
    "--color-ink": a.ink,
    "--color-ink-2": a.ink2,
    "--color-surface": a.surface,
    "--color-deep": a.deep,
    "--color-bone": a.bone,
    "--color-mist": a.mist,
    "--color-gold": a.gold,
    "--font-display": a.headingFont === "sora" ? "var(--font-sora), ui-sans-serif, system-ui, sans-serif" : undefined,
    "--font-sans": a.bodyFont === "inter" ? "var(--font-inter), ui-sans-serif, system-ui, sans-serif" : undefined,
  } as React.CSSProperties;
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${dmSans.variable} ${grotesk.variable} ${sora.variable} ${inter.variable}`}
      data-preloader={s.animation.preloader ? "on" : "off"}
      data-spacing={a.sectionSpacing}
      data-buttons={a.buttonStyle}
      style={vars}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
        {/* runtime browser config (Google browser keys) — read from the server environment, not compiled in */}
        <Script src="/gp-config.js" strategy="beforeInteractive" />
      </head>
      <body className="bg-ink text-bone">{children}</body>
    </html>
  );
}
