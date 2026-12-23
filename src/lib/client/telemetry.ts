"use client";

/**
 * Batched, privacy-safe client telemetry. Events flush every 3s or when the tab hides
 * (sendBeacon), so impressions never block rendering.
 */
export type ClientEvent = {
  type: "card_impression" | "detail_view" | "filter_change" | "search" | "share" | "page_view";
  productSlug?: string;
  talent?: string;
  category?: string;
  src?: string;
};

let queue: ClientEvent[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let bound = false;
const seen = new Set<string>();

function flush() {
  timer = null;
  if (queue.length === 0) return;
  const batch = queue.slice(0, 50);
  queue = queue.slice(50);
  const body = JSON.stringify({ events: batch });
  const blob = new Blob([body], { type: "application/json" });
  if (!navigator.sendBeacon?.("/api/events", blob)) {
    void fetch("/api/events", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true }).catch(() => undefined);
  }
  if (queue.length) schedule();
}

function schedule() {
  if (!timer) timer = setTimeout(flush, 3000);
}

export function track(e: ClientEvent) {
  if (typeof window === "undefined") return;
  if (!bound) {
    bound = true;
    document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flush());
  }
  if (e.type === "card_impression") {
    const key = `${e.productSlug}:${e.category ?? ""}`;
    if (seen.has(key)) return;
    seen.add(key);
  }
  queue.push(e);
  // Engagement signals flush right away so the server can mark the session as engaged.
  if (e.type === "detail_view" || e.type === "filter_change") flush();
  else schedule();
}
