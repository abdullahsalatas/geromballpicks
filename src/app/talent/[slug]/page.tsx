import type { Metadata } from "next";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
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
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { container, pageTitle, pageTop, siteUrl } from "@/lib/layout";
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
  const all = getTalents();
  const others = all.filter((t) => t.slug !== talent.slug).slice(0, 3);

  return (
    <ProductDrawerProvider>
      <BudgetProvider>
        <CatalogProvider sections={[{ slug: "locker", name: "Locker", tagline: "", items }]}>
          <JsonLd data={itemListLd(`Pilihan ${talent.name}`, `/talent/${talent.slug}`, items, siteUrl())} />
          <div className={cn(container, pageTop)}>
            <Breadcrumb
              items={[
                { label: "Picks", href: "/" },
                { label: "Talent Lockers", href: "/talent" },
                { label: talent.name },
              ]}
            />

            <div className="mt-2 mb-10 grid gap-3 md:gap-8 lg:grid-cols-[1fr_520px]">
              <section className="card flex flex-col gap-5 rounded-xl p-card md:flex-row md:items-center md:gap-9 md:p-feature-lg">
                <Image
                  src={talent.portrait}
                  alt={talent.name}
                  width={150}
                  height={150}
                  sizes="150px"
                  priority
                  className="size-24 shrink-0 rounded-xl border border-strong object-cover md:size-[150px]"
                />
                <div className="flex min-w-0 flex-col gap-3">
                  <h1 className={pageTitle}>{talent.name}</h1>
                  <p className="max-w-[640px] text-base leading-relaxed text-ink-2 md:text-lg">{talent.bio}</p>
                  {/* Static facts, not controls (UX-01): one count badge + plain text, so the only chips
                      on this page are the LockerBoard filters below. */}
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm font-semibold text-ink-2">
                    <span className="badge mono px-3 py-1 text-sm text-ink">{items.length} picks</span>
                    <span>{cats.map((c) => c.name).join(", ")}</span>
                  </p>
                </div>
              </section>
              <LockerBudgetCard prices={items.map((p) => p.priceIdr)} talentShort={talent.shortName} talentSlug={talent.slug} />
            </div>

            <Suspense fallback={null}>
              <DropFromQuery onlyIn={items.map((p) => p.slug)} />
            </Suspense>

            <LockerBoard items={items} categories={cats.map((c) => ({ slug: c.slug, name: c.name }))} talentSlug={talent.slug} talentShort={talent.shortName} />

            <section className="closer mt-section-sm md:mt-section">
              <h2 className="text-lg font-bold">Intip locker talent lain</h2>
              <div className="flex flex-wrap items-center gap-3">
                {others.map((t) => (
                  <Link key={t.slug} href={`/talent/${t.slug}`} className="chip gap-2.5 pr-4 pl-1 text-ink">
                    <Image src={t.portrait} alt="" width={36} height={36} sizes="36px" className="size-7 rounded-full object-cover" />
                    {t.name}
                  </Link>
                ))}
                <Link href="/talent" className="link inline-flex min-h-11 items-center gap-1 text-sm">
                  Lihat semua {all.length} talent
                  <ArrowRight aria-hidden className="size-4" strokeWidth={2} />
                </Link>
              </div>
            </section>
          </div>
        </CatalogProvider>
      </BudgetProvider>
    </ProductDrawerProvider>
  );
}
