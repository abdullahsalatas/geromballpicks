import "server-only";
import { z } from "zod";

/**
 * Server environment, validated once. Everything is optional so the storefront builds and runs
 * without secrets; features that need a secret degrade safely (admin disabled, cron locked,
 * Turnstile unverified → shadow weight, file store instead of Postgres).
 */
const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
  DATABASE_URL: z.string().optional().transform((v) => (v ? v : undefined)),
  HASH_SALT: z.string().optional().transform((v) => (v ? v : undefined)),
  /** Dev/self-host editor password. Ignored whenever Supabase Auth is configured. ADMIN_PASSWORD is an alias. */
  ADMIN_TOKEN: z.string().optional().transform((v) => (v && v.length >= 16 ? v : undefined)),
  ADMIN_PASSWORD: z.string().optional().transform((v) => (v && v.length >= 16 ? v : undefined)),
  /** Supabase project (Auth + PostgREST). URL + anon key = real admin auth; URL + service role = Postgres persistence. */
  NEXT_PUBLIC_SUPABASE_URL: z.string().optional().transform((v) => (v ? v : undefined)).pipe(z.url().optional()),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional().transform((v) => (v ? v : undefined)),
  /** Server-only. Never prefix with NEXT_PUBLIC_, never send to the browser. */
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().transform((v) => (v ? v : undefined)),
  /** Comma-separated editor emails allowed into /admin when Supabase Auth is on. Empty = nobody. */
  ADMIN_EMAIL_ALLOWLIST: z.string().optional().transform((v) => (v ? v : undefined)),
  ADMIN_COOKIE_SECRET: z.string().optional().transform((v) => (v && v.length >= 32 ? v : undefined)),
  CRON_SECRET: z.string().optional().transform((v) => (v && v.length >= 16 ? v : undefined)),
  TURNSTILE_SECRET_KEY: z.string().optional().transform((v) => (v ? v : undefined)),
  TELEGRAM_BOT_TOKEN: z.string().optional().transform((v) => (v ? v : undefined)),
  TELEGRAM_CHAT_ID: z.string().optional().transform((v) => (v ? v : undefined)),
  /** setWebhook secret_token for /api/webhooks/telegram-intake. Unset in production = webhook returns 503. */
  TELEGRAM_INTAKE_SECRET: z.string().optional().transform((v) => (v ? v : undefined)),
  /** Comma-separated numeric Telegram user ids allowed to drop Talent Picks. Empty = nobody. */
  TELEGRAM_ALLOWED_USER_IDS: z.string().optional().transform((v) => (v ? v : undefined)),
  DATA_DIR: z.string().optional().transform((v) => (v ? v : undefined)),
});

export type Env = z.infer<typeof schema>;

let cached: Env | null = null;

export function env(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(`Invalid environment: ${parsed.error.issues.map((i) => i.path.join(".")).join(", ")}`);
  }
  cached = parsed.data;
  return cached;
}

/** Hash salt: required in production for stable, private session/voter hashes. */
export function hashSalt(): string {
  const e = env();
  if (e.HASH_SALT) return e.HASH_SALT;
  // Dev fallback only. In production without HASH_SALT we still run but log once.
  if (e.NODE_ENV === "production" && !warned) {
    warned = true;
    console.warn(JSON.stringify({ level: "warn", msg: "HASH_SALT not set; using ephemeral salt" }));
  }
  return ephemeralSalt;
}
let warned = false;
const ephemeralSalt = `dev-${Math.random().toString(36).slice(2)}-${Date.now()}`;
