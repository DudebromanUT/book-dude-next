-- Book Dude Next: the grown-ups' notes on gifts (Phase 4B, the parent side).
--
-- HOW TO USE: run supabase/001_foundation.sql first (once). Then paste this whole file into the Supabase SQL Editor
-- and press Run. It is safe to run again: it only adds what is missing and refreshes the rules. Until it has been
-- run, the app keeps each note on the grown-up's phone and sends it once the table exists.
--
-- WHAT IT SETS UP
--   Gift notes: why a grown-up gave her a gift of minutes or money ("helped Grandma with the leaves without being
--   asked"), for her grown-ups only. The gift itself (who it is from, how much, and a message only if a grown-up chose
--   to share one) is saved with her other things, and her devices download all of those. So the note lives here, in a
--   table her devices can't open, with one note per gift.
--
-- THE RULES, in plain words
--   * Only the grown-ups of her family can read her gift notes. Her own devices can't read, add, change or remove
--     one, and nobody in another family can either.
--   * A grown-up adds notes only about the readers in their own family, and a note is always signed as the grown-up
--     who wrote it.
--   * A grown-up can change the words of their own notes, and remove them, but never anyone else's.
--   * Removing a reader removes her notes. A grown-up's removed sign-in keeps their notes, unsigned.
--   * A reader can have at most 5,000 notes, so no phone can fill the database.
--   * Nothing here changes who can see what anywhere else.

begin;

create table if not exists public.gift_notes (
  kid_id uuid not null references public.kids (id) on delete cascade,
  -- The gift's own id, the one saved with her gifts.
  gift_id text not null check (gift_id ~ '^[a-z0-9]{4,24}$'),
  grownup_id uuid references auth.users (id) on delete set null,
  note text not null check (char_length(btrim(note)) between 1 and 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (kid_id, gift_id)
);
create index if not exists gift_notes_grownup on public.gift_notes (grownup_id);

alter table public.gift_notes enable row level security;
revoke all on public.gift_notes from public, anon, authenticated;
grant select, delete on public.gift_notes to authenticated;
-- A new note names the reader, the gift and its words; the rest is filled in below. Changing a note changes its words only.
grant insert (kid_id, gift_id, note) on public.gift_notes to authenticated;
grant update (note) on public.gift_notes to authenticated;

drop policy if exists "her family's grown-ups read her gift notes" on public.gift_notes;
create policy "her family's grown-ups read her gift notes" on public.gift_notes for select to authenticated
  using (kid_id in (select k.id from public.kids k where k.family_id = (select bookdude.grownup_family())));

drop policy if exists "a grown-up adds notes as themselves" on public.gift_notes;
create policy "a grown-up adds notes as themselves" on public.gift_notes for insert to authenticated
  with check (grownup_id = (select auth.uid())
    and kid_id in (select k.id from public.kids k where k.family_id = (select bookdude.grownup_family())));

drop policy if exists "a grown-up changes only their own notes" on public.gift_notes;
create policy "a grown-up changes only their own notes" on public.gift_notes for update to authenticated
  using (grownup_id = (select auth.uid())
    and kid_id in (select k.id from public.kids k where k.family_id = (select bookdude.grownup_family())))
  with check (grownup_id = (select auth.uid())
    and kid_id in (select k.id from public.kids k where k.family_id = (select bookdude.grownup_family())));

drop policy if exists "a grown-up removes only their own notes" on public.gift_notes;
create policy "a grown-up removes only their own notes" on public.gift_notes for delete to authenticated
  using (grownup_id = (select auth.uid())
    and kid_id in (select k.id from public.kids k where k.family_id = (select bookdude.grownup_family())));

-- Before a note is saved: it is signed as whoever is saving it, its times are the database's own, and a change keeps
-- everything but the words (a signature can only go, when that grown-up's sign-in is removed). This runs before the
-- rules decide whether the save is allowed.
create or replace function bookdude.stamp_gift_note() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.note := btrim(new.note);
  if tg_op = 'INSERT' then
    new.grownup_id := (select auth.uid());
    new.created_at := now();
    if (select count(*) from public.gift_notes n where n.kid_id = new.kid_id) >= 5000 then
      raise exception 'Book Dude: this reader has too many gift notes.' using errcode = '54000';
    end if;
  else
    new.kid_id := old.kid_id; new.gift_id := old.gift_id; new.created_at := old.created_at;
    if new.grownup_id is not null then new.grownup_id := old.grownup_id; end if;
  end if;
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists stamp_gift_note on public.gift_notes;
create trigger stamp_gift_note before insert or update on public.gift_notes
  for each row execute function bookdude.stamp_gift_note();

revoke all on function bookdude.stamp_gift_note() from public, anon, authenticated;

commit;
