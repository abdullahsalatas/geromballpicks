"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ProductView } from "@/domains/catalog/view";
import { formatRupiah } from "@/lib/utils";
import type { BuyAttribution } from "@/components/product/buy-link";
import { ImpressionList } from "@/components/product/impressions";
import { RankedRow } from "@/components/product/ranked-row";
import { useBudget } from "./budget";

export interface DirectorySection {
  slug: string;
  name: string;
  tagline: string;
  items: ProductView[];
}

/** Beat 3 — unified ranked directory: top 3 per category that fit the hero budget, true ranks. */
export function RankedDirectory({ sections, perSection = 3, attr }: { sections: DirectorySection[]; perSection?: number; attr?: BuyAttribution }) {
  const { fits, budget, setBudget, unlimited } = useBudget();

  return (
    <div id="direktori" className="flex flex-col gap-group">
      {sections.map((s) => {
        const shown = s.items.filter((p) => fits(p.priceIdr)).slice(0, perSection);
        const cheapest = Math.min(...s.items.map((p) => p.priceIdr));
        return (
          <section key={s.slug} id={s.slug} data-section aria-labelledby={`h-${s.slug}`} className="scroll-mt-40 lg:scroll-mt-24">
            <div className="mb-stack flex items-center justify-between gap-4">
              <h2 id={`h-${s.slug}`} className="text-xl font-bold tracking-tight">
                {s.name}
                <span className="ml-2 hidden text-base font-medium text-ink-2 md:inline">{s.tagline}</span>
              </h2>
              <Link href={`/c/${s.slug}`} className="link inline-flex min-h-11 shrink-0 items-center gap-1 text-sm">
                Lihat semua
                <ArrowRight aria-hidden className="size-4" strokeWidth={2} />
              </Link>
            </div>
            {shown.length > 0 ? (
              <ImpressionList className="flex flex-col gap-rows" src={attr?.src}>
                {shown.map((p) => (
                  <RankedRow key={p.slug} product={p} rank={p.rank} attr={{ ...attr, cat: s.slug }} />
                ))}
              </ImpressionList>
            ) : (
              <div className="card flex flex-col items-start gap-3 rounded-md p-card md:flex-row md:items-center md:justify-between">
                <p className="text-md text-ink-2">
                  Belum ada pilihan {s.name} di bawah {formatRupiah(budget)}. Yang paling hemat mulai {formatRupiah(cheapest)}.
                </p>
                {!unlimited && (
                  <button type="button" onClick={() => setBudget(Math.ceil(cheapest / 50_000) * 50_000)} className="btn btn-ghost btn-md">
                    Naikkan budget ke {formatRupiah(Math.ceil(cheapest / 50_000) * 50_000)}
                  </button>
                )}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
