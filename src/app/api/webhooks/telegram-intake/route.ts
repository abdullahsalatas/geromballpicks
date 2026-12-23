import type { NextRequest } from "next/server";
import { queueCandidates } from "@/data/queue-candidates";
import { getTalents } from "@/domains/catalog/repository";
import { parseAllowedUserIds, replyTo, TELEGRAM_SECRET_PATTERN, telegramIntakeGate, TelegramUpdateSchema } from "@/domains/intake/telegram";
import { applyTalentDrop, routeTelegramUpdate, savedReplyText } from "@/domains/intake/telegram-intake";
import { env } from "@/lib/env";
import { json, problem } from "@/lib/http";
import { log } from "@/lib/log";
import { rateLimit } from "@/lib/rate-limit";
import { stagingStore } from "@/domains/taste-gate/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_UPDATE_BYTES = 64 * 1024;

/**
 * Telegram Shoot-Day Talent Intake (ARCHITECTURE §5.5). Telegram → setWebhook(secret_token) → here.
 * Fail-closed: no valid TELEGRAM_INTAKE_SECRET in production = 503; wrong header = 401; sender not
 * in TELEGRAM_ALLOWED_USER_IDS = no write. The reply is returned as the webhook response body
 * (Bot API "reply in response"), so this route never calls Telegram or touches the bot token.
 * Drops land in the staging store (Supabase staging_candidates, or .data/queue-candidates.json locally)
 * as Talent Picks; retries are idempotent via the unique telegram_update_id. Nothing is published.
 */
export async function POST(req: NextRequest) {
  const e = env();
  const secret = e.TELEGRAM_INTAKE_SECRET;
  if (secret && !TELEGRAM_SECRET_PATTERN.test(secret) && e.NODE_ENV === "production") {
    log("error", "intake.telegram.bad_secret_config");
    return problem(503, "Intake belum dikonfigurasi");
  }
  const gate = telegramIntakeGate({ header: req.headers.get("x-telegram-bot-api-secret-token"), secret, nodeEnv: e.NODE_ENV });
  if (!gate.ok) {
    log("warn", "intake.telegram.rejected", { reason: gate.reason });
    return problem(gate.status, gate.status === 503 ? "Intake belum dikonfigurasi" : "Tidak diizinkan");
  }

  if (!(req.headers.get("content-type") ?? "").includes("application/json")) return problem(415, "Format tidak didukung");
  if (Number(req.headers.get("content-length") ?? "0") > MAX_UPDATE_BYTES) return problem(413, "Data terlalu besar");
  let raw: unknown;
  try {
    const text = await req.text();
    if (text.length > MAX_UPDATE_BYTES) return problem(413, "Data terlalu besar");
    raw = JSON.parse(text);
  } catch {
    return problem(400, "Data tidak valid");
  }
  const parsed = TelegramUpdateSchema.safeParse(raw);
  // Malformed updates are acknowledged (200) so Telegram does not retry them forever.
  if (!parsed.success) {
    log("warn", "intake.telegram.bad_update");
    return json({ ok: true });
  }

  const talents = getTalents().map((t) => ({ slug: t.slug, name: t.name, shortName: t.shortName }));
  const outcome = routeTelegramUpdate(parsed.data, { allowedUserIds: parseAllowedUserIds(e.TELEGRAM_ALLOWED_USER_IDS), talents });

  if (outcome.kind === "ignore") return json({ ok: true });
  if (outcome.kind === "reply") {
    if (outcome.reason === "unauthorized") log("warn", "intake.telegram.unauthorized_user");
    return json(outcome.reply);
  }

  const limit = rateLimit(`tg-intake:${outcome.userId}`, 20, 60_000);
  if (!limit.ok) return json(replyTo(outcome.message, "Terlalu cepat. Tunggu sebentar lalu kirim lagi."));

  const talentName = talents.find((t) => t.slug === outcome.drop.talent)?.name ?? outcome.drop.talent;
  try {
    const result = await stagingStore().mutate((items) =>
      applyTalentDrop(items, outcome.drop, {
        channel: "telegram_intake",
        now: new Date(),
        talentName,
        telegramUpdateId: outcome.updateId,
        submittedBy: `tg:${outcome.userId}`,
        reservedIds: new Set(queueCandidates.map((c) => c.id)),
      }),
    );
    log("info", "intake.telegram.saved", { id: result.candidate.id, duplicate: result.duplicate, talent: outcome.drop.talent });
    return json(replyTo(outcome.message, savedReplyText(result, talentName, { warnings: outcome.warnings, hadPhoto: outcome.hadPhoto })));
  } catch (err) {
    log("error", "intake.telegram.write_failed", { error: (err as Error).message });
    return json(replyTo(outcome.message, "Pick gagal disimpan di server. Coba kirim ulang beberapa menit lagi."));
  }
}
