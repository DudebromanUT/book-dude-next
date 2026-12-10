/* Switching tabs and redrawing the one on screen. Her tab bar has four (audit issue 15): Explore, Shelves, Progress and
 * Play. COBOL is a screen of its own, opened from Play (which stays lit while it shows), and Settings (More) opens from
 * the gear at the top of Explore, or of Today on a grown-up's phone. A grown-up's phone adds Today and opens on it; her
 * own devices never show Today. */

import { $, $$, reducedMotion } from './util.js';
import { state } from './state.js';
import { closeSheet } from './page.js';
import { freshPs, refreshBubble } from './dude-talk.js';
import { renderExplore, updateResults } from './explore.js';
import { renderShelves } from './shelves.js';
import { renderProgress } from './progress.js';
import { renderMore } from './more.js';
import { renderCobol, holdCobol } from './cobol.js';
import { renderGames } from './games.js';
import { hasToday, renderToday } from './today.js';

export const TABS = ['today', 'explore', 'shelves', 'progress', 'cobol', 'games', 'more'];

/** The tab this device opens on: Today on a grown-up's phone, Explore everywhere else. */
export const homeTab = () => (hasToday() ? 'today' : 'explore');
/** The tab an address asks for (#progress), if this device has it, or the home tab. */
export const tabFor = name => (TABS.includes(name) && (name !== 'today' || hasToday()) ? name : homeTab());

function setTabs() {
  const grown = hasToday();
  $$('.tab').forEach(t => {
    if (t.dataset.tab === 'today') t.hidden = !grown;
    if (t.dataset.tab === (state.tab === 'cobol' ? 'games' : state.tab)) t.setAttribute('aria-current', 'page');
    else t.removeAttribute('aria-current');
  });
}

/** After a grown-up job (piano, cash-in, a deposit, the AR report), redraw Today or Progress if one is showing. Piano +15
 * on the parent mode bar works from any tab, and the tab it was tapped on stays as it is. */
export function refreshJobs() {
  if (state.tab === 'today') renderToday();
  else if (state.tab === 'progress') renderProgress();
}

export function render(keepScroll) {
  const y = window.scrollY;
  setTabs();
  if (state.tab === 'explore') {
    // The P.S. says what's next, so it looks again each time Explore draws.
    freshPs();
    if (keepScroll && $('#results')) {
      updateResults();
      refreshBubble();
    } else renderExplore();
  } else if (state.tab === 'today') renderToday();
  else if (state.tab === 'shelves') renderShelves();
  else if (state.tab === 'progress') renderProgress();
  else if (state.tab === 'cobol') renderCobol(keepScroll);
  else if (state.tab === 'games') renderGames();
  else renderMore();
  if (keepScroll) window.scrollTo(0, y);
}

export function route() {
  const tab = tabFor(location.hash.slice(1));
  if (tab === state.tab && $('#main > :not(.loading)')) return;
  state.scroll[state.tab] = window.scrollY;
  // COBOL keeps her place on its screen (how far she'd read, picked answers, unsent words) for when she comes back.
  if (state.tab === 'cobol') holdCobol();
  state.tab = tab;
  render();
  window.scrollTo(0, state.scroll[tab] || 0);
}

export function goTab(tab) {
  if (tab === state.tab) { window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' }); return; }
  if (location.hash !== '#' + tab) location.hash = tab;
  else route();
}

export const actions = {
  tab: el => { closeSheet(); goTab(el.dataset.tab); }
};
