import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

const CARD_POSE = [
  { dx: "-68px", r: "-4deg", fdx: "-84px", fr: "-10deg" },
  { dx: "0px", r: "0deg", fdx: "0px", fr: "0deg" },
  { dx: "68px", r: "4deg", fdx: "84px", fr: "10deg" },
] as const;

/**
 * Liquid Glass fanning folder (DESIGN_SYSTEM §0B.2). Product photos tuck inside at rest and fan
 * out on hover (fine pointer) or keyboard focus; the featured folder rests fanned. Motion is a CSS
 * transform transition (240ms ease-out), removed entirely under prefers-reduced-motion.
 */
export function TalentLockerFolder({
  slug,
  name,
  role,
  portrait,
  count,
  photos,
  featured = false,
  className,
}: {
  slug: string;
  name: string;
  role: string;
  portrait: string;
  count: number;
  photos: string[];
  featured?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={`/talent/${slug}`}
      data-featured={featured || undefined}
      aria-label={`Buka locker ${name}, ${count} picks`}
      className={cn("folder group relative flex h-[172px] flex-col justify-end rounded-[20px] md:h-[186px]", className)}
    >
      <span aria-hidden className="folder-tab" />
      <span aria-hidden className="folder-back" />
      {photos.slice(0, 3).map((src, i) => {
        const pose = CARD_POSE[i]!;
        return (
          <span
            key={src}
            aria-hidden
            className="folder-card"
            style={{ "--dx": pose.dx, "--r": pose.r, "--fdx": pose.fdx, "--fr": pose.fr, zIndex: i === 1 ? 3 : 2 } as React.CSSProperties}
          >
            <Image src={src} alt="" width={76} height={90} sizes="76px" className="size-full object-cover" />
          </span>
        );
      })}
      <span className="glass relative z-10 flex h-[76px] items-stretch gap-2.5 rounded-[16px] p-2.5 md:h-[90px] md:gap-3 md:rounded-[20px] md:p-[13px] md:pl-[13px]">
        <Image
          src={portrait}
          alt=""
          width={60}
          height={64}
          sizes="60px"
          className="h-14 w-[52px] shrink-0 rounded-[14px] border border-strong object-cover shadow-[0_4px_12px_rgba(0,0,0,0.45)] md:h-16 md:w-[60px]"
        />
        <span className="flex min-w-0 flex-1 flex-col justify-between">
          <span className="flex items-start justify-between gap-2">
            <span className="min-w-0">
              <span className="block truncate text-[14px] font-bold leading-tight tracking-[-0.015em] text-ink">{name}</span>
              <span className="mt-0.5 block truncate text-[11.5px] text-ink-2">{role}</span>
            </span>
            <span
              className={cn(
                "mono shrink-0 rounded-full px-[9px] py-1 text-[11px] font-bold",
                featured ? "bg-accent-bright text-accent-ink" : "bg-well text-ink-2",
              )}
            >
              {count} picks
            </span>
          </span>
          <span className="text-[11.5px] font-semibold text-accent-link">Buka Locker →</span>
        </span>
      </span>
    </Link>
  );
}
