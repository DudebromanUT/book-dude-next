/* Her place: where she was in the app, kept for this visit only, so that when the app loads again in the middle of it
 * (back from a game, an update, iOS reloading it) she lands where she left off: the tab and how far down it, Explore's
 * search and how many books were showing, an open More or Settings group, a book's page, and COBOL's screen (the
 * article and how far she'd read, a test with the answers she'd picked, the chat and her unsent words).
 *
 * It lives in sessionStorage, which belongs to this visit: a game opened from the app shares it, and closing the app
 * ends it, so the next visit starts fresh, on the home tab. So does a load more than three hours after she left (the
 * iPad reloading the app overnight, say): a new day starts on Explore with the Dude's new line. It is kept for the reader
 * whose books are showing; signing in or out, or opening another reader's books, starts that one fresh. The games'
 * "Book Dude" pill goes back to the tab she came from (docs/games/arcade.js reads the tab from here). Nothing in it
 * leaves the device. */

import { UI_KEY, $, $$ } from './util.js';
import { state, PAGE } from './state.js';
import { main, sheet } from './page.js';
import { BY_ID } from './books.js';
import { openBook } from './book.js';
import { account, activeKid } from './cloud.js';
import { cobolPlace, restoreCobol } from './cobol.js';

const KEY = UI_KEY + ':place';
const KEEP = 3 * 3600e3;   // How long a place is good for.
const who = () => (account() ? account().role : 'device') + ':' + activeKid();
// Whose books this page opened with: signing in or out reloads the page, and what was on screen before belongs to them.
let openedAs = '';

// In a list of books, the first one on screen and where it sat, so the Dude's new line above the list doesn't move her.
function firstBook() {
  const el = $$('[data-act="open"][data-id]', main).find(e => e.getBoundingClientRect().bottom > 0);
  return el ? { id: el.dataset.id, top: Math.round(el.getBoundingClientRect().top) } : null;
}

/** Notes where she is. Called whenever the app might be about to go (a link out, the page hiding or closing). */
export function keepPlace() {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify({
      who: openedAs || who(), saved: Date.now(), tab: state.tab, y: Math.round(window.scrollY), at: window.scrollY > 0 ? firstBook() : null, scroll: state.scroll,
      open: $$('details[open]', main).map(d => d.id || d.dataset.group || '').filter(Boolean),
      query: state.query, limit: state.limit, filtersOpen: state.filtersOpen,
      // A book's page that is open (not another sheet), and how far down it.
      book: sheet.open && state.openId && $('#shelf-box', sheet) ? state.openId : '', bookY: Math.round(sheet.scrollTop),
      cobol: cobolPlace()
    }));
  } catch (e) { /* storage blocked: the next load starts fresh, as it always did */ }
}

/** What the last load of this visit left, once (and only for the same reader), or null. */
export function takePlace() {
  openedAs = who();
  let p = null;
  try {
    p = JSON.parse(window.sessionStorage.getItem(KEY) || 'null');
    window.sessionStorage.removeItem(KEY);
  } catch (e) { p = null; }
  return p && typeof p === 'object' && p.who === openedAs && Number.isFinite(p.saved) && Math.abs(Date.now() - p.saved) < KEEP ? p : null;
}

/** Before the first screen is drawn: what the tabs draw from (Explore's search and paging, COBOL's screen). */
export function restoreState(p) {
  if (typeof p.query === 'string') state.query = p.query.slice(0, 200);
  if (Number.isInteger(p.limit) && p.limit >= PAGE && p.limit <= 100 * PAGE) state.limit = p.limit;
  state.filtersOpen = p.filtersOpen === true;
  if (p.scroll && typeof p.scroll === 'object') {
    for (const [tab, y] of Object.entries(p.scroll)) if (/^[a-z]+$/.test(tab) && Number.isFinite(y) && y >= 0) state.scroll[tab] = y;
  }
  restoreCobol(p.cobol);
}

/** After it: on the tab she was on, the groups she had open and how far down she was, then the book's page. */
export function restoreView(p) {
  if (p.tab !== state.tab) return;
  for (const name of Array.isArray(p.open) ? p.open : []) {
    const d = $$('details', main).find(x => x.id === name || x.dataset.group === name);
    if (d) d.open = true;
  }
  let y = Number.isFinite(p.y) && p.y > 0 ? p.y : 0;
  const at = p.at && typeof p.at.id === 'string' && Number.isFinite(p.at.top) && $$('[data-act="open"][data-id]', main).find(e => e.dataset.id === p.at.id);
  if (y && at) y = Math.max(0, Math.round(at.getBoundingClientRect().top + window.scrollY - p.at.top));
  window.scrollTo(0, y);
  if (typeof p.book === 'string' && BY_ID.has(p.book)) {
    openBook(p.book);
    if (Number.isFinite(p.bookY) && p.bookY > 0) sheet.scrollTop = p.bookY;
  }
}
