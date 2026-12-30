// Kurze Einführung auf der Startseite und Hinweis zur Speicherung.
// Beides erscheint nur einmal; gemerkt wird es im Browser (localStorage).
import { t, onLangChange } from './i18n.js';
import { consent, accept, decline } from './consent.js';

const $ = (id) => document.getElementById(id);
const SEEN_INTRO = 'wikiseum:intro';
const seen = (k) => { try { return localStorage.getItem(k) === '1'; } catch { return false; } };
const mark = (k) => { try { localStorage.setItem(k, '1'); } catch { /* privater Modus */ } };

// Schritte: worauf gezeigt wird und welcher Text dabei steht
const STEPS = [
  { target: () => $('search-form'), title: 'introSearchT', text: 'introSearch' },
  { target: () => $('mode-race'), title: 'introRaceT', text: 'introRace' },
  { target: () => $('ach-btn'), title: 'introMoreT', text: 'introMore' },
];

let step = -1;
let box = null;

function startVisible() {
  return !$('start').classList.contains('hidden') && !$('view-home').classList.contains('hidden');
}

function place() {
  if (step < 0 || !box) return;
  const el = STEPS[step].target();
  if (!el || !el.offsetParent) { next(); return; }
  document.querySelectorAll('.intro-focus').forEach((n) => n.classList.remove('intro-focus'));
  el.classList.add('intro-focus');
  const r = el.getBoundingClientRect();
  const bw = Math.min(330, innerWidth - 24);
  // rechts neben das Element, sonst darunter
  let x = r.right + 22, y = r.top + r.height / 2 - 70, side = 'left';
  if (x + bw > innerWidth - 12) { x = Math.max(12, Math.min(innerWidth - bw - 12, r.left)); y = r.bottom + 18; side = 'top'; }
  if (y + 180 > innerHeight) { y = Math.max(12, r.top - 200); side = side === 'top' ? 'bottom' : side; }
  box.style.width = bw + 'px';
  // ganz im Bild halten
  y = Math.max(12, Math.min(y, innerHeight - box.offsetHeight - 12));
  box.style.left = x + 'px';
  box.style.top = y + 'px';
  box.dataset.side = side;
  // Pfeil zeigt auf die Mitte des Elements
  const arrow = box.querySelector('.intro-arrow');
  if (side === 'left') { arrow.style.top = Math.max(16, Math.min(150, r.top + r.height / 2 - y)) + 'px'; arrow.style.left = ''; }
  else { arrow.style.left = Math.max(16, Math.min(bw - 30, r.left + Math.min(r.width / 2, 60) - x)) + 'px'; arrow.style.top = ''; }
}

function render() {
  const s = STEPS[step];
  box.querySelector('.intro-step').textContent = t('introStep', { n: step + 1, of: STEPS.length });
  box.querySelector('h3').textContent = t(s.title);
  box.querySelector('p').textContent = t(s.text);
  box.querySelector('.intro-next').textContent = step === STEPS.length - 1 ? t('introDone') : t('introNext');
  box.querySelector('.intro-skip').textContent = t('introSkip');
  box.querySelector('.intro-skip').classList.toggle('hidden', step === STEPS.length - 1);
  place();
}

function next() {
  step++;
  if (step >= STEPS.length) { end(); return; }
  render();
}

function end() {
  mark(SEEN_INTRO);
  step = -1;
  document.querySelectorAll('.intro-focus').forEach((n) => n.classList.remove('intro-focus'));
  box?.remove(); box = null;
}

export function startIntro(force = false) {
  if (box || (!force && seen(SEEN_INTRO)) || !startVisible()) return;
  box = document.createElement('div');
  box.id = 'intro';
  box.setAttribute('role', 'dialog');
  box.innerHTML = `<span class="intro-arrow" aria-hidden="true"></span>
    <small class="intro-step"></small><h3></h3><p></p>
    <div class="intro-actions"><button type="button" class="intro-skip"></button><button type="button" class="intro-next"></button></div>`;
  document.body.appendChild(box);
  box.querySelector('.intro-next').addEventListener('click', next);
  box.querySelector('.intro-skip').addEventListener('click', end);
  step = 0;
  render();
}

// Startseite verlassen: Einführung pausieren (sie kommt beim nächsten Besuch wieder, bis sie fertig ist)
export function hideIntro() {
  if (!box) return;
  document.querySelectorAll('.intro-focus').forEach((n) => n.classList.remove('intro-focus'));
  box.remove(); box = null; step = -1;
}

export const privacyUrl = () => (document.documentElement.lang === 'de' ? '/datenschutz.html' : '/privacy.html');
function updatePrivacyLinks() { document.querySelectorAll('a[data-privacy]').forEach((a) => { a.href = privacyUrl(); }); }

function cookieBanner(then) {
  if (consent()) { then(); return; }
  const b = document.createElement('div');
  b.id = 'cookie-banner';
  b.setAttribute('role', 'region');
  const fill = () => {
    b.innerHTML = `<p>${t('cookieText')} <a href="${privacyUrl()}" target="_blank" rel="noopener">${t('privacy')}</a></p>
      <div class="cookie-actions"><button type="button" class="cookie-no">${t('cookieNo')}</button><button type="button" class="cookie-yes">${t('cookieOk')}</button></div>`;
    b.querySelector('.cookie-yes').addEventListener('click', () => { accept(); b.remove(); then(); });
    b.querySelector('.cookie-no').addEventListener('click', () => { decline(); b.remove(); then(); });
  };
  fill();
  onLangChange(() => { if (b.isConnected) fill(); });
  document.body.appendChild(b);
}

// Erster Besuch: zuerst die Sprache wählen
const LANG_NAMES = { de: 'Deutsch', en: 'English', fr: 'Français', es: 'Español', it: 'Italiano', nl: 'Nederlands' };
const LANG_ASK = { de: 'Sprache wählen', en: 'Choose your language', fr: 'Choisis ta langue', es: 'Elige tu idioma', it: 'Scegli la lingua', nl: 'Kies je taal' };
function languageStep(then) {
  let saved = null, asked = false;
  try { saved = localStorage.getItem('wikiseum.lang'); asked = sessionStorage.getItem('wikiseum:langasked') === '1'; } catch { /* ignorieren */ }
  const sel = $('lang');
  if (saved || asked || !sel) { then(); return; }
  const cur = sel.value;
  const b = document.createElement('div');
  b.id = 'lang-pick';
  b.setAttribute('role', 'dialog');
  b.innerHTML = `<div class="lang-card"><h3>${LANG_ASK[cur] || LANG_ASK.en}</h3><div class="lang-list">${
    [...sel.options].map((o) => `<button type="button" data-l="${o.value}" class="${o.value === cur ? 'on' : ''}">${LANG_NAMES[o.value] || o.textContent}</button>`).join('')
  }</div></div>`;
  // Überschrift wechselt beim Darüberfahren in die jeweilige Sprache
  b.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('mouseenter', () => { b.querySelector('h3').textContent = LANG_ASK[btn.dataset.l]; });
    btn.addEventListener('click', () => {
      try { sessionStorage.setItem('wikiseum:langasked', '1'); } catch { /* ignorieren */ }
      if (sel.value !== btn.dataset.l) { sel.value = btn.dataset.l; sel.dispatchEvent(new Event('change', { bubbles: true })); }
      b.remove();
      then();
    });
  });
  document.body.appendChild(b);
}

export function initIntro() {
  updatePrivacyLinks();
  onLangChange(updatePrivacyLinks);
  addEventListener('resize', place);
  onLangChange(() => { if (box) render(); });
  // erst der Speicher-Hinweis, danach die Einführung
  // Reihenfolge beim ersten Besuch: Sprache, Speicher-Hinweis, Einführung
  languageStep(() => cookieBanner(() => setTimeout(() => startIntro(), 400)));
}
