import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BuyAttribution {
  ref?: string;
  src?: string;
  cat?: string;
  via?: string;
}

export function goHref(slug: string, attr: BuyAttribution = {}): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(attr)) if (v) params.set(k, v);
  const qs = params.toString();
  return `/go/${slug}${qs ? `?${qs}` : ""}`;
}

/**
 * Green Beli CTA → /go/[slug] (server resolves the allowlisted destination). The 12px ArrowUpRight
 * says "opens the store in a new tab" without changing the locked `Beli` label (UX-06).
 */
export function BuyLink({
  slug,
  attr,
  label = "Beli",
  productName,
  className,
}: {
  slug: string;
  attr?: BuyAttribution;
  label?: string;
  productName: string;
  className?: string;
}) {
  return (
    <a
      href={goHref(slug, attr)}
      target="_blank"
      rel="sponsored nofollow noopener"
      aria-label={`${label} ${productName}`}
      className={cn("btn btn-buy btn-md gap-1 pr-4", className)}
    >
      {label}
      <ArrowUpRight aria-hidden className="size-3" strokeWidth={2} />
    </a>
  );
}
