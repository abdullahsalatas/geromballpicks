import { describe, expect, it } from "vitest";
import { classifyResponse } from "./link-health";

describe("link health classifier", () => {
  it("marks 404/410 dead", () => expect(classifyResponse(404, "", "tokopedia").health).toBe("dead"));
  it("detects stock-outs", () => expect(classifyResponse(200, "<div>Stok habis</div>", "shopee_xtra").health).toBe("oos"));
  it("treats bot walls as inconclusive, not dead", () => {
    const r = classifyResponse(403, "", "shopee_xtra");
    expect(r.health).toBe("healthy");
    expect(r.conclusive).toBe(false);
  });
});
