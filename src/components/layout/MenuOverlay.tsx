"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { telHref, useSiteData, whatsappHref } from "./SiteData";

const ease = [0.22, 1, 0.36, 1] as const;

export default function MenuOverlay({
  open,
  onClose,
  currentHref,
  items,
}: {
  open: boolean;
  onClose: () => void;
  currentHref: string;
  items: { n: string; label: string; href: string; image: string }[];
}) {
  const { settings } = useSiteData();
  const nav = items;
  const site = settings;
  const whatsappLink = () => whatsappHref(settings);
  const [hover, setHover] = useState<number | null>(null);
  const firstLink = useRef<HTMLAnchorElement>(null);
  const active = Math.min(nav.length - 1, hover ?? Math.max(0, nav.findIndex((n) => n.href === currentHref)));

  useEffect(() => {
    if (open) {
      const id = window.setTimeout(() => firstLink.current?.focus({ preventScroll: true }), 400);
      return () => window.clearTimeout(id);
    }
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          id="site-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          className="fixed inset-0 z-[110] overflow-y-auto overscroll-contain bg-ink"
          data-lenis-prevent
          initial={{ clipPath: "inset(0 0 100% 0)" }}
          animate={{ clipPath: "inset(0 0 0% 0)" }}
          exit={{ clipPath: "inset(100% 0 0% 0)" }}
          transition={{ duration: 0.9, ease }}
        >
          <div className="arch-grid pointer-events-none absolute inset-0 opacity-50" />
          <div className="pad-x relative grid min-h-full grid-cols-12 gap-6 pb-10 pt-[calc(var(--nav-h)+3vh)]">
            {/* Image preview */}
            <div className="relative col-span-4 hidden overflow-hidden lg:block">
              <div className="sticky top-[calc(var(--nav-h)+3vh)] aspect-[3/4] w-full overflow-hidden">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.div
                    key={active}
                    className="absolute inset-0"
                    initial={{ clipPath: "inset(0 0 100% 0)", scale: 1.15 }}
                    animate={{ clipPath: "inset(0 0 0% 0)", scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.9, ease }}
                  >
                    {nav[active]?.image && <Image src={nav[active].image} alt="" fill sizes="33vw" className="object-cover" />}
                    <div className="absolute inset-0 bg-gradient-to-t from-ink/80 to-transparent" />
                  </motion.div>
                </AnimatePresence>
                <div className="t-coord absolute bottom-4 left-4 text-bone/80">
                  {nav[active]?.n} — {nav[active]?.label}
                </div>
              </div>
            </div>

            <nav className="col-span-12 lg:col-span-7 lg:col-start-6" aria-label="Primary">
              <ul className="border-t hairline">
                {nav.map((item, i) => (
                  <li key={item.href} className="overflow-hidden border-b hairline">
                    <motion.div
                      initial={{ y: "105%" }}
                      animate={{ y: 0 }}
                      exit={{ y: "-105%" }}
                      transition={{ duration: 0.9, ease, delay: open ? 0.25 + i * 0.05 : i * 0.02 }}
                    >
                      <Link
                        ref={i === 0 ? firstLink : undefined}
                        href={item.href}
                        onClick={onClose}
                        onMouseEnter={() => setHover(i)}
                        onFocus={() => setHover(i)}
                        onMouseLeave={() => setHover(null)}
                        aria-current={item.href === currentHref ? "page" : undefined}
                        className="group flex items-baseline gap-5 py-1.5 md:py-2"
                        data-cursor="link"
                      >
                        <span className="t-coord w-8 text-mist transition-colors group-hover:text-gold">{item.n}</span>
                        <span
                          className={`font-display text-[clamp(2.2rem,min(7vw,8.2svh),5.8rem)] font-light leading-[1.02] tracking-[-0.045em] transition-[transform,color] duration-700 ease-[var(--ease-cine)] group-hover:translate-x-4 ${
                            item.href === currentHref ? "text-gold" : "text-bone"
                          }`}
                        >
                          {item.label}
                        </span>
                      </Link>
                    </motion.div>
                  </li>
                ))}
              </ul>

              <motion.div
                className="mt-10 grid gap-6 text-sm text-mist sm:grid-cols-3"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.8, ease, delay: 0.6 }}
              >
                <div>
                  <p className="t-label mb-2 text-gold">Enquiries</p>
                  {site.contact.phone && (
                    <a href={telHref(site.contact.phone)} className="flex min-h-11 items-center break-all hover:text-bone">{site.contact.phone}</a>
                  )}
                  {site.contact.email && (
                    <a href={`mailto:${site.contact.email}`} className="flex min-h-11 items-center break-all hover:text-bone">{site.contact.email}</a>
                  )}
                </div>
                <div>
                  {whatsappLink() ? (
                    <>
                      <p className="t-label mb-2 text-gold">WhatsApp</p>
                      <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center hover:text-bone">
                        Message us →
                      </a>
                    </>
                  ) : (
                    <>
                      <p className="t-label mb-2 text-gold">Consultation</p>
                      <Link href="/contact#enquiry" className="inline-flex min-h-11 items-center hover:text-bone">
                        Send an enquiry →
                      </Link>
                    </>
                  )}
                </div>
                <div>
                  <p className="t-label mb-2 text-gold">Region</p>
                  <p>Gharo · Dhabeji · Thatta</p>
                </div>
              </motion.div>
            </nav>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
