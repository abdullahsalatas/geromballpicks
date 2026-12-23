# Talent Intake & Treg Ingest Setup

Three ways a candidate reaches `/admin/queue`. All write to the same staging store: Supabase Postgres `staging_candidates` when `NEXT_PUBLIC_SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` are set (required on Vercel, see `DEPLOY_SUPABASE.md`), otherwise `.data/queue-candidates.json` (or `$DATA_DIR/queue-candidates.json`). **None of them publish.** An editor must Approve or Displace in `/admin/queue`.

| Source | Entry point | Lands as |
| :--- | :--- | :--- |
| Telegram shoot-day drop | `POST /api/webhooks/telegram-intake` | Talent Pick, `ready_for_review` |
| Mobile browser form | `/admin/intake` → `POST /api/admin/intake` | Talent Pick, `ready_for_review` |
| Treg radar | `npm run ingest:treg` | Netizen candidate, `ready_for_review` / `on_hold` / `quarantined` after the 4 gates |

## 1. Environment

| Variable | Required | What it is |
| :--- | :--- | :--- |
| `TELEGRAM_BOT_TOKEN` | For the bot | Token from @BotFather. Only used for the `setWebhook` call below and for ops alerts. The intake webhook itself never uses it: replies go back in the webhook response body. |
| `TELEGRAM_INTAKE_SECRET` | Yes in production | Shared secret Telegram sends in `X-Telegram-Bot-Api-Secret-Token`. 32–256 chars of `A-Z a-z 0-9 _ -`. Generate with `openssl rand -hex 32`. Compared in constant time. If unset (or malformed) in production the webhook returns **503** and accepts nothing. In development it is optional so you can test with curl. |
| `TELEGRAM_ALLOWED_USER_IDS` | Yes | Comma-separated numeric Telegram user ids (Basya, Abdullah, producers). Anyone else gets a reply with their own id and nothing is saved. Empty = nobody can drop. |
| Supabase Auth + `ADMIN_EMAIL_ALLOWLIST` (or `ADMIN_TOKEN` locally) | For `/admin/*` | Same editor login as `/admin/queue` (`/admin/login`). See `DEPLOY_SUPABASE.md` §2. |
| `DATA_DIR` | No | Local file mode only (Supabase unset): where `queue-candidates.json` lives. Default `./.data`. Must be a writable, persistent disk on a single instance. |

To find a user id: have them message the bot once after setup. The bot replies `Akun ini belum terdaftar… ID kamu: 123456789`. Add that number and redeploy.

## 2. Register the webhook (once per deploy domain)

```bash
export TELEGRAM_BOT_TOKEN='123456:ABC...'
export TELEGRAM_INTAKE_SECRET='paste-the-same-value-as-in-the-deploy-env'

curl -sS "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setWebhook" \
  --data-urlencode "url=https://picks.geromball.com/api/webhooks/telegram-intake" \
  --data-urlencode "secret_token=${TELEGRAM_INTAKE_SECRET}" \
  --data-urlencode 'allowed_updates=["message"]' \
  --data-urlencode "drop_pending_updates=true"
```

Check it: `curl -sS "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getWebhookInfo"` should show the URL, `pending_update_count` near 0 and no `last_error_message`. To remove: `.../deleteWebhook`.

## 3. Shoot-day drop format

Send as a text message or as a photo caption, one field per line (`:` or `=`):

```
/pick
Talent: Ole
Produk: Hydro Flask 32oz Wide Mouth
Brand: Hydro Flask
Kategori: Wellness
Harga: 749rb
Episode: Pojok Debat #412 12:34
Quote: Dipake tiap latihan, es batunya masih ada sampai sore.
Skip kalau: kamu cari botol yang ringan buat lari
Link: https://shopee.co.id/...
```

- Required: Talent, Produk, Kategori, Harga, Quote. Optional: Brand, Episode, Skip kalau, Link.
- Talent accepts first names or `Karim's Pick`. Kategori accepts `Wellness`, `Sleeping`/`tidur`, `Fashion`, `Gadget`/`Elektronik`.
- Harga accepts `749rb`, `749k`, `Rp 749.000`, `1,2jt`.
- Link must be `https://` on the `/go` allowlist (Shopee, Tokopedia, TikTok Shop, Zalora, Blibli, Pitch Boy, listed brand stores). Other hosts are not used as routes.
- `/start` or `/help` returns the template. Missing fields are listed in one reply. Telegram retries and double sends of the same pick are recorded once.

## 4. Local test without Telegram

```bash
# dev server without TELEGRAM_INTAKE_SECRET: webhook open for local curl, still user-allowlisted
TELEGRAM_ALLOWED_USER_IDS=111 npm run dev

curl -sS localhost:3000/api/webhooks/telegram-intake -H 'content-type: application/json' -d '{
  "update_id": 1,
  "message": { "message_id": 1, "from": { "id": 111, "is_bot": false }, "chat": { "id": 111, "type": "private" },
    "text": "/pick\nTalent: Ole\nProduk: Contoh Botol\nKategori: Wellness\nHarga: 99rb\nQuote: Dipake tiap latihan, aman di tas." } }'
```

## 5. Treg radar ingest

```bash
cp scripts/fixtures/treg-raw-candidates.example.json .data/treg-raw-candidates.json   # or your real Treg export
npm run ingest:treg                     # writes .data/queue-candidates.json
node scripts/ingest-treg.mjs --dry-run  # report only
node scripts/ingest-treg.mjs --input path/to/file.json --data-dir /tmp/gp --json
```

Every candidate runs the 4 gates (triangulation on ≥2 non-TikTok surfaces, ≥30-day spread, mandatory nyesel/overrated/rusak/zonk counter-scrape, taste-gate readiness). Items already in the catalog or seed queue are skipped; re-runs merge mentions instead of duplicating; Talent Picks are never overwritten by radar data. The file format is documented in `src/domains/ingestion/treg-schema.ts`.

Writes from the script and from the intake routes share a lock file (`queue-candidates.json.lock`), so an ingest run during a shoot day will not drop a Talent Pick.
