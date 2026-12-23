import { revalidatePath } from "next/cache";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { getLiveProductBySlug } from "@/domains/catalog/repository";
import { CATEGORY_SLUGS } from "@/domains/catalog/types";
import { evaluateDecision } from "@/domains/taste-gate/queue";
import { getCandidate, getQueue } from "@/domains/taste-gate/service";
import { getAdminSession, isAdminRequest } from "@/lib/admin-auth";
import { ulid } from "@/lib/crypto";
import { isSameOrigin, json, problem, readJson } from "@/lib/http";
import { log } from "@/lib/log";
import { store, QUEUE_ACTIONS } from "@/lib/store";

export const dynamic = "force-dynamic";

const schema = z.object({
  candidateId: z.string().regex(/^[a-z0-9-]+$/).max(96),
  action: z.enum(QUEUE_ACTIONS),
  displaceSlug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(96).optional(),
  note: z.string().trim().max(1000).optional(),
  edits: z
    .object({
      name: z.string().trim().min(2).max(120).optional(),
      priceIdr: z.number().int().positive().max(100_000_000).optional(),
      category: z.enum(CATEGORY_SLUGS).optional(),
      vouch: z.string().trim().min(10).max(200).optional(),
    })
    .optional(),
});

export async function GET(req: NextRequest) {
  if (!(await isAdminRequest(req))) return problem(401, "Perlu login editor");
  return json({ ok: true, items: await getQueue() });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session.ok) return problem(401, "Perlu login editor");
  if (!isSameOrigin(req) && !req.headers.get("authorization")) return problem(403, "Origin tidak diizinkan");
  const body = await readJson(req, schema);
  if (!body.ok) return body.response;
  const { candidateId, action, displaceSlug, note, edits } = body.data;

  const candidate = await getCandidate(candidateId);
  if (!candidate) return problem(404, "Kandidat tidak ditemukan");
  const view = (await getQueue()).find((q) => q.id === candidateId);
  if (!view) return problem(404, "Kandidat tidak ditemukan");
  if (action === "edit" && !edits) return problem(422, "Tidak ada perubahan untuk disimpan");

  const displaced = displaceSlug ? await getLiveProductBySlug(displaceSlug) : null;
  if (displaceSlug && !displaced) return problem(422, "Barang yang digantikan tidak ditemukan");

  const check = evaluateDecision({
    action,
    origin: candidate.origin,
    mix: view.mix,
    displaced: displaced ?? null,
    verdict: view.verdict,
    regretRatioExceeded: view.regretExceeded,
    note,
  });
  if (!check.allowed) return json({ ok: false, error: check.reason, projected: check.projected }, { status: 409 });

  const decision = {
    id: ulid(),
    candidateId,
    action,
    displaceSlug: action === "displace" ? displaceSlug : undefined,
    note: note || undefined,
    edits,
    editor: session.editor,
    at: new Date().toISOString(),
  };
  try {
    await store().appendDecision(decision, candidate);
  } catch (err) {
    log("error", "queue.decision_failed", { error: (err as Error).message });
    return problem(500, "Keputusan gagal disimpan");
  }
  log("info", "queue.decision", { candidateId, action, displaceSlug });
  revalidatePath("/admin/queue");
  if (action === "approve" || action === "displace") {
    // The publish ledger changed: purge every ISR page under the root layout (/, /c, /p, /talent,
    // /ep and the header search index) so the storefront reflects the decision on the next request.
    revalidatePath("/", "layout");
  }
  return json({ ok: true, decision, warnings: check.warnings, projected: check.projected });
}
