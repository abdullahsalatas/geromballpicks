import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Fragment } from "react";

export type Crumb = { label: string; href?: string };

/**
 * The one wayfinding pattern for every detail route (UX-09): `Picks › Section › Page`.
 * 14px secondary ink, 44px link rows, ink lift on fine-pointer hover; the last crumb is the page.
 */
export function Breadcrumb({ items, className }: { items: Crumb[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-1 text-md text-ink-2">
        {items.map((c, i) => {
          const last = i === items.length - 1;
          return (
            <Fragment key={`${c.label}-${i}`}>
              <li className="min-w-0">
                {c.href && !last ? (
                  <Link href={c.href} className="inline-flex min-h-11 items-center [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink">
                    {c.label}
                  </Link>
                ) : (
                  <span aria-current={last ? "page" : undefined} className="inline-flex min-h-11 items-center text-ink">
                    {c.label}
                  </span>
                )}
              </li>
              {!last && (
                <li aria-hidden className="flex items-center text-ink-3">
                  <ChevronRight className="size-4" strokeWidth={2} />
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
