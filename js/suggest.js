// Vorschlagsliste unter einem Eingabefeld: echte Wikipedia-Seiten mit Bild und Kurzbeschreibung.
import { searchPages } from './wiki.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function pageRow(p, tag = 'div', cls = '') {
  const img = p.thumb
    ? `<img src="${esc(p.thumb)}" alt="" loading="lazy" />`
    : `<span class="ph">${esc(p.title.slice(0, 1))}</span>`;
  return `<${tag} class="page-row ${cls}">${img}<span class="pr-text"><b>${esc(p.title)}</b>${p.desc ? `<small>${esc(p.desc)}</small>` : ''}</span></${tag}>`;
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

  function render() {
    list.innerHTML = items.map((p, i) => pageRow(p, 'li', i === active ? 'active' : '')).join('');
    list.querySelectorAll('li').forEach((li, i) => {
      li.addEventListener('mousedown', (e) => { e.preventDefault(); pick(i); });
      li.addEventListener('mousemove', () => { if (active !== i) { active = i; render(); } });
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
    if (e.key === 'ArrowDown') { active = (active + 1) % items.length; render(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { active = (active - 1 + items.length) % items.length; render(); e.preventDefault(); }
    else if (e.key === 'Enter') { e.preventDefault(); pick(Math.max(0, active)); }
    else if (e.key === 'Escape') { clear(); e.stopPropagation(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      list.children[active]?.scrollIntoView({block:'nearest'});
    }
  });
  input.addEventListener('blur', () => setTimeout(clear, 120));

  return { clear, items: () => items };
}
