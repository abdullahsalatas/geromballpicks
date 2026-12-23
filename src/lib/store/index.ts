import "server-only";
import path from "node:path";
import { env } from "@/lib/env";
import { FileStore } from "./file-store";
import { PostgresStore } from "./postgres-store";
import { SupabaseStore } from "./supabase-store";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { resolveStoreKind } from "@/lib/supabase/config";
import type { Store } from "./types";

export * from "./types";

const globalForStore = globalThis as unknown as { __gpStore?: Store };

/**
 * Single store per process (decision table in src/lib/supabase/config.ts):
 * Supabase (URL + service role, HTTP, serverless-safe) → Postgres (DATABASE_URL) → NDJSON files.
 */
export function store(): Store {
  if (globalForStore.__gpStore) return globalForStore.__gpStore;
  const e = env();
  const kind = resolveStoreKind(e);
  const s: Store =
    kind === "supabase"
      ? new SupabaseStore(createSupabaseAdminClient())
      : kind === "postgres" && e.DATABASE_URL
        ? new PostgresStore(e.DATABASE_URL)
        : new FileStore(e.DATA_DIR ?? path.join(process.cwd(), ".data"));
  globalForStore.__gpStore = s;
  return s;
}
