# Deploy: Supabase Postgres + Supabase Auth on Vercel

With Supabase configured, the queue, intake, Telegram drops, upvotes, requests, reports, clicks and link health all persist in Postgres instead of `.data/`. That is what makes them survive serverless hosting (Vercel has no persistent disk). Without Supabase env vars, everything falls back to local `.data/` files, so local dev and tests need no setup.

| Env set | Effect |
| :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` | All server persistence goes to Supabase Postgres over HTTPS (service role, server-only). |
| `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `/admin/*` uses Supabase Auth plus `ADMIN_EMAIL_ALLOWLIST`. `ADMIN_TOKEN` is ignored. |
| Neither, but `ADMIN_TOKEN` / `ADMIN_PASSWORD` | Local password login (dev / self-host only). |
| Neither, and no password | Admin is disabled. Every `/admin` request is refused. |

## 1. Apply the migrations

Create a Supabase project (region: Singapore `ap-southeast-1`, closest to Indonesia). Then apply both files **in order**, once:

```bash
# Option A: Supabase CLI (from the repo root)
supabase link --project-ref <project-ref>
supabase db push            # applies supabase/migrations/0001_initial.sql, then 0002_staging_and_auth.sql

# Option B: psql with the direct connection string (Project Settings → Database)
psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/0001_initial.sql
psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/0002_staging_and_auth.sql
```

What 0002 adds:

- `staging_candidates` aligned with the app (`name`, `category`, `image`, `origin`, `talent`, `status`, `source_channel`, `payload jsonb`, `telegram_update_id` UNIQUE for idempotent webhook retries, `updated_at`) and indexed on status, category, origin and updated_at.
- `catalog_overrides`, an append-only publish ledger. Approve writes a `publish` row and Displace also writes an `unpublish` row for the replaced item. Both are written in the same transaction as the `queue_decisions` row, via `record_queue_decision()`.
- RLS: anon/authenticated get no grants on staging, decision, ledger, telemetry or ops tables, including the click/telemetry **partitions**. The functions are executable by `service_role` only.

Check it worked: Table Editor shows `catalog_overrides`, and `select relrowsecurity from pg_class where relname = 'click_logs_2026_12';` returns `true`.

> Monthly partitions: 0001 creates Dec 2026 – Mar 2027 plus a default partition. When you add a partition, also run `alter table <part> enable row level security; revoke all on table <part> from anon, authenticated;`.

## 2. Create the admin user and set the allowlist

1. Supabase → Authentication → Sign In / Providers: keep **Email** on, and turn **off** "Allow new users to sign up". Editors are invited, never self-registered.
2. Authentication → Users → **Add user** → enter the editor email and a strong password, and tick **Auto Confirm User**. Unconfirmed emails are refused.
3. Authentication → URL Configuration:
   - Site URL: `https://picks.geromball.com`
   - Redirect URLs: add `https://picks.geromball.com/api/admin/auth/callback` (plus `http://localhost:3000/api/admin/auth/callback` for local magic-link testing).
4. Set `ADMIN_EMAIL_ALLOWLIST` to a comma-separated list of the editor emails, e.g. `editor@geromball.com,ops@geromball.com`.

Login at `/admin/login` with a password or an email link. Every admin page and API call checks the Supabase session (`getUser`), the confirmed email and the allowlist. Removing an email from the allowlist cuts access on the next request, with no need to wait for the session to expire. An empty allowlist admits nobody.

For scripted access to `/api/admin/*`, send `Authorization: Bearer <supabase access token>` of an allowlisted user.

## 3. Vercel env vars and deploy

Project → Settings → Environment Variables (Production, and Preview if you use it):

| Variable | Value |
| :--- | :--- |
| `NEXT_PUBLIC_SITE_URL` | `https://picks.geromball.com` (used for magic-link redirects, canonical URLs, OG) |
| `NEXT_PUBLIC_SUPABASE_URL` | Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Project Settings → API → `anon` public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Project Settings → API → `service_role` key. **Secret**: never `NEXT_PUBLIC_`. |
| `ADMIN_EMAIL_ALLOWLIST` | Editor emails, comma-separated |
| `HASH_SALT` | `openssl rand -hex 32` |
| `CRON_SECRET` | `openssl rand -hex 32` (Vercel Cron sends it as a Bearer token) |
| `TURNSTILE_SECRET_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Cloudflare Turnstile |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `TELEGRAM_INTAKE_SECRET`, `TELEGRAM_ALLOWED_USER_IDS` | See `INTAKE_SETUP.md` |

Leave `ADMIN_TOKEN`, `ADMIN_PASSWORD`, `DATA_DIR` and `DATABASE_URL` **unset** in production.

Deploy:

```bash
vercel link
vercel --prod
curl -sS https://picks.geromball.com/api/health   # → {"ok":true,"store":"supabase",...}
```

`"store":"file"` means the service-role env vars are missing, and anything written would vanish when the instance is recycled. Fix that before going live.

Treg radar ingest from your laptop goes straight to Supabase when the same two vars are in your shell or `.env.local`:

```bash
npm run ingest:treg              # → Supabase staging_candidates (only new/changed rows are written)
npm run ingest:treg -- --local   # force .data/queue-candidates.json
npm run ingest:treg -- --dry-run # evaluate + report, write nothing
```

## 4. Register the Telegram webhook against the deployed URL

After the production deploy is live (and `TELEGRAM_INTAKE_SECRET` is set in Vercel):

```bash
export TELEGRAM_BOT_TOKEN='123456:ABC...'
export TELEGRAM_INTAKE_SECRET='same-value-as-in-vercel'

curl -sS "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setWebhook" \
  --data-urlencode "url=https://picks.geromball.com/api/webhooks/telegram-intake" \
  --data-urlencode "secret_token=${TELEGRAM_INTAKE_SECRET}" \
  --data-urlencode 'allowed_updates=["message"]' \
  --data-urlencode "drop_pending_updates=true"

curl -sS "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getWebhookInfo"   # url set, no last_error_message
```

Send a test drop from an allowlisted Telegram account. It should show up in `/admin/queue`, and as a row in `staging_candidates` with its `telegram_update_id`. If Telegram retries the same update, no second row is created.
