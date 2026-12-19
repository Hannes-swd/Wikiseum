// Einrichtung der Säle: Pflanzen, Lounge-Ecken, Vitrinen, Absperrkordeln, Skulpturen,
// Säulen, Oberlichter und Fenster mit Tiefenwirkung. Alles prozedural, ohne Modelle.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// ---------- Fenster: echtes Landschaftsfoto in der Tiefe hinter der Scheibe ----------
// Das Foto liegt wie eine ferne Landschaft 45 m hinter dem Fenster. Wer sich bewegt,
// sieht durch die Öffnung einen anderen Ausschnitt, wie bei einem echten Fenster.
const winVert = /* glsl */`
varying vec3 vPos; varying vec3 vCam;
void main() {
  vPos = position;
  vCam = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const winFrag = /* glsl */`
uniform sampler2D uTex; uniform float uHas; uniform float uAsp; uniform float uOff; uniform float uY;
varying vec3 vPos; varying vec3 vCam;
void main() {
  vec3 dir = normalize(vPos - vCam);
  const float D = 45.0;
  vec2 p = vPos.xy + dir.xy * (D / max(-dir.z, 0.05));
  float W = 105.0, H = W / uAsp;
  vec2 uv = vec2((p.x + uOff) / W + 0.5, (p.y + uY - 9.0) / H + 0.5);
  vec3 sky = mix(vec3(0.82, 0.86, 0.9), vec3(0.55, 0.68, 0.85), clamp(dir.y * 2.0 + 0.3, 0.0, 1.0));
  vec3 col = sky;
  if (uHas > 0.5) {
    // Ränder des Fotos nicht verzerren: oben in den (unscharfen) Himmel des Fotos übergehen,
    // unten in den unscharfen Vordergrund, seitlich gespiegelt weiterführen
    vec2 cuv = vec2(uv.x, clamp(uv.y, 0.01, 0.99));
    vec3 photo = texture2D(uTex, cuv).rgb;
    vec3 topC = texture2D(uTex, vec2(uv.x, 0.97), 7.0).rgb;
    vec3 botC = texture2D(uTex, vec2(uv.x, 0.03), 7.0).rgb;
    vec3 topSky = mix(topC, topC * vec3(0.85, 0.92, 1.05), clamp((uv.y - 1.0) * 1.5, 0.0, 1.0));
    col = mix(photo, topSky, smoothstep(0.93, 1.02, uv.y));
    // Blick nach unten: Gelände vor dem Gebäude (Boden 2 m unter dem Saal). Der Boden zeigt
    // den unteren Rand des Fotos perspektivisch, damit Wiese oder Schnee bis ans Haus reichen.
    float yW = uY + vPos.y;
    if (dir.y < 0.0) {
      float t = (yW + 2.0) / -dir.y;
      float dz = -dir.z * t;
      if (dz < D) {
        float gx = vPos.x + dir.x * t;
        float v0 = (-2.0 - 9.0) / H + 0.5;
        vec2 guv = vec2((gx * D / max(dz, 6.0) + uOff) / W + 0.5, max(v0 * dz / D, 0.01));
        col = texture2D(uTex, guv).rgb;
      }
    }
  }
  // ganz leichte Spiegelung der Scheibe
  col = mix(col, vec3(1.0), 0.04 + 0.06 * pow(1.0 - abs(dir.z), 3.0));
  gl_FragColor = vec4(col * 1.04, 1.0);
  #include <colorspace_fragment>
}`;

// Bekannte Südtiroler Berge, Fotos aus Wikimedia Commons (frei lizenziert)
const MOUNTAINS = [
  'Drei Zinnen Tre Cime di Lavaredo Dolomites.jpg', 'Drei Zinnen 1.jpg',
  'Langkofel group from the Sella pass 2016.jpg', 'Langkofel Group from Sellajoch.jpg', 'Panoramica sassolungo 2012.jpg',
  'Schlern aus Tisens Kastelruth.jpg', 'Seceda Gherdeina.JPG', 'Odles as seen from Seceda.JPG', 'Val Gardena Cisles.JPG',
  'Sella group with Piz Boè.jpg', 'Sella group with Piz Miara Piz Gralba Piz Selva.jpg',
  'Peitlerkofel vom furkelpass.jpg', 'Plattkofel from West in winter 2013.jpg',
];
let photoList = null;
async function windowPhotos() {
  if (photoList) return photoList;
  photoList = (async () => {
    try {
      const k = 'wikiseum:winphotos:v2';
      const c = JSON.parse(localStorage.getItem(k) || 'null');
      if (c && c.t > Date.now() - 7 * 864e5 && c.list.length) return c.list;
      const u = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=size|url&iiurlwidth=3200&titles='
        + encodeURIComponent(MOUNTAINS.map((t) => 'File:' + t).join('|'));
      const d = await (await fetch(u)).json();
      const byTitle = new Map(Object.values(d.query?.pages || {}).filter((p) => p.imageinfo).map((p) => [p.title.slice(5), p.imageinfo[0]]));
      const list = MOUNTAINS.map((t) => byTitle.get(t) || byTitle.get(t.replace(/_/g, ' '))).filter(Boolean)
        .map((i) => ({ url: i.thumburl, asp: i.width / i.height }));
      localStorage.removeItem('wikiseum:winphotos:v1');
      localStorage.setItem(k, JSON.stringify({ t: Date.now(), list }));
      return list;
    } catch { return []; }
  })();
  return photoList;
}

// ---------- Blattform: spitzes Oval, leicht gebogen, Mittelrippe gefaltet ----------
function leafGeometry() {
  const g = new THREE.PlaneGeometry(1, 1, 4, 8);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5, t = p.getY(i) + 0.5;
    const w = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.75) * 0.5;
    const x = (u - 0.5) * 2 * w;
    p.setXYZ(i, x, t, -0.28 * t * t + Math.abs(x) * 0.35);
  }
  g.computeVertexNormals();
  return g;
}

export function createFurnisher({ group, colliders, interactives, disposables, rng, timeU }) {
  const mat = (m) => (disposables.push(m), m);
  const geo = (g) => (disposables.push(g), g);
  const R = (a, b) => a + rng.next() * (b - a);
  const spinning = [];
  const M = {
    white: mat(new THREE.MeshStandardMaterial({ color: 0xf3f2ef, roughness: 0.55 })),
    gloss: mat(new THREE.MeshStandardMaterial({ color: 0xf6f6f4, roughness: 0.18, metalness: 0.05 })),
    black: mat(new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: 0.45, metalness: 0.3 })),
    brass: mat(new THREE.MeshStandardMaterial({ color: 0xc9a253, roughness: 0.28, metalness: 0.9 })),
    velvet: mat(new THREE.MeshStandardMaterial({ color: 0x7a1d24, roughness: 0.85 })),
    glass: mat(new THREE.MeshStandardMaterial({ color: 0xe8f1f2, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false })),
    marble: mat(new THREE.MeshStandardMaterial({ color: 0xeeece8, roughness: 0.2 })),
    soil: mat(new THREE.MeshStandardMaterial({ color: 0x3a2c22, roughness: 1 })),
    bark: mat(new THREE.MeshStandardMaterial({ color: 0x5b4636, roughness: 0.9 })),
    stem: mat(new THREE.MeshStandardMaterial({ color: 0x4f6b35, roughness: 0.8 })),
    leaf: mat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide })),
    skyGlass: mat(new THREE.MeshBasicMaterial({ color: new THREE.Color(1.18, 1.22, 1.3) })),
  };
  const POTS = [0xf1efea, 0x2a2a2c, 0xb5654a, 0xcfc8bb];
  const leafGeo = geo(leafGeometry());
  const potGeo = geo(new THREE.LatheGeometry([
    new THREE.Vector2(0, 0), new THREE.Vector2(0.24, 0), new THREE.Vector2(0.3, 0.06),
    new THREE.Vector2(0.36, 0.5), new THREE.Vector2(0.38, 0.56), new THREE.Vector2(0.34, 0.56), new THREE.Vector2(0.33, 0.5),
  ], 32));
  const potMats = POTS.map((c) => mat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 })));

  const add = (mesh, x, y, z, parent = group) => { mesh.position.set(x, y, z); parent.add(mesh); return mesh; };
  const block = (x, z, hw, hd) => colliders.push({ minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd });
  const rot = (x, z, a) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];

  // ---------- Pflanzen ----------
  function plant(x, z, kind = rng.chance(0.5) ? 'tree' : 'bush') {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = R(0, Math.PI * 2);
    const s = kind === 'tree' ? 1 : 1.15;
    if (kind !== 'tree') g.scale.setScalar(1.25);
    const pot = new THREE.Mesh(potGeo, potMats[rng.int(0, potMats.length - 1)]);
    pot.scale.setScalar(s);
    g.add(pot);
    const soil = new THREE.Mesh(geo(new THREE.CircleGeometry(0.33 * s, 24)), M.soil);
    soil.rotation.x = -Math.PI / 2; soil.position.y = 0.52 * s;
    g.add(soil);
    const dummy = new THREE.Object3D();
    const leaves = [];
    const green = () => new THREE.Color().setHSL(R(0.25, 0.33), R(0.35, 0.55), R(0.2, 0.34));
    if (kind === 'tree') {
      // Stamm mit dichter, runder Krone aus vielen breiten Blättern (Ficus)
      const H = R(1.7, 2.2);
      const trunk = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.035, 0.05, H - 0.3, 8)), M.bark);
      trunk.position.y = 0.5 + (H - 0.3) / 2;
      g.add(trunk);
      const n = 260;
      for (let i = 0; i < n; i++) {
        const a = R(0, Math.PI * 2), u = Math.acos(R(-0.6, 1));
        const r = R(0.25, 0.62);
        const px = Math.sin(u) * Math.cos(a) * r, pz = Math.sin(u) * Math.sin(a) * r, py = H - 0.2 + Math.cos(u) * r * 0.85;
        dummy.position.set(px, py, pz);
        dummy.rotation.set(R(0.5, 1.5), Math.atan2(px, pz) + R(-0.5, 0.5), R(-0.4, 0.4), 'YXZ');
        dummy.scale.setScalar(R(0.17, 0.26));
        dummy.updateMatrix();
        leaves.push([dummy.matrix.clone(), green()]);
      }
    } else {
      // Busch mit großen Blättern an geschwungenen Stielen (Monstera-Art)
      const n = rng.int(24, 30);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + R(-0.25, 0.25);
        const r = R(0.2, 0.78), hgt = R(0.8, 1.85) - r * 0.35;
        const tip = new THREE.Vector3(Math.cos(a) * r, hgt, Math.sin(a) * r);
        const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(Math.cos(a) * 0.05, 0.52, Math.sin(a) * 0.05),
          new THREE.Vector3(Math.cos(a) * r * 0.3, hgt * 0.95, Math.sin(a) * r * 0.3), tip);
        g.add(new THREE.Mesh(geo(new THREE.TubeGeometry(curve, 8, 0.012, 5)), M.stem));
        dummy.position.copy(tip);
        dummy.rotation.set(R(0.55, 1.25), Math.atan2(tip.x, tip.z), R(-0.35, 0.35), 'YXZ');
        dummy.scale.set(R(0.5, 0.72), R(0.58, 0.85), 0.6);
        dummy.updateMatrix();
        leaves.push([dummy.matrix.clone(), green()]);
      }
    }
    const inst = new THREE.InstancedMesh(leafGeo, M.leaf, leaves.length);
    leaves.forEach(([m, c], i) => { inst.setMatrixAt(i, m); inst.setColorAt(i, c); });
    g.add(inst);
    disposables.push({ dispose: () => inst.dispose() });
    group.add(g);
    block(x, z, 0.4, 0.4);
  }

  // ---------- Vitrine mit langsam drehendem Bild ----------
  function vitrine(x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    add(new THREE.Mesh(geo(new RoundedBoxGeometry(1.1, 0.95, 1.1, 2, 0.02)), M.white), 0, 0.475, 0, g);
    add(new THREE.Mesh(geo(new THREE.BoxGeometry(1.14, 0.03, 1.14)), M.black), 0, 0.965, 0, g);
    const glass = add(new THREE.Mesh(geo(new THREE.BoxGeometry(1.04, 1.1, 1.04)), M.glass), 0, 1.53, 0, g);
    glass.renderOrder = 2;
    // Kanten der Glashaube
    for (const [ex, ez] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(new THREE.Mesh(geo(new THREE.BoxGeometry(0.02, 1.1, 0.02)), M.black), ex * 0.52, 1.53, ez * 0.52, g);
    add(new THREE.Mesh(geo(new THREE.BoxGeometry(1.06, 0.02, 1.06)), M.black), 0, 2.09, 0, g);
    // Bildkarte, beidseitig
    const holder = new THREE.Group(); holder.position.y = 1.5; g.add(holder);
    const card = new THREE.Mesh(geo(new THREE.PlaneGeometry(0.8, 0.8)), mat(new THREE.MeshBasicMaterial({ color: 0xd6d6d2, side: THREE.DoubleSide, toneMapped: false })));
    holder.add(card);
    add(new THREE.Mesh(geo(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 6)), M.brass), 0, 1.22, 0, g);
    spinning.push({ obj: holder, speed: 0.35, bob: 0.03 });
    group.add(g);
    block(x, z, 0.6, 0.6);
    return { card, setImage(m) {
      const ar = m.w && m.h ? m.w / m.h : 1;
      card.scale.set(ar >= 1 ? 1 : ar, ar >= 1 ? 1 / ar : 1, 1);
      card.material.map = m.tex; card.material.color.set(0xffffff);
      if (m.transparent) { card.material.transparent = true; card.material.alphaTest = 0.02; }
      card.material.needsUpdate = true;
    } };
  }

  // ---------- Skulptur auf Sockel, dreht sich langsam ----------
  function sculpture(x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    add(new THREE.Mesh(geo(new THREE.CylinderGeometry(0.55, 0.6, 1.0, 48)), M.white), 0, 0.5, 0, g);
    add(new THREE.Mesh(geo(new THREE.CylinderGeometry(0.62, 0.62, 0.03, 48)), M.black), 0, 1.015, 0, g);
    const holder = new THREE.Group(); holder.position.y = 1.03; g.add(holder);
    const v = rng.int(0, 2);
    if (v === 0) {
      const k = add(new THREE.Mesh(geo(new THREE.TorusKnotGeometry(0.34, 0.1, 160, 20, 2, 3)), M.gloss), 0, 0.62, 0, holder);
      k.rotation.x = 0.4;
    } else if (v === 1) {
      // gestapelte, versetzte Steine
      let y = 0;
      for (let i = 0; i < 4; i++) {
        const r = 0.32 - i * 0.05;
        const s = add(new THREE.Mesh(geo(new THREE.SphereGeometry(r, 32, 20)), i % 2 ? M.black : M.gloss), (i % 2 ? 0.06 : -0.04), y + r * 0.7, 0, holder);
        s.scale.y = 0.7;
        y += r * 1.35;
      }
    } else {
      // gedrehter Bandring
      const t = add(new THREE.Mesh(geo(new THREE.TorusGeometry(0.42, 0.06, 20, 80)), M.brass), 0, 0.6, 0, holder);
      const t2 = add(new THREE.Mesh(geo(new THREE.TorusGeometry(0.3, 0.05, 20, 80)), M.gloss), 0, 0.6, 0, holder);
      t.rotation.x = 1.1; t2.rotation.y = 1.2;
    }
    spinning.push({ obj: holder, speed: 0.22, bob: 0 });
    group.add(g);
    block(x, z, 0.65, 0.65);
  }

  // ---------- Absperrkordel vor einem Bild ----------
  function rope(slot, half, out = 1.15) {
    const tx = -slot.nz, tz = slot.nx;
    const cx = slot.x + slot.nx * out, cz = slot.z + slot.nz * out;
    const posts = [[cx - tx * half, cz - tz * half], [cx + tx * half, cz + tz * half]];
    const postGeo = geo(new THREE.CylinderGeometry(0.028, 0.028, 0.95, 12));
    for (const [px, pz] of posts) {
      add(new THREE.Mesh(geo(new THREE.CylinderGeometry(0.16, 0.18, 0.04, 24)), M.brass), px, 0.02, pz);
      add(new THREE.Mesh(postGeo, M.brass), px, 0.5, pz);
      add(new THREE.Mesh(geo(new THREE.SphereGeometry(0.05, 16, 12)), M.brass), px, 0.98, pz);
    }
    const mid = new THREE.Vector3(cx, 0.72, cz);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(posts[0][0], 0.92, posts[0][1]), mid, new THREE.Vector3(posts[1][0], 0.92, posts[1][1]));
    group.add(new THREE.Mesh(geo(new THREE.TubeGeometry(curve, 24, 0.022, 8)), M.velvet));
    const hw = Math.abs(tx) * half + 0.08, hd = Math.abs(tz) * half + 0.08;
    block(cx, cz, hw, hd);
  }

  // ---------- Säule ----------
  function column(x, z, H) {
    add(new THREE.Mesh(geo(new THREE.BoxGeometry(0.95, 0.25, 0.95)), M.white), x, 0.125, z);
    add(new THREE.Mesh(geo(new THREE.CylinderGeometry(0.36, 0.4, H - 0.5, 40)), M.white), x, 0.25 + (H - 0.5) / 2, z);
    add(new THREE.Mesh(geo(new THREE.BoxGeometry(0.95, 0.25, 0.95)), M.white), x, H - 0.125, z);
    block(x, z, 0.48, 0.48);
  }

  // ---------- Oberlicht: leuchtendes Glasfeld mit Sprossen ----------
  function skylight(X, Z, H, addGeo, frameMat, glowTex, cell) {
    const size = cell - 4;
    const p = new THREE.PlaneGeometry(size, size); p.rotateX(Math.PI / 2); p.translate(X, H - 0.005, Z);
    addGeo(M.skyGlass, p);
    const n = 4;
    for (let i = 0; i <= n; i++) {
      const o = -size / 2 + (size / n) * i;
      const a = new THREE.BoxGeometry(size, 0.08, 0.08); a.translate(X, H - 0.05, Z + o); addGeo(frameMat, a);
      const b = new THREE.BoxGeometry(0.08, 0.08, size); b.translate(X + o, H - 0.05, Z); addGeo(frameMat, b);
    }
    // weicher Lichtschein auf dem Boden
    const pool = new THREE.Mesh(geo(new THREE.PlaneGeometry(size + 3, size + 3)),
      mat(new THREE.MeshBasicMaterial({ map: glowTex, color: new THREE.Color(0.11, 0.115, 0.125), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
    pool.rotation.x = -Math.PI / 2; add(pool, X, 0.012, Z);
  }

  // ---------- Fenster: schlankes Stahlfenster mit tiefer Laibung ----------
  const photoU = { uTex: { value: null }, uHas: { value: 0 }, uAsp: { value: 1.6 } };
  let photoAsked = false;
  function askPhoto(seed) {
    if (photoAsked) return;
    photoAsked = true;
    windowPhotos().then((list) => {
      if (!list.length) return;
      const p = list[seed % list.length];
      new THREE.TextureLoader().setCrossOrigin('anonymous').load(p.url, (t) => {
        t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.MirroredRepeatWrapping;
        disposables.push(t);
        photoU.uTex.value = t; photoU.uAsp.value = p.asp; photoU.uHas.value = 1;
      });
    });
  }
  const steelMat = mat(new THREE.MeshStandardMaterial({ color: 0x1d1f21, roughness: 0.38, metalness: 0.7 }));
  function windowAt(slot, wallMat, glowTex, seed, H) {
    askPhoto(seed >>> 8);
    const w = Math.min(slot.width, 2.6), bottom = 0.95, top = Math.min(H - 0.8, 4.6), h = top - bottom, cy = bottom + h / 2;
    const g = new THREE.Group();
    g.position.set(slot.x + slot.nx * 0.01, cy, slot.z + slot.nz * 0.01);
    g.rotation.y = Math.atan2(slot.nx, slot.nz);
    const uni = { ...photoU, uOff: { value: ((seed % 1000) / 1000 - 0.5) * 50 }, uY: { value: cy } };
    const view = new THREE.Mesh(geo(new THREE.PlaneGeometry(w, h)), mat(new THREE.ShaderMaterial({ uniforms: uni, vertexShader: winVert, fragmentShader: winFrag })));
    g.add(view);
    // Laibung: Wand springt 30 cm vor, so wirkt das Fenster in die Wand eingelassen
    const dep = 0.3, jt = 0.12;
    const jamb = (bw, bh, x, y) => add(new THREE.Mesh(geo(new THREE.BoxGeometry(bw, bh, dep)), wallMat), x, y, dep / 2, g);
    jamb(jt, h + jt * 2, -w / 2 - jt / 2, 0); jamb(jt, h + jt * 2, w / 2 + jt / 2, 0);
    jamb(w, jt, 0, h / 2 + jt / 2);
    // Fensterbank aus hellem Stein
    add(new THREE.Mesh(geo(new THREE.BoxGeometry(w + jt * 2 + 0.16, 0.06, dep + 0.08)), M.marble), 0, -h / 2 - 0.03, (dep + 0.08) / 2, g);
    // Stahlrahmen: schmale Profile, drei Felder und ein Kämpfer oben
    const f = 0.045, fd = 0.05;
    const bar = (bw, bh, x, y) => add(new THREE.Mesh(geo(new THREE.BoxGeometry(bw, bh, fd)), steelMat), x, y, 0.06, g);
    bar(w, f, 0, h / 2 - f / 2); bar(w, f, 0, -h / 2 + f / 2);
    bar(f, h, -w / 2 + f / 2, 0); bar(f, h, w / 2 - f / 2, 0);
    bar(0.03, h, -w / 6, 0); bar(0.03, h, w / 6, 0);
    bar(w, 0.03, 0, h / 2 - h * 0.22);
    // Griff
    add(new THREE.Mesh(geo(new THREE.BoxGeometry(0.025, 0.16, 0.04)), M.brass), w / 6 - 0.06, -0.1, 0.1, g);
    group.add(g);
    // Tageslicht fällt schräg auf den Boden
    const pool = new THREE.Mesh(geo(new THREE.PlaneGeometry(w + 0.8, 3.6)),
      mat(new THREE.MeshBasicMaterial({ map: glowTex, color: new THREE.Color(0.15, 0.148, 0.14), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
    pool.rotation.x = -Math.PI / 2;
    pool.rotation.z = -Math.atan2(slot.nx, slot.nz);
    pool.position.set(slot.x + slot.nx * 2.0, 0.013, slot.z + slot.nz * 2.0);
    group.add(pool);
    block(slot.x + slot.nx * 0.2, slot.z + slot.nz * 0.2, Math.abs(slot.nz) * (w / 2 + 0.2) + 0.2, Math.abs(slot.nx) * (w / 2 + 0.2) + 0.2);
  }

  // ---------- Französische Wandpaneele (Boiserie) ----------
  // Rahmen aus Profilleisten mit eingezogenen Ecken, unten ein Sockelfeld, in der Mitte eine Rosette.
  const moldMat = mat(new THREE.MeshStandardMaterial({ color: 0xf8f7f4, roughness: 0.55 }));
  function frameCurve(w, h, notch) {
    const pts = [];
    const corner = (cx, cy, a0) => { for (let i = 0; i <= 6; i++) { const a = a0 + (i / 6) * Math.PI / 2; pts.push(new THREE.Vector3(cx + Math.cos(a) * notch, cy + Math.sin(a) * notch, 0)); } };
    const x = w / 2, y = h / 2;
    if (notch > 0) {
      // eingezogene Viertelkreise in den Ecken
      corner(x, -y, Math.PI / 2); corner(x, y, Math.PI); corner(-x, y, -Math.PI / 2); corner(-x, -y, 0);
      // Reihenfolge der Bögen so drehen, dass sie nach innen zeigen
      for (let k = 0; k < 4; k++) { const seg = pts.slice(k * 7, k * 7 + 7).reverse(); pts.splice(k * 7, 7, ...seg); }
    } else {
      pts.push(new THREE.Vector3(-x, -y, 0), new THREE.Vector3(x, -y, 0), new THREE.Vector3(x, y, 0), new THREE.Vector3(-x, y, 0));
    }
    const path = new THREE.CurvePath();
    for (let i = 0; i < pts.length; i++) path.add(new THREE.LineCurve3(pts[i], pts[(i + 1) % pts.length]));
    return path;
  }
  function molding(parent, w, h, cx, cy, r, notch = 0) {
    const c = frameCurve(w, h, notch);
    const m = new THREE.Mesh(geo(new THREE.TubeGeometry(c, notch > 0 ? 64 : 16, r, 6, true)), moldMat);
    m.position.set(cx, cy, r * 0.6);
    m.scale.z = 0.7;
    parent.add(m);
  }
  function boiserie(slot, H, maxTop = 4.8) {
    const w = Math.min(slot.width + 0.2, 3.0);
    if (w < 1.2) return;
    const g = new THREE.Group();
    g.position.set(slot.x + slot.nx * 0.005, 0, slot.z + slot.nz * 0.005);
    g.rotation.y = Math.atan2(slot.nx, slot.nz);
    const top = Math.min(H - 0.7, maxTop);
    // Sockelfeld unten
    molding(g, w, 0.55, 0, 0.62, 0.022);
    molding(g, w - 0.24, 0.31, 0, 0.62, 0.014);
    // großes Feld darüber mit eingezogenen Ecken
    const h = top - 1.15;
    molding(g, w, h, 0, 1.15 + h / 2, 0.026);
    molding(g, w - 0.3, h - 0.3, 0, 1.15 + h / 2, 0.016, 0.16);
    // Rosette in der Mitte: Ring mit Raute
    const ring = new THREE.Mesh(geo(new THREE.TorusGeometry(0.2, 0.016, 8, 48)), moldMat);
    ring.position.set(0, 1.15 + h / 2, 0.012); ring.scale.z = 0.7;
    g.add(ring);
    const dia = new THREE.Mesh(geo(new THREE.TorusGeometry(0.11, 0.012, 4, 4)), moldMat);
    dia.position.set(0, 1.15 + h / 2, 0.01); dia.scale.z = 0.7;
    g.add(dia);
    group.add(g);
  }

  function tick(dt, t) {
    for (const s of spinning) {
      s.obj.rotation.y += dt * s.speed;
      if (s.bob) s.obj.position.y = 1.5 + Math.sin(t * 1.1) * s.bob;
    }
  }

  return { plant, boiserie, vitrine, sculpture, rope, column, skylight, windowAt, tick, interactives };
}
