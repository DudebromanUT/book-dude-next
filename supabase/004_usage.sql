-- Book Dude Next: usage tracking (Phase 2 of the overhaul).
--
-- HOW TO USE: run supabase/001_foundation.sql first (once). Then paste this whole file into the Supabase SQL Editor
-- and press Run. It is safe to run again: it only adds what is missing and refreshes the rules. Until it has been
-- run, the app keeps its events on the device and sends them once the function below exists.
--
-- WHAT IT SETS UP
--   Usage events: what happens in Book Dude, one small row each (the app opened, a screen shown, a button tapped, a
--   search, an activity started or finished, the screen-time clock, a grown-up job, a problem). The full list of
--   what is and is never recorded is in the overhaul plan: never what she types, apart from her searches.
--   Events are kept 18 months. Older ones are cleared each time new ones arrive, so there is nothing to schedule.
--
-- THE RULES, in plain words
--   * One function, save_usage, is the only way in. It works out who is sending: a reader's device can only add
--     events about that reader; a grown-up can only add events about their own family. Nobody else can add any.
--   * A reader's device can add events but never read them back.
--   * The grown-ups of a family can read their own family's events, and nobody else's. Nobody can change or delete
--     an event from the website.
--   * A family can add at most 50,000 events a day and 500 at a time, so no device can fill the database.
--   * Nothing here changes who can see what anywhere else.

begin;

create table if not exists public.usage_events (
  id bigint generated always as identity primary key,
  family_id uuid not null references public.families (id) on delete cascade,
  kid_id uuid references public.kids (id) on delete cascade,
  grownup_id uuid references auth.users (id) on delete set null,
  -- A random name the device gives each event, so an event sent twice (a retry after a lost answer) is kept once.
  eid text not null check (eid ~ '^[A-Za-z0-9_-]{8,40}$'),
  kind text not null check (kind in ('open', 'screen', 'tap', 'search', 'activity', 'clock', 'task', 'problem')),
  name text not null check (name ~ '^[a-z0-9][a-z0-9:._-]{0,63}$'),
  at timestamptz not null,
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 4000),
  received_at timestamptz not null default now()
);
create unique index if not exists usage_events_once on public.usage_events (family_id, eid);
create index if not exists usage_events_family on public.usage_events (family_id, at);
create index if not exists usage_events_kid on public.usage_events (kid_id, at);
create index if not exists usage_events_received on public.usage_events (family_id, received_at);

alter table public.usage_events enable row level security;
revoke all on public.usage_events from public, anon, authenticated;
revoke all on sequence public.usage_events_id_seq from public, anon, authenticated;
grant select on public.usage_events to authenticated;

drop policy if exists "the family's grown-ups read its usage" on public.usage_events;
create policy "the family's grown-ups read its usage" on public.usage_events for select to authenticated
  using (family_id = (select bookdude.grownup_family()));

-- Saves events given as [{ eid, kind, name, at, data, kid }] and answers { ok, added, skipped }. `kid` only counts
-- for a grown-up (a job about one of their readers); a reader's device always records events as hers. An event that
-- is malformed, too big, older than 18 months, or about a reader in another family is skipped, not saved. A time
-- more than 5 minutes ahead (a device with a wrong clock) is saved as now.
create or replace function public.save_usage(events jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  fam uuid := bookdude.grownup_family();
  grownup uuid;
  her uuid;
  e jsonb;
  k uuid;
  t timestamptz;
  added int := 0;
  skipped int := 0;
  n int;
begin
  if fam is not null then
    grownup := me;
  else
    select d.kid_id, c.family_id into her, fam
      from public.kid_devices d join public.kids c on c.id = d.kid_id where d.user_id = me;
    if fam is null then raise exception 'Only a family''s own devices can save usage.' using errcode = '42501'; end if;
  end if;

  if jsonb_typeof(save_usage.events) is distinct from 'array' then return jsonb_build_object('ok', false, 'why', 'batch'); end if;
  if jsonb_array_length(save_usage.events) not between 1 and 500 then return jsonb_build_object('ok', false, 'why', 'batch'); end if;
  if (select count(*) from public.usage_events u
      where u.family_id = fam and u.received_at > now() - interval '1 day') >= 50000 then
    return jsonb_build_object('ok', false, 'why', 'full');
  end if;

  for e in select x from jsonb_array_elements(save_usage.events) x loop
    begin
      if jsonb_typeof(e) <> 'object' then raise exception using errcode = '22023'; end if;
      t := (e ->> 'at')::timestamptz;
      if t is null or t < now() - interval '18 months' then raise exception using errcode = '22023'; end if;
      if t > now() + interval '5 minutes' then t := now(); end if;
      if her is not null then
        k := her;
      elsif e ? 'kid' and jsonb_typeof(e -> 'kid') = 'string' then
        k := (e ->> 'kid')::uuid;
        if not exists (select 1 from public.kids c where c.id = k and c.family_id = fam) then
          raise exception using errcode = '22023';
        end if;
      else
        k := null;
      end if;
      insert into public.usage_events (family_id, kid_id, grownup_id, eid, kind, name, at, data)
        values (fam, k, grownup, e ->> 'eid', e ->> 'kind', e ->> 'name', t, coalesce(e -> 'data', '{}'::jsonb))
        on conflict (family_id, eid) do nothing;
      get diagnostics n = row_count;
      added := added + n;
    exception when others then
      skipped := skipped + 1;   -- one bad event never stops the rest
    end;
  end loop;

  -- Keep 18 months: what is older goes now, so nothing has to be scheduled.
  delete from public.usage_events u where u.family_id = fam and u.at < now() - interval '18 months';

  return jsonb_build_object('ok', true, 'added', added, 'skipped', skipped);
end $$;

revoke all on function public.save_usage(jsonb) from public, anon, authenticated;
grant execute on function public.save_usage(jsonb) to authenticated;

commit;
