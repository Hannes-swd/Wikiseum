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

export const THEMES = [backrooms];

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
