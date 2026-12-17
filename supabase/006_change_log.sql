-- Book Dude Next: who changed which setting (the grown-ups' "Recent changes").
--
-- HOW TO USE: run supabase/001_foundation.sql first (once). Then paste this whole file into the Supabase SQL Editor
-- and press Run. It is safe to run again: it only adds what is missing and refreshes the rules. Until it has been
-- run, nothing is recorded and Settings says so.
--
-- WHAT IT SETS UP
--   A record of every change to a reader's settings that her grown-ups care about: her reward rules, school, alerts,
--   AR goals, reading goals, gifts, piano checks, and her own name, color and pets. Each change says who made it (a
--   grown-up by their first name, or the reader on her own device), when, and what it was before and after. Only the
--   parts that changed are kept: one new gift, not her whole list of gifts.
--
-- THE RULES, in plain words
--   * The database writes the record itself, as each setting is saved. Nobody can add, change or remove a record, so
--     what it says is what happened.
--   * Only the grown-ups of her family can read her record. Her own devices can't, and nobody in another family can.
--   * A record is kept 90 days, and at most 3,000 changes for one reader, so nothing fills the database.
--   * Removing a reader removes her record. A grown-up's removed sign-in keeps their changes, with their name.
--   * Nothing here changes who can see or save anything else.

begin;

create table if not exists public.setting_changes (
  id bigint generated always as identity primary key,
  kid_id uuid not null references public.kids (id) on delete cascade,
  -- The setting: one of the names in bookdude.logged_setting below.
  key text not null check (char_length(key) between 1 and 40),
  -- What changed, before and after: for a setting that is a list of named things, only the parts that changed. Null
  -- means it wasn't there (a new setting, or one removed).
  before jsonb,
  after jsonb,
  -- Who: the grown-up's or the reader's sign-in, and their first name then (it stays if the sign-in is removed).
  by_user uuid references auth.users (id) on delete set null,
  by_name text not null default '' check (char_length(by_name) <= 40),
  by_reader boolean not null default false,
  at timestamptz not null default now()
);
create index if not exists setting_changes_kid on public.setting_changes (kid_id, at desc);
create index if not exists setting_changes_by on public.setting_changes (by_user);

alter table public.setting_changes enable row level security;
revoke all on public.setting_changes from public, anon, authenticated;
grant select on public.setting_changes to authenticated;

drop policy if exists "her family's grown-ups read her changes" on public.setting_changes;
create policy "her family's grown-ups read her changes" on public.setting_changes for select to authenticated
  using (kid_id in (select k.id from public.kids k where k.family_id = (select bookdude.grownup_family())));

-- The settings that are recorded. The rest are the app's own bookkeeping (what she has seen, game saves, the running
-- screen-time clock) and change too often to mean anything here.
create or replace function bookdude.logged_setting(key text) returns boolean
language sql immutable set search_path = '' as $$
  select key in ('reward', 'schoolLink', 'alerts', 'arTrack', 'goals', 'gifts', 'piano', 'readerName', 'accent', 'pets');
$$;

-- Only what changed between two copies of a setting: for two objects, the keys whose values differ (each side keeps its
-- own value, or leaves the key out if it had none); for two lists, the entries that are only in one of them. Anything
-- else, whole. `updatedAt` stamps are left out: on their own they aren't a change.
create or replace function bookdude.slim_change(a jsonb, b jsonb, out before jsonb, out after jsonb)
language plpgsql immutable set search_path = '' as $$
begin
  if jsonb_typeof(a) = 'object' and jsonb_typeof(b) = 'object' then
    select coalesce(jsonb_object_agg(k, a -> k) filter (where a ? k), '{}'::jsonb),
           coalesce(jsonb_object_agg(k, b -> k) filter (where b ? k), '{}'::jsonb)
      into before, after
      from (select jsonb_object_keys(a) as k union select jsonb_object_keys(b)) keys
      where k <> 'updatedAt' and (a -> k) is distinct from (b -> k);
  elsif jsonb_typeof(a) = 'array' and jsonb_typeof(b) = 'array' then
    -- Exactly equal entries only (containment would call a gift with one more detail, like being taken back, the same).
    select coalesce(jsonb_agg(e), '[]'::jsonb) into before from jsonb_array_elements(a) e
      where not exists (select 1 from jsonb_array_elements(b) x where x = e);
    select coalesce(jsonb_agg(e), '[]'::jsonb) into after from jsonb_array_elements(b) e
      where not exists (select 1 from jsonb_array_elements(a) x where x = e);
  else
    before := a; after := b;
  end if;
end $$;

-- After a setting is saved (only a save the rules allowed and that wasn't an older copy): write down the change, if
-- anything that matters changed.
create or replace function bookdude.log_setting_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  -- The app saves a setting as { "v": its value }.
  was jsonb := case when tg_op = 'UPDATE' and not old.deleted then old.data -> 'v' end;
  now_ jsonb := case when not new.deleted then new.data -> 'v' end;
  slim record;
  who uuid := (select auth.uid());
  name text := '';
  reader boolean := false;
begin
  if new.kind <> 'setting' or not bookdude.logged_setting(new.id) or was is not distinct from now_ then return null; end if;
  slim := bookdude.slim_change(was, now_);
  if slim.before is not distinct from slim.after then return null; end if;
  if slim.before = '{}'::jsonb and slim.after = '{}'::jsonb then return null; end if;
  if slim.before = '[]'::jsonb and slim.after = '[]'::jsonb then return null; end if;
  -- A change too big to be a person's (a whole backup at once, say) is noted without its contents.
  if octet_length(coalesce(slim.before::text, '') || coalesce(slim.after::text, '')) > 20000 then
    slim.before := '"(too big to show)"'::jsonb; slim.after := '"(too big to show)"'::jsonb;
  end if;
  select g.name into name from public.grownups g where g.user_id = who;
  if not found then
    select k.name, true into name, reader from public.kid_devices d join public.kids k on k.id = d.kid_id where d.user_id = who;
  end if;
  insert into public.setting_changes (kid_id, key, before, after, by_user, by_name, by_reader)
    values (new.kid_id, new.id, slim.before, slim.after, who, left(coalesce(name, ''), 40), coalesce(reader, false));
  -- Keep 90 days, and at most 3,000 changes for one reader.
  delete from public.setting_changes c where c.kid_id = new.kid_id
    and (c.at < now() - interval '90 days'
      or c.id <= (select c2.id from public.setting_changes c2 where c2.kid_id = new.kid_id order by c2.id desc offset 3000 limit 1));
  return null;
end $$;

drop trigger if exists log_setting_change on public.items;
create trigger log_setting_change after insert or update on public.items
  for each row execute function bookdude.log_setting_change();

commit;
