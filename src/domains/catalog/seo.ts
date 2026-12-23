import type { ProductView } from "./view";

/** schema.org ItemList for ranked lists (home / category / locker). */
export function itemListLd(name: string, url: string, items: ProductView[], base: string) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    url: `${base}${url}`,
    itemListOrder: "https://schema.org/ItemListOrderDescending",
    numberOfItems: items.length,
    itemListElement: items.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${base}/p/${p.slug}`,
      name: p.name,
    })),
  };
}

export function breadcrumbLd(base: string, trail: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, item: `${base}${t.path}` })),
  };
}
