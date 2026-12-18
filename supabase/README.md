# The Book Dude Next database (Supabase)

Book Dude Next keeps each family's reading records in a Supabase project (free plan). This folder holds everything that
defines it. Nothing here is secret: the project address and publishable key in `project.json` are the public ones the
website itself uses. The database password and the secret/service key are never needed by Book Dude and never go in
this repo, a chat or the app.

## Files

- `001_foundation.sql`: the tables, the rules for who can see and change what, and the functions the website calls.
  It explains itself in plain words at the top and beside each part.
- `002_scores.sql`: the arcade scoreboard: each player's best on each level, and the family's board. Run it after
  `001_foundation.sql`, the same way. Scores can only be saved for yourself and only get better; the board shows
  first names, stars and scores for your own family.
- `003_timer_button.sql`: Pause and Resume from the grown-ups' screen-time alerts. One function that pauses or resumes
  a reader's screen-time clock when given her pause code (a long random code in her alerts setting, which only the
  grown-ups' alerts carry), without signing in, and does nothing else. Run it after `001_foundation.sql`.
- `004_usage.sql`: usage tracking. One table of small events (the app opened, a screen shown, a tap, a search, an
  activity, the screen-time clock, a grown-up job, a problem) and one function, `save_usage`, that a reader's device or
  a grown-up calls to add them. Her device can add events about her but never read them; only her family's grown-ups
  can read them. Events are kept 18 months. Run it after `001_foundation.sql`. Until it has been run, the app keeps
  its events on the device.
- `005_gift_notes.sql`: the grown-ups' notes on gifts. One table with one note per gift of minutes or money: why it was
  given, for her grown-ups only. The gift itself (who it is from, how much, and a message only if a grown-up shares
  one) is saved with her other things, which her devices download, so the note can't be. Run it after
  `001_foundation.sql`. Until it has been run, the app keeps each note on the grown-up's phone.
- `006_change_log.sql`: who changed what. The database writes down each change to a reader's settings that her
  grown-ups care about (reward rules, school, alerts, AR and reading goals, gifts, piano, her name, color and pets): who
  made it (a grown-up by first name, or the reader on her own device), when, and only the parts that changed, before
  and after. Nobody can add, change or remove a record; only her family's grown-ups can read it, under **Settings**,
  **Recent changes**. Kept 90 days. Run it after `001_foundation.sql`. Until it has been run, nothing is recorded.
- `007_alert_relay.sql`: the screen-time alerts go out through the family account. ntfy.sh stopped taking alerts sent
  from web pages on other sites (December 2026), so Book Dude hands them to one function, `send_alerts`, with her pause
  code, and the database sends them on to ntfy.sh with Supabase's `pg_net` add-on. It only sends to the two topics in
  her alerts setting, never the pause code to her iPad, and only the parts of an alert Book Dude uses; it keeps the
  heads-up and time's up that ntfy is holding, so the next change to the clock cancels them; at most 200 an hour.
  `alert_check` says what ntfy.sh answered (for **Send a test alert**). Run it after `001_foundation.sql`. Until it
  has been run, no alerts go out, and the app says so.
- `usage-queries.sql`: questions to ask that record in the SQL Editor, one query each and none of them changes
  anything: her searches, searches that found nothing, the first thing she starts after opening the app, time's up,
  how long grown-up jobs take, minutes per activity, her screens, and problems. The Test reader is always left out.
- `project.json`: the project's public address and publishable key.

## Setting up (the owner, once)

1. **Sign-in settings.** In the Supabase dashboard: **Authentication**, **Sign In / Providers**.
   - Turn **on** "Allow anonymous sign-ins". A reader's device uses a nameless sign-in before she types her username
     and password; on its own it can see nothing.
   - Turn **off** "Confirm email". Grown-ups prove who they are with a one-time invite code, not an emailed link
     (Supabase's free email only delivers to the project's own team, and links open in Safari, not the Home Screen app).
   - Leave the **Email** provider on, and save.
2. **Run the script.** **SQL Editor**, new query, paste all of `001_foundation.sql`, **Run**. It should say "Success.
   No rows returned". It is safe to run again any time: it never deletes a family, a reader or anything saved.
3. **Check it from outside.** `node tests/live/supabase.cjs` tries the project the way a stranger with the public key
   would, and says what is wrong if anything is.
4. **The first grown-up.** In the SQL Editor run `select bookdude.owner_invite('Our family', true);` (change the name
   in quotes to your family's; `true` switches COBOL on for it). It shows a code like `K7WQ2-MX9PD`, good for 14 days
   and one use. In Book Dude Next go to **Farty Pants Central**, **Grown-up sign-in**, **I have an invite code**, and
   sign up with your email, a password and that code: you are an admin. Invite everyone else from the app (**Make an
   invite code**), and add your readers (**Add a reader**).

To try the whole thing on the real project without touching a real family: `select bookdude.owner_invite('Dude Next
try-out', false, false);` makes a code for a try-out family whose grown-up is not an admin, `INVITE=that-code node
tests/live/account.cjs` runs the app against the project with it, and `select bookdude.owner_remove_family('Dude Next
try-out');` removes that family and everything in it afterwards.

## How people get in

- **Grown-ups** sign up with an email, a password and a one-time invite code that an admin made. No code, no account:
  the database refuses the sign-up itself. An invite either joins an existing family or starts a new one.
- **Admins** are the people who run this Book Dude. Only they can make invite codes, and only in their own family can
  an invite make another admin.
- **Readers** (kids) have no email. A grown-up in their family gives them a username and a password. Five wrong
  passwords lock the username for 15 minutes, and the wait doubles with every five more (up to a day). A grown-up
  setting a new password clears the lock and signs her out everywhere.

## Who can see what

- Not signed in: the daily check-in (`ping`) and "is this invite code good?". No table can be read.
- A reader's device: that reader's items (book records, books she added, settings). Nothing of her siblings'.
- A grown-up: the items of the readers in their own family, and the family's readers and devices.
- An admin: also the list of families and grown-ups (names only), to invite and to reset a forgotten password.
- Nobody, from the website: passwords and invite codes. Only fingerprints are stored, in tables with no access at all.
- Usage events: added by a reader's device (about her only) or a grown-up (about their own family only), read only by
  that family's grown-ups, and never changed or deleted from the website.
- Gift notes: read only by the grown-ups of her family. A grown-up adds them only about their own readers, always
  signed as themselves, and can change the words of or remove only their own. Her devices can't touch them.

`tests/db.test.cjs` proves these on a scratch Postgres (two families, grown-ups, readers, devices and a stranger), and
the **Checks** GitHub Action runs it on every push.

## When someone forgets a password

- A reader: a grown-up in her family sets a new one in the app.
- A grown-up: an admin resets them in the app and gives them the code that comes back. They sign up again with the
  same email and a new password, into the same family; nothing the family saved is touched.
- Every admin at once: run `select bookdude.owner_invite('Our family');` in the SQL Editor (with your family's exact
  name) for a new admin code. If the old email should be reused, first delete that user under **Authentication**,
  **Users**.

## Removing a family

`select bookdude.owner_remove_family('The family name');` in the SQL Editor removes a family and everything in it: its
grown-ups' sign-ins, its readers, their devices and everything they saved. There is no undo, and the website can't
call it.
