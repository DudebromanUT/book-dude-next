/* The page's fixed parts: the main area, the sheet that slides up, the confirm box, toasts, and confetti. */

import { esc, reducedMotion } from './util.js';
import { icon } from './icons.js';

export const main = document.getElementById('main');
export const sheet = document.getElementById('sheet');
export const confirmBox = document.getElementById('confirm');
const toastEl = document.getElementById('toast');
const confettiEl = document.getElementById('confetti');

const topLayer = () => (confirmBox.open ? confirmBox : sheet.open ? sheet : document.body);
let toastTimer = 0;
export function toast(message) {
  const host = topLayer();
  host.appendChild(toastEl);
  toastEl.textContent = message;
  // Over an open box or sheet, the message goes above it, on the dimmed page, so it never covers what the box says.
  // A sheet that fills the screen leaves no room above it: then the message goes at the very top, for a moment.
  toastEl.style.bottom = '';
  toastEl.style.top = '';
  if (host !== document.body) {
    const room = host.offsetTop - toastEl.offsetHeight - 16;
    if (room >= 8) toastEl.style.bottom = (window.innerHeight - host.offsetTop + 8) + 'px';
    else toastEl.style.top = 'calc(var(--safe-t) + 8px)';
  }
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3200);
}

export function celebrate() {
  if (reducedMotion()) return;
  topLayer().appendChild(confettiEl);
  const colors = ['#E8654A', '#F2B441', '#2E8380', '#7A58A8', '#4F8FC0', '#E58B9C', '#9DB88E'];
  for (let i = 0; i < 44; i++) {
    const bit = document.createElement('i');
    bit.style.left = (Math.random() * 100) + 'vw';
    bit.style.background = colors[i % colors.length];
    bit.style.setProperty('--x', (Math.random() * 180 - 90) + 'px');
    bit.style.setProperty('--r', (Math.random() * 900 - 450) + 'deg');
    bit.style.setProperty('--d', (1.2 + Math.random()) + 's');
    bit.style.animationDelay = (Math.random() * 0.3) + 's';
    confettiEl.appendChild(bit);
  }
  setTimeout(() => confettiEl.replaceChildren(), 2800);
}

export function sheetBar(title) {
  return '<div class="sheet-bar"><p class="visually-hidden" id="sheet-title">' + esc(title) + '</p>' +
    '<span></span><button type="button" class="icon-btn" data-act="close-sheet" aria-label="Close">' + icon('x') + '</button></div>';
}

export function closeSheet() {
  if (sheet.open) sheet.close();
}

// A small box over the page: a title, a close button, and whatever goes inside.
export function showBox(title, bodyHtml) {
  confirmBox.innerHTML = '<div class="sheet-bar"><h2 id="confirm-title">' + esc(title) + '</h2>' +
    '<button type="button" class="icon-btn" data-act="close-confirm" aria-label="Close">' + icon('x') + '</button></div>' +
    '<div class="confirm-body">' + bodyHtml + '</div>';
  confirmBox.onOk = null;
  if (!confirmBox.open) confirmBox.showModal();
}

export function showConfirm(title, bodyHtml, okLabel, onOk) {
  showBox(title, bodyHtml + '<div class="row-actions">' +
    (okLabel ? '<button type="button" class="btn primary" data-act="confirm-ok">' + esc(okLabel) + '</button><button type="button" class="btn" data-act="close-confirm">Cancel</button>' : '<button type="button" class="btn primary" data-act="close-confirm">OK</button>') +
    '</div>');
  confirmBox.onOk = onOk || null;
}

export const actions = {
  'close-sheet': closeSheet,
  'close-confirm': () => confirmBox.close(),
  'confirm-ok': () => { const fn = confirmBox.onOk; confirmBox.close(); if (fn) fn(); }
};
