"use client";

import { useSearchParams } from "next/navigation";
import { createContext, useContext, useMemo, type ComponentProps, type ReactNode } from "react";
import { DropPin } from "./drop-pin";
import { RankedDirectory, type DirectorySection } from "./ranked-directory";

const Ctx = createContext<DirectorySection[]>([]);

/** Serialises the ranked catalog once for every client island on the page. */
export function CatalogProvider({ sections, children }: { sections: DirectorySection[]; children: ReactNode }) {
  return <Ctx.Provider value={sections}>{children}</Ctx.Provider>;
}

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const TOKEN = /^[a-z0-9][a-z0-9_-]{0,63}$/i;

/**
 * ?drop=[slug] (&src=clip-id) pins the exact item from a clip at the top of the page.
 * Resolved client-side so the page itself stays ISR-cacheable. Unknown slugs render nothing.
 * `onlyIn` limits the lookup (e.g. to a talent's locker).
 */
export function DropFromQuery({ onlyIn }: { onlyIn?: string[] }) {
  const params = useSearchParams();
  const sections = useContext(Ctx);
  const drop = params.get("drop");
  const src = params.get("src");
  const product = useMemo(() => {
    if (!drop || !SLUG.test(drop) || (onlyIn && !onlyIn.includes(drop))) return null;
    return sections.flatMap((s) => s.items).find((p) => p.slug === drop) ?? null;
  }, [drop, sections, onlyIn]);
  if (!product) return null;
  return <DropPin product={product} src={src && TOKEN.test(src) ? src : `drop-${product.slug}`.slice(0, 64)} />;
}

/** RankedDirectory fed from the shared catalog context. */
export function CatalogDirectory(props: Omit<ComponentProps<typeof RankedDirectory>, "sections">) {
  const sections = useContext(Ctx);
  return <RankedDirectory sections={sections} {...props} />;
}
