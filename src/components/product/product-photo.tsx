import Image from "next/image";
import { cn } from "@/lib/utils";

/** Square product/talent photo with an inset 1px outline (DESIGN_SYSTEM §3.2) and fixed aspect (no CLS). */
export function ProductPhoto({
  src,
  alt,
  size,
  className,
  priority,
  radius = 14,
}: {
  src: string;
  alt: string;
  size: number;
  className?: string;
  priority?: boolean;
  radius?: number;
}) {
  // Approved intake items can go live before their photo lands: quiet plate, same footprint (no CLS).
  if (!src) {
    return <span aria-hidden className={cn("photo block shrink-0 bg-well", className)} style={{ width: size, height: size, borderRadius: radius }} />;
  }
  return (
    <Image
      src={src}
      alt={alt}
      width={size}
      height={size}
      sizes={`${size}px`}
      priority={priority}
      className={cn("photo shrink-0", className)}
      style={{ width: size, height: size, borderRadius: radius }}
    />
  );
}
