// Admin-Seite im Startmenü: Tagesstrecke ändern, Admins hinzufügen und entfernen.
import { t } from './i18n.js';
import { attachSuggest } from './suggest.js';
import { serverError } from './game.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LANG_NAMES = { de: 'Deutsch', en: 'English' };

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
    try { data = await call('list'); note(''); } catch (e) { note(e.message, true); return; }
    render();
  }

  function render() {
    if (!data) return;
    // Tagesstrecken (eine pro Sprache)
    $('admin-routes').innerHTML = Object.entries(data.routes).map(([lang, r]) => `
      <div class="admin-route" data-lang="${lang}">
        <h4>${esc(LANG_NAMES[lang] || lang)} <small>${r.custom ? esc(t('routeCustom')) : esc(t('routeAuto'))}</small></h4>
        <div class="route-fields">
          <label class="field"><span>${esc(t('start'))}</span><div class="field-wrap"><input class="ar-start" value="${esc(r.start)}" autocomplete="off" spellcheck="false" /><ul class="sug-list hidden"></ul></div></label>
          <label class="field"><span>${esc(t('target'))}</span><div class="field-wrap"><input class="ar-target" value="${esc(r.target)}" autocomplete="off" spellcheck="false" /><ul class="sug-list hidden"></ul></div></label>
        </div>
        <div class="actions">
          <button type="button" class="resume ar-save">${esc(t('save'))}</button>
          ${r.custom ? `<button type="button" class="text-btn ar-reset">${esc(t('routeReset', { start: r.auto.start, target: r.auto.target }))}</button>` : ''}
        </div>
      </div>`).join('');
    for (const box of $('admin-routes').querySelectorAll('.admin-route')) {
      const lang = box.dataset.lang;
      for (const input of box.querySelectorAll('input')) {
        attachSuggest(input, { list: input.nextElementSibling, getLang: () => lang, onPick: (p) => { input.value = p.title; } });
      }
      box.querySelector('.ar-save').addEventListener('click', async () => {
        const start = box.querySelector('.ar-start').value.trim(), target = box.querySelector('.ar-target').value.trim();
        if (!start || !target) { toast(t('needRoute')); return; }
        try { await call('route', { lang, start, target }); toast(t('routeSaved')); await load(); }
        catch (e) { note(e.message, true); }
      });
      box.querySelector('.ar-reset')?.addEventListener('click', async () => {
        try { await call('reset', { lang }); toast(t('routeSaved')); await load(); }
        catch (e) { note(e.message, true); }
      });
    }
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
    open: load,
    rerender: render,
    isAdmin: () => admin,
  };
}
