// Bilder für das Museum laden: erkennt Transparenz und spielt animierte GIFs ab.
import * as THREE from 'three';

const MAX_FRAMES = 150;           // mehr Einzelbilder werden ausgelassen (gleichmäßig ausgedünnt)
const MAX_FRAME_PIXELS = 600 * 600;

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => resolve(img));
    img.onerror = reject;
    img.src = url;
  });
}

// Kleine Stichprobe: Wie viel ist durchsichtig, und ist das Sichtbare eher hell oder dunkel?
function analyse(source, w, h) {
  const S = 48;
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(source, 0, 0, w, h, 0, 0, S, S);
  let clear = 0, lum = 0, n = 0;
  try {
    const d = ctx.getImageData(0, 0, S, S).data;
    for (let i = 0; i < d.length; i += 4) {
      const a = d[i + 3];
      if (a < 235) clear++;
      if (a > 40) { lum += (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; n++; }
    }
  } catch { return { transparent: false, lum: 0.5 }; }
  return { transparent: clear / (S * S) > 0.01, lum: n ? lum / n : 0.5 };
}

const mayHaveAlpha = (url) => /\.(png|gif|webp|svg)(\.png)?($|\?)/i.test(url) || /\.svg\//i.test(url);

async function loadGif(url) {
  if (!('ImageDecoder' in window)) return null;
  const res = await fetch(url, { mode: 'cors' });
  if (!res.ok) return null;
  const decoder = new ImageDecoder({ data: res.body, type: 'image/gif' });
  await decoder.tracks.ready;
  const track = decoder.tracks.selectedTrack;
  await decoder.completed.catch(() => {});
  const count = track?.frameCount || 1;
  if (count < 2) { decoder.close(); return null; }
  const first = (await decoder.decode({ frameIndex: 0 })).image;
  const w = first.displayWidth, h = first.displayHeight;
  first.close();
  if (w * h > MAX_FRAME_PIXELS * 4) { decoder.close(); return null; }
  const step = Math.max(1, Math.ceil(count / MAX_FRAMES));
  const frames = [];
  for (let i = 0; i < count; i += step) {
    const { image } = await decoder.decode({ frameIndex: i });
    // Dauer der ausgelassenen Bilder mitzählen, damit das Tempo stimmt
    const dur = Math.max(20, ((image.duration || 100000) / 1000) * step);
    frames.push({ bmp: await createImageBitmap(image), dur });
    image.close();
  }
  decoder.close();
  return { frames, w, h };
}

/**
 * Lädt ein Bild als Textur.
 * Ergebnis: { tex, transparent, lum, w, h, animated, update(dtSeconds), dispose() }
 */
export async function loadMedia(url, renderer) {
  const isGif = /\.gif($|\?)/i.test(url);
  let gif = null;
  if (isGif) { try { gif = await loadGif(url); } catch { gif = null; } }

  if (gif) {
    const canvas = document.createElement('canvas');
    canvas.width = gif.w; canvas.height = gif.h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(gif.frames[0].bmp, 0, 0);
    const info = analyse(canvas, gif.w, gif.h);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    let i = 0, acc = 0;
    return {
      tex, ...info, w: gif.w, h: gif.h, animated: true,
      update(dt) {
        acc += dt * 1000;
        let changed = false;
        while (acc >= gif.frames[i].dur) { acc -= gif.frames[i].dur; i = (i + 1) % gif.frames.length; changed = true; }
        if (changed) {
          ctx.clearRect(0, 0, gif.w, gif.h);
          ctx.drawImage(gif.frames[i].bmp, 0, 0);
          tex.needsUpdate = true;
        }
      },
      dispose() { tex.dispose(); for (const f of gif.frames) f.bmp.close(); },
    };
  }

  const img = await loadImage(url);
  const w = img.naturalWidth, h = img.naturalHeight;
  const info = mayHaveAlpha(url) ? analyse(img, w, h) : { transparent: false, lum: 0.5 };
  const tex = new THREE.Texture(img);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  tex.needsUpdate = true;
  return { tex, ...info, w, h, animated: false, update() {}, dispose() { tex.dispose(); } };
}

// Material für ein Bild: echte Transparenz, wenn das Bild welche hat
export function mediaMaterial(media, extra = {}) {
  return new THREE.MeshBasicMaterial({
    map: media.tex, toneMapped: false,
    transparent: media.transparent, alphaTest: media.transparent ? 0.01 : 0,
    depthWrite: !media.transparent,
    ...extra,
  });
}
