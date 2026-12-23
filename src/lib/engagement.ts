import "server-only";
import { hmac, safeEqual } from "@/lib/crypto";
import { hashSalt } from "@/lib/env";

/** Signed "engaged session" cookie: set after a detail view / filter use; read by /api/upvotes. */
export const ENGAGED_COOKIE = "gp_eng";
const TTL_MS = 30 * 86_400_000;

export function issueEngagedCookie(now = Date.now()) {
  const exp = now + TTL_MS;
  return { value: `${exp}.${hmac(hashSalt(), `eng|${exp}`)}`, maxAge: TTL_MS / 1000 };
}

export function isEngaged(value: string | undefined, now = Date.now()): boolean {
  if (!value) return false;
  const [expRaw, sig] = value.split(".");
  const exp = Number(expRaw);
  return Boolean(sig) && Number.isFinite(exp) && exp > now && safeEqual(sig!, hmac(hashSalt(), `eng|${exp}`));
}
