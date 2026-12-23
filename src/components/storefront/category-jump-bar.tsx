"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Category jump pills with IntersectionObserver scroll-spy. "Semua" is active above the first
 * section. Switching is instant (tens/day → no motion, DESIGN_SYSTEM §6.1).
 */
/** "Semua" stays active until the first section reaches the sticky bar (top-3 + bar + margin). */
const SEMUA_OFFSET_PX = 180;

export function CategoryJumpBar({ categories, hint }: { categories: { slug: string; name: string }[]; hint?: string }) {
  const [active, setActive] = useState<string>("semua");

  useEffect(() => {
    const sections = categories.map((c) => document.getElementById(c.slug)).filter((el): el is HTMLElement => Boolean(el));
    if (sections.length === 0) return;
    const visible = new Map<string, number>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.set(e.target.id, e.boundingClientRect.top);
          else visible.delete(e.target.id);
        }
        const first = sections[0]!;
        if (first.getBoundingClientRect().top > SEMUA_OFFSET_PX) return setActive("semua");
        const top = [...visible.entries()].sort((a, b) => a[1] - b[1])[0];
        if (top) setActive(top[0]);
      },
      { rootMargin: "-120px 0px -55% 0px", threshold: [0, 0.1] },
    );
    sections.forEach((s) => io.observe(s));
    const onScroll = () => {
      if (sections[0]!.getBoundingClientRect().top > SEMUA_OFFSET_PX) setActive("semua");
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [categories]);

  const pills = [{ slug: "semua", name: "Semua" }, ...categories];

  return (
    <nav aria-label="Lompat ke kategori" className="sticky top-3 z-30 mb-[26px]">
      <div className="card flex items-center justify-between gap-4 rounded-[20px] px-2.5 py-2.5 backdrop-blur-xl md:px-4">
        <ul className="no-scrollbar -my-1 flex items-center gap-2 overflow-x-auto py-1">
          {pills.map((p) => {
            const isActive = active === p.slug;
            return (
              <li key={p.slug} className="shrink-0">
                <a
                  href={p.slug === "semua" ? "#direktori" : `#${p.slug}`}
                  aria-current={isActive ? "true" : undefined}
                  onClick={() => setActive(p.slug)}
                  className={cn(
                    "inline-flex min-h-9 items-center rounded-full px-4 text-[13px] whitespace-nowrap [@media(pointer:coarse)]:min-h-11",
                    isActive ? "bg-accent-bright font-bold text-accent-ink" : "bg-subtle font-semibold text-ink-2 [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink",
                  )}
                >
                  {p.name}
                </a>
              </li>
            );
          })}
        </ul>
        {hint && <span className="hidden shrink-0 text-[12px] font-medium text-ink-2 lg:block">{hint}</span>}
      </div>
    </nav>
  );
}
