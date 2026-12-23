import "server-only";
import { getLiveProductBySlug } from "@/domains/catalog/repository";
import { hmac } from "@/lib/crypto";
import { env, hashSalt } from "@/lib/env";
import { log } from "@/lib/log";
import { store } from "@/lib/store";
import { BURST_WINDOW_MS, decideUpvote } from "./policy";

export interface UpvoteInput {
  productSlug: string;
  deviceId: string;
  ipPrefix: string;
  engaged: boolean;
  turnstileToken?: string;
  remoteIp: string;
}

async function verifyTurnstile(token: string | undefined, remoteIp: string): Promise<boolean | null> {
  const secret = env().TURNSTILE_SECRET_KEY;
  if (!secret) return null;
  if (!token) return false;
  try {
    const body = new URLSearchParams({ secret, response: token, remoteip: remoteIp });
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(4000),
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch (err) {
    log("warn", "upvote.turnstile_unreachable", { error: (err as Error).message });
    return false;
  }
}

/** Records an upvote. Never reveals quarantine to the caller. */
export async function recordUpvote(input: UpvoteInput): Promise<{ known: boolean }> {
  if (!(await getLiveProductBySlug(input.productSlug))) return { known: false };
  const salt = hashSalt();
  const voterHash = hmac(salt, `voter|${input.deviceId}|${input.ipPrefix}|${input.productSlug}`);
  const subnetHash = hmac(salt, `subnet|${input.ipPrefix}`);
  const s = store();

  const [turnstileOk, recentFreshForProduct, subnetLastHour] = await Promise.all([
    verifyTurnstile(input.turnstileToken, input.remoteIp),
    s.countUpvotesSince({ productSlug: input.productSlug, freshOnly: true }, BURST_WINDOW_MS),
    s.countUpvotesSince({ subnetHash }, 3_600_000),
  ]);

  const decision = decideUpvote({ turnstileOk, engaged: input.engaged, recentFreshForProduct, subnetLastHour });
  const { inserted } = await s.insertUpvote({
    productSlug: input.productSlug,
    voterHash,
    subnetHash,
    turnstileOk: turnstileOk === true,
    weight: decision.weight,
    quarantined: decision.quarantined,
    engaged: input.engaged,
    at: new Date().toISOString(),
  });
  if (decision.quarantined) log("info", "upvote.shadow_quarantined", { product: input.productSlug, reasons: decision.reasons });
  if (!inserted) log("info", "upvote.duplicate", { product: input.productSlug });
  return { known: true };
}
