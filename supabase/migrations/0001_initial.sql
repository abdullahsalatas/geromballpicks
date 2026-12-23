-- GEROMBALL Picks — initial schema (V1)
-- Conventions (supabase-postgres-best-practices):
--   * lowercase snake_case identifiers, bigint identity PKs, timestamptz everywhere
--   * CHECK constraints over enums for values that evolve (networks, statuses)
--   * every FK column indexed; composite indexes match the storefront read paths
--   * RLS enabled on every table; anon may read only published catalog rows; all writes go through
--     the server (service role bypasses RLS) — clients never write directly
--   * high-volume telemetry is append-only, keyed by product slug (no FK fan-out on hot inserts)
--     and range-partitioned by month
-- Connect app servers through the transaction pooler with prepared statements disabled.

begin;

-- ---------------------------------------------------------------------------
-- Catalog
-- ---------------------------------------------------------------------------
create table categories (
  id            bigint generated always as identity primary key,
  slug          text not null unique check (slug in ('wellness', 'sleeping', 'fashion', 'electronics-gadgets')),
  name_id       text not null,
  tagline_id    text not null,
  description_id text not null,
  sort_order    smallint not null default 0,
  active        boolean not null default true,
  -- Hard cap & mix band (ARCHITECTURE §9.1)
  min_items     smallint not null default 8 check (min_items between 1 and 48),
  max_items     smallint not null default 12 check (max_items between 1 and 48),
  talent_share_min numeric(4, 3) not null default 0.600,
  talent_share_max numeric(4, 3) not null default 0.700,
  constraint categories_items_band check (min_items <= max_items),
  constraint categories_share_band check (talent_share_min <= talent_share_max)
);

create table talents (
  id            bigint generated always as identity primary key,
  slug          text not null unique,
  display_name  text not null,
  short_name    text not null,
  role_label    text not null,
  bio_id        text not null,
  avatar_url    text not null,
  rev_share_bps integer not null default 0 check (rev_share_bps between 0 and 10000),
  sort_order    smallint not null default 0,
  active        boolean not null default true
);

create table episodes (
  id            bigint generated always as identity primary key,
  slug          text not null unique,
  title         text not null,
  show_name     text not null,
  youtube_id    text,
  published_at  date not null
);

create table products (
  id            bigint generated always as identity primary key,
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  canonical_name text not null,
  brand         text not null,
  category_id   bigint not null references categories (id),
  price_idr     integer not null check (price_idr > 0),
  price_tier    text generated always as (
    case
      when price_idr < 100000 then 'under-100k'
      when price_idr < 300000 then '100k-300k'
      when price_idr <= 1000000 then '300k-1m'
      else 'over-1m'
    end
  ) stored,
  image_url     text not null,
  origin        text not null check (origin in ('talent', 'netizen')),
  origin_talent_id bigint references talents (id),
  is_pitch_boy  boolean not null default false,
  vouch_id      text not null,
  skip_if_id    text not null,
  episode_id    bigint references episodes (id),
  cheaper_product_id bigint references products (id),
  upgrade_product_id bigint references products (id),
  talent_vouch  numeric(4, 3) not null default 0 check (talent_vouch between 0 and 1),
  organic_accounts integer not null default 0 check (organic_accounts >= 0),
  seed_upvotes  integer not null default 0 check (seed_upvotes >= 0),
  seed_engaged_sessions integer not null default 0 check (seed_engaged_sessions >= 0),
  tags          text[] not null default '{}',
  status        text not null default 'draft' check (status in ('draft', 'published', 'paused', 'archived')),
  published_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint products_origin_talent check ((origin = 'talent') = (origin_talent_id is not null))
);
create index products_category_status_idx on products (category_id, status);
create index products_origin_talent_idx on products (origin_talent_id);
create index products_episode_idx on products (episode_id);
create index products_cheaper_idx on products (cheaper_product_id);
create index products_upgrade_idx on products (upgrade_product_id);
create index products_tags_gin on products using gin (tags);

create table product_links (
  id            bigint generated always as identity primary key,
  product_id    bigint not null references products (id) on delete cascade,
  network       text not null check (network in ('pitch_boy', 'direct_brand', 'tiktok_shop', 'shopee_xtra', 'shopee_standard', 'involve_asia', 'tokopedia')),
  label         text not null,
  destination_url text not null check (destination_url like 'https://%'),
  commission_rate numeric(5, 4) not null check (commission_rate between 0 and 1),
  xtra_rate     numeric(5, 4) check (xtra_rate between 0 and 1),
  commission_cap_idr integer check (commission_cap_idr > 0),
  priority_rank smallint not null default 99,
  health_status text not null default 'healthy' check (health_status in ('healthy', 'oos', 'dead', 'xtra_dropped')),
  last_checked_at timestamptz,
  unique (product_id, network)
);
create index product_links_routing_idx on product_links (product_id, health_status, priority_rank);

create table locker_items (
  id            bigint generated always as identity primary key,
  talent_id     bigint not null references talents (id) on delete cascade,
  product_id    bigint not null references products (id) on delete cascade,
  personal_note_id text,
  is_pinned     boolean not null default false,
  sort_order    smallint not null default 0,
  created_at    timestamptz not null default now(),
  unique (talent_id, product_id)
);
create index locker_items_talent_idx on locker_items (talent_id, is_pinned desc, sort_order);
create index locker_items_product_idx on locker_items (product_id);

create table episode_items (
  id            bigint generated always as identity primary key,
  episode_id    bigint not null references episodes (id) on delete cascade,
  product_id    bigint not null references products (id) on delete cascade,
  timestamp_sec integer not null default 0 check (timestamp_sec >= 0),
  note_id       text not null,
  unique (episode_id, product_id)
);
create index episode_items_product_idx on episode_items (product_id);

create table product_quotes (
  id            bigint generated always as identity primary key,
  product_id    bigint not null references products (id) on delete cascade,
  platform      text not null check (platform in ('x', 'reddit', 'tiktok', 'threads', 'youtube', 'kaskus')),
  author_handle text not null,
  quote_text_id text not null,
  source_url    text not null check (source_url like 'https://%'),
  posted_on     date not null,
  substance_score smallint check (substance_score between 0 and 100),
  account_credibility_score smallint check (account_credibility_score between 0 and 100),
  authenticity_status text not null default 'verified_organic' check (authenticity_status in ('verified_organic', 'quarantined', 'rejected')),
  quarantine_reason text
);
create index product_quotes_product_idx on product_quotes (product_id) where authenticity_status = 'verified_organic';

-- Cached composite rank per category, recomputed every 5 minutes / on publish (ARCHITECTURE §8.2)
create table product_rank_snapshots (
  product_id    bigint not null references products (id) on delete cascade,
  category_id   bigint not null references categories (id),
  computed_at   timestamptz not null default now(),
  rank          smallint not null check (rank > 0),
  composite_score numeric(5, 2) not null,
  base_trust    numeric(4, 3) not null,
  community     numeric(4, 3) not null,
  primary key (product_id, computed_at)
);
create index product_rank_snapshots_cat_idx on product_rank_snapshots (category_id, computed_at desc, rank);

-- ---------------------------------------------------------------------------
-- Community upvotes (zero-login, anti-gaming)
-- ---------------------------------------------------------------------------
create table product_upvotes (
  id            bigint generated always as identity primary key,
  product_slug  text not null,
  voter_hash    text not null,                 -- HMAC(device + ip prefix + product)
  subnet_hash   text not null,                 -- HMAC(/24 or /48 prefix)
  turnstile_ok  boolean not null default false,
  engaged       boolean not null default false,
  engagement_weight numeric(3, 2) not null check (engagement_weight between 0 and 1),
  quarantined   boolean not null default false, -- shadow-discounted burst (weight forced to 0 in rollups)
  created_at    timestamptz not null default now(),
  unique (product_slug, voter_hash)
);
create index product_upvotes_burst_idx on product_upvotes (product_slug, created_at desc);
create index product_upvotes_subnet_idx on product_upvotes (subnet_hash, created_at desc);

-- ---------------------------------------------------------------------------
-- Telemetry (append-only, monthly range partitions)
-- ---------------------------------------------------------------------------
create table click_logs (
  click_id      text not null,
  product_slug  text not null,
  network       text not null,
  ref           text,
  src           text,
  cat           text,
  clip          text,
  session_hash  text not null,
  is_bot        boolean not null default false,
  referer_host  text,
  clicked_at    timestamptz not null default now(),
  primary key (click_id, clicked_at)
) partition by range (clicked_at);
create index click_logs_product_idx on click_logs (product_slug, clicked_at desc);
create index click_logs_src_idx on click_logs (src, clicked_at desc) where src is not null;

create table telemetry_events (
  id            bigint generated always as identity,
  event_type    text not null check (event_type in ('page_view', 'card_impression', 'detail_view', 'filter_change', 'search', 'share')),
  product_slug  text,
  talent_slug   text,
  category_slug text,
  src           text,
  session_hash  text not null,
  is_bot        boolean not null default false,
  occurred_at   timestamptz not null default now(),
  primary key (id, occurred_at)
) partition by range (occurred_at);
create index telemetry_events_product_idx on telemetry_events (product_slug, event_type, occurred_at desc);

-- Initial partitions (Dec 2026 – Mar 2027) + default. Extend monthly via pg_cron or pg_partman.
create table click_logs_2026_12 partition of click_logs for values from ('2026-12-01') to ('2027-01-01');
create table click_logs_2027_01 partition of click_logs for values from ('2027-01-01') to ('2027-02-01');
create table click_logs_2027_02 partition of click_logs for values from ('2027-02-01') to ('2027-03-01');
create table click_logs_2027_03 partition of click_logs for values from ('2027-03-01') to ('2027-04-01');
create table click_logs_default partition of click_logs default;
create table telemetry_events_2026_12 partition of telemetry_events for values from ('2026-12-01') to ('2027-01-01');
create table telemetry_events_2027_01 partition of telemetry_events for values from ('2027-01-01') to ('2027-02-01');
create table telemetry_events_2027_02 partition of telemetry_events for values from ('2027-02-01') to ('2027-03-01');
create table telemetry_events_2027_03 partition of telemetry_events for values from ('2027-03-01') to ('2027-04-01');
create table telemetry_events_default partition of telemetry_events default;

-- ---------------------------------------------------------------------------
-- Demand capture & reports
-- ---------------------------------------------------------------------------
create table demand_requests (
  id            text primary key,
  query         text not null check (char_length(query) between 2 and 120),
  note          text check (char_length(note) <= 500),
  contact       text check (char_length(contact) <= 120),
  session_hash  text not null,
  created_at    timestamptz not null default now()
);
create index demand_requests_created_idx on demand_requests (created_at desc);

create table link_reports (
  id            text primary key,
  product_slug  text not null,
  kind          text not null check (kind in ('link_rusak', 'harga_beda', 'stok_habis', 'lainnya')),
  network       text,
  note          text check (char_length(note) <= 500),
  session_hash  text not null,
  resolved_at   timestamptz,
  created_at    timestamptz not null default now()
);
create index link_reports_open_idx on link_reports (product_slug, created_at desc) where resolved_at is null;

-- ---------------------------------------------------------------------------
-- Ingestion (radar-only) & editorial taste gate
-- ---------------------------------------------------------------------------
create table staging_candidates (
  id            text primary key,
  normalized_name text not null,
  brand         text not null,
  suggested_category_slug text not null references categories (slug),
  price_idr     integer not null check (price_idr > 0),
  image_url     text,
  source_channel text not null check (source_channel in ('treg_weekly', 'yt_comment_demand', 'producer_manual')),
  store_check_json jsonb not null default '{}'::jsonb,
  candidate_links_json jsonb not null default '[]'::jsonb,
  gate_results_json jsonb not null default '{}'::jsonb,   -- 4 anti-over-dumping gates snapshot
  review_status text not null default 'pending' check (review_status in ('pending', 'approved', 'rejected', 'merged')),
  created_at    timestamptz not null default now()
);
create index staging_candidates_status_idx on staging_candidates (review_status, created_at desc);
create index staging_candidates_category_idx on staging_candidates (suggested_category_slug);

create table staging_mentions (
  id            bigint generated always as identity primary key,
  candidate_id  text not null references staging_candidates (id) on delete cascade,
  kind          text not null check (kind in ('praise', 'regret')),
  platform      text not null check (platform in ('x', 'reddit', 'tiktok', 'threads', 'youtube', 'kaskus')),
  author_handle text not null,
  text_id       text not null,
  source_url    text not null,
  posted_at     timestamptz not null,
  account_age_days integer,
  followers     integer,
  following     integer,
  substance_score smallint check (substance_score between 0 and 100),
  credibility_score smallint check (credibility_score between 0 and 100),
  authenticity_status text not null check (authenticity_status in ('verified_organic', 'quarantined', 'rejected')),
  quarantine_reason text
);
create index staging_mentions_candidate_idx on staging_mentions (candidate_id, kind);

create table queue_decisions (
  id            text primary key,
  candidate_id  text not null references staging_candidates (id),
  action        text not null check (action in ('approve', 'edit', 'reject', 'displace')),
  displace_product_slug text,
  note          text check (char_length(note) <= 1000),
  edits_json    jsonb,
  editor        text not null,
  decided_at    timestamptz not null default now()
);
create index queue_decisions_candidate_idx on queue_decisions (candidate_id, decided_at desc);

-- ---------------------------------------------------------------------------
-- Ops: link health & alerts
-- ---------------------------------------------------------------------------
create table link_health_checks (
  id            bigint generated always as identity primary key,
  product_slug  text not null,
  network       text not null,
  health        text not null check (health in ('healthy', 'oos', 'dead', 'xtra_dropped')),
  http_status   smallint,
  detail        text not null,
  checked_at    timestamptz not null default now()
);
create index link_health_latest_idx on link_health_checks (product_slug, network, checked_at desc);

create table ops_alerts (
  id            bigint generated always as identity primary key,
  alert_type    text not null check (alert_type in ('dead_link', 'xtra_dropped', 'oos', 'yt_demand_spike', 'epc_drop', 'link_report')),
  severity      text not null check (severity in ('info', 'warn', 'critical')),
  product_slug  text,
  payload_json  jsonb not null default '{}'::jsonb,
  telegram_sent_at timestamptz,
  resolved_at   timestamptz,
  created_at    timestamptz not null default now()
);
create index ops_alerts_open_idx on ops_alerts (created_at desc) where resolved_at is null;

-- ---------------------------------------------------------------------------
-- updated_at trigger
-- ---------------------------------------------------------------------------
create or replace function set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger products_set_updated_at before update on products
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security: public read of the published catalog only
-- ---------------------------------------------------------------------------
alter table categories enable row level security;
alter table talents enable row level security;
alter table episodes enable row level security;
alter table products enable row level security;
alter table product_links enable row level security;
alter table locker_items enable row level security;
alter table episode_items enable row level security;
alter table product_quotes enable row level security;
alter table product_rank_snapshots enable row level security;
alter table product_upvotes enable row level security;
alter table click_logs enable row level security;
alter table telemetry_events enable row level security;
alter table demand_requests enable row level security;
alter table link_reports enable row level security;
alter table staging_candidates enable row level security;
alter table staging_mentions enable row level security;
alter table queue_decisions enable row level security;
alter table link_health_checks enable row level security;
alter table ops_alerts enable row level security;

create policy categories_public_read on categories for select to anon, authenticated using (active);
create policy talents_public_read on talents for select to anon, authenticated using (active);
create policy episodes_public_read on episodes for select to anon, authenticated using (true);
create policy products_public_read on products for select to anon, authenticated using (status = 'published');
create policy product_links_public_read on product_links for select to anon, authenticated
  using (exists (select 1 from products p where p.id = product_links.product_id and p.status = 'published'));
create policy locker_items_public_read on locker_items for select to anon, authenticated
  using (exists (select 1 from products p where p.id = locker_items.product_id and p.status = 'published'));
create policy episode_items_public_read on episode_items for select to anon, authenticated
  using (exists (select 1 from products p where p.id = episode_items.product_id and p.status = 'published'));
create policy product_quotes_public_read on product_quotes for select to anon, authenticated
  using (authenticity_status = 'verified_organic'
         and exists (select 1 from products p where p.id = product_quotes.product_id and p.status = 'published'));
-- No anon/authenticated policies on telemetry, upvotes, requests, reports, staging, decisions or ops tables:
-- RLS denies by default; only the server (service role) reads/writes them.

-- ---------------------------------------------------------------------------
-- Seed reference rows
-- ---------------------------------------------------------------------------
insert into categories (slug, name_id, tagline_id, description_id, sort_order) values
  ('wellness', 'Wellness', 'Recovery, hidrasi & suplemen harian yang beneran kerasa.', 'Botol minum, suplemen, wearable dan alat recovery.', 1),
  ('sleeping', 'Sleeping', 'Biar kualitas tidur naik drastis, bangun tanpa pegel.', 'Bantal, sprei adem, aroma dan lampu tidur.', 2),
  ('fashion', 'Fashion', 'Potongan rapi, bahan adem, aman buat harian & matchday.', 'Kaos, hoodie, sepatu, jam tangan dan kacamata.', 3),
  ('electronics-gadgets', 'Electronics & Gadgets', 'Audio fokus, desk setup, dan travel tech yang awet bertahun-tahun.', 'Headphone, keyboard, mouse dan tas kerja.', 4);

commit;
