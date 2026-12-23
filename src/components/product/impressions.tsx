"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { track } from "@/lib/client/telemetry";

/** Emits one card_impression per product when ≥50% of its row is visible (batched). */
export function ImpressionList({ children, className, src, talent }: { children: ReactNode; className?: string; src?: string; talent?: string }) {
  const ref = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          track({ type: "card_impression", productSlug: el.dataset.impression, category: el.dataset.category, src, talent });
          io.unobserve(el);
        }
      },
      { threshold: 0.5 },
    );
    const observeAll = () => root.querySelectorAll<HTMLElement>("[data-impression]").forEach((el) => io.observe(el));
    observeAll();
    const mo = new MutationObserver(observeAll);
    mo.observe(root, { childList: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [src, talent]);
  return (
    <ul ref={ref} className={className}>
      {children}
    </ul>
  );
}
