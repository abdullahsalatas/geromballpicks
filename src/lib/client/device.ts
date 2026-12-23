"use client";

const KEY = "gp_device";

/** Random per-browser id used only inside the server-side voter HMAC (never stored raw server-side). */
export function deviceId(): string {
  try {
    let id = localStorage.getItem(KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return "no-storage";
  }
}

const listeners = new Set<() => void>();
const memory = new Set<string>();

export function subscribeUpvotes(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function hasUpvoted(slug: string): boolean {
  try {
    return memory.has(slug) || localStorage.getItem(`gp_up:${slug}`) === "1";
  } catch {
    return memory.has(slug);
  }
}

export function markUpvoted(slug: string) {
  memory.add(slug);
  listeners.forEach((l) => l());
  try {
    localStorage.setItem(`gp_up:${slug}`, "1");
  } catch {
    /* storage unavailable (private mode): state lives in memory only */
  }
}
