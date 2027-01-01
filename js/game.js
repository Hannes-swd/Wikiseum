import { createModePicker } from './mode-picker.js';
// Spielmodi: Wettlauf (allein oder zu zweit) und Tages-Speedrun mit Bestenliste.
// Ein Lauf beginnt mit der Ankunft im Start-Artikel und endet mit der Ankunft im Ziel.
import { searchPages, randomTitle, loadArticle, pageInfo } from './wiki.js';
import { attachSuggest, showPages } from './suggest.js';
import { t, portalsText, locale } from './i18n.js';

// Fehler vom Server (Code + Werte) in der aktuellen Sprache
export function serverError(d, fallback) {
  if (!d?.code) return d?.error || fallback;
  if (d.code === 'path' && d.reason?.code) return t('err.path', { reason: t(`err.${d.reason.code}`, d.reason) });
  return t(`err.${d.code}`, d);
}

const $ = (id) => document.getElementById(id);

export function fmtTime(ms) {
  const s = Math.max(0, ms) / 1000;
  const m = Math.floor(s / 60);
  const rest = s - m * 60;
  return `${m}:${rest < 10 ? '0' : ''}${rest.toFixed(1)}`;
}
const plural = (n) => portalsText(n);
const STAR = '<span class="admin-star" title="Admin">★</span> ';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const who = (name, admin) => `${admin ? STAR : ''}${esc(name)}`;

export function renderPlayers(list, players) {
  list.innerHTML=players.map(p=>{
    const role=p.me ? t('you')+(p.host?', '+t('host'):'') : t(p.host?'host':'present');
    return `<li><span>${who(p.name,p.admin)}</span><small>${esc(role)}</small></li>`;
  }).join('');
}
export function renderRanking(tbody, rows, metric, pending=[]) {
  tbody.innerHTML=rows.map((p,i)=>`<tr${p.me?' class="me"':''}><td>${i+1}</td><td>${who(p.name,p.admin)}</td><td>${esc(p[metric])}</td><td>${fmtTime(p.ms)}</td></tr>`).join('')
    + pending.map(p=>`<tr class="pending-player"><td>–</td><td>${who(p.name,p.admin)}</td><td>${esc(p[metric] ?? 0)}</td><td>…</td></tr>`).join('');
}
export function showInvite(input,code){
  const row=input.closest('.code-row');
  input.value=code;
  row.classList.add('invited');
  const label=document.createElement('p');
  label.className='invite-note mode-sub';
  label.dataset.i18n='invited';
  label.textContent=t('invited');
  row.before(label);
  const clear=()=>{row.classList.remove('invited');label.remove()};
  row.closest('.mode-view').querySelector('[data-home]').addEventListener('click',clear,{once:true});
  row.closest('.mode-view').querySelector('.mode-pick').addEventListener('click',clear,{once:true});
  input.addEventListener('input',clear,{once:true});
}

export function bindCode(box, toast, mode) {
  const button=box.querySelector('.lobby-code'), eye=box.querySelector('.eye');
  let code='', shown=false;
  function paint(){
    button.querySelector('span').textContent=shown?code:'•'.repeat(code.length);
    eye.classList.toggle('masked',!shown);
    eye.title=t(shown?'hideCode':'showCode');
    eye.setAttribute('aria-label',eye.title);
  }
  eye.onclick=()=>{shown=!shown;paint()};
  const invite=document.createElement('button');
  invite.type='button';
  invite.className='invite-link';
  invite.innerHTML=`<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 14l4-4M7.5 10.5l-3 3a5 5 0 007 7l3-3M16.5 13.5l3-3a5 5 0 00-7-7l-3 3"/></svg><span data-i18n="inviteLink">${t('inviteLink')}</span>`;
  button.closest('.acc-head').after(invite);
  async function copy(target,text,message){
    try { await navigator.clipboard.writeText(text); } catch {
      const field=Object.assign(document.createElement('textarea'),{value:text,readOnly:true});
      field.style.cssText='position:fixed;opacity:0;left:0;top:0';
      document.body.append(field);
      let copied=false;
      try { field.select(); copied=document.execCommand('copy'); } catch {} finally { field.remove(); }
      if(!copied){window.prompt(t(target===invite?'inviteLink':'copyCode'),text);return;}
    }
    target.classList.add('copied');
    setTimeout(()=>target.classList.remove('copied'),1200);
    toast(t(message),'ok');
  }
  button.onclick=()=>copy(button,code,'codeCopied');
  invite.onclick=()=>{
    const url=new URL(location.pathname,location.origin);
    url.searchParams.set('join',mode+'-'+code);
    return copy(invite,url.href,'inviteCopied');
  };
  return value=>{if(code!==value)shown=false;code=value;paint()};
}

/**
 * @param {object} o
 * @param {object} o.mp              Mehrspieler (Raumnachrichten)
 * @param {() => object|null} o.account  Konto (signedIn, getToken, signIn)
 * @param {() => string} o.getLang
 * @param {(lang: string) => void} o.setLang
 * @param {(title: string) => void} o.enter   Museum mit diesem Artikel betreten
 * @param {() => void} o.showStart
 * @param {() => void} o.releaseMouse
 * @param {(msg: string) => void} o.toast
 */
export function createGame({ achievements, mp, account, getLang, enter, showStart, releaseMouse, toast, isAdmin = () => false, spectate = null }) {


  let run = null;   // laufender Lauf
  let room = null;  // Raum für den Wettlauf zu zweit
  let timer = 0;
  let seg = 'solo';
  const setCode = bindCode($('duo-lobby'), toast, 'race');
  for (const view of document.querySelectorAll('.mode-view:has(.mode-help)')) {
    const toggle=view.querySelector('.mode-help-toggle'), help=view.querySelector('.mode-help');
    help.id=view.id+'-help';
    toggle.setAttribute('aria-controls',help.id);
    const set=open=>{help.hidden=!open; toggle.setAttribute('aria-expanded',String(open));};
    toggle.onclick=()=>set(help.hidden);
    view.querySelector('[data-home]').addEventListener('click',()=>set(false));
  }
  function translateHelp(){
    const label=({de:'So spielst du',en:'How to play',it:'Come si gioca',fr:'Comment jouer',es:'Cómo jugar',nl:'Zo speel je'})[getLang()] || 'How to play';
    for(const toggle of document.querySelectorAll('.mode-help-toggle')){
      toggle.title=label;
      toggle.setAttribute('aria-label',label);
      $(toggle.getAttribute('aria-controls')).querySelector('strong').textContent=label;
    }
  }
  translateHelp();

  function showView(name) {
    for (const v of ['home', 'race', 'daily', 'guess', 'admin', 'ach']) $(`view-${v}`).classList.toggle('hidden', v !== name);
    $('start').querySelector('.start-panel').scrollTop = 0;
    if (name === 'daily') loadDaily();
    $('mode-admin').classList.toggle('on', name === 'admin');
    $('ach-btn').classList.toggle('on', name === 'ach');
  }
  // „Zurück“ führt nur ins Menü; den Raum verlässt man mit „Raum verlassen“
  document.querySelectorAll('[data-home]').forEach((b) => b.addEventListener('click', () => showView('home')));
  // Ein Menüpunkt „Wettlauf“: darin Tages-Speedrun, allein oder mit Freunden
  const modes = ['daily', 'solo', 'duo'];
  const pickers = [...document.querySelectorAll('#view-race .mode-pick, #view-daily .mode-pick')];
  const painters = pickers.map(createModePicker);
  let selected = 'daily';
  function paintModes() {
    const i = modes.indexOf(selected);
    for (const paint of painters) paint(i, t(selected), t(['pickDaily','pickSolo','pickDuo'][i]));
  }
  for (const box of pickers) {
    box.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const next = btn.dataset.pick;
      if (next === selected) return;
      pickMode(next);
      const active = pickers.find(el => el.offsetWidth);
      active?.querySelector('[data-pick="' + next + '"]')?.focus({preventScroll:true});
    });
  }
  paintModes();
  function pickMode(p) {
    selected = p;
    paintModes();
    if (p === 'daily') { showView('daily'); return; }
    seg = p;
    showView('race');
    $('race-solo').classList.toggle('hidden', seg !== 'solo');
    $('race-duo').classList.toggle('hidden', seg !== 'duo' || !!room);
    updateDuoNote();
  }

  $('mode-race').addEventListener('click', () => pickMode(room ? 'duo' : 'daily'));
  $('mode-admin').addEventListener('click', () => showView($('view-admin').classList.contains('hidden') ? 'admin' : 'home'));

  // ---------- Wettlauf: Eingabe ----------
  // Gewählte echte Seite unter dem Feld zeigen
  const picked = { 'race-start': null, 'race-target': null };
  function showPicked(id, page) {
    picked[id] = page;
    const box = $(`${id}-picked`);
    box.classList.remove('wrong');
    showPages(box, page ? [page] : [], getLang());
  }
  function showMissing(id, q) {
    picked[id] = null;
    const box = $(`${id}-picked`);
    box.classList.add('wrong');
    box.innerHTML = `<div class="page-row"><span class="ph">?</span><span class="pr-text"><b>${esc(t('notPageCard', { q }))}</b><small>${esc(t('pickSuggestion'))}</small></span></div>`;
  }
  async function routeMatches(lang,q){
    const hits=await searchPages(lang,q).catch(()=>null);
    if(hits?.length)return hits;
    // A failed prefix search does not mean that the article is missing.
    const page=await pageInfo(lang,q);
    return page?[page]:[];
  }
  for (const id of ['race-start', 'race-target']) {
    attachSuggest($(id), { list: $(`${id}-sug`), getLang, onPick: (p) => showPicked(id, p) });
    $(id).addEventListener('input', () => { if (picked[id]?.title !== $(id).value) showPicked(id, null); });
    // ohne Auswahl verlassen: passende Seite suchen und anzeigen
    $(id).addEventListener('change', async () => {
      const q = $(id).value.trim();
      if (!q || picked[id]?.title === q) return;
      const r = await routeMatches(getLang(), q).catch(() => null);
      if (!r) return;
      if ($(id).value.trim() !== q) return;
      const exact = r.find((p) => p.title.toLowerCase() === q.toLowerCase()) || r[0];
      if (exact) { $(id).value = exact.title; showPicked(id, exact); } else showMissing(id, q);
    });
  }
  $('race-random').addEventListener('click', async () => {
    try {
      const lang = getLang();
      const btn = $('race-random');
      btn.disabled = true; btn.dataset.label = btn.dataset.label || btn.textContent; btn.textContent = t('findingRoute');
      let a, b;
      try {
        const r = await fetch(`/api/game?a=random&lang=${lang}`).then((x) => (x.ok ? x.json() : null));
        if (r?.start) { a = r.start; b = r.target; }
      } finally { btn.disabled = false; btn.textContent = btn.dataset.label; }
      // Server nicht erreichbar: zwei zufällige Artikel wie früher
      if (!a) [a, b] = await Promise.all([randomTitle(lang), randomTitle(lang)]);
      $('race-start').value = a; $('race-target').value = b;
      const [pa, pb] = await Promise.all([pageInfo(lang, a), pageInfo(lang, b)]);
      showPicked('race-start', pa || { title: a, desc: '', thumb: '' });
      showPicked('race-target', pb || { title: b, desc: '', thumb: '' });
    } catch { toast(t('noRandom')); }
  });


  // Start und Ziel auf echte Artikel auflösen (Weiterleitungen, Schreibweise)
  async function resolveRoute(lang) {
    const s = $('race-start').value.trim(), targetInput = $('race-target').value.trim();
    if (!s || !targetInput) { toast(t('needRoute')); return null; }
    const pick = async (id, q) => {
      if (picked[id]?.title === q) return (await loadArticle(lang, q)).title;
      const r = await routeMatches(lang, q);
      const best = r.find((p) => p.title.toLowerCase() === q.toLowerCase()) || r[0];
      if (!best) { showMissing(id, q); throw new Error(t('notPage', { q })); }
      showPicked(id, best);
      return (await loadArticle(lang, best.title)).title;
    };
    try {
      const [start, target] = await Promise.all([pick('race-start', s), pick('race-target', targetInput)]);
      if (start === target) { toast(t('sameArticle')); return null; }
      $('race-start').value = start; $('race-target').value = target;
      return { start, target, lang };
    } catch (e) { toast(e.message); return null; }
  }

  $('race-go').addEventListener('click', async () => {
    const route = await resolveRoute(getLang());
    if (route) begin({ mode: 'solo', ...route });
  });

  // ---------- Wettlauf zu zweit ----------
  const signedIn = () => !!account()?.signedIn?.();
  function updateDuoNote() {
    $('duo-note').textContent = t('duoNoteIn');
    $('duo-create').textContent = t('createRoom');
  }
  async function needLogin() {
    if (signedIn()) return false;
    const acc = account();
    if (acc?.signIn) acc.signIn(); else toast(t('loginUnavailable'));
    return true;
  }
  const newCode = () => Array.from({ length: 5 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');

  $('duo-create').addEventListener('click', async () => {
    const route = await resolveRoute(getLang());
    if (!route) return;
    joinRoom(newCode(), { host: true, route });
  });
  $('duo-join').addEventListener('click', async () => {
    const code = $('duo-code').value.trim().toUpperCase();
    if (code.length < 4) { toast(t('enterCode')); return; }
    joinRoom(code, { host: false, route: null });
  });
  $('duo-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('duo-join').click(); });
  $('lobby-leave').addEventListener('click', () => { leaveRoom(); renderLobby(); });
  $('lobby-go').addEventListener('click', () => {
    if (!room?.host || !room.others.size) return;
    const d = { ...room.route };
    mp.sendRaw({ t: 'r-msg', k: 'start', d });
    countdownThen(() => begin({ mode: 'duo', ...d }));
  });

  async function joinRoom(code, { host, route }) {
    // Anmeldung ist freiwillig (nur für den Admin-Stern)
    const token = signedIn() ? await account().getToken().catch(() => null) : null;
    if (!mp.connected()) { toast(t('noServer')); return; }
    $('race-duo').querySelector('.invite-note')?.remove();
    $('duo-code').closest('.code-row').classList.remove('invited');
    room = { code, host, route, others: new Map(), joined: false };
    mp.sendRaw({ t: 'r-join', code, token, name: mp.me.name });
    renderLobby();
  }
  function leaveRoom() {
    if (!room) return;
    lastResult=null;
    mp.sendRaw({ t: 'r-leave' });
    room = null;
  }
  function renderLobby() {
    const inRoom = !!room;
    $('duo-lobby').classList.toggle('hidden', !inRoom);
    $('race-duo').classList.toggle('hidden', inRoom || seg !== 'duo');
    $('race-solo').classList.toggle('hidden', inRoom || seg !== 'solo');
    pickers.forEach((el) => el.classList.toggle('hidden', inRoom));
    document.querySelector('.route-fields').classList.toggle('hidden', inRoom);
    if (!inRoom) return;
    // Code verdeckt (z. B. beim Streamen); Auge zeigt ihn, Klick kopiert ihn
    setCode(room.code);
    $('lobby-route').textContent = room.route ? `${room.route.start} → ${room.route.target}` : t('waitRoute');
    renderPlayers($('lobby-players'), [{name:mp.me.name,admin:isAdmin(),host:room.host,me:true},...room.others.values()]);
    const n = room.others.size;
    $('lobby-count').textContent = t('playersOf', { n: n + 1, max: 20 });
    $('lobby-note').textContent = !room.joined ? t('connecting')
      : room.host ? (n ? t('lobbyAllHere', { n: n + 1 }) : t('lobbyGiveCode', { code: '' }))
        : (room.route ? t('lobbyHostStarts') : t('lobbyWaitHost'));
    $('lobby-go').classList.toggle('hidden', !room.host);
    $('lobby-go').disabled = !n;
  }
  const sendInfo = () => room?.host && mp.sendRaw({ t: 'r-msg', k: 'info', d: { ...room.route, host: true } });

  mp.onOpen(async () => {
    // nach einem Verbindungsabbruch wieder in den Raum
    if (!room) return;
    const token = signedIn() ? await account().getToken().catch(() => null) : null;
    mp.sendRaw({ t: 'r-join', code: room.code, token, name: mp.me.name });
  });
  mp.onRace((m) => {
    if (m.t === 'r-err') { toast(serverError(m, m.error)); room = null; renderLobby(); return; }
    if (!room) return;
    if (m.t === 'r-ok') { room.joined = true; room.myId = m.id; renderLobby(); sendInfo(); return; }
    if (m.race !== room.code) return;
    if (m.t === 'r-hi') {
      if (!room.others.has(m.id)) room.others.set(m.id, { name: m.name, host: false, admin: !!m.ad });
      sendInfo();
      // als Gast: sich dem Gastgeber vorstellen
      if (!room.host) mp.sendRaw({ t: 'r-msg', k: 'ready', d: {} });
      renderLobby();
    } else if (m.t === 'r-bye') {
      const o = room.others.get(m.id);
      room.others.delete(m.id);
      if (o && run?.mode === 'duo') { run.opp.set(m.id, { ...(run.opp.get(m.id) || {}), name: o.name, admin: o.admin, left: true }); renderOpp(); }
      if(lastResult?.mode==='duo' && lastResult.opp.has(m.id)){
        lastResult.opp.get(m.id).left=true;
        renderDuoResult(); renderWatch();
      }
      renderLobby();
    } else if (m.t === 'r-msg') {
      const o = room.others.get(m.id) || { name: m.name };
      room.others.set(m.id, { ...o, name: m.name, admin: !!m.ad, host: o.host || (m.k === 'info' && m.d.host) });
      if (m.k === 'info' && !room.host) {
        room.route = { start: String(m.d.start || ''), target: String(m.d.target || ''), lang: String(m.d.lang || 'de') };
      } else if (m.k === 'start' && !room.host && !run) {
        const d = { start: String(m.d.start), target: String(m.d.target), lang: String(m.d.lang || 'de') };
        room.route = d;
        countdownThen(() => begin({ mode: 'duo', ...d }));
      } else if (m.k === 'prog' && run?.mode === 'duo') {
        run.opp.set(m.id, { ...(run.opp.get(m.id) || {}), name: m.name, admin: !!m.ad, at: String(m.d.at || ''), title: String(m.d.title || ''), portals: m.d.portals | 0 });
        renderOpp();
      } else if (m.k === 'done' && run?.mode === 'duo') {
        run.opp.set(m.id, { ...(run.opp.get(m.id) || {}), name: m.name, admin: !!m.ad, done: true, ms: +m.d.ms || 0, portals: m.d.portals | 0 });
        renderOpp();
      } else if (m.k === 'leave' && run?.mode === 'duo') {
        run.opp.set(m.id, { ...(run.opp.get(m.id) || {}), name: m.name, admin: !!m.ad, left: true });
        renderOpp();
      } else if (lastResult?.mode === 'duo' && (m.k === 'done' || m.k === 'prog' || m.k === 'leave')) {
        const o = lastResult.opp.get(m.id) || {};
        if (m.k === 'done') lastResult.opp.set(m.id, { ...o, name: m.name, admin: !!m.ad, done: true, ms: +m.d.ms || 0, portals: m.d.portals | 0 });
        else if (m.k === 'leave') lastResult.opp.set(m.id, { ...o, name: m.name, admin: !!m.ad, left: true });
        else lastResult.opp.set(m.id, { ...o, name: m.name, admin: !!m.ad, at: String(m.d.at || ''), title: String(m.d.title || ''), portals: m.d.portals | 0 });
        // Zuschauern folgen: der andere ist durch ein Portal gegangen oder fertig
        if (spectate?.id() === m.id) {
          if (m.k === 'prog' && m.d.title) spectate.goTo(String(m.d.title));
          else {
            // fertig oder weg: zum nächsten Mitläufer wechseln, sonst aufhören
            const msg = m.k === 'done' ? t('specDone', { name: m.name }) : t('specLeft', { name: m.name });
            const next = [...lastResult.opp.entries()].find(([id, o]) => id !== m.id && !o.done && !o.left);
            if (next) { toast(msg); spectate.watch(next[0], next[1].name, next[1].title || ''); }
            else spectate.stop(msg);
          }
        }
        renderDuoResult();
        renderWatch();
        spectate?.refresh();
      }
      renderLobby();
    }
  });

  function countdownThen(fn) {
    const el = $('countdown');
    let n = 3;
    el.textContent = n; el.classList.remove('hidden');
    const iv = setInterval(() => {
      n--;
      if (n > 0) { el.textContent = n; return; }
      clearInterval(iv);
      el.textContent = t('go');
      setTimeout(() => el.classList.add('hidden'), 500);
      fn();
    }, 1000);
  }

  // ---------- Tages-Speedrun ----------
  // Ohne Konto: zufällige Gast-ID (im Browser gespeichert, bei abgelehnter Speicherung nur für diesen Tab)
  function guestId() {
    try {
      let id = localStorage.getItem('wikiseum:guest') || sessionStorage.getItem('wikiseum:guest');
      if (!id) {
        id = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()).replace(/[^a-z0-9-]/gi, '');
        localStorage.setItem('wikiseum:guest', id);
        sessionStorage.setItem('wikiseum:guest', id);
      }
      return id;
    } catch { return 'tab' + Date.now() + Math.random().toString(36).slice(2); }
  }
  async function runHeaders() {
    const h = { 'Content-Type': 'application/json', 'X-Guest': guestId() };
    const token = signedIn() ? await account().getToken().catch(() => null) : null;
    if (token) h.Authorization = `Bearer ${token}`;
    return h;
  }
  let daily = null;
  const dailyLang = () => getLang();
  async function loadDaily() {
    $('daily-note').textContent = '';
    try {
      const r = await fetch(`/api/game?a=daily&lang=${dailyLang()}`, { headers: await runHeaders() });
      daily = await r.json();
      if (!r.ok) throw new Error(serverError(daily, t('err.server')));
      const d = new Date(`${daily.date}T12:00:00`);
      const day = d.toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });
      $('daily-date').textContent = t('dailyDate', { date: day.charAt(0).toUpperCase() + day.slice(1) }) + (daily.lang !== getLang() ? ' ' + t('dailyLangNote') : '');
      $('daily-start').textContent = daily.start;
      $('daily-target').textContent = daily.target;
      renderBoard($('daily-board'), daily.board, daily.mine);
      $('daily-go').textContent = t('dailyStart');
      $('daily-note').textContent = daily.mine ? t('dailyMine', { time: fmtTime(daily.mine.ms), portals: plural(daily.mine.portals) }) : '';
    } catch (e) {
      $('daily-note').textContent = t('dailyDown');
    }
  }
  function renderBoard(tbody, list, mine) {
    if (!list?.length) { tbody.innerHTML = `<tr class="empty"><td colspan="4">${esc(t('boardEmpty'))}</td></tr>`; return; }
    let marked = false;
    tbody.innerHTML = list.slice(0, 50).map((e, i) => {
      const me = !marked && mine && e.ms === mine.ms && e.portals === mine.portals && e.name === mp.me.name;
      if (me) marked = true;
      return `<tr${me ? ' class="me"' : ''}><td>${i + 1}</td><td>${e.admin ? STAR : ''}${esc(e.name)}${e.lang ? ` <small class="lang-tag">${esc(e.lang.toUpperCase())}</small>` : ''}</td><td>${e.portals}</td><td>${fmtTime(e.ms)}</td></tr>`;
    }).join('');
  }
  $('daily-go').addEventListener('click', async () => {
    if (!daily) await loadDaily();
    if (!daily?.start) return;
    begin({ mode: 'daily', start: daily.start, target: daily.target, lang: daily.lang });
  });

  // ---------- Lauf ----------
  function begin(r) {
    lastResult=null;
    $('guess-bar').classList.add('hidden');
    $('guess-pause').classList.add('hidden');
    run = { ...r, steps: [], path: [], t0: 0, started: false, opp: new Map(r.mode==='duo' ? room.others : []) };
    $('rh-target').textContent = r.target;
    $('rh-time').textContent = '0:00.0';
    $('rh-portals').textContent = plural(0);
    $('rh-opp').textContent = '';
    $('race-hud').classList.remove('hidden');
    $('result').classList.add('hidden');
    enter(r.start, r.lang);
  }
  function tick() {
    if (!run?.started) return;
    $('rh-time').textContent = fmtTime(performance.now() - run.t0);
  }
  function renderOpp() {
    if (!run || run.mode !== 'duo') return;
    const all = [...run.opp.values()].filter((o) => !o.left || run.opp.size <= 5)
      .sort((a, b) => (b.done ? 1 : 0) - (a.done ? 1 : 0) || (a.done && b.done ? a.ms - b.ms : 0));
    const more = all.length - 5;
    $('rh-opp').innerHTML = all.slice(0, 5).map((o) => {
      const star = o.admin ? STAR : '';
      if (o.done) return star + esc(t('oppDone', { name: o.name, time: fmtTime(o.ms), portals: plural(o.portals) }));
      if (o.left) return star + esc(t('oppLeft', { name: o.name }));
      return star + esc(`${o.name}: ${plural(o.portals || 0)}${o.at ? ', ' + t('oppAt', { at: o.at }) : ''}`);
    }).join('<br>') + (more > 0 ? `<br><small>${esc(t('morePlayers', { n: more }))}</small>` : '');
  }

  // Ankunft in einem Flügel (von main.js nach jeder Reise gemeldet)
  async function arrive(article, { via, back }) {
    if (!run) return;
    if (!run.started) {
      if (article.title !== run.start) return;
      run.started = true;
      run.path.push({ title: article.displayTitle });
      if (run.mode === 'daily') {
        try {
          const r = await fetch('/api/game?a=start', { method: 'POST', headers: await runHeaders(), body: JSON.stringify({ lang: run.lang }) });
          const d = await r.json();
          if (!r.ok) throw new Error(serverError(d, t('serverDown')));
          run.runId = d.runId;
        } catch (e) { toast(t('notCounted', { reason: e.message || t('serverDown') })); run.offline = true; }
      }
      $('rh-at').textContent = article.displayTitle;
      run.t0 = performance.now();
      clearInterval(timer);
      timer = setInterval(tick, 100);
      return;
    }
    run.steps.push({ via, back: !!back });
    run.path.push({ title: article.displayTitle, back: !!back });
    const portals = run.steps.length;
    $('rh-at').textContent = article.displayTitle;
    $('rh-portals').textContent = plural(portals);
    if (run.mode === 'duo') mp.sendRaw({ t: 'r-msg', k: 'prog', d: { at: article.displayTitle, title: article.title, portals } });
    if (article.title === run.target) finish();
  }

  let lastResult = null;
  async function finish() {
    const r = run;
    run = null;
    clearInterval(timer);
    const ms = performance.now() - r.t0;
    const portals = r.steps.length;
    $('race-hud').classList.add('hidden');
    releaseMouse();
    lastResult = { ...r, ms:Math.round(ms), portals };
    $('res-board').closest('table').parentElement.classList.toggle('group-ranking',r.mode==='duo');
    achievements?.unlock('race');
    if (ms < 120000) achievements?.unlock('fast');
    if (r.mode === 'daily') achievements?.unlock('daily');
    $('res-kicker').textContent = r.mode === 'daily' ? t('modeDaily') : r.mode === 'duo' ? t('modeDuo') : t('modeSolo');
    $('res-board-wrap').querySelector('.board-head').textContent = r.mode === 'duo' ? t('result') : t('boardToday');
    $('res-title').textContent = `${r.start} → ${r.target}`;
    $('res-time').textContent = fmtTime(ms);
    $('res-portals').textContent = portals;
    $('res-note').textContent = '';
    $('res-board-wrap').classList.add('hidden');
    $('res-path').innerHTML = r.path.map((p) => `<li${p.back ? ' class="back"' : ''}>${esc(p.title)}${p.back ? ` (${esc(t('backMark'))})` : ''}</li>`).join('');
    $('result').classList.remove('hidden');
    $('result').querySelector('.result-panel').scrollTop=0;

    if (r.mode === 'duo') {
      mp.sendRaw({ t: 'r-msg', k: 'done', d: { ms: Math.round(ms), portals } });
      renderDuoResult();
      renderWatch();
    }
    if (r.mode === 'daily' && r.runId && !r.offline) {
      $('res-note').textContent = t('checking');
      try {
        const res = await fetch('/api/game?a=finish', {
          method: 'POST', headers: await runHeaders(),
          body: JSON.stringify({ runId: r.runId, steps: r.steps, name: mp.me.name }),
        });
        const d = await res.json();
        if (!res.ok) throw new Error(serverError(d, t('notAccepted')));
        $('res-time').textContent = fmtTime(d.ms);
        $('res-note').textContent = d.better
          ? t('newBest', { rank: d.rank, total: d.board.length })
          : t('keptBest', { time: fmtTime(d.best.ms), portals: plural(d.best.portals), rank: d.rank, total: d.board.length });
        renderBoard($('res-board'), d.board, d.best);
        $('res-board-wrap').classList.remove('hidden');
      } catch (e) { $('res-note').textContent = e.message || t('notAccepted'); }
    } else if (r.mode === 'daily') {
      $('res-note').textContent = t('notRated');
    }
  }
  function renderDuoResult() {
    if (!lastResult || lastResult.mode !== 'duo') return;
    if ([...lastResult.opp.values()].length && ![...lastResult.opp.values()].some((o) => o.done && o.ms < lastResult.ms)) achievements?.unlock('win');
    const rows = [{ name: mp.me.name, admin: isAdmin(), ms: lastResult.ms, portals: lastResult.portals, me: true }]
      .concat([...lastResult.opp.values()].filter((o) => o.done).map((o) => ({ name: o.name, admin: o.admin, ms: o.ms, portals: o.portals })))
      .sort((a, b) => a.ms - b.ms);
    const waiting = [...lastResult.opp.values()].filter((o) => !o.done && !o.left).map((o) => o.name);
    $('res-note').textContent = rows[0].me
      ? (waiting.length ? t('duoFirst', { names: waiting.length > 3 ? waiting.slice(0, 3).join(', ') + ' …' : waiting.join(', ') }) : t('duoWon'))
      : (rows.length > 2 ? t('duoPlace', { rank: rows.findIndex((r) => r.me) + 1, total: rows.length + waiting.length, name: rows[0].name }) : t('duoLost', { name: rows[0].name }));
    renderRanking($('res-board'), rows, 'portals', [...lastResult.opp.values()].filter(o=>!o.done&&!o.left));
    $('res-board-wrap').querySelector('.board-head').textContent = t('groupBoard');
    $('res-board-wrap').classList.remove('hidden');
  }

  // Noch laufende Mitläufer: zuschauen statt nur warten
  function renderWatch() {
    const wrap = $('res-watch');
    if (!spectate || !lastResult || lastResult.mode !== 'duo') { wrap.classList.add('hidden'); return; }
    const list = [...lastResult.opp.entries()].filter(([, o]) => !o.done && !o.left);
    wrap.classList.toggle('hidden', !list.length);
    if (!list.length) return;
    wrap.querySelector('.board-head').textContent = t('watchTitle');
    $('res-watch-list').innerHTML = list.map(([id, o]) =>
      `<button type="button" data-id="${esc(id)}"><span><b>${who(o.name, o.admin)}</b><small>${o.at ? esc(o.at) : t('specUnknown')} · ${plural(o.portals || 0)}</small></span><i>→</i></button>`).join('');
    $('res-watch-list').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
      const o = lastResult.opp.get(b.dataset.id);
      if (!o) return;
      $('result').classList.add('hidden');
      spectate.watch(b.dataset.id, o.name, o.title || '');
    }));
  }

  $('res-stay').addEventListener('click', () => { $('result').classList.add('hidden'); });
  $('res-menu').addEventListener('click', () => { $('result').classList.add('hidden'); showStart(); });

  function abort() {
    spectate?.stop();
    if (run?.mode === 'duo') mp.sendRaw({ t: 'r-msg', k: 'leave', d: {} });
    run = null;
    clearInterval(timer);
    $('race-hud').classList.add('hidden');
  }

  return {
    openInvite(code){
      pickMode('duo');
      showInvite($('duo-code'),code);
    },
    runHeaders,
    hasRanking:()=>!!lastResult && lastResult.mode!=='solo',
    reopenResult(){
      if(!lastResult)return;
      releaseMouse();
      $('result').classList.remove('hidden');
      if(lastResult.mode==='duo'){renderDuoResult();renderWatch();}
    },
    arrive,
    abort,
    // Mitläufer, die noch unterwegs sind (zum Wechseln beim Zuschauen)
    watchList: () => (lastResult?.mode === 'duo'
      ? [...lastResult.opp.entries()].filter(([, o]) => !o.done && !o.left).map(([id, o]) => ({ id, name: o.name, title: o.title || '' }))
      : []),
    showView,
    inRoom: () => !!room,
    running: () => !!run,
    resultOpen: () => !$('result').classList.contains('hidden'),
    // beim Zurückkehren ins Startmenü: Ansicht passend halten
    onShowStart() {
      lastResult=null;
      abort();
      $('result').classList.add('hidden');
      if (room) renderLobby();
      if (!$('view-daily').classList.contains('hidden')) loadDaily();
    },
    refreshAccount() { updateDuoNote(); if (!$('view-daily').classList.contains('hidden')) loadDaily(); },
    refreshLang() {
      translateHelp();
      paintModes();
      updateDuoNote();
      if (room) renderLobby();
      if (run) { $('rh-portals').textContent = plural(run.steps.length); renderOpp(); }
      loadDaily();
    },
  };
}
