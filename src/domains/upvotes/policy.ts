/**
 * Zero-login upvote anti-gaming policy (ARCHITECTURE.md §8.2). Pure so it can be unit-tested.
 * The API always answers 200 and the client counter always increments — quarantine is silent.
 */
export const SUBNET_LIMIT_PER_HOUR = 10;
export const BURST_WINDOW_MS = 5 * 60_000;
export const BURST_FRESH_LIMIT = 25;
export const ENGAGED_WEIGHT = 1;
export const COLD_WEIGHT = 0.25;

export interface UpvoteSignals {
  /** null = Turnstile not configured (dev); false = configured and failed. */
  turnstileOk: boolean | null;
  engaged: boolean;
  /** Fresh (non-engaged) upvotes for this product in the burst window, before this one. */
  recentFreshForProduct: number;
  /** Upvotes from the same /24 or /48 in the last hour, before this one. */
  subnetLastHour: number;
}

export interface UpvoteDecision {
  weight: number;
  quarantined: boolean;
  reasons: string[];
}

export function decideUpvote(s: UpvoteSignals): UpvoteDecision {
  const reasons: string[] = [];
  if (s.turnstileOk === false) reasons.push("turnstile_failed");
  if (s.subnetLastHour >= SUBNET_LIMIT_PER_HOUR) reasons.push("subnet_velocity");
  if (!s.engaged && s.recentFreshForProduct >= BURST_FRESH_LIMIT) reasons.push("burst_quarantine");
  const quarantined = reasons.length > 0;
  return { quarantined, reasons, weight: quarantined ? 0 : s.engaged ? ENGAGED_WEIGHT : COLD_WEIGHT };
}
