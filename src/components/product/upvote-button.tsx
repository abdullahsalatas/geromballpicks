"use client";

import { useSyncExternalStore, useTransition } from "react";
import { deviceId, hasUpvoted, markUpvoted, subscribeUpvotes } from "@/lib/client/device";
import { getTurnstileToken } from "@/lib/client/turnstile";
import { cn } from "@/lib/utils";

/**
 * Tactile ▲ upvote pill. Upvoted = green tint (a state, not a second button). Optimistic and
 * one-way per device; the server silently weights/quarantines (ARCHITECTURE §8.2).
 */
export function UpvoteButton({ slug, count, productName, className }: { slug: string; count: number; productName: string; className?: string }) {
  // localStorage-backed; the server snapshot renders the neutral state.
  const voted = useSyncExternalStore(subscribeUpvotes, () => hasUpvoted(slug), () => false);
  const [, startTransition] = useTransition();

  const shown = count + (voted ? 1 : 0);

  function onClick() {
    if (voted) return;
    markUpvoted(slug);
    startTransition(async () => {
      try {
        const turnstileToken = await getTurnstileToken();
        await fetch("/api/upvotes", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ productSlug: slug, deviceId: deviceId(), turnstileToken }),
        });
      } catch {
        /* network failure: keep the local state; the vote simply isn't counted server-side */
      }
    });
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={voted}
      aria-label={voted ? `Kamu sudah upvote ${productName}, ${shown} upvote` : `Upvote ${productName}, ${shown} upvote`}
      className={cn(
        "relative inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-[5px] rounded-full border px-3 text-[12.5px] font-bold tabular-nums",
        "transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.96]",
        "after:absolute after:-inset-1 after:content-['']",
        voted
          ? "border-[var(--accent-tint-border)] bg-[var(--accent-tint)] text-accent-link"
          : "border-specular bg-subtle text-ink [@media(hover:hover)_and_(pointer:fine)]:hover:border-strong",
        className,
      )}
    >
      <svg aria-hidden viewBox="0 0 10 8" className="size-2.5" fill="currentColor">
        <path d="M5 0 10 8H0z" />
      </svg>
      <span className="mono">{shown}</span>
    </button>
  );
}
