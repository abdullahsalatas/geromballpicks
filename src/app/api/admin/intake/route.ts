import { revalidatePath } from "next/cache";
import type { NextRequest } from "next/server";
import { queueCandidates } from "@/data/queue-candidates";
import { getTalent } from "@/domains/catalog/repository";
import { evaluateTalentPick, IntakeDropSchema } from "@/domains/intake/drop";
import { applyTalentDrop } from "@/domains/intake/telegram-intake";
import { isAdminRequest } from "@/lib/admin-auth";
import { isSameOrigin, json, problem, readJson } from "@/lib/http";
import { log } from "@/lib/log";
import { rateLimit } from "@/lib/rate-limit";
import { stagingStore } from "@/domains/taste-gate/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** /admin/intake form: same editor gate as /api/admin/queue (Supabase Auth + allowlist, or the dev password). Writes to the staging store (Supabase or .data file). Never publishes. */
export async function POST(req: NextRequest) {
  if (!(await isAdminRequest(req))) return problem(401, "Perlu login editor");
  if (!isSameOrigin(req) && !req.headers.get("authorization")) return problem(403, "Origin tidak diizinkan");
  const limit = rateLimit("admin-intake", 60, 60_000);
  if (!limit.ok) return problem(429, "Terlalu cepat", { "Retry-After": String(limit.retryAfterSec) });

  const body = await readJson(req, IntakeDropSchema);
  if (!body.ok) return body.response;
  const drop = body.data;
  const talent = getTalent(drop.talent);
  if (!talent) return problem(422, "Talent tidak dikenali");

  try {
    const { candidate, duplicate } = await stagingStore().mutate((items) =>
      applyTalentDrop(items, drop, { channel: "admin_intake", now: new Date(), talentName: talent.name, submittedBy: "admin", reservedIds: new Set(queueCandidates.map((c) => c.id)) }),
    );
    log("info", "intake.admin.saved", { id: candidate.id, duplicate, talent: drop.talent });
    revalidatePath("/admin/queue");
    const checks = evaluateTalentPick({ talent: candidate.talent, suggestedVouch: candidate.suggestedVouch, episode: candidate.episode, skipIf: candidate.skipIf, routes: candidate.routes });
    return json({ ok: true, duplicate, id: candidate.id, status: candidate.status, missing: checks.missing }, { status: duplicate ? 200 : 201 });
  } catch (err) {
    log("error", "intake.admin.write_failed", { error: (err as Error).message });
    return problem(503, "Penyimpanan antrean tidak tersedia di server ini");
  }
}
