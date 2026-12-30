import Image from "next/image";
import { cn } from "@/lib/utils";

/** Radius tier per photo size (DESIGN_SYSTEM §2.2): 40–48px thumbs = xs, 64–82px photos = sm. */
const RADIUS = { xs: "rounded-xs", sm: "rounded-sm" } as const;

/** Square product/talent photo with an inset 1px outline (DESIGN_SYSTEM §3.2) and fixed aspect (no CLS). */
export function ProductPhoto({
  src,
  alt,
  size,
  className,
  priority,
  radius = "sm",
}: {
  src: string;
  alt: string;
  size: number;
  className?: string;
  priority?: boolean;
  radius?: keyof typeof RADIUS;
}) {
  // Approved intake items can go live before their photo lands: quiet plate, same footprint (no CLS).
  if (!src) {
    return <span aria-hidden className={cn("photo block shrink-0 bg-well", RADIUS[radius], className)} style={{ width: size, height: size }} />;
  }
  return (
    <Image
      src={src}
      alt={alt}
      width={size}
      height={size}
      sizes={`${size}px`}
      priority={priority}
      className={cn("photo shrink-0", RADIUS[radius], className)}
      style={{ width: size, height: size }}
    />
  );
}
