import { describe, expect, it } from "vitest";
import { formatRupiah, formatRupiahCompact } from "./utils";

describe("formatRupiah", () => {
  it("formats a full storefront price with id-ID separators", () => {
    expect(formatRupiah(649_000)).toBe("Rp 649.000");
    expect(formatRupiah(4_290_000)).toBe("Rp 4.290.000");
  });
});

describe("formatRupiahCompact (rb/jt, matching the tier labels)", () => {
  it("uses rb below one million", () => {
    expect(formatRupiahCompact(100_000)).toBe("Rp 100rb");
    expect(formatRupiahCompact(649_000)).toBe("Rp 649rb");
  });
  it("uses jt from one million, floored to 2 decimals with a comma", () => {
    expect(formatRupiahCompact(1_000_000)).toBe("Rp 1jt");
    expect(formatRupiahCompact(4_299_000)).toBe("Rp 4,29jt");
    expect(formatRupiahCompact(5_000_000)).toBe("Rp 5jt");
  });
  it("floors so the compact price never reads higher than the real one", () => {
    expect(formatRupiahCompact(999_600)).toBe("Rp 999rb");
    expect(formatRupiahCompact(649_900)).toBe("Rp 649rb");
  });
  it("never uses the old K/Jt units", () => {
    for (const n of [99_000, 649_000, 1_500_000]) expect(formatRupiahCompact(n)).not.toMatch(/K|Jt/);
  });
});
