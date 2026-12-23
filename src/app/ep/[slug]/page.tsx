import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ImpressionList } from "@/components/product/impressions";
import { ProductDrawerProvider } from "@/components/product/product-drawer";
import { RankedRow } from "@/components/product/ranked-row";
import { JsonLd } from "@/components/seo/json-ld";
import { getEpisode, getEpisodes, getLocker, getProductView, getTalent } from "@/domains/catalog/repository";
import { itemListLd } from "@/domains/catalog/seo";
import type { ProductView } from "@/domains/catalog/view";
import { container, siteUrl } from "@/lib/layout";
import { cn, formatDateId, formatTimestamp } from "@/lib/utils";

export const revalidate = 300;
export const dynamicParams = false;

export function generateStaticParams() {
  return getEpisodes().map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const ep = getEpisode(slug);
  if (!ep) return {};
  return {
    title: `Barang di ${ep.title}`,
    description: `Semua barang yang muncul di ${ep.title}, lengkap dengan menit tayang dan link beli.`,
    alternates: { canonical: `/ep/${ep.slug}` },
  };
}

/** Clip-to-product deep link: pins exactly what was on screen, then flows into lockers + directory. */
export default async function EpisodePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ep = getEpisode(slug);
  if (!ep) notFound();

  const pinned = (await Promise.all(ep.items.map(async (it) => ({ it, view: await getProductView(it.product) })))).filter(
    (x): x is { it: (typeof ep.items)[number]; view: ProductView } => x.view !== null,
  );
  const talents = ep.talents.map((s) => getTalent(s)).filter((t) => t !== undefined);
  const lead = talents[0];
  const pinnedSlugs = new Set(pinned.map((p) => p.view.slug));
  const moreFromLead = lead ? (await getLocker(lead.slug)).filter((p) => !pinnedSlugs.has(p.slug)).slice(0, 3) : [];

  return (
    <ProductDrawerProvider>
      <JsonLd data={itemListLd(`Barang di ${ep.title}`, `/ep/${ep.slug}`, pinned.map((p) => p.view), siteUrl())} />
      <div className={cn(container, "pt-4 md:pt-8")}>
        <header className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[14px] font-semibold text-accent-link">{ep.show}, {formatDateId(ep.publishedAt)}</p>
            <h1 className="mt-1 text-[32px] leading-[1.05] font-bold tracking-[-0.035em] md:text-[52px]">Barang di {ep.title}</h1>
            <p className="mt-3 max-w-xl text-[15px] text-ink-2">Ini barang yang muncul di video tadi, urut sesuai yang paling ditanyain. Tap Beli, langsung ke toko resminya.</p>
          </div>
          <div className="flex items-center gap-2">
            {talents.map((t) => (
              <Link key={t.slug} href={`/talent/${t.slug}`} className="pill min-h-11 gap-2 py-1 pr-3.5 pl-1 text-[13px] text-ink">
                <Image src={t.portrait} alt="" width={32} height={32} sizes="32px" className="size-8 rounded-full object-cover" />
                {t.name}
              </Link>
            ))}
          </div>
        </header>

        <section aria-labelledby="pinned">
          <h2 id="pinned" className="sr-only">
            Barang di video
          </h2>
          <ImpressionList className="flex flex-col gap-2.5" src={ep.slug}>
            {pinned.map(({ view }, i) => (
              <RankedRow key={view.slug} product={view} rank={i + 1} highlight={i === 0} attr={{ ref: "episode", src: ep.slug, cat: view.category }} />
            ))}
          </ImpressionList>
          <ul className="mt-3 flex flex-wrap gap-2 text-[12.5px] text-ink-2">
            {pinned.map(({ it, view }) => (
              <li key={view.slug} className="pill px-3 py-1.5">
                <span className="mono mr-1.5 text-ink">{formatTimestamp(it.timestampSec)}</span>
                {it.note}
              </li>
            ))}
          </ul>
        </section>

        {lead && moreFromLead.length > 0 && (
          <section aria-labelledby="more" className="mt-12">
            <div className="mb-3.5 flex items-baseline justify-between gap-4">
              <h2 id="more" className="text-[20px] font-bold tracking-[-0.02em]">
                Masih dari locker {lead.shortName}
              </h2>
              <Link href={`/talent/${lead.slug}`} className="link shrink-0 text-[13px]">
                Buka locker ›
              </Link>
            </div>
            <ImpressionList className="flex flex-col gap-2.5" src={ep.slug} talent={lead.slug}>
              {moreFromLead.map((p, i) => (
                <RankedRow key={p.slug} product={p} rank={i + 1} variant="locker" attr={{ ref: lead.slug, src: ep.slug, cat: p.category }} />
              ))}
            </ImpressionList>
          </section>
        )}

        <div className="card mt-12 flex flex-col items-start gap-4 rounded-[22px] p-5 md:flex-row md:items-center md:justify-between md:px-7">
          <p className="text-[15px] font-semibold">Mau lihat semua ranking per kategori?</p>
          <Link href="/#direktori" className="btn btn-cta">
            Lihat Ranking ↓
          </Link>
        </div>
      </div>
    </ProductDrawerProvider>
  );
}
