import { describe, expect, it } from "vitest";
import { isLikelyBot, jakartaDay, parseAttribution, refererHost } from "./attribution";

describe("attribution", () => {
  it("keeps clean tokens and drops hostile values", () => {
    const a = parseAttribution(new URLSearchParams("ref=Ole-Alatas&src=pojok-debat-412&cat=wellness&clip=<script>"));
    expect(a).toEqual({ ref: "ole-alatas", src: "pojok-debat-412", cat: "wellness", clip: undefined });
  });

  it("drops over-long values", () => {
    expect(parseAttribution(new URLSearchParams(`src=${"a".repeat(80)}`)).src).toBeUndefined();
  });

  it("flags bots and headless clients", () => {
    expect(isLikelyBot("Googlebot/2.1")).toBe(true);
    expect(isLikelyBot("curl/8.0")).toBe(true);
    expect(isLikelyBot(null)).toBe(true);
    const headers = { get: (n: string) => (n === "accept-language" ? "id-ID" : null) };
    expect(isLikelyBot("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1", headers)).toBe(false);
  });

  it("rotates the day at Jakarta midnight", () => {
    expect(jakartaDay(new Date("2026-12-22T17:30:00Z"))).toBe("2026-12-23");
    expect(jakartaDay(new Date("2026-12-22T16:30:00Z"))).toBe("2026-12-22");
  });

  it("keeps only the referer host", () => {
    expect(refererHost("https://www.tiktok.com/@geromball/video/1?x=y")).toBe("www.tiktok.com");
    expect(refererHost("not a url")).toBeUndefined();
  });
});
