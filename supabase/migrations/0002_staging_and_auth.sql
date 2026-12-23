-- GEROMBALL Picks — 0002: serverless staging persistence, publish ledger, RLS hardening.
-- Builds on 0001_initial.sql without dropping data:
--   * staging_candidates becomes the single home of the /admin/queue intake (Treg 4-gate radar items,
--     Telegram shoot-day drops, /admin/intake form). Columns are renamed to the app's vocabulary and
--     the full validated StagingCandidate lives in `payload` (the app re-validates it with Zod on read).
--   * telegram_update_id is UNIQUE so Telegram webhook retries can never insert twice.
--   * catalog_overrides is the append-only publish ledger written by Approve / Displace.
--   * All writes go through the server with the service role (bypasses RLS). anon/authenticated get
--     no grants and no policies on staging, admin, telemetry or ops tables (default deny), including
--     the click/telemetry partitions, which 0001 left without RLS.
--   * Aggregations PostgREST cannot express are exposed as service-role-only SQL functions.

begin;

-- ---------------------------------------------------------------------------
-- staging_candidates: align with src/domains/taste-gate/staging.ts
-- ---------------------------------------------------------------------------
alter table staging_candidates rename column normalized_name to name;
alter table staging_candidates rename column suggested_category_slug to category;
alter table staging_candidates rename column image_url to image;
drop index staging_candidates_category_idx; -- recreated below as (category, status)

alter table staging_candidates
  add column origin text not null default 'netizen' check (origin in ('talent', 'netizen')),
  add column talent text check (talent is null or talent ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  add column status text not null default 'ready_for_review' check (status in ('ready_for_review', 'on_hold', 'quarantined')),
  add column payload jsonb check (payload is null or jsonb_typeof(payload) = 'object'),
  add column telegram_update_id bigint,
  add column submitted_by text check (char_length(submitted_by) <= 40),
  add column updated_at timestamptz not null default now();

alter table staging_candidates
  add constraint staging_candidates_talent_origin check (origin <> 'talent' or talent is not null),
  add constraint staging_candidates_telegram_update_id_key unique (telegram_update_id),
  add constraint staging_candidates_id_format check (id ~ '^[a-z0-9-]+$' and char_length(id) <= 96),
  add constraint staging_candidates_name_len check (char_length(name) between 1 and 120),
  add constraint staging_candidates_brand_len check (char_length(brand) <= 80);

-- Widen the source channel set to the intake channels.
alter table staging_candidates drop constraint staging_candidates_source_channel_check;
alter table staging_candidates add constraint staging_candidates_source_channel_check
  check (source_channel in ('treg_weekly', 'yt_comment_demand', 'producer_manual', 'telegram_intake', 'admin_intake'));

-- Read paths: queue list (newest first, payload rows only), status/category/origin filters.
create index staging_candidates_updated_idx on staging_candidates (updated_at desc) where payload is not null;
create index staging_candidates_status_updated_idx on staging_candidates (status, updated_at desc);
create index staging_candidates_category_idx on staging_candidates (category, status);
create index staging_candidates_origin_idx on staging_candidates (origin, status);
-- telegram_update_id is covered by its unique constraint index.

create trigger staging_candidates_set_updated_at before update on staging_candidates
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- catalog_overrides: publish ledger written by Approve / Displace (append-only)
-- ---------------------------------------------------------------------------
create table catalog_overrides (
  id            bigint generated always as identity primary key,
  decision_id   text not null references queue_decisions (id),
  candidate_id  text not null references staging_candidates (id),
  product_slug  text not null check (product_slug ~ '^[a-z0-9-]+$' and char_length(product_slug) <= 96),
  category      text not null references categories (slug),
  origin        text not null check (origin in ('talent', 'netizen')),
  action        text not null check (action in ('publish', 'unpublish')),
  payload       jsonb not null default '{}'::jsonb check (jsonb_typeof(payload) = 'object'),
  editor        text not null check (char_length(editor) <= 320),
  created_at    timestamptz not null default now()
);
create index catalog_overrides_category_idx on catalog_overrides (category, created_at desc);
create index catalog_overrides_product_idx on catalog_overrides (product_slug, created_at desc);
create index catalog_overrides_decision_idx on catalog_overrides (decision_id);
create index catalog_overrides_candidate_idx on catalog_overrides (candidate_id);

alter table queue_decisions add constraint queue_decisions_editor_len check (char_length(editor) <= 320);

-- ---------------------------------------------------------------------------
-- Server-only functions (security invoker, empty search_path, service_role execute only)
-- ---------------------------------------------------------------------------

-- Upvote rollup per product (quarantined votes count but weigh 0).
create or replace function public.upvote_aggregates()
returns table (product_slug text, weighted numeric, vote_count integer)
language sql stable set search_path = '' as $$
  select u.product_slug,
         coalesce(sum(case when u.quarantined then 0 else u.engagement_weight end), 0),
         count(*)::integer
  from public.product_upvotes u
  group by u.product_slug;
$$;

-- Latest health row per (product, network).
create or replace function public.latest_link_health()
returns table (product_slug text, network text, health text, http_status smallint, detail text, checked_at timestamptz)
language sql stable set search_path = '' as $$
  select distinct on (h.product_slug, h.network) h.product_slug, h.network, h.health, h.http_status, h.detail, h.checked_at
  from public.link_health_checks h
  order by h.product_slug, h.network, h.checked_at desc;
$$;

-- Atomic Approve / Edit / Reject / Displace.
--   p_decision  = QueueDecision  { id, candidateId, action, displaceSlug?, note?, edits?, editor, at }
--   p_candidate = StagingCandidate (seed candidates live in code, so the row is ensured here)
create or replace function public.record_queue_decision(p_decision jsonb, p_candidate jsonb)
returns void
language plpgsql set search_path = '' as $$
declare
  v_id        text := p_decision->>'id';
  v_cid       text := p_decision->>'candidateId';
  v_action    text := p_decision->>'action';
  v_editor    text := p_decision->>'editor';
  v_edits     jsonb := coalesce(p_decision->'edits', '{}'::jsonb);
  v_category  text;
  v_origin    text;
begin
  if v_cid is null or v_cid <> p_candidate->>'id' then
    raise exception 'candidate mismatch' using errcode = '22023';
  end if;

  insert into public.staging_candidates
    (id, name, brand, category, price_idr, image, origin, talent, status, source_channel, payload, telegram_update_id, submitted_by)
  values (
    v_cid,
    p_candidate->>'name',
    coalesce(p_candidate->>'brand', ''),
    p_candidate->>'category',
    (p_candidate->>'priceIdr')::integer,
    nullif(p_candidate->>'image', ''),
    p_candidate->>'origin',
    p_candidate->>'talent',
    p_candidate->>'status',
    p_candidate->>'sourceChannel',
    p_candidate,
    (p_candidate#>>'{ingest,telegramUpdateId}')::bigint,
    p_candidate#>>'{ingest,submittedBy}'
  )
  on conflict (id) do nothing;

  insert into public.queue_decisions (id, candidate_id, action, displace_product_slug, note, edits_json, editor, decided_at)
  values (v_id, v_cid, v_action, p_decision->>'displaceSlug', p_decision->>'note',
          case when v_edits = '{}'::jsonb then null else v_edits end, v_editor,
          coalesce((p_decision->>'at')::timestamptz, now()));

  if v_action in ('approve', 'displace') then
    select coalesce(v_edits->>'category', sc.category), sc.origin into v_category, v_origin
    from public.staging_candidates sc where sc.id = v_cid;

    insert into public.catalog_overrides (decision_id, candidate_id, product_slug, category, origin, action, payload, editor)
    values (v_id, v_cid, v_cid, v_category, v_origin, 'publish', p_candidate || jsonb_build_object('edits', v_edits), v_editor);

    if v_action = 'displace' and p_decision->>'displaceSlug' is not null then
      insert into public.catalog_overrides (decision_id, candidate_id, product_slug, category, origin, action, payload, editor)
      values (v_id, v_cid, p_decision->>'displaceSlug', v_category, v_origin, 'unpublish', jsonb_build_object('replacedBy', v_cid), v_editor);
    end if;
  end if;

  update public.staging_candidates
  set review_status = case v_action when 'approve' then 'approved' when 'displace' then 'approved' when 'reject' then 'rejected' else review_status end
  where id = v_cid;
end;
$$;

revoke all on function public.upvote_aggregates() from public, anon, authenticated;
revoke all on function public.latest_link_health() from public, anon, authenticated;
revoke all on function public.record_queue_decision(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.upvote_aggregates() to service_role;
grant execute on function public.latest_link_health() to service_role;
grant execute on function public.record_queue_decision(jsonb, jsonb) to service_role;

-- ---------------------------------------------------------------------------
-- RLS hardening: default deny for anon/authenticated on every non-catalog table
-- ---------------------------------------------------------------------------
alter table catalog_overrides enable row level security;

revoke all on table
  staging_candidates, staging_mentions, queue_decisions, catalog_overrides,
  product_upvotes, click_logs, telemetry_events, demand_requests, link_reports,
  link_health_checks, ops_alerts, product_rank_snapshots
from anon, authenticated;

-- Partitions are separate relations: PostgREST would expose them directly and 0001 did not enable
-- RLS on them. Lock every current partition down (repeat for partitions created later).
do $$
declare
  part regclass;
begin
  for part in
    select i.inhrelid::regclass
    from pg_catalog.pg_inherits i
    where i.inhparent in ('public.click_logs'::regclass, 'public.telemetry_events'::regclass)
  loop
    execute format('alter table %s enable row level security', part);
    execute format('revoke all on table %s from anon, authenticated', part);
  end loop;
end;
$$;

-- Server-side access only.
grant select, insert, update on staging_candidates, queue_decisions to service_role;
grant select, insert on catalog_overrides to service_role;

commit;
