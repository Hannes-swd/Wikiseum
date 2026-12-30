import {mask,shuffle} from './mystery.js';
import './consent.js';
import * as THREE from 'three';
import { isBlockedTitle } from './safe.js';
import { initIntro, hideIntro } from './intro.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { searchPages, loadArticle, fetchThumbs } from './wiki.js';
import { attachSuggest } from './suggest.js';
import { buildLayout, CELL } from './layout.js';
import { buildWorld } from './world.js';
import { themeFor } from './themes.js';
import { createMultiplayer } from './multiplayer.js';
import { initAccount } from './account.js';
import { createGuess } from './guess.js';
import { createGame } from './game.js';
import { createAdmin } from './admin.js';
import { createRadio } from './radio.js';
import { createAchievements } from './achievements.js';
import { t as tr, getLang as uiLang, setLang as setUiLang, applyStatic, onLangChange, LANGS } from './i18n.js';

const hslCss = (c) => `hsl(${Math.round(c.h * 360)}, ${Math.round(c.s * 100)}%, ${Math.round(c.l * 100)}%)`;

const $ = (id) => document.getElementById(id);
const EYE = 1.65;
const RADIUS = 0.4;
const REACH = 9;

// ---------- Renderer & Szene ----------
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.3;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0e0e10);
scene.fog = new THREE.Fog(0x0e0e10, 30, 80);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.42;
const mp = createMultiplayer({ scene });
const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, 200);
camera.rotation.order = 'YXZ';
scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8478, 0.28));
const sun = new THREE.DirectionalLight(0xfff6ea, 0.38);
sun.position.set(0.6, 1, 0.35);
scene.add(sun);
const fill = new THREE.DirectionalLight(0xe6eeff, 0.12);
fill.position.set(-0.5, 0.6, -0.8);
scene.add(fill);

// Nachbearbeitung: sanftes Leuchten (Bloom) für Lichtbänder und Portale
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth / 2, window.innerHeight / 2), 0.42, 0.35, 1.5);
composer.addPass(bloom);
composer.addPass(new OutputPass());

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

// Blender-Modelle (models/*.glb) einmal laden
const MODEL_NAMES = ['portal', 'bench', 'plinth', 'spot'];
const modelsReady = (async () => {
  const loader = new GLTFLoader();
  const out = {};
  await Promise.all(MODEL_NAMES.map(async (n) => {
    try { out[n] = (await loader.loadAsync(`models/${n}.glb`)).scene; } catch (e) { console.warn('Modell fehlt:', n, e); }
  }));
  return out;
})();
const fontsReady = Promise.race([
  Promise.all(['400 20px Inter', '600 20px Inter', '700 20px Inter', '800 20px Inter'].map((f) => document.fonts.load(f))),
  new Promise((r) => setTimeout(r, 2500)),
]);

// ---------- Zustand ----------
const state = {
  // Fester Seed: alle Besucher bekommen dasselbe Museum und treffen sich darin
  lang: 'de', seed: '1',
  world: null, article: null, history: [],
  x: 0, z: 0, yaw: 0, pitch: 0, h: 0, vy: 0,
  keys: {}, locked: false, busy: false,
  hover: null, room: null,
  touchMove: { x: 0, y: 0 },
};

const achievements = createAchievements({ toast: (msg) => toast(msg, 'ok') });
onLangChange(() => achievements.render());

// ---------- Startbildschirm & Suche ----------
const searchInput = $('search');
const sugList = $('suggestions');


let shownPeople = -1;
function updatePeople() {
  shownPeople = mp.count();
  if (shownPeople > 0 && !state.attract) achievements.unlock('meet');
  const el = $('where-people');
  el.textContent = shownPeople === 0 ? '' : shownPeople === 1 ? tr('people1') : tr('peopleN', { n: shownPeople });
}
// Name: auf der Startseite und im Pausenmenü, beide Felder bleiben gleich
// Konto: als Gast nur ein Name im Browser; angemeldet wird der Name im Konto gespeichert
let account = null;
let accInfo = { signedIn: false };
let isAdmin = false;
function renderAccount() {
  const { signedIn } = accInfo;
  $('acc-status').textContent = signedIn ? tr('signedIn') : tr('guest');
  if (signedIn && isAdmin) $('acc-status').insertAdjacentHTML('afterbegin', '<span class="admin-star" title="Admin">★</span> ');
  $('acc-note').textContent = signedIn ? tr('accNoteUser') : tr('accNoteGuest');
  $('btn-profile').classList.toggle('hidden', !signedIn || !account);
  $('btn-login').textContent = tr('login');
  $('btn-login').classList.toggle('hidden', signedIn || !account);
  if (!signedIn && $('account-gate').open) $('account-gate').close('cancel');
}
{
  const el = $('name');
  el.value = mp.me.name;
  const save = () => { mp.setName(el.value); el.value = mp.me.name; account?.saveName(mp.me.name); };
  el.addEventListener('change', save);
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter') { save(); el.blur(); } });
  const btn = $('btn-login');
  initAccount({
    getName: () => mp.me.name,
    setName: (n) => { mp.setName(n); el.value = mp.me.name; },
    onChange: (info) => {
      accInfo = info;
      renderAccount();
      setTimeout(() => {
        game?.refreshAccount();
        if (account) { admin.refresh(info.signedIn); mp.setAuth(info.signedIn ? account.getToken : null); }
      }, 0);
    },
  }).then((acc) => {
    if (!acc.available) return;
    account = acc;
    const gate = $('account-gate');
    $('btn-profile').addEventListener('click', () => {
      if (!acc.signedIn()) return;
      gate.returnValue = 'cancel';
      gate.showModal();
    });
    gate.addEventListener('close', () => {
      if (!acc.signedIn()) return;
      if (gate.returnValue === 'show') acc.openProfile();
      if (gate.returnValue === 'logout') acc.signOut();
    });
    renderAccount();

    admin.refresh(acc.signedIn());
    if (acc.signedIn()) mp.setAuth(acc.getToken);
    btn.addEventListener('click', () => { if (!acc.signedIn()) acc.signIn(); });
  }).catch((e) => console.warn('Anmeldung nicht verfügbar', e));
}

// ---------- Museumsradio ----------
const radio = createRadio({ onChange: (i) => renderRadio(i) });
// Sendercover in der Auswahl und im Miniplayer
function tile(s) {
  return '<img src="radio-logos/' + s.id + '.svg" alt="" draggable="false">';
}
function renderRadio(info) {
  const st = radio.stations, n = st.length, i = info.index;
  for (const box of document.querySelectorAll('.radio')) {
    box.classList.toggle('off', !info.active);
    box.style.setProperty('--rd', info.station.color);
    // Senderskala: links und rechts die Nachbarn, in der Mitte der laufende
    const strip = box.querySelector('.rd-strip');
    strip.innerHTML = [-2, -1, 0, 1, 2].map((d) => {
      const s = st[(i + d + n * 2) % n];
      return '<button type="button" class="rd-st' + (d === 0 ? ' cur' : '') + '" data-st="' + s.id + '" aria-label="' + s.name + '" title="' + s.name + '">' + tile(s) + '</button>';
    }).join('');
    for (const b of strip.querySelectorAll('button')) b.addEventListener('click', () => radio.setStation(b.dataset.st));
    box.querySelector('.rd-mini').innerHTML = tile(info.station);
    box.querySelector('.rd-bar-text b').textContent = info.station.name;
    box.querySelector('.rd-bar-text small').textContent = info.active ? tr('radioPlays') : tr('radioPaused');
    box.querySelector('.rd-name b').textContent = info.station.name;
    box.querySelector('.rd-name small').textContent = tr('radio.' + info.station.id);
    box.querySelector('.rd-vol i').style.width = Math.round(info.volume * 100) + '%';
    for (const play of box.querySelectorAll('.rd-play')) {
      play.classList.toggle('paused', !info.active);
      play.title = info.active ? tr('radioPause') : tr('radioOn');
    }
  }
}
const RADIO_OPEN = 'wikiseum:radioopen';
function setRadioOpen(open) {
  for (const b of document.querySelectorAll('.radio')) b.classList.toggle('collapsed', !open);
  try { localStorage.setItem(RADIO_OPEN, open ? '1' : '0'); } catch { /* abgelehnt */ }
}
try { if (localStorage.getItem(RADIO_OPEN) === '1') setRadioOpen(true); } catch { /* abgelehnt */ }
for (const box of document.querySelectorAll('.radio')) {
  for (const b of box.querySelectorAll('.rd-open')) b.addEventListener('click', () => setRadioOpen(true));
  box.querySelector('.rd-close').addEventListener('click', () => setRadioOpen(false));
  box.querySelector('.rd-prev').addEventListener('click', () => radio.turn(-1));
  box.querySelector('.rd-next').addEventListener('click', () => radio.turn(1));
  for (const b of box.querySelectorAll('.rd-play')) b.addEventListener('click', () => radio.toggle());
  for (const b of box.querySelectorAll('.rd-skip')) b.addEventListener('click', () => radio.next());
  box.querySelector('.rd-quiet').addEventListener('click', () => radio.setVolume(radio.info().volume - 0.1));
  box.querySelector('.rd-loud').addEventListener('click', () => radio.setVolume(radio.info().volume + 0.1));
  // Lautstärke: ziehen und dabei live sehen, wie weit der Regler steht
  const vol = box.querySelector('.rd-vol');
  const setVolFrom = (e) => { const r = vol.getBoundingClientRect(); radio.setVolume((e.clientX - r.left) / r.width); };
  let volDrag = false;
  vol.addEventListener('pointerdown', (e) => { volDrag = true; setVolFrom(e); e.preventDefault(); });
  window.addEventListener('pointermove', (e) => { if (volDrag) setVolFrom(e); });
  window.addEventListener('pointerup', () => { volDrag = false; });
  window.addEventListener('pointercancel', () => { volDrag = false; });
  // Mausrad über dem Player dreht die Senderskala
  box.addEventListener('wheel', (e) => { e.preventDefault(); radio.turn(e.deltaY > 0 ? 1 : -1); }, { passive: false });
}
renderRadio(radio.info());
onLangChange(() => renderRadio(radio.info()));

function readOptions() {


  state.lang = $('lang').value;
}

// Vorschläge: echte Wikipedia-Seiten mit Bild und Kurzbeschreibung; Auswahl öffnet den Flügel
const mainSuggest = attachSuggest(searchInput, {
  list: sugList,
  getLang: () => $('lang').value,
  onPick: (p) => enterMuseum(p.title),
});
$('search-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  readOptions();
  const q = searchInput.value.trim();
  if (!q) return;
  // ohne Auswahl: beste echte Seite nehmen
  let t = q;
  try { const r = await searchPages(state.lang, q); if (r.length) t = r[0].title; } catch { /* direkt versuchen */ }
  enterMuseum(t);
});
// ---------- Admin ----------
const admin = createAdmin({
  account: () => account,
  toast,
  onAdminChange: (a) => { isAdmin = a; renderAccount(); },
});
$('mode-admin').addEventListener('click', () => admin.open());

// ---------- Sprache ----------
// Die Auswahl unten im Startmenü stellt Wikipedia und Oberfläche zugleich um.
$('lang').value = uiLang();
state.lang = uiLang();
applyStatic();
renderAccount();
$('lang').addEventListener('change', () => setUiLang($('lang').value));
onLangChange((lang) => {
  if (state.attract || !state.article) state.lang = lang;
  renderAccount();
  updatePeople();
  updateLockUi();
  account?.setLanguage?.(lang);
  game.refreshLang();
  admin.rerender();
  if (state.article && state.attract) setCaption(state.article.displayTitle);
  // Hintergrund sofort in der neuen Sprache zeigen
  if (state.attract && typeof switchBackdropNow === 'function') switchBackdropNow();
});

// Spielmodi (Wettlauf, Tages-Speedrun)
// ---------- Zuschauen: einem anderen Läufer folgen ----------
const spectate = { id: null, name: '', mode: 'follow', dist: 4.6, list: () => [] };
function spectateBar() {
  const on = !!spectate.id;
  $('spectate').classList.toggle('hidden', !on || state.attract);
  if (!on) return;
  $('spec-name').textContent = spectate.name;
  $('spec-follow').classList.toggle('on', spectate.mode === 'follow');
  $('spec-free').classList.toggle('on', spectate.mode === 'free');
  // Mehrere Mitläufer: zwischen ihnen wechseln
  const list = spectate.list();
  const i = list.findIndex((e) => e.id === spectate.id);
  const many = list.length > 1;
  $('spec-prev').classList.toggle('hidden', !many);
  $('spec-next').classList.toggle('hidden', !many);
  $('spec-count').textContent = many ? `${i + 1}/${list.length}` : '';
}
function spectateSwitch(step) {
  const list = spectate.list();
  if (list.length < 2) return;
  const i = list.findIndex((e) => e.id === spectate.id);
  const n = list[((i < 0 ? 0 : i) + step + list.length) % list.length];
  if (n && n.id !== spectate.id) spectate.watchNext(n);
}
function spectateStop(msg) {
  if (!spectate.id) return;
  spectate.id = null;
  spectateBar();
  if (msg) toast(msg);
}
$('spec-follow').addEventListener('click', () => { spectate.mode = 'follow'; spectateBar(); if (!isTouch) canvas.requestPointerLock(); });
$('spec-free').addEventListener('click', () => { spectate.mode = 'free'; spectateBar(); if (!isTouch) canvas.requestPointerLock(); });
$('spec-stop').addEventListener('click', () => spectateStop());
$('spec-prev').addEventListener('click', () => spectateSwitch(-1));
$('spec-next').addEventListener('click', () => spectateSwitch(1));

async function watchPeer(id, name, title) {
  spectate.id = id; spectate.name = name; spectate.mode = 'follow';
  spectateBar();
  // direkt weiterschauen statt Pausenmenü
  state.skipPause = true;
  updateLockUi();
  if (!isTouch) { try { const pl = canvas.requestPointerLock(); if (pl?.catch) pl.catch(() => {}); } catch { /* ohne Klick nicht erlaubt */ } }
  if (title && state.article?.title !== title) await travel(title, { push: false });
  const p = mp.peers.get(id);
  if (p) { state.yaw = p.ty; state.pitch = -0.1; }
  spectateBar();
}
const game = createGame({
  achievements,
  isAdmin: () => isAdmin,
  mp,
  account: () => account,
  getLang: () => $('lang').value,
  enter: (title, lang) => enterMuseum(title, lang),
  showStart: () => showStart(),
  releaseMouse: () => document.exitPointerLock?.(),
  toast: (m) => toast(m),
  spectate: {
    watch: watchPeer,
    goTo(title) { if (spectate.id && title && state.article?.title !== title) travel(title, { push: false }); },
    stop: (msg) => spectateStop(msg),
    refresh: () => spectateBar(),
    active: () => !!spectate.id,
    id: () => spectate.id,
  },
});

const guess = createGuess({state,mp,game,travel,showStart,resume,updateLockUi,toast});

// Mitläufer, zwischen denen beim Zuschauen gewechselt werden kann
spectate.list = () => { try { return game.watchList(); } catch { return []; } };
spectate.watchNext = (e) => watchPeer(e.id, e.name, e.title);

function enterMuseum(title, lang) {
  if (lang) state.lang = lang; else readOptions();
  state.history = [];
  mainSuggest.clear();
  travel(title, { push: false });
}

// Schild unten rechts im Startmenü: welcher Flügel gerade im Hintergrund zu sehen ist
function animateMasks(container) {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) if (walker.currentNode.data.includes(mask)) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const parts = node.data.split(mask);
    const fragment = document.createDocumentFragment();
    fragment.append(parts.shift());
    for (const part of parts) {
      const span = document.createElement('span');
      span.className = 'mystery-word';
      span.setAttribute('aria-label', '???');
      span.textContent = shuffle();
      fragment.append(span, part);
    }
    node.replaceWith(fragment);
  }
}
let nextShuffle = 0;
function setCaption(title) {
  const el = $('start-caption');
  el.innerHTML = `<span class="cap-kicker">${tr('inBackground')}</span><span class="cap-title"></span>`;
  el.querySelector('.cap-title').textContent = title;
  if (state.article?.puzzle) animateMasks(el);
}

function openModeAction() {
  if (state.busy || !$('detail').classList.contains('hidden') || !$('bigmap').classList.contains('hidden')) return;
  if (guess.active) return guess.action();
  if (!game.hasRanking() || spectate.id) return;
  state.keys={}; state.paused=false;
  game.reopenResult();
  updateLockUi();
}
$('guess-action').onclick=$('guess-pause').onclick=openModeAction;
$('res-stay').addEventListener('click',()=>{
  if(game.hasRanking()){
    const title=getLangForBoard();
    $('guess-action').textContent=title+(isTouch?'':' · G');
    $('guess-pause').textContent=title;
    $('guess-score').textContent='';
    $('guess-bar').classList.remove('hidden');
    $('guess-pause').classList.remove('hidden');
  }
  resume();
});
function getLangForBoard(){
  return $('lang').value==='de'?'Bestenliste':'Leaderboard';
}
function showStart() {
  guess.reset();
  document.exitPointerLock?.();
  if (typeof scheduleBackdrop === 'function' && state.world) setTimeout(scheduleBackdrop, 0);
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  state.attract = true;
  game?.onShowStart();
  mp.leave();
  updatePeople();
  if (state.article) setCaption(state.article.displayTitle);
  $('start').classList.remove('hidden');
  $('hud').classList.add('hidden');
  searchInput.focus();
  searchInput.select();
  updateLockUi();
}

// ---------- Reisen zwischen Flügeln ----------
// Warp-Übergang: Sichtfeld weitet sich, Bildschirm füllt sich mit der Portalfarbe
// Heller Übergang wie ins Licht: weißer Kern, Portalfarbe als Ring, feine Lichtstrahlen, Rand im Museumsweiß
function warpLayers(color, core = 0.95) {
  const c = color || '#d9d6cf';
  return [
    `radial-gradient(circle at 50% 50%, rgba(255,255,255,${core}) 0%, rgba(255,255,255,0.75) 16%, transparent 46%)`,
    `repeating-conic-gradient(from 0deg at 50% 50%, rgba(255,255,255,0) 0deg 3.2deg, rgba(255,255,255,0.32) 3.6deg 4deg, rgba(255,255,255,0) 4.4deg 7deg)`,
    `radial-gradient(circle at 50% 50%, ${c} 0%, ${c} 30%, #f1f0ed 78%)`,
  ].join(',');
}
function startWarp(color) {
  $('warp').style.background = warpLayers(color);
  return new Promise((resolve) => { state.warp = { dir: 1, t: state.warp?.t || 0, resolve }; });
}
function endWarp(color) {
  if (color) $('warp').style.background = warpLayers(color, 1);
  state.warp = { dir: -1, t: state.warp ? state.warp.t : 1 };
}

async function warmUp(world) {
  try { await renderer.compileAsync(world.group, camera, scene); } catch { /* ältere Browser: beim ersten Bild */ }
  const texs = new Set();
  world.group.traverse((o) => {
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of ms) {
      if (!m) continue;
      for (const k of ['map', 'emissiveMap', 'alphaMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) if (m[k]?.isTexture) texs.add(m[k]);
      if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u?.value?.isTexture) texs.add(u.value);
    }
  });
  let i = 0;
  for (const tx of texs) {
    if (tx.image) renderer.initTexture(tx);
    if (++i % 16 === 0) await new Promise((r) => requestAnimationFrame(r));
  }
}

async function travel(title, opts = {}) {
  const puzzle = guess.active && !guess.exploring && !opts.backdrop;
  const { push = true, fromHash = false, color = null, backdrop = false } = opts;
  if (state.busy) { if (!backdrop) state.pendingTravel = [title, opts]; return; }
  state.busy = true;
  closeDetail(false);
  const warpIn = state.world && !backdrop ? startWarp(color) : Promise.resolve();
  const slow = backdrop ? null : setTimeout(() => {
    $('loading-text').textContent = tr('opening', { title: puzzle && title === '?' ? mask : title });
    if (puzzle) animateMasks($('loading-text'));
    $('loading').classList.remove('hidden');
  }, state.world ? 1200 : 0);
  try {
    const [article, models] = await Promise.all([puzzle ? guess.page(title) : loadArticle(state.lang, title), modelsReady, fontsReady]);
    // Jugendschutz: gesperrte Artikel werden nicht betreten
    if (article.blocked) throw Object.assign(new Error('blocked'), { blocked: true });
    await warpIn;
    // Vom Startmenü aus beginnt ein neuer Rundgang; Hintergrund-Flügel zählen nicht als „zurück“
    if (state.attract && !backdrop) state.history = [];
    else if (push && state.article && !backdrop) state.history.push(state.article.title);
    const layout = buildLayout(article, state.seed);
    const backTitle = state.history[state.history.length - 1] || null;
    const world = buildWorld(layout, article, { renderer, backTitle, models });
    if (state.world) { scene.remove(state.world.group); state.world.dispose(); }
    state.world = world;
    state.hover = null;
    // Nebel/Hintergrund passend zum Raum-Design
    const fog = world.theme?.fog;
    scene.fog.color.set(fog ? fog.color : 0x0e0e10); scene.fog.near = fog ? fog.near : 30; scene.fog.far = fog ? fog.far : 80;
    scene.background.set(fog ? fog.color : 0x0e0e10);
    if (world.theme && !backdrop) achievements.unlock('theme:' + world.theme.id);
    state.article = article;
    scene.add(world.group);
    // Shader übersetzen und Texturen hochladen, solange der Übergang das Bild verdeckt –
    // sonst friert das erste Bild im neuen Flügel für eine halbe Sekunde ein
    await warmUp(world);
    state.x = world.spawn.x; state.z = world.spawn.z; state.yaw = world.spawn.yaw; state.pitch = 0;
    state.vx = 0; state.vz = 0;
    state.portalCooldown = performance.now() + 1500;
    world.player = state;
    world.start();
    if (!puzzle) {
      const titles = world.portalTitles();
      if (world.needsLeadImage()) titles.push(article.title);
      fetchThumbs(state.lang, titles, (images, attempt) => {
        world.setPortalThumbs(images, attempt);
        if (images.has(article.title)) world.leadFallback(images.get(article.title), attempt);
      }, () => state.world === world);
    }
    if (!state.warp && !backdrop) state.warp = { dir: 1, t: 1 };
    if (backdrop) {
      // kein Warp-Schleier über dem Startmenü (konnte nach Tab-Wechsel hängen bleiben)
      if (state.warp) endWarp();
      // Startbildschirm: Halle im Hintergrund, Kamera dreht langsam
      state.attract = true;
      setCaption(article.displayTitle);
      return;
    }
    state.attract = false;
    if (!guess.active) mp.setWing(`${state.lang}|${article.title}`);
    endWarp(color ? null : '#f4f3f0');
    hideIntro();
    radio.start();
    spectateBar();
    $('start').classList.add('hidden');
    $('hud').classList.remove('hidden');
    $('where-article').textContent = article.displayTitle;
    if (puzzle) animateMasks($('where-article'));
    state.wasLocked = false;
    state.paused = false;
    updateLockUi();
    if (guess.active) { guess.arrived(); updateLockUi(); return; }
    game.arrive(article, { via: title, back: !!opts.back });
    if (!backdrop) { achievements.visit(state.lang, article.title); if (opts.color) achievements.unlock('portal1'); }
    if (!fromHash) {
      ignoreHash = true;
      location.hash = `${state.lang}/${encodeURIComponent(article.title)}`;
    }
    updateLockUi();
  } catch (err) {
    console.error(err);
    // Hintergrund-Flügel im Startmenü: Fehler still übergehen, der nächste kommt ja gleich
    if (!backdrop) toast(err.blocked ? tr('blockedArticle', { title }) : tr('loadFail', { title, err: err.message }));
    if (state.warp) endWarp();
    if (!state.world || (puzzle && state.attract)) showStart();
  } finally {
    clearTimeout(slow);
    state.busy = false;
    if (state.pendingTravel) { const [t, o] = state.pendingTravel; state.pendingTravel = null; setTimeout(() => travel(t, o), 0); }
    $('loading').classList.add('hidden');
  }
}

function goBack() {
  if (!state.history.length) return;
  const prev = state.history.pop();
  travel(prev, { push: false, color: '#ff9a52', back: true });
}

$('btn-mainmenu').addEventListener('click', () => {
  if (guess.canGiveUp()) return guess.giveUp();
  state.paused = false; updateLockUi(); showStart();
});
$('btn-resume').addEventListener('click', resume);
// Lauf abbrechen: zurück ins Startmenü
$('btn-abort').addEventListener('click', () => { game.abort(); state.paused = false; updateLockUi(); showStart(); });
$('btn-map').addEventListener('click', () => { state.paused = false; updateLockUi(); openBigMap(); });
$('btn-menu').addEventListener('click', () => { state.paused = true; updateLockUi(); });
// Klick neben das Menü: weiterspielen
$('pause').addEventListener('click', (e) => { if (e.target.id === 'pause') resume(); });
function resume() {
  state.paused = false;
  if (isTouch) updateLockUi(); else canvas.requestPointerLock();
}
$('btn-wiki').addEventListener('click', () => {
  if (!guess.active && state.article) window.open(`https://${state.lang}.wikipedia.org/wiki/${encodeURIComponent(state.article.title.replace(/ /g, '_'))}`, '_blank', 'noopener');
});

// URL: #de/Titel  (teilbar; ein altes ?seed=… wird ignoriert)
let ignoreHash = false;
function fromHash() {
  if (guess.active) return false;
  const m = location.hash.match(/^#([a-z-]+)\/([^?]+)(?:\?seed=(.*))?$/);
  if (!m) return false;
  state.lang = m[1];
  if (LANGS.includes(m[1])) { $('lang').value = m[1]; setUiLang(m[1]); }
  const title = decodeURIComponent(m[2]);
  if (state.article && state.article.title === title) return true;
  travel(title, { push: !!state.article, fromHash: true });
  return true;
}
window.addEventListener('hashchange', () => {
  if (ignoreHash) { ignoreHash = false; return; }
  fromHash();
});

// ---------- Maus / Tastatur ----------
canvas.addEventListener('click', () => {
  if (isTouch || state.attract) return;
  if (!state.locked) { canvas.requestPointerLock(); return; }
  if (state.hover) interact(state.hover.userData.exhibit, state.hover.userData.room);
});
document.addEventListener('pointerlockchange', () => {
  state.locked = document.pointerLockElement === canvas;
  if (state.locked) { state.wasLocked = true; state.skipPause = false; }
  updateLockUi();
});
// Pausenmenü: am Rechner immer, wenn die Maus frei ist (Esc), am Handy über den Menü-Knopf
function pauseVisible() {
  const inMuseum = !$('hud').classList.contains('hidden') && !state.attract &&
    $('detail').classList.contains('hidden') && $('bigmap').classList.contains('hidden') && $('result').classList.contains('hidden');
  return inMuseum && !state.skipPause && (isTouch ? !!state.paused : !state.locked);
}
function updateLockUi() {
  const show = pauseVisible();
  $('pause').classList.toggle('hidden', !show);
  $('btn-menu').classList.toggle('hidden', !isTouch || show || $('hud').classList.contains('hidden'));
  let racing = false;
  try { racing = game.running(); } catch { /* Spielmodi noch nicht bereit */ }
  $('btn-abort').classList.toggle('hidden', !racing);
  $('pause-kicker').textContent = racing ? tr('racing') : state.wasLocked ? tr('pause') : tr('wing');
  $('btn-resume').textContent = state.wasLocked ? tr('resume') : tr('enterWing');
}
document.addEventListener('mousemove', (e) => {
  if (!state.locked) return;
  state.yaw -= e.movementX * 0.0022;
  state.pitch -= e.movementY * 0.0022;
  state.pitch = Math.max(-1.4, Math.min(1.4, state.pitch));
});
document.addEventListener('keydown', (e) => {
  if (guess.modal || game.resultOpen()) return;
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  if ((guess.active || game.hasRanking()) && e.code === 'KeyG' && !e.repeat && !e.ctrlKey && !e.metaKey) { e.preventDefault(); openModeAction(); return; }
  state.keys[e.code] = true;
  if (e.code === 'KeyT' && state.world && !state.attract && state.locked) { e.preventDefault(); openChat(); return; }
  // Zuschauen: mit Tasten bedienen, die Maus ist ja im Bild gefangen
  if (spectate.id && !state.busy) {
    if (e.code === 'ArrowLeft') { e.preventDefault(); spectateSwitch(-1); return; }
    if (e.code === 'ArrowRight') { e.preventDefault(); spectateSwitch(1); return; }
    if (e.code === 'KeyF') { spectate.mode = spectate.mode === 'follow' ? 'free' : 'follow'; spectateBar(); return; }
    if (e.code === 'KeyX') { spectateStop(); return; }
  }
  if (e.code === 'KeyR' && !e.ctrlKey && !e.metaKey && state.world && !state.attract) {
    const st = radio.stations;
    const i = st.findIndex((s) => s.id === radio.info().station.id);
    radio.setStation(st[(i + 1) % st.length].id);
    toast(tr('radioNow', { name: radio.info().station.name }));
  }
  if (e.code === 'KeyM' && state.world) toggleBigMap();
  if (e.code === 'Space' && state.world && !state.attract && !state.busy && state.h <= (state.ground || 0) + 0.02
      && $('detail').classList.contains('hidden') && $('bigmap').classList.contains('hidden')) {
    e.preventDefault();
    state.vy = 4.8;
    mp.emote('jump');
    if (achievements.count('jumps') >= 50) achievements.unlock('jump50');
  }
  const emote = { Digit1: 'wave', Digit2: 'thumbs', Digit3: 'dance', Digit4: 'jump', Digit5: 'yes', Digit6: 'no' }[e.code];
  if (emote && state.world && !state.attract) mp.emote(emote);
  if (e.code === 'Escape') {
    const anyOpen = !$('detail').classList.contains('hidden') || !$('bigmap').classList.contains('hidden');
    if (!anyOpen && state.skipPause) { state.skipPause = false; updateLockUi(); }
    closeDetail(); closeBigMap();
  }
  if ((e.code === 'KeyE' || e.code === 'Enter') && state.hover && state.locked) interact(state.hover.userData.exhibit, state.hover.userData.room);
});
document.addEventListener('keyup', (e) => { state.keys[e.code] = false; });
window.addEventListener('blur', () => { state.keys = {}; });

// ---------- Chat (T) ----------
const chatInput = $('chat-input');
function openChat() {
  state.keys = {};
  $('chat').classList.add('open');
  chatInput.classList.remove('hidden');
  chatInput.value = '';
  setTimeout(() => chatInput.focus(), 0); // sonst landet das T im Feld
}
function closeChat() {
  $('chat').classList.remove('open');
  chatInput.classList.add('hidden');
  chatInput.blur();
}
chatInput.addEventListener('keydown', (e) => {
  e.stopPropagation();
  if (e.key === 'Enter') { if (chatInput.value.trim()) achievements.unlock('chat'); mp.chat(chatInput.value); closeChat(); }
  else if (e.key === 'Escape') closeChat();
});
chatInput.addEventListener('blur', () => setTimeout(closeChat, 0));
mp.onChat(({ name, admin, text, me }) => {
  if (me) admin = isAdmin;
  const li = document.createElement('li');
  li.innerHTML = `<b>${admin ? '<span class="admin-star">★</span> ' : ''}${esc(name)}</b>${esc(text)}`;
  $('chat-log').append(li);
  while ($('chat-log').children.length > 8) $('chat-log').firstElementChild.remove();
  setTimeout(() => li.classList.add('old'), 10000);
});

// ---------- Touch ----------
const isTouch = matchMedia('(pointer: coarse)').matches;
if (isTouch) {
  $('joystick').classList.remove('hidden');
  const touches = new Map();
  canvas.addEventListener('touchstart', (e) => {
    for (const t of e.changedTouches) {
      touches.set(t.identifier, { sx: t.clientX, sy: t.clientY, x: t.clientX, y: t.clientY, left: t.clientX < innerWidth * 0.4, time: performance.now() });
    }
    e.preventDefault();
  }, { passive: false });
  canvas.addEventListener('touchmove', (e) => {
    for (const t of e.changedTouches) {
      const s = touches.get(t.identifier);
      if (!s) continue;
      if (s.left) {
        const dx = t.clientX - s.sx, dy = t.clientY - s.sy;
        const len = Math.min(50, Math.hypot(dx, dy)) / 50;
        const a = Math.atan2(dy, dx);
        state.touchMove = { x: Math.cos(a) * len, y: Math.sin(a) * len };
        $('stick').style.transform = `translate(${Math.cos(a) * len * 40}px, ${Math.sin(a) * len * 40}px)`;
      } else {
        state.yaw -= (t.clientX - s.x) * 0.005;
        state.pitch = Math.max(-1.4, Math.min(1.4, state.pitch - (t.clientY - s.y) * 0.005));
      }
      s.x = t.clientX; s.y = t.clientY;
    }
    e.preventDefault();
  }, { passive: false });
  const end = (e) => {
    for (const t of e.changedTouches) {
      const s = touches.get(t.identifier);
      touches.delete(t.identifier);
      if (!s) continue;
      if (s.left) { state.touchMove = { x: 0, y: 0 }; $('stick').style.transform = ''; }
      else if (performance.now() - s.time < 300 && Math.hypot(t.clientX - s.sx, t.clientY - s.sy) < 12) {
        const hit = pick((t.clientX / innerWidth) * 2 - 1, -(t.clientY / innerHeight) * 2 + 1);
        if (hit) interact(hit.userData.exhibit, hit.userData.room);
      }
    }
  };
  canvas.addEventListener('touchend', end);
  canvas.addEventListener('touchcancel', end);
}

// ---------- Interaktion ----------
const raycaster = new THREE.Raycaster();
raycaster.far = REACH;
function pick(nx = 0, ny = 0) {
  if (!state.world) return null;
  raycaster.setFromCamera({ x: nx, y: ny }, camera);
  // Wände verdecken: nur was wirklich sichtbar vor einem liegt, ist anklickbar
  const hits = raycaster.intersectObjects(state.world.pickables, false);
  const first = hits[0];
  return first && first.object.userData.exhibit ? first.object : null;
}


const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const wikiUrl = (t) => `https://${state.lang}.wikipedia.org/wiki/${encodeURIComponent(t.replace(/ /g, '_'))}`;

function interact(ex, room) {
  if (!ex) return;
  if (ex.type === 'link') return travel(ex.title, { color: portalColor(ex) });
  if (ex.type === 'back') return goBack();
  const a = state.article;
  let html = '';
  // Links gibt es nur als Portale in den Räumen, nicht in der Leseansicht (sonst wäre jede Abkürzung ein Klick)
  if (ex.type === 'text' || ex.type === 'intro') {
    const s = ex.type === 'intro' ? a.sections[0] : ex.section;
    const crumb = s === a.sections[0] ? a.displayTitle : (s.parent && s.parent.title !== a.title && s.parent.title !== a.displayTitle ? `${a.displayTitle} › ${s.parent.title}` : a.displayTitle);
    html = `<div class="crumb">${esc(crumb)}</div><h2>${esc(s === a.sections[0] ? a.displayTitle : s.title)}</h2>`;
    html += s.paragraphs.map((p) => {
      const hl = ex.text && ex.text.includes(p.slice(0, 80)) ? ' class="hl"' : '';
      if (p.startsWith('• ')) return `<ul${hl}>${p.split('\n').map((l) => `<li>${esc(l.replace(/^•\s*/, ''))}</li>`).join('')}</ul>`;
      return `<p${hl}>${esc(p)}</p>`;
    }).join('');
    if (ex.type === 'intro' && s.facts.length) html += factsTable(s.facts);
  } else if (ex.type === 'facts') {
    html = `<div class="crumb">${esc(a.displayTitle)}</div><h2>${tr('facts')}</h2>${factsTable(ex.facts)}`;
  } else if (ex.type === 'image') {
    const big = ex.img.w >= 960 ? ex.img.src.replace(/\/500px-/, '/960px-') : ex.img.src;
    html = `<div class="crumb">${esc(room?.name || a.displayTitle)}</div>
      <img src="${esc(big)}" alt="${esc(ex.img.caption)}" />
      <p>${esc(ex.img.caption || '')}</p>`;
    if (ex.img.file) html += `<div class="detail-actions"><a href="https://${state.lang}.wikipedia.org/wiki/${encodeURIComponent(ex.img.file)}" target="_blank" rel="noopener">${tr('imagePage')}</a></div>`;
  }
  if (!guess.active) html += `<div class="detail-actions"><a href="${wikiUrl(a.title)}" target="_blank" rel="noopener">${tr('openOnWiki')}</a></div>`;
  openDetail(html);
}
function factsTable(facts) {
  return `<table>${facts.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table>`;
}
function openDetail(html) {
  $('detail-body').innerHTML = html;
  if (guess.active) animateMasks($('detail-body'));
  $('detail').classList.remove('hidden');
  document.exitPointerLock?.();
  const hl = $('detail-body').querySelector('.hl');
  $('detail').querySelector('.detail-scroll').scrollTop = 0;
  if (hl) setTimeout(() => hl.scrollIntoView({ block: 'center' }), 30);
  updateLockUi();
}
function closeDetail(relock = true) {
  if ($('detail').classList.contains('hidden')) return;
  $('detail').classList.add('hidden');
  if (relock && !isTouch) canvas.requestPointerLock();
  updateLockUi();
}
$('detail-close').addEventListener('click', () => closeDetail());
$('detail').addEventListener('click', (e) => { if (e.target === $('detail')) closeDetail(); });

let toastTimer;
function toast(msg, kind) {
  $('toast').textContent = msg;
  $('toast').classList.toggle('ok', kind === 'ok');
  $('toast').classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.add('hidden'), 4500);
}

// ---------- Bewegung & Kollision ----------
// Höhe des Bodens an dieser Stelle: 0 oder die Oberkante eines Möbels, auf dem man steht
function groundAt(x, z, h) {
  let g = 0;
  for (const b of state.world.colliders) {
    if (b.top === undefined || b.top > h + 0.02 || b.top <= g) continue;
    if (x < b.minX - RADIUS || x > b.maxX + RADIUS || z < b.minZ - RADIUS || z > b.maxZ + RADIUS) continue;
    g = b.top;
  }
  return g;
}

function collide() {
  const cs = state.world.colliders;
  for (let iter = 0; iter < 2; iter++) {
    for (const b of cs) {
      if (b.top !== undefined && state.h >= b.top - 0.02) continue; // hoch genug: darüber hinweg
      const cx = Math.max(b.minX, Math.min(state.x, b.maxX));
      const cz = Math.max(b.minZ, Math.min(state.z, b.maxZ));
      const dx = state.x - cx, dz = state.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= RADIUS * RADIUS) continue;
      if (d2 > 1e-9) {
        const d = Math.sqrt(d2);
        state.x = cx + (dx / d) * RADIUS;
        state.z = cz + (dz / d) * RADIUS;
      } else {
        // im Inneren: zur nächsten Kante schieben
        const opts = [[b.minX - RADIUS - state.x, 0], [b.maxX + RADIUS - state.x, 0], [0, b.minZ - RADIUS - state.z], [0, b.maxZ + RADIUS - state.z]];
        opts.sort((p, q) => Math.abs(p[0] + p[1]) - Math.abs(q[0] + q[1]));
        state.x += opts[0][0]; state.z += opts[0][1];
      }
    }
  }
  // Andere Besucher sind fest: nicht durch sie hindurchlaufen (wer hoch genug springt, kommt darüber)
  for (const p of mp.peers.values()) {
    if (state.h - p.h > 1.5) continue;
    const dx = state.x - p.x, dz = state.z - p.z;
    const R = RADIUS + 0.35;
    const d = Math.hypot(dx, dz);
    if (d >= R) continue;
    if (d > 1e-6) { state.x = p.x + (dx / d) * R; state.z = p.z + (dz / d) * R; }
    else state.x += R;
  }
}

let last = performance.now();
let bob = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  updateWarp(dt);
  if ((guess.active || state.article?.puzzle) && now >= nextShuffle) {
    nextShuffle = now + 65;
    for (const el of document.getElementsByClassName('mystery-word')) {
      if (el.offsetWidth) el.textContent = shuffle(el.textContent);
    }
  }
  if (!state.world) { composer.render(); return; }

  const k = state.keys;
  const modal = guess.modal || state.attract || pauseVisible() || !$('detail').classList.contains('hidden') || !$('bigmap').classList.contains('hidden');
  if (state.attract) {
    // Langsame Kreisfahrt um den Sockel der Eingangshalle
    state.attractA = (state.attractA ?? 0.6) + dt * 0.05;
    state.x = 6 + Math.sin(state.attractA) * 7.5;
    state.z = 6 + Math.cos(state.attractA) * 7.5;
    state.yaw = state.attractA + (innerWidth > 760 ? 0.38 : 0);
    state.pitch = 0.06;
    state.vx = state.vz = 0;
  }
  // Zuschauen im Fokus-Modus: nicht selbst laufen, die Kamera kreist um den anderen
  const watched = spectate.id ? mp.peers.get(spectate.id) : null;
  const following = !!spectate.id && spectate.mode === 'follow';
  let fwd = 0, side = 0;
  if (!modal && !following) {
    if (k.KeyW || k.ArrowUp) fwd += 1;
    if (k.KeyS || k.ArrowDown) fwd -= 1;
    if (k.KeyD) side += 1;
    if (k.KeyA) side -= 1;
    if (k.ArrowLeft) state.yaw += 2.2 * dt;
    if (k.ArrowRight) state.yaw -= 2.2 * dt;
    fwd -= state.touchMove.y; side += state.touchMove.x;
  }
  // Sanftes Beschleunigen und Abbremsen
  const len = Math.hypot(fwd, side);
  const run = k.ShiftLeft || k.ShiftRight;
  const maxV = state.busy ? 0 : run ? 8.5 : 4.4;
  const sy = Math.sin(state.yaw), cy = Math.cos(state.yaw);
  const tvx = len ? (-sy * fwd + cy * side) / Math.max(1, len) * maxV : 0;
  const tvz = len ? (-cy * fwd - sy * side) / Math.max(1, len) * maxV : 0;
  const acc = Math.min(1, dt * (len ? 9 : 7));
  state.vx = (state.vx || 0) + (tvx - (state.vx || 0)) * acc;
  state.vz = (state.vz || 0) + (tvz - (state.vz || 0)) * acc;
  const speedNow = Math.hypot(state.vx, state.vz);
  // Springen: einfache Schwerkraft
  const ground = state.world ? groundAt(state.x, state.z, state.h) : 0;
  state.ground = ground;
  if (state.h > ground || state.vy > 0) {
    state.vy -= 14 * dt;
    state.h += state.vy * dt;
    if (state.h <= ground) { state.h = ground; state.vy = 0; bob += 1.2; }
  } else if (state.h < ground) state.h = ground;
  if (speedNow > 0.01 || mp.peers.size) {
    state.x += state.vx * dt;
    state.z += state.vz * dt;
    collide();
    bob += dt * speedNow * 1.9;
  }
  const bobAmp = Math.min(1, speedNow / 4.4) * 0.035;
  camera.position.set(state.x, EYE + state.h + (state.h ? 0 : Math.sin(bob) * bobAmp), state.z);
  camera.rotation.set(state.pitch, state.yaw, Math.sin(bob * 0.5) * bobAmp * 0.15);
  if (following && watched) {
    // Kamera schaut aus einigen Metern auf den anderen; die Maus dreht sich um ihn herum
    const tx = watched.group.position.x, tz = watched.group.position.z, ty = watched.group.position.y + 1.45;
    const cp = Math.cos(state.pitch), sp = Math.sin(state.pitch);
    let d = spectate.dist;
    // nicht durch Wände: notfalls näher heran
    for (; d > 1.3; d -= 0.4) {
      if (state.world.roomAt(tx + Math.sin(state.yaw) * d * cp, tz + Math.cos(state.yaw) * d * cp)) break;
    }
    camera.position.set(tx + Math.sin(state.yaw) * d * cp, Math.max(0.4, ty - sp * d), tz + Math.cos(state.yaw) * d * cp);
    camera.rotation.set(state.pitch, state.yaw, 0);
  }

  // Durch ein Portal laufen
  // Nur wenn man vorwärts geht und das Portal ansieht – nie rückwärts oder seitlich hinein.
  const lookX = -Math.sin(state.yaw), lookZ = -Math.cos(state.yaw);
  if (!state.busy && speedNow > 0.5 && fwd > 0 && performance.now() > (state.portalCooldown || 0)) {
    for (const p of state.world.portals) {
      const dx = state.x - p.x, dz = state.z - p.z;
      const dist = dx * p.nx + dz * p.nz;
      const lateral = Math.abs(dx * p.nz - dz * p.nx);
      const towards = state.vx * p.nx + state.vz * p.nz < 0;
      const facing = -(lookX * p.nx + lookZ * p.nz) > 0.6;
      // dist > 0: man steht vor dem Portal (im selben Raum), nicht hinter der Wand
      if (dist > 0 && dist < 0.7 && lateral < 0.75 && towards && facing) {
        if (p.ex.type === 'back') goBack(); else travel(p.ex.title, { color: portalColor(p.ex) });
        break;
      }
    }
  }

  // Hover
  const hit = !modal && !following && (state.locked || isTouch) ? pick() : null;
  if (hit !== state.hover) {
    state.hover = hit;
    const ex = hit?.userData.exhibit;
    if (ex && (ex.type === 'link' || ex.type === 'back')) prefetch(ex.title);
    state.world.setHover(hit);
    $('crosshair').classList.toggle('on', !!hit);
  }
  state.world.update(dt, t);
  if (!state.attract) prefetchNearby(dt);
  if (!state.attract) mp.sendState(state.x, state.z, state.yaw, speedNow, state.h);
  mp.update(dt);
  if (mp.count() !== shownPeople) updatePeople();

  const room = state.world.roomAt(state.x, state.z);
  if (room && room !== state.room) {
    state.room = room;
    $('where-room').textContent = room.kind === 'hall' ? tr('hall') : room.name;
    if (guess.active) animateMasks($('where-room'));
  }
  drawMiniMap();
  composer.render();
}
requestAnimationFrame(frame);

function updateWarp(dt) {
  const w = state.warp;
  const ease = (x) => x * x * (3 - 2 * x);
  if (w) {
    w.t = Math.max(0, Math.min(1, w.t + dt / (w.dir > 0 ? 0.7 : 0.9) * w.dir));
    if (w.dir > 0 && w.t >= 1 && w.resolve) { const r = w.resolve; w.resolve = null; r(); }
    if (w.dir < 0 && w.t <= 0) state.warp = null;
  }
  const e = w ? ease(w.t) : 0;
  $('warp').style.opacity = e.toFixed(3);
  $('warp').style.display = e > 0.001 ? 'block' : 'none';
  $('warp').style.transform = `scale(${1 + e * 0.6}) rotate(${e * 14}deg)`;
  const fov = 70 + e * 50;
  if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
}

// Ziel eines Portals vorladen (beim Anschauen oder wenn man nah davor steht),
// damit die Reise ohne Warten startet. Das Ergebnis landet im Artikel-Cache.
const prefetched = new Set();
function prefetch(title) {
  if (guess.active) return;
  if (!title) return;
  const key = state.lang + ':' + title;
  if (prefetched.has(key)) return;
  prefetched.add(key);
  loadArticle(state.lang, title).then((a) => {
    // Leitbild schon in den Browser-Cache holen
    const img = a.sections[0]?.images?.[0] || a.sections.map((x) => x.images[0]).find(Boolean);
    if (img) { const i = new Image(); i.crossOrigin = 'anonymous'; i.src = img.src; }
  }).catch(() => prefetched.delete(key));
}
let nearTimer = 0;
function prefetchNearby(dt) {
  nearTimer -= dt;
  if (nearTimer > 0 || !state.world) return;
  nearTimer = 0.5;
  for (const p of state.world.portals) {
    if (Math.abs(p.x - state.x) < 6 && Math.abs(p.z - state.z) < 6) prefetch(p.ex.title);
  }
}

function portalColor(ex) {
  const p = state.world?.portals.find((q) => q.ex === ex);
  return p ? '#' + p.root.userData.uniforms.uColor.value.getHexString() : '#7aa7ff';
}

// ---------- Karten ----------
function roomFill(r, alpha = 1) {
  return r.kind === 'corridor' ? `rgba(120,110,100,${alpha})` : hslCss({ ...r.color, l: 0.55, s: Math.max(0.25, r.color.s) });
}
function drawPlan(ctx, w, h, cx, cz, scale, opts = {}) {
  const { rooms, doors, owner } = state.world.layout;
  ctx.clearRect(0, 0, w, h);
  const toS = (x, z) => [w / 2 + (x - cx) * scale, h / 2 + (z - cz) * scale];
  const cs = CELL * scale;
  for (const r of rooms) {
    if (r === opts.hover) continue;
    ctx.fillStyle = roomFill(r);
    for (const [gx, gz] of r.cells) {
      const [sx, sz] = toS(gx * CELL, gz * CELL);
      ctx.fillRect(sx - cs / 2, sz - cs / 2, cs, cs);
    }
  }
  // Wände zwischen verschiedenen Räumen
  ctx.strokeStyle = 'rgba(15,12,10,0.95)';
  ctx.lineWidth = Math.max(1.5, scale * 0.6);
  ctx.beginPath();
  for (const [kk, id] of owner) {
    const [gx, gz] = kk.split(',').map(Number);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (owner.get((gx + dx) + ',' + (gz + dz)) === id) continue;
      const [sx, sz] = toS(gx * CELL + dx * CELL / 2, gz * CELL + dz * CELL / 2);
      if (dx) { ctx.moveTo(sx, sz - cs / 2); ctx.lineTo(sx, sz + cs / 2); }
      else { ctx.moveTo(sx - cs / 2, sz); ctx.lineTo(sx + cs / 2, sz); }
    }
  }
  ctx.stroke();
  // Raum unter der Maus: etwas größer, heller, mit Rand – man sieht, dass man klicken kann
  if (opts.hover) {
    const r = opts.hover;
    const [mx, mz] = toS(r.center?.x ?? r.cells[0][0] * CELL, r.center?.z ?? r.cells[0][1] * CELL);
    const k = 1.05;
    ctx.save();
    ctx.translate(mx, mz); ctx.scale(k, k); ctx.translate(-mx, -mz);
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 18 * devicePixelRatio;
    ctx.fillStyle = hslCss({ ...r.color, l: 0.66, s: Math.max(0.3, r.color.s) });
    if (r.kind === 'corridor') ctx.fillStyle = 'rgb(150,140,130)';
    for (const [gx, gz] of r.cells) {
      const [sx, sz] = toS(gx * CELL, gz * CELL);
      ctx.fillRect(sx - cs / 2 - 0.5, sz - cs / 2 - 0.5, cs + 1, cs + 1);
    }
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 * devicePixelRatio;
    ctx.beginPath();
    const mine = new Set(r.cells.map(([a, b]) => a + ',' + b));
    for (const [gx, gz] of r.cells) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (mine.has((gx + dx) + ',' + (gz + dz))) continue;
      const [sx, sz] = toS(gx * CELL + dx * CELL / 2, gz * CELL + dz * CELL / 2);
      if (dx) { ctx.moveTo(sx, sz - cs / 2); ctx.lineTo(sx, sz + cs / 2); } else { ctx.moveTo(sx - cs / 2, sz); ctx.lineTo(sx + cs / 2, sz); }
    }
    ctx.stroke();
    ctx.restore();
  }
  // Türen: helle Öffnung in der Wand
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(2, scale * 0.9);
  ctx.beginPath();
  for (const d of doors) {
    const [sx, sz] = toS((d.from[0] + d.to[0]) / 2 * CELL, (d.from[1] + d.to[1]) / 2 * CELL);
    const half = cs * 0.2;
    if (d.from[0] !== d.to[0]) { ctx.moveTo(sx, sz - half); ctx.lineTo(sx, sz + half); }
    else { ctx.moveTo(sx - half, sz); ctx.lineTo(sx + half, sz); }
  }
  ctx.stroke();
  ctx.restore();
  if (opts.labels) drawLabels(ctx, rooms, toS, cs, opts.hover);
  // Andere Besucher
  for (const p of mp.peers.values()) {
    const [qx, qz] = toS(p.x, p.z);
    ctx.fillStyle = p.color; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(qx, qz, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  // Spieler: Blickkegel und Pfeil
  const [px, pz] = toS(state.x, state.z);
  const k = (opts.labels ? 2.1 : 1.15) * devicePixelRatio;
  ctx.save();
  ctx.translate(px, pz);
  ctx.rotate(-state.yaw);
  ctx.scale(k, k);
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 4;
  ctx.fillStyle = '#ff5a36';
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.6;
  ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6.5, 7); ctx.lineTo(0, 3.5); ctx.lineTo(-6.5, 7); ctx.closePath();
  ctx.fill(); ctx.shadowBlur = 0; ctx.stroke();
  ctx.restore();
}
// Beschriftungen als dunkle Schildchen; jedes sucht sich eine freie Zelle seines Raums, damit nichts überlappt
const roomLabel = (r) => (r.kind === 'hall' ? tr('hall') : r.name.split(' › ').pop());
function drawLabels(ctx, rooms, toS, cs, hover) {
  const dpr = devicePixelRatio;
  const fs = Math.round(Math.max(11, Math.min(14, cs / dpr / 4.2)) * dpr);
  ctx.font = `600 ${fs}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const padX = 7 * dpr, h = fs + 9 * dpr;
  const taken = [];
  const hits = (b) => taken.some((t) => b.x < t.x + t.w && b.x + b.w > t.x && b.y < t.y + t.h && b.y + b.h > t.y);
  // große Räume zuerst, die Halle ganz zuerst
  const list = rooms.filter((r) => r.kind !== 'corridor' && r.center)
    .sort((a, b) => (b.kind === 'hall') - (a.kind === 'hall') || b.cells.length - a.cells.length);
  for (const r of list) {
    const full = roomLabel(r);
    const maxW = Math.max(cs * 1.9, Math.min(cs * 3.2, 190 * dpr));
    let text = full;
    while (text.length > 4 && ctx.measureText(text).width + padX * 2 > maxW) text = text.slice(0, -2);
    if (text !== full) text = text.replace(/\s+$/, '') + '…';
    const w = ctx.measureText(text).width + padX * 2;
    // Kandidaten: Raummitte, dann jede Zelle (nahe der Mitte zuerst), jeweils mittig/oben/unten
    const [mx, mz] = toS(r.center.x, r.center.z);
    const cand = [[mx, mz]];
    for (const [gx, gz] of r.cells) cand.push(toS(gx * CELL, gz * CELL));
    cand.sort((a, b) => Math.hypot(a[0] - mx, a[1] - mz) - Math.hypot(b[0] - mx, b[1] - mz));
    let box = null;
    outer: for (const [x, y] of cand) for (const dy of [0, -cs * 0.28, cs * 0.28]) {
      const b = { x: x - w / 2, y: y + dy - h / 2, w, h };
      if (!hits(b)) { box = b; break outer; }
    }
    if (!box) continue; // kein Platz: Name erscheint beim Darüberfahren
    taken.push(box);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.5 * dpr;
    ctx.strokeStyle = 'rgba(10,10,12,0.75)';
    ctx.strokeText(text, box.x + box.w / 2, box.y + box.h / 2 + dpr);
    ctx.fillStyle = '#fff';
    ctx.fillText(text, box.x + box.w / 2, box.y + box.h / 2 + dpr);
  }
}

const mini = $('minimap');
const miniCtx = mini.getContext('2d');
function drawMiniMap() {
  if (!state.world) return;
  drawPlan(miniCtx, mini.width, mini.height, state.x, state.z, 2.2);
}

const big = $('bigmap-canvas');
let bigView = null;
function toggleBigMap() {
  achievements.unlock('map');
  if ($('bigmap').classList.contains('hidden')) openBigMap(); else closeBigMap();
}
let bigHover = null;
function redrawBigMap() {
  if (!bigView) return;
  drawPlan(big.getContext('2d'), big.width, big.height, bigView.cx, bigView.cz, bigView.scale, { labels: true, hover: bigHover });
}
function roomAtScreen(e) {
  const rect = big.getBoundingClientRect();
  const sx = (e.clientX - rect.left) * devicePixelRatio, sy = (e.clientY - rect.top) * devicePixelRatio;
  return state.world.roomAt(bigView.cx + (sx - big.width / 2) / bigView.scale, bigView.cz + (sy - big.height / 2) / bigView.scale);
}
// Zoomen mit dem Mausrad (zur Maus hin), Verschieben durch Ziehen
big.addEventListener('wheel', (e) => {
  if (!bigView) return;
  e.preventDefault();
  const rect = big.getBoundingClientRect();
  const sx = (e.clientX - rect.left) * devicePixelRatio, sy = (e.clientY - rect.top) * devicePixelRatio;
  const wx = bigView.cx + (sx - big.width / 2) / bigView.scale, wz = bigView.cz + (sy - big.height / 2) / bigView.scale;
  const ns = Math.max(bigView.min, Math.min(bigView.min * 8, bigView.scale * Math.exp(-e.deltaY * 0.0015)));
  bigView.scale = ns;
  bigView.cx = wx - (sx - big.width / 2) / ns; bigView.cz = wz - (sy - big.height / 2) / ns;
  redrawBigMap();
}, { passive: false });
let bigDrag = null;
big.addEventListener('mousedown', (e) => { if (bigView) bigDrag = { x: e.clientX, y: e.clientY, cx: bigView.cx, cz: bigView.cz, moved: false }; });
window.addEventListener('mouseup', () => { setTimeout(() => { bigDrag = null; }, 0); });
big.addEventListener('mousemove', (e) => {
  if (!bigView || !state.world) return;
  if (bigDrag && (e.buttons & 1)) {
    const dx = e.clientX - bigDrag.x, dy = e.clientY - bigDrag.y;
    if (Math.hypot(dx, dy) > 4) bigDrag.moved = true;
    if (bigDrag.moved) {
      bigView.cx = bigDrag.cx - dx * devicePixelRatio / bigView.scale;
      bigView.cz = bigDrag.cz - dy * devicePixelRatio / bigView.scale;
      big.style.cursor = 'grabbing';
      redrawBigMap();
      return;
    }
  }
  const r = canTeleport() ? roomAtScreen(e) : null;
  big.style.cursor = r ? 'var(--cur-ring)' : 'var(--cur-dot)';
  if (r !== bigHover) { bigHover = r; redrawBigMap(); }
});
big.addEventListener('mouseleave', () => { bigHover = null; redrawBigMap(); });
function openBigMap() {
  $('bigmap').classList.remove('hidden');
  $('bigmap-title').textContent = tr('floorplan') + ': ' + state.article.displayTitle;
  if (guess.active) animateMasks($('bigmap-title'));
  $('bigmap-hint').textContent = canTeleport() ? tr('bigmapHint') : tr('noTeleport');
  bigHover = null;
  document.exitPointerLock?.();
  const rect = big.getBoundingClientRect();
  big.width = rect.width * devicePixelRatio; big.height = rect.height * devicePixelRatio;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const k of state.world.layout.owner.keys()) {
    const [x, z] = k.split(',').map(Number);
    minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
  }
  const wx = (maxX - minX + 1) * CELL, wz = (maxZ - minZ + 1) * CELL;
  const scale = Math.min(big.width / wx, big.height / wz) * 0.92;
  bigView = { cx: (minX + maxX) / 2 * CELL, cz: (minZ + maxZ) / 2 * CELL, scale, min: scale };
  redrawBigMap();
  updateLockUi();
}
function closeBigMap() {
  if ($('bigmap').classList.contains('hidden')) return;
  $('bigmap').classList.add('hidden');
  // direkt weiterspielen statt Pausenmenü: Maus wieder fangen; klappt das nicht (z. B. nach Esc),
  // bleibt das Menü zu und ein Klick ins Bild geht weiter
  if (!isTouch && state.world && !state.attract) {
    state.skipPause = true;
    try { const p = canvas.requestPointerLock(); if (p?.catch) p.catch(() => {}); } catch { /* ohne Nutzeraktion nicht erlaubt */ }
  }
  updateLockUi();
}
// Im Wettlauf ist Springen über den Grundriss verboten, sonst erlaubt
function canTeleport() {
  try { return !guess.active && !game.running(); } catch { return true; }
}
big.addEventListener('click', (e) => {
  if (bigDrag?.moved) return; // war ein Ziehen, kein Klick
  if (!canTeleport()) { if (roomAtScreen(e)) toast(tr('noTeleport')); return; }
  const r = roomAtScreen(e);
  if (!r) return;
  const [gx, gz] = r.cells[0];
  state.x = gx * CELL; state.z = gz * CELL;
  if (r.kind === 'hall') { state.x = state.world.spawn.x; state.z = state.world.spawn.z; }
  collide();
  closeBigMap();
  if (!isTouch) canvas.requestPointerLock();
});
$('bigmap').addEventListener('click', (e) => { if (e.target === $('bigmap')) closeBigMap(); });
mini.style.pointerEvents = 'auto';
mini.addEventListener('click', () => state.world && openBigMap());

// Zum Debuggen in der Konsole
window.__wikiseum = { state, camera, renderer, travel, interact, goBack, pick, mp, radio };

// ---------- Start ----------
// Hintergrund des Startmenüs: wechselt alle paar Sekunden zu einem anderen Flügel
const BACKDROPS = {
  de: ['Paris', 'Erster Weltkrieg', 'Mond', 'Schwarzes Loch', 'Eiffelturm', 'Römisches Reich', 'Hauskatze',
    'Albert Einstein', 'Vulkan', 'Dinosaurier', 'Internationale Raumstation', 'Tokio',
    'Wolfgang Amadeus Mozart', 'Saturn (Planet)', 'Olympische Spiele', 'Leonardo da Vinci', 'Titanic'],
  en: ['Paris', 'World War I', 'Moon', 'Black hole', 'Eiffel Tower', 'Roman Empire', 'Cat',
    'Albert Einstein', 'Volcano', 'Dinosaur', 'International Space Station', 'Tokyo',
    'Wolfgang Amadeus Mozart', 'Saturn', 'Ancient Olympic Games', 'Leonardo da Vinci', 'Titanic'],
};
const BACKDROP_SECONDS = 9;
// Die meistgelesenen Artikel des letzten Monats (von Wikimedia), damit der Hintergrund
// jedes Mal etwas anderes zeigt. Wird pro Sprache und Monat im Browser gespeichert.
const BACKDROP_MAX = 400;
const NOT_ARTICLE = /^(Main_Page|Hauptseite|Accueil|Portada|Pagina_principale|Hoofdpagina|Wikipedia|Special|Spezial|-|Cookie_statement|Undefined|XXX.*)$/i;
const ADULT = /porn|xxx|xvideos|xhamster|hentai|onlyfans|sex|erotic|nude|nackt|Rule_34/i;
const backdropLoading = {};
// Nur weltweit bekannte Artikel: gibt es in mindestens so vielen Wikipedia-Sprachen
const BACKDROP_MIN_LANGS = 70;
async function onlyFamous(lang, titles) {
  const keep = [];
  for (let i = 0; i < titles.length; i += 50) {
    const batch = titles.slice(i, i + 50);
    const url = `https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&origin=*&props=sitelinks&sites=${lang}wiki&titles=${encodeURIComponent(batch.join('|'))}`;
    try {
      const d = await (await fetch(url)).json();
      const ok = new Set();
      for (const e of Object.values(d.entities || {})) {
        const n = Object.keys(e.sitelinks || {}).filter((k) => /^[a-z_]+wiki$/.test(k) && !/^(commons|species|meta|sources|wikidata)wiki$/.test(k)).length;
        const t = e.sitelinks?.[lang + 'wiki']?.title;
        if (t && n >= BACKDROP_MIN_LANGS) ok.add(t);
      }
      keep.push(...batch.filter((t) => ok.has(t)));
    } catch {}
    if (keep.length >= BACKDROP_MAX) break;
  }
  return keep.slice(0, BACKDROP_MAX);
}
function backdropList(lang) {
  if (BACKDROPS[lang]?.length > 40) return Promise.resolve(BACKDROPS[lang]);
  if (backdropLoading[lang]) return backdropLoading[lang];
  return (backdropLoading[lang] = (async () => {
    const d = new Date();
    for (let back = 1; back <= 2; back++) {
      const m = new Date(d.getFullYear(), d.getMonth() - back, 1);
      const ym = `${m.getFullYear()}/${String(m.getMonth() + 1).padStart(2, '0')}`;
      const key = `wikiseum:famous:${lang}:${ym}`;
      try {
        const cached = JSON.parse(localStorage.getItem(key) || 'null');
        if (cached?.length) { BACKDROPS[lang] = cached; return cached; }
        const r = await fetch(`https://wikimedia.org/api/rest_v1/metrics/pageviews/top/${lang}.wikipedia.org/all-access/${ym}/all-days`);
        if (!r.ok) continue;
        const items = (await r.json()).items?.[0]?.articles || [];
        const list = items.map((x) => x.article)
          .filter((t) => !t.includes(':') && !NOT_ARTICLE.test(t) && !ADULT.test(t) && !isBlockedTitle(t) && !/^(List_of|Liste_|Liste_des|Lista_de|Lijst_van|Deaths_in|Todesf|Nekrolog|Nécrologie|Necrologi|Fallecidos|Overleden)/i.test(t))
          .map((t) => t.replace(/_/g, ' '));
        const famous = await onlyFamous(lang, list);
        // zu wenige? mit den Meistgelesenen auffüllen, damit es nie leer ist
        const final = famous.length >= 40 ? famous : [...new Set([...famous, ...list])].slice(0, BACKDROP_MAX);
        if (final.length < 40) continue;
        const list2 = final;
        BACKDROPS[lang] = list2;
        try { localStorage.setItem(key, JSON.stringify(list2)); for (const k of Object.keys(localStorage)) if (k.startsWith('wikiseum:top:')) localStorage.removeItem(k); } catch {}
        return list2;
      } catch {}
    }
    return BACKDROPS[lang] || null;
  })());
}
async function switchBackdropNow() {
  const list = await backdropList(state.lang);
  if (!list || !backdropActive() || state.busy) return;
  clearTimeout(backdropTimer);
  $('fade').classList.add('on');
  await new Promise((r) => setTimeout(r, 500));
  await travel(pickBackdrop(), { push: false, backdrop: true });
  $('fade').classList.remove('on');
  scheduleBackdrop();
}
let backdropTimer = null, backdropNext = null;
const recentBackdrops = [];
const backdropActive = () => !guess.active && state.attract && !$('start').classList.contains('hidden');
function pickBackdrop() {
  const list = BACKDROPS[state.lang] || BACKDROPS.en;
  if (!BACKDROPS[state.lang]) backdropList(state.lang);
  let t, n = 0;
  do t = list[Math.floor(Math.random() * list.length)]; while (recentBackdrops.includes(t) && ++n < 20);
  recentBackdrops.push(t); if (recentBackdrops.length > 30) recentBackdrops.shift();
  // schon im Hintergrund laden, damit der Wechsel ohne Wartezeit klappt
  loadArticle(state.lang, t).catch(() => {});
  return t;
}
function scheduleBackdrop(delay = BACKDROP_SECONDS * 1000) {
  clearTimeout(backdropTimer);
  backdropNext = pickBackdrop();
  backdropTimer = setTimeout(async () => {
    if (!backdropActive() || state.busy) { scheduleBackdrop(); return; }
    let title = backdropNext;
    try {
      const art = await loadArticle(state.lang, title);
      if (themeFor(art) && Math.random() < 0.9) { scheduleBackdrop(200); return; }
    } catch { scheduleBackdrop(200); return; }
    $('fade').classList.add('on');
    await new Promise((r) => setTimeout(r, 700));
    if (backdropActive()) {
      state.attractA = Math.random() * Math.PI * 2;
      await travel(title, { push: false, backdrop: true });
    }
    $('fade').classList.remove('on');
    scheduleBackdrop();
  }, delay);
}
// Only accept invitations for the two supported friend modes.
const entryUrl=new URL(location.href);
const invitation=/^(race|guess)-([A-Z0-9]{4,6})$/i.exec(entryUrl.searchParams.get('join') || '');
entryUrl.searchParams.delete('join');
history.replaceState(null,'',entryUrl.pathname+entryUrl.search);
showStart();
if(invitation){
  const [,mode,code]=invitation;
  if(mode.toLowerCase()==='race')game.openInvite(code.toUpperCase());
  else if(code.length===6)guess.openInvite(code.toUpperCase());
}
// Liste im Hintergrund holen; bis sie da ist, gilt die kleine Ersatzliste
backdropList(state.lang);
travel(pickBackdrop(), { push: false, backdrop: true }).then(() => scheduleBackdrop());

// Beim Zurückkehren zum Tab: hängenden Übergang aufräumen (Browser pausiert Animationen im Hintergrund)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (!state.busy && state.warp && state.warp.dir > 0) endWarp();
  if (!state.busy) { $('loading').classList.add('hidden'); if (!backdropActive()) $('fade').classList.remove('on'); }
});

// Einführung und Speicher-Hinweis (nur beim ersten Besuch)
initIntro();
