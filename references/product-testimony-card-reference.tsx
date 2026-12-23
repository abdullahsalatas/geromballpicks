// User-provided reference (t133u): overlapping dark floating testimony card for Product Detail Drawer & /p/[slug]
// Adaptation rules from Abdullah:
// - Left: product photo (NOT a person's face; large rounded-3xl container)
// - Right: overlapping dark floating card (-ml-20 on desktop, rounded-3xl, shadow-2xl, subtle specular border)
// - NO social icons (no GitHub/Twitter/YouTube/LinkedIn), NO generic corporate title clutter
// - Content inside floating card: talent's fuller testimony (or netizen verbatim quote), crisp attribution pill (e.g. Ole Alatas / Dipakai di Pojok Debat #412 or source link), 'Skip kalau...' caveat, and Prev/Next carousel arrows + dots when multiple testimonies/quotes exist for that product.

"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ProductTestimony {
  author: string;
  context?: string;
  quote: string;
  sourceUrl?: string;
}

export interface ProductTestimonyCardProps {
  imageUrl: string;
  productName: string;
  testimonies: ProductTestimony[];
  skipIf?: string;
  className?: string;
}

export function ProductTestimonyCard({
  imageUrl,
  productName,
  testimonies,
  skipIf,
  className,
}: ProductTestimonyCardProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const hasMultiple = testimonies.length > 1;
  const current = testimonies[currentIndex];

  const handleNext = () => setCurrentIndex((i) => (i + 1) % testimonies.length);
  const handlePrev = () => setCurrentIndex((i) => (i - 1 + testimonies.length) % testimonies.length);

  return (
    <div className={cn("w-full max-w-4xl mx-auto", className)}>
      <div className="flex flex-col md:flex-row relative items-center">
        <div className="w-full md:w-[380px] aspect-square rounded-3xl overflow-hidden bg-[#141417] border border-white/10 flex-shrink-0">
          <img src={imageUrl} alt={productName} className="w-full h-full object-cover" draggable={false} />
        </div>
        <div className="bg-[#16161A]/95 backdrop-blur-xl border border-white/10 rounded-3xl shadow-2xl p-6 md:p-8 md:-ml-16 z-10 w-full flex-1 -mt-8 md:mt-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIndex}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
            >
              <p className="text-[#F5F5F7] text-base md:text-lg leading-relaxed mb-5">
                “{current.quote}”
              </p>
              <div className="text-sm font-medium text-[#A1A1AA]">
                {current.author}{current.context ? ` — ${current.context}` : ""}
              </div>
              {skipIf ? (
                <div className="mt-4 pt-4 border-t border-white/10 text-sm text-[#A1A1AA]">
                  <span className="text-[#4ADE80] font-medium">Skip kalau:</span> {skipIf}
                </div>
              ) : null}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {hasMultiple ? (
        <div className="flex justify-center items-center gap-5 mt-6">
          <button onClick={handlePrev} aria-label="Testimoni sebelumnya" className="w-10 h-10 rounded-full bg-[#141417] border border-white/10 flex items-center justify-center hover:border-white/25 transition-colors">
            <ChevronLeft className="w-5 h-5 text-[#F5F5F7]" />
          </button>
          <div className="flex gap-2">
            {testimonies.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                className={cn("w-2.5 h-2.5 rounded-full transition-colors", idx === currentIndex ? "bg-[#22C55E]" : "bg-white/25")}
                aria-label={`Testimoni ${idx + 1}`}
              />
            ))}
          </div>
          <button onClick={handleNext} aria-label="Testimoni berikutnya" className="w-10 h-10 rounded-full bg-[#141417] border border-white/10 flex items-center justify-center hover:border-white/25 transition-colors">
            <ChevronRight className="w-5 h-5 text-[#F5F5F7]" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
