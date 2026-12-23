import { describe, expect, it } from "vitest";
import { talents as catalogTalents } from "@/data/catalog";
import type { StagingCandidate } from "@/domains/taste-gate/staging";
import { evaluateTalentPick } from "./drop";
import { matchCategory, matchTalent, parseAllowedUserIds, parseRupiah, parseShootDayDrop, telegramIntakeGate, TelegramUpdateSchema, verifyTelegramSecret } from "./telegram";
import { applyTalentDrop, routeTelegramUpdate, savedReplyText } from "./telegram-intake";

const talents = catalogTalents.map((t) => ({ slug: t.slug, name: t.name, shortName: t.shortName }));
const SECRET = "s3cr3t_TOKEN-abcdefghijklmnopqrstuvwxyz012345";

const DROP = [
  "/pick",
  "Talent: Ole",
  "Produk: Stanley Quencher 40oz",
  "Brand: Stanley",
  "Kategori: Wellness",
  "Harga: Rp 749.000",
  "Episode: Pojok Debat #412",
  "Quote: Dipake tiap latihan, es batunya masih ada sampai sore.",
  "Skip kalau: kamu cari botol yang ringan buat lari",
  "Link: https://shopee.co.id/stanley-quencher-40oz",
].join("\n");

const update = (text: string | undefined, fromId = 111, extra: Record<string, unknown> = {}) =>
  TelegramUpdateSchema.parse({ update_id: 9001, message: { message_id: 5, from: { id: fromId, is_bot: false }, chat: { id: fromId, type: "private" }, text, ...extra } });

describe("Telegram intake auth", () => {
  it("verifies the secret header in constant time and rejects near misses", () => {
    expect(verifyTelegramSecret(SECRET, SECRET)).toBe(true);
    expect(verifyTelegramSecret(`${SECRET}x`, SECRET)).toBe(false);
    expect(verifyTelegramSecret(SECRET.slice(0, -1), SECRET)).toBe(false);
    expect(verifyTelegramSecret(SECRET.replace(/.$/, "Z"), SECRET)).toBe(false);
    expect(verifyTelegramSecret(null, SECRET)).toBe(false);
    expect(verifyTelegramSecret("", SECRET)).toBe(false);
    expect(verifyTelegramSecret(SECRET, undefined)).toBe(false);
  });

  it("fails closed in production when the secret is unset", () => {
    expect(telegramIntakeGate({ header: SECRET, secret: undefined, nodeEnv: "production" })).toEqual({ ok: false, status: 503, reason: "misconfigured" });
    expect(telegramIntakeGate({ header: null, secret: undefined, nodeEnv: "development" })).toEqual({ ok: true, devOpen: true });
    expect(telegramIntakeGate({ header: "wrong", secret: SECRET, nodeEnv: "production" })).toEqual({ ok: false, status: 401, reason: "bad_secret" });
    expect(telegramIntakeGate({ header: null, secret: SECRET, nodeEnv: "development" })).toEqual({ ok: false, status: 401, reason: "bad_secret" });
    expect(telegramIntakeGate({ header: SECRET, secret: SECRET, nodeEnv: "production" })).toEqual({ ok: true, devOpen: false });
  });

  it("parses the user allowlist strictly (numeric ids only)", () => {
    expect([...parseAllowedUserIds("123, 456;789 abc -1 1e5")]).toEqual([123, 456, 789]);
    expect(parseAllowedUserIds(undefined).size).toBe(0);
    expect(parseAllowedUserIds("").size).toBe(0);
  });
});

describe("shoot-day drop parser", () => {
  it("reads Rupiah shorthand", () => {
    expect(parseRupiah("749rb")).toBe(749_000);
    expect(parseRupiah("749k")).toBe(749_000);
    expect(parseRupiah("Rp 749.000")).toBe(749_000);
    expect(parseRupiah("Rp749,000")).toBe(749_000);
    expect(parseRupiah("1,2jt")).toBe(1_200_000);
    expect(parseRupiah("1.5 juta")).toBe(1_500_000);
    expect(parseRupiah("2 jt")).toBe(2_000_000);
    expect(parseRupiah("gratis")).toBeNull();
    expect(parseRupiah("500")).toBeNull();
    expect(parseRupiah("200jt")).toBeNull();
  });

  it("matches talents and categories by everyday names", () => {
    expect(matchTalent("Ole", talents)?.slug).toBe("ole-alatas");
    expect(matchTalent("bang gundo", talents)?.slug).toBe("bang-gundo");
    expect(matchTalent("Karim's pick", talents)?.slug).toBe("karim-nasar");
    expect(matchTalent("Messi", talents)).toBeNull();
    expect(matchCategory("Gadget")).toBe("electronics-gadgets");
    expect(matchCategory("tidur")).toBe("sleeping");
    expect(matchCategory("dapur")).toBeNull();
  });

  it("parses Basya's full drop format", () => {
    const res = parseShootDayDrop(DROP, talents);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.drop).toEqual({
      talent: "ole-alatas",
      product: "Stanley Quencher 40oz",
      brand: "Stanley",
      category: "wellness",
      priceIdr: 749_000,
      episode: "Pojok Debat #412",
      quote: "Dipake tiap latihan, es batunya masih ada sampai sore.",
      skipIf: "kamu cari botol yang ringan buat lari",
      storeUrl: "https://shopee.co.id/stanley-quencher-40oz",
    });
  });

  it("reports every missing field at once", () => {
    const res = parseShootDayDrop("/pick\nTalent: Ole\nHarga: murah", talents);
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.errors).toEqual(
      expect.arrayContaining(["Produk belum diisi", expect.stringMatching(/^Kategori belum diisi/), expect.stringMatching(/^Harga "murah" tidak terbaca/), "Quote 1 kalimat belum diisi"]),
    );
  });

  it("drops non-https links with a warning instead of storing them", () => {
    const res = parseShootDayDrop(DROP.replace("https://shopee", "http://shopee"), talents);
    expect(res.ok && res.drop.storeUrl).toBeUndefined();
    expect(res.ok && res.warnings[0]).toMatch(/https/);
  });
});

describe("webhook update routing", () => {
  const allowed = new Set([111]);

  it("ignores bots and updates without a message", () => {
    expect(routeTelegramUpdate(TelegramUpdateSchema.parse({ update_id: 1 }), { allowedUserIds: allowed, talents }).kind).toBe("ignore");
    const bot = TelegramUpdateSchema.parse({ update_id: 2, message: { message_id: 1, from: { id: 111, is_bot: true }, chat: { id: 111, type: "private" }, text: DROP } });
    expect(routeTelegramUpdate(bot, { allowedUserIds: allowed, talents }).kind).toBe("ignore");
  });

  it("refuses senders outside TELEGRAM_ALLOWED_USER_IDS without saving", () => {
    const out = routeTelegramUpdate(update(DROP, 222), { allowedUserIds: allowed, talents });
    expect(out.kind).toBe("reply");
    expect(out.kind === "reply" && out.reason).toBe("unauthorized");
    expect(out.kind === "reply" && out.reply.text).toContain("222");
    expect(routeTelegramUpdate(update(DROP, 111), { allowedUserIds: new Set(), talents }).kind).toBe("reply");
  });

  it("answers /start and unparseable chatter with the template", () => {
    const start = routeTelegramUpdate(update("/start"), { allowedUserIds: allowed, talents });
    expect(start.kind === "reply" && start.reply.text).toContain("Talent: Ole");
    const chatter = routeTelegramUpdate(update("halo bang"), { allowedUserIds: allowed, talents });
    expect(chatter.kind === "reply" && chatter.reason).toBe("parse_error");
  });

  it("reads drops from photo captions", () => {
    const out = routeTelegramUpdate(update(undefined, 111, { caption: DROP, photo: [{ file_id: "abc" }] }), { allowedUserIds: allowed, talents });
    expect(out.kind).toBe("save");
    expect(out.kind === "save" && out.hadPhoto).toBe(true);
  });

  it("saves a valid drop as a ready_for_review Talent Pick and dedupes Telegram retries", () => {
    const out = routeTelegramUpdate(update(DROP), { allowedUserIds: allowed, talents });
    if (out.kind !== "save") throw new Error("expected save");
    const ctx = { channel: "telegram_intake" as const, now: new Date("2026-12-23T02:00:00Z"), talentName: "Ole Alatas", telegramUpdateId: out.updateId, submittedBy: `tg:${out.userId}` };
    const first = applyTalentDrop([], out.drop, ctx);
    expect(first.items).toHaveLength(1);
    const c = first.result.candidate;
    expect(c).toMatchObject({ origin: "talent", talent: "ole-alatas", status: "ready_for_review", sourceChannel: "telegram_intake", category: "wellness", priceIdr: 749_000 });
    expect(c.id).toBe("talent-ole-alatas-stanley-quencher-40oz");
    expect(c.routes[0]?.network).toBe("shopee_standard");
    expect(c.ingest?.submittedBy).toBe("tg:111");

    const retry = applyTalentDrop(first.items!, out.drop, ctx);
    expect(retry.items).toBeNull();
    expect(retry.result.duplicate).toBe(true);
    const again = applyTalentDrop(first.items!, out.drop, { ...ctx, telegramUpdateId: 9999 });
    expect(again.result.duplicate).toBe(true);

    const text = savedReplyText(first.result, "Ole Alatas", { warnings: [], hadPhoto: false });
    expect(text).toContain("masuk antrean review");
    expect(text).toContain("Rp 749.000");
    expect(text).toContain("Belum tayang");
  });

  it("still queues incomplete drops but lists what is missing", () => {
    const minimal = "/pick\nTalent: Basya\nProduk: Kaos Polos\nKategori: fashion\nHarga: 99rb\nQuote: Adem dipake seharian di studio.";
    const out = routeTelegramUpdate(update(minimal), { allowedUserIds: allowed, talents });
    if (out.kind !== "save") throw new Error("expected save");
    const { result } = applyTalentDrop([], out.drop, { channel: "telegram_intake", now: new Date(), talentName: "Basya" });
    expect(result.candidate.status).toBe("ready_for_review");
    expect(savedReplyText(result, "Basya", { warnings: [], hadPhoto: true })).toMatch(/Belum lengkap: Provenance episode \/ clip, Link toko di allowlist, Caveat Skip kalau/);
  });

  it("avoids id collisions with reserved seed ids", () => {
    const out = routeTelegramUpdate(update(DROP), { allowedUserIds: allowed, talents });
    if (out.kind !== "save") throw new Error("expected save");
    const { result } = applyTalentDrop([] as StagingCandidate[], out.drop, {
      channel: "admin_intake",
      now: new Date(),
      talentName: "Ole Alatas",
      reservedIds: new Set(["talent-ole-alatas-stanley-quencher-40oz"]),
    });
    expect(result.candidate.id).toBe("talent-ole-alatas-stanley-quencher-40oz-2");
  });

  it("refuses store links outside the /go allowlist as routes", () => {
    const res = evaluateTalentPick({ talent: "ole-alatas", suggestedVouch: "Dipake tiap hari", routes: [{ url: "https://evil.example/x", label: "Evil" }] });
    expect(res.gates.find((g) => g.key === "route")?.pass).toBe(false);
  });
});
