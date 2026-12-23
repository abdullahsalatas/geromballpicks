import { describe, expect, it } from "vitest";
import { decideUpvote } from "./policy";

const base = { turnstileOk: true, engaged: true, recentFreshForProduct: 0, subnetLastHour: 0 } as const;

describe("upvote policy", () => {
  it("engaged = full weight, cold = 0.25", () => {
    expect(decideUpvote(base).weight).toBe(1);
    expect(decideUpvote({ ...base, engaged: false }).weight).toBe(0.25);
  });
  it("silently quarantines bursts, subnet floods and failed Turnstile", () => {
    expect(decideUpvote({ ...base, engaged: false, recentFreshForProduct: 25 }).quarantined).toBe(true);
    expect(decideUpvote({ ...base, subnetLastHour: 10 }).quarantined).toBe(true);
    expect(decideUpvote({ ...base, turnstileOk: false }).weight).toBe(0);
  });
  it("engaged sessions are not burst-quarantined", () => {
    expect(decideUpvote({ ...base, recentFreshForProduct: 40 }).quarantined).toBe(false);
  });
});
