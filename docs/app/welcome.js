/* The welcome a brand-new reader sees first (main.js opens it once, on a device with no books of hers yet): three short
 * steps from the crew. Who they are; how points, games and COBOL work; and a first book to pick. Meet the crew, with
 * the Dude's whole story, is one tap away here, and stays on the Dude's picture and in Settings. */
import { C, esc, CREW, fill } from './util.js';
import { icon } from './icons.js';
import { state, saveSetting } from './state.js';
import { sheet, sheetBar } from './page.js';
import { CATALOG_BOOKS } from './books.js';
import { card } from './cards.js';
import { faceHtml } from './dude-talk.js';
import { money } from './money.js';
import { chatOn } from './dude-ai.js';

const STEPS = 3;
let step = 1;
const crew = id => CREW.find(c => c.id === id);

// Four books readers love, for a first pick: middle grade, rated 4.7 or better on Amazon by the most readers, and
// not finished yet.
function firstBooks() {
  const done = b => { const r = state.records[b.book_id]; return !!(r && r.status === 'finished'); };
  return CATALOG_BOOKS.filter(b => b.ar_interest === 'MG' && b._amz >= 4.7 && !done(b))
    .sort((a, b) => b._amzCount - a._amzCount).slice(0, 4);
}

// How her points turn into rewards, said to her; the grown-ups' guide (guide.js) says the same about her.
function rewardLine(cfg) {
  const ten = cfg.perPoint > 0 ? money(10 * cfg.perPoint) + (cfg.where ? ' in ' + cfg.where : '') : '10 points toward ' + cfg.prize;
  if (cfg.on && cfg.screen) return 'Every 10 points, you pick one: ' + ten + ' or ' + cfg.minutes + ' minutes of screen time.';
  if (cfg.on) return 'Every ' + cfg.every + ' points earns ' + ten + '.';
  if (cfg.screen) return 'Every 10 points earns ' + cfg.minutes + ' minutes of screen time.';
  return '';
}

function whoHtml() {
  const name = state.settings.readerName;
  return '<h1 tabindex="-1">Welcome to the Reading Room' + (name ? ', ' + esc(name) : '') + '</h1>' +
    '<p class="lead">We’re the crew. We run the place, and everybody has a job.</p>' +
    '<ul class="welcome-crew">' + CREW.map(c => '<li>' + faceHtml(c, 'mini') + '<span><b>' + esc(fill(c.name)) + '</b>' +
      (c.title ? '<span>' + esc(c.title) + '</span>' : '') + '</span></li>').join('') + '</ul>' +
    '<button type="button" class="btn small ghost welcome-story" data-act="story">Meet the crew and read the Dude’s story</button>';
}

function howHtml() {
  const reward = rewardLine(C.reward(state.settings.reward));
  const bobby = crew('bobby'), maple = crew('maple');
  const row = (face, who, text) => '<li>' + face + '<p><b>' + esc(who) + '</b> ' + text + '</p></li>';
  return '<h1 tabindex="-1">Points, games and COBOL</h1>' +
    '<ul class="welcome-rows">' +
      row(faceHtml(bobby, 'mini'), fill(bobby.name), 'Pass a book’s AR quiz at school and the points come here. I write every one in my ledger.' +
        (reward ? ' ' + esc(reward) : '')) +
      row(faceHtml(maple, 'mini'), fill(maple.name), 'The Games tab is mine. In Spelling BB, a word you spell right twice becomes a gem, and gems become points.') +
      row('<span class="face mini cobol-mark" aria-hidden="true">' + icon('cobol') + '</span>', 'COBOL',
        '<span class="cobol-voice">MY LIBRARY HAS SHORT ARTICLES WITH TESTS. PASS ONE FOR POINTS.' + (chatOn() ? ' ASK ME QUESTIONS, TOO.' : '') + '</span>') +
    '</ul>';
}

function firstBookHtml() {
  const books = firstBooks();
  return '<h1 tabindex="-1">Pick a first book</h1>' +
    '<p class="lead">' + esc(fill('{cat} only naps on very good books, and these are {cat}’s favorite beds. Tap one to see what it’s about.')) + '</p>' +
    (books.length ? '<div class="welcome-books">' + books.map(card).join('') + '</div>' : '') +
    '<p class="hint">Or tell Reddy what you like: type anything in the search box on Explore.</p>';
}

function render() {
  const body = step === 1 ? whoHtml() : step === 2 ? howHtml() : firstBookHtml();
  sheet.innerHTML = sheetBar('Welcome') + '<div class="sheet-body welcome" data-step="' + step + '">' +
    '<p class="welcome-dots"><span class="visually-hidden">Step ' + step + ' of ' + STEPS + '</span>' +
      [1, 2, 3].map(n => '<span aria-hidden="true"' + (n === step ? ' class="on"' : '') + '></span>').join('') + '</p>' +
    body +
    '<div class="row-actions welcome-actions">' +
      (step === 1 ? '<button type="button" class="btn ghost" data-act="close-sheet">Skip</button>'
        : '<button type="button" class="btn ghost" data-act="welcome" data-step="' + (step - 1) + '">Back</button>') +
      (step < STEPS ? '<button type="button" class="btn primary" data-act="welcome" data-step="' + (step + 1) + '">Next</button>'
        : '<button type="button" class="btn primary" data-act="close-sheet">Let’s read</button>') +
    '</div></div>';
  sheet.scrollTop = 0;
}

export function openWelcome() {
  state.openId = null;
  step = 1;
  render();
  if (!sheet.open) sheet.showModal();
  if (!state.settings.storySeen) saveSetting('storySeen', true);
}

export const actions = {
  welcome: t => {
    step = Math.min(STEPS, Math.max(1, Number(t.dataset.step) || 1));
    render();
    const h = sheet.querySelector('.welcome h1');
    if (h) h.focus();
  }
};
