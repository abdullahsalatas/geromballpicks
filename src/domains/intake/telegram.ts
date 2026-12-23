/**
 * Telegram Shoot-Day intake: webhook auth helpers, update schema, Basya's drop parser and the
 * Indonesian reply text. Pure apart from node:crypto (constant-time compare).
 *
 * Drop format (text message or photo caption, one field per line, `:` or `=` separator):
 *
 *   /pick
 *   Talent: Ole
 *   Produk: Hydro Flask 32oz Wide Mouth
 *   Brand: Hydro Flask            (opsional)
 *   Kategori: Wellness
 *   Harga: 749rb                  (749000 / Rp749.000 / 1,2jt)
 *   Episode: Pojok Debat #412 12:34
 *   Quote: Dipake tiap latihan, es batunya masih ada sampai sore.
 *   Skip kalau: kamu cari botol yang ringan buat lari   (opsional)
 *   Link: https://shopee.co.id/...                      (opsional)
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { CategorySlug, TalentSlug } from "@/domains/catalog/types";
import { IntakeDropSchema, parseRupiah, type IntakeDrop } from "./drop";

export { parseRupiah };

/* ---------- Auth ---------- */
/** Constant-time compare of the X-Telegram-Bot-Api-Secret-Token header (digests equalise length). */
export function verifyTelegramSecret(header: string | null | undefined, secret: string | undefined): boolean {
  if (!secret || !header) return false;
  const a = createHash("sha256").update(header, "utf8").digest();
  const b = createHash("sha256").update(secret, "utf8").digest();
  return timingSafeEqual(a, b) && header.length === secret.length;
}

/** Telegram's own rule for setWebhook secret_token: 1–256 chars of A-Z a-z 0-9 _ -. We require ≥32. */
export const TELEGRAM_SECRET_PATTERN = /^[A-Za-z0-9_-]{32,256}$/;

export function parseAllowedUserIds(raw: string | undefined): ReadonlySet<number> {
  const out = new Set<number>();
  for (const part of (raw ?? "").split(/[\s,;]+/)) {
    if (/^\d{1,15}$/.test(part)) out.add(Number(part));
  }
  return out;
}

export type IntakeGate =
  | { ok: true; devOpen: boolean }
  | { ok: false; status: 401 | 503; reason: "misconfigured" | "bad_secret" };

/**
 * Fail-closed webhook gate:
 * - production without a valid TELEGRAM_INTAKE_SECRET → 503 (never accept unauthenticated updates);
 * - secret configured → header must match (401 otherwise);
 * - non-production without a secret → open for local curl testing (`devOpen`), still user-allowlisted.
 */
export function telegramIntakeGate(input: { header: string | null; secret: string | undefined; nodeEnv: string }): IntakeGate {
  if (!input.secret) {
    return input.nodeEnv === "production" ? { ok: false, status: 503, reason: "misconfigured" } : { ok: true, devOpen: true };
  }
  return verifyTelegramSecret(input.header, input.secret) ? { ok: true, devOpen: false } : { ok: false, status: 401, reason: "bad_secret" };
}

/* ---------- Update schema (only the fields we read; everything else is stripped) ---------- */
const UserSchema = z.object({ id: z.number().int(), is_bot: z.boolean().optional(), username: z.string().max(64).optional() });
const MessageSchema = z.object({
  message_id: z.number().int(),
  from: UserSchema.optional(),
  chat: z.object({ id: z.number().int(), type: z.string().max(20) }),
  text: z.string().max(4096).optional(),
  caption: z.string().max(1024).optional(),
  photo: z.array(z.object({ file_id: z.string().max(256) })).max(10).optional(),
});
export const TelegramUpdateSchema = z.object({
  update_id: z.number().int(),
  message: MessageSchema.optional(),
});
export type TelegramUpdate = z.output<typeof TelegramUpdateSchema>;

/* ---------- Parsing helpers ---------- */
const fold = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const CATEGORY_ALIASES: Record<string, CategorySlug> = {
  wellness: "wellness",
  kesehatan: "wellness",
  health: "wellness",
  fitness: "wellness",
  sleeping: "sleeping",
  sleep: "sleeping",
  tidur: "sleeping",
  fashion: "fashion",
  outfit: "fashion",
  pakaian: "fashion",
  baju: "fashion",
  electronics: "electronics-gadgets",
  elektronik: "electronics-gadgets",
  gadget: "electronics-gadgets",
  gadgets: "electronics-gadgets",
  tech: "electronics-gadgets",
};

export function matchCategory(input: string): CategorySlug | null {
  const f = fold(input);
  if (CATEGORY_ALIASES[f]) return CATEGORY_ALIASES[f];
  for (const word of f.split(" ")) if (CATEGORY_ALIASES[word]) return CATEGORY_ALIASES[word];
  return null;
}

export interface TalentRefLite {
  slug: TalentSlug;
  name: string;
  shortName: string;
}

export function matchTalent(input: string, talents: readonly TalentRefLite[]): TalentRefLite | null {
  // "Karim's Pick" / "Karim’s pick" → "karim": drop the possessive before folding strips the apostrophe.
  const f = fold(input.replace(/['’]s\b/gi, "")).replace(/\s+pick$/, "");
  if (!f) return null;
  const exact = talents.find((t) => fold(t.name) === f || fold(t.slug) === f || fold(t.shortName) === f);
  if (exact) return exact;
  const prefix = talents.filter((t) => fold(t.name).startsWith(f) || fold(t.name).split(" ").includes(f));
  return prefix.length === 1 ? prefix[0]! : null;
}

type Field = "talent" | "product" | "brand" | "category" | "price" | "episode" | "quote" | "skipIf" | "storeUrl";
const KEY_ALIASES: Record<string, Field> = {
  talent: "talent",
  nama: "product",
  produk: "product",
  product: "product",
  barang: "product",
  item: "product",
  brand: "brand",
  merek: "brand",
  merk: "brand",
  kategori: "category",
  category: "category",
  cat: "category",
  harga: "price",
  price: "price",
  episode: "episode",
  ep: "episode",
  clip: "episode",
  klip: "episode",
  quote: "quote",
  kutipan: "quote",
  vouch: "quote",
  kata: "quote",
  note: "quote",
  catatan: "quote",
  "skip kalau": "skipIf",
  skip: "skipIf",
  caveat: "skipIf",
  link: "storeUrl",
  url: "storeUrl",
  toko: "storeUrl",
  store: "storeUrl",
};

const SCHEMA_LABEL: Record<string, string> = {
  product: "Produk",
  brand: "Brand",
  priceIdr: "Harga",
  episode: "Episode",
  quote: "Quote",
  skipIf: "Skip kalau",
  storeUrl: "Link",
};

export const DROP_TEMPLATE = [
  "/pick",
  "Talent: Ole",
  "Produk: Hydro Flask 32oz Wide Mouth",
  "Kategori: Wellness",
  "Harga: 749rb",
  "Episode: Pojok Debat #412",
  "Quote: Dipake tiap latihan, es batunya masih ada sampai sore.",
  "Skip kalau: kamu cari botol yang ringan buat lari",
  "Link: https://shopee.co.id/...",
].join("\n");

export type ParseResult =
  | { ok: true; drop: IntakeDrop; warnings: string[] }
  | { ok: false; errors: string[]; recognized: number };

const COMMAND = /^\s*[/#](pick|talentpick|intake)(@\w+)?\b\s*/i;
const LINE = /^\s*[-•*]?\s*([A-Za-z][A-Za-z ]{0,20}?)\s*[:=]\s*(.*)$/;

export function isCommand(text: string, name: "start" | "help"): boolean {
  return new RegExp(`^\\s*/${name}(@\\w+)?\\b`, "i").test(text);
}

/** Parse a shoot-day drop. Unknown lines are ignored; every missing/invalid field is reported at once. */
export function parseShootDayDrop(text: string, talents: readonly TalentRefLite[]): ParseResult {
  const body = text.replace(COMMAND, "").slice(0, 4096);
  const values: Partial<Record<Field, string>> = {};
  const warnings: string[] = [];
  let recognized = 0;

  for (const rawLine of body.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const skip = /^skip\s+kalau\b\s*[:=]?\s*(.+)$/i.exec(line);
    if (skip?.[1]) {
      values.skipIf = skip[1];
      recognized++;
      continue;
    }
    const kv = LINE.exec(line);
    const field = kv ? KEY_ALIASES[fold(kv[1] ?? "")] : undefined;
    if (kv && field) {
      const value = (kv[2] ?? "").trim();
      if (value) {
        values[field] = value;
        recognized++;
      }
      continue;
    }
    if (/^https:\/\/\S+$/i.test(line) && !values.storeUrl) {
      values.storeUrl = line;
      recognized++;
    }
  }

  const errors: string[] = [];
  const talent = values.talent ? matchTalent(values.talent, talents) : null;
  if (!values.talent) errors.push("Talent belum diisi");
  else if (!talent) errors.push(`Talent "${values.talent}" tidak dikenali`);
  if (!values.product) errors.push("Produk belum diisi");
  const category = values.category ? matchCategory(values.category) : null;
  if (!values.category) errors.push("Kategori belum diisi (Wellness, Sleeping, Fashion, Gadgets)");
  else if (!category) errors.push(`Kategori "${values.category}" tidak dikenali (Wellness, Sleeping, Fashion, Gadgets)`);
  const priceIdr = values.price ? parseRupiah(values.price) : null;
  if (!values.price) errors.push("Harga belum diisi");
  else if (priceIdr === null) errors.push(`Harga "${values.price}" tidak terbaca, contoh: 749rb atau 749.000`);
  if (!values.quote) errors.push("Quote 1 kalimat belum diisi");

  let storeUrl = values.storeUrl?.replace(/[)>.,]+$/, "");
  if (storeUrl && !/^https:\/\//i.test(storeUrl)) {
    warnings.push("Link diabaikan: harus diawali https://");
    storeUrl = undefined;
  }

  if (errors.length > 0) return { ok: false, errors, recognized };

  const skipIf = values.skipIf?.replace(/^kalau\s+/i, "");
  const parsed = IntakeDropSchema.safeParse({
    talent: talent!.slug,
    product: values.product,
    brand: values.brand,
    category,
    priceIdr,
    episode: values.episode,
    quote: values.quote?.replace(/^["“]|["”]$/g, ""),
    skipIf,
    storeUrl,
  });
  if (!parsed.success) {
    return {
      ok: false,
      recognized,
      errors: parsed.error.issues.map((i) => `${SCHEMA_LABEL[String(i.path[0])] ?? String(i.path[0])}: ${i.message}`),
    };
  }
  return { ok: true, drop: parsed.data, warnings };
}

/* ---------- Webhook reply (sent as the HTTP response body: no outbound call, no token use) ---------- */
export interface TelegramReply {
  method: "sendMessage";
  chat_id: number;
  text: string;
  reply_to_message_id?: number;
  disable_web_page_preview: true;
}

export function replyTo(message: { chat: { id: number }; message_id: number }, text: string): TelegramReply {
  return { method: "sendMessage", chat_id: message.chat.id, reply_to_message_id: message.message_id, text: text.slice(0, 3900), disable_web_page_preview: true };
}

export const HELP_TEXT = `Kirim Talent Pick dengan format ini (satu baris per isian):\n\n${DROP_TEMPLATE}\n\nBrand, Skip kalau, dan Link boleh dikosongkan. Semua pick masuk antrean review dulu, tidak langsung tayang.`;
