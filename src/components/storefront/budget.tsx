"use client";

import { createContext, useContext, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatedCounter } from "@/components/animated-counter";
import { track } from "@/lib/client/telemetry";
import { cn, formatRupiahCompact } from "@/lib/utils";

export const BUDGET_MIN = 100_000;
export const BUDGET_MAX = 5_000_000; // "Rp 5jt+" = no upper limit
const STEP = 50_000;

type BudgetCtx = { budget: number; setBudget: (n: number) => void; fits: (price: number) => boolean; unlimited: boolean };
const Ctx = createContext<BudgetCtx | null>(null);

export function useBudget(): BudgetCtx {
  const c = useContext(Ctx);
  // Outside a provider everything fits (e.g. /c/[slug], which has no slider by design).
  return c ?? { budget: BUDGET_MAX, setBudget: () => undefined, fits: () => true, unlimited: true };
}

export function BudgetProvider({ children, initial = BUDGET_MAX }: { children: ReactNode; initial?: number }) {
  const [budget, setBudget] = useState(initial);
  const value = useMemo<BudgetCtx>(() => {
    const unlimited = budget >= BUDGET_MAX;
    return { budget, setBudget, unlimited, fits: (price) => unlimited || price <= budget };
  }, [budget]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/**
 * Filter Budget card (DESIGN_SYSTEM §0B.3): solid green tile, #052E16 ink, rolling tabular Rupiah.
 * Lives only in the home hero and at the top of /talent/[slug] (CLAUDE.md §1.7).
 */
export function BudgetCard({
  prices,
  label,
  footer,
  className,
  layout = "stack",
  talent,
}: {
  prices: number[];
  label: string;
  /** Builds the footer sentence from (matching, total, unlimited). */
  footer: (matching: number, total: number, unlimited: boolean) => string;
  className?: string;
  /** "row" = compact mobile hero layout (pill + amount on one line). */
  layout?: "stack" | "row";
  talent?: string;
}) {
  const { budget, setBudget, unlimited } = useBudget();
  const id = useId();
  const changed = useRef(false);
  const matching = unlimited ? prices.length : prices.filter((p) => p <= budget).length;
  const fill = ((budget - BUDGET_MIN) / (BUDGET_MAX - BUDGET_MIN)) * 100;

  const commit = () => {
    if (!changed.current) return;
    changed.current = false;
    track({ type: "filter_change", talent, category: `budget:${unlimited ? "max" : budget}` });
  };

  return (
    <section
      aria-label={label}
      className={cn(
        "flex flex-col justify-between rounded-xl text-accent-ink shadow-accent [background:var(--budget-gradient)]",
        layout === "row" ? "gap-3 p-4" : "gap-4 p-feature",
        className,
      )}
    >
      <div className={cn("flex", layout === "row" ? "items-center justify-between gap-3" : "flex-col items-start gap-4")}>
        <span className="inline-flex rounded-full bg-accent-ink px-4 py-[7px] text-xs font-bold text-(--accent-on-ink)">{label}</span>
        <output htmlFor={id} aria-live="polite" className={cn("mono font-bold tracking-tighter", layout === "row" ? "text-budget-row" : "text-budget-sm md:text-budget")}>
          <AnimatedCounter value={budget} prefix="Rp " separator="." suffix={unlimited ? "+" : undefined} duration={0.35} />
        </output>
      </div>
      <div>
        <label htmlFor={id} className="sr-only">
          Budget maksimal
        </label>
        <input
          id={id}
          type="range"
          min={BUDGET_MIN}
          max={BUDGET_MAX}
          step={STEP}
          value={budget}
          onChange={(e) => {
            changed.current = true;
            setBudget(Number(e.target.value));
          }}
          onPointerUp={commit}
          onKeyUp={commit}
          onBlur={commit}
          aria-valuetext={unlimited ? "Tanpa batas" : `Rp ${budget.toLocaleString("id-ID")}`}
          className="budget-range"
          style={{ "--fill": `${fill}%` } as React.CSSProperties}
        />
        <div className="mono mt-1 flex justify-between text-2xs font-semibold text-(--accent-ink-soft)">
          <span>{formatRupiahCompact(BUDGET_MIN)}</span>
          <span>{formatRupiahCompact(BUDGET_MAX)}+</span>
        </div>
      </div>
      <p className="text-sm font-semibold tabular-nums" aria-live="polite">
        {footer(matching, prices.length, unlimited)}
      </p>
    </section>
  );
}
