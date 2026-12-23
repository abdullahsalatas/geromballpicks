/**
 * Pure decision layer for POST /api/webhooks/telegram-intake: Telegram update in, outcome out.
 * The route handler only does auth, IO and the HTTP response; everything here is unit-tested.
 */
import { formatRupiah } from "@/lib/utils";
import { buildTalentCandidate, evaluateTalentPick, findDuplicateTalentPick, type IntakeDrop } from "./drop";
import type { StagingCandidate } from "@/domains/taste-gate/staging";
import { DROP_TEMPLATE, HELP_TEXT, isCommand, parseShootDayDrop, replyTo, type TalentRefLite, type TelegramReply, type TelegramUpdate } from "./telegram";

export type TelegramOutcome =
  | { kind: "ignore"; reason: "no_message" | "bot_sender" | "no_text" }
  | { kind: "reply"; reply: TelegramReply; reason: "unauthorized" | "help" | "parse_error" }
  | {
      kind: "save";
      drop: IntakeDrop;
      warnings: string[];
      userId: number;
      updateId: number;
      hadPhoto: boolean;
      message: { chat: { id: number }; message_id: number };
    };

const CATEGORY_LABEL: Record<IntakeDrop["category"], string> = {
  wellness: "Wellness",
  sleeping: "Sleeping",
  fashion: "Fashion",
  "electronics-gadgets": "Electronics & Gadgets",
};

export function routeTelegramUpdate(update: TelegramUpdate, ctx: { allowedUserIds: ReadonlySet<number>; talents: readonly TalentRefLite[] }): TelegramOutcome {
  const message = update.message;
  if (!message) return { kind: "ignore", reason: "no_message" };
  const from = message.from;
  if (!from || from.is_bot) return { kind: "ignore", reason: "bot_sender" };

  if (!ctx.allowedUserIds.has(from.id)) {
    // Only the sender's own numeric id is echoed (needed once for TELEGRAM_ALLOWED_USER_IDS). No queue data.
    return {
      kind: "reply",
      reason: "unauthorized",
      reply: replyTo(message, `Akun ini belum terdaftar untuk intake Talent Pick. Kirim ID ini ke admin GEROMBALL Picks: ${from.id}`),
    };
  }

  const text = message.text ?? message.caption ?? "";
  if (!text.trim()) {
    return message.photo?.length
      ? { kind: "reply", reason: "help", reply: replyTo(message, `Fotonya sudah diterima, tapi detailnya belum ada. Kirim ulang foto dengan caption:\n\n${DROP_TEMPLATE}`) }
      : { kind: "ignore", reason: "no_text" };
  }
  if (isCommand(text, "start") || isCommand(text, "help")) return { kind: "reply", reason: "help", reply: replyTo(message, HELP_TEXT) };

  const parsed = parseShootDayDrop(text, ctx.talents);
  if (!parsed.ok) {
    const body =
      parsed.recognized === 0
        ? HELP_TEXT
        : `Pick belum tersimpan. Tolong lengkapi:\n${parsed.errors.map((e) => `- ${e}`).join("\n")}\n\nFormat:\n${DROP_TEMPLATE}`;
    return { kind: "reply", reason: "parse_error", reply: replyTo(message, body) };
  }
  return { kind: "save", drop: parsed.drop, warnings: parsed.warnings, userId: from.id, updateId: update.update_id, hadPhoto: Boolean(message.photo?.length), message };
}

export interface ApplyResult {
  candidate: StagingCandidate;
  duplicate: boolean;
}

/** Read-modify-write body shared by the webhook and /api/admin/intake. Returns null items when nothing changes. */
export function applyTalentDrop(
  items: StagingCandidate[],
  drop: IntakeDrop,
  ctx: { channel: "telegram_intake" | "admin_intake"; now: Date; talentName: string; telegramUpdateId?: number; submittedBy?: string; reservedIds?: ReadonlySet<string> },
): { items: StagingCandidate[] | null; result: ApplyResult } {
  const dup = findDuplicateTalentPick(items, drop, ctx.telegramUpdateId);
  if (dup) return { items: null, result: { candidate: dup, duplicate: true } };
  const takenIds = new Set([...items.map((i) => i.id), ...(ctx.reservedIds ?? [])]);
  const candidate = buildTalentCandidate(drop, { channel: ctx.channel, now: ctx.now, talentName: ctx.talentName, takenIds, telegramUpdateId: ctx.telegramUpdateId, submittedBy: ctx.submittedBy });
  return { items: [...items, candidate], result: { candidate, duplicate: false } };
}

export function savedReplyText(r: ApplyResult, talentName: string, extra: { warnings: string[]; hadPhoto: boolean }): string {
  const c = r.candidate;
  if (r.duplicate) return `Sudah ada di antrean: ${talentName}, ${c.name}. Tidak dicatat dua kali.`;
  const checks = evaluateTalentPick({ talent: c.talent, suggestedVouch: c.suggestedVouch, episode: c.episode, skipIf: c.skipIf, routes: c.routes });
  const lines = [
    "Talent Pick masuk antrean review.",
    "",
    `${talentName}: ${c.name}`,
    `${CATEGORY_LABEL[c.category]}, ${formatRupiah(c.priceIdr)}`,
    `"${c.suggestedVouch}"`,
  ];
  if (checks.missing.length) lines.push("", `Belum lengkap: ${checks.missing.join(", ")}. Bisa dilengkapi editor di /admin/queue.`);
  if (extra.hadPhoto) lines.push("", "Foto diterima. Editor pasang foto produk resmi saat review.");
  for (const w of extra.warnings) lines.push(w);
  lines.push("", "Belum tayang. Editor approve dulu di /admin/queue.");
  return lines.join("\n");
}
