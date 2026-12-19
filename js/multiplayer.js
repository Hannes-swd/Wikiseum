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

function nameTag(text) {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  const font = '600 44px Inter, system-ui, sans-serif';
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width) + 48;
  c.width = w; c.height = 76;
  ctx.font = font;
  ctx.fillStyle = 'rgba(17,17,17,0.78)';
  ctx.beginPath(); ctx.roundRect(0, 0, w, 76, 38); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, 40);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false }));
  s.scale.set(0.22 * w / 76, 0.22, 1);
  s.renderOrder = 5;
  return s;
}

export function createMultiplayer({ scene }) {
  const me = visitorProfile();
  const peers = new Map();
  let ws = null, myId = null, wing = null, delay = 800, lastSend = 0, lastSent = '';
  let template = null, clips = null;

  const modelReady = new GLTFLoader().loadAsync(MODEL_URL).then((g) => {
    template = g.scene;
    clips = g.animations;
    const box = new THREE.Box3().setFromObject(template);
    template.userData.scale = HEIGHT / (box.max.y - box.min.y);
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
    p.mixer.addEventListener('finished', () => { p.emote = null; fadeTo(p, LOOP[p.anim]); });
    p.current = null;
    fadeTo(p, 'Idle', 0);
  }

  function fadeTo(p, name, dur = 0.25) {
    const next = p.actions?.[name];
    if (!next || p.current === next) return;
    next.reset().setEffectiveWeight(1).fadeIn(dur).play();
    if (p.current) p.current.fadeOut(dur);
    p.current = next;
  }

  function addPeer(m) {
    const group = new THREE.Group();
    const p = { id: m.id, name: m.n, color: m.c, group, x: m.x, z: m.z, yaw: m.y, tx: m.x, tz: m.z, ty: m.y,
      anim: m.a, emote: null, last: performance.now(), body: null };
    group.position.set(m.x, 0, m.z);
    p.tag = nameTag(m.n);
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

  function send(obj) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj)); }
  function hello() { if (wing) send({ t: 'hello', wing, name: me.name, color: me.color }); lastSent = ''; }

  function connect() {
    const url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/ws`;
    try { ws = new WebSocket(url); } catch { return; }
    ws.addEventListener('open', () => { delay = 800; hello(); });
    ws.addEventListener('message', (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'welcome') { myId = m.id; return; }
      if (m.wing !== wing || m.id === myId) return;
      if (m.t === 's') {
        const p = peers.get(m.id) || addPeer(m);
        p.tx = m.x; p.tz = m.z; p.ty = m.y; p.last = performance.now();
        if (m.a !== p.anim) { p.anim = m.a; if (!p.emote) fadeTo(p, LOOP[m.a]); }
      } else if (m.t === 'e') {
        const p = peers.get(m.id);
        const clip = EMOTES[m.k];
        if (p?.actions?.[clip]) { p.emote = clip; fadeTo(p, clip, 0.2); }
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
    emote(k) { if (EMOTES[k]) send({ t: 'e', k }); },
    // Eigene Position, ~10x pro Sekunde, und mindestens jede Sekunde als Lebenszeichen
    sendState(x, z, yaw, speed) {
      if (!wing) return;
      const now = performance.now();
      const a = speed > 6 ? 2 : speed > 0.6 ? 1 : 0;
      const key = `${x.toFixed(2)},${z.toFixed(2)},${yaw.toFixed(2)},${a}`;
      if (now - lastSend < 100 || (key === lastSent && now - lastSend < 1000)) return;
      lastSend = now; lastSent = key;
      send({ t: 's', x: +x.toFixed(2), z: +z.toFixed(2), y: +yaw.toFixed(3), a });
    },
    update(dt) {
      const now = performance.now();
      for (const p of [...peers.values()]) {
        if (now - p.last > 6000) { removePeer(p.id); continue; }
        const k = Math.min(1, dt * 10);
        p.x += (p.tx - p.x) * k;
        p.z += (p.tz - p.z) * k;
        let d = p.ty - p.yaw;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        p.yaw += d * Math.min(1, dt * 8);
        p.group.position.set(p.x, 0, p.z);
        if (p.body) p.body.rotation.y = p.yaw + Math.PI; // Modell schaut nach +Z, Blickrichtung ist -Z
        p.mixer?.update(dt);
      }
    },
    count: () => peers.size,
  };
}
