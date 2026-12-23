"use client";

import Link from "next/link";
import type { ProductView } from "@/domains/catalog/view";
import { cn, formatRupiah, formatRupiahCompact } from "@/lib/utils";
import { BuyLink, type BuyAttribution } from "./buy-link";
import { OriginPill } from "./origin-pill";
import { useProductDrawer } from "./product-drawer";
import { ProductPhoto } from "./product-photo";
import { UpvoteButton } from "./upvote-button";

/**
 * Ranked product row — the only allowed anatomy (DESIGN_SYSTEM §13.3): rank, photo, title +
 * 1-line vouch, one quiet pill, ▲ upvote, price, green Beli. Nothing else.
 */
export function RankedRow({
  product: p,
  rank,
  attr,
  variant = "storefront",
  highlight = false,
}: {
  product: ProductView;
  rank: number;
  attr?: BuyAttribution;
  variant?: "storefront" | "locker";
  highlight?: boolean;
}) {
  const drawer = useProductDrawer();
  const top = highlight || rank === 1;
  const line = variant === "locker" && p.talentNote ? `“${p.talentNote}”` : p.vouch;

  const openDetail = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!drawer || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    drawer.open(p, attr);
  };

  return (
    <li
      data-impression={p.slug}
      data-category={p.category}
      className={cn(
        "grid items-center gap-x-3 gap-y-3 rounded-[18px] border p-3.5 md:gap-x-4 md:px-[18px] md:py-[13px]",
        "grid-cols-[28px_64px_minmax(0,1fr)] [grid-template-areas:'rank_photo_info''actions_actions_actions']",
        "md:grid-cols-[48px_82px_minmax(0,1fr)_auto] md:[grid-template-areas:'rank_photo_info_actions']",
        top
          ? "border-[1.5px] border-[var(--accent-rank-border)] bg-raised shadow-[var(--shadow-row-top)]"
          : "border-specular bg-card shadow-row",
      )}
    >
      <span
        className={cn(
          "mono self-start font-bold [grid-area:rank] md:self-center md:text-center",
          top ? "text-[17px] text-ink md:text-[20px]" : "text-[15px] text-ink-2 md:text-[17px]",
        )}
        aria-label={`Peringkat ${rank}`}
      >
        #{rank}
      </span>

      <a href={`/p/${p.slug}`} onClick={openDetail} tabIndex={-1} aria-hidden className="self-start [grid-area:photo] md:self-center">
        <ProductPhoto src={p.image} alt="" size={82} className="max-md:size-16!" />
      </a>

      <div className="flex min-w-0 flex-col gap-1.5 self-start [grid-area:info] md:gap-1 md:self-center">
        <div className="flex flex-col items-start gap-1.5 md:flex-row md:flex-wrap md:items-center md:gap-2">
          <h3 className="text-[15px] font-bold leading-snug tracking-[-0.015em] md:text-[15.5px]">
            <Link
              href={`/p/${p.slug}`}
              onClick={openDetail}
              className="rounded-sm [@media(hover:hover)_and_(pointer:fine)]:hover:text-accent-link"
            >
              {p.name}
            </Link>
          </h3>
          {variant === "locker" ? <span className="pill text-ink-2">{p.categoryName}</span> : <OriginPill talent={p.originTalent} />}
        </div>
        <p className="line-clamp-2 text-[13px] leading-[1.45] text-ink-2 md:line-clamp-1">{line}</p>
      </div>

      <div className="flex items-center justify-between gap-3 [grid-area:actions] md:justify-end md:gap-3.5">
        <UpvoteButton slug={p.slug} count={p.upvotes} productName={p.name} />
        <div className="flex items-center gap-3 md:gap-3.5">
          <span className="mono text-[14px] font-bold md:w-[114px] md:text-right md:text-[15px]">
            <span className="md:hidden">{formatRupiahCompact(p.priceIdr)}</span>
            <span className="max-md:hidden">{formatRupiah(p.priceIdr)}</span>
          </span>
          <BuyLink slug={p.slug} attr={attr} productName={p.name} />
        </div>
      </div>
    </li>
  );
}
