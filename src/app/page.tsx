import { Suspense } from "react";
import { ProductDrawerProvider } from "@/components/product/product-drawer";
import { JsonLd } from "@/components/seo/json-ld";
import { BudgetProvider } from "@/components/storefront/budget";
import { CatalogDirectory, CatalogProvider, DropFromQuery } from "@/components/storefront/catalog-context";
import { CategoryJumpBar } from "@/components/storefront/category-jump-bar";
import { Hero } from "@/components/storefront/hero";
import { TalentGlossary } from "@/components/storefront/talent-glossary";
import { TrustCloser } from "@/components/storefront/trust-closer";
import { getAllProducts, getCategories, getLockerSummary, getSeedProduct, getStorefront, getTalents } from "@/domains/catalog/repository";
import { itemListLd } from "@/domains/catalog/seo";
import { container, siteUrl } from "@/lib/layout";
import { cn } from "@/lib/utils";

export const revalidate = 300;

export default async function HomePage() {
  const talents = getTalents();
  const [sections, products, lockers] = await Promise.all([getStorefront(), getAllProducts(), Promise.all(talents.map((t) => getLockerSummary(t.slug)))]);
  const categories = getCategories();
  // Hero thumbnails are fixed art direction (seed photos), not listings.
  const hydro = getSeedProduct("hydro-flask-wide-mouth-32oz");
  const sony = getSeedProduct("sony-wh-1000xm5");
  const tee = getSeedProduct("pitch-boy-matchday-capsule-tee");

  const directory = sections.map((s) => ({ slug: s.category.slug, name: s.category.name, tagline: s.category.tagline, items: s.items }));
  const glossary = talents.map((t, i) => ({
    slug: t.slug,
    name: t.name,
    role: t.role,
    portrait: t.portrait,
    count: lockers[i]?.count ?? 0,
    photos: lockers[i]?.photos ?? [],
  }));
  const top = sections.flatMap((s) => s.items.slice(0, 3));

  return (
    <ProductDrawerProvider>
      <BudgetProvider>
        <CatalogProvider sections={directory}>
          <JsonLd data={itemListLd("Ranking GEROMBALL Picks", "/", top, siteUrl())} />
          <div className={cn(container, "pb-10")}>
            <Suspense fallback={null}>
              <div className="pt-4">
                <DropFromQuery />
              </div>
            </Suspense>
            <Hero
              thumbs={[
                { src: hydro?.image ?? "", alt: hydro?.name ?? "" },
                { src: sony?.image ?? "", alt: sony?.name ?? "" },
              ]}
              prices={products.map((p) => p.priceIdr)}
              talents={talents}
              categories={categories}
              preview={tee?.image ?? ""}
            />
          </div>
          <div className={cn(container, "pt-7")}>
            <TalentGlossary talents={glossary} />
            <CategoryJumpBar categories={categories.map((c) => ({ slug: c.slug, name: c.name }))} hint="Klik kategori buat lompat ke bagiannya" />
            <CatalogDirectory attr={{ ref: "home" }} />
            <div className="mt-8">
              <TrustCloser />
            </div>
          </div>
        </CatalogProvider>
      </BudgetProvider>
    </ProductDrawerProvider>
  );
}
