import Image from "next/image";
import Link from "next/link";
import type { ProductView, ProductRef } from "@/domains/catalog/view";
import { buildTestimonies } from "@/domains/catalog/testimonies";
import { formatRupiah, formatTimestamp } from "@/lib/utils";
import { goHref, type BuyAttribution } from "./buy-link";
import { OriginPill } from "./origin-pill";
import { ProductPhoto } from "./product-photo";
import { ProductTestimonyCard } from "./product-testimony-card";
import { ReportButton } from "./report-button";
import { UpvoteButton } from "./upvote-button";

function AltCard({ kind, item }: { kind: string; item: ProductRef }) {
  return (
    <Link href={`/p/${item.slug}`} className="card flex min-h-11 items-center gap-3 rounded-[16px] p-3 [@media(hover:hover)_and_(pointer:fine)]:hover:border-strong">
      <ProductPhoto src={item.image} alt="" size={48} radius={10} />
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] font-semibold text-ink-2">{kind}</span>
        <span className="block truncate text-[14px] font-semibold text-ink">{item.name}</span>
      </span>
      <span className="mono shrink-0 text-[13px] font-bold text-ink">{formatRupiah(item.priceIdr)}</span>
    </Link>
  );
}

/**
 * Full product detail. Shared by the storefront drawer and the crawlable /p/[slug] page.
 * Server-safe (no hooks); interactive parts (upvote, testimony carousel, report) are client islands.
 * Order: what it is + price + Beli first, then the photo with its floating testimony card
 * (talent words, verbatim netizen quotes, Skip kalau…), then alternatives and lockers.
 */
export function ProductDetail({
  product: p,
  attr,
  headingLevel = "h2",
  compact = false,
}: {
  product: ProductView;
  attr?: BuyAttribution;
  headingLevel?: "h1" | "h2";
  compact?: boolean;
}) {
  const Heading = headingLevel;
  const testimonies = buildTestimonies(p);
  const talentSpoke = Boolean(p.talentNote && p.originTalent);

  const buy = (
    <section aria-label="Pilihan toko" className="flex flex-col gap-2">
      {/* Multi-marketplace Beli — every option goes through /go (allowlisted, attributed). */}
      <div className={compact ? "flex flex-wrap gap-2" : "flex flex-wrap gap-2 lg:justify-end"}>
        {p.buyOptions.map((o) => (
          <a
            key={o.network}
            href={goHref(p.slug, { ...attr, via: o.network })}
            target="_blank"
            rel="sponsored nofollow noopener"
            className={o.primary ? "btn btn-buy min-h-11 px-6 text-[14px]" : "btn btn-ghost min-h-11"}
          >
            {o.primary ? `Beli di ${o.label}` : o.label}
          </a>
        ))}
      </div>
      {p.buyOptions.length === 0 && <p className="text-[13px] text-ink-2">Link toko lagi dicek ulang. Coba lagi nanti ya.</p>}
    </section>
  );

  return (
    <article className={compact ? "flex flex-col gap-6" : "flex flex-col gap-8 md:gap-10"}>
      <header className={compact ? "flex flex-col gap-5" : "grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-10"}>
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <OriginPill talent={p.originTalent} />
            <Link href={`/c/${p.category}`} className="pill text-ink-2 [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink">
              {p.categoryName}
            </Link>
          </div>
          <Heading className={compact ? "text-[22px] font-bold leading-tight tracking-[-0.02em]" : "text-[32px] font-bold leading-[1.1] tracking-[-0.03em] md:text-[40px]"}>
            {p.name}
          </Heading>
          <div className="flex items-center gap-3">
            <span className="mono text-[20px] font-bold">{formatRupiah(p.priceIdr)}</span>
            <UpvoteButton slug={p.slug} count={p.upvotes} productName={p.name} />
          </div>
        </div>
        {buy}
      </header>

      <ProductTestimonyCard
        image={p.image}
        productName={p.name}
        testimonies={testimonies}
        skipIf={p.skipIf}
        layout={compact ? "stacked" : "split"}
        priority={!compact}
      />

      {p.episode && !talentSpoke && (
        <Link href={`/ep/${p.episode.slug}`} className="link -mt-3 inline-flex min-h-11 items-center text-[14px]">
          Muncul di {p.episode.title}
          {p.episode.timestampSec !== undefined ? ` menit ${formatTimestamp(p.episode.timestampSec)}` : ""} →
        </Link>
      )}

      {(p.cheaper || p.upgrade) && (
        <section className="flex flex-col gap-3">
          <h3 className="text-[15px] font-bold">Alternatif</h3>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {p.cheaper && <AltCard kind="Lebih hemat" item={p.cheaper} />}
            {p.upgrade && <AltCard kind="Mau upgrade" item={p.upgrade} />}
          </div>
        </section>
      )}

      {p.lockers.length > 0 && (
        <section className="flex flex-col gap-3">
          <h3 className="text-[15px] font-bold">Ada di locker</h3>
          <div className="flex flex-wrap gap-2">
            {p.lockers.map((t) => (
              <Link key={t.slug} href={`/talent/${t.slug}`} className="pill min-h-10 gap-2 py-1 pr-3.5 pl-1 text-[13px] text-ink [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised">
                <Image src={t.portrait} alt="" width={28} height={28} sizes="28px" className="size-7 rounded-full object-cover" />
                {t.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      <footer className="border-t border-specular pt-4">
        <ReportButton slug={p.slug} />
      </footer>
    </article>
  );
}
