import { X } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/**
 * The one overlay close control (search, product drawer, mobile menu): 44px round well button,
 * lucide X at the 20px standalone size, ink lift on fine-pointer hover.
 */
export function CloseButton({ label, className, ...props }: Omit<ComponentProps<"button">, "aria-label" | "children"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-well text-ink-2",
        "transition-colors duration-[var(--dur-hover)] ease-out [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink",
        className,
      )}
      {...props}
    >
      <X aria-hidden className="size-5" strokeWidth={2} />
    </button>
  );
}
