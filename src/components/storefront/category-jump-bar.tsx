"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { track } from "@/lib/client/telemetry";
import { formatRupiah, formatRupiahCompact } from "@/lib/utils";
import { BUDGET_MAX, useBudget } from "./budget";

/**
 * Category jump pills with IntersectionObserver scroll-spy. "Semua" is active above the first
 * section. Switching is instant (tens/day → no motion, DESIGN_SYSTEM §6.1).
 */
/** "Semua" stays active until the first section reaches the sticky bar (top-3 + bar + margin). */
const SEMUA_OFFSET_PX = 180;

export function CategoryJumpBar({ categories }: { categories: { slug: string; name: string }[] }) {
  const [active, setActive] = useState<string>("semua");
  const { budget, setBudget, unlimited } = useBudget();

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
    <nav aria-label="Lompat ke kategori" className="sticky top-3 z-30 mb-6">
      {/* Below lg the category row alone can't fit, so the budget chip drops to its own row instead of
          sitting beside (and clipping) the scrolling chips. Side by side only from lg, where both fit. */}
      <div className="glass flex flex-col gap-2 rounded-lg p-bar md:px-4 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
        <ul className="no-scrollbar -my-1 flex min-w-0 items-center gap-2 overflow-x-auto py-1">
          {pills.map((p) => {
            const isActive = active === p.slug;
            return (
              <li key={p.slug} className="shrink-0">
                <a
                  href={p.slug === "semua" ? "#direktori" : `#${p.slug}`}
                  aria-current={isActive ? "true" : undefined}
                  onClick={() => setActive(p.slug)}
                  className="chip"
                >
                  {p.name}
                </a>
              </li>
            );
          })}
        </ul>
        {/* Budget status (UX-07): shows the hero filter is on, one tap clears it. A status chip, never a slider. */}
        {!unlimited && (
          <button
            type="button"
            onClick={() => {
              setBudget(BUDGET_MAX);
              track({ type: "filter_change", category: "budget:max" });
            }}
            aria-label={`Hapus filter budget sampai ${formatRupiah(budget)}`}
            className="chip shrink-0 gap-1.5 self-start pr-3 text-ink shadow-[inset_0_0_0_1px_var(--hairline-accent)] lg:self-auto"
          >
            <span>Budget s.d.</span>
            <span className="mono">{formatRupiahCompact(budget)}</span>
            <X aria-hidden className="size-4" strokeWidth={2} />
          </button>
        )}
      </div>
    </nav>
  );
}
