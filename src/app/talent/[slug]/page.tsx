import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductDrawerProvider } from "@/components/product/product-drawer";
import { JsonLd } from "@/components/seo/json-ld";
import { BudgetProvider } from "@/components/storefront/budget";
import { LockerBudgetCard } from "@/components/storefront/budget-cards";
import { CatalogProvider, DropFromQuery } from "@/components/storefront/catalog-context";
import { LockerBoard } from "@/components/storefront/locker-board";
import { getLocker, getLockerSummary, getTalent, getTalents } from "@/domains/catalog/repository";
import { itemListLd } from "@/domains/catalog/seo";
import { TALENT_SLUGS, type TalentSlug } from "@/domains/catalog/types";
import { container, siteUrl } from "@/lib/layout";
import { cn } from "@/lib/utils";

export const revalidate = 300;
export const dynamicParams = false;

export function generateStaticParams() {
  return TALENT_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const t = getTalent(slug);
  if (!t) return {};
  return {
    title: `Pilihan ${t.name}`,
    description: `Isi locker ${t.name} (${t.role}): ${t.bio}`,
    alternates: { canonical: `/talent/${t.slug}` },
    openGraph: { title: `Pilihan ${t.name} — GEROMBALL Picks`, images: [{ url: t.portrait }] },
  };
}

export default async function TalentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const talent = getTalent(slug);
  if (!talent) notFound();
  const [items, { categories: cats }] = await Promise.all([getLocker(talent.slug as TalentSlug), getLockerSummary(talent.slug as TalentSlug)]);
  const others = getTalents().filter((t) => t.slug !== talent.slug).slice(0, 3);

  return (
    <ProductDrawerProvider>
      <BudgetProvider>
        <CatalogProvider sections={[{ slug: "locker", name: "Locker", tagline: "", items }]}>
          <JsonLd data={itemListLd(`Pilihan ${talent.name}`, `/talent/${talent.slug}`, items, siteUrl())} />
          <div className={cn(container, "pt-4 md:pt-8")}>
            <Link href="/talent" className="link inline-flex min-h-11 items-center text-[14px] md:text-[15px]">
              ← Kembali ke Semua Talent
            </Link>

            <div className="mt-3 mb-10 grid gap-3 md:gap-8 lg:grid-cols-[1fr_520px]">
              <section className="card flex flex-col gap-5 rounded-[24px] p-5 md:flex-row md:items-center md:gap-9 md:p-11">
                <Image
                  src={talent.portrait}
                  alt={talent.name}
                  width={150}
                  height={150}
                  sizes="150px"
                  priority
                  className="size-24 shrink-0 rounded-[22px] border border-strong object-cover md:size-[150px] md:rounded-[28px]"
                />
                <div className="flex min-w-0 flex-col gap-3">
                  <h1 className="text-[34px] leading-none font-bold tracking-[-0.04em] md:text-[52px]">{talent.name}</h1>
                  <p className="max-w-[640px] text-[15px] leading-relaxed text-ink-2 md:text-[17px]">{talent.bio}</p>
                  <ul className="flex flex-wrap gap-2">
                    <li className="mono rounded-full border border-[var(--accent-tint-border)] bg-accent-tint px-3.5 py-1.5 text-[13px] font-bold text-accent-link">
                      {items.length} picks
                    </li>
                    {cats.map((c) => (
                      <li key={c.slug} className="rounded-full bg-well px-3.5 py-1.5 text-[13px] font-semibold text-ink-2">
                        {c.name}
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
              <LockerBudgetCard prices={items.map((p) => p.priceIdr)} talentShort={talent.shortName} talentSlug={talent.slug} />
            </div>

            <Suspense fallback={null}>
              <DropFromQuery onlyIn={items.map((p) => p.slug)} />
            </Suspense>

            <LockerBoard items={items} categories={cats.map((c) => ({ slug: c.slug, name: c.name }))} talentSlug={talent.slug} talentShort={talent.shortName} />

            <section className="card mt-10 flex flex-col gap-4 rounded-[24px] p-5 md:flex-row md:items-center md:justify-between md:px-9 md:py-7">
              <h2 className="text-[16px] font-bold md:text-[18px]">Intip locker talent lain</h2>
              <div className="flex flex-wrap items-center gap-3">
                {others.map((t) => (
                  <Link key={t.slug} href={`/talent/${t.slug}`} className="pill min-h-11 gap-2.5 py-1 pr-4 pl-1 text-[14px] text-ink [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised">
                    <Image src={t.portrait} alt="" width={36} height={36} sizes="36px" className="size-9 rounded-full object-cover" />
                    {t.name}
                  </Link>
                ))}
                <Link href="/talent" className="link inline-flex min-h-11 items-center text-[14px]">
                  Semua 9 Talent ›
                </Link>
              </div>
            </section>
          </div>
        </CatalogProvider>
      </BudgetProvider>
    </ProductDrawerProvider>
  );
}
