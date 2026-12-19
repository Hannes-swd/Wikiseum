// Mehrspieler: andere Besucher im selben Flügel als animierte Figuren.
// Modell: "RobotExpressive" von Tomás Laulhé (Quaternius), CC0 1.0, über das three.js-Repository.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

const MODEL_URL = 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/models/gltf/RobotExpressive/RobotExpressive.glb';
const HEIGHT = 1.75;           // Figurhöhe in Metern
const LOOP = ['Idle', 'Walking', 'Running'];
export const EMOTES = { wave: 'Wave', thumbs: 'ThumbsUp', dance: 'Dance', jump: 'Jump', yes: 'Yes', no: 'No' };

const PALETTE = ['#e4572e', '#2e86ab', '#3bb273', '#f2a541', '#7d5ba6', '#e8618c', '#1b998b', '#c9a227'];

function visitorProfile() {
  let name = localStorage.getItem('wikiseum.name');
  if (!name) { name = 'Besucher ' + (100 + Math.floor(Math.random() * 900)); localStorage.setItem('wikiseum.name', name); }
  let color = localStorage.getItem('wikiseum.color');
  if (!color) { color = PALETTE[Math.floor(Math.random() * PALETTE.length)]; localStorage.setItem('wikiseum.color', color); }
  return { name, color };
}

// Bodengeschwindigkeit einer Laufanimation (Modell-Einheiten/s): Wie schnell gleitet der
// jeweils tiefere Fuß nach hinten, während er auf dem Boden steht?
function groundSpeed(gltf, name) {
  const clip = gltf.animations.find((c) => c.name === name);
  const root = cloneSkinned(gltf.scene);
  const fL = root.getObjectByName('FootL'), fR = root.getObjectByName('FootR');
  if (!clip || !fL || !fR) return 1;
  const mixer = new THREE.AnimationMixer(root);
  mixer.clipAction(clip).play();
  const N = 96, step = clip.duration / N;
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  let prev = null, sum = 0, n = 0;
  for (let i = 0; i <= N; i++) {
    mixer.setTime(i * step);
    root.updateMatrixWorld(true);
    a.setFromMatrixPosition(fL.matrixWorld); b.setFromMatrixPosition(fR.matrixWorld);
    const id = a.y < b.y ? 'L' : 'R', z = a.y < b.y ? a.z : b.z;
    if (prev && prev.id === id) { sum += Math.abs(z - prev.z) / step; n++; }
    prev = { id, z };
  }
  return n ? sum / n : 1;
}

// Admin-Symbol: kleiner goldener Stern vor dem Namen
export const ADMIN_COLOR = '#f2b705';
function nameTag(text, admin = false) {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  const font = '600 44px Inter, system-ui, sans-serif';
  ctx.font = font;
  const star = admin ? 46 : 0;
  const tw = Math.ceil(ctx.measureText(text).width);
  const w = tw + 48 + star;
  c.width = w; c.height = 76;
  ctx.font = font;
  ctx.fillStyle = 'rgba(17,17,17,0.78)';
  ctx.beginPath(); ctx.roundRect(0, 0, w, 76, 38); ctx.fill();
  if (admin) {
    ctx.fillStyle = ADMIN_COLOR;
    ctx.beginPath();
    const cx = 24 + 17, cy = 38;
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 7.5 : 17, a = -Math.PI / 2 + i * Math.PI / 5;
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.fill();
  }
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, star + (w - star) / 2, 40);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false }));
  s.scale.set(0.22 * w / 76, 0.22, 1);
  s.renderOrder = 5;
  return s;
}

// Sprechblase über dem Kopf: weiße Blase, bis zu 3 Zeilen
function bubble(text) {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  const font = '500 40px Inter, system-ui, sans-serif';
  ctx.font = font;
  const maxW = 560;
  const words = text.split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
  }
  if (line) lines.push(line);
  if (lines.length > 3) { lines.length = 3; lines[2] = lines[2].replace(/.{0,2}$/, '') + '…'; }
  const w = Math.min(maxW, Math.max(...lines.map((l) => ctx.measureText(l).width))) + 52;
  const h = lines.length * 50 + 34 + 18;
  c.width = Math.ceil(w); c.height = h;
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath(); ctx.roundRect(0, 0, w, h - 18, 26); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w / 2 - 14, h - 19); ctx.lineTo(w / 2, h); ctx.lineTo(w / 2 + 14, h - 19); ctx.fill();
  ctx.font = font; ctx.fillStyle = '#111'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  lines.forEach((l, i) => ctx.fillText(l, w / 2, 17 + 25 + i * 50));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false }));
  sp.scale.set(0.0042 * w, 0.0042 * h, 1);
  sp.center.set(0.5, 0);
  sp.renderOrder = 6;
  return sp;
}

export function createMultiplayer({ scene }) {
  const me = visitorProfile();
  const peers = new Map();
  let ws = null, myId = null, wing = null, delay = 800, lastSend = 0, lastSent = '';
  let template = null, clips = null;
  const natural = { Walking: 1.2, Running: 1.5 };

  const modelReady = new GLTFLoader().loadAsync(MODEL_URL).then((g) => {
    template = g.scene;
    clips = g.animations;
    const box = new THREE.Box3().setFromObject(template);
    template.userData.scale = HEIGHT / (box.max.y - box.min.y);
    // Wie schnell bewegt sich der Fuß am Boden, wenn die Animation normal läuft? (m/s)
    natural.Walking = groundSpeed(g, 'Walking') * template.userData.scale;
    natural.Running = groundSpeed(g, 'Running') * template.userData.scale;
    for (const p of peers.values()) attachBody(p);
  }).catch((e) => console.warn('Avatar-Modell nicht geladen', e));

  function attachBody(p) {
    if (!template || p.body) return;
    const body = cloneSkinned(template);
    body.scale.setScalar(template.userData.scale);
    body.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = false;
      o.frustumCulled = false;
      o.material = o.material.clone();
      // Hauptfarbe des Roboters = Farbe des Besuchers
      if (o.material.name === 'Main') o.material.color.set(p.color);
    });
    p.group.add(body);
    p.body = body;
    p.mixer = new THREE.AnimationMixer(body);
    p.actions = {};
    for (const clip of clips) {
      const a = p.mixer.clipAction(clip);
      if (!LOOP.includes(clip.name)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
      p.actions[clip.name] = a;
    }
    p.mixer.addEventListener('finished', () => { p.emote = null; p.current = null; fadeTo(p, p.loop, 0.25); });
    p.current = null;
    p.loop = 'Idle';
    fadeTo(p, 'Idle', 0);
  }

  function fadeTo(p, name, dur = 0.25) {
    const next = p.actions?.[name];
    if (!next || p.current === next) return;
    const prev = p.current;
    next.reset().setEffectiveWeight(1).fadeIn(dur).play();
    // Gehen <-> Rennen: Schrittphase übernehmen, damit die Füße nicht springen
    if (prev && LOOP.includes(name) && name !== 'Idle' && (prev.getClip().name === 'Walking' || prev.getClip().name === 'Running')) {
      next.time = (prev.time / prev.getClip().duration) * next.getClip().duration;
    }
    if (p.current) p.current.fadeOut(dur);
    p.current = next;
  }

  function addPeer(m) {
    const group = new THREE.Group();
    const p = { id: m.id, name: m.n, admin: !!m.ad, color: m.c, group, x: m.x, z: m.z, ty: m.y, face: m.y + Math.PI,
      h: 0, snaps: [], offset: Infinity, vx: 0, vz: 0, spd: 0, emote: null, last: performance.now(), body: null };
    group.position.set(m.x, 0, m.z);
    p.tag = nameTag(m.n, !!m.ad);
    p.tag.position.y = HEIGHT + 0.32;
    group.add(p.tag);
    scene.add(group);
    peers.set(m.id, p);
    attachBody(p);
    return p;
  }

  function removePeer(id) {
    const p = peers.get(id);
    if (!p) return;
    scene.remove(p.group);
    p.mixer?.stopAllAction();
    p.group.traverse((o) => { if (o.material) { o.material.map?.dispose(); o.material.dispose(); } });
    peers.delete(id);
  }
  const clearPeers = () => { for (const id of [...peers.keys()]) removePeer(id); };

  const raceHandlers = [], openHandlers = [], chatHandlers = [];
  let tokenSource = null;
  async function sendAuth() {
    const token = await tokenSource?.().catch(() => null);
    if (token) send({ t: 'auth', token });
  }
  function send(obj) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj)); }
  function hello() { if (wing) send({ t: 'hello', wing, name: me.name, color: me.color }); lastSent = ''; }

  function connect() {
    const url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/ws`;
    try { ws = new WebSocket(url); } catch { return; }
    ws.addEventListener('open', () => { delay = 800; hello(); sendAuth(); for (const f of openHandlers) f(); });
    ws.addEventListener('message', (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'welcome') { myId = m.id; return; }
      if (m.t.startsWith('r-')) { for (const f of raceHandlers) f(m); return; }
      if (m.wing !== wing || m.id === myId) return;
      if (m.t === 's') {
        const p = peers.get(m.id) || addPeer(m);
        if ((m.n && m.n !== p.name) || !!m.ad !== p.admin) {
          // Umbenannt oder Admin geworden: neues Namensschild
          p.name = m.n || p.name; p.admin = !!m.ad;
          p.group.remove(p.tag);
          p.tag.material.map.dispose(); p.tag.material.dispose();
          p.tag = nameTag(p.name, p.admin);
          p.tag.position.y = HEIGHT + 0.32;
          p.group.add(p.tag);
        }
        const now = performance.now();
        p.last = now; p.ty = m.y;
        // Zeitstempel des Absenders: gleichmäßige Abstände trotz schwankender Netzlaufzeit
        const tm = m.tm || now;
        p.offset = Math.min(p.offset + 0.02, now - tm);
        p.snaps.push({ t: tm, x: m.x, z: m.z, h: m.h || 0 });
        if (p.snaps.length > 30) p.snaps.shift();
      } else if (m.t === 'e') {
        const p = peers.get(m.id);
        const clip = EMOTES[m.k];
        if (p?.actions?.[clip]) { p.emote = clip; fadeTo(p, clip, 0.2); }
      } else if (m.t === 'chat') {
        const p = peers.get(m.id);
        const text = String(m.text || '').slice(0, 120);
        if (p) {
          if (p.bubble) { p.group.remove(p.bubble); p.bubble.material.map.dispose(); p.bubble.material.dispose(); }
          p.bubble = bubble(text);
          p.bubble.position.y = HEIGHT + 0.55;
          p.group.add(p.bubble);
          clearTimeout(p.bubbleTimer);
          p.bubbleTimer = setTimeout(() => {
            if (!p.bubble) return;
            p.group.remove(p.bubble); p.bubble.material.map.dispose(); p.bubble.material.dispose(); p.bubble = null;
          }, 7000);
        }
        for (const f of chatHandlers) f({ name: m.n || p?.name || '?', admin: !!m.ad, text, me: false });
      } else if (m.t === 'bye') removePeer(m.id);
    });
    ws.addEventListener('close', () => {
      // Vercel beendet Verbindungen nach der Laufzeitgrenze: einfach neu verbinden
      ws = null; clearPeers();
      setTimeout(connect, delay);
      delay = Math.min(delay * 2, 15000);
    });
  }
  connect();

  return {
    me, peers, modelReady,
    // Wettlauf zu zweit
    onRace(f) { raceHandlers.push(f); },
    onOpen(f) { openHandlers.push(f); },
    sendRaw(obj) { send(obj); },
    // Konto: Token-Quelle setzen und sofort melden (für das Admin-Symbol)
    setAuth(fn) { tokenSource = fn; sendAuth(); },
    connected: () => !!ws && ws.readyState === 1,
    myId: () => myId,
    // Neuer Flügel (Artikel + Sprache + Seed)
    setWing(key) {
      if (key === wing) return;
      clearPeers();
      wing = key;
      hello();
    },
    setName(n) {
      n = String(n).trim().slice(0, 24);
      if (!n) return;
      me.name = n; localStorage.setItem('wikiseum.name', n);
      hello();
    },
    leave() { if (wing) { send({ t: 'hello', wing: '' }); wing = null; clearPeers(); } },
    chat(text) {
      text = String(text || '').trim().slice(0, 120);
      if (!text) return;
      send({ t: 'chat', text });
      for (const f of chatHandlers) f({ name: me.name, admin: false, text, me: true });
    },
    onChat(f) { chatHandlers.push(f); },
    emote(k) { if (EMOTES[k]) send({ t: 'e', k }); },
    // Eigene Position, ~10x pro Sekunde, und mindestens jede Sekunde als Lebenszeichen
    sendState(x, z, yaw, speed, h = 0) {
      if (!wing) return;
      const now = performance.now();
      const a = speed > 6 ? 2 : speed > 0.6 ? 1 : 0;
      const key = `${x.toFixed(2)},${z.toFixed(2)},${yaw.toFixed(2)},${a},${h.toFixed(2)}`;
      if (now - lastSend < (h > 0 ? 50 : 100) || (key === lastSent && now - lastSend < 1000)) return;
      lastSend = now; lastSent = key;
      send({ t: 's', x: +x.toFixed(2), z: +z.toFixed(2), y: +yaw.toFixed(3), a, h: +h.toFixed(2), tm: Math.round(now) });
    },
    update(dt) {
      if (dt <= 0) return;
      const now = performance.now();
      for (const p of [...peers.values()]) {
        if (now - p.last > 6000) { removePeer(p.id); continue; }
        // Position: 150 ms in der Vergangenheit zwischen zwei Paketen linear interpolieren
        const rt = now - p.offset - 150;
        const sn = p.snaps;
        let nx = p.x, nz = p.z, nh = 0, vx = 0, vz = 0;
        if (sn.length) {
          let i = sn.length - 1;
          while (i > 0 && sn[i - 1].t > rt) i--;
          const b2 = sn[i], a2 = sn[i - 1];
          if (!a2 || rt >= b2.t) { nx = b2.x; nz = b2.z; nh = b2.h; }
          else {
            const f = Math.max(0, Math.min(1, (rt - a2.t) / Math.max(1, b2.t - a2.t)));
            nx = a2.x + (b2.x - a2.x) * f; nz = a2.z + (b2.z - a2.z) * f; nh = a2.h + (b2.h - a2.h) * f;
            // Geschwindigkeit dieses Abschnitts (unabhängig von der Bildrate)
            const sec = Math.max(0.05, (b2.t - a2.t) / 1000);
            if (sec < 0.5) { vx = (b2.x - a2.x) / sec; vz = (b2.z - a2.z) / sec; }
          }
          if (Math.hypot(nx - p.x, nz - p.z) > 6) { p.x = nx; p.z = nz; } // Sprung (Teleport): nicht hinlaufen
        }
        p.x = nx; p.z = nz;
        const kv = Math.min(1, dt * 12);
        p.vx += (vx - p.vx) * kv; p.vz += (vz - p.vz) * kv;
        p.spd = Math.hypot(p.vx, p.vz);
        p.h = nh;
        p.group.position.set(p.x, nh, p.z);

        // Richtung: beim Gehen in Laufrichtung (auch seitwärts/rückwärts), im Stand in Blickrichtung
        const target = p.spd > 0.35 ? Math.atan2(p.vx, p.vz) : p.ty + Math.PI;
        let d = target - p.face;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        p.face += d * Math.min(1, dt * 10);
        if (p.body) p.body.rotation.y = p.face;

        if (p.actions) {
          // Gangart mit etwas Hysterese
          let loop = p.loop;
          if (p.spd < 0.2) loop = 'Idle';
          else if (p.spd > 0.35 && loop === 'Idle') loop = 'Walking';
          if (loop !== 'Idle') loop = p.spd > (loop === 'Running' ? 2.0 : 2.6) ? 'Running' : 'Walking';
          if (p.emote && p.emote !== 'Jump' && p.spd > 0.5) { p.emote = null; p.current = null; }
          if (loop !== p.loop || (!p.emote && !p.current)) { p.loop = loop; if (!p.emote) fadeTo(p, loop, loop === 'Idle' ? 0.3 : 0.2); }
          // Füße am Boden: Abspieltempo = echte Geschwindigkeit / Geschwindigkeit der Animation
          if (loop !== 'Idle') {
            const act = p.actions[loop];
            act.timeScale = Math.min(6, Math.max(0.3, p.spd / natural[loop]));
          }
        }
        p.mixer?.update(dt);
      }
    },
    count: () => peers.size,
  };
}
