import { cn } from "@/lib/utils";

/**
 * The GEROMBALL `G` mark: mono bold G in canvas ink on a light tile. One component for the header
 * logo and the FAQ avatar; src/app/icon.svg draws the same geometry (radius = 25% of the side,
 * glyph ≈ 47% of the side). `shape="circle"` is the iMessage-style avatar crop.
 */
export function GMark({ size = 28, shape = "tile", className }: { size?: number; shape?: "tile" | "circle"; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("mono inline-flex shrink-0 items-center justify-center bg-ink leading-none font-bold text-(--ink-inverse)", className)}
      style={{ width: size, height: size, borderRadius: shape === "circle" ? "9999px" : size * 0.25, fontSize: Math.round(size * 0.47) }}
    >
      G
    </span>
  );
}
