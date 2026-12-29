// Vorschlagsliste unter einem Eingabefeld: echte Wikipedia-Seiten mit Bild und Kurzbeschreibung.
import { searchPages, fetchThumbs, retryThumb, thumbUrl } from './wiki.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function showPages(box, pages, lang, tag = 'div') {
  box.innerHTML = pages.map(p => `<${tag} class="page-row"><span class="ph">${esc(p.title.slice(0,1))}</span><span class="pr-text"><b>${esc(p.title)}</b>${p.desc ? `<small>${esc(p.desc)}</small>` : ''}</span></${tag}>`).join('');
  const slots = new Map(pages.map((page,i) => [page.title, box.children[i].firstElementChild]));
  const stillHere = slot => slot.isConnected && box.contains(slot);
  function load(title, url, attempt) {
    const slot = slots.get(title);
    if (!stillHere(slot)) return;
    const img = new Image();
    img.alt = '';
    img.onload = () => { if (stillHere(slot)) slot.replaceWith(img); };
    img.onerror = () => retryThumb(attempt, next => load(title, url, next));
    img.src = thumbUrl(url, attempt);
  }
  for (const p of pages) if (p.thumb) load(p.title, p.thumb, 0);
  const missing = pages.filter(p => !p.thumb).map(p => p.title);
  if (missing.length) retryThumb(0, attempt => {
    const active = () => missing.some(title => stillHere(slots.get(title)));
    if (active()) fetchThumbs(lang, missing, (images, n) => {
      for (const [title,url] of images) load(title, url, n);
    }, active, attempt);
  });
}

/**
 * @param {HTMLInputElement} input
 * @param {object} o
 * @param {HTMLElement} o.list        <ul> für die Vorschläge
 * @param {() => string} o.getLang
 * @param {(page: {title, desc, thumb}) => void} o.onPick
 */
export function attachSuggest(input, { list, getLang, onPick }) {
  let items = [], active = -1, timer = 0, seq = 0;

  function highlight() {
    Array.from(list.children).forEach((row,i) => row.classList.toggle('active', i === active));
  }
  function render() {
    showPages(list, items, getLang(), 'li');
    highlight();
    list.querySelectorAll('li').forEach((li, i) => {
      li.addEventListener('mousedown', (e) => { e.preventDefault(); pick(i); });
      li.addEventListener('mousemove', () => { if (active !== i) { active = i; highlight(); } });
    });
  }
  function clear() { clearTimeout(timer); seq++; items = []; active = -1; list.innerHTML = ''; }
  function pick(i) {
    const p = items[i];
    if (!p) return;
    input.value = p.title;
    clear();
    onPick(p);
  }

  input.addEventListener('input', () => {
    clear();
    const q = input.value;
    if (!q.trim()) return;
    timer = setTimeout(async () => {
      const my = ++seq;
      let r = [];
      try { r = await searchPages(getLang(), q); } catch {}
      if (my !== seq || document.activeElement !== input) return;
      items = r; active = r.length ? 0 : -1;
      render();
    }, 160);
  });
  input.addEventListener('keydown', (e) => {
    if (!items.length) return;
    if (e.key === 'ArrowDown') { active = (active + 1) % items.length; highlight(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { active = (active - 1 + items.length) % items.length; highlight(); e.preventDefault(); }
    else if (e.key === 'Enter') { e.preventDefault(); pick(Math.max(0, active)); }
    else if (e.key === 'Escape') { clear(); e.stopPropagation(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      list.children[active]?.scrollIntoView({block:'nearest'});
    }
  });
  input.addEventListener('blur', () => setTimeout(clear, 120));

  return { clear, items: () => items };
}
