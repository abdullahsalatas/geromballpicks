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

/** Rolls back an optimistic vote whose request never reached the server, so the reader can retry. */
export function unmarkUpvoted(slug: string) {
  memory.delete(slug);
  try {
    localStorage.removeItem(`gp_up:${slug}`);
  } catch {
    /* storage unavailable: memory rollback is enough */
  }
  listeners.forEach((l) => l());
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
