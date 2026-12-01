"use client";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";

export default function Gallery({ images, alts, title }: { images: string[]; alts?: string[]; title: string }) {
  const [i, setI] = useState(0);
  const go = useCallback((d: number) => setI((x) => (x + d + images.length) % images.length), [images.length]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input,textarea,select")) return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [go]);
  return (
    <div className="relative h-[100svh] w-full overflow-hidden" aria-roledescription="carousel" aria-label={`${title} gallery`}>
      <AnimatePresence initial={false} mode="sync">
        <motion.div
          key={i}
          className="absolute inset-0"
          initial={{ clipPath: "inset(0 0 0 100%)", scale: 1.1 }}
          animate={{ clipPath: "inset(0 0 0 0%)", scale: 1 }}
          exit={{ opacity: 0.4 }}
          transition={{ duration: 1.2, ease: [0.76, 0, 0.24, 1] }}
        >
          <Image src={images[i]} alt={alts?.[i] || `${title} — image ${i + 1} of ${images.length}`} fill preload={i === 0} loading={i === 0 ? "eager" : undefined} sizes="100vw" className="object-cover" />
        </motion.div>
      </AnimatePresence>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-ink/50" />
      {images.length > 1 && (
        <div className="pad-x absolute bottom-8 right-0 flex items-center gap-4">
          <span className="t-coord text-mist" aria-live="polite">
            {String(i + 1).padStart(2, "0")} / {String(images.length).padStart(2, "0")}
          </span>
          <button onClick={() => go(-1)} className="grid h-12 w-12 place-items-center rounded-full border border-bone/25 hover:border-gold hover:text-gold" aria-label="Previous image">
            ←
          </button>
          <button onClick={() => go(1)} className="grid h-12 w-12 place-items-center rounded-full border border-bone/25 hover:border-gold hover:text-gold" aria-label="Next image">
            →
          </button>
        </div>
      )}
    </div>
  );
}
