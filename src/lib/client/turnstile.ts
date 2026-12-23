"use client";

/** Invisible Cloudflare Turnstile, loaded lazily on first upvote. Resolves undefined when not configured. */
type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  execute: (id: string) => void;
  reset: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
let loader: Promise<TurnstileApi | null> | null = null;

function load(): Promise<TurnstileApi | null> {
  if (!SITE_KEY) return Promise.resolve(null);
  loader ??= new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = () => resolve(window.turnstile ?? null);
    s.onerror = () => resolve(null);
    document.head.appendChild(s);
  });
  return loader;
}

export async function getTurnstileToken(): Promise<string | undefined> {
  const api = await load();
  if (!api || !SITE_KEY) return undefined;
  return new Promise((resolve) => {
    const host = document.createElement("div");
    host.style.display = "none";
    document.body.appendChild(host);
    const done = (token?: string) => {
      host.remove();
      resolve(token);
    };
    try {
      api.render(host, { sitekey: SITE_KEY, size: "invisible", callback: (t: string) => done(t), "error-callback": () => done(undefined) });
    } catch {
      done(undefined);
    }
    setTimeout(() => done(undefined), 5000);
  });
}
