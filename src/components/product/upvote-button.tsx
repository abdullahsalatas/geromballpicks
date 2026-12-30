"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { deviceId, hasUpvoted, markUpvoted, subscribeUpvotes, unmarkUpvoted } from "@/lib/client/device";
import { getTurnstileToken } from "@/lib/client/turnstile";
import { cn } from "@/lib/utils";

/**
 * Tactile ▲ upvote pill. Upvoted = green tint (a state, not a second button): no pointer, no press
 * scale, because a second tap does nothing. Optimistic and one-way per device; the server silently
 * weights/quarantines (ARCHITECTURE §8.2), so only a request that never landed (network error or
 * 5xx) rolls back, with a red edge + announcement so the reader knows to tap again.
 */
export function UpvoteButton({ slug, count, productName, className }: { slug: string; count: number; productName: string; className?: string }) {
  // localStorage-backed; the server snapshot renders the neutral state.
  const voted = useSyncExternalStore(subscribeUpvotes, () => hasUpvoted(slug), () => false);
  const [failed, setFailed] = useState(false);
  const [, startTransition] = useTransition();

  const shown = count + (voted ? 1 : 0);

  function onClick() {
    if (voted) return;
    setFailed(false);
    markUpvoted(slug);
    startTransition(async () => {
      let landed = false;
      try {
        const turnstileToken = await getTurnstileToken();
        const res = await fetch("/api/upvotes", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ productSlug: slug, deviceId: deviceId(), turnstileToken }),
        });
        // 2xx/4xx = the server heard us (quarantine and limits stay silent by design).
        landed = res.status < 500;
      } catch (err) {
        console.warn("upvote request failed", err);
      }
      if (!landed) {
        unmarkUpvoted(slug);
        setFailed(true);
      }
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        aria-pressed={voted}
        aria-label={voted ? `Kamu sudah upvote ${productName}, ${shown} upvote` : `Upvote ${productName}, ${shown} upvote`}
        className={cn(
          "relative inline-flex min-h-9 shrink-0 items-center gap-[5px] rounded-full border px-3 text-xs font-bold tabular-nums",
          "transition-[background-color,border-color,color,transform] duration-150 ease-out",
          "after:absolute after:-inset-1 after:content-['']",
          voted
            ? "cursor-default border-hairline-accent bg-accent-tint text-accent-link"
            : cn(
                "cursor-pointer bg-subtle text-ink active:scale-[0.96]",
                failed ? "border-quarantine" : "border-specular [@media(hover:hover)_and_(pointer:fine)]:hover:border-strong",
              ),
          className,
        )}
      >
        <svg aria-hidden viewBox="0 0 10 8" className="size-2.5" fill="currentColor">
          <path d="M5 0 10 8H0z" />
        </svg>
        <span className="mono">{shown}</span>
      </button>
      <span role="status" className="sr-only">
        {failed ? `Upvote ${productName} belum terkirim. Coba tap lagi.` : ""}
      </span>
    </>
  );
}
