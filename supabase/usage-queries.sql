-- Book Dude Next: questions to ask the usage record (supabase/004_usage.sql), for the Supabase SQL Editor.
--
-- HOW TO USE: copy one query (from its comment line to its semicolon) into a new query in the SQL Editor and press
-- Run. They only read; none of them changes anything. Times are Utah time. The reader named Test (the one used on the
-- test copy) is always left out.

-- 1. What came in, by day: how many events of each kind, for each reader and for the grown-ups' phones.
select (u.at at time zone 'America/Denver')::date as day, coalesce(k.name, 'grown-ups') as who, u.kind, count(*) as events
from public.usage_events u left join public.kids k on k.id = u.kid_id
where u.at > now() - interval '14 days' and coalesce(k.name, '') <> 'Test'
group by 1, 2, 3 order by 1 desc, 2, 3;

-- 2. Her searches in Explore, newest first, with how many books each found.
select u.at at time zone 'America/Denver' as at, u.data ->> 'words' as words, (u.data ->> 'results')::int as books_found,
  nullif(u.data -> 'filters', '{}'::jsonb) as filters
from public.usage_events u join public.kids k on k.id = u.kid_id
where u.kind = 'search' and u.grownup_id is null and k.name <> 'Test'
order by u.at desc limit 100;

-- 3. Searches that found nothing: ideas for articles and books to add, most asked first.
select lower(u.data ->> 'words') as words, count(*) as times, max(u.at at time zone 'America/Denver') as last_time
from public.usage_events u join public.kids k on k.id = u.kid_id
where u.kind = 'search' and u.grownup_id is null and k.name <> 'Test'
  and (u.data ->> 'results')::int = 0 and coalesce(u.data ->> 'words', '') <> ''
group by 1 order by times desc, last_time desc;

-- 4. After each time she opens the app: the first thing she starts, and how many taps and seconds it took.
with opens as (
  select u.kid_id, u.at, lead(u.at) over (partition by u.kid_id order by u.at) as next_open
  from public.usage_events u join public.kids k on k.id = u.kid_id
  where u.kind = 'open' and u.grownup_id is null and k.name <> 'Test')
select o.at at time zone 'America/Denver' as opened, f.name as first_activity, (f.data ->> 'taps')::int as taps,
  (f.data ->> 'sinceOpen')::int as seconds
from opens o
left join lateral (
  select a.name, a.data from public.usage_events a
  where a.kid_id = o.kid_id and a.grownup_id is null and a.kind = 'activity' and a.data ->> 'phase' = 'start'
    and a.at >= o.at and (o.next_open is null or a.at < o.next_open)
  order by a.at limit 1) f on true
order by o.at desc limit 60;

-- 5. Time's up on her devices: when, and what she tapped next and how soon. seen_later is true when she wasn't there
-- as it ran out and saw the wrap-up on her next visit (time_up is then when she saw it).
select u.at at time zone 'America/Denver' as time_up, coalesce((u.data ->> 'late')::boolean, false) as seen_later,
  n.name as next_tap, extract(epoch from (n.at - u.at))::int as seconds_later
from public.usage_events u join public.kids k on k.id = u.kid_id
left join lateral (
  select t.name, t.at from public.usage_events t
  where t.kid_id = u.kid_id and t.grownup_id is null and t.kind = 'tap' and t.at > u.at order by t.at limit 1) n on true
where u.kind = 'clock' and u.name = 'up' and u.grownup_id is null and k.name <> 'Test'
order by u.at desc limit 50;

-- 6. Grown-up jobs over the last 30 days: how often, how long from opening the app (or the last job), how many taps.
select coalesce(g.name, 'on her iPad') as grownup, u.name as job, count(*) as times,
  round(avg((u.data ->> 'seconds')::numeric)) as avg_seconds, max((u.data ->> 'seconds')::int) as longest_seconds,
  round(avg((u.data ->> 'taps')::numeric), 1) as avg_taps
from public.usage_events u
left join public.grownups g on g.user_id = u.grownup_id
left join public.kids k on k.id = u.kid_id
where u.kind = 'task' and u.at > now() - interval '30 days' and coalesce(k.name, '') <> 'Test'
group by 1, 2 order by 1, times desc;

-- 7. Minutes a day on a book's page, COBOL, COBOL tests and each game.
select (u.at at time zone 'America/Denver')::date as day, u.name as activity,
  round(sum((u.data ->> 'seconds')::numeric) / 60, 1) as minutes, count(*) as times
from public.usage_events u join public.kids k on k.id = u.kid_id
where u.kind = 'activity' and u.data ->> 'phase' = 'end' and u.grownup_id is null and k.name <> 'Test'
group by 1, 2 order by 1 desc, 2;

-- 8. Her screens over the last 14 days: visits, average seconds, and how far down she scrolls (Progress especially).
select u.name as screen, count(*) as visits, round(avg((u.data ->> 'seconds')::numeric)) as avg_seconds,
  round(avg((u.data ->> 'scrolled')::numeric) * 100) as avg_percent_scrolled
from public.usage_events u join public.kids k on k.id = u.kid_id
where u.kind = 'screen' and u.grownup_id is null and k.name <> 'Test' and u.at > now() - interval '14 days'
group by 1 order by visits desc;

-- 9. Problems the app ran into, newest first.
select u.at at time zone 'America/Denver' as at, coalesce(k.name, g.name, 'a grown-up') as whose_device, u.name as problem, u.data
from public.usage_events u
left join public.kids k on k.id = u.kid_id
left join public.grownups g on g.user_id = u.grownup_id
where u.kind = 'problem' and coalesce(k.name, '') <> 'Test'
order by u.at desc limit 50;
