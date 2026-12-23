import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ImpressionList } from "@/components/product/impressions";
import { ProductDrawerProvider } from "@/components/product/product-drawer";
import { RankedRow } from "@/components/product/ranked-row";
import { JsonLd } from "@/components/seo/json-ld";
import { TrustCloser } from "@/components/storefront/trust-closer";
import { getCategories, getCategory, getStorefront } from "@/domains/catalog/repository";
import { breadcrumbLd, itemListLd } from "@/domains/catalog/seo";
import { CATEGORY_SLUGS } from "@/domains/catalog/types";
import { container, siteUrl } from "@/lib/layout";
import { cn } from "@/lib/utils";

export const revalidate = 300;
export const dynamicParams = false;

export function generateStaticParams() {
  return CATEGORY_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = getCategory(slug);
  if (!c) return {};
  return {
    title: `Ranking ${c.name} terbaik`,
    description: `${c.tagline} ${c.description}`,
    alternates: { canonical: `/c/${c.slug}` },
  };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = getCategory(slug);
  if (!category) notFound();
  const section = (await getStorefront()).find((s) => s.category.slug === category.slug);
  const items = section?.items ?? [];
  const base = siteUrl();

  return (
    <ProductDrawerProvider>
      <JsonLd data={itemListLd(`Ranking ${category.name}`, `/c/${category.slug}`, items, base)} />
      <JsonLd data={breadcrumbLd(base, [{ name: "Picks", path: "/" }, { name: category.name, path: `/c/${category.slug}` }])} />
      <div className={cn(container, "pt-4 md:pt-8")}>
        <nav aria-label="Breadcrumb" className="text-[14px]">
          <Link href="/" className="link inline-flex min-h-11 items-center">
            ← Semua kategori
          </Link>
        </nav>
        <header className="mt-2 mb-8 max-w-3xl">
          <h1 className="text-[34px] leading-none font-bold tracking-[-0.04em] md:text-[56px]">{category.name}</h1>
          <p className="mt-3 text-[16px] text-ink-2 md:text-[18px]">{category.tagline}</p>
          <p className="mt-2 text-[14px] leading-relaxed text-ink-2">{category.description}</p>
        </header>

        <ImpressionList className="flex flex-col gap-2.5">
          {items.map((p) => (
            <RankedRow key={p.slug} product={p} rank={p.rank} attr={{ ref: "category", cat: category.slug }} />
          ))}
        </ImpressionList>

        <nav aria-label="Kategori lain" className="mt-10 flex flex-wrap items-center gap-2">
          <span className="mr-2 text-[14px] font-semibold text-ink-2">Kategori lain</span>
          {getCategories()
            .filter((c) => c.slug !== category.slug)
            .map((c) => (
              <Link key={c.slug} href={`/c/${c.slug}`} className="pill min-h-10 px-4 text-[13px] text-ink [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised">
                {c.name}
              </Link>
            ))}
        </nav>
        <div className="mt-10">
          <TrustCloser />
        </div>
      </div>
    </ProductDrawerProvider>
  );
}
