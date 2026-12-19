// Besondere Raum-Designs für bestimmte Artikel.
// Erkannt wird über die Wikidata-ID, damit es in jeder Sprache greift.
import * as THREE from 'three';

function tex(draw, size, renderer) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (renderer) t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}
function rnd(seed) { return () => ((seed = (seed * 16807) % 2147483647) / 2147483647); }

// ---------- Backrooms: gelbe Tapete, feuchter Teppich, Rasterdecke, summendes Licht ----------
const backrooms = {
  id: 'backrooms',
  qids: ['Q110904767'],
  fog: { color: 0x9c9053, near: 9, far: 46 },
  build(renderer) {
    // Tapete: 1 Kachel = 1,6 m breit, 1,6 m hoch
    const wall = tex((g, S) => {
      g.fillStyle = '#c8c27a'; g.fillRect(0, 0, S, S);
      const r = rnd(7);
      for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(90,80,20,${r() * 0.05})`; g.fillRect(r() * S, r() * S, 2 + r() * 6, 2 + r() * 6); }
      const cols = 4, w = S / cols;
      g.strokeStyle = 'rgba(150,140,60,0.55)'; g.lineWidth = S / 90;
      for (let cx = 0; cx < cols; cx++) {
        const x = cx * w + w / 2;
        g.beginPath(); g.moveTo(x - w * 0.42, 0); g.lineTo(x - w * 0.42, S); g.moveTo(x + w * 0.42, 0); g.lineTo(x + w * 0.42, S); g.stroke();
        for (let y = 0; y < S + w; y += w * 0.55) {
          g.beginPath(); g.moveTo(x - w * 0.28, y + w * 0.18); g.lineTo(x, y); g.lineTo(x + w * 0.28, y + w * 0.18); g.stroke();
        }
      }
      // Wasserflecken
      for (let i = 0; i < 5; i++) {
        const x = r() * S, y = r() * S * 0.4, rad = 30 + r() * 90;
        const grd = g.createRadialGradient(x, y, 0, x, y, rad);
        grd.addColorStop(0, 'rgba(110,95,30,0.18)'); grd.addColorStop(1, 'rgba(110,95,30,0)');
        g.fillStyle = grd; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
    }, 512, renderer);
    // Teppich: 1 Kachel = 3 m
    const floor = tex((g, S) => {
      g.fillStyle = '#a8904c'; g.fillRect(0, 0, S, S);
      const r = rnd(31);
      for (let i = 0; i < 26000; i++) {
        const v = r();
        g.fillStyle = v > 0.5 ? `rgba(200,175,100,${0.05 + r() * 0.12})` : `rgba(70,55,20,${0.05 + r() * 0.12})`;
        g.fillRect(r() * S, r() * S, 1.5, 1.5);
      }
      for (let i = 0; i < 4; i++) {
        const x = r() * S, y = r() * S, rad = 60 + r() * 140;
        const grd = g.createRadialGradient(x, y, 0, x, y, rad);
        grd.addColorStop(0, 'rgba(80,65,25,0.22)'); grd.addColorStop(1, 'rgba(80,65,25,0)');
        g.fillStyle = grd; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
    }, 512, renderer);
    // Rasterdecke: 1 Kachel = 2,4 m, 4×4 Platten zu 0,6 m
    const ceil = tex((g, S) => {
      g.fillStyle = '#d9d0a4'; g.fillRect(0, 0, S, S);
      const r = rnd(99);
      for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(120,105,60,${r() * 0.18})`; g.fillRect(r() * S, r() * S, 1.2, 1.2); }
      g.strokeStyle = '#a99d6c'; g.lineWidth = S / 110;
      for (let i = 0; i <= 4; i++) { const p = (i / 4) * S; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, S); g.moveTo(0, p); g.lineTo(S, p); g.stroke(); }
    }, 512, renderer);
    const wallMat = new THREE.MeshStandardMaterial({ map: wall, roughness: 0.95 });
    wallMat.userData.uvScale = 1 / 1.6;
    const floorMat = new THREE.MeshStandardMaterial({ map: floor, roughness: 1 });
    floorMat.userData.uvScale = 1 / 3;
    const ceilMat = new THREE.MeshStandardMaterial({ map: ceil, roughness: 1 });
    ceilMat.userData.uvScale = 1 / 2.4;
    const lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 3.1, 2.6) });
    const baseMat = new THREE.MeshStandardMaterial({ color: 0xe8e2c4, roughness: 0.8 });
    const base = lampMat.color.clone();
    let flick = 0;
    return {
      wallMat, floorMat, ceilMat, lampMat, baseMat,
      labelDark: false,
      // Neonröhren: ab und zu ein kurzes Flackern
      tick(dt, t) {
        if (flick > 0) { flick -= dt; lampMat.color.copy(base).multiplyScalar(Math.random() > 0.5 ? 0.35 : 1); if (flick <= 0) lampMat.color.copy(base); }
        else if (Math.random() < dt * 0.12) flick = 0.15 + Math.random() * 0.35;
      },
      dispose() { [wall, floor, ceil].forEach((x) => x.dispose()); [wallMat, floorMat, ceilMat, lampMat, baseMat].forEach((x) => x.dispose()); },
    };
  },
};


// ======================================================================
// Weitere Designs. Jedes Muster wird auf eine Leinwand gemalt;
// "scale" = wie viele Meter eine Kachel in der Welt abdeckt.
// ======================================================================
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
function speckle(g, S, n, r, col) { for (let i = 0; i < n; i++) { g.fillStyle = col(r()); g.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2); } }
function blotch(g, S, n, r, rgb, a, size = 120) {
  for (let i = 0; i < n; i++) {
    const x = r() * S, y = r() * S, rad = size * (0.3 + r());
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, `rgba(${rgb},${a})`); grd.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grd; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}
// Mauerwerk: Reihen, versetzte Fugen, jede Platte leicht anders getönt
function blocks(g, S, rows, cols, tone, mortar, r, offset = 0.5) {
  const h = S / rows, w = S / cols;
  g.fillStyle = mortar; g.fillRect(0, 0, S, S);
  for (let y = 0; y < rows; y++) {
    const off = (y % 2) * w * offset;
    for (let x = -1; x <= cols; x++) {
      g.fillStyle = tone(r());
      g.fillRect(x * w + off + 2, y * h + 2, w - 4, h - 4);
    }
  }
}
function pixels(g, S, n, pick) { const p = S / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = pick(x, y); g.fillRect(x * p, y * p, p, p); } }

function makeTheme(def) {
  return {
    id: def.id, qids: def.qids, fog: def.fog,
    build(renderer) {
      const T = {};
      for (const k of ['wall', 'floor', 'ceil']) {
        const t = tex((g, S) => def[k].paint(g, S, rnd(def.id.length * 97 + k.length * 13)), def[k].size || 512, renderer);
        if (def.pixel) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; }
        T[k] = t;
      }
      const mk = (k) => {
        const o = def[k];
        const m = new THREE.MeshStandardMaterial({ map: T[k], roughness: o.rough ?? 0.9, metalness: o.metal ?? 0 });
        if (o.glow) { m.emissive = new THREE.Color(0xffffff); m.emissiveMap = T[k]; m.emissiveIntensity = o.glow; }
        m.userData.uvScale = 1 / o.scale;
        return m;
      };
      const wallMat = mk('wall'), floorMat = mk('floor'), ceilMat = mk('ceil');
      const lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(...def.lamp) });
      const baseMat = new THREE.MeshStandardMaterial({ color: def.base ?? 0x333333, roughness: 0.7 });
      const base = lampMat.color.clone();
      let flick = 0;
      return {
        wallMat, floorMat, ceilMat, lampMat, baseMat, dark: !!def.dark,
        tick(dt, t) {
          if (def.flicker) {
            if (flick > 0) { flick -= dt; lampMat.color.copy(base).multiplyScalar(Math.random() > 0.5 ? 0.3 : 1); if (flick <= 0) lampMat.color.copy(base); }
            else if (Math.random() < dt * def.flicker) flick = 0.1 + Math.random() * 0.4;
          }
          if (def.candle) lampMat.color.copy(base).multiplyScalar(0.85 + 0.15 * Math.sin(t * 7.3) * Math.sin(t * 3.1));
          if (def.scroll) { T.wall.offset.y += dt * def.scroll; }
          if (def.drift) { T.wall.offset.x += dt * def.drift; T.ceil.offset.y += dt * def.drift * 0.6; }
        },
        dispose() { Object.values(T).forEach((x) => x.dispose()); [wallMat, floorMat, ceilMat, lampMat, baseMat].forEach((x) => x.dispose()); },
      };
    },
  };
}

const hogwarts = makeTheme({
  id: 'hogwarts', qids: ['Q174097', 'Q208361', 'Q8337', 'Q216930'], dark: true, candle: true,
  fog: { color: 0x15110d, near: 10, far: 44 }, lamp: [3.4, 2.4, 1.2], base: 0x2a1d12,
  wall: { scale: 2.4, rough: 0.95, paint(g, S, r) {
    blocks(g, S, 6, 4, (v) => hsl(30, 6, 30 + v * 14), '#1c1814', r);
    speckle(g, S, 9000, r, (v) => `rgba(0,0,0,${v * 0.25})`);
    blotch(g, S, 6, r, '20,40,15', 0.18, 90);
  } },
  floor: { scale: 3, rough: 0.6, paint(g, S, r) {
    const n = 8, w = S / n;
    for (let i = 0; i < n; i++) { g.fillStyle = hsl(24, 40, 16 + r() * 8); g.fillRect(i * w, 0, w, S); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(i * w, 0, 3, S); g.fillRect(i * w, r() * S, w, 3); }
    speckle(g, S, 6000, r, (v) => `rgba(255,220,170,${v * 0.06})`);
  } },
  ceil: { scale: 3, paint(g, S, r) {
    g.fillStyle = '#17110c'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 3; i++) { g.fillStyle = hsl(24, 35, 14 + r() * 5); g.fillRect(0, i * S / 3 + 20, S, 60); }
  } },
});

const MC = { grass: ['#5d9b3a', '#6aab42', '#4e8a31', '#76b84a'], dirt: ['#86603f', '#79553a', '#94704d', '#6b4a31'], plank: ['#b08a55', '#a37d4b', '#9a7444', '#bf9862'], stone: ['#8a8a8a', '#7b7b7b', '#959595', '#6f6f6f'] };
const minecraft = makeTheme({
  id: 'minecraft', qids: ['Q49740'], pixel: true,
  fog: { color: 0x9ccaf5, near: 18, far: 70 }, lamp: [3.6, 3.2, 1.8], base: 0x6f6f6f,
  wall: { scale: 1, size: 64, paint(g, S, r) {
    // Steinziegel unten wäre zu fein, darum: Holzbretter
    pixels(g, S, 16, (x, y) => (y % 4 === 3 ? '#6e5230' : MC.plank[(Math.floor(r() * 4))]));
    g.fillStyle = '#6e5230'; for (let y = 0; y < 4; y++) g.fillRect(((y % 2) * 8) * S / 16, y * S / 4, S / 16, S / 4);
  } },
  floor: { scale: 1, size: 64, paint(g, S, r) { pixels(g, S, 16, () => MC.grass[Math.floor(r() * 4)]); } },
  ceil: { scale: 1, size: 64, paint(g, S, r) { pixels(g, S, 16, () => MC.stone[Math.floor(r() * 4)]); } },
});

const rainforest = makeTheme({
  id: 'rainforest', qids: ['Q9444', 'Q199403', 'Q177567'], dark: true, drift: 0.01,
  fog: { color: 0x2c3f26, near: 6, far: 36 }, lamp: [2.2, 2.8, 1.8], base: 0x2a3a1c,
  wall: { scale: 3, rough: 1, paint(g, S, r) {
    g.fillStyle = '#16301a'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 520; i++) {
      const x = r() * S, y = r() * S, len = 20 + r() * 60, a = r() * Math.PI * 2;
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = hsl(95 + r() * 40, 45 + r() * 25, 18 + r() * 26);
      g.beginPath(); g.ellipse(0, 0, len, len * 0.32, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-len, 0); g.lineTo(len, 0); g.stroke();
      g.restore();
    }
  } },
  floor: { scale: 3, rough: 1, paint(g, S, r) {
    g.fillStyle = '#3b2c1c'; g.fillRect(0, 0, S, S);
    blotch(g, S, 30, r, '50,80,30', 0.5, 80);
    speckle(g, S, 15000, r, (v) => (v > 0.5 ? `rgba(90,70,40,${v * 0.5})` : `rgba(20,15,8,${v * 0.6})`));
  } },
  ceil: { scale: 4, paint(g, S, r) {
    g.fillStyle = '#0d1a0e'; g.fillRect(0, 0, S, S);
    blotch(g, S, 40, r, '40,90,35', 0.55, 70);
    blotch(g, S, 10, r, '200,230,150', 0.25, 30);
  } },
});

const monalisa = makeTheme({
  id: 'monalisa', qids: ['Q12418', 'Q19675'], dark: false,
  fog: { color: 0x2a1812, near: 14, far: 60 }, lamp: [3.6, 3.2, 2.5], base: 0x3a2410,
  wall: { scale: 1.2, rough: 0.9, paint(g, S, r) {
    g.fillStyle = '#7a1e22'; g.fillRect(0, 0, S, S);
    // Damastmuster
    g.fillStyle = 'rgba(160,50,50,.45)';
    for (const [cx, cy] of [[S / 2, S / 2], [0, 0], [S, 0], [0, S], [S, S]]) {
      g.save(); g.translate(cx, cy);
      for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.ellipse(0, -S * 0.14, S * 0.06, S * 0.14, 0, 0, Math.PI * 2); g.fill(); }
      g.beginPath(); g.arc(0, 0, S * 0.04, 0, Math.PI * 2); g.fill(); g.restore();
    }
    speckle(g, S, 4000, r, (v) => `rgba(0,0,0,${v * 0.12})`);
  } },
  floor: { scale: 1.6, rough: 0.45, paint(g, S, r) {
    // Fischgrätparkett
    g.fillStyle = '#5a3a1e'; g.fillRect(0, 0, S, S);
    const L = S / 4, W = S / 16;
    for (let y = -S; y < 2 * S; y += W * 2) for (let x = -S; x < 2 * S; x += L) {
      for (const d of [1, -1]) {
        g.save(); g.translate(x + (d > 0 ? 0 : L / 2), y + (d > 0 ? 0 : W)); g.rotate(d * Math.PI / 4);
        g.fillStyle = hsl(28, 45, 26 + r() * 12); g.fillRect(0, 0, L * 0.7, W * 0.9); g.restore();
      }
    }
  } },
  ceil: { scale: 2, paint(g, S, r) {
    g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, S, S);
    g.strokeStyle = '#b89a5a'; g.lineWidth = S / 40; g.strokeRect(S * 0.08, S * 0.08, S * 0.84, S * 0.84);
    g.lineWidth = S / 120; g.strokeRect(S * 0.18, S * 0.18, S * 0.64, S * 0.64);
  } },
});

const area51 = makeTheme({
  id: 'area51', qids: ['Q177397'], flicker: 0.05,
  fog: { color: 0x181c20, near: 12, far: 50 }, lamp: [3.0, 3.4, 3.8], base: 0x1a1a1a,
  wall: { scale: 3, rough: 0.95, paint(g, S, r) {
    g.fillStyle = '#7c8080'; g.fillRect(0, 0, S, S);
    speckle(g, S, 20000, r, (v) => `rgba(${v > 0.5 ? '255,255,255' : '0,0,0'},${v * 0.08})`);
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 3; for (let i = 0; i <= 3; i++) { g.beginPath(); g.moveTo(0, i * S / 3); g.lineTo(S, i * S / 3); g.stroke(); }
    // Warnstreifen unten
    const h = S * 0.09; g.save(); g.beginPath(); g.rect(0, 0, S, h); g.clip();
    g.fillStyle = '#e3b400'; g.fillRect(0, 0, S, h); g.fillStyle = '#111';
    for (let x = -h; x < S + h; x += h) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + h / 2, h); g.lineTo(x + h, 0); g.lineTo(x + h / 2, 0); g.fill(); }
    g.restore();
  } },
  floor: { scale: 4, rough: 0.35, paint(g, S, r) {
    g.fillStyle = '#4a4f52'; g.fillRect(0, 0, S, S);
    speckle(g, S, 12000, r, (v) => `rgba(255,255,255,${v * 0.05})`);
    g.fillStyle = '#d9a800'; g.fillRect(S * 0.48, 0, S * 0.04, S);
  } },
  ceil: { scale: 1.2, rough: 0.5, metal: 0.6, paint(g, S, r) {
    g.fillStyle = '#2b2f33'; g.fillRect(0, 0, S, S);
    g.strokeStyle = '#555b60'; g.lineWidth = S / 40;
    for (let i = 0; i <= 4; i++) { const p = i * S / 4; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, S); g.moveTo(0, p); g.lineTo(S, p); g.stroke(); }
  } },
});

const museum = makeTheme({
  id: 'museum', qids: ['Q33506'],
  fog: { color: 0xd6d1c7, near: 30, far: 95 }, lamp: [3.8, 3.6, 3.2], base: 0xb8ad98,
  wall: { scale: 3, rough: 0.6, paint(g, S, r) {
    g.fillStyle = '#ece6da'; g.fillRect(0, 0, S, S);
    // Wandfelder und Sockelleiste
    g.strokeStyle = 'rgba(150,130,100,.5)'; g.lineWidth = 6;
    g.strokeRect(S * 0.08, S * 0.08, S * 0.84, S * 0.62);
    g.fillStyle = '#d8ccb4'; g.fillRect(0, S * 0.82, S, S * 0.18);
    g.fillStyle = 'rgba(120,100,70,.5)'; g.fillRect(0, S * 0.82, S, 5);
  } },
  floor: { scale: 2, rough: 0.25, paint(g, S, r) {
    // Marmor im Schachbrett, mit Adern
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = (x + y) % 2 ? '#e9e5de' : '#bdb6aa'; g.fillRect(x * S / 2, y * S / 2, S / 2, S / 2); }
    g.strokeStyle = 'rgba(90,80,70,.25)'; g.lineWidth = 1.5;
    for (let i = 0; i < 30; i++) { g.beginPath(); let x = r() * S, y = r() * S; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 120; y += (r() - 0.3) * 80; g.lineTo(x, y); } g.stroke(); }
  } },
  ceil: { scale: 3, paint(g, S, r) {
    g.fillStyle = '#f2eee6'; g.fillRect(0, 0, S, S);
    g.fillStyle = 'rgba(160,140,110,.25)'; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) g.fillRect(x * S / 3 + 16, y * S / 3 + 16, S / 3 - 32, S / 3 - 32);
  } },
});

const chess = makeTheme({
  id: 'chess', qids: ['Q718'], dark: true,
  fog: { color: 0x0c0c0c, near: 14, far: 55 }, lamp: [3.8, 3.8, 3.8], base: 0xffffff,
  wall: { scale: 4, rough: 0.5, paint(g, S, r) {
    g.fillStyle = '#141414'; g.fillRect(0, 0, S, S);
    g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 4;
    for (let i = -S; i < S * 2; i += S / 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + S, S); g.moveTo(i + S, 0); g.lineTo(i, S); g.stroke(); }
  } },
  floor: { scale: 2, rough: 0.2, paint(g, S, r) {
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = (x + y) % 2 ? '#111' : '#f0ede6'; g.fillRect(x * S / 2, y * S / 2, S / 2, S / 2); }
  } },
  ceil: { scale: 2, paint(g, S) { g.fillStyle = '#0a0a0a'; g.fillRect(0, 0, S, S); } },
});

const chernobyl = makeTheme({
  id: 'chernobyl', qids: ['Q486', 'Q215419', 'Q1050926', 'Q170456'], flicker: 0.4,
  fog: { color: 0x434a38, near: 7, far: 38 }, lamp: [2.4, 2.9, 2.2], base: 0x3a3f33,
  wall: { scale: 2.5, rough: 1, paint(g, S, r) {
    g.fillStyle = '#7f9474'; g.fillRect(0, 0, S, S);
    // abblätternde Farbe: graue Betonflecken
    for (let i = 0; i < 26; i++) {
      g.fillStyle = hsl(40, 6, 48 + r() * 12);
      g.beginPath(); let x = r() * S, y = r() * S; g.moveTo(x, y);
      for (let k = 0; k < 9; k++) g.lineTo(x + (r() - 0.5) * 120, y + (r() - 0.5) * 90);
      g.fill();
    }
    blotch(g, S, 10, r, '60,45,20', 0.3, 120);
    g.fillStyle = 'rgba(40,30,15,.35)'; for (let i = 0; i < 18; i++) g.fillRect(r() * S, 0, 2 + r() * 3, r() * S * 0.6);
    g.fillStyle = '#5b6b52'; g.fillRect(0, S * 0.78, S, S * 0.22);
  } },
  floor: { scale: 1.6, rough: 0.8, paint(g, S, r) {
    blocks(g, S, 4, 4, (v) => hsl(30, 10, 40 + v * 12), '#2c2a24', r, 0);
    blotch(g, S, 12, r, '30,25,15', 0.4, 90);
    g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 2;
    for (let i = 0; i < 8; i++) { g.beginPath(); let x = r() * S, y = r() * S; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); }
  } },
  ceil: { scale: 2.4, paint(g, S, r) {
    g.fillStyle = '#9a9a8c'; g.fillRect(0, 0, S, S);
    blotch(g, S, 14, r, '70,60,30', 0.4, 110);
  } },
});

const pyramids = makeTheme({
  id: 'pyramids', qids: ['Q37200', 'Q12508', 'Q175582'], candle: true,
  fog: { color: 0x3a2a16, near: 8, far: 40 }, lamp: [3.6, 2.3, 1.0], base: 0x6a5030,
  wall: { scale: 2.4, rough: 1, paint(g, S, r) {
    blocks(g, S, 4, 3, (v) => hsl(38, 42, 52 + v * 12), '#7a6038', r);
    // eingeritzte Zeichen
    g.strokeStyle = 'rgba(80,55,25,.55)'; g.lineWidth = 3; g.lineCap = 'round';
    for (let row = 0; row < 4; row++) for (let i = 0; i < 9; i++) {
      const x = 30 + i * (S - 60) / 9, y = row * S / 4 + 30, sz = 18; g.beginPath();
      const k = Math.floor(r() * 5);
      if (k === 0) { g.arc(x, y + sz, sz * 0.6, 0, Math.PI * 2); }
      else if (k === 1) { g.moveTo(x, y); g.lineTo(x, y + sz * 2); g.moveTo(x - sz * 0.6, y + sz * 0.6); g.lineTo(x + sz * 0.6, y + sz * 0.6); }
      else if (k === 2) { g.moveTo(x - sz * 0.7, y + sz * 2); g.lineTo(x, y); g.lineTo(x + sz * 0.7, y + sz * 2); }
      else if (k === 3) { g.ellipse(x, y + sz, sz * 0.8, sz * 0.4, 0, 0, Math.PI * 2); g.moveTo(x, y + sz - 4); g.arc(x, y + sz, 4, 0, Math.PI * 2); }
      else { g.moveTo(x - sz * 0.6, y); for (let w = 0; w < 4; w++) g.lineTo(x - sz * 0.6 + w * sz * 0.4, y + (w % 2 ? sz * 0.5 : 0)); }
      g.stroke();
    }
    speckle(g, S, 10000, r, (v) => `rgba(60,40,15,${v * 0.15})`);
  } },
  floor: { scale: 3, rough: 1, paint(g, S, r) {
    g.fillStyle = '#b89462'; g.fillRect(0, 0, S, S);
    speckle(g, S, 30000, r, (v) => (v > 0.5 ? `rgba(230,200,150,${v * 0.3})` : `rgba(90,65,30,${v * 0.3})`));
    blotch(g, S, 8, r, '120,90,50', 0.25, 140);
  } },
  ceil: { scale: 2.4, paint(g, S, r) { blocks(g, S, 3, 2, (v) => hsl(36, 30, 32 + v * 8), '#3a2c18', r); } },
});

// Grüne Zeichen für den Matrix-Regen
const GLYPHS = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉ0123456789';
const matrix = makeTheme({
  id: 'matrix', qids: ['Q83495', 'Q13014087'], dark: true, scroll: -0.06,
  fog: { color: 0x000802, near: 10, far: 45 }, lamp: [0.6, 3.6, 1.0], base: 0x00ff55,
  wall: { scale: 3, rough: 0.6, glow: 1.4, paint(g, S, r) {
    g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
    const cols = 24, cw = S / cols; g.font = `bold ${cw * 0.9}px monospace`; g.textAlign = 'center';
    for (let c = 0; c < cols; c++) {
      const head = r() * S, len = 6 + r() * 16;
      for (let k = 0; k < len; k++) {
        const y = (head - k * cw + S) % S;
        g.fillStyle = k === 0 ? 'rgba(210,255,220,.95)' : `rgba(0,${180 + r() * 75},60,${0.9 - k / len})`;
        g.fillText(GLYPHS[Math.floor(r() * GLYPHS.length)], c * cw + cw / 2, y);
      }
    }
  } },
  floor: { scale: 2, rough: 0.15, metal: 0.4, paint(g, S) {
    g.fillStyle = '#020403'; g.fillRect(0, 0, S, S);
    g.strokeStyle = 'rgba(0,255,90,.35)'; g.lineWidth = 3; g.strokeRect(1, 1, S - 2, S - 2);
  } },
  ceil: { scale: 2, paint(g, S) { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); } },
});

const sun = makeTheme({
  id: 'sun', qids: ['Q525'], drift: 0.03,
  fog: { color: 0xc2551a, near: 10, far: 55 }, lamp: [6, 4.6, 2.2], base: 0xffb040,
  wall: { scale: 4, rough: 1, glow: 0.9, paint(g, S, r) {
    g.fillStyle = '#e46a12'; g.fillRect(0, 0, S, S);
    blotch(g, S, 70, r, '255,200,60', 0.35, 90);
    blotch(g, S, 40, r, '160,40,0', 0.35, 70);
    blotch(g, S, 25, r, '255,250,200', 0.3, 30);
  } },
  floor: { scale: 4, rough: 0.9, glow: 0.4, paint(g, S, r) {
    // Granulation: helle Zellen mit dunklen Rändern
    g.fillStyle = '#a8360a'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 420; i++) {
      const x = r() * S, y = r() * S, rad = 18 + r() * 26;
      const grd = g.createRadialGradient(x, y, 0, x, y, rad);
      grd.addColorStop(0, 'rgba(255,214,110,.9)'); grd.addColorStop(0.7, 'rgba(240,120,30,.6)'); grd.addColorStop(1, 'rgba(160,50,10,0)');
      g.fillStyle = grd; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  } },
  ceil: { scale: 4, glow: 1.2, paint(g, S, r) {
    g.fillStyle = '#ffb030'; g.fillRect(0, 0, S, S);
    blotch(g, S, 40, r, '255,255,220', 0.4, 90);
  } },
});

export const THEMES = [backrooms, hogwarts, minecraft, rainforest, monalisa, area51, museum, chess, chernobyl, pyramids, matrix, sun];

export function themeFor(article) {
  if (!article || !article.qid) return null;
  return THEMES.find((th) => th.qids.includes(article.qid)) || null;
}

// UVs nach Welt-Koordinaten, damit Muster auf jeder Wandlänge gleich groß sind
export function worldUV(geometry, scale) {
  const pos = geometry.attributes.position, nor = geometry.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
    let u, v;
    if (ny > nx && ny > nz) { u = x; v = z; } else if (nx > nz) { u = z; v = y; } else { u = x; v = y; }
    uv[i * 2] = u * scale; uv[i * 2 + 1] = v * scale;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
