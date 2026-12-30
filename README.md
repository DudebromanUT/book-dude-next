# Book Dude Next

The next Book Dude, built alongside the live one (`DudebromanUT/Book-Dude`, https://dudebromanut.github.io/Book-Dude/),
which stays exactly as it is until the family moves over. This repo started as a copy of live release 10.26.08. Plans:
families with their own private data (Supabase), kids signing in with a username and password their parent sets,
cousins seeing each other's reading lists and game scores, and an arcade of Maple games, starting with Maple Madness.

It lives at https://dudebromanut.github.io/book-dude-next/ and keeps its own offline cache, database and saved
settings (all named after its address), so it never touches the live app on the same device. Its Home Screen name is
"Dude Next". Until it has its own Google script, don't paste the school quiz link into it: the copy would send its
own weekly numbers to the live script.

**The family account.** Book Dude Next opens and works without signing in, exactly like the live app: everything is
saved on the device. Under **Settings**, **Family account**, a reader signs in with a username and password
(or a grown-up with an email and password), and from then on that reader's shelves, notes, points and settings are
also saved to her family's account, so they are on every device she signs in on and survive a lost or wiped one.

- **How it saves.** The device is always the working copy, so the app never waits for the internet. Each change also
  joins a waiting list and goes up a moment later; changes from her other devices come down when the app opens, comes
  back to the front, or she taps **Save now**. When two devices changed the same thing, the newest wins. With no
  internet, changes wait on the device and go up when it is back (`docs/app/sync.js`).
- **Each reader has her own books on a device.** Signing in never mixes a reader's books with the device's own or a
  sibling's, and signing out (or a grown-up signing her out everywhere, or setting a new password) removes her copy
  from the device and leaves the device's own books alone. The built-in reading history only ever lands on a device's
  own books, never in a reader's account.
- **Grown-ups** join with a one-time invite code, add readers (first name, username, password), set a new password,
  sign a reader out everywhere, open any of their readers on their own phone, and, if they are an admin, make invite
  codes for another grown-up or a new family (`docs/app/account.js`). A signed-in grown-up isn't asked for the
  grown-up passcode.
- **Moving in from the live Book Dude:** save a backup there, open the reader here, and restore the backup. It goes
  into her account and onto her other devices.
- **The school quiz link is saved with the reader**, so a grown-up pastes it once and every device she signs in on
  gets her quizzes and COBOL. That makes her password as private as the link: anyone who signs in as her gets it.
  When a backup was last saved and the screen choices stay on each device.

**Home points.** For a book with no AR quiz (the Lottie Brooks books, say), a grown-up opens the finished book and
taps **Give points for this book**. Home points count for book money and screen time on top of the
school total and the Library tests, never as AR points; the Progress tab says how many there are and from how many
books, they are in the weekly numbers, and they travel in backups and the family account like the rest of a book's
record. With the grown-up passcode set, giving, changing and taking them back are in parent mode on her devices (a
signed-in grown-up's phone has them anytime).

**Where your points came from.** The Progress tab lists every entry that earned her points, by school year
(August 1 to July 31) or all time: each AR quiz Book Dude knows about, each Library test and think-about-it bonus, and
each home-points book, with dates and totals. Under it, **How your points are counted** adds up exactly what book money
and screen time use: the school's AR total above the starting line (or the AR quizzes entered, without a school
total), plus Book Dude tests, plus home points.

**AR points, apart from the rest.** The Progress tab's **AR points** card shows this quarter and this school year
against her goals (62.5 a quarter, 250 a year), all time, and every quarter, with Book Dude tests and home points in
their own "Other" column. Both still count for book money and screen time. AR points are counted from her AR quizzes
by date (`arReport` in `docs/core.js`), in her school's quarters (August 1, October 19, January 4, March 15 for
2026-27; `QUARTERS` in `docs/core.js`, or `arTrack.quarters` for another year). Book Dude only has points for quizzes
from the school emails or typed in, so **Grown-up: match the school's AR report** takes each quarter's total and the
all-time total from the school's report once, and keeps the difference; quizzes after that add on top.

**Asking for the money.** When she puts points in the jar for a payout, the app tells the Google script, which emails
her parents to add the money to her account (once per payout; one earned offline is told the next time the app is
online). This needs the version of `scripts/school-email/Code.gs` from this repo pasted into the Google script.

**Find the cover.** A book you add yourself can get its cover from Open Library: **Find the cover** (in the add and
edit form, or on the book's page) searches by title and author, and the cover you tap is saved into the book like a
cover photo, so it works offline and is in backups and the family account. Only that search and the cover sent to
Open Library, and only when someone taps the button.

**The arcade.** The **Games** tab lists the games, and each one is a page of its own in `docs/games/<its name>/`,
free to play any time. The first is **Maple's Big Day** (Maple Madness, from `DudebromanUT/MapleMadness`): four levels
starring Maple and Fig, in English and Spanish, exactly as it played on its own site, with its look in `game.css`, its
code in `game.js` and its two fonts shipped in the app, so it loads nothing from anywhere else and works offline.

- **Scores.** A game keeps its scores on the device through `docs/games/arcade.js`, apart for each reader and for the
  device itself. A signed-in reader is the player, and her scores are saved to her family's account with her other
  settings. Scores are never "newest wins": two sets are always put together, the best of each level, so playing on
  the iPad and on a phone never loses a star. On a device that isn't signed in, anyone types a name, as before.
- **The family scoreboard.** Whoever is signed in is the player: a reader on her own device, or a grown-up playing
  as themselves (their games never count as a reader's). Each player's best goes to the scoreboard
  (`supabase/002_scores.sql`), and the Play tab lists the family's results on every level by first name, more stars
  first, then the higher score. Only your own family is on it for now; widening it to every invited family later is
  a change to one database function.
- **Scores from the old Maple Madness site** on a device come along the first time the game opens here.
- **FIG counts against her screen-time clock** (Adam's pick, Dec 3; only FIG for now). FIG lives on its own site
  (`DudebromanUT/FIG`), with a card on the Play tab. On her devices the card opens it only while her clock runs, with
  the clock in the link (`timer.js` `clockGameLink`: the Fig-o-Clock's words, plus where to come back to). FIG shows
  the time left, says to find a stopping place at 5 minutes and 1, follows a grown-up's pause, more minutes or stop
  through her ntfy alerts, and when time's up stops the level with her run saved. With no clock running, Play says how
  it works. A grown-up's phone opens FIG as always.
- **Her Millcreek Trail trip** travels with her account too. The game marks each trip with its own id and each save
  with its time, and Book Dude keeps her newest trip in the game and in the account (`core.js` `trailMerge`: copies of
  the same trip keep the one further along the trail, two different trips the one saved last). It goes up when she's
  back in Book Dude and comes down when Book Dude opens on her other device. A grown-up's trip, and one on a device
  that isn't signed in, stay on that device, and each device keeps its own hall of fame.
- **The way back.** Every page outside the app (each game and the Fig-o-Clock) has the same back bar at the top
  left: a Book Dude pill in the app's Emerald colors, from `docs/games/back-bar.css` (the markup is at the top of
  that file). Each page keeps its own look everywhere else, follows dark mode (the Millcreek Trail is always dark,
  like an old school computer) and holds its decorative motion still when the device asks for less motion. A game's
  pill goes back to the tab she came from (Explore for the P.S., Progress for Practice with BB, Games otherwise;
  `arcade.js` reads it from her place, below), and the app puts her back where she was on it.
- **SR-71 Blackbird** is a surprise: it isn't on Play until she passes the test on the article its `after` names in `GAMES`
  (`docs/app/games.js`; today Part VI of The Cold War). The test's result tells her and opens it, and from then on it is on
  Play. To tie it to another article, change that id. A grown-up's phone always shows it. It counts on no clock.
- **Big games** (`BIG_GAMES` in `scripts/build.py`; only the SR-71 for now) aren't downloaded with the app. Each is saved whole
  in its own offline copy the first time it is opened, or from **Save for offline** on its card, and app updates leave that copy
  alone. A new version of the game downloads only the files that changed, beside the old copy, and takes over once it is all there.
- **Adding a game:** make `docs/games/<name>/` with its page, have it load `../arcade.js` and ask
  `window.BookDudeArcade.open('<name>')` for its player and its place to save (the file explains it in a few lines),
  keep scores as `{ player: { level: { stars, score } } }`, put the back bar at the top of its page, and add one
  line to `GAMES` in `docs/app/games.js`. `python3 scripts/build.py` picks the files up for offline use.

Each family's records live in a Supabase project (free plan), with rules that keep every family's data to itself.
`supabase/README.md` explains the setup, who can see what, and how people get in; `supabase/001_foundation.sql` is the
script; `tests/db.test.cjs` proves the rules on a scratch Postgres
(`BOOKDUDE_TEST_DB=postgres://postgres:postgres@127.0.0.1:5432/postgres node --test tests/db.test.cjs`);
`tests/browser/account.cjs` runs the app on two pretend devices against that same database script, with Supabase's API
played by the test; `node tests/live/supabase.cjs` checks the real project from the outside; and
`INVITE=... node tests/live/account.cjs` runs the app against the real project with a try-out family. The **Daily
check-in** GitHub Action asks the database "are you there?" once a day, so the free project never pauses.

A static, iPhone/iPad-friendly reading app for `DudebromanUT/Book-Dude`, hosted by the Book Dude from the Reading Room, an attic library full of books, with Maple the Welsh terrier, Fig the gray tabby, Bobby Joe the secretary bird, Reddy the red-tailed hawk, and BB the blanket.

The catalog includes 637 distinct books, all with descriptions, and 468 sourced AR records. The other 169 remain explicitly unresolved. Source and edition notes are available in each book's details. No account, server database, paid service, or JavaScript build dependencies are needed.

## Put it on GitHub Pages

1. The app lives in `docs/` (it starts at `docs/index.html`). `scripts/` builds the generated files and `tests/` checks them.
2. In **Settings → Pages → Build and deployment**, choose **Deploy from a branch**, select `main`, select **`/docs`**, and save.
3. Once GitHub finishes deploying (a minute or two; watch the **Actions** tab), the app is at `https://dudebromanut.github.io/book-dude-next/` unless a custom domain is configured.
4. Use HTTPS. All asset paths, the installation manifest, the service worker, and local database naming support the `/book-dude-next/` subdirectory.

The repository is public, so Pages publishes the catalog and application to anyone with the URL. Personal records are never part of the published files. The Dude's portrait and BB's drawing (`docs/img/`) and the book covers (`docs/covers/`) are part of the published site, so anyone with the link can see them. The covers are the publishers' and illustrators' artwork, kept as small thumbnails to show which book is which. Do not commit exported backups (`.gitignore` already ignores `book-dude-backup-*.json` and the older `reading-room-backup-*.json`).

GitHub's instructions: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## Install on each iPhone or iPad

1. Open the published website in Safari.
2. Tap **Share → Add to Home Screen**. Keep **Open as Web App** enabled if iOS shows that option.
3. Open the new home-screen icon while online. Wait for **Ready offline** (shown at the top of Explore, and under Settings → This device) before leaving the network.
4. Use that icon for reading and notes from then on. Safari and home-screen installations can have separate storage. If you already entered notes in Safari, save a backup there, then restore it inside the installed app.
5. Repeat on the other devices. Each has a separate journal and dashboard; no family sharing or cross-device synchronization is implemented.

A file opened from the iOS Files preview is not a reliable installation method. Host the whole `docs` folder through Pages; do not download just index.html for home-screen installation.

## What is included

- **Explore** all 637 books with search (title matches first), collection chips, and filters for AR book level, AR points, interest level, age guidance, and genre. Books she has finished, her reading history among them, live on My Shelves: Explore leaves them off its wall so it starts with books that are new to her, a search still finds them, and **Show books I finished** in Filters brings them all back. Sort by award year, title, author, level, points, Amazon rating, Open Library rating, or the original list's score. Switch between covers (standing on wooden shelves) and a list. Cards and lists show each book's Amazon rating (for example "Amazon 4.7 (88k)") and AR points; sorting by Open Library rating or the original list's score shows that score instead. The AR book level is on the book's page, which also shows the Amazon and Open Library ratings and the original list's score (it came with the list; its source was never confirmed, and it runs far lower than real reader ratings for many older books). **Ask Fig** opens a random unfinished book from the current results.
- **Find it at the library** on every book's page (catalog books and her own) opens a Salt Lake County Library catalog search for that book (its title without the subtitle, plus the author's last name, books and e-books only), in the browser. She taps **Place hold** on the right copy and logs in with her library card there; the app never sees the card or PIN. In a sample of 40 books, 37 came up on the first page of results, usually first; the rest were older titles the library does not own, and their search shows no results.
- **Share** on every book's page sends it to someone through the iPad's share sheet (Messages, Mail, AirDrop, Copy). A preview shows the message first: what she thinks, in her own words ("I just finished Hatchet by Gary Paulsen and gave it 5 stars!"), the award and AR facts, and a link that opens the book in Book Dude for whoever gets it, with no app or account needed. The link names only the book. Her stars go along unless she switches them off, and her note only if she switches it on. Books she added herself get a library search link instead, since they exist only on her device. **Share this list** on My Shelves sends a whole shelf as a numbered list, such as her Want to read list as gift ideas. Messages or Mail shows the message again before she sends it. Where there is no share sheet (some computers), Copy message and Email buttons appear instead.
- Real cover art for most books, from Open Library, with a small seal for the book's award (Newbery Medal or Honor, Beehive, Classic, Pulitzer, Printz, Carnegie, National Book Award). Books without a good cover, and books she adds without a photo, get a homemade cover in the same style. The covers ship with the site: the app saves them in the background after it is ready offline (Settings → This device shows how many are saved), and any cover not saved yet shows the homemade one. The Library's pictures are saved the same way, ahead of the covers. A cover or picture is saved once: an app update fetches only the ones that changed. Each book's page credits Open Library.
- **My Shelves**: Reading, Want to read, Finished, Paused, Favorites, and Read Books.
- **Add your own books** for anything that isn't in the catalog: title, author (optional), AR book level and points (optional; blank stays unknown), a short description, and a cover photo (optional: **Take a photo of the cover** opens the camera or photo library, and the picture is cropped to a book shape and shrunk to about 40 KB on the device; it is also on the book's page as **Take a cover photo**). Use **Add a book** on My Shelves, or search for a title and tap **Add it as my book** when nothing matches (the search text becomes the title). Added books get a "My book" seal and work like every other book: shelves, notes, ratings, quiz points, search, the Progress dashboard, and backups. They can be edited or deleted from the book's page. If the title is already in the catalog, the app offers to open that book instead.
- Private notes, reading percentage, start and finish dates, and her own 5-star rating on any book (with a word from the Dude for each star count). Her rating shows on the book's card, and Explore can sort by **My ratings**.
- Actual AR points earned, entered from quiz results; blank and zero mean different things.
- **Progress**: her week first, in about half the old length: the Pet-o-Meters (Maple's for the one goal, 62.5 AR points a quarter; Fig's Litter-Robot for spending; BB's for spelling), books ready for a quiz, the book money jar, screen time and piano. The details wait under **More**, which opens with a tap and stays open while she picks a period: AR points by quarter and school year, where her points came from, the points and books for a year or all time with a month-by-month chart (points by quiz date, books finished by finish date), and progress through each award collection. The old calendar-year goal ring is gone; any goal saved there stays in her settings, unused.
- Earned points are counted by quiz date; books finished are counted by completion date. Currently reading is always a present-day count. Undated completions count only in All time.
- Awaiting quiz entry means finished books without an entered quiz result. Their known available points are shown separately; unknown values are never counted as zero-value books.
- A book has one current quiz-result entry. Edit it to correct that result. Multiple attempts and repeated readings are not separate ledger entries in this version.
- **Spend your points** (Progress): every 10 points she earns is her choice, $10 into the Book Money Jar or 60 minutes of screen time, mixed however she likes. Until she reaches the next 10, a line shows how close she is. She can move them any time, too: **Move $10 to screen time** on the jar and **Move 60 minutes to the jar** on the screen-time card, until the money is deposited or the minutes are marked as given. Points she earned before she could choose stayed in the jar. A grown-up can fix a mistaken tap under Settings (**Her choices**). With only one of the two switched on, every point goes straight to it.
- **Book Money Jar** (Progress): $1 per point she puts in the jar, paid out every 10 points: $10 into her Greenlight account (it was $100 for Barnes & Noble until October 2026; a jar still on those settings switched over once, and a grown-up's own settings stay). Greenlight has no API for families, so the money moves by hand: the jar shows what's waiting ("$10 waiting"), a grown-up sends it in Greenlight, then taps **mark as deposited**, which clears everything waiting at once. Greenlight can make it money she can spend only at Barnes & Noble. The jar fills with coins, cracks jokes as it fills, and celebrates each payout. Dollars per point, points per payout, where the money goes, the payouts already made, and whether the jar shows at all are under Settings → Book money and screen time; dollars per point 0 switches to a non-money reward. Points come from the quiz results entered in the app (honor system), or, with **Points from school** turned on, from her total on the school's AR report: a grown-up types the total in (under Settings, or **update school points** on the jar for the weekly check-in), and only points above a starting line count. The starting line is her total when the deal started, or 0 to count the whole school year. Quizzes that arrive from the school's emails count right away on top of the last total typed in (the jar says "plus 4 points from 2 new quizzes"); the next total a grown-up types already includes them, so they stop counting separately and nothing counts twice. A quiz dated before that total's day is treated as already in it.
- **Screen time** (Progress): 60 minutes for each 10 points she spends on it, plus 30 extra minutes for each book from the Reading Room list she finishes. Bridge to Terabithia earns its own 60 extra minutes instead of the 30 (its cards show **+60 min**); books she adds herself earn no extra. Extras count only for books finished on or after the day screen time started on that device, so books she finished earlier don't count. Each book's page says what finishing it earns. Minutes add up until she taps **Cash in** (Friday after school through Sunday, once piano is done) and a grown-up approves it with the passcode right there, picking how many she's using (15, 30, 60, or all; 30 is the highlighted choice); the rest stays saved. The minutes, the extras, the start date, the minutes already given, and whether it shows at all are under Settings → Book money and screen time.
- **The clock** (every tab, while screen time runs): cashing in starts one clock for the family, a slim line at the top of every tab with the minutes left, when it ends, and a bar that drains. On her device a tap on the line opens a box with **Open the Fig-o-Clock** (full screen, works offline, and it keeps the screen awake while the clock runs, to stand by the TV; from the iPad's Home Screen that needs iPadOS 18.4 or later) and the grown-ups' Pause, +15 and Stop (with the passcode set, in parent mode). On a grown-up's signed-in phone those three buttons sit in the line itself. +15 takes up to 15 more minutes from her bank, like a cash-in. With 5 minutes left the line turns amber and says to find a good stopping place, and with 1 minute left to save and wrap up, with two soft notes on her device. When time runs out her device shows a short wrap-up instead of an alarm: minutes used, minutes saved for later, and one thing to do next. If she wasn't there, it waits for her next visit (up to 12 hours). The line says "Done for now" for 10 minutes. Cashing in reminds grown-ups to add the same minutes in Nintendo's Parental Controls app when she plays on the Switch.
- **The talking Dude** (with a Claude API key in the Google script; see `scripts/school-email/README.md`): a Dude joke for each new school quiz, a Sunday email to her parents with her week and dinner-table questions (from a different member of the crew each week), **What should I read next?** (three picks from books right for her age that she hasn't read, with the Dude's reasons), and **COBOL**, a kid-safe AI helper on its own tab, an IBM 3270 mainframe terminal that opens on a main menu (1 chat, 2 Library, 3 tests): it calls her "Human" (her name never goes to Claude), answers appear whole (no typing bubble, no voice, no pictures), nothing rewards chatting longer, a line that never scrolls away says "This is an AI. Mom and Dad can read these chats.", a small yellow **Talk to a grown-up** button is always there (it tells her to go talk to Mom or Dad and emails them right away), a soft timer suggests breaks, and function keys work like a mainframe's (PF1 LIBRARY, PF3 EXIT back one step toward the menu, PF5 SOUND). The tab is always there; when the chat can't take messages it says why (not set up on this device, connecting, no connection, switched off, after hours by the iPad's clock, or done for the day), and it asks the script again when she opens COBOL and after a few minutes away. The script adds hours, a daily limit, no personal details, her parents' instructions (`scripts/school-email/cobol-prompt.md`), a log in a Google Sheet, an email when something worries it, and the week's chats in the Sunday email (a summary, everything flagged, and the whole log). Book Dude only asks and shows (`docs/app/dude-ai.js`, `docs/app/cobol.js`); the script holds the key and checks every rule. None of it shows until the script says Claude is on, and a grown-up can turn the chat off. While the chat can take messages, **Ask COBOL** on a book's page ("Tell me about “Holes” by Louis Sachar. No spoilers, please.") and on a search that finds nothing ("I’m looking for a book about …. Do you know any?") opens the chat with those words in its box, for her to change or send; nothing goes to COBOL until she presses Enter.
- **COBOL's Library and tests**: options 2 and 3 in COBOL (opened from the Play tab, or PF1), with no Claude needed to read or take a test. The Library holds short knowledge articles (`docs/app/library.js`; how to write one is in `library/GUIDE.md`). Articles titled "The Cold War, Part I: …" and so on are a series: one line in the Library and in Tests, with a cell for each part she has passed, that opens the parts in order with the next one marked. An article, a test and its result fill the screen, with the keys always in sight and only the words scrolling; the visiting friend stays off those screens. The top line says which page she is on, **Take the test** lights up at the end, and an article she left partway opens where she stopped, on that device, on any later day (the list shows the page). After a test, each question she missed links to its section, and a series offers the next part. A section can have a map (an SVG in `docs/maps/`) and an image (in `docs/pictures/`), sized to fit the screen with the caption and saved for offline use; she taps one to enlarge it, and a test question that starts with "Look at the map" or "Look at the picture" has a button that opens it. COBOL's history file stays there to read any time, with no test, and also opens from the end of About the Dude. An article can have a test: a short one (up to 700 words) has 10 questions, 8 to pass, for 2 points; a long one (701 to 2,200 words) has 15, 12 to pass, for 4. Points are earned once per test (record `exam:<id>`), counted like AR points, kept in backups, and added on top of a school total; she can retake it and sees her score and what to reread, never the answers. Every test ends with a think-about-it question with no right answer: a sentence or two (at least 20 letters) earns 1 bonus point once (`exam:<id>:think`), passed or not, and COBOL replies to her idea through the script (after hours her answer is saved and COBOL replies the next time it is open). Her answers and COBOL's replies are in the Sunday email under "What she thought". The old COBOL history test is retired; points she earned from it (`exam:cobol`) stay.
- **Quiz emails from school**: a Google script in the account that gets her Renaissance quiz emails (`scripts/school-email`, setup in its README) copies each new result once a day at 3 p.m. and serves them at a private link. A grown-up pastes that link into Settings (it stays on her iPad). Each time the app opens online, new quizzes land: the book is marked Finished with her points and % score, or added to Read Books first. Points typed in by hand are never changed, and nothing lands twice.
- **Reading history**: her AR quizzes since kindergarten (658 of them, from the school's list) built into the site (`docs/history.json`, so her titles and scores are public). The first time a device opens the app, they land on her shelves once; a book she already has there keeps her own copy, and a device that can't load the file tries again next time. Each is a Finished book with her quiz score ("Quiz 90%"); the month it was finished where the list had one (shown as "Finished Oct 2026"); and author, year, pages and cover from Open Library. Those covers show only while online. The 21 that are already in the catalog use the catalog's page. History books count toward the Progress tab and the chart, never toward book money or minutes, and they never show as waiting for a quiz. About 30 of the Dude's jokes are about her books.
- **Grown-up passcode and parent mode** (Settings): an optional 4-digit passcode, set under Settings → Book money and screen time. Once it's set, the grown-up controls on her devices (marking book money deposited, school points, cash in anyway, piano check-offs, matching the AR report, the clock's Pause, +15 and Stop, home points, fixing a quiz result, restoring a backup, and the grown-up settings) wait in **parent mode**: Settings → **Open parent mode**, then the passcode. A bar across the top says it's on. It ends with **Done**, after 5 minutes without a tap, or when the device sleeps or switches apps, and a box a grown-up left open closes with it. Opening parent mode always takes the passcode. What she asks for herself, cashing in screen time and saving a quiz result, asks for the passcode right there and doesn't open parent mode; another approval in the next 5 minutes doesn't ask again. A device signed in to the family account as a grown-up never asks and has no parent mode. Five wrong tries in a row make it wait 5 minutes. The passcode is saved as a fingerprint, not the four digits, and travels with backups and the family account. It keeps things honest rather than truly locked: on a device that isn't signed in to the family account, **Forgot the passcode?** lets anyone reset it, and the settings then show the day it was reset; signed in, a grown-up changes it from their own phone (Settings → Rewards → Change passcode) and the new one reaches her devices by itself. With no passcode, the grown-up controls show on her screens as they always did.
- **The Dude**: a speech bubble on Explore with a new joke every time the app opens (or comes back after 30 seconds away). About 100 lines are shuffled like a deck so none repeats until all have played; most are jokes about books in the catalog with a link to that book, and books on her shelves come up a little more often. A P.S. under the joke says what's next, with a button that goes there: book money waiting (to the jar on Progress), points to spend (to Fig's Litter-Robot), screen time waiting Friday through Sunday (to the screen-time card), or quiz points to add (to the book's page). With nothing waiting, her book (or how close she is to the next reward), COBOL's next Library file with a test she hasn't passed (only during COBOL's hours of operation), and Spelling BB (on a day she hasn't spelled yet) take turns, one each day; with nothing at all, Fig picks a book. A gift from a grown-up is told once, in words only. Tap the bubble for another joke.
- **Her place**: when the app loads again in the middle of a visit (back from a game, an update, or iOS reloading it), she lands where she was: the same tab, as far down as she was, with Explore's search, the books that were showing and a book's page she had open, More or Settings groups she had open, and COBOL's screen (the article and how far she'd read, a test with the answers she'd picked, the chat so far and words she hadn't sent). COBOL also keeps all of that while she visits other tabs. It is kept for the visit only (`sessionStorage`, on the device), so opening the app again starts fresh on the home tab, and so does signing in or out or opening another reader's books. The exception is how far she has read in a Library article, which the device remembers until she passes its test (signing out clears it).
- **Endings with a next step**: finishing a book shows, on its page, what she did, what it adds up to (her books this year, screen time it earned, the AR quiz to take) and a next step: the book she's reading, or Fig picks one. Spending 10 points shows the same in Fig's card for five minutes: what went where, the jar or her bank, and what's next (more to spend, the jar to show a grown-up, minutes to cash in, or her book). A toast while a box or sheet is open goes above it instead of covering what it says.
- **The offline dot**: when the device has no internet, a small "Offline" pill sits after the greeting on every tab ("Not saved yet" when there's internet but the family account can't be reached). Tapping it says what still works (her books, points, COBOL's Library and tests, the games) and what comes back with the internet (COBOL's chat, the family scoreboard, new quizzes, new covers). Nothing shows while everything can connect.
- **Visiting pets**: one small pet comes by each time the app opens, taking turns: BB the blanket (a hand drawing, in `docs/img/bb.webp`), Bobby Joe the secretary bird, Maple, Fig, Reddy the red-tailed hawk, and Gerald the octopus, who shuffles along on his arms. Walkers stand on the tab bar (or the bottom of the screen on iPad) and wander now and then; Reddy swoops in, perches, and flies to a new spot. Tap a pet for a line from it. Only the pet itself takes taps, so it never blocks the app. Settings → Make it yours → **Visiting pets** turns them off. With Reduce Motion on, the pet sits still.
- **The crew in the speech bubble**: on Explore the crew takes turns talking under the Dude's picture (each crew member once and the Dude twice in every round, nobody twice in a row), with the speaker's small face and name on top. The P.S. under it is signed by whoever's job it is: Bobby Joe for points, the jar and quizzes, Fig for screen time and the book she's reading. A quiz joke from the school script is still the Dude's.
- **Meet the crew**: the crew with their jobs (BB, Head of Spelling; Bobby Joe, Head of Points; Maple, Gamemaster; Fig, Head of Naps, who runs the clock; Reddy, Head of Lookout, who runs the search; Gerald, Head of Mischief; and the Dude, Head of Cardigans), the six rules of the Reading Room, COBOL's history file, and the Dude's whole story one tap away (the night of the tesseract and the beans, his 23 careers, Napoleon, Shakespeare's bear, jazz, the shirt, and his Word Hoard: vocabulary words in bold through the story, collected as chips at the end). It is under Settings and behind the Dude's picture on Explore.
- **The welcome**: the first time the app opens for a brand-new reader, the crew says hello in three short steps, each meant to fit one phone screen: who they are and their jobs; how points come in and what 10 of them buy (from the reward settings), the Games tab and Spelling BB's gems, and COBOL's Library; and four books to pick from (middle grade books rated 4.7 or better on Amazon by the most readers, leaving out any she finished), with Reddy and the search box for anything else. Meet the crew is one tap away from the first step, and Skip closes it.
- **Today** (a grown-up's phone only): a phone signed in to the family account as a grown-up opens on Today, one screen with her bank and the clock (Cash in), what she did today, newest first, each line with its time (books finished and started, quiz and home points, spelling words, and from her devices' usage record, COBOL, the books she looked at, her searches and her time in Book Dude), and what's waiting for a grown-up (piano today, book money to deposit, the AR report to match), each a tap away. The line under the title says when her device last sent anything. A time there is one Book Dude knows, never a guess: an AR quiz says when it was added and home points when they were given, and a line whose time isn't known has none. There the tab bar swaps Settings for Today, and Settings opens from Today's gear. Her own devices never show it (`docs/app/today.js`).
- **Gifts** (from Today): Gift 30 and Gift 60 start the clock (or add to it) any day with minutes that don't come from her bank: gift minutes count down first, and any not used end with the clock, while her own still go back to her bank. **Give…** gives other amounts, or money, which goes in Bobby Joe's ledger (send it in Greenlight or hand it over). Each gift says who it's from (Dad, Mom, or Mom and Dad; a phone remembers which) and asks why: that note is for the grown-ups only, kept in the account's `gift_notes` table, which her devices can't read (`supabase/005_gift_notes.sql`), unless "Show her why too" is on. A money gift can be taken back from Today. On her devices, the clock line says who its gift minutes are from, Bobby Joe tells her about each gift once in the Dude's speech bubble, and money gifts show in the jar's ledger on Progress (`docs/app/gifts.js`).
- **Bringing a device's books along**: when she signs in on a device that already has books of its own, a grown-up there is asked once whether they come into her account. It works like restoring a backup made on that device a moment ago: her account keeps the newer copy of each book, piano check-offs come too (the higher count for each day), and so do settings her account doesn't have yet. Nothing on the device is deleted, and the reading history that comes with the app stays out unless it was changed there (`backup.js`, `offerCarry`).
- **Settings** (the last tab; on a grown-up's phone, the gear on Today): the reader's name (used in greetings), a color (emerald, the default and her favorite; leather, the old default; rug red, brass, ivy, teal, navy, plum, or berry), backup and restore, device status, and notes about the data. With the grown-up passcode set, the grown-up settings and restoring a backup on her devices are in parent mode, which shows the same four groups as a grown-up's phone. On a grown-up's phone it's setup only, in four groups that open with a tap, each with one plain sentence: **Rewards** (book money, screen time, her choices and the passcode), **School** (the quiz email link and her AR report total), **Alerts**, and **Family and this device** (the family account, backups, this device, the books and privacy). There the minutes already given become **Correct her bank**, 15 minutes a tap, for fixing a mistake like minutes she used without the clock; Cash in and Stop keep her bank right by themselves. Her name, color and pets, and meeting the crew, stay on her own devices.
- JSON backup and restore (including added books and their cover photos). On iPhone and iPad, **Save a backup** opens the share sheet (choose **Save to Files**). Restore shows what will change before it changes anything, merges newer book records, and preserves newer device records. Annual goals already on the device take precedence. Unknown book records are retained in backups and totals.
- Compatibility with the earlier reading-list version 1/2 JSON backups. Old notes and checkmarks migrate on import; they never become earned quiz points automatically.
- Offline app and catalog after installation; external source links require a connection.
- Dark mode, larger touch controls, safe-area spacing, accessible labels, reduced-motion support, and celebrations sized to what she did: a sparkle from the stars for a 5 star rating or from home points, confetti for a finished book, a quiz result, new school points, a Library test or Spelling BB points, two bursts when book money pays out, and a pet party when she spends 10 points (none of them move with reduced motion).

## Privacy and storage

The app uses IndexedDB for personal records. The service worker caches only the application, the public catalog, the covers, and the Library's pictures. There are no outside analytics, remote fonts, remote cover-image requests (covers are files on the same site), or personal-data upload APIs. The app keeps its own usage record for the family's grown-ups (`docs/app/usage.js`): screens, taps, Explore searches, activities and the screen-time clock, never notes, chats or anything else typed. It goes only to the family's own account (`supabase/004_usage.sql`), where only the grown-ups can read it, and stays on a device that isn't signed in. **Find it at the library** is an ordinary link: it sends a book's title and author's last name to the library catalog only when she taps it. **Share** hands a message to the iPad's share sheet only when she taps it; she picks the app and the person and sends it herself. Who she can message is set on the iPad in Screen Time (Communication Limits). A strict Content Security Policy blocks scripts and styles from anywhere else.

Local data is not encrypted by this application. Anyone with access to the unlocked device/browser can see it. Database names are separated by site path, but browsers isolate storage by **origin**, not repository: other trusted code hosted under the same `dudebromanut.github.io` origin can access origin storage. Use a dedicated domain if you later host untrusted apps on that origin.

The browser may decline a persistent-storage request. Clearing website data, deleting an installation, device loss, or storage eviction can lose records. Save backups periodically (the Progress tab reminds you after 30 days) and before changing devices or website address. Save backups in a private Files/iCloud Drive location. The backup file contains notes in plain text.

Changing the site address/path or opening the app in another browser creates a separate journal. Save a backup from the old location and restore it in the new one. For a device that isn't signed in, backups are the transfer mechanism. A reader signed in to a family account has her books in the account too (see **The family account** at the top): only her own family's sign-ins can read them, the publishable key in the site can't, and nothing is sent anywhere until someone signs in.

## Change the crew, the Dude's story or his sayings

The crew lives in `docs/crew.js`, one entry per character: name, kind, job title, picture, a sentence for Meet the crew, the lines they say in the speech bubble and on a visit, the P.S. topics they sign, and how they walk by if they visit. **Adding a character takes one entry** (an id, a name, a picture in `docs/img/` and a few lines; add `visits` to have them walk by now and then); the top of the file explains each field, and `tests/crew.test.cjs` checks the list. The drawn pets (Bobby Joe, Reddy, Gerald, and the walking Maple and Fig) are drawings in `docs/pets.js`.

Everything the Dude himself says lives in `docs/dude.js`: the dog's and cat's names (`dog`, `cat`), his one-liners (`sayings`), jokes about catalog books (`bookJokes`, keyed by the book's exact title), the top of Meet the crew (`crewIntro`) and its `rules`, his whole `story` (wrap a word in **double asterisks** to make it a bold vocabulary word), and the jar's jokes (`jar`, `jarFull`, `facts`). `{dog}` and `{cat}` in any text are replaced with the names. Edit either file, then run `python3 scripts/build.py` so installed apps offer the update.

The portrait and its crops are in `docs/img/` (`dude.jpg`, `dude-face.jpg`, `dog.jpg`, `cat.jpg`), and the home-screen icons are in `docs/icons/`. Replacing any of them also needs `python3 scripts/build.py`.

## Book covers

`scripts/covers.py` finds the covers. It looks each book up on Open Library, skips other-language editions, movie tie-ins, audiobooks, large print, plain cloth bindings, and odd shapes, and saves a 280-pixel WebP thumbnail (about 13 KB) in `docs/covers/`. Its choices are kept in `scripts/covers.json`. It needs Python 3 with Pillow (`pip install Pillow`) and internet access; the app and the build never contact Open Library.

- `python3 scripts/covers.py` finds covers for books that have no decision yet (for example, books just added to the CSV).
- `python3 scripts/covers.py --use BOOK_ID NUMBER` uses a specific Open Library cover. The number is in the cover's address: `covers.openlibrary.org/b/id/NUMBER-L.jpg`.
- `python3 scripts/covers.py --none BOOK_ID` keeps the homemade cover for a book.
- `python3 scripts/covers.py --redo BOOK_ID` looks a book up again.

Then run `python3 scripts/build.py`. Cover file names are hashes of the pictures, so a changed cover reaches installed apps as a new file.

## Open Library ratings

`python3 scripts/ratings.py` fetches each book's reader rating from Open Library (the same work chosen for its cover) into four columns of `docs/books.csv`: `ol_work`, `ol_rating` (average out of 5), `ol_ratings` (how many readers rated it), and `ol_checked` (the day it was fetched). Run it now and then, since ratings change, then run `python3 scripts/build.py`. Each book's page shows the rating with a link to Open Library. **Highest Open Library rating** in Explore's sort ranks books with at least 5 ratings by their average first, then books with fewer ratings, then books nobody has rated; while that sort is on, the cards show the Open Library rating and how many ratings it has instead of the community score.

## Amazon ratings

`python3 scripts/amazon.py` fetches each book's Amazon star rating through Amazon Scraper API (amazonscraperapi.com, a paid service with a free starter allowance; each successful lookup costs about $0.0009 and failed lookups are free) into four columns of `docs/books.csv`: `amz_asin` (the Amazon product), `amz_rating`, `amz_ratings` (how many ratings, across all of the book's formats), and `amz_checked`. It looks a book up by its `isbn10` and falls back to a title-and-author search. Books checked before are skipped unless you pass `--redo`. The service collects Amazon's public pages, which Amazon's own terms do not allow; no Amazon account is involved.

The API key comes from the `AMAZON_SCRAPER_API_KEY` environment variable: set it in the cloud environment's settings (Network secrets, or an environment variable), never in a file in this repository. Each book's page shows the Amazon rating with a link to the book on Amazon. **Highest Amazon rating** in Explore's sort ranks books with at least 20 ratings first, highest rating first and more ratings breaking ties; while that sort is on, the cards show it (for example "Amazon 4.8 (34k)").

## ISBNs

`python3 scripts/isbns.py` gives each book an ISBN in `docs/books.csv` (`isbn13`, plus `isbn10` when there is one; for a print book the 10-digit ISBN is usually also its Amazon product number). It picks one English print edition from the book's Open Library work: the edition whose cover the app shows when it qualifies, otherwise a recent paperback or hardcover from the English-language ISBN groups that US and UK stores list (978-0, 978-1, 979-8). Audiobooks, e-books, large print, study guides, library rebinds, and editions that are probably translations are skipped. Books that already have an ISBN keep it, so a hand-typed ISBN is never replaced; `--redo` picks again for every book. About 40 books have none: the newest titles that are not on Open Library yet, and out-of-print books from before ISBNs existed. Each book's page shows its ISBN, and `build.py` rejects an ISBN whose check digit is wrong.

The Open Library work in `ol_work` is the source of truth for ratings and ISBNs. The scripts match books by title, author, and edition (which finds books Open Library files under another title, such as *Dragon Rider* under its German title) and prefer the work with the most editions, since duplicates and stray records usually have one or two. To fix a wrong match, put the right `OL...W` in `ol_work` and run `ratings.py` and `isbns.py --redo`.

## Update the book catalog

1. Edit `docs/books.csv`. **Keep each existing `book_id` unchanged**, even when correcting a title or author. For a genuinely new book, leave `book_id` blank and the build assigns a new unique one (written back into the CSV). IDs starting with `mine:` are reserved for books added in the app.
2. Run `python3 scripts/build.py` from any directory with Python 3 available. This regenerates `docs/catalog.js` and `docs/sw.js` together, and stops with a readable list if a row has a problem (duplicate ID, non-numeric points, points without a source link, and so on).
3. Commit and push the changed CSV, catalog.js, and sw.js files. Changes to HTML/CSS/JS/icons also require running build.py so the offline version updates. New books get the homemade cover until you run `scripts/covers.py` (see Book covers).
4. Installed apps check for updates when opened online. Tap **Update app** when the banner appears. Saved notes live in a separate database and are not overwritten by catalog updates.

Do not manually edit generated catalog.js or sw.js. No automatic fetching of AR information is performed. The source CSV still contains unverified supplied ratings and incomplete age/genre data; the app labels them accordingly.

## Where the code lives

The app is plain HTML, CSS, and JavaScript with no frameworks or outside libraries; GitHub Pages serves `docs/` as it is.

| File | What it is |
|---|---|
| `docs/index.html` | The page itself: the tab bar, the sheet and confirm boxes, and the scripts it loads |
| `docs/styles.css` | The look |
| `docs/core.js` | Points math, dates, records, and backup checking (no screen code, so the tests run it in Node) |
| `docs/catalog.js` | The book list, generated from `docs/books.csv` by `scripts/build.py` |
| `docs/crew.js` | The crew: one entry per character |
| `docs/dude.js` | Everything the Dude himself says |
| `docs/pets.js` | The visiting pets and their drawings |
| `docs/app/` | The screens and everything behind them, one file per part (below) |
| `docs/sw.js` | The offline service worker, generated from `scripts/sw.template.js` |

In `docs/app/`:

| To change | Open |
|---|---|
| What happens when the app opens | `main.js` |
| The Explore tab: search, filters, sorting, and the wall of books | `explore.js` |
| The My Shelves tab | `shelves.js` |
| The Progress tab: her week up top, and the details (points by period, the chart, collections) under More | `progress.js` |
| Settings: name, color, the pets switch, and how the device is doing; on a grown-up's phone, setup in four groups | `more.js` |
| A book's page: shelf buttons, rating, notes, the quiz result, and the library link | `book.js` |
| Books she adds: the form, cover photos, editing, and deleting | `my-books.js` |
| Sharing a book or a shelf: the message, its preview, and the share sheet | `share.js` |
| Her choices of money or minutes, the book money jar, screen time, points from school, and their grown-up settings | `money.js` |
| The grown-up passcode (asking for it, setting, changing and resetting it) and parent mode on her devices | `grownup.js` |
| The speech bubble (the crew takes turns), the P.S. line and its signer, and Meet the crew (the words are in `docs/crew.js` and `docs/dude.js`) | `dude-talk.js` |
| The welcome a brand-new reader sees first: three steps from the crew | `welcome.js` |
| Covers, tags, cards, and list rows that every screen uses | `cards.js` |
| Saving a backup and restoring one | `backup.js` |
| Working offline, saving covers, the "new version" banner, and the offline dot on every tab | `offline.js` |
| Switching tabs | `tabs.js` |
| Her place: back from a game or after a reload in the same visit, she lands where she was | `place.js` |
| Today, the first screen on a grown-up's phone | `today.js` |
| Gifts of minutes and money, and the grown-ups' notes on them | `gifts.js` |
| The book list as the screens use it, and the filter and sort choices | `books.js` |
| The app's state and saving to the device (IndexedDB), with a database per reader and the list of changes waiting to go up | `state.js` |
| The family account: who is signed in on this device, signing in and out, asking the account's API | `cloud.js`, `config.js` |
| Saving a reader's books to her family's account and bringing changes back | `sync.js` |
| The Play tab (COBOL first), the list of games, and keeping a reader's scores in her account | `games.js` (the games are in `docs/games/`) |
| The Family account panel: sign-in boxes, a grown-up's readers, passwords and invite codes | `account.js` |
| Toasts (above an open box or sheet), celebrations in three sizes, and the sheet and confirm boxes | `page.js` |
| Shared helpers and icons | `util.js`, `icons.js` |
| How taps, typing, and forms reach the right file | `events.js` |
| The usage record for the grown-ups: what is noted, kept on the device, and sent to the family account | `usage.js` |

Each file lists what it uses from the others at the top (`import`). A button's HTML names what it does (`data-act="fav"`), and the same file's `actions` list holds that name and its code; typing, changed fields, and form submits work the same way (`inputs`, `changes`, `submits`). `events.js` gathers those lists, so adding a button or a field touches only the file that draws it. `scripts/build.py` adds every file in `docs/app` to the offline list automatically; a new file needs an `import` from a file that is already used.

## Verification

**App version.** Settings → This device says which version a device is running ("App version 10.26"). The first release of a month is MM.YY (10.26 = October 2026); each release after it that month adds .01, .02, .03 (10.26.01). It lives in `docs/app/version.js`: change it with every deploy, and `python3 scripts/build.py` checks its form. When the app opens and a new version has already downloaded (or finishes downloading in the first 30 seconds, with nothing open or being typed), it switches over by itself; after that, the "Update app" banner asks.

Run `node --test tests/core.test.cjs tests/offline.test.cjs tests/custom-books.test.cjs tests/rewards.test.cjs tests/covers.test.cjs tests/modules.test.cjs tests/school-email.test.cjs tests/school-script.test.cjs tests/library.test.cjs tests/sync.test.cjs tests/crew.test.cjs tests/gifts.test.cjs tests/trail.test.cjs tests/big-games.test.cjs`, `npx eslint docs/app`, `python3 scripts/build.py --check`, `node tests/browser/clickthrough.cjs`, `node tests/browser/history.cjs` (the built-in reading history lands once, keeps her own copies, and works offline), `node tests/browser/school-email.cjs` (quiz results from the school's emails land once, keep points typed by hand, and add books not in the app), `node tests/browser/update.cjs` (the app version shows, and a new version switches over), and `node tests/browser/dude-ai.cjs` (the jokes, picks and COBOL with its Library, tests, think-about-it bonus and Ask COBOL, with the Google script played by the test). `node tests/browser/library-maps.cjs` covers maps and pictures in Library articles and their tests, and `node tests/browser/library-series.cjs` a series and reading a long article (every map and picture fits on an iPad mini both ways and on a phone, and shows with no internet; her place is kept; and a test leads to the next part). `node tests/browser/games.cjs`, `node tests/browser/sr-71.cjs` covers the Games tab and Maple's Big Day (it opens, plays, keeps scores and works offline) and Fig-o-Clock opening offline, `node tests/browser/whats-next.cjs` the P.S. as what's next (where each button goes, and the daily turns), `node tests/browser/her-place.cjs` her place across a game and a reload, `node tests/browser/endings.cjs` the endings of a finished book and a spend, toasts over boxes, and the offline dot, and `node tests/browser/parent-mode.cjs` parent mode on her iPad: the grown-up controls behind it, approvals right there, and how it ends. `node --test tests/sync.test.cjs` covers how saved things are written for the account and which copy wins, and, with a scratch Postgres (`BOOKDUDE_TEST_DB`, above), `node --test tests/db.test.cjs` and `node tests/browser/account.cjs` cover the database rules and the family account on two devices. The **Checks** GitHub Action runs all of them on every push.

`tests/browser/clickthrough.cjs` opens the app on a phone-sized screen in Chromium and goes through every feature the way she would: the crew's welcome, the pets, search, every filter and sort, a book's page (shelf buttons, rating, notes, quiz points, the library link), adding, editing, photographing, and deleting her own book, goals, book money, backup and restore, and the update button. It writes down what each of its 203 steps shows and compares that with `tests/browser/clickthrough.expected.txt`; any difference fails and is listed line by line. Every run is the same (the clock starts at 9:30 a.m. on October 9, 2026 in Utah, and "random" picks repeat), so a difference means the app changed. After a deliberate change, run `UPDATE=1 node tests/browser/clickthrough.cjs` and check the diff of the `.txt` file before committing it; book data shows up in the results, so updating `docs/books.csv` or the ratings changes it too. It needs Playwright: `npm install --no-save playwright@1.56.1 && npx playwright install chromium`. `THROTTLE=4` runs it on a computer slowed down four times, to check it still passes on a slow one.

The tests cover points calculations, date handling, backup migration/validation, added books (validation, totals, backup round-trip, restore merging), book-money math and settings, cover files and saving covers and Library pictures in the background (including offline and after updates), stable catalog IDs, service-worker cache boundaries, and that the files in `docs/app` fit together (every `import` names something another file really provides, `main.js` reaches every file, and every file is saved for offline). The lint step catches a name used in a file without being defined or imported there. Live iOS installation, Safari layout, and the deployed GitHub Pages origin still need a device check after publication.

## Quick device check after publishing

Add a note and record an actual points result, close/reopen the home-screen app, and confirm both remain. Turn on airplane mode and confirm the catalog still opens. Save a backup and restore it on a second test installation. Verify the other family member's device starts with an empty journal.
