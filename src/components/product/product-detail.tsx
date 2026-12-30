import { ArrowRight, ArrowUpRight } from "lucide-react";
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
    <Link href={`/p/${item.slug}`} className="card flex min-h-11 items-center gap-3 rounded-md p-tight transition-colors duration-[var(--dur-hover)] ease-out [@media(hover:hover)_and_(pointer:fine)]:hover:border-strong">
      <ProductPhoto src={item.image} alt="" size={48} radius="xs" />
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold text-ink-2">{kind}</span>
        <span className="block truncate text-md font-semibold text-ink">{item.name}</span>
      </span>
      <span className="mono shrink-0 text-sm font-bold text-ink">{formatRupiah(item.priceIdr)}</span>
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
            className={o.primary ? "btn btn-buy btn-lg gap-1.5 pr-5" : "btn btn-ghost btn-lg gap-1.5 pr-5"}
          >
            {o.primary ? `Beli di ${o.label}` : o.label}
            <ArrowUpRight aria-hidden className="size-3" strokeWidth={2} />
          </a>
        ))}
      </div>
      {p.buyOptions.length === 0 && <p className="text-sm text-ink-2">Link toko lagi dicek ulang. Coba lagi nanti ya.</p>}
    </section>
  );

  return (
    <article className={compact ? "flex flex-col gap-6" : "flex flex-col gap-8 md:gap-10"}>
      <header className={compact ? "flex flex-col gap-5" : "grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-10"}>
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <OriginPill talent={p.originTalent} />
            <Link href={`/c/${p.category}`} className="chip">
              {p.categoryName}
            </Link>
          </div>
          <Heading className={compact ? "text-2xl leading-heading font-bold tracking-tighter" : "text-3xl leading-display font-bold tracking-tighter md:text-4xl md:tracking-display"}>
            {p.name}
          </Heading>
          <div className="flex items-center gap-3">
            <span className="mono text-xl font-bold">{formatRupiah(p.priceIdr)}</span>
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
        <Link href={`/ep/${p.episode.slug}`} className="link -mt-3 inline-flex min-h-11 items-center text-md">
          Muncul di {p.episode.title}
          {p.episode.timestampSec !== undefined ? ` menit ${formatTimestamp(p.episode.timestampSec)}` : ""}
          <ArrowRight aria-hidden className="ml-1 size-4" strokeWidth={2} />
        </Link>
      )}

      {(p.cheaper || p.upgrade) && (
        <section className="flex flex-col gap-3">
          <h3 className="text-base font-bold">Alternatif</h3>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {p.cheaper && <AltCard kind="Lebih hemat" item={p.cheaper} />}
            {p.upgrade && <AltCard kind="Mau upgrade" item={p.upgrade} />}
          </div>
        </section>
      )}

      {p.lockers.length > 0 && (
        <section className="flex flex-col gap-3">
          <h3 className="text-base font-bold">Ada di locker</h3>
          <div className="flex flex-wrap gap-2">
            {p.lockers.map((t) => (
              <Link key={t.slug} href={`/talent/${t.slug}`} className="chip pr-4 pl-1 text-ink">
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
