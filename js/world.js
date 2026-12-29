import {retryThumb, thumbUrl} from './wiki.js';
// Baut aus Grundriss + Artikel die 3D-Szene eines Museumsflügels (moderner, cleaner Stil).
import { loadMedia, mediaMaterial } from './media.js';
import * as THREE from 'three';
import { t as tr } from './i18n.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CELL, DIRS } from './layout.js';
import { hashString, makeRng } from './rng.js';
import { createFurnisher } from './furnish.js';
import { themeFor, worldUV } from './themes.js';
import { floorTexture, glowTexture, panelTexture, labelTexture, mysteryLabel, captionTexture } from './textures.js';

const T = 0.2;            // Wandstärke pro Seite
const DOOR_W = 3.4;
const DOOR_H = 4.0;
const HALF = CELL / 2;
const ROOM_H = 5.5;
const HALL_H = 7.5;
const LAZY_NEAR = 28, LAZY_FAR = 42;

// ---------- Portal-Shader ----------
const portalVert = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const portalFrag = /* glsl */`
uniform float uTime; uniform float uHover; uniform float uHasTex;
uniform vec3 uColor; uniform vec3 uColor2; uniform sampler2D uTex;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
void main() {
  vec2 p = vec2((vUv.x - 0.5) * 1.8, vUv.y * 2.9);
  float d = p.y > 2.0 ? length(p - vec2(0.0, 2.0)) - 0.9 : abs(p.x) - 0.9;
  if (d > 0.0) discard;
  vec2 c = p - vec2(0.0, 1.45);
  float r = length(c * vec2(1.0, 0.75));
  float a = atan(c.y, c.x);
  float t = uTime * (0.35 + uHover * 0.5);
  float sw = a + t + 1.6 / (r + 0.35);
  vec2 sp = vec2(cos(sw), sin(sw)) * r;
  float n = fbm(sp * 2.2 + vec2(t * 0.4, -t * 0.3));
  vec3 col = mix(uColor2, uColor, smoothstep(0.25, 0.8, n));
  if (uHasTex > 0.5) {
    vec2 iuv = vec2(p.x / 1.8 + 0.5, p.y / 2.9);
    iuv += vec2(sin(sw * 2.0), cos(sw * 2.0)) * 0.025 * r;
    vec3 img = texture2D(uTex, (iuv - 0.5) * vec2(1.0, 0.75) + 0.5).rgb;
    float m = (0.55 + uHover * 0.3) * smoothstep(1.25, 0.15, r);
    col = mix(col, img * (0.6 + 0.6 * uColor), m);
  }
  col += pow(n, 4.0) * (1.2 + uHover * 1.5) * mix(uColor, vec3(1.0), 0.5);
  col += exp(-r * 3.0) * (0.6 + uHover) * mix(uColor, vec3(1.0), 0.6);
  float rim = exp(d * 30.0);
  col += rim * mix(uColor, vec3(1.0), 0.4) * (2.0 + uHover * 2.0);
  gl_FragColor = vec4(col, 1.0);
}`;

function hue01(title) { return (hashString(title) % 3600) / 3600; }

export function buildWorld(layout, article, { renderer, backTitle, models }) {
  const group = new THREE.Group();
  const colliders = [];
  const interactives = [];
  const imageJobs = [];
  const disposables = [];
  const lazies = [];
  const animated = [];   // Objekte mit Hover-Animation
  const portals = [];
  const animatedLabels = new Set();
  let shuffleTimer = 0;
  const occluders = [];   // Wände/Böden: verdecken Exponate beim Zielen
  const { rooms, owner, doors, rng } = layout;
  const key = (x, z) => x + ',' + z;
  const timeU = { value: 0 };

  const geoBuckets = new Map();
  const addGeo = (mat, geo) => { if (!geoBuckets.has(mat)) geoBuckets.set(mat, []); geoBuckets.get(mat).push(geo); };
  const mat = (m) => (disposables.push(m), m);
  const geo = (g) => (disposables.push(g), g);

  // Besonderes Design für bestimmte Artikel (z. B. Backrooms)
  const themeDef = themeFor(article);
  const theme = themeDef ? themeDef.build(renderer) : null;
  const ceilMat = theme ? theme.ceilMat : mat(new THREE.MeshStandardMaterial({ color: 0xf4f4f2, roughness: 1 }));
  const lampMat = theme ? theme.lampMat : mat(new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.9, 3.7) }));
  const gapMat = theme ? theme.baseMat : mat(new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.8 }));
  const frameMat = mat(new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.4, metalness: 0.3 }));
  const matteMat = mat(new THREE.MeshStandardMaterial({ color: 0xf7f7f5, roughness: 0.9 }));
  const panelBackMat = mat(new THREE.MeshStandardMaterial({ color: 0xf5f5f3, roughness: 0.6 }));
  const placeholderMat = mat(new THREE.MeshBasicMaterial({ color: 0xd6d6d2 }));
  const glowTex = glowTexture();
  const furnish = createFurnisher({ group, colliders, interactives, disposables, rng: makeRng(article.title + '|furnish'), timeU });
  const taken = [];   // belegte Bodenpunkte [x, z, r], damit sich Möbel nicht überlappen
  // Raum an einer Stelle, mit Abstand zur Wand (für Kordeln)
  const roomAtPoint = (x, z) => {
    const gx = Math.round(x / CELL), gz = Math.round(z / CELL);
    const lx = x - gx * CELL, lz = z - gz * CELL;
    if (Math.abs(lx) > HALF - T - 0.25 || Math.abs(lz) > HALF - T - 0.25) {
      // nahe einer Zellgrenze: nur gültig, wenn der Nachbar zum selben Raum gehört
      const nx = gx + (Math.abs(lx) > HALF - T - 0.25 ? Math.sign(lx) : 0), nz = gz + (Math.abs(lz) > HALF - T - 0.25 ? Math.sign(lz) : 0);
      if (owner.get(key(nx, nz)) !== owner.get(key(gx, gz))) return null;
    }
    const id = owner.get(key(gx, gz));
    return id === undefined ? null : rooms[id];
  };
  const isFree = (x, z, r) => taken.every(([a, b, q]) => Math.hypot(a - x, b - z) > r + q);

  function box(w, h, d, x, y, z, material, collide) {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(x, y, z);
    addGeo(material, g);
    if (collide) colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, top: y + h / 2 });
  }

  // Lazy Canvas-Texturen: nur in der Nähe erzeugen, weit weg wieder freigeben
  function lazy(mesh, make, x, z, baseColor = 0xffffff) {
    mesh.material = mat(new THREE.MeshBasicMaterial({ color: 0xeeeeee, transparent: !!mesh.userData.transparent, toneMapped: false, depthWrite: !mesh.userData.transparent }));
    if (mesh.userData.transparent) mesh.material.opacity = 0;
    lazies.push({ mesh, make, x, z, tex: null, baseColor });
  }

  const doorEdges = new Map();
  for (const d of doors) doorEdges.set([d.from.join(','), d.to.join(',')].sort().join('/'), d);
  const edgeKey = (a, b) => [a.join(','), b.join(',')].sort().join('/');

  // ---------- Raum-Stil ----------
  for (const room of rooms) {
    if (!room.cells.length) continue;
    const c = room.color;
    const dark = theme ? !!theme.dark : (room.kind === 'corridor' || room.kind === 'gallery');
    room.dark = dark;
    // Raumtyp nach Inhalt: Bildersaal, Lesesaal oder hoher Saal mit Oberlicht und Säulen
    const nImg = room.exhibits.filter((e) => e.type === 'image').length;
    const nTxt = room.exhibits.filter((e) => e.type === 'text').length;
    room.flavor = nImg > 0 && nImg >= nTxt ? 'gallery' : 'reading';
    room.style = room.kind !== 'room' || theme ? room.kind : room.cells.length >= 4 || (room.cells.length === 3 && hashString(room.name) % 3 === 0) ? 'tall' : room.flavor;
    room.h = room.kind === 'hall' ? HALL_H : room.style === 'tall' ? ROOM_H + 2.5 : room.kind === 'corridor' && !theme ? ROOM_H - 0.8 : ROOM_H;
    // Akzentfarbe nur für Typografie (gedeckt), Wände und Licht bleiben neutral
    room.accent = new THREE.Color().setHSL(c.h, 0.35, dark ? 0.7 : 0.38);
    room.accentCss = '#' + room.accent.getHexString();
    const wall = dark ? new THREE.Color(0x2a2a2c) : room.kind === 'hall' ? new THREE.Color(0xf1f0ee) : new THREE.Color(0xebeae7);
    room.wallMat = mat(new THREE.MeshStandardMaterial({ color: wall, roughness: 0.92 }));
    const fk = dark ? 'dark' : room.kind === 'hall' ? 'stone' : 'concrete';
    room.floorMat = mat(new THREE.MeshStandardMaterial({ map: floorTexture(fk, renderer), roughness: dark ? 0.3 : 0.45, color: 0xffffff }));
    room.ledMat = dark ? mat(new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.15, 2.05) })) : null;
    if (theme) { room.wallMat = theme.wallMat; room.floorMat = theme.floorMat; }
    room.slots = [];
  }

  // ---------- Böden, Decken, Licht, Wände ----------
  for (const room of rooms) {
    const H = room.h;
    for (const [cx, cz] of room.cells) {
      const X = cx * CELL, Z = cz * CELL;
      const floor = new THREE.PlaneGeometry(CELL, CELL);
      floor.rotateX(-Math.PI / 2); floor.translate(X, 0, Z);
      addGeo(room.floorMat, floor);
      const ceil = new THREE.PlaneGeometry(CELL, CELL);
      ceil.rotateX(Math.PI / 2); ceil.translate(X, H, Z);
      addGeo(ceilMat, ceil);
      // Lichtbänder in der Decke
      if (room.dark) {
        const l = new THREE.PlaneGeometry(0.12, CELL); l.rotateX(Math.PI / 2); l.translate(X, H - 0.01, Z);
        addGeo(lampMat, l);
      } else if (room.style === 'tall') {
        furnish.skylight(X, Z, H, addGeo, frameMat, glowTex, CELL);
      } else {
        for (const o of [-2.4, 2.4]) {
          const l = new THREE.PlaneGeometry(CELL - 3, 0.28); l.rotateX(Math.PI / 2); l.translate(X, H - 0.01, Z + o);
          addGeo(lampMat, l);
        }
      }

      for (const d of DIRS) {
        const nx = cx + d[0], nz = cz + d[1];
        const nid = owner.get(key(nx, nz));
        if (nid === room.id) continue;
        const door = doorEdges.get(edgeKey([cx, cz], [nx, nz]));
        const alongX = d[0] === 0;
        const off = HALF - T / 2;
        const wx = X + d[0] * off, wz = Z + d[1] * off;
        const piece = (s0, s1, y0, y1, collide = true) => {
          const len = s1 - s0, mid = (s0 + s1) / 2;
          if (alongX) box(len, y1 - y0, T, wx + mid, (y0 + y1) / 2, wz, room.wallMat, collide);
          else box(T, y1 - y0, len, wx, (y0 + y1) / 2, wz + mid, room.wallMat, collide);
        };
        const strip = (s0, s1) => {
          // Schattenfuge (hell) bzw. LED-Fuge (dunkle Räume) am Boden
          const len = s1 - s0, mid = (s0 + s1) / 2;
          const o = HALF - T - 0.004;
          const tx = X + d[0] * o, tz = Z + d[1] * o;
          const m = room.dark ? room.ledMat : gapMat;
          const hh = room.dark ? 0.03 : 0.04;
          if (alongX) box(len, hh, 0.01, tx + mid, hh / 2 + 0.002, tz, m);
          else box(0.01, hh, len, tx, hh / 2 + 0.002, tz + mid, m);
        };
        const surf = HALF - T;
        const normal = [-d[0], -d[1]];
        const slotAt = (s, width, mid = false) => {
          room.slots.push({ x: X + d[0] * surf + (alongX ? s : 0), z: Z + d[1] * surf + (alongX ? 0 : s), nx: normal[0], nz: normal[1], width, mid, outside: nid === undefined });
        };
        if (door) {
          const a = DOOR_W / 2;
          piece(-HALF, -a, 0, H);
          piece(a, HALF, 0, H);
          piece(-a, a, DOOR_H, H, false);
          strip(-HALF, -a); strip(a, HALF);
          const segMid = (HALF + a) / 2;
          slotAt(-segMid, HALF - a - 0.7);
          slotAt(segMid, HALF - a - 0.7);
          // Schlichtes Schild über dem Durchgang
          const other = rooms[nid];
          if (other) {
            const label = other.kind === 'corridor' ? tr('corridor') : other.kind === 'hall' ? tr('hall') : other.name.split(' › ').pop();
            const sign = new THREE.Mesh(geo(new THREE.PlaneGeometry(3.2, 0.5)));
            sign.userData.transparent = true;
            sign.position.set(X + d[0] * (surf - 0.01), DOOR_H + 0.42, Z + d[1] * (surf - 0.01));
            sign.rotation.y = Math.atan2(normal[0], normal[1]);
            group.add(sign);
            const col = room.dark ? '#f2f2f2' : '#1b1b1b';
            lazy(sign, () => labelTexture(label, { color: col, w: 1024, h: 160, size: 64, weight: 600, arrow: '→' }, renderer), sign.position.x, sign.position.z);
          }
        } else {
          piece(-HALF, HALF, 0, H);
          strip(-HALF, HALF);
          const w = (CELL - 1.2) / 3;
          slotAt(-CELL / 3 + 0.1, w - 0.6);
          slotAt(0, w - 0.6, true);
          slotAt(CELL / 3 - 0.1, w - 0.6);
        }
      }
    }
  }

  // Durchgänge: schmale Laibung in Akzentfarbe
  for (const d of doors) {
    const [ax, az] = d.from, [bx, bz] = d.to;
    const mx = (ax + bx) / 2 * CELL, mz = (az + bz) / 2 * CELL;
    const alongX = az !== bz;
    const a = DOOR_W / 2;
    const depth = 2 * T + 0.02;
    const m = frameMat;
    if (alongX) {
      box(0.04, DOOR_H, depth, mx - a + 0.02, DOOR_H / 2, mz, m);
      box(0.04, DOOR_H, depth, mx + a - 0.02, DOOR_H / 2, mz, m);
      box(DOOR_W, 0.04, depth, mx, DOOR_H - 0.02, mz, m);
    } else {
      box(depth, DOOR_H, 0.04, mx, DOOR_H / 2, mz - a + 0.02, m);
      box(depth, DOOR_H, 0.04, mx, DOOR_H / 2, mz + a - 0.02, m);
      box(depth, 0.04, DOOR_W, mx, DOOR_H - 0.02, mz, m);
    }
  }

  // ---------- Exponate ----------
  const place = (obj, slot, y, out = 0.0) => {
    obj.position.set(slot.x + slot.nx * out, y, slot.z + slot.nz * out);
    obj.rotation.y = Math.atan2(slot.nx, slot.nz);
    group.add(obj);
  };
  const tag = (root, exhibit, room, kind) => {
    root.userData.hover = 0; root.userData.hoverTarget = 0; root.userData.kind = kind;
    root.userData.base = root.position.clone();
    root.userData.normal = new THREE.Vector3(Math.sin(root.rotation.y), 0, Math.cos(root.rotation.y));
    animated.push(root);
    root.traverse((o) => { if (o.isMesh) { o.userData.exhibit = exhibit; o.userData.room = room; o.userData.root = root; interactives.push(o); } });
  };
  const cloneModel = (name) => {
    const m = models?.[name];
    return m ? m.clone(true) : null;
  };

  function makePortal(ex, room, slot) {
    const root = new THREE.Group();
    const back = ex.type === 'back';
    const h = back ? 0.07 : hue01(ex.title);
    const c1 = new THREE.Color().setHSL(h, 0.85, back ? 0.6 : 0.58);
    const c2 = new THREE.Color().setHSL((h + 0.1) % 1, 0.9, 0.12);
    const uniforms = {
      uTime: timeU, uHover: { value: 0 }, uHasTex: { value: 0 }, uTex: { value: null },
      uColor: { value: c1 }, uColor2: { value: c2 },
    };
    const sm = mat(new THREE.ShaderMaterial({ vertexShader: portalVert, fragmentShader: portalFrag, uniforms }));
    const surface = new THREE.Mesh(geo(new THREE.PlaneGeometry(1.8, 2.9)), sm);
    surface.geometry.translate(0, 1.45, 0);
    surface.position.z = 0.06;
    root.add(surface);
    const frame = cloneModel('portal');
    if (frame) {
      frame.traverse((o) => {
        if (o.isMesh && o.material && o.material.name === 'Glow') {
          o.material = mat(o.material.clone());
          o.material.emissive = c1.clone();
          o.material.emissiveIntensity = 3.5;
          o.material.color = c1.clone();
          o.userData.glow = true;
        }
      });
      root.add(frame);
    }
    // Lichtschein auf Boden und Wand
    const floorGlow = new THREE.Mesh(geo(new THREE.PlaneGeometry(3.2, 2.2)),
      mat(new THREE.MeshBasicMaterial({ map: glowTex, color: c1.clone().multiplyScalar(room.dark ? 0.45 : 0.22), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
    floorGlow.rotation.x = -Math.PI / 2; floorGlow.position.set(0, 0.06, 0.5);
    root.add(floorGlow);
    // Titel darüber
    const label = new THREE.Mesh(geo(new THREE.PlaneGeometry(3.2, 0.94)));
    label.userData.transparent = true;
    label.position.set(0, 3.6, 0.02);
    root.add(label);
    place(root, slot, 0, 0.0);
    if (back && article.puzzle) {

      lazy(label, () => mysteryLabel(tr('backTo'), room.dark, renderer), slot.x, slot.z);
    } else lazy(label, () => labelTexture(ex.title, {
      kicker: back ? tr('backTo') : '', kickerColor: room.dark ? '#b0b0b5' : '#6a6a70',
      color: room.dark ? '#ffffff' : '#141414', w: 1024, h: 300, size: 92, weight: 700, pad: 24,
    }, renderer), slot.x, slot.z);
    root.userData.uniforms = uniforms;
    portals.push({ x: slot.x, z: slot.z, nx: slot.nx, nz: slot.nz, ex, root });
    tag(root, ex, room, 'portal');
    // wallGlow/floorGlow nicht anklickbar machen
    for (const m of [floorGlow]) { const i = interactives.indexOf(m); if (i >= 0) interactives.splice(i, 1); }
  }

  function addSpot(slot, room, y = room.h) {
    const s = cloneModel('spot');
    if (!s) return;
    const g = new THREE.Group();
    s.position.set(0, y, 1.4);
    g.add(s);
    place(g, slot, 0, 0);
  }

  // Zu viele Exponate für einen Raum? Die Portale wandern in Räume mit freien Wänden,
  // statt wie früher einfach wegzufallen.
  {
    const capOf = (r) => r.slots.length - (r.kind === 'hall' ? 1 : 0);
    const spill = [];
    for (const r of rooms) {
      if (!r.exhibits) continue;
      let over = r.exhibits.length - capOf(r);
      while (over-- > 0) {
        const li = r.exhibits.map((e) => e.type).lastIndexOf('link');
        if (li < 0) break;
        spill.push(r.exhibits.splice(li, 1)[0]);
      }
    }
    for (const r of rooms) {
      if (!spill.length) break;
      const free = capOf(r) - (r.exhibits?.length || 0);
      if (free > 0) r.exhibits = (r.exhibits || []).concat(spill.splice(0, free));
    }
  }

  for (const room of rooms) {
    if (!room.cells.length) continue;
    const cx = room.cells.reduce((s, c) => s + c[0], 0) / room.cells.length * CELL;
    const cz = room.cells.reduce((s, c) => s + c[1], 0) / room.cells.length * CELL;
    room.center = { x: cx, z: cz };
    const ed = room.entryDir || [0, 1];
    const start = Math.atan2(-ed[1], -ed[0]);
    const ang = (s) => ((Math.atan2(s.z - cz, s.x - cx) - start) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const slots = room.slots.slice().sort((a, b) => ang(a) - ang(b));

    // Raumtitel groß auf einer geschlossenen Wand gegenüber dem Eingang
    if (room.kind !== 'corridor') {
      let best = null, bestScore = -Infinity;
      for (const s of slots) {
        if (!s.mid) continue;
        const facing = s.nx === -ed[0] && s.nz === -ed[1] ? 1000 : 0;
        const sc = facing + s.x * ed[0] + s.z * ed[1];
        if (sc > bestScore) { bestScore = sc; best = s; }
      }
      if (best) {
        room.titleSlot = best;
        const parts = room.kind === 'hall' ? [article.displayTitle, 'Wikiseum'] : room.name.split(' › ');
        const title = parts.length > 1 && room.kind !== 'hall' ? parts[parts.length - 1] : parts[0];
        const kicker = room.kind === 'hall' ? tr('welcome') : room.kind === 'gallery' ? tr('furtherArticles') : parts.length > 1 ? parts[0] : article.displayTitle;
        const m = new THREE.Mesh(geo(new THREE.PlaneGeometry(10, 1.56)));
        m.userData.transparent = true;
        const y = room.kind === 'hall' ? room.h - 1.6 : Math.min(room.h, ROOM_H + 1.2) - 0.95;
        m.position.set(best.x + best.nx * 0.01, y, best.z + best.nz * 0.01);
        m.rotation.y = Math.atan2(best.nx, best.nz);
        group.add(m);
        lazy(m, () => labelTexture(title, {
          kicker, kickerColor: room.dark ? '#b0b0b5' : '#6a6a70', color: room.dark ? '#ffffff' : '#111111',
          w: 2048, h: 320, size: 130, weight: 800,
        }, renderer), best.x, best.z);
      }
    }

    const exhibits = room.exhibits.slice();
    if (room.kind === 'hall' && backTitle) exhibits.unshift({ type: 'back', title: backTitle });
    if (room.kind === 'hall') {
      let bi = -1, bs = -Infinity;
      slots.forEach((s, i) => { if (s.nz !== -1) return; const sc = s.z * 10 - Math.abs(s.x - HALF); if (sc > bs) { bs = sc; bi = i; } });
      if (bi > 0) slots.unshift(...slots.splice(bi, 1));
    }

    // Exponate gleichmäßig auf alle Wände verteilen, nie mehr als Plätze vorhanden
    const fixed = [];
    let pool = slots;
    if (room.kind === 'hall' && exhibits[0]?.type === 'back') { fixed.push([exhibits.shift(), slots[0]]); pool = slots.slice(1); }
    while (exhibits.length > pool.length) {
      const li = exhibits.map((e) => e.type).lastIndexOf('link');
      exhibits.splice(li >= 0 ? li : exhibits.length - 1, 1);
    }
    const nEx = exhibits.length, nSl = pool.length;
    const pairs = fixed.concat(exhibits.map((e, i) => [e, pool[Math.min(nSl - 1, Math.floor((i + 0.5) * nSl / nEx))]]));
    for (const [ex, slot] of pairs) {
      if (ex.type === 'link' || ex.type === 'back') {
        makePortal(ex, room, slot);
        // Bereich vor dem Portal freihalten, damit nichts davorsteht
        taken.push([slot.x + slot.nx * 0.9, slot.z + slot.nz * 0.9, 1.7], [slot.x + slot.nx * 2.6, slot.z + slot.nz * 2.6, 1.2]);
        continue;
      }
      // Wand vor Tafeln und Bildern freihalten (keine Pflanze davor)
      { const tx = -slot.nz, tz = slot.nx, hw = slot.width / 2;
        for (let k = -1; k <= 1.001; k += 0.5) taken.push([slot.x + slot.nx * 0.3 + tx * hw * k, slot.z + slot.nz * 0.3 + tz * hw * k, 0.45]); }
      const obj = new THREE.Group();
      if (ex.type === 'text' || ex.type === 'facts') {
        const w = 1.9, h = w * 1056 / 768;
        const backing = new THREE.Mesh(geo(new THREE.BoxGeometry(w, h, 0.04)), panelBackMat);
        backing.position.z = 0.02;
        const face = new THREE.Mesh(geo(new THREE.PlaneGeometry(w, h)));
        face.position.z = 0.041;
        obj.add(backing, face);
        place(obj, slot, 2.1);
        lazy(face, () => panelTexture({
          kicker: ex.type === 'facts' ? article.displayTitle : (room.kind === 'hall' ? tr('intro') : room.name.split(' › ')[0]),
          title: ex.title, sub: ex.parts > 1 ? tr('partOf', { a: ex.part, b: ex.parts }) : null,
          body: ex.text, facts: ex.facts, accent: room.accentCss,
        }, renderer), slot.x, slot.z);
        tag(obj, ex, room, 'panel');
      } else if (ex.type === 'image') {
        const ar = ex.img.w && ex.img.h ? ex.img.w / ex.img.h : 1.33;
        let w = Math.min(slot.width - 0.4, 2.8), h = w / ar;
        if (h > 2.3) { h = 2.3; w = h * ar; }
        const border = 0.2;
        const frame = new THREE.Mesh(geo(new THREE.BoxGeometry(w + border * 2 + 0.06, h + border * 2 + 0.06, 0.05)), frameMat);
        frame.position.z = 0.025;
        const matte = new THREE.Mesh(geo(new THREE.PlaneGeometry(w + border * 2, h + border * 2)), matteMat);
        matte.position.z = 0.051;
        const pic = new THREE.Mesh(geo(new THREE.PlaneGeometry(w, h)), placeholderMat);
        pic.position.z = 0.053;
        // Lichtkegel des Strahlers auf der Wand
        const pool = new THREE.Mesh(geo(new THREE.PlaneGeometry(w + 3.2, h + 3.4)),
          mat(new THREE.MeshBasicMaterial({ map: glowTex, color: new THREE.Color(1, 0.97, 0.92).multiplyScalar(room.dark ? 0.16 : 0.07), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
        pool.position.set(0, 0.35, 0.004);
        obj.add(pool, frame, matte, pic);
        const cy = Math.max(1.35 + h / 2, 2.35);
        if (ex.img.caption) {
          const cap = new THREE.Mesh(geo(new THREE.PlaneGeometry(0.96, 0.3)));
          cap.position.set(0, -h / 2 - border - 0.32, 0.01);
          obj.add(cap);
          lazy(cap, () => captionTexture(ex.img.caption, renderer), slot.x, slot.z);
        }
        place(obj, slot, cy);
        imageJobs.push({ apply: (m) => {
          pic.material = mat(mediaMaterial(m));
          // Transparentes Bild: wie eine Collage auf einem Grund, der sich vom Motiv abhebt
          if (m.transparent) matte.material = mat(new THREE.MeshStandardMaterial({ color: m.lum > 0.62 ? 0x2c2c30 : 0xe6e4df, roughness: 0.95 }));
        }, url: ex.img.src, x: slot.x, z: slot.z });
        tag(obj, ex, room, 'image');
        const pi = interactives.indexOf(pool); if (pi >= 0) interactives.splice(pi, 1);
        addSpot(slot, room);
        // Absperrkordel vor großen Bildern im Bildersaal
        if (!theme && room.kind === 'room' && room.flavor === 'gallery' && w >= 1.5 && rng.chance(0.65)) {
          const half = Math.min(w / 2 + 0.6, slot.width / 2 + 0.25);
          const tx = -slot.nz, tz = slot.nx, ox = slot.x + slot.nx * 1.15, oz = slot.z + slot.nz * 1.15;
          // ganze Kordel als Punktreihe prüfen: nicht in eine andere Kordel oder Ecke hinein
          const pts = [];
          for (let k = -1; k <= 1.001; k += 0.25) pts.push([ox + tx * half * k, oz + tz * half * k]);
          const inside = pts.every(([px, pz]) => roomAtPoint(px, pz) === room);
          if (inside && pts.every(([px, pz]) => isFree(px, pz, 0.35))) {
            furnish.rope(slot, half);
            for (const [px, pz] of pts) taken.push([px, pz, 0.3]);
          }
        }
      }
    }

    // Fenster auf freien Außenwänden
    if (!theme && room.kind !== 'corridor') {
      const used = new Set(pairs.map((p) => p[1]));
      const ts = room.titleSlot;
      // keine Fenster an der Wand mit dem Raumtitel, sonst läuft die Schrift übers Glas
      const onTitleWall = (x) => ts && x.nx === ts.nx && x.nz === ts.nz && Math.abs((x.x - ts.x) * ts.nx + (x.z - ts.z) * ts.nz) < 0.1 && Math.hypot(x.x - ts.x, x.z - ts.z) < 7.5;
      const free = slots.filter((x) => !used.has(x) && x.outside && !onTitleWall(x)).sort((p, q) => (q.mid ? 1 : 0) - (p.mid ? 1 : 0));
      const wins = free.slice(0, 2);
      for (const sl of wins) furnish.windowAt(sl, room.wallMat, glowTex, hashString(article.title + room.id + sl.x + ',' + sl.z), room.h);
      // Französische Wandpaneele auf den übrigen freien Wandflächen (Lesesäle, hohe Säle, Halle)
      if (!room.dark && room.style !== 'gallery') {
        const t = room.titleSlot;
        for (const sl of slots) {
          if (used.has(sl) || wins.includes(sl) || sl === t) continue;
          // unter dem Raumtitel niedriger bleiben, damit nichts durch die Schrift läuft
          const underTitle = t && sl.nx === t.nx && sl.nz === t.nz && Math.abs((sl.x - t.x) * t.nx + (sl.z - t.z) * t.nz) < 0.1 && Math.hypot(sl.x - t.x, sl.z - t.z) < 6.6;
          furnish.boiserie(sl, room.h, underTitle ? 3.55 : 4.8);
        }
      }
    }
    if (!theme) furnishRoom(room, slots);
  }

  function furnishRoom(room, slots) {
    const own = (x, z) => owner.get(key(x, z)) === room.id;
    // Säulen zwischen den Zellen hoher Säle
    if (room.style === 'tall') {
      for (const [cx, cz] of room.cells) {
        for (const [dx, dz] of [[1, 0], [0, 1]]) {
          if (!own(cx + dx, cz + dz)) continue;
          const mx = (cx + dx / 2) * CELL, mz = (cz + dz / 2) * CELL;
          for (const o of [-3.2, 3.2]) {
            const x = mx + (dx ? 0 : o), z = mz + (dz ? 0 : o);
            if (!isFree(x, z, 0.5)) continue;
            furnish.column(x, z, room.h); taken.push([x, z, 0.5]);
          }
        }
      }
    }
    // Möbel in der Mitte der Zellen, je nach Raumtyp
    if (room.kind === 'room') {
      const plan = room.style === 'tall' ? ['sculpture', 'vitrine', 'bench', 'vitrine']
        : room.flavor === 'gallery' ? ['vitrine', 'bench', 'sculpture'] : ['bench', 'vitrine', 'sculpture'];
      const wallSrc = new Set(room.exhibits.filter((e) => e.type === 'image').map((e) => e.img.src));
      const imgs = (room.section?.images || []).filter((i) => !wallSrc.has(i.src));
      const anyImg = room.exhibits.filter((e) => e.type === 'image').map((e) => e.img);
      room.cells.forEach(([cx, cz], i) => {
        let what = plan[i];
        const x = cx * CELL, z = cz * CELL;
        if (!what || !isFree(x, z, 1.6)) return;
        const img = what === 'vitrine' ? (imgs.shift() || anyImg[i % Math.max(1, anyImg.length)]) : null;
        if (what === 'vitrine' && !img) what = 'sculpture';
        if (what === 'sculpture') { furnish.sculpture(x, z); taken.push([x, z, 0.8]); }
        else if (what === 'vitrine') {
          const v = furnish.vitrine(x, z);
          const ex = { type: 'image', img, section: room.section };
          v.card.userData.exhibit = ex; v.card.userData.room = room; interactives.push(v.card);
          imageJobs.push({ apply: (m) => v.setImage(m), url: img.src, x, z });
          taken.push([x, z, 0.8]);
        } else if (what === 'bench') {
          const along = rng.chance(0.5);
          const b = cloneModel('bench');
          if (b) { b.position.set(x, 0, z); b.rotation.y = along ? 0 : Math.PI / 2; group.add(b); }
          // Bank: 0,45 m hoch, man kann darüber springen und darauf stehen
          colliders.push(along
            ? { minX: x - 1.15, maxX: x + 1.15, minZ: z - 0.3, maxZ: z + 0.3, top: 0.45 }
            : { minX: x - 0.3, maxX: x + 0.3, minZ: z - 1.15, maxZ: z + 1.15, top: 0.45 });
          taken.push([x, z, 1.2]);
        }
      });
    }
    // Pflanzen in Raumecken
    if (room.kind === 'corridor') return;
    let left = room.kind === 'hall' ? 4 : 3;
    const inset = HALF - T - 1.15; // genug Abstand, damit Blätter nicht durch die Wand ragen
    for (const [cx, cz] of room.cells) {
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        if (left <= 0) return;
        if (own(cx + sx, cz) || own(cx, cz + sz)) continue;
        const x = cx * CELL + sx * inset, z = cz * CELL + sz * inset;
        if (!isFree(x, z, 0.9) || !rng.chance(room.kind === 'hall' ? 0.85 : 0.55)) continue;
        furnish.plant(x, z); taken.push([x, z, 0.6]); left--;
      }
    }
  }

  // ---------- Mittelstück der Eingangshalle ----------
  const hall = rooms[0];
  const centerpiece = new THREE.Group();
  centerpiece.position.set(HALF, 0, HALF);
  group.add(centerpiece);
  const plinth = cloneModel('plinth');
  if (plinth) {
    plinth.traverse((o) => {
      if (o.isMesh && o.material?.name === 'Glow') {
        o.material = mat(o.material.clone());
        o.material.emissive = new THREE.Color(1, 0.98, 0.95); o.material.color = new THREE.Color(1, 1, 1); o.material.emissiveIntensity = 2.2;
      }
    });
    centerpiece.add(plinth);
  }
  colliders.push({ minX: HALF - 1.5, maxX: HALF + 1.5, minZ: HALF - 1.5, maxZ: HALF + 1.5 });
  const intro = { type: 'intro' };
  // schwebende Tafel mit Titel und Leitbild
  const floatG = new THREE.Group();
  floatG.position.y = 2.7;
  centerpiece.add(floatG);
  let leadFallback = null;
  let mysteryCard = null;
  const leadImg = (hall.section.images || [])[0] || article.sections.map((x) => x.images[0]).find(Boolean) || null;
  const fw = 2.4, fh = 1.7;
  const front = new THREE.Mesh(geo(new THREE.PlaneGeometry(fw, fh)), placeholderMat);
  const backF = new THREE.Mesh(geo(new THREE.PlaneGeometry(fw, fh)), placeholderMat);
  backF.rotation.y = Math.PI;
  const edge = new THREE.Mesh(geo(new THREE.BoxGeometry(fw + 0.08, fh + 0.08, 0.03)), frameMat);
  front.position.z = 0.016; backF.position.z = -0.016;
  floatG.add(edge, front, backF);
  if (leadImg) {
    const ar = leadImg.w / leadImg.h || 1.4;
    const sw = ar > fw / fh ? fw : fh * ar, sh = sw / ar;
    front.scale.set(sw / fw, sh / fh, 1); backF.scale.set(sw / fw, sh / fh, 1);
    edge.scale.set((sw + 0.08) / (fw + 0.08), (sh + 0.08) / (fh + 0.08), 1);
    imageJobs.unshift({ apply: (m) => setLead(m, false), url: leadImg.src, x: HALF, z: HALF });
  } else {
    // Kein Bild im Artikel: Wikipedia-Artikelbild versuchen, sonst saubere weiße Titelkarte
    const card = () => {
      const tex = article.title === '?'
        ? mysteryLabel('Wikipedia', false, renderer, true)
        : labelTexture(article.displayTitle, { kicker: 'Wikipedia', color: '#111', bg: '#f7f7f5', w: 1024, h: 726, size: 120 }, renderer);
      const m = mat(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
      disposables.push(tex);
      if (article.title === '?') mysteryCard = tex;
      front.material = m; backF.material = m;
    };
    card();
    if (!mysteryCard) leadFallback = (url, attempt) => {
      if (!url) return;
      pending.push({url, attempt, x: HALF, z: HALF, apply: m => setLead(m, true)});
      pump();
    };
  }
  // Leitbild über dem Sockel. Transparente Bilder schweben frei, ohne Tafel und Rahmen.
  function setLead(m, resize) {
    if (resize) {
      const ar = m.w / m.h || 1.4;
      const sw = ar > fw / fh ? fw : fh * ar, sh = sw / ar;
      front.scale.set(sw / fw, sh / fh, 1); backF.scale.set(sw / fw, sh / fh, 1);
      edge.scale.set((sw + 0.08) / (fw + 0.08), (sh + 0.08) / (fh + 0.08), 1);
    }
    const material = mat(mediaMaterial(m));
    front.material = material; backF.material = material;
    edge.visible = !m.transparent;
    if (m.transparent) { front.position.z = 0.002; backF.position.z = -0.002; }
  }
  for (const m of [front, backF, edge]) { m.userData.exhibit = intro; m.userData.room = hall; interactives.push(m); }
  plinth?.traverse((o) => { if (o.isMesh) { o.userData.exhibit = intro; o.userData.room = hall; interactives.push(o); } });

  // ---------- Geometrie zusammenführen ----------
  for (const [m, geos] of geoBuckets) {
    const merged = mergeGeometries(geos, false);
    if (m.userData.uvScale) worldUV(merged, m.userData.uvScale);
    geos.forEach((g) => g.dispose());
    const mm = new THREE.Mesh(merged, m);
    group.add(mm);
    occluders.push(mm);
    disposables.push(merged);
  }

  // ---------- Bilder laden (nächste zuerst) ----------
  let active = 0, disposed = false;
  const pending = imageJobs.slice();
  const ready = [];
  function flushReady() {
    // Hochladen auf die GPU kostet Zeit: pro Frame nur ein paar Bilder
    for (let n = 0; n < 2 && ready.length; n++) {
      const [job, m] = ready.shift();
      if (disposed) continue;
      try { renderer.initTexture(m.tex); } catch { /* wird beim Zeichnen nachgeholt */ }
      job.apply(m);
    }
  }
  const gifs = [];
  const loadTex = (url, cb, fail, x = HALF, z = HALF) => loadMedia(url, renderer).then((m) => {
    if (disposed) { m.dispose(); return; }
    disposables.push(m);
    if (m.animated) gifs.push({ m, x, z });
    cb(m);
  }).catch(() => fail && fail());
  function pump() {
    const px = world.player?.x ?? HALF, pz = world.player?.z ?? HALF + 8;
    pending.sort((a, b) => ((a.x - px) ** 2 + (a.z - pz) ** 2) - ((b.x - px) ** 2 + (b.z - pz) ** 2));
    while (active < 6 && pending.length && !disposed) {
      const job = pending.shift();
      active++;
      loadTex(thumbUrl(job.url, job.attempt), m => {
        active--; ready.push([job, m]); pump();
      }, () => {
        active--;
        if (!disposed && job.attempt !== undefined) retryThumb(job.attempt, attempt => {
          if (!disposed) { pending.push({...job, attempt}); pump(); }
        });
        pump();
      }, job.x, job.z);
    }
  }

  // Vorschaubilder in die Portale
  function setPortalThumbs(map, attempt) {
    for (const p of portals) {
      const url = map.get(p.ex.title);
      if (!url) continue;
      pending.push({ url, attempt, x: p.x, z: p.z, apply: (m) => { p.root.userData.uniforms.uTex.value = m.tex; p.root.userData.uniforms.uHasTex.value = 1; } });
    }
    pump();
  }

  function roomAt(x, z) {
    const id = owner.get(key(Math.round(x / CELL), Math.round(z / CELL)));
    return id === undefined ? null : rooms[id];
  }

  // ---------- Animation pro Frame ----------
  let lazyTimer = 0;
  let hovered = null;
  function update(dt, t) {
    timeU.value = t;
    if ((mysteryCard || animatedLabels.size) && (shuffleTimer -= dt) <= 0) {
      mysteryCard?.userData.shuffle();
      for (const L of animatedLabels) {
        if (!world.player || Math.hypot(L.x-world.player.x,L.z-world.player.z) < 22) L.tex.userData.shuffle();
      }
      shuffleTimer = 0.065;
    }
    flushReady();
    if (theme && theme.tick) theme.tick(dt, t);
    furnish.tick(dt, t);
    // Hover: Tafeln/Bilder kommen leicht nach vorn, Portale leuchten auf
    for (const r of animated) {
      const target = r === hovered ? 1 : 0;
      r.userData.hover += (target - r.userData.hover) * Math.min(1, dt * 8);
      const hv = r.userData.hover;
      if (r.userData.kind === 'portal') {
        r.userData.uniforms.uHover.value = hv;
      } else if (hv > 0.001 || target) {
        const n = r.userData.normal;
        r.position.set(r.userData.base.x + n.x * hv * 0.08, r.userData.base.y, r.userData.base.z + n.z * hv * 0.08);
        r.scale.setScalar(1 + hv * 0.025);
      }
    }
    // Mittelstück
    floatG.rotation.y = t * 0.25;
    floatG.position.y = 2.7 + Math.sin(t * 0.9) * 0.08;

    // Animierte GIFs nur in der Nähe abspielen
    if (world.player) {
      for (const a of gifs) {
        if (Math.abs(a.x - world.player.x) < 30 && Math.abs(a.z - world.player.z) < 30) a.m.update(dt);
      }
    }

    // Lazy-Texturen
    lazyTimer -= dt;
    if (lazyTimer <= 0 && world.player) {
      lazyTimer = 0.2;
      const px = world.player.x, pz = world.player.z;
      let budget = 12;
      for (const L of lazies) {
        const d = Math.hypot(L.x - px, L.z - pz);
        if (!L.tex && d < LAZY_NEAR && budget > 0) {
          budget--;
          L.tex = L.make();
          if (L.tex.userData.shuffle) animatedLabels.add(L);
          L.mesh.material.map = L.tex;
          L.mesh.material.color.set(0xffffff);
          L.mesh.material.opacity = 1;
          L.mesh.material.needsUpdate = true;
        } else if (L.tex && d > LAZY_FAR) {
          animatedLabels.delete(L);
          L.tex.dispose();
          L.tex = null;
          L.mesh.material.map = null;
          L.mesh.material.color.set(0xeeeeee);
          if (L.mesh.userData.transparent) L.mesh.material.opacity = 0;
          L.mesh.material.needsUpdate = true;
        }
      }
    }
  }

  const world = {
    group, colliders, interactives, rooms, layout, roomAt, portals, player: null,
    theme: themeDef ? { id: themeDef.id, fog: themeDef.fog } : null,
    pickables: [...interactives, ...occluders],
    leadFallback: (u, attempt) => leadFallback?.(u, attempt),
    needsLeadImage: () => !!leadFallback,
    spawn: { x: HALF, z: HALF + 8, yaw: 0 },
    start() { pump(); },
    update,
    setHover(obj) { hovered = obj ? obj.userData.root || null : null; },
    setPortalThumbs,
    portalTitles: () => portals.filter((p) => p.ex.type === 'link').map((p) => p.ex.title),
    dispose() {
      disposed = true;
      for (const L of lazies) L.tex && L.tex.dispose();
      for (const d of disposables) d.dispose && d.dispose();
      if (theme) theme.dispose();
    },
  };
  return world;
}
