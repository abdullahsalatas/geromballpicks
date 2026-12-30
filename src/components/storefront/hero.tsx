import { ArrowDown } from "lucide-react";
import Image from "next/image";
import type { Category, Talent } from "@/domains/catalog/types";
import { HeroBudgetCard } from "./budget-cards";

function Thumb({ src, alt, tilt }: { src: string; alt: string; tilt: "left" | "right" }) {
  return (
    <span
      className={
        tilt === "left"
          ? "inline-flex h-[34px] w-[30px] -rotate-[2.5deg] rounded-xs border-(length:--border-w-rank) border-hairline-accent bg-raised p-[2px] shadow-thumb-accent md:h-[76px] md:w-[66px] md:rounded-sm md:p-[3px]"
          : "inline-flex h-[34px] w-[30px] rotate-2 rounded-xs border-(length:--border-w-rank) border-strong bg-raised p-[2px] shadow-thumb md:h-[76px] md:w-[66px] md:rounded-sm md:p-[3px]"
      }
    >
      <Image src={src} alt={alt} width={66} height={76} sizes="(min-width: 768px) 66px, 30px" priority className="size-full rounded-2xs object-cover md:rounded-xs" />
    </span>
  );
}

/** Beat 1 — Mentormind editorial hero: locked headline, 3-col sub-row, 2-card bento. */
export function Hero({
  thumbs,
  prices,
  talents,
  categories,
  preview,
}: {
  thumbs: [{ src: string; alt: string }, { src: string; alt: string }];
  prices: number[];
  talents: Talent[];
  categories: Category[];
  preview: string;
}) {
  const faces = talents.slice(0, 4);
  const more = talents.length - faces.length;

  return (
    <section aria-labelledby="hero-title" className="pt-4 md:pt-6">
      <h1 id="hero-title" className="mb-4 text-display-sm leading-[1.12] font-bold tracking-hero md:mb-8 md:text-display md:leading-[1.08]">
        <span className="flex flex-wrap items-center gap-x-2 md:gap-x-3.5">
          <span>&apos;Worth it&apos;</span>
          <span className="inline-flex -translate-y-px items-center gap-1.5 md:-translate-y-0.5 md:gap-2.5" aria-hidden>
            <Thumb src={thumbs[0].src} alt="" tilt="left" />
            <Thumb src={thumbs[1].src} alt="" tilt="right" />
          </span>
          <span>products,</span>
        </span>
        <span className="block">curated by us.</span>
      </h1>

      <div className="mb-4 grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 md:mb-8 md:grid-cols-[230px_1fr_auto] md:gap-11">
        <p className="order-2 text-md leading-[1.4] font-semibold md:order-none md:text-base">
          Kurasi Tanpa Buzzer
          <span className="hidden font-medium text-ink-2 md:block">GEROMBALL Picks</span>
        </p>
        <p className="order-1 col-span-2 max-w-[440px] text-md leading-normal font-medium text-ink-2 md:order-none md:col-span-1 md:text-base">
          Barang yang beneran dipake talent GEROMBALL dan direkomendasiin warganet Indonesia.
        </p>
        <a href="#direktori" className="btn btn-cta btn-lg order-3 max-md:px-5 md:order-none md:min-h-(--target-hero) md:px-[26px]">
          Lihat Ranking
          <ArrowDown aria-hidden className="size-4" strokeWidth={2} />
        </a>
      </div>

      <div className="grid gap-3 md:grid-cols-[372px_1fr] md:gap-5">
        <HeroBudgetCard prices={prices} className="md:min-h-[224px] max-md:hidden" />
        <HeroBudgetCard prices={prices} layout="row" className="md:hidden" />

        <div className="card grid grid-cols-2 gap-4 rounded-xl p-4 md:min-h-[224px] md:grid-cols-[220px_1px_1fr_1px_1fr] md:items-center md:gap-7 md:p-feature">
          <div className="hidden flex-col gap-3 md:flex">
            <span className="size-[108px] rounded-md p-1 shadow-preview [background:var(--photo-ring-gradient)]">
              <Image src={preview} alt="Kaos Pitch Boy di rak studio GEROMBALL" width={100} height={100} sizes="100px" className="size-full rounded-sm object-cover" />
            </span>
            <p className="text-sm leading-[1.4] font-semibold">Dipake harian, bukan sekadar di-review.</p>
          </div>
          <span aria-hidden className="hidden w-px self-stretch bg-specular md:block" />
          <div className="flex flex-col justify-between gap-3 md:min-h-[152px] md:self-stretch">
            <div>
              <p className="mono text-stat-sm leading-none font-bold tracking-display md:text-stat">{talents.length}</p>
              <p className="mt-2 text-xs leading-[1.4] font-medium text-ink-2 md:text-sm">
                <span className="md:hidden">Talent aktif</span>
                <span className="max-md:hidden">Talent aktif yang rutin update isi locker mereka.</span>
              </p>
            </div>
            <div className="flex items-center" aria-hidden>
              {faces.map((t, i) => (
                <Image
                  key={t.slug}
                  src={t.portrait}
                  alt=""
                  width={34}
                  height={34}
                  sizes="34px"
                  className={`size-6 rounded-full border-(length:--border-w-photo) border-(color:--surface-card) object-cover md:size-[34px] ${i ? "-ml-2" : ""}`}
                />
              ))}
              <span className="mono -ml-2 inline-flex size-6 items-center justify-center rounded-full border-(length:--border-w-photo) border-(color:--surface-card) bg-well text-2xs font-bold md:size-[34px] md:text-xs">
                +{more}
              </span>
            </div>
          </div>
          <span aria-hidden className="hidden w-px self-stretch bg-specular md:block" />
          <div className="flex flex-col justify-between gap-3 border-l border-specular pl-4 md:min-h-[152px] md:self-stretch md:border-0 md:pl-0">
            <div>
              <p className="mono text-stat-sm leading-none font-bold tracking-display md:text-stat">{categories.length}</p>
              <p className="mt-2 text-xs leading-[1.4] font-medium text-ink-2 md:text-sm">
                <span className="md:hidden">Kategori inti</span>
                <span className="max-md:hidden">Kategori inti dengan ranking langsung di halaman ini.</span>
              </p>
            </div>
            <p className="text-sm leading-[1.45] font-semibold text-ink md:hidden">{categories.map((c) => c.shortName).join(", ")}</p>
            <ul className="flex flex-wrap gap-1.5 max-md:hidden">
              {categories.map((c) => (
                <li key={c.slug}>
                  <a href={`#${c.slug}`} className="chip chip-outline px-3">
                    {c.shortName}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
