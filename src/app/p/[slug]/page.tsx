import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/product/product-detail";
import { JsonLd } from "@/components/seo/json-ld";
import { getAllProducts, getLiveProductBySlug, getProductView } from "@/domains/catalog/repository";
import { breadcrumbLd } from "@/domains/catalog/seo";
import { container, siteUrl } from "@/lib/layout";
import { cn } from "@/lib/utils";

export const revalidate = 300;
/** Items approved after the build render on first request (ISR) and are revalidated on publish. */
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await getAllProducts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getLiveProductBySlug(slug);
  if (!p) return {};
  return {
    title: `${p.name} — review jujur & harga`,
    description: p.skipIf ? `${p.vouch} Skip kalau: ${p.skipIf}` : p.vouch,
    alternates: { canonical: `/p/${p.slug}` },
    openGraph: { title: p.name, description: p.vouch, images: p.image ? [{ url: p.image, width: 600, height: 600, alt: p.name }] : undefined },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const view = await getProductView(slug);
  if (!view) notFound();
  const base = siteUrl();

  const productLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: view.name,
    image: view.image ? [view.image] : undefined,
    description: view.vouch,
    brand: { "@type": "Brand", name: view.brand },
    category: view.categoryName,
    url: `${base}/p/${view.slug}`,
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "IDR",
      lowPrice: view.priceIdr,
      highPrice: view.priceIdr,
      offerCount: Math.max(1, view.buyOptions.length),
      availability: view.buyOptions.length ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      offers: view.buyOptions.map((o) => ({
        "@type": "Offer",
        price: view.priceIdr,
        priceCurrency: "IDR",
        seller: { "@type": "Organization", name: o.label },
        url: `${base}/p/${view.slug}`,
      })),
    },
  };

  return (
    <div className={cn(container, "pt-4 md:pt-8")}>
      <JsonLd data={productLd} />
      <JsonLd
        data={breadcrumbLd(base, [
          { name: "Picks", path: "/" },
          { name: view.categoryName, path: `/c/${view.category}` },
          { name: view.name, path: `/p/${view.slug}` },
        ])}
      />
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1 text-[14px] text-ink-2">
        <Link href="/" className="inline-flex min-h-11 items-center [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink">
          Picks
        </Link>
        <span aria-hidden>›</span>
        <Link href={`/c/${view.category}`} className="inline-flex min-h-11 items-center [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink">
          {view.categoryName}
        </Link>
        <span aria-hidden>›</span>
        <span className="text-ink">#{view.rank} di kategori ini</span>
      </nav>
      <div className="max-w-[1040px]">
        <ProductDetail product={view} headingLevel="h1" attr={{ ref: "product", cat: view.category }} />
      </div>
    </div>
  );
}
