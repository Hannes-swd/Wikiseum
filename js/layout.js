import { t as tr } from './i18n.js';
// Grundriss eines Museumsflügels (ein Artikel = ein Flügel).
// Alles hängt nur vom Seed + Artikel ab => jedes Mal derselbe Grundriss.
import { makeRng } from './rng.js';

export const CELL = 12; // Kantenlänge einer Rasterzelle in Metern
export const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

const MAX_LINKS_TOTAL = 2500;
const LINKS_PER_GALLERY = 16;

function chunkText(paragraphs, maxLen = 650) {
  const chunks = [];
  let cur = '';
  const pushCur = () => { if (cur.trim()) chunks.push(cur.trim()); cur = ''; };
  for (const p of paragraphs) {
    if (p.length > maxLen) {
      pushCur();
      const sentences = p.match(/[^.!?]+[.!?]+["“”»«)]*\s*|[^.!?]+$/g) || [p];
      for (const s of sentences) {
        if ((cur + s).length > maxLen) pushCur();
        cur += s;
      }
      pushCur();
    } else {
      if ((cur + '\n\n' + p).length > maxLen) pushCur();
      cur += (cur ? '\n\n' : '') + p;
    }
  }
  pushCur();
  return chunks;
}

export function buildLayout(article, seed) {
  const rng = makeRng(`${seed}|${article.lang}|${article.title}`);
  const rooms = [];
  const owner = new Map(); // "x,z" -> roomId
  const doors = []; // {a, b, from:[x,z], to:[x,z]}
  const doorSet = new Set();
  const key = (x, z) => x + ',' + z;
  const isFree = (x, z) => !owner.has(key(x, z));

  function addRoom(kind, name, section, color) {
    const r = { id: rooms.length, kind, name, section, color, cells: [], exhibits: [], entryDir: null, parent: null };
    rooms.push(r);
    return r;
  }
  function claim(room, x, z) {
    owner.set(key(x, z), room.id);
    room.cells.push([x, z]);
  }
  function addDoor(a, b, from, to) {
    const k = a < b ? a + '|' + b : b + '|' + a;
    const ek = [from, to].map((c) => c.join(',')).sort().join('/');
    if (doorSet.has(ek)) return;
    doorSet.add(ek);
    doorSet.add(k);
    doors.push({ a, b, from, to });
  }
  function freeNeighbors(room) {
    const out = [];
    for (const [x, z] of room.cells) {
      for (const d of DIRS) {
        const nx = x + d[0], nz = z + d[1];
        if (isFree(nx, nz)) out.push({ from: [x, z], to: [nx, nz], dir: d });
      }
    }
    return out;
  }

  function attach(parentRoom, room, nCells, straight) {
    let base = parentRoom;
    let opts = freeNeighbors(base);
    if (!opts.length) {
      // Elternraum eingeschlossen: an einen anderen Raum mit Platz anbauen (neueste zuerst).
      for (let i = rooms.length - 1; i >= 0 && !opts.length; i--) {
        if (rooms[i] === room || !rooms[i].cells.length) continue;
        base = rooms[i];
        opts = freeNeighbors(base);
      }
    }
    if (!opts.length) return false;
    const o = opts[Math.floor(rng.next() * opts.length)];
    claim(room, o.to[0], o.to[1]);
    room.entryDir = o.dir;
    room.parent = base.id;
    addDoor(base.id, room.id, o.from, o.to);
    let last = o.to;
    for (let i = 1; i < nCells; i++) {
      let cand = null;
      if (straight) {
        const nx = last[0] + o.dir[0], nz = last[1] + o.dir[1];
        if (isFree(nx, nz)) cand = [nx, nz];
      } else {
        const f = freeNeighbors(room);
        if (f.length) cand = f[Math.floor(rng.next() * f.length)].to;
      }
      if (!cand) break;
      claim(room, cand[0], cand[1]);
      last = cand;
    }
    return true;
  }

  const hue0 = rng.next();
  const colorFor = (h, s = 0.35, l = 0.82) => ({ h: (h % 1 + 1) % 1, s, l });

  // --- Eingangshalle (2x2) ---
  const lead = article.sections[0];
  const hall = addRoom('hall', tr('hall'), lead, colorFor(hue0, 0.25, 0.86));
  [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([x, z]) => claim(hall, x, z));
  hall.entryDir = [0, -1];

  // --- Abschnittsräume ---
  const roomOfSection = new Map([[lead, hall]]);
  const branchHue = new Map();
  for (const s of article.sections.slice(1)) {
    const parentRoom = roomOfSection.get(s.parent) || hall;
    // Größe nach Inhalt: eine Zelle bietet ca. 7 Wandplätze
    const chars = s.paragraphs.join(' ').length;
    const items = Math.ceil(chars / 650) + s.images.length + Math.min(s.links.length, 6);
    const nCells = Math.max(1, Math.min(4, Math.ceil(items / 6.5)));

    let hue;
    if (s.level === 2) { hue = hue0 + rng.next(); branchHue.set(s, hue); }
    else hue = (branchHue.get(s.parent) ?? hue0) + (rng.next() - 0.5) * 0.08;

    let from = parentRoom;
    // Manchmal führt ein Gang zum Raum.
    if (s.level === 2 && rng.chance(0.35)) {
      const gang = addRoom('corridor', tr('corridor'), null, colorFor(hue, 0.12, 0.7));
      if (attach(from, gang, rng.int(1, 3), true)) from = gang;
    }
    const name = s.level === 3 && s.parent ? `${s.parent.title} › ${s.title}` : s.title;
    const room = addRoom('room', name, s, colorFor(hue, s.level === 2 ? 0.38 : 0.3, s.level === 2 ? 0.8 : 0.84));
    if (attach(from, room, nCells, false)) roomOfSection.set(s, room);
  }

  // --- Inhalte (Exponate) planen ---
  let linkBudget = MAX_LINKS_TOTAL;
  const overflowLinks = [];
  for (const room of rooms) {
    const s = room.section;
    if (!s) continue;
    const n = room.cells.length;
    const texts = chunkText(s.paragraphs).slice(0, room.kind === 'hall' ? 8 : n * 4);
    const images = s.images.slice(0, n * 4);
    const ex = [];
    if (room.kind === 'hall' && s.facts.length) ex.push({ type: 'facts', title: tr('facts'), facts: s.facts });
    // Abschnitt nur mit Unterabschnitten: Wegweiser-Tafel
    if (!texts.length && room.kind !== 'hall') {
      const kids = article.sections.filter((c) => c.parent === s).map((c) => '• ' + c.title);
      if (kids.length) ex.push({ type: 'text', title: s.title, part: 1, parts: 1, text: 'In diesem Bereich des Museums:\n\n' + kids.join('\n'), section: s });
    }
    const total = Math.max(texts.length, images.length);
    for (let i = 0; i < total; i++) {
      if (texts[i]) ex.push({ type: 'text', title: s === lead ? article.displayTitle : s.title, part: i + 1, parts: texts.length, text: texts[i], section: s });
      if (images[i]) ex.push({ type: 'image', img: images[i], section: s });
    }
    const maxLinks = room.kind === 'hall' ? 6 : Math.max(2, n * 2);
    const links = s.links.slice(0, Math.min(maxLinks, linkBudget));
    linkBudget -= links.length;
    for (const l of links) ex.push({ type: 'link', title: l });
    for (const l of s.links.slice(links.length)) overflowLinks.push(l);
    room.exhibits = ex;
  }

  // --- Gänge mit Türen säumen ---
  let extra = overflowLinks.slice(0, Math.max(0, linkBudget));
  for (const room of rooms) {
    if (room.kind !== 'corridor' || !extra.length) continue;
    const take = extra.splice(0, room.cells.length * 4);
    room.exhibits = take.map((t) => ({ type: 'link', title: t }));
  }

  // --- Verbindungsgalerien für alle übrigen Links ---
  for (let i = 0; i < extra.length; i += LINKS_PER_GALLERY) {
    const batch = extra.slice(i, i + LINKS_PER_GALLERY);
    const candidates = rooms.filter((r) => r.kind !== 'gallery');
    const base = candidates[Math.floor(rng.next() * candidates.length)];
    const g = addRoom('gallery', tr('gallery', { n: Math.floor(i / LINKS_PER_GALLERY) + 1 }), null, colorFor(hue0 + 0.5, 0.2, 0.62));
    if (!attach(base, g, 3, rng.chance(0.5))) { rooms.pop(); break; }
    g.exhibits = batch.map((t) => ({ type: 'link', title: t }));
  }

  // --- Zusätzliche Durchgänge => Rundwege statt Sackgassen ---
  for (const [k, id] of owner) {
    const [x, z] = k.split(',').map(Number);
    for (const d of [[1, 0], [0, 1]]) {
      const nid = owner.get(key(x + d[0], z + d[1]));
      if (nid === undefined || nid === id) continue;
      const pk = id < nid ? id + '|' + nid : nid + '|' + id;
      if (doorSet.has(pk)) continue;
      if (rng.chance(0.18)) addDoor(id, nid, [x, z], [x + d[0], z + d[1]]);
    }
  }

  return { rooms, owner, doors, cell: CELL, rng };
}
