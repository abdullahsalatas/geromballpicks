import { describe, expect, it } from "vitest";
import type { AffiliateRoute } from "@/domains/catalog/types";
import { buildDestination, isAllowedDestination } from "./redirect";

const route = (url: string, network: AffiliateRoute["network"] = "shopee_xtra"): AffiliateRoute => ({ network, label: "x", url, rate: 0.05, health: "healthy" });

describe("redirect allowlist", () => {
  it("accepts allowlisted https hosts only", () => {
    expect(isAllowedDestination("https://shopee.co.id/search?keyword=x")).toBe(true);
    expect(isAllowedDestination("http://shopee.co.id/")).toBe(false);
    expect(isAllowedDestination("https://shopee.co.id.evil.com/")).toBe(false);
    expect(isAllowedDestination("https://evil.com/?u=https://shopee.co.id")).toBe(false);
    expect(isAllowedDestination("https://user:pass@shopee.co.id/")).toBe(false);
    expect(isAllowedDestination("javascript:alert(1)")).toBe(false);
    expect(isAllowedDestination("//shopee.co.id")).toBe(false);
  });

  it("injects SubIDs and click id", () => {
    const u = buildDestination(route("https://shopee.co.id/search?keyword=a"), { clickId: "01ABC", ref: "ole-alatas", src: "pojok-debat-412" });
    expect(u.searchParams.get("sub_id1")).toBe("geromball");
    expect(u.searchParams.get("sub_id2")).toBe("ole-alatas-pojok-debat-412");
    expect(u.searchParams.get("sub_id3")).toBe("01ABC");
    expect(u.searchParams.get("keyword")).toBe("a");
  });

  it("throws for non-allowlisted stored destinations", () => {
    expect(() => buildDestination(route("https://evil.example/"), { clickId: "x" })).toThrow();
  });
});
