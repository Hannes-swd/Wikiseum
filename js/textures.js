import {mask, shuffle} from './mystery.js';
// Prozedurale Canvas-Texturen im cleanen, modernen Stil.
import * as THREE from 'three';
import { t as tr } from './i18n.js';

export const SANS = '"Inter", "Segoe UI", system-ui, sans-serif';

function canvasTex(canvas, renderer) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  if (renderer) t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}

export function wrapLines(ctx, text, maxWidth) {
  const out = [];
  for (const para of String(text).split('\n')) {
    if (!para.trim()) { out.push(''); continue; }
    const words = para.split(/\s+/);
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxWidth && line) { out.push(line); line = w; } else line = test;
    }
    if (line) out.push(line);
  }
  return out;
}

function spaced(g, text, x, y, spacing) {
  // Text mit Buchstabenabstand (für kleine Großbuchstaben-Labels)
  if ('letterSpacing' in g) { g.letterSpacing = spacing + 'px'; g.fillText(text, x, y); g.letterSpacing = '0px'; return; }
  g.fillText(text, x, y);
}

// ---------- Böden ----------
const floorCache = {};
export function floorTexture(kind, renderer) {
  if (floorCache[kind]) return floorCache[kind];
  const S = 1024;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  let seed = 1234 + kind.length * 77;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const base = { concrete: 214, stone: 170, dark: 34 }[kind];
  g.fillStyle = `rgb(${base},${base},${base})`;
  g.fillRect(0, 0, S, S);
  // weiche Wolken
  for (let i = 0; i < 260; i++) {
    const x = r() * S, y = r() * S, rad = 40 + r() * 160;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    const v = r() > 0.5 ? 255 : 0;
    grd.addColorStop(0, `rgba(${v},${v},${v},${kind === 'dark' ? 0.015 : 0.02})`);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // Fugen (große Platten)
  g.strokeStyle = kind === 'dark' ? 'rgba(0,0,0,0.6)' : 'rgba(0,0,0,0.10)';
  g.lineWidth = 2;
  g.strokeRect(1, 1, S - 2, S - 2);
  if (kind === 'stone') { g.beginPath(); g.moveTo(S / 2, 0); g.lineTo(S / 2, S); g.stroke(); }
  const t = canvasTex(c, renderer);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  floorCache[kind] = t;
  return t;
}

// ---------- Weicher Lichtkegel (radialer Verlauf) ----------
let glowTex = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, S, S);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}

// ---------- Texttafel ----------
// Repaint only the masked heading, preserving the rest of the canvas.
function animatedHeading(texture, g, draw) {
  let letters = '';
  texture.userData.shuffle = () => {
    letters = shuffle(letters);
    g.save();
    draw(letters);
    g.restore();
    texture.needsUpdate = true;
  };
  texture.userData.shuffle();
  return texture;
}

export function panelTexture({ kicker, title, sub, body, facts, accent }, renderer) {
  const W = 768, H = 1056, P = 56;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#fbfbfa'; g.fillRect(0, 0, W, H);
  g.fillStyle = accent; g.fillRect(P, P, 56, 6);
  g.fillStyle = accent;
  g.font = `600 19px ${SANS}`;
  spaced(g, (kicker || '').toUpperCase().slice(0, 48), P, P + 44, 3);
  g.fillStyle = '#111';
  g.font = `800 46px ${SANS}`;
  const tl = wrapLines(g, title.replaceAll(mask,"MMMMMMMM"), W - P * 2).slice(0, 3);
  let y = P + 104;
  tl.forEach((l) => { g.fillText(l, P, y); y += 54; });
  if (sub) { g.fillStyle = '#8a8a8a'; g.font = `500 20px ${SANS}`; g.fillText(sub, P, y); y += 20; }
  y += 30;
  g.fillStyle = '#e6e6e3'; g.fillRect(P, y - 18, W - P * 2, 2);
  y += 22;
  const bottom = H - 90;
  let cut = false;
  if (facts) {
    for (const [k, v] of facts) {
      if (y > bottom) { cut = true; break; }
      g.fillStyle = '#8a8a8a'; g.font = `600 19px ${SANS}`;
      g.fillText(k.slice(0, 34), P, y);
      g.fillStyle = '#1a1a1a'; g.font = `400 24px ${SANS}`;
      const vl = wrapLines(g, v, W - P * 2).slice(0, 2);
      vl.forEach((l, i) => g.fillText(l, P, y + 30 + i * 30));
      y += 30 + vl.length * 30 + 20;
    }
  } else {
    g.fillStyle = '#2b2b2b';
    g.font = `400 26px ${SANS}`;
    for (const l of wrapLines(g, body, W - P * 2)) {
      if (y > bottom) { cut = true; break; }
      if (l) g.fillText(l, P, y);
      y += l ? 39 : 18;
    }
    if (cut) {
      const grd = g.createLinearGradient(0, bottom - 120, 0, bottom + 10);
      grd.addColorStop(0, 'rgba(251,251,250,0)'); grd.addColorStop(1, 'rgba(251,251,250,1)');
      g.fillStyle = grd; g.fillRect(0, bottom - 120, W, 140);
    }
  }
  g.fillStyle = accent;
  g.font = `600 21px ${SANS}`;
  g.fillText(cut ? tr('readMore') : tr('open'), P, H - P);
  const tex = canvasTex(c, renderer);
  if (!title.includes(mask) && !kicker?.includes(mask)) return tex;
  return animatedHeading(tex, g, letters => {
    g.fillStyle = '#fbfbfa';
    g.fillRect(0, P+12, W, 54+54*tl.length);
    g.fillStyle = accent;
    g.font = `600 19px ${SANS}`;
    spaced(g, kicker.toUpperCase().replaceAll(mask,letters), P, P+44, 3);
    g.fillStyle = '#111';
    g.font = `800 46px ${SANS}`;
    tl.forEach((line,i)=>g.fillText(line.replaceAll('MMMMMMMM',letters), P, P+104+i*54));
  });
}

// ---------- Transparente Beschriftung (Raumtitel, Schilder, Portal-Titel) ----------
// Die Rätselschilder verwenden nur Zufallszeichen, unabhängig vom Titel.
export function mysteryLabel(kicker, dark, renderer, center = false) {
  const canvas = document.createElement('canvas');
  canvas.width = center ? 512 : 768;
  canvas.height = center ? 363 : 226;
  const g = canvas.getContext('2d');
  const texture = canvasTex(canvas, renderer);
  if (center) {
    g.fillStyle = '#f7f7f5';
    g.fillRect(0, 0, canvas.width, canvas.height);
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `600 ${center ? 20 : 28}px ${SANS}`;
  g.fillStyle = dark ? '#b0b0b5' : '#6a6a70';
  spaced(g, kicker.toUpperCase(), canvas.width / 2, center ? 123 : 55, 3);
  g.font = center ? 'bold 82px Consolas, monospace' : 'bold 76px Consolas, monospace';
  g.fillStyle = dark ? '#ffffff' : '#141414';
  let letters = '';
  texture.userData.shuffle = () => {
    letters = shuffle(letters);
    if (center) {
      g.fillStyle = '#f7f7f5';
      g.fillRect(0, 149, 512, 122);
      g.fillStyle = '#141414';
    } else {
      g.clearRect(0, 90, 768, 136);
    }
    g.fillText(letters, canvas.width / 2, center ? 209 : 148);
    texture.needsUpdate = true;
  };
  texture.userData.shuffle();
  return texture;
}

export function labelTexture(text, { kicker = '', color = '#111', kickerColor = '#6a6a70', w = 1024, h = 160, size = 64, weight = 800, align = 'center', arrow = '', bg = null, pad = 40 } = {}, renderer) {
  // Text passt immer vollständig: erst verkleinern, dann umbrechen (max. 3 Zeilen), dann weiter verkleinern.
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.textAlign = align;
  g.textBaseline = 'middle';
  const x = align === 'center' ? w / 2 : pad;
  const maxW = w - pad * 2;
  const kSize = kicker ? Math.round(size * 0.4) : 0;
  const kGap = kicker ? kSize * 1.1 : 0;
  const full = (arrow ? `${arrow}  ${text}` : text).replaceAll(mask,'MMMMMMMM');
  const availH = h - pad * 0.6 - kSize - kGap;
  let fs = size, lines = [full];
  const fits = () => lines.every((l) => g.measureText(l).width <= maxW) && lines.length * fs * 1.12 <= availH;
  for (;;) {
    g.font = `${weight} ${fs}px ${SANS}`;
    lines = [full];
    if (g.measureText(full).width > maxW && fs <= size * 0.8) lines = wrapLines(g, full, maxW);
    if (lines.length <= 3 && fits()) break;
    if (fs <= 12) break;
    fs -= 2;
  }
  const lh = fs * 1.12;
  const blockH = kSize + kGap + lines.length * lh;
  function paint(letters) {
    let y = (h - blockH) / 2;
    if (kicker) {
      g.fillStyle = kickerColor;
      g.font = `600 ${kSize}px ${SANS}`;
      spaced(g, kicker.toUpperCase().replaceAll(mask,letters), x, y + kSize / 2, 3);
      y += kSize + kGap;
    }
    g.fillStyle = color;
    g.font = `${weight} ${fs}px ${SANS}`;
    lines.forEach((l, i) => g.fillText(l.replaceAll('MMMMMMMM',letters), x, y + lh * (i + 0.5)));
  }
  if (text.includes(mask) || kicker.includes(mask)) {
    return animatedHeading(canvasTex(c,renderer), g, letters => {
      g.clearRect(0,0,w,h);
      paint(letters);
    });
  }
  paint('MMMMMMMM');
  return canvasTex(c, renderer);
}

// ---------- Bildlegende ----------
export function captionTexture(text, renderer) {
  const W = 640, H = 200;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#fbfbfa'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#1a1a1a';
  g.font = `400 24px ${SANS}`;
  const lines = wrapLines(g, text || tr('untitled'), W - 48);
  lines.slice(0, 5).forEach((l, i) => g.fillText(i === 4 && lines.length > 5 ? l + ' …' : l, 24, 42 + i * 32));
  return canvasTex(c, renderer);
}
