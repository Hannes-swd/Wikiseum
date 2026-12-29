// Admin-Seite im Startmenü: Tagesstrecke ändern, Admins hinzufügen und entfernen.
import { t } from './i18n.js';
import { attachSuggest, pageRow } from './suggest.js';
import { pageInfo } from './wiki.js';
import { getLang } from './i18n.js';
import { serverError } from './game.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function createAdmin({ account, toast, onAdminChange }) {
  let admin = false;
  let data = null;

  async function call(a, body) {
    const token = await account()?.getToken?.();
    if (!token) throw new Error(t('err.login'));
    const res = await fetch(`/api/admin?a=${a}`, body
      ? { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) }
      : { headers: { Authorization: `Bearer ${token}` } });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(serverError(d, t('err.server')));
    return d;
  }

  // Nach dem Anmelden: Admin? Dann den Punkt im Menü zeigen.
  async function refresh(signedIn) {
    let now = false;
    if (signedIn) { try { now = !!(await call('me')).admin; } catch { now = false; } }
    admin = now;
    $('mode-admin').classList.toggle('hidden', !admin);
    onAdminChange?.(admin);
    if (!admin && !$('view-admin').classList.contains('hidden')) document.querySelector('#view-admin [data-home]').click();
  }

  function note(text, bad) {
    const el = $('admin-note');
    el.textContent = text || '';
    el.style.color = bad ? '#b3261e' : '';
  }

  async function load() {
    note(t('checking'));
    try { data = await call(`list&lang=${getLang()}`); note(''); } catch (e) { note(e.message, true); return; }
    render();
  }

  // Feld mit Vorschlägen: gewählt werden kann nur eine echte Wikipedia-Seite
  const picked = {};
  function pickedBox(box, key, page, q) {
    const el = box.querySelector(`.ar-${key}-picked`);
    picked[key] = page;
    el.classList.toggle('wrong', !page && !!q);
    el.innerHTML = page ? pageRow(page)
      : q ? `<div class="page-row"><span class="ph">?</span><span class="pr-text"><b>${esc(t('notPageCard', { q }))}</b><small>${esc(t('pickSuggestion'))}</small></span></div>` : '';
  }
  function wireField(box, key, lang) {
    const input = box.querySelector(`.ar-${key}`);
    attachSuggest(input, { list: box.querySelector(`.ar-${key}-sug`), getLang: () => lang, onPick: (p) => { input.value = p.title; pickedBox(box, key, p); } });
    input.addEventListener('input', () => { if (picked[key]?.title !== input.value) pickedBox(box, key, null); });
    input.addEventListener('change', async () => {
      await new Promise((r) => setTimeout(r, 200));
      const q = input.value.trim();
      if (!q || picked[key]?.title === q) return;
      const p = await pageInfo(lang, q).catch(() => null);
      if (!input.isConnected || input.disabled || input.value.trim() !== q) return;
      if (p && !p.missing) { input.value = p.title; pickedBox(box, key, p); } else pickedBox(box, key, null, q);
    });
    showCurrent(box, key, lang, input);
  }

  function showCurrent(box, key, lang, input) {
    const initial = input.value;
    if (initial) {
      pickedBox(box, key, {title: initial});
      pageInfo(lang, initial).then(page => {
        if (page && input.isConnected && input.value === initial) {
          pickedBox(box, key, {...page, title: initial});
        }
      }).catch(() => {}); // Keep the saved title when Wikipedia is unavailable.
    }
  }

  const adminView = $('view-admin');
  const tabs = [...adminView.querySelectorAll('[role="tab"]')];
  function selectTab(selected) {

    for (const tab of tabs) {
      const active = selected === tab;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      $(tab.getAttribute('aria-controls')).classList.toggle('hidden', !active);
    }
    if (selected.id !== 'tab-puzzle') concealAnswer();
    else if (!$('admin-puzzle').firstElementChild) renderPuzzle();
  }
  tabs.forEach((tab, i) => {
    tab.onclick = () => selectTab(tab);
    tab.onkeydown = event => {
      const next = {ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: tabs.length - 1}[event.key];
      if (next === undefined) return;
      event.preventDefault();
      const target = tabs[(next + tabs.length) % tabs.length];
      selectTab(target);
      target.focus();
    };
  });
  adminView.addEventListener('error', event => {
    const img = event.target;
    if (!img.matches?.('.page-row img')) return;
    const fallback = document.createElement('span');
    fallback.className = 'ph';
    fallback.textContent = img.parentElement.querySelector('b').textContent.slice(0, 1);
    img.replaceWith(fallback);
  }, true);

  function concealAnswer() {
    $('admin-puzzle').replaceChildren();
    delete picked.puzzle;
  }
  new MutationObserver(() => {
    if (adminView.classList.contains('hidden')) concealAnswer();
  }).observe(adminView, {attributes:true, attributeFilter:['class']});

  function renderPuzzle() {
    if (!admin || adminView.classList.contains('hidden') || $('panel-puzzle').classList.contains('hidden')) return;
    const lang = getLang();
    const box = $('admin-puzzle');
    const words = {
      de: ['Tagesrätsel', 'Artikel suchen', 'Neu auslosen', 'Gilt heute für neue Runden in dieser Sprache.', 'Tagesrätsel geändert.', 'Zu wenig Hinweise oder Artikel nicht verfügbar. Bitte erneut versuchen.'],
      en: ['Daily puzzle', 'Search articles', 'Randomize', 'Applies to new rounds today in this language.', 'Daily puzzle updated.', 'Too few clues or article unavailable. Please try again.'],
      fr: ['Énigme du jour','Rechercher un article','Tirer au sort','Pour les nouvelles parties du jour dans cette langue.','Énigme mise à jour.','Article indisponible ou trop peu d’indices. Réessayez.'],
      es: ['Acertijo diario','Buscar artículo','Al azar','Para las nuevas partidas de hoy en este idioma.','Acertijo actualizado.','Artículo no disponible o con pocas pistas. Inténtalo de nuevo.'],
      it: ['Enigma del giorno','Cerca articolo','Casuale','Per le nuove partite di oggi in questa lingua.','Enigma aggiornato.','Articolo non disponibile o con pochi indizi. Riprova.'],
      nl: ['Dagraadsel','Artikel zoeken','Willekeurig','Voor nieuwe rondes van vandaag in deze taal.','Dagraadsel bijgewerkt.','Artikel niet beschikbaar of te weinig aanwijzingen. Probeer opnieuw.']
    };
    const solutionLabel = {de:'Heutige Lösung', en:'Today’s answer', fr:'Solution du jour', es:'Solución de hoy', it:'Soluzione di oggi', nl:'Oplossing van vandaag'};
    const [heading, search, roll, hint, saved, invalid] = words[lang] || words.en;
    box.innerHTML = `
      <h4>Guess the Wiki <small>${heading} · ${lang.toUpperCase()}</small></h4>
      <p class="acc-note">${hint}</p>
      <div class="route-fields"><label class="field"><span>${solutionLabel[lang] || solutionLabel.en}</span>
        <div class="field-wrap"><input class="ar-puzzle" placeholder="${search}" autocomplete="off" spellcheck="false">
        <ul class="sug-list ar-puzzle-sug"></ul></div><div class="picked ar-puzzle-picked"></div>
      </label></div>
      <div class="actions"><button type="button" class="resume ar-save">${esc(t('save'))}</button>
        <button type="button" class="text-btn ar-random">${roll}</button></div>
      <p class="acc-note puzzle-note" role="status"></p>`;
    wireField(box, 'puzzle', lang);
    const input = box.querySelector('.ar-puzzle');
    const status = box.querySelector('.puzzle-note');
    const buttons = box.querySelectorAll('.actions button');
    function busy(value) {
      buttons.forEach(b => b.disabled = value);
      input.disabled = value;
    }
    async function loadAnswer(message = '') {
      busy(true);
      status.textContent = t('checking');
      input.value = '';
      pickedBox(box, 'puzzle', null);
      try {
        const {answer} = await call('guessAnswer', {lang});
        if (!input.isConnected || !admin || getLang() !== lang) return;
        input.value = answer;
        showCurrent(box, 'puzzle', lang, input);
        status.textContent = message;
      } catch (e) {
        status.textContent = e.message;
      } finally {
        busy(false);
      }
    }
    loadAnswer();
    input.addEventListener('input', () => { status.textContent = ''; });
    async function update(random) {
      const title = input.value.trim();
      if (!random && (!title || picked.puzzle?.title !== title)) {
        status.textContent = t('pickSuggestion');
        return;
      }
      status.textContent = t('checking');
      busy(true);
      try {
        await call(random ? 'guessRandom' : 'guessSet', {lang, title: random ? '' : title});
        if (input.isConnected && admin && getLang() === lang) await loadAnswer(saved);
      } catch (e) {
        status.textContent = e.message === t('err.server') ? invalid : e.message;
      } finally {
        busy(false);
      }
    }
    box.querySelector('.ar-save').onclick = () => update(false);
    box.querySelector('.ar-random').onclick = () => update(true);
  }

  function render() {
    if (!data) return;
    const r = data.route;
    const lang = r.lang;
    $('admin-routes').innerHTML = `
      <div class="admin-route">
        <h4>${esc(t('routeAll'))} <small>${r.custom ? esc(t('routeCustom')) : esc(t('routeAuto'))}</small></h4>
        <div class="route-fields">
          <label class="field"><span>${esc(t('start'))}</span><div class="field-wrap"><input class="ar-start" value="${esc(r.start)}" autocomplete="off" spellcheck="false" /><ul class="sug-list ar-start-sug"></ul></div><div class="picked ar-start-picked"></div></label>
          <label class="field"><span>${esc(t('target'))}</span><div class="field-wrap"><input class="ar-target" value="${esc(r.target)}" autocomplete="off" spellcheck="false" /><ul class="sug-list ar-target-sug"></ul></div><div class="picked ar-target-picked"></div></label>
        </div>
        <p class="acc-note">${esc(t('routeAllNote', { start: r.en.start, target: r.en.target }))}</p>
        <div class="actions">
          <button type="button" class="resume ar-save">${esc(t('save'))}</button>
          <button type="button" class="text-btn ar-random">${esc(t('routeRandom'))}</button>
          ${r.custom ? `<button type="button" class="text-btn ar-reset">${esc(t('routeReset', { start: r.auto.start, target: r.auto.target }))}</button>` : ''}
        </div>
      </div>`;
    const box = $('admin-routes').querySelector('.admin-route');
    for (const k of Object.keys(picked)) delete picked[k];
    wireField(box, 'start', lang);
    wireField(box, 'target', lang);
    box.querySelector('.ar-save').addEventListener('click', async () => {
      const start = box.querySelector('.ar-start').value.trim(), target = box.querySelector('.ar-target').value.trim();
      if (!start || !target) { toast(t('needRoute')); return; }
      if (!picked.start || !picked.target) { toast(t('pickSuggestion')); return; }
      try { await call('route', { lang, start: picked.start.title, target: picked.target.title }); toast(t('routeSaved')); await load(); }
      catch (e) { note(e.message, true); }
    });
    box.querySelector('.ar-random').addEventListener('click', async (e) => {
      // zwei neue Artikel auswürfeln, wie beim Wettlauf mit Freunden
      const b = e.currentTarget;
      b.disabled = true;
      note(t('routeRolling'));
      try { await call('random', { lang }); toast(t('routeSaved')); await load(); }
      catch (err) { note(err.message, true); }
      finally { b.disabled = false; }
    });
    box.querySelector('.ar-reset')?.addEventListener('click', async () => {
      try { await call('reset', { lang }); toast(t('routeSaved')); await load(); }
      catch (e) { note(e.message, true); }
    });
    renderPuzzle();
    // Admins
    $('admin-list').innerHTML = data.admins.map((a) => `
      <li><span><span class="admin-star">★</span> ${esc(a.email)}</span>
      ${a.fixed ? `<small>${esc(t('adminFixed'))}</small>` : a.me ? `<small>${esc(t('you'))}</small>` : `<button type="button" data-remove="${esc(a.email)}">${esc(t('remove'))}</button>`}</li>`).join('');
    for (const b of $('admin-list').querySelectorAll('[data-remove]')) {
      b.addEventListener('click', async () => {
        if (!confirm(t('adminRemoveAsk', { email: b.dataset.remove }))) return;
        try { await call('remove', { email: b.dataset.remove }); await load(); } catch (e) { note(e.message, true); }
      });
    }
  }

  $('admin-add').addEventListener('click', async () => {
    const email = $('admin-email').value.trim();
    if (!email) return;
    try { await call('add', { email }); $('admin-email').value = ''; await load(); note(t('adminAdded', { email })); }
    catch (e) { note(e.message, true); }
  });
  $('admin-email').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('admin-add').click(); });

  return {
    refresh,
    open: () => { selectTab(tabs[0]); return load(); },
    rerender: () => { if (data && !$('view-admin').classList.contains('hidden')) load(); else render(); },
    isAdmin: () => admin,
  };
}
