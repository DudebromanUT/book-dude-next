-- Book Dude Next: the screen-time alerts go out through the family account.
--
-- HOW TO USE: run supabase/001_foundation.sql first (once). Then paste this whole file into the Supabase SQL Editor
-- and press Run. It is safe to run again.
--
-- WHY: ntfy.sh no longer takes alerts sent from a web page on another site (it answers 403, "blocked"), so Book Dude
-- can't send them straight from the phone any more. It hands them to this function instead, and the database sends
-- them on to ntfy.sh with Supabase's pg_net add-on (in the background, a moment later).
--
-- WHAT IT ADDS
--   * public.send_alerts(pause_key, calls, clear): sends alerts to a reader's two ntfy topics.
--   * public.alert_check(pause_key): what ntfy.sh said to the last ones (for the "Send a test alert" button).
--   * bookdude.alert_sends and bookdude.alert_pending: a short record of what went, and the heads-up and time's-up
--     alerts waiting at ntfy, so the next change to the clock can cancel them.
--
-- THE RULES, in plain words
--   * It needs the reader's pause code (the long random code in her "alerts" setting, which every device in the family
--     account has). Without the right one it does nothing and says nothing.
--   * It only ever sends to the two topics saved in that setting: the caller says "grown" or "kid", never a topic.
--   * Her iPad's alerts can't carry the pause code.
--   * Only the parts of an ntfy message Book Dude uses (title, words, picture, link, buttons, when): no email or calls.
--   * At most 200 alerts an hour per reader, so a stuck page can't use up ntfy's allowance.

begin;

-- pg_net: Supabase's add-on for web requests from the database. Its functions live in the "net" schema.
do $$ begin
  if not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'net' and p.proname = 'http_post') then
    create extension if not exists pg_net;
  end if;
  if not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'net' and p.proname = 'http_delete') then
    raise exception 'This needs a newer pg_net (with net.http_delete). In Supabase: Database, Extensions, pg_net.';
  end if;
end $$;

create table if not exists bookdude.alert_sends (
  id bigint generated always as identity primary key,
  kid_id uuid not null references public.kids (id) on delete cascade,
  at timestamptz not null default now(),
  n int not null,
  requests bigint[] not null default '{}'
);
create index if not exists alert_sends_kid on bookdude.alert_sends (kid_id, at desc);

create table if not exists bookdude.alert_pending (
  kid_id uuid not null references public.kids (id) on delete cascade,
  topic text not null,
  seq text not null,
  due timestamptz not null,
  primary key (kid_id, topic, seq)
);
alter table bookdude.alert_sends enable row level security;
alter table bookdude.alert_pending enable row level security;
revoke all on bookdude.alert_sends, bookdude.alert_pending from public, anon, authenticated;

-- The reader whose alerts setting carries this pause code, and her two topics ({ grown, kid }).
create or replace function bookdude.alert_reader(pause_key text, out kid uuid, out topics jsonb)
language sql stable security definer set search_path = '' as $$
  select i.kid_id, i.data -> 'v' from public.items i
    where pause_key ~ '^[A-Za-z0-9_-]{24,64}$' and i.kind = 'setting' and i.id = 'alerts' and not i.deleted
      and i.data -> 'v' ->> 'key' = pause_key
    limit 1;
$$;
revoke all on function bookdude.alert_reader(text) from public;

-- calls: up to 12 of { "to": "grown" | "kid", "msg": { ntfy's JSON message, without the topic } }. A message with a
-- "delay" is one ntfy holds for later (the heads-up and time's up); it gets a fresh name here, and is remembered so
-- the next call with clear = true cancels it. clear = true (any change to the clock) cancels every one still waiting.
create or replace function public.send_alerts(pause_key text, calls jsonb, clear boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r record;
  c jsonb;
  m jsonb;
  topic text;
  seq text;
  due timestamptz;
  ids bigint[] := '{}';
begin
  select * into r from bookdude.alert_reader(pause_key);
  if r.kid is null then return jsonb_build_object('error', 'unknown'); end if;
  if calls is null or jsonb_typeof(calls) <> 'array' or jsonb_array_length(calls) > 12 or length(calls::text) > 40000 then
    return jsonb_build_object('error', 'bad');
  end if;
  if (select coalesce(sum(s.n), 0) from bookdude.alert_sends s where s.kid_id = r.kid and s.at > now() - interval '1 hour')
     + jsonb_array_length(calls) > 200 then
    return jsonb_build_object('error', 'busy');
  end if;
  -- Check every call before sending any.
  for c in select value from jsonb_array_elements(calls) loop
    if jsonb_typeof(c) <> 'object' or c ->> 'to' not in ('grown', 'kid') or jsonb_typeof(c -> 'msg') <> 'object'
       or coalesce(r.topics ->> (c ->> 'to'), '') !~ '^[A-Za-z0-9_-]{8,64}$'
       or exists (select 1 from jsonb_object_keys(c -> 'msg') k
                  where k not in ('title', 'message', 'priority', 'click', 'attach', 'filename', 'actions', 'delay', 'sequence_id'))
       or (c ->> 'to' = 'kid' and position(pause_key in (c -> 'msg')::text) > 0)
       or ((c -> 'msg') ? 'delay' and coalesce(c -> 'msg' ->> 'delay', '') !~ '^[0-9]{10}$')
       or coalesce(c -> 'msg' ->> 'sequence_id', 'bookdude-x') !~ '^bookdude-[A-Za-z0-9_-]{1,60}$' then
      return jsonb_build_object('error', 'bad');
    end if;
  end loop;

  if clear then
    for topic, seq in delete from bookdude.alert_pending p where p.kid_id = r.kid returning p.topic, p.seq loop
      ids := ids || net.http_delete(url := 'https://ntfy.sh/' || topic || '/' || seq);
    end loop;
  end if;
  delete from bookdude.alert_pending p where p.due < now() - interval '1 hour';

  for c in select value from jsonb_array_elements(calls) loop
    topic := r.topics ->> (c ->> 'to');
    m := (c -> 'msg') || jsonb_build_object('topic', topic);
    if m ? 'delay' then
      due := to_timestamp((m ->> 'delay')::bigint);
      seq := coalesce(m ->> 'sequence_id', 'bookdude-later') || '-' || substr(md5(random()::text || clock_timestamp()::text), 1, 8);
      m := m || jsonb_build_object('sequence_id', seq);
      insert into bookdude.alert_pending (kid_id, topic, seq, due) values (r.kid, topic, seq, due) on conflict do nothing;
    end if;
    ids := ids || net.http_post(url := 'https://ntfy.sh/', body := m);
  end loop;

  delete from bookdude.alert_sends s where s.at < now() - interval '1 day';
  insert into bookdude.alert_sends (kid_id, n, requests) values (r.kid, jsonb_array_length(calls), ids);
  return jsonb_build_object('ok', true, 'sent', jsonb_array_length(calls));
end $$;

-- What ntfy.sh said to the last batch for this reader: how many, how many answered, and any answer that wasn't 200.
create or replace function public.alert_check(pause_key text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r record;
  ids bigint[];
  answered int;
  bad jsonb;
begin
  select * into r from bookdude.alert_reader(pause_key);
  if r.kid is null then return jsonb_build_object('error', 'unknown'); end if;
  select s.requests into ids from bookdude.alert_sends s where s.kid_id = r.kid order by s.at desc, s.id desc limit 1;
  if ids is null then return jsonb_build_object('ok', true, 'sent', 0, 'answered', 0, 'bad', '[]'::jsonb); end if;
  select count(*), coalesce(jsonb_agg(coalesce(h.status_code::text, left(h.error_msg, 80))) filter (where h.status_code is distinct from 200), '[]')
    into answered, bad from net._http_response h where h.id = any (ids);
  return jsonb_build_object('ok', true, 'sent', cardinality(ids), 'answered', answered, 'bad', bad);
end $$;

revoke all on function public.send_alerts(text, jsonb, boolean) from public;
revoke all on function public.alert_check(text) from public;
grant execute on function public.send_alerts(text, jsonb, boolean) to anon, authenticated;
grant execute on function public.alert_check(text) to anon, authenticated;

commit;
