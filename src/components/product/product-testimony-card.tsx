"use client";

import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useId, useState, type KeyboardEvent } from "react";
import type { Testimony } from "@/domains/catalog/testimonies";
import { cn } from "@/lib/utils";

const FINE_HOVER = "[@media(hover:hover)_and_(pointer:fine)]";

/**
 * Product photo with an overlapping floating testimony card.
 * - `split`: /p/[slug]. Side-by-side overlap (card pulls -64px over the photo) from md up,
 *   vertical overlap below md.
 * - `stacked`: Product Detail Drawer. Always vertical: the card rises over the photo's lower edge.
 * All slides share one grid cell so the card keeps the height of its longest quote and the
 * carousel controls never move between quotes (DESIGN_SYSTEM §6.3 stable targets).
 */
export function ProductTestimonyCard({
  image,
  productName,
  testimonies,
  skipIf,
  layout = "split",
  priority = false,
}: {
  image: string;
  productName: string;
  testimonies: Testimony[];
  skipIf: string;
  layout?: "split" | "stacked";
  priority?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const count = testimonies.length;
  const multiple = count > 1;
  const regionId = useId();
  const split = layout === "split";

  const go = (next: number) => setIndex(((next % count) + count) % count);
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (!multiple) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      go(index + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(index - 1);
    }
  };

  return (
    <section aria-label={`Testimoni ${productName}`} className={cn("flex flex-col", split && "md:flex-row md:items-center")}>
      <div
        className={cn(
          "relative w-full shrink-0 overflow-hidden rounded-3xl bg-well",
          split ? "aspect-[4/3] md:aspect-square md:w-[min(440px,48%)]" : "aspect-[16/10]",
        )}
      >
        {image ? (
          <Image
            src={image}
            alt={productName}
            fill
            priority={priority}
            sizes={split ? "(min-width: 768px) 440px, 100vw" : "480px"}
            className="photo rounded-3xl"
            draggable={false}
          />
        ) : null}
      </div>

      <div
        onKeyDown={onKeyDown}
        className={cn(
          "relative z-10 rounded-3xl border border-(color:--glass-panel-border) border-t-(color:--glass-edge) bg-(--surface-float) shadow-(--shadow-float-card) backdrop-blur-xl",
          split ? "mx-3 -mt-12 p-5 md:mx-0 md:-ml-16 md:mt-0 md:min-w-0 md:flex-1 md:p-8" : "mx-3 -mt-14 p-5",
        )}
      >
        <div
          id={regionId}
          role={multiple ? "region" : undefined}
          aria-roledescription={multiple ? "carousel" : undefined}
          aria-label={multiple ? "Testimoni" : undefined}
          className="grid"
          aria-live="polite"
        >
          {testimonies.map((t, i) => {
            const active = i === index;
            return (
              <figure
                key={t.id}
                data-active={active}
                aria-hidden={!active}
                inert={!active}
                role={multiple ? "group" : undefined}
                aria-roledescription={multiple ? "slide" : undefined}
                aria-label={multiple ? `${i + 1} dari ${count}` : undefined}
                className="testimony-slide flex flex-col"
              >
                <blockquote className={cn("text-ink", split ? "text-[17px] leading-relaxed md:text-[19px] md:leading-[1.6]" : "text-[16px] leading-relaxed")}>
                  “{t.quote}”
                </blockquote>
                <figcaption className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 pt-5">
                  {t.avatar ? (
                    <Image src={t.avatar} alt="" width={36} height={36} sizes="36px" className="photo size-9 shrink-0 rounded-full" />
                  ) : (
                    <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full border border-specular bg-well text-[13px] font-bold text-ink-2 uppercase">
                      {t.author.replace(/^[@u/]+/, "").charAt(0)}
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold text-ink">{t.author}</span>
                    <span className="block text-[12.5px] text-ink-2">{t.context}</span>
                  </span>
                  {t.link &&
                    (t.link.external ? (
                      <a href={t.link.href} target="_blank" rel="noopener nofollow ugc" className="link inline-flex min-h-11 items-center gap-1 text-[13px]">
                        {t.link.label}
                        <ArrowUpRight aria-hidden className="size-3.5" strokeWidth={2.4} />
                      </a>
                    ) : (
                      <Link href={t.link.href} className="link inline-flex min-h-11 items-center gap-1 text-[13px]">
                        {t.link.label}
                        <ArrowRight aria-hidden className="size-3.5" strokeWidth={2.4} />
                      </Link>
                    ))}
                </figcaption>
              </figure>
            );
          })}
        </div>

        {multiple && (
          <div className="mt-4 flex items-center justify-between gap-3">
            <div className="flex items-center" role="group" aria-label="Pilih testimoni">
              {testimonies.map((t, i) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => go(i)}
                  aria-controls={regionId}
                  aria-current={i === index ? "true" : undefined}
                  aria-label={`Testimoni ${i + 1} dari ${count}`}
                  className="group/dot flex size-7 cursor-pointer items-center justify-center rounded-full"
                >
                  <span
                    className={cn(
                      "size-2 rounded-full transition-colors duration-[var(--dur-hover)] ease-out",
                      i === index ? "bg-accent" : cn("bg-ink-3/50", `${FINE_HOVER}:group-hover/dot:bg-ink-3`),
                    )}
                  />
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              {(
                [
                  { dir: -1, label: "Testimoni sebelumnya", Icon: ChevronLeft },
                  { dir: 1, label: "Testimoni berikutnya", Icon: ChevronRight },
                ] as const
              ).map(({ dir, label, Icon }) => (
                <button
                  key={dir}
                  type="button"
                  onClick={() => go(index + dir)}
                  aria-controls={regionId}
                  aria-label={label}
                  className={cn(
                    "btn size-10 border border-strong bg-well px-0 text-ink pointer-coarse:size-11",
                    `${FINE_HOVER}:hover:bg-raised`,
                  )}
                >
                  <Icon aria-hidden className="size-[18px]" strokeWidth={2.2} />
                </button>
              ))}
            </div>
          </div>
        )}

        {skipIf ? (
          <div className="mt-5 border-t border-specular pt-4">
            <p className="text-[14px] leading-relaxed text-ink-2">
              <span className="font-bold text-captrap">Skip kalau… </span>
              {skipIf}
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
