import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { notFound } from "next/navigation";
import { ImpressionList } from "@/components/product/impressions";
import { ProductDrawerProvider } from "@/components/product/product-drawer";
import { RankedRow } from "@/components/product/ranked-row";
import { JsonLd } from "@/components/seo/json-ld";
import { TrustCloser } from "@/components/storefront/trust-closer";
import { getCategories, getCategory, getStorefront } from "@/domains/catalog/repository";
import { breadcrumbLd, itemListLd } from "@/domains/catalog/seo";
import { CATEGORY_SLUGS } from "@/domains/catalog/types";
import { container, pageTitle, pageTop, siteUrl } from "@/lib/layout";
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
      <div className={cn(container, pageTop)}>
        <Breadcrumb items={[{ label: "Picks", href: "/" }, { label: category.name }]} />
        <header className="mt-2 mb-group max-w-3xl">
          <h1 className={pageTitle}>{category.name}</h1>
          <p className="mt-3 text-lg text-ink-2">{category.tagline}</p>
          <p className="mt-2 text-md leading-relaxed text-ink-2">{category.description}</p>
        </header>

        <ImpressionList className="flex flex-col gap-rows">
          {items.map((p) => (
            <RankedRow key={p.slug} product={p} rank={p.rank} attr={{ ref: "category", cat: category.slug }} />
          ))}
        </ImpressionList>

        <nav aria-label="Kategori lain" className="mt-10 flex flex-wrap items-center gap-2">
          <span className="mr-2 text-md font-semibold text-ink-2">Kategori lain</span>
          {getCategories()
            .filter((c) => c.slug !== category.slug)
            .map((c) => (
              <Link key={c.slug} href={`/c/${c.slug}`} className="chip text-ink">
                {c.name}
              </Link>
            ))}
        </nav>
        <div className="mt-section-sm md:mt-section">
          <TrustCloser />
        </div>
      </div>
    </ProductDrawerProvider>
  );
}
