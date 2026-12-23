import "server-only";
import { env } from "@/lib/env";
import { log } from "@/lib/log";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { resolveStagingBackend } from "@/lib/supabase/config";
import { SupabaseStagingRepo, supabaseStagingPort, type StagingRepo } from "@/lib/supabase/staging-repo";
import { mutateLiveCandidates, readLiveCandidates } from "@/lib/store/staging-file";

/**
 * Unified staging persistence for /admin/queue, /api/admin/queue, /admin/intake, /api/admin/intake
 * and /api/webhooks/telegram-intake (scripts/ingest-treg.mjs makes the same choice).
 *
 *   NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY set → Supabase Postgres `staging_candidates`
 *   otherwise                                                 → `.data/queue-candidates.json`
 *
 * Nothing in either backend is published; an editor Approve/Displace is still required.
 */
const fileRepo: StagingRepo = {
  backend: "file",
  list: readLiveCandidates,
  mutate: mutateLiveCandidates,
};

const g = globalThis as unknown as { __gpStaging?: StagingRepo };

export function stagingStore(): StagingRepo {
  if (g.__gpStaging) return g.__gpStaging;
  const repo: StagingRepo =
    resolveStagingBackend(env()) === "supabase"
      ? new SupabaseStagingRepo(supabaseStagingPort(createSupabaseAdminClient()), (dropped) =>
          log("warn", "staging.dropped_rows", { count: dropped.length, first: dropped[0] }),
        )
      : fileRepo;
  g.__gpStaging = repo;
  return repo;
}
