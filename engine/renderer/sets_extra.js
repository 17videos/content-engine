// Richer sets + decor (owned by the sets workstream). Merged into SETS in sets.js; a key here REPLACES the basic set.
// Only call imported helpers inside the builder functions (sets.js imports this file: circular import).
//
// Layout rules every set follows (characters stand in x -2.5..2.5, z -2..1.5):
//   * furniture/decor stays at z <= -2.4 (back wall front face is z = -3.4) or at |x| >= 3.2;
//   * only flat floor dressing (< 2 cm: rugs, paving) comes forward;
//   * the most detailed dressing sits on the back wall at x -2.2..2.2, y 0.8..3.4 (what a medium shot sees).
import * as THREE from 'three';
import { box, cyl, mat, textTexture, PROPS } from './sets.js';

const WZ = -3.4;                       // back wall front face
const SERIF = '"DejaVu Serif", "Caladea", Georgia, serif';

// ---------- deterministic randomness ----------
let _s = 1;
const rnd = () => (_s = (_s * 16807) % 2147483647) / 2147483647;
const seed = (n) => { _s = n; };
const pick = (a) => a[Math.floor(rnd() * a.length) % a.length];
const mk = (n) => { let a = n; return () => (a = (a * 16807) % 2147483647) / 2147483647; };

// ---------- canvas textures / materials (cached across scenes) ----------
const CANV = new Map(), TEX = new Map(), MATS = new Map();
function ctex(key, w, h, draw, rx = 1, ry = 1) {
  const k = key + '|' + rx + '|' + ry;
  if (TEX.has(k)) return TEX.get(k);
  let c = CANV.get(key);
  if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h, mk(key.length * 977 + 13)); CANV.set(key, c); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 1;
  TEX.set(k, t); return t;
}
function tmat(key, w, h, draw, rx = 1, ry = 1, o = {}) {
  const k = key + '|' + rx + '|' + ry + JSON.stringify(o);
  if (!MATS.has(k)) {
    const map = ctex(key, w, h, draw, rx, ry);
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.85, ...o });
    if (o.emissiveIntensity) { m.emissive = new THREE.Color('#ffffff'); m.emissiveMap = map; }
    MATS.set(k, m);
  }
  return MATS.get(k);
}
const glow = (c, i = 1.4) => mat(c, { emissive: c, emissiveIntensity: i, roughness: 0.5 });
const gold = () => mat('#d9a743', { metalness: 0.35, roughness: 0.35 });
const brass = () => mat('#c79a45', { metalness: 0.3, roughness: 0.4 });

// ----- pattern painters (each draws one repeating tile) -----
const P = {
  damask: (base, ink, ink2) => (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const motif = (cx, cy, s) => {
      g.save(); g.translate(cx, cy); g.fillStyle = ink;
      for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.ellipse(0, -s * 0.42, s * 0.16, s * 0.36, 0, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = ink2; g.beginPath(); g.arc(0, 0, s * 0.14, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.arc(s * 0.55, s * 0.55, s * 0.07, 0, Math.PI * 2); g.fill(); }
      g.restore();
    };
    for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) motif(x, y, w * 0.32);
    motif(w / 2, h / 2, w * 0.32);
  },
  stripe: (base, ink, ink2) => (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    g.fillStyle = ink; g.fillRect(w * 0.1, 0, w * 0.3, h);
    g.fillStyle = ink2; g.fillRect(w * 0.62, 0, w * 0.05, h); g.fillRect(w * 0.78, 0, w * 0.05, h);
  },
  floral: (base, ink, ink2, leaf) => (g, w, h, r) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const flower = (x, y, s) => {
      g.fillStyle = leaf; g.beginPath(); g.ellipse(x + s * 0.9, y + s * 0.6, s * 0.5, s * 0.22, 0.6, 0, 7); g.fill();
      g.beginPath(); g.ellipse(x - s * 0.8, y + s * 0.7, s * 0.45, s * 0.2, -0.6, 0, 7); g.fill();
      g.fillStyle = ink; for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.beginPath(); g.arc(x + Math.cos(a) * s * 0.42, y + Math.sin(a) * s * 0.42, s * 0.34, 0, 7); g.fill(); }
      g.fillStyle = ink2; g.beginPath(); g.arc(x, y, s * 0.24, 0, 7); g.fill();
    };
    const pts = [[0.25, 0.25], [0.75, 0.75], [0.75, 0.25], [0.25, 0.75]];
    pts.forEach(([x, y], i) => { const s = w * (i < 2 ? 0.085 : 0.05); for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) flower(x * w + dx, y * h + dy, s); });
  },
  trellis: (base, ink, ink2) => (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.lineWidth = w * 0.025;
    g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w / 2, 0); g.lineTo(w, h / 2); g.lineTo(w / 2, h); g.closePath(); g.stroke();
    g.fillStyle = ink2; for (const [x, y] of [[w / 2, 0], [0, h / 2], [w, h / 2], [w / 2, h], [w / 2, h / 2]]) { g.beginPath(); g.arc(x, y, w * 0.045, 0, 7); g.fill(); }
  },
  plaster: (base, k = 1) => (g, w, h, r) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) { g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${0.035 * k})` : `rgba(90,60,30,${0.03 * k})`; g.beginPath(); g.arc(r() * w, r() * h, 10 + r() * 24, 0, 7); g.fill(); }
  },
  panel: (base, dark, light) => (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const m = w * 0.1; g.lineWidth = w * 0.03;
    g.strokeStyle = dark; g.beginPath(); g.moveTo(m, h - m); g.lineTo(m, m); g.lineTo(w - m, m); g.stroke();
    g.strokeStyle = light; g.beginPath(); g.moveTo(w - m, m); g.lineTo(w - m, h - m); g.lineTo(m, h - m); g.stroke();
    g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(m + 8, m + 8, w - 2 * m - 16, h - 2 * m - 16);
  },
  planks: (cols, seam = 'rgba(40,20,5,0.35)', rows = 8) => (g, w, h, r) => {
    const rh = h / rows;
    for (let i = 0; i < rows; i++) {
      let x = -r() * w * 0.5;
      while (x < w) { const L = w * (0.35 + r() * 0.5); g.fillStyle = pick2(cols, r); g.fillRect(x, i * rh, L, rh);
        for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(60,30,10,0.07)'; g.fillRect(x, i * rh + r() * rh, L, 2 + r() * 3); }
        g.fillStyle = seam; g.fillRect(x, i * rh, 3, rh); x += L; }
      g.fillStyle = seam; g.fillRect(0, i * rh, w, 3);
    }
  },
  checker: (a, b, n = 2, vein = null) => (g, w, h, r) => {
    const s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s, j * s, s, s); }
    if (vein) { g.strokeStyle = vein; g.lineWidth = 2; for (let k = 0; k < 10; k++) { g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let j = 0; j < 6; j++) { x += (r() - 0.5) * 60; y += r() * 40; g.lineTo(x, y); } g.stroke(); } }
    g.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i <= n; i++) { g.fillRect(i * s - 1, 0, 2, h); g.fillRect(0, i * s - 1, w, 2); }
  },
  tiles: (base, grout, nx = 4, ny = 8, jitter = 0.04) => (g, w, h, r) => {
    g.fillStyle = grout; g.fillRect(0, 0, w, h);
    const tw = w / nx, th = h / ny;
    for (let j = 0; j < ny; j++) for (let i = -1; i < nx + 1; i++) {
      const x = i * tw + (j % 2 ? tw / 2 : 0); const c = new THREE.Color(base).offsetHSL(0, 0, (r() - 0.5) * jitter);
      g.fillStyle = '#' + c.getHexString(); g.fillRect(x + 3, j * th + 3, tw - 6, th - 6);
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x + 6, j * th + 6, tw * 0.5, 4);
    }
  },
  grid: (base, grout, n = 4) => (g, w, h, r) => {
    g.fillStyle = grout; g.fillRect(0, 0, w, h); const s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const c = new THREE.Color(base).offsetHSL(0, 0, (r() - 0.5) * 0.04); g.fillStyle = '#' + c.getHexString(); g.fillRect(i * s + 3, j * s + 3, s - 6, s - 6); }
  },
  brick: (cols, mortar) => (g, w, h, r) => {
    g.fillStyle = mortar; g.fillRect(0, 0, w, h);
    const ny = 8, nx = 4, bh = h / ny, bw = w / nx;
    for (let j = 0; j < ny; j++) for (let i = -1; i <= nx; i++) { g.fillStyle = pick2(cols, r); g.fillRect(i * bw + (j % 2 ? bw / 2 : 0) + 3, j * bh + 3, bw - 6, bh - 6); }
  },
  cobble: (cols, gap) => (g, w, h, r) => {
    g.fillStyle = gap; g.fillRect(0, 0, w, h);
    const n = 8, s = w / n;
    for (let j = 0; j < n; j++) for (let i = -1; i <= n; i++) {
      g.fillStyle = pick2(cols, r); const x = i * s + (j % 2 ? s / 2 : 0) + s / 2, y = j * s + s / 2;
      g.beginPath(); g.ellipse(x, y, s * 0.44, s * 0.4, r(), 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.1)'; g.beginPath(); g.ellipse(x - s * 0.1, y - s * 0.12, s * 0.2, s * 0.12, 0, 0, 7); g.fill();
    }
  },
  slabs: (cols, gap) => (g, w, h, r) => {
    g.fillStyle = gap; g.fillRect(0, 0, w, h); const n = 2, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = pick2(cols, r); g.fillRect(i * s + 3, j * s + 3, s - 6, s - 6); }
  },
  grass: (cols) => (g, w, h, r) => {
    g.fillStyle = cols[0]; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { g.fillStyle = pick2(cols, r); const x = r() * w, y = r() * h; g.fillRect(x, y, 2 + r() * 3, 5 + r() * 8); }
  },
  carpet: (base, speck) => (g, w, h, r) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3000; i++) { g.fillStyle = speck; g.globalAlpha = 0.2 + r() * 0.3; g.fillRect(r() * w, r() * h, 2, 2); }
    g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h);
  },
};
function pick2(a, r) { return a[Math.floor(r() * a.length) % a.length]; }

// rug texture: border bands + medallion or stripes
function rugMat(key, cols, kind = 'persian') {
  return tmat('rug_' + key, 512, 384, (g, w, h, r) => {
    const [base, border, accent, ink] = cols;
    g.fillStyle = border; g.fillRect(0, 0, w, h);
    g.fillStyle = base; g.fillRect(36, 36, w - 72, h - 72);
    g.strokeStyle = accent; g.lineWidth = 8; g.strokeRect(22, 22, w - 44, h - 44); g.strokeRect(48, 48, w - 96, h - 96);
    if (kind === 'persian') {
      g.fillStyle = accent; g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.2, h * 0.24, 0, 0, 7); g.fill();
      g.fillStyle = ink; g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.12, h * 0.14, 0, 0, 7); g.fill();
      g.fillStyle = border; g.beginPath(); g.arc(w / 2, h / 2, h * 0.05, 0, 7); g.fill();
      g.fillStyle = ink; for (const [x, y] of [[0.17, 0.25], [0.83, 0.25], [0.17, 0.75], [0.83, 0.75]]) { g.beginPath(); g.arc(x * w, y * h, h * 0.06, 0, 7); g.fill(); }
      g.fillStyle = base; for (let i = 0; i < 24; i++) { g.beginPath(); g.arc(30 + i * (w - 60) / 23, 28, 5, 0, 7); g.fill(); g.beginPath(); g.arc(30 + i * (w - 60) / 23, h - 28, 5, 0, 7); g.fill(); }
    } else if (kind === 'stripes') {
      for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? accent : ink; g.fillRect(60 + i * (w - 120) / 7, 60, (w - 120) / 14, h - 120); }
    } else if (kind === 'geo') {
      g.fillStyle = accent; for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { g.save(); g.translate(90 + i * 83, 110 + j * 82); g.rotate(Math.PI / 4); g.fillRect(-20, -20, 40, 40); g.restore(); }
    }
  }, 1, 1, { roughness: 1 });
}

// sky / background gradients with optional clouds, moon, stars
function skyTex(key, stops, o = {}) {
  return ctex('sky_' + key, 256, 512, (g, w, h, r) => {
    const gr = g.createLinearGradient(0, 0, 0, h); stops.forEach(([t, c]) => gr.addColorStop(t, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (o.stars) { g.fillStyle = 'rgba(255,255,240,0.8)'; for (let i = 0; i < 60; i++) { g.fillRect(r() * w, r() * h * 0.45, 1.5, 1.5); } }
    if (o.moon) { g.fillStyle = 'rgba(255,240,200,0.25)'; g.beginPath(); g.arc(w * 0.72, h * 0.16, 34, 0, 7); g.fill(); g.fillStyle = '#fff3d6'; g.beginPath(); g.arc(w * 0.72, h * 0.16, 22, 0, 7); g.fill(); }
    if (o.clouds) { g.fillStyle = o.clouds; for (const [x, y, s] of [[0.2, 0.12, 1], [0.75, 0.22, 0.8], [0.45, 0.32, 0.6]]) for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x * w + (k - 2) * 14 * s, y * h - (k % 2) * 8 * s, 18 * s, 11 * s, 0, 0, 7); g.fill(); } }
  });
}

// ---------- mesh helpers ----------
function M(geo, m, x = 0, y = 0, z = 0, cast = true) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; }
const plane = (w, h, m, x, y, z) => M(new THREE.PlaneGeometry(w, h), m, x, y, z, false);
const sph = (r, c, x, y, z, seg = 10, o) => M(new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.7))), typeof c === 'string' ? mat(c, o) : c, x, y, z);
const cone = (r, h, c, x, y, z, seg = 12) => M(new THREE.ConeGeometry(r, h, seg), typeof c === 'string' ? mat(c) : c, x, y, z);
const bx = (w, h, d, c, x, y, z, cast = true) => M(new THREE.BoxGeometry(w, h, d), typeof c === 'string' ? mat(c) : c, x, y, z, cast);
function grp(x = 0, y = 0, z = 0, ...kids) { const g = new THREE.Group(); g.position.set(x, y, z); kids.forEach(k => g.add(k)); return g; }
function plight(g, color, intensity, dist, x, y, z) { const l = new THREE.PointLight(color, intensity, dist, 2); l.position.set(x, y, z); l.castShadow = false; g.add(l); return l; }

// instanced boxes / meshes: items {x,y,z,sx,sy,sz,rx,ry,rz,c}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _sc = new THREE.Vector3(), _c = new THREE.Color();
function inst(geo, items, o = {}) {
  const m = new THREE.InstancedMesh(geo, o.material || mat('#ffffff', o.mat || {}), items.length);
  items.forEach((it, i) => {
    _p.set(it.x, it.y, it.z); _sc.set(it.sx ?? 1, it.sy ?? it.sx ?? 1, it.sz ?? it.sx ?? 1); _e.set(it.rx || 0, it.ry || 0, it.rz || 0); _q.setFromEuler(_e);
    m.setMatrixAt(i, _m4.compose(_p, _q, _sc)); m.setColorAt(i, _c.set(it.c || '#ffffff'));
  });
  m.castShadow = o.cast !== false; m.receiveShadow = true; return m;
}
const UBOX = () => new THREE.BoxGeometry(1, 1, 1);

// ---------- room shell ----------
// wall: material for the upper wall; dado: { h, m } lower wall; rail/skirt/crown colours
function room(g, o) {
  const z = o.z ?? WZ;
  g.add(plane(40, 9, o.wall, 0, 4.5, z));
  if (o.dado) { g.add(bx(40, o.dado.h, 0.04, o.dado.m, 0, o.dado.h / 2, z + 0.02, false)); g.add(bx(40, 0.07, 0.08, o.rail || '#f4ede0', 0, o.dado.h, z + 0.04, false)); }
  g.add(bx(40, 0.18, 0.06, o.skirt || '#f4ede0', 0, 0.09, z + 0.03, false));
  if (o.crown !== null) { g.add(bx(40, 0.14, 0.1, o.crown || o.skirt || '#f4ede0', 0, o.ceil ?? 4.3, z + 0.05, false)); }
  if (o.floor) { const f = M(new THREE.PlaneGeometry(40, 40), o.floor, 0, 0, 0, false); f.rotation.x = -Math.PI / 2; g.add(f); }
}
function floorPlane(m, size = 40) { const f = M(new THREE.PlaneGeometry(size, size), m, 0, 0, 0, false); f.rotation.x = -Math.PI / 2; return f; }
const floorMat = (key, draw, tile = 2, o = {}) => tmat(key, 512, 512, draw, 40 / tile, 40 / tile, { roughness: 0.75, ...o });
const wallMat = (key, draw, tile = 0.8, o = {}) => tmat(key, 256, 256, draw, 40 / tile, 9 / tile, { roughness: 0.9, ...o });

function rug(g, w, d, m, x, z) { g.add(bx(w, 0.012, d, m, x, 0.006, z, false)); }

// ---------- painted canvases for picture frames ----------
const SKIN = ['#f1c9a5', '#e0ac85', '#c68a62', '#8d5a3b'];
function artTex(kind, v = 0) {
  return ctex('art_' + kind + v, 256, 320, (g, w, h) => {
    const r = mk(v * 131 + kind.length * 17 + 7);
    const grad = (a, b, y0 = 0, y1 = h) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; };
    if (kind === 'landscape' || kind === 'mountain') {
      g.fillStyle = grad(['#8ec9ee', '#f4b98a', '#a9d4f0'][v % 3], '#fde7bd'); g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffd66b'; g.beginPath(); g.arc(w * (0.25 + 0.5 * r()), h * 0.28, 22, 0, 7); g.fill();
      if (kind === 'mountain') { g.fillStyle = '#7d8fb3'; g.beginPath(); g.moveTo(0, h * 0.62); g.lineTo(w * 0.35, h * 0.25); g.lineTo(w * 0.6, h * 0.55); g.lineTo(w * 0.8, h * 0.35); g.lineTo(w, h * 0.6); g.lineTo(w, h); g.lineTo(0, h); g.fill();
        g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(w * 0.27, h * 0.33); g.lineTo(w * 0.35, h * 0.25); g.lineTo(w * 0.43, h * 0.35); g.fill(); }
      g.fillStyle = '#6fae5a'; g.beginPath(); g.ellipse(w * 0.2, h * 0.85, w * 0.7, h * 0.3, 0, 0, 7); g.fill();
      g.fillStyle = '#4d8f48'; g.beginPath(); g.ellipse(w * 0.9, h * 0.95, w * 0.7, h * 0.3, 0, 0, 7); g.fill();
      g.fillStyle = '#6b4428'; g.fillRect(w * 0.68, h * 0.55, 10, 50); g.fillStyle = '#3f7d3a'; g.beginPath(); g.arc(w * 0.68 + 5, h * 0.53, 30, 0, 7); g.fill();
    } else if (kind === 'sea') {
      g.fillStyle = grad('#9fd3f2', '#f6e3c0', 0, h * 0.6); g.fillRect(0, 0, w, h);
      g.fillStyle = '#3f7fb5'; g.fillRect(0, h * 0.6, w, h * 0.4); g.fillStyle = '#5f9fd0'; for (let i = 0; i < 6; i++) g.fillRect(r() * w, h * 0.65 + r() * h * 0.3, 40, 4);
      g.fillStyle = '#7a4a25'; g.beginPath(); g.moveTo(w * 0.3, h * 0.6); g.lineTo(w * 0.7, h * 0.6); g.lineTo(w * 0.64, h * 0.67); g.lineTo(w * 0.36, h * 0.67); g.fill();
      g.fillStyle = '#fffaf0'; g.beginPath(); g.moveTo(w * 0.5, h * 0.25); g.lineTo(w * 0.5, h * 0.58); g.lineTo(w * 0.32, h * 0.58); g.fill(); g.beginPath(); g.moveTo(w * 0.52, h * 0.3); g.lineTo(w * 0.52, h * 0.58); g.lineTo(w * 0.66, h * 0.58); g.fill();
    } else if (kind === 'portrait') {
      const bgc = ['#3d2b22', '#2d3f4f', '#3e4a2f', '#4a2730'][v % 4], coat = ['#2a2a3a', '#7a1f2b', '#2f4f3f', '#4a3a6b'][v % 4], hair = ['#e8e2d6', '#3b2416', '#8a5a2b', '#1c1410'][(v + 1) % 4];
      g.fillStyle = grad(bgc, '#1a120c'); g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,220,160,0.12)'; g.beginPath(); g.arc(w * 0.5, h * 0.4, w * 0.45, 0, 7); g.fill();
      g.fillStyle = coat; g.beginPath(); g.ellipse(w / 2, h * 1.02, w * 0.48, h * 0.36, 0, 0, 7); g.fill();
      g.fillStyle = '#f4efe4'; g.beginPath(); g.moveTo(w * 0.42, h * 0.68); g.lineTo(w * 0.58, h * 0.68); g.lineTo(w * 0.5, h * 0.82); g.fill();
      g.fillStyle = SKIN[v % 4]; g.fillRect(w * 0.44, h * 0.55, w * 0.12, h * 0.12); g.beginPath(); g.ellipse(w / 2, h * 0.45, w * 0.17, h * 0.15, 0, 0, 7); g.fill();
      g.fillStyle = hair; g.beginPath(); g.ellipse(w / 2, h * 0.36, w * 0.19, h * 0.09, 0, Math.PI, 0); g.fill();
      if (v % 2 === 0) { g.beginPath(); g.ellipse(w * 0.33, h * 0.45, w * 0.05, h * 0.09, 0, 0, 7); g.ellipse(w * 0.67, h * 0.45, w * 0.05, h * 0.09, 0, 0, 7); g.fill(); }
      g.fillStyle = '#2a1a10'; g.beginPath(); g.arc(w * 0.44, h * 0.45, 3.5, 0, 7); g.arc(w * 0.56, h * 0.45, 3.5, 0, 7); g.fill();
    } else if (kind === 'flowers') {
      g.fillStyle = grad('#2f3d33', '#1d2620'); g.fillRect(0, 0, w, h);
      g.fillStyle = '#6a8fb5'; g.beginPath(); g.ellipse(w / 2, h * 0.78, w * 0.16, h * 0.14, 0, 0, 7); g.fill();
      for (let i = 0; i < 9; i++) { g.fillStyle = ['#e85d5d', '#f5c542', '#f29bb5', '#ffffff', '#e8833a'][i % 5]; g.beginPath(); g.arc(w * (0.28 + r() * 0.44), h * (0.28 + r() * 0.3), 18 + r() * 10, 0, 7); g.fill(); }
      g.fillStyle = '#4f8f48'; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(w * (0.3 + i * 0.1), h * 0.6, 8, 22, (i - 2) * 0.4, 0, 7); g.fill(); }
    } else if (kind === 'abstract') {
      g.fillStyle = '#f6ecd8'; g.fillRect(0, 0, w, h);
      const cs = ['#e76f51', '#f4a261', '#2a9d8f', '#264653', '#e9c46a'];
      for (let i = 0; i < 5; i++) { g.fillStyle = cs[(i + v) % 5]; if (i % 2) { g.beginPath(); g.arc(r() * w, r() * h, 30 + r() * 40, 0, 7); g.fill(); } else g.fillRect(r() * w * 0.6, r() * h * 0.7, 60 + r() * 60, 40 + r() * 80); }
    } else if (kind === 'horse') {
      g.fillStyle = grad('#c9d9b0', '#8fae6a'); g.fillRect(0, 0, w, h);
      g.fillStyle = '#6b3f22'; g.beginPath(); g.ellipse(w * 0.5, h * 0.55, w * 0.25, h * 0.1, 0, 0, 7); g.fill();
      g.fillRect(w * 0.3, h * 0.58, 10, 60); g.fillRect(w * 0.42, h * 0.6, 10, 58); g.fillRect(w * 0.58, h * 0.6, 10, 58); g.fillRect(w * 0.68, h * 0.58, 10, 60);
      g.beginPath(); g.ellipse(w * 0.76, h * 0.42, w * 0.06, h * 0.12, 0.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(w * 0.82, h * 0.34, w * 0.08, h * 0.04, 0.3, 0, 7); g.fill();
    }
  });
}
// picture frame: art plane inside a frame; fc = frame colour or 'gold'
function frame(g, x, y, w, h, kind, v = 0, fc = '#6b4428', z = WZ, bw = 0.06) {
  const fm = fc === 'gold' ? gold() : mat(fc, { roughness: 0.6 });
  const f = grp(x, y, z + 0.03);
  f.add(bx(w + bw * 2, h + bw * 2, 0.05, fm, 0, 0, 0, false));
  const a = plane(w, h, new THREE.MeshStandardMaterial({ map: artTex(kind, v), roughness: 0.7 }), 0, 0, 0.027); f.add(a);
  g.add(f); return f;
}

// ---------- furniture & decor builders ----------
const BOOKC = ['#c0392b', '#e67e22', '#f1c40f', '#27ae60', '#2980b9', '#8e44ad', '#d35400', '#16a085', '#c2185b', '#6d4c41', '#f4d03f', '#1f618d', '#e8dcc0', '#7b241c'];
// shelf of books along x from x0 to x1 at height y (bottom), depth z
function books(items, x0, x1, y, z, maxH = 0.3, d = 0.22, cols = BOOKC, gap = 0) {
  let x = x0;
  while (x < x1 - 0.04) {
    if (rnd() < 0.08 && x < x1 - 0.3) { x += 0.1 + rnd() * 0.12; continue; }   // small gap
    const t = 0.03 + rnd() * 0.04, h = maxH * (0.6 + rnd() * 0.4); if (x + t > x1) break;
    const lean = rnd() < 0.07 ? 0.25 : 0;
    items.push({ x: x + t / 2 + lean * h * 0.4, y: y + h / 2 - lean * 0.01, z, sx: t, sy: h, sz: d * (0.8 + rnd() * 0.2), rz: -lean, c: pick(cols) });
    x += t + 0.004 + lean * h * 0.4;
  }
}
function bookshelf(g, x, z, w = 1.1, h = 2.0, d = 0.34, wood = '#8a5a35', rows = 4, o = {}) {
  const s = grp(x, 0, z); const wm = mat(wood, { roughness: 0.7 });
  s.add(bx(w, h, 0.03, mat(o.back || '#5a3a22'), 0, h / 2, -d / 2 + 0.015));
  for (const sx of [-1, 1]) s.add(bx(0.05, h, d, wm, sx * (w / 2 - 0.025), h / 2, 0));
  s.add(bx(w + 0.06, 0.06, d + 0.04, wm, 0, h + 0.03, 0)); s.add(bx(w, 0.1, d, wm, 0, 0.05, 0));
  const items = [], rh = (h - 0.12) / rows;
  for (let r = 0; r < rows; r++) {
    const y = 0.1 + r * rh; if (r > 0) s.add(bx(w - 0.1, 0.035, d - 0.02, wm, 0, y, 0, false));
    const x0 = -w / 2 + 0.06, x1 = w / 2 - 0.06;
    if (r === rows - 1 && o.ornaments !== false) { books(items, x0, x0 + (x1 - x0) * 0.55, y + 0.02, 0, rh * 0.8, d * 0.7); s.add(sph(0.08, pick(['#3f7fb5', '#c0392b', '#e9c46a', '#2a9d8f']), x1 - 0.14, y + 0.11, 0, 12)); s.add(cyl(0.035, 0.05, 0.16, '#efe6d2', x1 - 0.32, y + 0.1, 0, 10)); }
    else books(items, x0, x1, y + 0.02, 0, rh * 0.85, d * 0.75);
  }
  if (items.length) s.add(inst(UBOX(), items, { mat: { roughness: 0.75 } }));
  g.add(s); return s;
}
function cabinet(g, w, h, d, color, x, y, z, o = {}) {
  const c = grp(x, y, z); const cm = mat(color, { roughness: 0.6 });
  c.add(bx(w, h, d, cm, 0, h / 2, 0));
  const doors = o.doors ?? 2;
  const dc = '#' + new THREE.Color(color).offsetHSL(0, 0, o.dl ?? -0.05).getHexString();
  const rows = o.drawers ? [[h * 0.78, h * 0.18]] : [];
  const dh = o.drawers ? h * 0.6 : h - 0.1, dy = o.drawers ? h * 0.33 : h / 2;
  for (let i = 0; i < doors; i++) { const dw = (w - 0.06) / doors - 0.03, xx = -w / 2 + 0.03 + (i + 0.5) * (w - 0.06) / doors;
    c.add(bx(dw, dh, 0.02, dc, xx, dy, d / 2 + 0.01, false));
    c.add(sph(0.025, o.knob || '#d8b25a', xx + (i % 2 ? -1 : 1) * dw * 0.38 * (doors > 1 ? -1 : 1), dy + (o.top ? -dh * 0.35 : dh * 0.3) * (o.handleLow ? -1 : 1), d / 2 + 0.035, 8)); }
  for (const [ry, rh] of rows) { c.add(bx(w - 0.08, rh, 0.02, dc, 0, ry, d / 2 + 0.01, false)); c.add(bx(0.18, 0.025, 0.03, o.knob || '#d8b25a', 0, ry, d / 2 + 0.035, false)); }
  if (o.top) c.add(bx(w + 0.04, 0.04, d + 0.04, o.top, 0, h + 0.02, 0));
  g.add(c); return c;
}
function floorLamp(g, x, z, shade = '#f6d9a0', light = true, h = 1.55) {
  const l = grp(x, 0, z);
  l.add(cyl(0.16, 0.18, 0.04, '#3a2a1e', 0, 0.02, 0)); l.add(cyl(0.018, 0.018, h, '#3a2a1e', 0, h / 2, 0, 8));
  const s = M(new THREE.CylinderGeometry(0.17, 0.27, 0.32, 16, 1, true), mat(shade, { emissive: shade, emissiveIntensity: 0.9, side: THREE.DoubleSide }), 0, h + 0.05, 0, false); l.add(s);
  l.add(sph(0.06, glow('#fff1c4', 2), 0, h - 0.02, 0, 8));
  if (light) plight(l, '#ffc98a', 2.2, 4.5, 0, h, 0.3);
  g.add(l); return l;
}
function tableLamp(g, x, y, z, shade = '#f6d9a0', base = '#c06a3c', light = false) {
  const l = grp(x, y, z);
  l.add(sph(0.09, base, 0, 0.09, 0, 12)); l.add(cyl(0.012, 0.012, 0.18, '#6b5030', 0, 0.24, 0, 6));
  l.add(M(new THREE.CylinderGeometry(0.1, 0.16, 0.17, 14, 1, true), mat(shade, { emissive: shade, emissiveIntensity: 0.9, side: THREE.DoubleSide }), 0, 0.37, 0, false));
  if (light) plight(l, '#ffc98a', 1.6, 3.5, 0, 0.35, 0.25);
  g.add(l); return l;
}
function candle(g, x, y, z, h = 0.18, c = '#f6eedb') {
  g.add(cyl(0.022, 0.022, h, c, x, y + h / 2, z, 8));
  const f = sph(0.022, glow('#ffb43a', 1.3), x, y + h + 0.03, z, 8); f.scale.y = 1.7; f.castShadow = false; g.add(f);
}
function candlestick(g, x, y, z, h = 0.18) { g.add(cyl(0.05, 0.06, 0.02, brass(), x, y + 0.01, z, 10)); g.add(cyl(0.015, 0.02, 0.14, brass(), x, y + 0.08, z, 8)); candle(g, x, y + 0.15, z, h); }
function sconce(g, x, y, z = WZ, light = false) {
  g.add(bx(0.08, 0.16, 0.03, brass(), x, y, z + 0.015, false));
  const arm = cyl(0.012, 0.012, 0.14, brass(), x, y - 0.03, z + 0.08, 6); arm.rotation.x = Math.PI / 2; g.add(arm);
  candle(g, x, y - 0.03, z + 0.15, 0.12);
  if (light) plight(g, '#ffbf6e', 1.2, 3, x, y + 0.2, z + 0.4);
}
function pendant(g, x, y, z, len = 0.6, shade = '#2f6b4f', bulb = true) {
  g.add(cyl(0.006, 0.006, len, '#222', x, y + len / 2, z, 4));
  const s = M(new THREE.ConeGeometry(0.2, 0.18, 16, 1, true), mat(shade, { side: THREE.DoubleSide, roughness: 0.5 }), x, y - 0.06, z); s.castShadow = false; g.add(s);
  if (bulb) { const b = sph(0.06, glow('#fff1c4', 2.4), x, y - 0.14, z, 8); b.castShadow = false; g.add(b); }
}
function wallClock(g, x, y, z = WZ, s = 0.7, rim = '#5a3a22') { const c = PROPS.clock(); c.position.set(x, y, z + 0.04); c.scale.setScalar(s); c.traverse(o => { if (o.isMesh) o.castShadow = false; }); if (rim) c.children[1].material = mat(rim); g.add(c); return c; }
function plantPot(g, x, z, y = 0, s = 1, kind = 'round', pot = '#d36b3c') {
  const p = grp(x, y, z); p.scale.setScalar(s);
  p.add(cyl(0.17, 0.13, 0.3, pot, 0, 0.15, 0, 12)); p.add(cyl(0.175, 0.175, 0.04, pot, 0, 0.3, 0, 12));
  if (kind === 'tall') {
    for (let i = 0; i < 9; i++) { const a = i * 2.4, h = 0.5 + (i % 4) * 0.18; const l = sph(0.11, i % 2 ? '#3f9b4b' : '#2f8040', Math.cos(a) * 0.12, 0.3 + h, Math.sin(a) * 0.12, 8); l.scale.set(0.7, 1.9, 0.35); l.rotation.set(Math.sin(a) * 0.4, a, Math.cos(a) * 0.4); p.add(l); }
  } else if (kind === 'fern') {
    for (let i = 0; i < 8; i++) { const a = i * 0.785; const l = sph(0.1, i % 2 ? '#4a9e3f' : '#5cb04e', Math.cos(a) * 0.2, 0.42, Math.sin(a) * 0.2, 8); l.scale.set(2.6, 0.35, 0.8); l.rotation.y = -a; l.rotation.z = 0.35; p.add(l); }
    p.add(sph(0.14, '#4a9e3f', 0, 0.42, 0, 8));
  } else if (kind === 'flower') {
    for (let i = 0; i < 5; i++) p.add(sph(0.09, '#3f9b4b', Math.cos(i * 1.3) * 0.08, 0.38 + (i % 2) * 0.06, Math.sin(i * 1.3) * 0.08, 8));
    for (let i = 0; i < 4; i++) p.add(sph(0.045, ['#f05a5a', '#f5c542', '#f29bb5', '#ffffff'][i], Math.cos(i * 1.6) * 0.1, 0.5 + (i % 2) * 0.05, Math.sin(i * 1.6) * 0.1 + 0.02, 8));
  } else {
    for (let i = 0; i < 7; i++) p.add(sph(0.15, i % 2 ? '#3f9b4b' : '#4fb35b', Math.cos(i) * 0.12, 0.45 + (i % 3) * 0.12, Math.sin(i) * 0.12, 8));
  }
  g.add(p); return p;
}
// window with frame, view, sill, optional curtains or blinds
function viewTex(kind) {
  return ctex('view_' + kind, 256, 256, (g, w, h, r) => {
    const V = { day: ['#7fc0ee', '#dff2ff'], dusk: ['#f3a86b', '#ffe2a8'], night: ['#16244a', '#3d4f86'], city: ['#8cc8f0', '#e8f6ff'] }[kind] || ['#7fc0ee', '#dff2ff'];
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, V[0]); gr.addColorStop(1, V[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (kind === 'night') { g.fillStyle = '#fff6d0'; for (let i = 0; i < 30; i++) g.fillRect(r() * w, r() * h * 0.6, 2, 2); g.beginPath(); g.arc(w * 0.7, h * 0.25, 16, 0, 7); g.fill();
      g.fillStyle = '#1b2440'; g.beginPath(); g.ellipse(w * 0.3, h, w * 0.6, h * 0.25, 0, 0, 7); g.fill(); return; }
    if (kind === 'city') { for (let i = 0; i < 7; i++) { const bh = 60 + r() * 110; g.fillStyle = ['#9fb0c4', '#b7c3d1', '#8a9cb3'][i % 3]; g.fillRect(i * 38 - 6, h - bh, 34, bh); g.fillStyle = '#eef6ff'; for (let y = h - bh + 10; y < h - 8; y += 18) for (let x = 4; x < 30; x += 12) g.fillRect(i * 38 - 6 + x, y, 6, 8); } return; }
    g.fillStyle = 'rgba(255,255,255,0.85)'; for (const [x, y] of [[0.25, 0.2], [0.7, 0.32]]) for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x * w + (k - 1.5) * 14, y * h - (k % 2) * 6, 16, 10, 0, 0, 7); g.fill(); }
    g.fillStyle = '#8cc46e'; g.beginPath(); g.ellipse(w * 0.2, h * 1.02, w * 0.7, h * 0.3, 0, 0, 7); g.fill();
    g.fillStyle = '#6fae5a'; g.beginPath(); g.ellipse(w * 0.95, h * 1.05, w * 0.6, h * 0.32, 0, 0, 7); g.fill();
    g.fillStyle = '#4d8f48'; for (const x of [0.15, 0.8]) { g.beginPath(); g.arc(x * w, h * 0.72, 26, 0, 7); g.fill(); }
  });
}
function windowFull(g, x, y, w, h, o = {}) {
  const z = o.z ?? WZ, fc = o.frame || '#fbf6ec', wn = grp(x, y, z);
  wn.add(bx(w + 0.16, h + 0.16, 0.05, fc, 0, 0, 0.025, false));
  const gm = new THREE.MeshStandardMaterial({ map: viewTex(o.view || 'day'), emissive: '#ffffff', emissiveMap: viewTex(o.view || 'day'), emissiveIntensity: o.glow ?? 0.55, roughness: 0.3 });
  wn.add(plane(w, h, gm, 0, 0, 0.052));
  const bars = o.bars ?? [1, 1];
  for (let i = 1; i <= bars[0]; i++) wn.add(bx(0.04, h, 0.03, fc, -w / 2 + (i * w) / (bars[0] + 1), 0, 0.07, false));
  for (let i = 1; i <= bars[1]; i++) wn.add(bx(w, 0.04, 0.03, fc, 0, -h / 2 + (i * h) / (bars[1] + 1), 0.07, false));
  if (o.sill !== false) wn.add(bx(w + 0.3, 0.05, 0.16, fc, 0, -h / 2 - 0.08, 0.08));
  if (o.blinds) { const it = []; const n = Math.round(h * 0.55 / 0.06); for (let i = 0; i < n; i++) it.push({ x: 0, y: h / 2 - 0.03 - i * 0.06, z: 0.1, sx: w + 0.04, sy: 0.035, sz: 0.02, rx: 0.5, c: o.blinds }); wn.add(inst(UBOX(), it, { cast: false })); wn.add(bx(w + 0.1, 0.06, 0.06, o.blinds, 0, h / 2 + 0.02, 0.1, false)); }
  if (o.curtains) {
    const cc = o.curtains, rod = o.rod || '#6b4428';
    const r = cyl(0.02, 0.02, w + 0.9, rod, 0, h / 2 + 0.2, 0.14, 8); r.rotation.z = Math.PI / 2; wn.add(r);
    for (const s of [-1, 1]) { wn.add(sph(0.045, rod, s * (w / 2 + 0.45), h / 2 + 0.2, 0.14, 8));
      const cg = grp(s * (w / 2 + 0.12), 0, 0.14);
      const ch = h + 0.35 + (o.long ? (y - h / 2) : 0.2);
      for (let i = 0; i < 4; i++) { const f = cyl(0.055, 0.055, ch, i % 2 ? cc : '#' + new THREE.Color(cc).offsetHSL(0, 0, -0.06).getHexString(), s * (i * 0.075 - 0.1), h / 2 + 0.18 - ch / 2, (i % 2) * 0.02, 8); f.castShadow = false; cg.add(f); }
      wn.add(cg);
    }
    if (o.pelmet) wn.add(bx(w + 1.0, 0.22, 0.12, o.pelmet, 0, h / 2 + 0.28, 0.17, false));
  }
  g.add(wn); return wn;
}
function sign(g, text, x, y, w, h, o = {}) {
  const tex = textTexture(text, { w: 1024, h: Math.round(1024 * h / w), bg: o.bg ?? '#2a1a10', fg: o.fg || '#f2d27a', font: o.font || `700 150px ${SERIF}`, border: o.border ?? null, pad: o.pad ?? 50 });
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, transparent: o.bg === null });
  if (o.glow) { m.emissive = new THREE.Color('#ffffff'); m.emissiveMap = tex; m.emissiveIntensity = o.glow; }
  const p = plane(w, h, m, x, y, (o.z ?? WZ) + 0.045); g.add(p);
  if (o.frame) g.add(bx(w + 0.08, h + 0.08, 0.03, o.frame, x, y, (o.z ?? WZ) + 0.015, false));
  return p;
}
function poster(g, draw, key, x, y, w, h, z = WZ) { const t = ctex('poster_' + key, 256, Math.round(256 * h / w), draw); const p = plane(w, h, new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }), x, y, z + 0.015); g.add(p); return p; }
function chandelier(g, x, y, z, r = 0.5, light = 3.5) {
  const c = grp(x, y, z), gm = gold();
  c.add(cyl(0.01, 0.01, 0.8, '#3a2a1e', 0, 0.4, 0, 4));
  c.add(sph(0.09, gm, 0, 0, 0, 12));
  const ring = M(new THREE.TorusGeometry(r, 0.022, 6, 28), gm, 0, -0.08, 0, false); ring.rotation.x = Math.PI / 2; c.add(ring);
  const ring2 = M(new THREE.TorusGeometry(r * 0.55, 0.018, 6, 20), gm, 0, 0.12, 0, false); ring2.rotation.x = Math.PI / 2; c.add(ring2);
  c.add(cone(0.08, 0.22, gm, 0, -0.18, 0, 10)); c.children[c.children.length - 1].rotation.x = Math.PI;
  const n = 8; const cands = [], flames = [], drops = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, cx = Math.cos(a) * r, cz = Math.sin(a) * r;
    cands.push({ x: cx, y: -0.01, z: cz, sx: 0.025, sy: 0.14, sz: 0.025, c: '#f8f1e0' });
    flames.push({ x: cx, y: 0.1, z: cz, sx: 0.022, sy: 0.04, sz: 0.022 });
    drops.push({ x: Math.cos(a + 0.4) * r * 0.85, y: -0.2, z: Math.sin(a + 0.4) * r * 0.85, sx: 0.025, sy: 0.05, sz: 0.025 });
    const s2 = Math.cos(a) * r * 0.55, z2 = Math.sin(a) * r * 0.55; cands.push({ x: s2, y: 0.19, z: z2, sx: 0.022, sy: 0.12, sz: 0.022, c: '#f8f1e0' }); flames.push({ x: s2, y: 0.28, z: z2, sx: 0.02, sy: 0.035, sz: 0.02 }); }
  c.add(inst(new THREE.CylinderGeometry(1, 1, 1, 6), cands, { cast: false }));
  c.add(inst(new THREE.SphereGeometry(1, 6, 5), flames, { material: glow('#ffb43a', 1.5), cast: false }));
  c.add(inst(new THREE.OctahedronGeometry(1), drops, { material: mat('#eaf6ff', { emissive: '#bfe3ff', emissiveIntensity: 0.6, roughness: 0.1 }), cast: false }));
  if (light) plight(c, '#ffcf8a', light, 7, 0, -0.1, 0.4);
  g.add(c); return c;
}
function barrel(g, x, y, z, r = 0.32, h = 0.8, lying = false, wood = '#9a6434') {
  const b = grp(x, y, z);
  const body = M(new THREE.CylinderGeometry(r, r, h, 14), mat(wood, { roughness: 0.75 }), 0, 0, 0); b.add(body);
  const mid = M(new THREE.CylinderGeometry(r * 1.08, r * 1.08, h * 0.5, 14), mat(wood, { roughness: 0.75 }), 0, 0, 0); b.add(mid);
  for (const yy of [-0.36, -0.12, 0.12, 0.36]) b.add(M(new THREE.CylinderGeometry(r * (Math.abs(yy) > 0.3 ? 1.03 : 1.1), r * (Math.abs(yy) > 0.3 ? 1.03 : 1.1), 0.04, 14), mat('#4a4a4a', { metalness: 0.3, roughness: 0.5 }), 0, yy * h, 0, false));
  b.add(M(new THREE.CylinderGeometry(r * 0.92, r * 0.92, h + 0.01, 14), mat('#7a4c26'), 0, 0, 0, false));
  if (lying) b.rotation.z = Math.PI / 2;
  g.add(b); return b;
}
function crate(g, x, y, z, w = 0.5, h = 0.35, d = 0.4, c = '#b98a52') {
  const k = grp(x, y, z); k.add(bx(w, h, d, mat(c), 0, h / 2, 0));
  for (const yy of [0.04, h - 0.04]) k.add(bx(w + 0.01, 0.06, d + 0.01, '#8a6036', 0, yy, 0, false));
  g.add(k); return k;
}
function produce(g, x0, x1, y, z, depth, r, colors, rows = 2, scaleY = 1) {
  const it = [];
  for (let L = 0; L < rows; L++) { const rr = r; const yy = y + rr * scaleY + L * rr * 1.4 * scaleY; const shrink = L * rr * 1.2;
    for (let x = x0 + rr + shrink; x <= x1 - rr - shrink; x += rr * 1.9) for (let zz = z - depth / 2 + rr + shrink; zz <= z + depth / 2 - rr - shrink; zz += rr * 1.9)
      it.push({ x: x + (rnd() - 0.5) * rr * 0.3, y: yy, z: zz, sx: rr, sy: rr * scaleY, sz: rr, c: pick(colors), ry: rnd() * 3 }); }
  if (it.length) g.add(inst(new THREE.SphereGeometry(1, 9, 7), it, { mat: { roughness: 0.55 } }));
}
// railing with balusters along x
function railing(g, x0, x1, z, h = 0.9, wood = '#6b3f22', step = 0.16) {
  const it = []; for (let x = x0; x <= x1 + 1e-6; x += step) it.push({ x, y: h / 2, z, sx: 0.045, sy: h, sz: 0.045 });
  g.add(inst(new THREE.CylinderGeometry(1, 0.8, 1, 6), it, { material: mat(wood, { roughness: 0.6 }) }));
  g.add(bx(x1 - x0 + 0.12, 0.07, 0.11, wood, (x0 + x1) / 2, h + 0.03, z));
  g.add(bx(x1 - x0 + 0.12, 0.05, 0.08, wood, (x0 + x1) / 2, 0.05, z));
  for (const x of [x0 - 0.03, x1 + 0.03]) { g.add(bx(0.12, h + 0.12, 0.12, wood, x, (h + 0.12) / 2, z)); g.add(sph(0.07, wood, x, h + 0.18, z, 10)); }
}
function sofa(g, x, z, w = 2.2, c = '#c8553d') {
  const s = grp(x, 0, z); const dc = '#' + new THREE.Color(c).offsetHSL(0, 0, -0.07).getHexString();
  s.add(box(w, 0.42, 0.85, c, 0, 0.33, 0, { round: 0.1 })); s.add(box(w, 0.62, 0.24, c, 0, 0.72, -0.33, { round: 0.1 }));
  for (const sx of [-1, 1]) s.add(box(0.24, 0.58, 0.85, dc, sx * (w / 2 - 0.05), 0.48, 0, { round: 0.1 }));
  for (const sx of [-1, 0, 1]) s.add(box(w / 3 - 0.08, 0.1, 0.62, dc, sx * (w / 3 - 0.06), 0.58, 0.07, { round: 0.05 }));
  s.add(box(0.42, 0.36, 0.14, '#f2c14e', -w / 2 + 0.45, 0.78, -0.12, { round: 0.06 })); s.add(box(0.4, 0.34, 0.14, '#3f8f8a', w / 2 - 0.45, 0.78, -0.12, { round: 0.06 }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) s.add(cyl(0.03, 0.025, 0.12, '#4a3020', sx * (w / 2 - 0.1), 0.06, sz * 0.32, 6));
  g.add(s); return s;
}
function armchair(g, x, z, c = '#8b2d3a', ry = 0) {
  const a = grp(x, 0, z); a.rotation.y = ry;
  const dc = '#' + new THREE.Color(c).offsetHSL(0, 0, -0.07).getHexString();
  a.add(box(0.85, 0.4, 0.75, c, 0, 0.32, 0.02, { round: 0.08 })); a.add(box(0.85, 0.95, 0.2, c, 0, 0.85, -0.3, { round: 0.1 }));
  for (const s of [-1, 1]) { a.add(box(0.16, 0.42, 0.72, dc, s * 0.42, 0.58, 0.02, { round: 0.07 })); a.add(box(0.12, 0.5, 0.25, dc, s * 0.4, 1.0, -0.22, { round: 0.06 })); }
  a.add(box(0.62, 0.1, 0.56, dc, 0, 0.56, 0.06, { round: 0.04 }));
  for (const s of [-1, 1]) for (const t of [-1, 1]) a.add(cyl(0.03, 0.025, 0.14, '#4a3020', s * 0.36, 0.07, t * 0.3, 6));
  g.add(a); return a;
}
function sideTable(g, x, z, h = 0.62, top = 0.48, wood = '#7a4a2a', round = true) {
  if (round) { g.add(cyl(top / 2, top / 2, 0.04, wood, x, h, z, 18)); g.add(cyl(0.035, 0.05, h, wood, x, h / 2, z, 8)); g.add(cyl(0.16, 0.18, 0.04, wood, x, 0.02, z, 12)); }
  else { g.add(bx(top, 0.04, top * 0.8, wood, x, h, z)); for (const s of [-1, 1]) for (const t of [-1, 1]) g.add(bx(0.04, h, 0.04, wood, x + s * (top / 2 - 0.04), h / 2, z + t * (top * 0.4 - 0.04))); }
}
function mug(g, x, y, z, c = '#ffffff') { g.add(cyl(0.045, 0.04, 0.1, c, x, y + 0.05, z, 10)); const h = M(new THREE.TorusGeometry(0.03, 0.01, 6, 10), mat(c), x + 0.05, y + 0.05, z, false); g.add(h); }
function tankard(g, x, y, z) { g.add(cyl(0.05, 0.055, 0.14, '#9a9da3', x, y + 0.07, z, 10, { mat: { metalness: 0.3, roughness: 0.4 } })); g.add(cyl(0.048, 0.048, 0.03, '#fff6e0', x, y + 0.15, z, 10)); const h = M(new THREE.TorusGeometry(0.04, 0.012, 6, 10, Math.PI), mat('#9a9da3'), x + 0.055, y + 0.07, z, false); h.rotation.z = -Math.PI / 2; g.add(h); }
function hangingPlant(g, x, y, z) {
  g.add(cyl(0.004, 0.004, 0.5, '#6b5030', x, y + 0.25, z, 4));
  g.add(cyl(0.12, 0.09, 0.14, '#e8d6b8', x, y, z, 10));
  const it = []; for (let i = 0; i < 10; i++) { const a = i * 1.7; it.push({ x: x + Math.cos(a) * 0.11, y: y + 0.08 - (i % 4) * 0.09, z: z + Math.sin(a) * 0.11, sx: 0.07, sy: 0.05, sz: 0.07, c: i % 2 ? '#3f9b4b' : '#5cb04e' }); }
  g.add(inst(new THREE.SphereGeometry(1, 7, 5), it, { cast: false }));
}
function newspaperTex(headline, v = 0) {
  return ctex('news_' + headline + v, 256, 340, (g, w, h, r) => {
    g.fillStyle = '#f1e8d2'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1b1b1b'; g.font = `700 26px ${SERIF}`; g.textAlign = 'center'; g.fillText(['THE GAZETTE', 'EVENING POST', 'THE CHRONICLE'][v % 3], w / 2, 30);
    g.fillRect(12, 38, w - 24, 2); g.fillRect(12, 44, w - 24, 1);
    g.font = `900 34px ${SERIF}`; headline.split('|').forEach((l, i) => g.fillText(l, w / 2, 82 + i * 36));
    const top = 82 + headline.split('|').length * 36 - 10;
    g.fillStyle = '#9a9384'; g.fillRect(w * 0.52, top, w * 0.4, 90);
    g.fillStyle = '#5a564c'; for (let c = 0; c < 2; c++) for (let y = top; y < h - 14; y += 8) { if (c === 1 && y < top + 96) continue; g.fillRect(14 + c * (w / 2 - 6), y, w / 2 - 22 - (r() < 0.15 ? 30 : 0), 3); }
  });
}

// ============================================================================
// SETS
// ============================================================================
export const EXTRA_SETS = {
  // ---------------------------------------------------------------- studio
  studio: (p) => {
    seed(11); const g = new THREE.Group(); const c = p.color || '#ffd9a8';
    const light = '#' + new THREE.Color(c).offsetHSL(0, -0.05, 0.06).getHexString(), dark = '#' + new THREE.Color(c).offsetHSL(0.01, 0.08, -0.16).getHexString();
    const accent = p.accent || '#' + new THREE.Color(c).offsetHSL(0.45, -0.25, -0.08).getHexString();
    const wm = tmat('studio_wall_' + c, 512, 512, (x, w, h) => { const gr = x.createRadialGradient(w / 2, h * 0.55, 20, w / 2, h * 0.55, w * 0.62); gr.addColorStop(0, light); gr.addColorStop(1, dark); x.fillStyle = gr; x.fillRect(0, 0, w, h); });
    g.add(plane(14, 9, wm, 0, 4.5, -4.2));
    g.add(plane(40, 9, mat(dark), 0, 4.5, -4.25));
    // arched backdrop panel in a soft accent colour
    const ash = new THREE.Shape(); ash.moveTo(-1.25, 0); ash.lineTo(1.25, 0); ash.lineTo(1.25, 2.6); ash.absarc(0, 2.6, 1.25, 0, Math.PI, false); ash.lineTo(-1.25, 0);
    g.add(M(new THREE.ShapeGeometry(ash, 24), mat(accent, { roughness: 0.9 }), 0, 0, -4.17, false));
    const ar = M(new THREE.TorusGeometry(1.25, 0.03, 6, 32, Math.PI), mat('#fff6e8'), 0, 2.6, -4.15, false); g.add(ar); for (const s of [-1, 1]) g.add(bx(0.06, 2.6, 0.04, '#fff6e8', s * 1.25, 1.3, -4.15, false));
    // curved cove between floor and wall
    const cove = M(new THREE.CylinderGeometry(0.8, 0.8, 40, 16, 1, true, Math.PI, Math.PI / 2), mat(c, { side: THREE.DoubleSide }), 0, 0.8, -3.4, false); cove.rotation.z = Math.PI / 2; g.add(cove);
    g.add(floorPlane(mat(c, { roughness: 0.9 })));
    rug(g, 3.2, 2.2, rugMat('studio' + c, ['#' + new THREE.Color(c).offsetHSL(0, 0, -0.04).getHexString(), dark, light, '#ffffff'], 'stripes'), 0, -0.4);
    // floating shelves
    for (const [sx, sy] of [[-1.85, 2.2], [1.85, 1.9]]) {
      g.add(bx(1.1, 0.05, 0.26, '#a8784e', sx, sy, -4.05));
      const it = []; books(it, sx - 0.5, sx - 0.05, sy + 0.025, -4.07, 0.26, 0.18, ['#e76f51', '#2a9d8f', '#e9c46a', '#264653', '#f4a261']); g.add(inst(UBOX(), it));
      plantPot(g, sx + 0.28, -4.05, sy + 0.025, 0.55, sx < 0 ? 'round' : 'flower', '#f4efe4');
    }
    frame(g, 1.75, 2.75, 0.55, 0.7, 'abstract', 1, '#ffffff', -4.2, 0.04);
    frame(g, -1.75, 2.95, 0.5, 0.4, 'landscape', 2, '#ffffff', -4.2, 0.04);
    pendant(g, 0, 3.9, -3.2, 0.5, '#fff6e8');
    plantPot(g, -2.3, -3.9, 0, 1.3, 'tall', '#f4efe4'); plantPot(g, 2.35, -3.85, 0, 1.0, 'round', '#e8c9a0');
    floorLamp(g, 3.4, -3.0, '#fff2d6', false);
    return { g, bg: dark, fog: [dark, 14, 30] };
  },

  // ---------------------------------------------------------------- office
  office: (p) => {
    seed(21); const g = new THREE.Group();
    room(g, { wall: wallMat('office_wall' + (p.wall || ''), P.plaster(p.wall || '#efe3cb', 0.5), 1.2), dado: { h: 1.0, m: tmat('office_dado', 256, 256, P.panel('#86a894', '#6c8c79', '#a3c2ae'), 40 / 0.9, 1) }, skirt: '#f6efe2', rail: '#f6efe2',
      floor: floorMat('office_floor', P.carpet('#7f8fa6', '#5d6c82'), 1.0) });
    rug(g, 3.4, 2.4, rugMat('office', ['#b8604a', '#7a3a2a', '#e8b26a', '#5a2a1e'], 'geo'), 0, -0.3);
    // window with blinds (left), desk under it
    windowFull(g, -1.75, 2.15, 1.2, 1.3, { view: 'city', blinds: '#f4f0e6', bars: [1, 0] });
    const desk = grp(-1.7, 0, -3.02); desk.add(box(1.4, 0.06, 0.66, '#b5835a', 0, 0.75, 0, { round: 0.02 })); desk.add(bx(0.45, 0.72, 0.6, '#9e7049', 0.45, 0.36, 0)); desk.add(bx(0.05, 0.72, 0.6, '#9e7049', -0.66, 0.36, 0));
    desk.add(bx(0.38, 0.14, 0.02, '#8a6040', 0.45, 0.55, 0.31, false)); desk.add(bx(0.38, 0.14, 0.02, '#8a6040', 0.45, 0.25, 0.31, false));
    g.add(desk); const pc = PROPS.computer(); pc.position.set(-1.85, 0.78, -3.1); g.add(pc);
    tableLamp(g, -1.15, 0.78, -3.1, '#f4d58d', '#2f6b4f'); mug(g, -2.2, 0.78, -2.85, '#e76f51');
    g.add(bx(0.3, 0.03, 0.22, '#ffffff', -1.45, 0.795, -2.85)); g.add(bx(0.28, 0.03, 0.2, '#f6e7a8', -1.44, 0.825, -2.86));
    // centre: filing cabinet + corkboard + clock
    cabinet(g, 0.55, 1.1, 0.55, '#9aa6b2', 0.05, 0, -3.12, { doors: 0, drawers: 1 });
    for (let i = 0; i < 3; i++) { g.add(bx(0.47, 0.3, 0.02, '#8a96a3', 0.05, 0.22 + i * 0.33, -2.835, false)); g.add(bx(0.14, 0.03, 0.03, '#d6dde3', 0.05, 0.3 + i * 0.33, -2.82, false)); }
    plantPot(g, 0.05, -3.12, 1.1, 0.6, 'round', '#e8c9a0');
    const cb = tmat('corkboard', 256, 180, (x, w, h, r) => { x.fillStyle = '#c99a62'; x.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { x.fillStyle = r() < 0.5 ? '#b88a52' : '#d8aa72'; x.fillRect(r() * w, r() * h, 3, 3); }
      const notes = [['#fff27a', 14, 16], ['#8fd3ff', 80, 30], ['#ff9fb1', 150, 12], ['#b8f28a', 190, 90], ['#ffffff', 30, 100], ['#fff27a', 110, 110]];
      for (const [c, nx, ny] of notes) { x.fillStyle = 'rgba(0,0,0,0.2)'; x.fillRect(nx + 3, ny + 3, 54, 50); x.fillStyle = c; x.fillRect(nx, ny, 54, 50); x.fillStyle = '#555'; for (let l = 0; l < 3; l++) x.fillRect(nx + 6, ny + 14 + l * 10, 40 - l * 8, 3); x.fillStyle = '#d33'; x.beginPath(); x.arc(nx + 27, ny + 5, 4, 0, 7); x.fill(); } });
    g.add(bx(1.1, 0.78, 0.04, '#8a5a35', 0.05, 2.25, WZ + 0.02, false)); g.add(plane(1.0, 0.68, cb, 0.05, 2.25, WZ + 0.045));
    wallClock(g, 0.05, 3.1, WZ, 0.65, '#2f3a48');
    // motivational poster + bookshelf (right)
    poster(g, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2b4c7e'); gr.addColorStop(1, '#f2a65a'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
      x.fillStyle = '#1b2a40'; x.beginPath(); x.moveTo(0, h * 0.75); x.lineTo(w * 0.45, h * 0.35); x.lineTo(w * 0.7, h * 0.6); x.lineTo(w, h * 0.45); x.lineTo(w, h); x.lineTo(0, h); x.fill();
      x.fillStyle = '#fff'; x.font = '800 34px "Baloo 2", sans-serif'; x.textAlign = 'center'; x.fillText('TEAMWORK', w / 2, h * 0.88); }, 'teamwork', 0.95, 2.3, 0.5, 0.68);
    g.add(bx(0.56, 0.74, 0.02, '#222', 0.95, 2.3, WZ + 0.005, false));
    bookshelf(g, 1.95, -3.2, 1.1, 2.2, 0.34, '#b5835a', 5, { back: '#8a6040' });
    // ceiling panel lights
    for (const x of [-1.3, 1.3]) { g.add(cyl(0.005, 0.005, 0.4, '#555', x, 4.0, -2.65, 4)); g.add(bx(1.0, 0.06, 0.3, '#e6e6e6', x, 3.78, -2.65, false)); g.add(bx(0.94, 0.02, 0.24, glow('#fff8e6', 1.4), x, 3.745, -2.65, false)); }
    // sides
    const wc = grp(-3.5, 0, -3.0); wc.add(bx(0.4, 0.9, 0.4, '#e9eef2', 0, 0.45, 0)); wc.add(cyl(0.16, 0.16, 0.45, mat('#8fc8ff', { transparent: true, opacity: 0.8, roughness: 0.1 }), 0, 1.13, 0, 14)); g.add(wc);
    plantPot(g, 3.4, -3.0, 0, 1.4, 'tall'); plantPot(g, -2.75, -3.05, 0, 1.2, 'tall');
    return { g, bg: '#efe3cb', fog: ['#efe3cb', 14, 30] };
  },

  // ---------------------------------------------------------------- home
  home: (p) => {
    seed(31); const g = new THREE.Group();
    room(g, { wall: wallMat('home_wall' + (p.wall || ''), P.floral(p.wall || '#f7e7c6', '#ef9f86', '#f6c85f', '#9cc48a'), 0.5), dado: { h: 0.95, m: tmat('home_dado', 256, 256, P.panel('#fbf5ea', '#ddd3c2', '#ffffff'), 40 / 0.8, 1) },
      skirt: '#fbf5ea', rail: '#fbf5ea', floor: floorMat('home_floor', P.planks(['#c99a68', '#bf8f5c', '#d1a674', '#b98a58']), 2.4) });
    rug(g, 3.6, 2.6, rugMat('home', ['#d9785b', '#8a3b2e', '#f2c14e', '#3f7f8a'], 'persian'), 0, -0.4);
    // window with curtains (left)
    windowFull(g, -1.6, 2.15, 1.15, 1.25, { view: 'day', curtains: '#4f8f8a', rod: '#7a4a2a', bars: [1, 1] });
    plantPot(g, -1.85, WZ + 0.12, 1.47, 0.42, 'flower', '#e8d6b8'); g.add(cyl(0.05, 0.04, 0.1, '#3f7fb5', -1.35, 1.52, WZ + 0.1, 10));
    // bookshelf far left
    bookshelf(g, -2.95, -3.2, 1.0, 2.05, 0.34, '#8a5a35', 4);
    // sofa + gallery wall (right)
    sofa(g, 1.55, -2.95, 2.1, '#c8553d');
    frame(g, 0.85, 2.15, 0.5, 0.4, 'landscape', 0, '#5a3a22');
    frame(g, 1.6, 2.35, 0.55, 0.72, 'flowers', 0, '#e8c070');
    frame(g, 2.35, 2.1, 0.42, 0.52, 'portrait', 1, '#5a3a22');
    frame(g, 1.6, 3.05, 0.4, 0.3, 'sea', 0, '#ffffff', WZ, 0.04);
    // side table + lamp between (centre-left), clock above
    sideTable(g, -0.25, -3.1, 0.62, 0.48, '#7a4a2a');
    tableLamp(g, -0.3, 0.64, -3.12, '#f8d99a', '#3f7f8a', true);
    g.add(bx(0.18, 0.04, 0.13, '#c0392b', -0.12, 0.66, -3.02)); g.add(bx(0.16, 0.035, 0.12, '#2980b9', -0.12, 0.695, -3.02));
    wallClock(g, -0.25, 2.3, WZ, 0.55, '#7a4a2a');
    g.add(bx(0.8, 0.04, 0.18, '#8a5a35', -0.25, 2.85, WZ + 0.09)); for (let i = 0; i < 3; i++) g.add(cyl(0.05, 0.06, 0.14 + i * 0.04, ['#e9c46a', '#2a9d8f', '#e76f51'][i], -0.5 + i * 0.25, 2.94 + i * 0.02, WZ + 0.1, 10));
    // ceiling pendant + plants + floor lamp at the side
    pendant(g, 0.6, 3.6, -2.7, 0.7, '#e9c46a');
    plantPot(g, 2.95, -3.05, 0, 1.35, 'tall'); floorLamp(g, -3.6, -2.7, '#f8d99a', false);
    return { g, bg: '#f7e7c6', fog: ['#f7e7c6', 14, 30] };
  },

  // ---------------------------------------------------------------- kitchen
  kitchen: (p) => {
    seed(41); const g = new THREE.Group();
    room(g, { wall: wallMat('kitchen_wall', P.plaster(p.wall || '#f8ecc9', 0.6), 1.2), skirt: '#e7dcc6', floor: floorMat('kitchen_floor', P.checker('#f3e6cc', '#d98c64', 2), 1.0, { roughness: 0.5 }) });
    // tiled splashback
    g.add(plane(5.6, 0.85, tmat('kitchen_tiles', 256, 256, P.tiles('#a9dccb', '#eef4ef', 4, 8), 5.6 / 0.7, 0.85 / 0.7, { roughness: 0.35 }), -0.3, 1.35, WZ + 0.005));
    // base cabinets with worktop
    const cab = '#6f9fb4';
    for (const [x, w] of [[-2.35, 1.2], [-1.15, 1.2], [0.0, 1.1]]) cabinet(g, w, 0.86, 0.62, cab, x, 0, -3.08, { doors: 2, knob: '#e3c06a' });
    g.add(box(3.8, 0.05, 0.68, '#c8955e', -1.2, 0.885, -3.06, { round: 0.015 }));
    // sink + tap under window
    g.add(bx(0.6, 0.03, 0.42, '#c9d1d6', -1.15, 0.915, -3.06)); g.add(bx(0.52, 0.02, 0.34, '#8f9aa3', -1.15, 0.925, -3.06));
    const tap = cyl(0.015, 0.015, 0.3, '#c9d1d6', -1.15, 1.05, -3.3, 8); g.add(tap); const sp = cyl(0.014, 0.014, 0.16, '#c9d1d6', -1.15, 1.19, -3.23, 8); sp.rotation.x = Math.PI / 2; g.add(sp);
    windowFull(g, -1.15, 2.2, 1.0, 0.95, { view: 'day', frame: '#ffffff' });
    g.add(bx(1.0, 0.28, 0.03, tmat('gingham', 64, 64, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(214,72,72,0.55)'; for (let i = 0; i < 4; i++) { x.fillRect(i * 16, 0, 8, h); x.fillRect(0, i * 16, w, 8); } }, 6, 2), -1.15, 2.55, WZ + 0.12, false));
    plantPot(g, -1.4, WZ + 0.1, 1.67, 0.35, 'round', '#e76f51'); plantPot(g, -0.9, WZ + 0.1, 1.67, 0.32, 'flower', '#f4efe4');
    // stove
    const st = grp(1.05, 0, -3.05); st.add(box(0.8, 0.9, 0.64, '#f2e1bd', 0, 0.45, 0, { round: 0.03 })); st.add(bx(0.62, 0.42, 0.02, '#3a3a3a', 0, 0.38, 0.32, false)); st.add(bx(0.5, 0.3, 0.02, glow('#ff9a4a', 0.35), 0, 0.38, 0.332, false));
    st.add(bx(0.5, 0.04, 0.04, '#c9d1d6', 0, 0.66, 0.34)); for (let i = 0; i < 4; i++) st.add(sph(0.03, '#333', -0.27 + i * 0.18, 0.8, 0.33, 8));
    st.add(bx(0.8, 0.12, 0.04, '#f2e1bd', 0, 0.97, -0.3)); for (const [bx_, bz] of [[-0.2, -0.12], [0.2, -0.12], [-0.2, 0.14], [0.2, 0.14]]) st.add(cyl(0.11, 0.11, 0.02, '#2a2a2a', bx_, 0.91, bz, 14));
    st.add(cyl(0.15, 0.14, 0.18, '#d64545', -0.2, 1.01, -0.12, 16)); st.add(cyl(0.155, 0.155, 0.02, '#c43a3a', -0.2, 1.11, -0.12, 16)); st.add(sph(0.025, '#333', -0.2, 1.13, -0.12, 6));
    g.add(st);
    // hanging pan rail
    const rail = cyl(0.015, 0.015, 1.1, '#c9d1d6', 1.05, 2.05, WZ + 0.08, 8); rail.rotation.z = Math.PI / 2; g.add(rail);
    for (const [i, r, c] of [[0, 0.13, '#3a3a3a'], [1, 0.1, '#c46a3a'], [2, 0.15, '#3a3a3a']]) { const x = 0.7 + i * 0.35; g.add(cyl(0.006, 0.006, 0.12, '#888', x, 1.99, WZ + 0.08, 4)); g.add(bx(0.03, 0.22, 0.015, '#2a2a2a', x, 1.82, WZ + 0.08, false)); const pan = cyl(r, r, 0.035, c, x, 1.7 - r, WZ + 0.1, 16); pan.rotation.x = Math.PI / 2; g.add(pan); }
    // upper cabinets + open shelf with plates
    cabinet(g, 1.4, 0.75, 0.34, '#f2e1bd', -2.6, 1.85, WZ + 0.17, { doors: 2, knob: '#c79a45', top: '#e3d0aa', handleLow: true });
    g.add(bx(0.9, 0.04, 0.24, '#c8955e', 0.0, 2.25, WZ + 0.12)); g.add(bx(0.9, 0.04, 0.24, '#c8955e', 0.0, 2.7, WZ + 0.12));
    for (let i = 0; i < 4; i++) { const pl = cyl(0.11, 0.11, 0.02, ['#ffffff', '#e9c46a', '#a9dccb', '#ffffff'][i], -0.28 + i * 0.18, 2.39, WZ + 0.1, 16); pl.rotation.x = Math.PI / 2 - 0.25; g.add(pl); }
    for (let i = 0; i < 3; i++) { g.add(cyl(0.06, 0.06, 0.18, mat('#d6ecf2', { transparent: true, opacity: 0.75, roughness: 0.2 }), -0.25 + i * 0.25, 2.81, WZ + 0.12, 12)); g.add(cyl(0.05, 0.05, 0.1, ['#e9a23b', '#8a5a2b', '#f4efe4'][i], -0.25 + i * 0.25, 2.77, WZ + 0.12, 12)); g.add(cyl(0.065, 0.065, 0.03, '#8a5a35', -0.25 + i * 0.25, 2.915, WZ + 0.12, 12)); }
    wallClock(g, 1.05, 2.75, WZ, 0.5, '#d64545');
    // fridge (right)
    const fr = grp(2.25, 0, -3.02); fr.add(box(0.85, 1.85, 0.7, '#f4e6c4', 0, 0.925, 0, { round: 0.1 })); fr.add(bx(0.78, 0.015, 0.02, '#d8c8a4', 0, 1.25, 0.355, false)); fr.add(bx(0.04, 0.35, 0.05, '#c9d1d6', -0.32, 1.5, 0.37)); fr.add(bx(0.04, 0.35, 0.05, '#c9d1d6', -0.32, 0.95, 0.37));
    for (const [mx, my, c] of [[0.1, 1.6, '#e76f51'], [0.22, 1.45, '#2a9d8f'], [0.05, 1.4, '#ffffff']]) fr.add(bx(0.12, 0.14, 0.01, c, mx, my, 0.355, false));
    g.add(fr);
    // worktop clutter: fruit bowl, kettle, jars, board
    const bowl = M(new THREE.SphereGeometry(0.2, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#3f7fb5', { side: THREE.DoubleSide }), -2.2, 1.12, -3.05); g.add(bowl);
    for (const [fx, fy, fz, c] of [[-2.28, 1.0, -3.05, '#e63946'], [-2.12, 1.0, -3.0, '#f4a261'], [-2.2, 1.0, -3.15, '#e9c46a'], [-2.2, 1.1, -3.05, '#7cb342'], [-2.05, 1.06, -3.12, '#e63946']]) g.add(sph(0.07, c, fx, fy, fz, 10));
    const kt = grp(-0.4, 0.91, -3.1); kt.add(sph(0.13, '#e9c46a', 0, 0.12, 0, 14)); kt.children[0].scale.y = 0.9; kt.add(cyl(0.03, 0.03, 0.08, '#333', 0, 0.25, 0, 8)); const kh = M(new THREE.TorusGeometry(0.08, 0.015, 6, 12, Math.PI), mat('#333'), 0, 0.22, 0, false); kt.add(kh); g.add(kt);
    for (let i = 0; i < 3; i++) { g.add(cyl(0.07, 0.07, 0.18 - i * 0.03, '#f4efe4', 0.15 + i * 0.17, 1.0 - i * 0.015, -3.2, 12)); g.add(cyl(0.072, 0.072, 0.03, '#c8955e', 0.15 + i * 0.17, 1.1 - i * 0.03, -3.2, 12)); }
    g.add(bx(0.4, 0.025, 0.26, '#d9b07a', -1.75, 0.92, -2.98)); g.add(sph(0.08, '#d9a45a', -1.75, 0.97, -2.98, 10));
    // pendant lamps
    for (const x of [-1.15, 1.05]) pendant(g, x, 3.5, -2.65, 0.6, '#2a9d8f');
    plantPot(g, 3.3, -2.9, 0, 1.3, 'tall');
    return { g, bg: '#f8ecc9', fog: ['#f8ecc9', 14, 30] };
  },

  // ---------------------------------------------------------------- street
  street: (p) => {
    seed(51); const g = new THREE.Group();
    const pave = tmat('pavement', 256, 256, P.slabs(['#c9c0b0', '#d2cabb', '#bfb6a6'], '#a39a8b'), 1, 1, { roughness: 0.9 });
    pave.map.repeat.set(40 / 1.2, 5.8 / 1.2);
    const pv = M(new THREE.PlaneGeometry(40, 5.8), pave, 0, 0.012, -1.15, false); pv.rotation.x = -Math.PI / 2; g.add(pv);
    g.add(bx(40, 0.08, 0.2, '#9e978b', 0, 0.04, 1.85, false));
    g.add(floorPlane(mat('#555a63', { roughness: 0.9 })));
    for (let i = -6; i <= 6; i++) g.add(bx(1.0, 0.005, 0.12, '#f2f2f2', i * 2.2, 0.004, 3.2, false));
    // facades along z = -4.2
    const FZ = -4.2;
    const shops = [
      { x: -5.6, w: 2.8, h: 5.6, wall: 'brick', c: '#b5553c', name: 'TAILOR', aw: ['#3f7f8a', '#f6efe2'], disp: '#ffe3a8' },
      { x: -2.75, w: 2.8, h: 6.4, wall: 'plaster', c: '#e7a977', name: 'BAKERY', aw: ['#d64545', '#fff3e0'], disp: '#ffd89a' },
      { x: 0.1, w: 2.8, h: 5.4, wall: 'plaster', c: '#8fb3d9', name: 'BOOKS', aw: ['#2f5d8a', '#f2e6c8'], disp: '#ffe6b0' },
      { x: 2.95, w: 2.8, h: 6.0, wall: 'brick', c: '#c0704a', name: 'CAFE', aw: ['#2f7d4f', '#f6efe2'], disp: '#ffd08a' },
      { x: 5.8, w: 2.8, h: 5.2, wall: 'plaster', c: '#e6d39a', name: 'FLOWERS', aw: ['#c2185b', '#fde4ec'], disp: '#ffe6c0' },
    ];
    for (const s of shops) {
      const bm = s.wall === 'brick' ? tmat('brick_' + s.c, 256, 256, P.brick([s.c, '#' + new THREE.Color(s.c).offsetHSL(0, 0, -0.05).getHexString(), '#' + new THREE.Color(s.c).offsetHSL(0, 0, 0.04).getHexString()], '#d9cbb5'), s.w / 1.0, s.h / 1.0)
        : tmat('plaster_' + s.c, 256, 256, P.plaster(s.c), s.w / 1.5, s.h / 1.5);
      g.add(M(new THREE.BoxGeometry(s.w, s.h, 2), bm, s.x, s.h / 2, FZ - 1, true));
      g.add(bx(s.w + 0.1, 0.18, 0.2, '#f4ede0', s.x, s.h, FZ + 0.05)); g.add(bx(s.w + 0.2, 0.1, 0.3, '#e8dcc8', s.x, s.h + 0.12, FZ + 0.08));
      // shopfront: frame, display window, door, sign
      const sf = grp(s.x, 0, FZ); const fc = s.aw[0];
      sf.add(bx(s.w - 0.2, 2.5, 0.08, fc, 0, 1.25, 0.04));
      const disp = tmat('disp_' + s.name, 256, 256, (x, w, h, r) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, s.disp); gr.addColorStop(1, '#c98a52'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
        x.fillStyle = 'rgba(90,50,20,0.55)'; x.fillRect(0, h * 0.45, w, 6); x.fillRect(0, h * 0.75, w, 6);
        for (let i = 0; i < 9; i++) { x.fillStyle = ['#e76f51', '#e9c46a', '#2a9d8f', '#f4a261', '#ffffff', '#c2185b'][Math.floor(r() * 6)]; const yy = r() < 0.5 ? h * 0.45 : h * 0.75; const bw = 14 + r() * 18, bh = 20 + r() * 34; x.fillRect(12 + i * 26, yy - bh, bw, bh); } }, 1, 1, { emissiveIntensity: 0.5, roughness: 0.25 });
      sf.add(plane(s.w * 0.55, 1.5, disp, -s.w * 0.15, 1.15, 0.085));
      sf.add(bx(s.w * 0.55 + 0.08, 0.1, 0.18, '#f4ede0', -s.w * 0.15, 0.35, 0.12));
      sf.add(bx(0.75, 1.95, 0.04, '#' + new THREE.Color(fc).offsetHSL(0, 0, -0.1).getHexString(), s.w * 0.3, 0.98, 0.1, false)); sf.add(plane(0.45, 0.7, disp, s.w * 0.3, 1.45, 0.125)); sf.add(sph(0.035, '#e3c06a', s.w * 0.3 + 0.25, 0.98, 0.13, 8));
      const st = textTexture(s.name, { w: 1024, h: 205, bg: '#2a1e18', fg: '#f6d78a', font: `700 140px ${SERIF}`, pad: 30 }); sf.add(plane(s.w - 0.5, 0.45, new THREE.MeshStandardMaterial({ map: st, roughness: 0.5 }), 0, 2.78, 0.1)); sf.add(bx(s.w - 0.4, 0.55, 0.06, fc, 0, 2.78, 0.06, false));
      // awning: striped, sloping out
      const awm = tmat('awn_' + s.aw.join(), 256, 64, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = s.aw[i % 2]; x.fillRect(i * w / 8, 0, w / 8, h); } }, 1, 1, { roughness: 0.9 });
      const aw = M(new THREE.BoxGeometry(s.w - 0.3, 0.03, 0.95), awm, 0, 2.42, 0.47); aw.rotation.x = 0.42; sf.add(aw);
      const val = M(new THREE.BoxGeometry(s.w - 0.3, 0.16, 0.02), awm, 0, 2.18, 0.9, false); sf.add(val);
      g.add(sf);
      // upper floor windows
      for (let fl = 0; fl < 2; fl++) { const y = 3.9 + fl * 1.35; if (y > s.h - 0.6) continue;
        for (const dx of [-0.7, 0.7]) { const wx = s.x + dx; windowFull(g, wx, y, 0.6, 0.85, { z: FZ, view: 'day', frame: '#f6efe2', bars: [1, 1], glow: 0.35 });
          if ((fl + Math.round(dx)) % 2 === 0) { g.add(bx(0.75, 0.14, 0.18, '#8a5a35', wx, y - 0.55, FZ + 0.15)); produce(g, wx - 0.33, wx + 0.33, y - 0.48, FZ + 0.15, 0.12, 0.06, ['#e63946', '#f4a261', '#ffffff', '#f29bb5', '#4f9d4f'], 1); }
          else { for (const sx of [-1, 1]) g.add(bx(0.3, 0.9, 0.04, '#2f6b4f', wx + sx * 0.47, y, FZ + 0.04, false)); } } }
    }
    // street furniture on the pavement (z <= -2.4)
    for (const x of [-2.5, 2.6]) { const l = grp(x, 0, -2.75); l.add(cyl(0.12, 0.16, 0.3, '#2b3a33', 0, 0.15, 0, 10)); l.add(cyl(0.045, 0.06, 3.0, '#2b3a33', 0, 1.6, 0, 8));
      l.add(cyl(0.16, 0.1, 0.08, '#2b3a33', 0, 3.1, 0, 6)); l.add(M(new THREE.CylinderGeometry(0.15, 0.1, 0.32, 6), glow('#ffe2a0', 0.9), 0, 3.3, 0, false)); l.add(cone(0.2, 0.18, '#2b3a33', 0, 3.55, 0, 6)); g.add(l); }
    for (const x of [-1.3, 1.45]) { const pl = grp(x, 0, -3.95); pl.add(box(0.7, 0.45, 0.4, '#7a4a2a', 0, 0.225, 0, { round: 0.03 })); for (let i = 0; i < 4; i++) pl.add(sph(0.16, i % 2 ? '#3f8f45' : '#4ea852', -0.24 + i * 0.16, 0.55, 0, 8)); g.add(pl); }
    const bin = grp(-3.5, 0, -2.9); bin.add(cyl(0.22, 0.2, 0.75, '#2f5d4a', 0, 0.375, 0, 12)); bin.add(cyl(0.24, 0.24, 0.06, '#24483a', 0, 0.78, 0, 12)); g.add(bin);
    const bench = PROPS.bench(); bench.position.set(3.7, 0, -3.3); g.add(bench);
    for (const x of [-0.25]) { const pb = grp(x, 0, -3.95); pb.add(cyl(0.05, 0.05, 1.1, '#c0392b', 0, 0.55, 0, 8)); pb.add(box(0.3, 0.5, 0.25, '#c0392b', 0, 1.1, 0, { round: 0.05 })); g.add(pb); }
    return { g, bg: '#bfe3ff', bgTex: skyTex('street', [[0, '#7fbdf0'], [0.6, '#cbe8fb'], [1, '#fff1d8']], { clouds: 'rgba(255,255,255,0.9)' }), fog: ['#e2efff', 16, 38] };
  },

  // ---------------------------------------------------------------- park
  park: (p) => {
    seed(61); const g = new THREE.Group();
    g.add(floorPlane(floorMat('park_grass', P.grass(['#6cbf5a', '#63b552', '#78c965', '#5aa84a']), 2.0, { roughness: 1 })));
    const path = tmat('park_path', 256, 256, P.cobble(['#e3cfa0', '#d8c18e', '#eadab0'], '#c7b07e'), 1, 1); path.map.repeat.set(2.2 / 0.9, 40 / 0.9);
    const pm = M(new THREE.PlaneGeometry(2.2, 40), path, 0, 0.008, 0, false); pm.rotation.x = -Math.PI / 2; g.add(pm);
    // hedge row, trees behind it, distant hills
    for (let x = -9; x <= 9; x += 1.5) { const h = box(1.6, 1.1, 0.9, '#3f8a3f', x, 0.55, -4.3, { round: 0.3 }); g.add(h); }
    for (let x = -9; x <= 9; x += 0.75) g.add(sph(0.35, x % 1.5 ? '#4a9a46' : '#3b823b', x, 1.08, -4.25, 8));
    for (const [x, z, t, s] of [[-2.6, -5.6, 'tree', 1.25], [2.4, -6.3, 'tree', 1.45], [-6.0, -7, 'pine', 1.6], [5.8, -8, 'pine', 1.8], [0.3, -9.5, 'tree', 1.6], [-4.2, -10, 'pine', 1.6]]) { const tr = PROPS[t](); tr.position.set(x, 0, z); tr.scale.setScalar(s); g.add(tr); }
    for (let i = 0; i < 4; i++) { const h = M(new THREE.SphereGeometry(9, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(i % 2 ? '#7cbf6a' : '#8fcc78'), -18 + i * 12, 0, -24 - (i % 2) * 4, false); h.scale.y = 0.35; g.add(h); }
    // white picket fence + flower bed in front of the hedge
    const pk = []; for (let x = -8; x <= 8; x += 0.2) { if (Math.abs(x) < 1.0) continue; pk.push({ x, y: 0.42, z: -3.55, sx: 0.08, sy: 0.84, sz: 0.04 }); }
    g.add(inst(UBOX(), pk, { material: mat('#fbf8f0') }));
    const tips = pk.map(q => ({ x: q.x, y: 0.87, z: -3.55, sx: 0.056, sy: 0.1, sz: 0.04, ry: Math.PI / 4 })); g.add(inst(new THREE.ConeGeometry(1, 1, 4), tips, { material: mat('#fbf8f0') }));
    for (const s of [-1, 1]) { g.add(bx(7, 0.06, 0.03, '#fbf8f0', s * 4.5, 0.62, -3.58)); g.add(bx(7, 0.06, 0.03, '#fbf8f0', s * 4.5, 0.3, -3.58)); g.add(bx(0.14, 1.05, 0.14, '#fbf8f0', s * 1.0, 0.52, -3.55)); g.add(sph(0.08, '#fbf8f0', s * 1.0, 1.1, -3.55, 8)); }
    for (const s of [-1, 1]) { const x0 = s < 0 ? -6 : 1.1, x1 = s < 0 ? -1.1 : 6;
      g.add(box(x1 - x0, 0.16, 0.7, '#6b4a2e', (x0 + x1) / 2, 0.08, -3.05, { round: 0.06 }));
      const st = []; for (let x = x0; x <= x1; x += 0.22) st.push({ x, y: 0.08, z: -2.68, sx: 0.12, sy: 0.08, sz: 0.1, c: pick(['#d9d2c5', '#c9c0b0', '#e6dfd2']) }); g.add(inst(new THREE.SphereGeometry(1, 7, 5), st));
      const fl = [], lv = [];
      for (let x = x0 + 0.1; x < x1 - 0.05; x += 0.13) for (const z of [-3.25, -3.05, -2.85]) { const h = 0.3 + rnd() * 0.25; lv.push({ x: x + (rnd() - 0.5) * 0.05, y: 0.2 + h * 0.4, z, sx: 0.08, sy: h * 0.5, sz: 0.08, c: pick(['#3f8a3f', '#4f9d4f']) });
        fl.push({ x: x + (rnd() - 0.5) * 0.06, y: 0.18 + h, z: z + (rnd() - 0.5) * 0.06, sx: 0.06, c: pick(['#f05a5a', '#f5c542', '#f29bb5', '#ffffff', '#b07ae0', '#ff8c3a']) }); }
      g.add(inst(new THREE.SphereGeometry(1, 6, 5), lv)); g.add(inst(new THREE.SphereGeometry(1, 7, 5), fl, { mat: { roughness: 0.6 } }));
    }
    // lamp post (left), bench + bin (right), bird bath at the back of the path
    const l = grp(-1.75, 0, -2.6); l.add(cyl(0.12, 0.14, 0.25, '#2b3a33', 0, 0.12, 0, 8)); l.add(cyl(0.045, 0.055, 2.6, '#2b3a33', 0, 1.4, 0, 8));
    l.add(bx(0.5, 0.04, 0.04, '#2b3a33', 0, 2.7, 0)); for (const s of [-1, 1]) { l.add(M(new THREE.CylinderGeometry(0.1, 0.07, 0.24, 6), glow('#ffe2a0', 0.8), s * 0.24, 2.58, 0, false)); l.add(cone(0.13, 0.12, '#2b3a33', s * 0.24, 2.75, 0, 6)); }
    g.add(l);
    const bn = PROPS.bench(); bn.position.set(2.0, 0, -2.75); g.add(bn);
    const bin = grp(3.0, 0, -2.75); bin.add(cyl(0.2, 0.18, 0.7, '#2f5d4a', 0, 0.35, 0, 10)); bin.add(cyl(0.22, 0.22, 0.05, '#24483a', 0, 0.72, 0, 10)); g.add(bin);
    const bb = grp(0, 0, -4.0); bb.add(cyl(0.12, 0.2, 0.75, '#d9d2c5', 0, 0.38, 0, 10)); bb.add(cyl(0.38, 0.22, 0.14, '#e6dfd2', 0, 0.82, 0, 14)); bb.add(cyl(0.32, 0.32, 0.02, mat('#8fd0f0', { roughness: 0.1 }), 0, 0.88, 0, 14)); g.add(bb);
    const bird = PROPS.bird({ color: '#c97b5a' }); bird.position.set(0.25, 0.86, -4.0); bird.scale.setScalar(0.6); bird.rotation.y = -0.8; g.add(bird);
    return { g, bg: '#9fd6ff', bgTex: skyTex('park', [[0, '#6cb6ee'], [0.65, '#cdeafc'], [1, '#fff3d6']], { clouds: 'rgba(255,255,255,0.92)' }), fog: ['#dceffc', 16, 40] };
  },

  // ---------------------------------------------------------------- classroom
  classroom: (p) => {
    seed(71); const g = new THREE.Group();
    room(g, { wall: wallMat('class_wall', P.plaster('#f6dfa8', 0.6), 1.2), dado: { h: 1.0, m: tmat('class_dado', 256, 256, P.panel('#c08f5c', '#9a6d40', '#d8aa76'), 40 / 0.6, 1) }, rail: '#9a6d40', skirt: '#7a5232',
      floor: floorMat('class_floor', P.planks(['#d6b080', '#cba574', '#dcb98a']), 2.4) });
    // chalkboard with text, chalk tray
    g.add(bx(2.7, 1.4, 0.06, '#7a4a25', 0, 2.3, WZ + 0.03, false));
    const bt = textTexture(p.text || '', { w: 1024, h: 512, bg: '#2f5a45', fg: '#ffffff', font: '700 110px "Baloo 2", sans-serif' });
    g.add(plane(2.55, 1.25, new THREE.MeshStandardMaterial({ map: bt, roughness: 0.9 }), 0, 2.3, WZ + 0.065));
    g.add(bx(2.6, 0.05, 0.12, '#7a4a25', 0, 1.6, WZ + 0.08)); for (const [x, c] of [[-0.6, '#ffffff'], [-0.45, '#f6c85f'], [0.7, '#f29bb5']]) { const ch = cyl(0.012, 0.012, 0.09, c, x, 1.64, WZ + 0.08, 6); ch.rotation.z = Math.PI / 2; g.add(ch); }
    g.add(bx(0.2, 0.08, 0.07, '#a8743f', 0.4, 1.66, WZ + 0.08));
    // alphabet strip
    const ab = ctex('alphabet', 1024, 96, (x, w, h) => { const L = 'ABCDEFGHIJ'; const cs = ['#e63946', '#f4a261', '#e9c46a', '#2a9d8f', '#457b9d', '#8e44ad', '#e76f51', '#43aa8b', '#f28482', '#277da1'];
      for (let i = 0; i < 10; i++) { x.fillStyle = cs[i]; x.fillRect(i * w / 10 + 4, 4, w / 10 - 8, h - 8); x.fillStyle = '#fff'; x.font = '800 64px "Baloo 2", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(L[i] + L[i].toLowerCase(), i * w / 10 + w / 20, h / 2 + 4); } });
    g.add(plane(3.2, 0.3, new THREE.MeshStandardMaterial({ map: ab, roughness: 0.8 }), 0, 3.25, WZ + 0.02));
    wallClock(g, 0, 3.75, WZ, 0.5, '#c0392b');
    // world map + poster + kids' drawings
    poster(g, (x, w, h, r) => { x.fillStyle = '#7fc4e8'; x.fillRect(0, 0, w, h); x.fillStyle = '#8bc34a'; for (const [cx, cy, rx, ry] of [[60, 60, 40, 30], [70, 120, 22, 36], [140, 55, 34, 24], [150, 115, 26, 34], [210, 70, 30, 26], [215, 140, 20, 14]]) { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0.3, 0, 7); x.fill(); }
      x.strokeStyle = '#a8743f'; x.lineWidth = 8; x.strokeRect(0, 0, w, h); }, 'worldmap', -1.95, 2.3, 0.85, 0.6);
    poster(g, (x, w, h) => { x.fillStyle = '#fff6d6'; x.fillRect(0, 0, w, h); x.fillStyle = '#e63946'; x.font = '800 60px "Baloo 2", sans-serif'; x.textAlign = 'center'; x.fillText('READ!', w / 2, 80);
      for (let i = 0; i < 3; i++) { x.fillStyle = ['#2a9d8f', '#f4a261', '#457b9d'][i]; x.fillRect(40 + i * 62, 130, 50, 140 - i * 15); } }, 'read', 1.95, 2.35, 0.55, 0.75);
    for (const [x, y, c, k] of [[1.75, 1.55, '#fffaf0', 0], [2.3, 1.62, '#fff0f5', 1], [-2.25, 1.6, '#f0fff4', 2]]) { const t = ctex('kid' + k, 128, 100, (q, w, h) => { q.fillStyle = c; q.fillRect(0, 0, w, h); q.fillStyle = ['#f5c542', '#e63946', '#2a9d8f'][k]; q.beginPath(); q.arc(40, 40, 22, 0, 7); q.fill(); q.fillStyle = '#4f9d4f'; q.fillRect(0, 80, w, 20); q.fillStyle = '#7a4a25'; q.fillRect(80, 40, 30, 40); q.fillStyle = '#e63946'; q.beginPath(); q.moveTo(74, 42); q.lineTo(95, 20); q.lineTo(116, 42); q.fill(); });
      const pp = plane(0.36, 0.28, new THREE.MeshStandardMaterial({ map: t }), x, y, WZ + 0.05); pp.rotation.z = (k - 1) * 0.06; g.add(pp); g.add(sph(0.015, '#d33', x, y + 0.12, WZ + 0.06, 6)); }
    // cabinet with globe (left), bookshelf (right), windows at the sides
    cabinet(g, 0.95, 0.85, 0.45, '#c08f5c', -1.95, 0, -3.15, { doors: 2, top: '#9a6d40' });
    const gl = grp(-1.85, 0.89, -3.15); gl.add(cyl(0.1, 0.12, 0.04, '#7a4a25', 0, 0.02, 0, 10)); gl.add(cyl(0.015, 0.015, 0.12, '#7a4a25', 0, 0.09, 0, 6));
    const ball = M(new THREE.SphereGeometry(0.2, 20, 14), tmat('globe', 256, 128, (x, w, h) => { x.fillStyle = '#4fa3d9'; x.fillRect(0, 0, w, h); x.fillStyle = '#8bc34a'; for (const [cx, cy, rx, ry] of [[40, 40, 25, 20], [50, 85, 14, 25], [120, 40, 30, 18], [130, 80, 18, 24], [200, 50, 24, 18], [210, 100, 14, 10]]) { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill(); } }), 0, 0.36, 0); ball.rotation.z = 0.4; gl.add(ball);
    const ar = M(new THREE.TorusGeometry(0.23, 0.012, 6, 24, Math.PI), mat('#c79a45'), 0, 0.36, 0, false); ar.rotation.set(0, Math.PI / 2, 0.4 + Math.PI / 2); gl.add(ar); g.add(gl);
    g.add(bx(0.2, 0.08, 0.14, '#e63946', -2.25, 0.93, -3.12)); g.add(bx(0.18, 0.06, 0.13, '#2a9d8f', -2.25, 1.0, -3.12)); g.add(sph(0.06, '#d62828', -1.55, 0.95, -3.1, 10));
    bookshelf(g, 2.0, -3.2, 1.0, 1.05, 0.34, '#c08f5c', 2, { back: '#9a6d40' });
    plantPot(g, 2.2, -3.2, 1.06, 0.55, 'flower', '#e76f51');
    for (const s of [-1, 1]) windowFull(g, s * 3.35, 2.3, 1.0, 1.6, { view: 'day', frame: '#ffffff', bars: [1, 2] });
    for (const s of [-1, 1]) { const d = PROPS.desk(); d.scale.setScalar(0.7); d.position.set(s * 3.9, 0, 0.5); g.add(d); }
    for (const x of [-1.3, 1.3]) { g.add(cyl(0.005, 0.005, 0.4, '#555', x, 4.0, -2.65, 4)); g.add(bx(1.0, 0.06, 0.3, '#e6e6e6', x, 3.78, -2.65, false)); g.add(bx(0.94, 0.02, 0.24, glow('#fff8e6', 1.4), x, 3.745, -2.65, false)); }
    return { g, bg: '#f6dfa8', fog: ['#f6dfa8', 14, 30] };
  },

  // ---------------------------------------------------------------- lab
  lab: (p) => {
    seed(81); const g = new THREE.Group(); const wc = p.wall || '#bfe3dc';
    room(g, { wall: wallMat('lab_wall' + wc, P.plaster(wc, 0.4), 1.2), dado: { h: 1.2, m: tmat('lab_tiles', 256, 256, P.grid('#f4f8f6', '#c9d6d2', 4), 40 / 0.6, 2) }, rail: '#2f7f7a', skirt: '#2f7f7a',
      floor: floorMat('lab_floor', P.checker('#8aa0b2', '#9fb3c2', 2), 1.2, { roughness: 0.5 }) });
    // whiteboard with text (left of centre)
    g.add(bx(1.7, 1.1, 0.05, '#c9d1d6', 0, 2.5, WZ + 0.025, false));
    const bt = textTexture(p.text || '', { w: 1024, h: 600, bg: '#ffffff', fg: '#2f3a48', font: '700 110px "Baloo 2", sans-serif' });
    g.add(plane(1.6, 1.0, new THREE.MeshStandardMaterial({ map: bt, roughness: 0.4 }), 0, 2.5, WZ + 0.055));
    g.add(bx(1.6, 0.04, 0.08, '#c9d1d6', 0, 1.94, WZ + 0.06)); g.add(bx(0.12, 0.04, 0.04, '#2f6fb3', 0.35, 1.98, WZ + 0.06)); g.add(bx(0.12, 0.04, 0.04, '#d64545', 0.5, 1.98, WZ + 0.06));
    // lab bench with equipment (right of centre)
    const bench = grp(1.25, 0, -3.05); bench.add(bx(2.4, 0.86, 0.66, '#eef1f4', 0, 0.43, 0)); bench.add(bx(2.48, 0.06, 0.72, '#2f3a48', 0, 0.89, 0));
    for (let i = 0; i < 4; i++) { bench.add(bx(0.55, 0.7, 0.02, '#dde3e8', -0.9 + i * 0.6, 0.43, 0.34, false)); bench.add(bx(0.12, 0.025, 0.03, '#8f9aa3', -0.9 + i * 0.6, 0.7, 0.36, false)); }
    g.add(bench);
    const liquids = ['#7ee0a0', '#ff8fb1', '#8fc8ff', '#ffd36b', '#c59bff'];
    for (let i = 0; i < 4; i++) { const f = PROPS.flask(); f.position.set(0.35 + i * 0.32, 0.92, -2.95 + (i % 2) * 0.1); f.children[0].material = new THREE.MeshStandardMaterial({ color: liquids[i], transparent: true, opacity: 0.85, emissive: liquids[i], emissiveIntensity: 0.45 }); g.add(f); }
    // microscope
    const ms = grp(1.85, 0.92, -3.1); ms.add(bx(0.24, 0.04, 0.3, '#2f3a48', 0, 0.02, 0)); ms.add(bx(0.06, 0.32, 0.06, '#2f3a48', 0, 0.2, -0.1)); const tb = cyl(0.035, 0.035, 0.26, '#e8e8e8', 0, 0.32, 0.0, 10); tb.rotation.x = 0.5; ms.add(tb); ms.add(bx(0.14, 0.02, 0.14, '#555', 0, 0.12, 0.03)); g.add(ms);
    // test-tube rack
    const tr = grp(2.25, 0.92, -3.0); tr.add(bx(0.36, 0.04, 0.1, '#c08f5c', 0, 0.1, 0)); tr.add(bx(0.36, 0.02, 0.1, '#c08f5c', 0, 0.01, 0));
    for (let i = 0; i < 5; i++) { tr.add(cyl(0.016, 0.016, 0.2, mat('#e8f4f8', { transparent: true, opacity: 0.6 }), -0.14 + i * 0.07, 0.12, 0, 6)); tr.add(cyl(0.015, 0.015, 0.08, glow(liquids[i], 0.5), -0.14 + i * 0.07, 0.06, 0, 6)); }
    g.add(tr);
    // shelves of jars above the bench
    const jars = [], lids = [];
    for (const [sy, n] of [[1.55, 7], [2.05, 6], [2.55, 7]]) { g.add(bx(1.4, 0.04, 0.26, '#c9d1d6', 1.65, sy, WZ + 0.13)); for (const s of [-1, 1]) g.add(bx(0.03, 0.12, 0.2, '#8f9aa3', 1.65 + s * 0.6, sy - 0.07, WZ + 0.1, false));
      for (let i = 0; i < n; i++) { const h = 0.12 + rnd() * 0.12, r = 0.05 + rnd() * 0.03, x = 1.0 + (i + 0.5) * 1.3 / n; jars.push({ x, y: sy + 0.02 + h / 2, z: WZ + 0.14, sx: r, sy: h, sz: r, c: pick(liquids) }); lids.push({ x, y: sy + 0.03 + h, z: WZ + 0.14, sx: r * 1.05, sy: 0.025, sz: r * 1.05, c: '#5a6570' }); } }
    g.add(inst(new THREE.CylinderGeometry(1, 1, 1, 10), jars, { material: new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, roughness: 0.2, emissive: '#223333', emissiveIntensity: 0.3 }) }));
    g.add(inst(new THREE.CylinderGeometry(1, 1, 1, 10), lids));
    // periodic table poster
    poster(g, (x, w, h) => { x.fillStyle = '#fdfaf0'; x.fillRect(0, 0, w, h); const cs = ['#f28482', '#f6bd60', '#84a59d', '#8ecae6', '#cdb4db'];
      for (let r = 0; r < 7; r++) for (let c = 0; c < 18; c++) { if (r === 0 && c > 0 && c < 17) continue; if ((r === 1 || r === 2) && c > 1 && c < 12) continue; x.fillStyle = cs[(c + r) % 5]; x.fillRect(6 + c * 13.7, 10 + r * 15, 12, 13); } }, 'ptable', -1.65, 2.6, 0.9, 0.45);
    // tall glass cabinet (far left), hazard sign, lab coat
    const gc = grp(-2.3, 0, -3.15); gc.add(bx(0.9, 2.0, 0.4, '#e9eef2', 0, 1.0, 0)); gc.add(bx(0.8, 1.2, 0.02, mat('#cfefff', { transparent: true, opacity: 0.35, roughness: 0.1 }), 0, 1.35, 0.21, false));
    for (const y of [0.85, 1.3, 1.75]) gc.add(bx(0.82, 0.03, 0.34, '#c9d1d6', 0, y, 0)); g.add(gc);
    const gj = []; for (const y of [0.87, 1.32, 1.77]) for (let i = 0; i < 4; i++) gj.push({ x: -2.6 + i * 0.2, y: y + 0.1, z: -3.15, sx: 0.06, sy: 0.18, sz: 0.06, c: pick(liquids) }); g.add(inst(new THREE.CylinderGeometry(1, 1, 1, 8), gj, { mat: { emissive: '#222', roughness: 0.3 } }));
    sign(g, '⚠ CAUTION', -2.3, 2.45, 0.7, 0.3, { bg: '#f6c85f', fg: '#1b1b1b', font: '800 150px "Baloo 2", sans-serif', pad: 20 });
    const coat = grp(3.35, 0, -3.2); coat.add(bx(0.55, 1.1, 0.12, '#ffffff', 0, 1.35, 0)); coat.add(bx(0.2, 0.06, 0.1, '#8f9aa3', 0, 1.92, 0)); g.add(coat);
    for (const x of [-1.3, 1.3]) { g.add(cyl(0.005, 0.005, 0.4, '#555', x, 4.0, -2.65, 4)); g.add(bx(1.0, 0.06, 0.3, '#e6e6e6', x, 3.78, -2.65, false)); g.add(bx(0.94, 0.02, 0.24, glow('#f4fbff', 1.4), x, 3.745, -2.65, false)); }
    return { g, bg: wc, fog: [wc, 14, 30] };
  },

  // ---------------------------------------------------------------- hospital
  hospital: (p) => {
    seed(91); const g = new THREE.Group();
    room(g, { wall: wallMat('hosp_wall', P.plaster('#e9f3ee', 0.3), 1.2), dado: { h: 1.0, m: mat('#9fd0c3', { roughness: 0.8 }) }, rail: '#c8955e', skirt: '#5f9f8f',
      floor: floorMat('hosp_floor', P.carpet('#d3e4e2', '#9fbcb8'), 1.0, { roughness: 0.45 }) });
    g.add(bx(40, 0.06, 0.08, '#c8955e', 0, 0.95, WZ + 0.08));
    // bed against the wall (right)
    const bed = PROPS.bed(); bed.position.set(1.55, 0, -2.98); bed.rotation.y = Math.PI / 2; bed.scale.set(0.95, 1, 0.95); g.add(bed);
    bed.traverse(o => { if (o.isMesh && o.material.color.getHexString() === '5b8fd9') o.material = mat('#7fb8d9'); if (o.isMesh && o.material.color.getHexString() === '8a5a35') o.material = mat('#c9d1d6'); });
    g.add(bx(0.06, 1.0, 1.1, '#c9d1d6', 0.55, 0.5, -2.98)); g.add(bx(0.06, 0.7, 1.1, '#c9d1d6', 2.55, 0.35, -2.98));
    windowFull(g, 1.55, 2.3, 1.3, 1.1, { view: 'day', blinds: '#f6f6f2', bars: [1, 0] });
    // monitor on a stand
    const mon = grp(0.12, 0, -3.1); mon.add(cyl(0.2, 0.22, 0.04, '#8f9aa3', 0, 0.02, 0, 10)); mon.add(cyl(0.025, 0.025, 1.35, '#8f9aa3', 0, 0.7, 0, 8)); mon.add(box(0.5, 0.4, 0.14, '#dfe5ea', 0, 1.55, 0, { round: 0.03 }));
    const ecg = ctex('ecg', 256, 200, (x, w, h) => { x.fillStyle = '#0d1f1a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#4dff9a'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, 90);
      for (let i = 0; i < 4; i++) { const o = i * 64; x.lineTo(o + 20, 90); x.lineTo(o + 26, 70); x.lineTo(o + 32, 120); x.lineTo(o + 38, 30); x.lineTo(o + 44, 100); x.lineTo(o + 64, 90); } x.stroke();
      x.fillStyle = '#4dff9a'; x.font = '700 44px monospace'; x.fillText('♥ 72', 20, 170); x.fillStyle = '#7fd4ff'; x.fillText('98%', 150, 170); });
    mon.add(plane(0.42, 0.32, new THREE.MeshStandardMaterial({ map: ecg, emissive: '#ffffff', emissiveMap: ecg, emissiveIntensity: 0.9 }), 0, 1.55, 0.072)); g.add(mon);
    // IV stand
    const iv = grp(3.4, 0, -2.7); iv.add(cyl(0.25, 0.25, 0.03, '#8f9aa3', 0, 0.06, 0, 5)); iv.add(cyl(0.018, 0.018, 1.95, '#c9d1d6', 0, 1.0, 0, 6)); iv.add(bx(0.4, 0.02, 0.02, '#c9d1d6', 0, 1.95, 0));
    iv.add(box(0.18, 0.26, 0.06, mat('#e8f6ff', { transparent: true, opacity: 0.75, roughness: 0.2 }), 0.15, 1.78, 0, { round: 0.03 })); iv.add(cyl(0.006, 0.006, 0.9, '#e8f6ff', 0.15, 1.2, 0, 4)); g.add(iv);
    // privacy curtain on a ceiling track (left edge)
    g.add(bx(2.0, 0.04, 0.04, '#c9d1d6', -2.1, 3.05, -2.6)); for (const x of [-3.0, -1.2]) g.add(cyl(0.01, 0.01, 1.2, '#c9d1d6', x, 3.65, -2.6, 4));
    const ct = tmat('hosp_curtain', 64, 64, (x, w, h) => { x.fillStyle = '#8cc0de'; x.fillRect(0, 0, w, h); x.fillStyle = '#a8d2ea'; x.fillRect(0, 0, w / 2, h); x.fillStyle = 'rgba(255,255,255,0.5)'; x.fillRect(0, 0, w, 5); }, 2, 1);
    for (let i = 0; i < 7; i++) { const f = M(new THREE.CylinderGeometry(0.09, 0.09, 2.45, 8), ct, -2.6 + i * 0.17, 1.8, -2.62 + (i % 2) * 0.05, false); g.add(f); }
    // centre: ward sign, clock, monitor; supplies shelf + poster left; balloons + flowers by the bed (right)
    sign(g, 'WARD 3', 0.15, 3.5, 0.9, 0.3, { bg: '#2f7f7a', fg: '#ffffff', font: '800 170px "Baloo 2", sans-serif', pad: 20 });
    wallClock(g, 0.15, 2.85, WZ, 0.5, '#2f7f7a');
    g.add(bx(0.9, 0.04, 0.24, '#f2f5f7', -1.05, 2.75, WZ + 0.12)); for (const s of [-1, 1]) g.add(bx(0.03, 0.14, 0.2, '#c9d1d6', -1.05 + s * 0.4, 2.67, WZ + 0.1, false));
    for (const [x, w, h, c] of [[-1.38, 0.18, 0.2, '#ffffff'], [-1.18, 0.14, 0.14, '#7fd4ff'], [-0.98, 0.1, 0.22, '#ffffff'], [-0.8, 0.16, 0.12, '#f6c85f']]) g.add(bx(w, h, 0.16, c, x, 2.77 + h / 2, WZ + 0.12));
    g.add(bx(0.06, 0.04, 0.17, '#e63946', -1.38, 2.88, WZ + 0.12, false)); g.add(cyl(0.04, 0.04, 0.16, '#d36b3c', -0.65, 2.85, WZ + 0.12, 8));
    poster(g, (x, w, h) => { x.fillStyle = '#e8f6ff'; x.fillRect(0, 0, w, h); x.fillStyle = '#1f6f9f'; x.font = '800 40px "Baloo 2", sans-serif'; x.textAlign = 'center'; x.fillText('WASH', w / 2, 60); x.fillText('YOUR HANDS', w / 2, 102);
      x.fillStyle = '#7fd4ff'; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(60 + (i % 3) * 68, 170 + Math.floor(i / 3) * 70, 22, 0, 7); x.fill(); } x.fillStyle = '#f1c9a5'; x.beginPath(); x.ellipse(w / 2, 210, 50, 34, 0, 0, 7); x.fill(); }, 'wash', -1.05, 2.1, 0.5, 0.68);
    const mc = grp(-0.55, 1.55, WZ + 0.12); mc.add(bx(0.36, 0.44, 0.22, '#ffffff', 0, 0, 0)); mc.add(bx(0.14, 0.04, 0.01, '#e63946', 0, 0, 0.115, false)); mc.add(bx(0.04, 0.14, 0.01, '#e63946', 0, 0, 0.115, false)); g.add(mc);
    g.add(box(0.14, 0.24, 0.08, '#ffffff', 0.65, 1.3, WZ + 0.05, { round: 0.02 })); g.add(bx(0.1, 0.08, 0.02, '#2a9d8f', 0.65, 1.33, WZ + 0.095, false));
    cabinet(g, 0.7, 0.8, 0.45, '#f2f5f7', -1.05, 0, -3.15, { doors: 2, top: '#c9d1d6' });
    g.add(cyl(0.05, 0.05, 0.16, mat('#d6ecf2', { transparent: true, opacity: 0.7 }), -0.85, 0.9, -3.12, 10));
    // get-well balloons tied to the bed foot + flowers
    const bl = []; for (const [bx_, by, c] of [[1.75, 2.45, '#e63946'], [2.05, 2.7, '#f6c85f'], [1.5, 2.8, '#4fa3d9']]) { bl.push({ x: bx_, y: by, z: -2.75, sx: 0.17, sy: 0.21, sz: 0.17, c }); const st = cyl(0.003, 0.003, by - 1.0, '#eeeeee', (bx_ + 2.3) / 2, (by + 1.0) / 2 - 0.2, -2.75, 3); st.rotation.z = (bx_ - 2.3) * 0.5; g.add(st); }
    g.add(inst(new THREE.SphereGeometry(1, 14, 10), bl, { mat: { roughness: 0.25 } }));
    plantPot(g, -1.25, -3.15, 0.84, 0.42, 'flower', '#7fd4ff');
    const chair = PROPS.chair(); chair.position.set(3.5, 0, -2.6); g.add(chair);
    for (const x of [-1.3, 1.3]) { g.add(cyl(0.005, 0.005, 0.4, '#555', x, 4.0, -2.65, 4)); g.add(bx(1.0, 0.06, 0.3, '#e6e6e6', x, 3.78, -2.65, false)); g.add(bx(0.94, 0.02, 0.24, glow('#f4fbff', 1.4), x, 3.745, -2.65, false)); }
    return { g, bg: '#e9f3ee', fog: ['#e9f3ee', 14, 30] };
  },

  // ---------------------------------------------------------------- ballroom
  ballroom: (p) => {
    seed(101); const g = new THREE.Group();
    room(g, { wall: wallMat('ball_wall', P.damask('#8a2a3c', '#a5404f', '#c9a24a'), 0.9), dado: { h: 1.0, m: tmat('ball_dado', 256, 256, P.panel('#f3e6c8', '#c9a24a', '#fff8e6'), 40 / 0.8, 1) },
      rail: '#d9a743', skirt: '#d9a743', crown: '#f3e6c8', ceil: 4.6, floor: floorMat('ball_floor', P.checker('#f2dfb8', '#a8703f', 2, 'rgba(255,255,255,0.15)'), 1.4, { roughness: 0.22, metalness: 0.05 }) });
    g.add(bx(40, 0.3, 0.12, '#f3e6c8', 0, 4.45, WZ + 0.06, false));
    // columns
    for (const x of [-2.45, 2.45, -5.5, 5.5]) { g.add(cyl(0.24, 0.24, 4.2, '#f6ecd6', x, 2.25, -3.15, 16)); g.add(box(0.62, 0.22, 0.62, '#d9a743', x, 0.11, -3.15, { mat: { metalness: 0.35, roughness: 0.35 } })); g.add(box(0.62, 0.22, 0.62, '#d9a743', x, 4.4, -3.15, { mat: { metalness: 0.35, roughness: 0.35 } }));
      for (let k = 0; k < 6; k++) { const fl = bx(0.03, 4.0, 0.03, '#e6d8b8', x + Math.cos(k * 1.05) * 0.24, 2.25, -3.15 + Math.sin(k * 1.05) * 0.24, false); g.add(fl); } }
    // tall windows with swag curtains
    for (const s of [-1, 1]) windowFull(g, s * 1.45, 2.35, 0.75, 2.1, { view: 'night', frame: '#f3e6c8', bars: [1, 3], curtains: '#c0392b', rod: '#d9a743', pelmet: '#d9a743', glow: 0.7 });
    // central portrait (king) in gilt frame, sconces either side
    frame(g, 0, 2.55, 0.85, 1.1, 'portrait', 0, 'gold', WZ, 0.1);
    g.add(bx(0.3, 0.12, 0.06, '#d9a743', 0, 3.27, WZ + 0.06, false));
    for (const s of [-1, 1]) sconce(g, s * 0.75, 2.05);
    chandelier(g, 0, 3.75, -2.6, 0.6, 4.0);
    // console tables with candelabra between columns at the sides
    for (const s of [-1, 1]) { const x = s * 3.9; g.add(bx(1.0, 0.05, 0.4, '#d9a743', x, 0.85, -3.15)); for (const t of [-1, 1]) g.add(bx(0.05, 0.84, 0.05, '#d9a743', x + t * 0.42, 0.42, -3.15)); candlestick(g, x, 0.875, -3.15, 0.22); g.add(sph(0.15, '#e8f0f8', x + 0.3, 1.0, -3.15, 12)); }
    g.add(new THREE.AmbientLight('#ffb070', 0.35));
    return { g, bg: '#2a1220', fog: ['#3a1a24', 14, 32], spot: true };
  },

  // ---------------------------------------------------------------- parlour (Victorian sitting room)
  parlour: (p) => {
    seed(111); const g = new THREE.Group();
    room(g, { wall: wallMat('parlour_wall', P.damask('#3f6650', '#4f7a5f', '#b8964a'), 0.8), dado: { h: 1.0, m: tmat('parlour_dado', 256, 256, P.panel('#6b3f22', '#4a2a15', '#8a5a35'), 40 / 0.7, 1) },
      rail: '#4a2a15', skirt: '#3a2010', crown: '#e8dcc0', floor: floorMat('parlour_floor', P.planks(['#7a4a28', '#6e4224', '#86532e']), 2.4) });
    rug(g, 3.8, 2.8, rugMat('parlour', ['#9b2d30', '#3a1f2a', '#d9a743', '#1f3d5a'], 'persian'), 0, -0.4);
    // fireplace
    const fp = grp(0, 0, -3.2); const marble = mat('#efe5d2', { roughness: 0.4 });
    fp.add(bx(1.7, 1.2, 0.36, marble, 0, 0.6, 0)); fp.add(bx(0.86, 0.78, 0.38, '#1a120c', 0, 0.39, 0.0)); fp.add(bx(2.0, 0.07, 0.5, marble, 0, 1.24, 0.04)); fp.add(bx(1.9, 0.1, 0.44, '#d9cbb0', 0, 1.18, 0.02));
    for (const s of [-1, 1]) fp.add(bx(0.18, 1.12, 0.42, '#e2d6c0', s * 0.68, 0.56, 0.02));
    fp.add(bx(1.0, 0.04, 0.6, '#2a2a2a', 0, 0.02, 0.35));
    const logs = cyl(0.06, 0.06, 0.55, '#5a3418', 0, 0.1, 0.25, 8); logs.rotation.z = Math.PI / 2; fp.add(logs); const lg2 = cyl(0.055, 0.055, 0.5, '#4a2a12', 0.05, 0.16, 0.22, 8); lg2.rotation.set(0, 0.3, Math.PI / 2); fp.add(lg2);
    const fb = ctex('firebox', 64, 64, (x, w, h) => { const gr = x.createRadialGradient(w / 2, h, 4, w / 2, h, h); gr.addColorStop(0, '#ff8a2a'); gr.addColorStop(0.5, '#a8320e'); gr.addColorStop(1, '#1a0c06'); x.fillStyle = gr; x.fillRect(0, 0, w, h); });
    fp.add(plane(0.8, 0.72, new THREE.MeshBasicMaterial({ map: fb }), 0, 0.38, 0.192));
    for (const [fx, fh, fr, c, z] of [[-0.16, 0.34, 0.1, '#ff5a14', 0.24], [0.0, 0.46, 0.13, '#ff7a1e', 0.25], [0.16, 0.32, 0.1, '#ff5a14', 0.24], [-0.06, 0.26, 0.07, '#ffb43a', 0.3], [0.08, 0.22, 0.06, '#ffd060', 0.31]]) { const f = cone(fr, fh, mat(c, { emissive: c, emissiveIntensity: 0.9, roughness: 1 }), fx, 0.17 + fh / 2, z, 8); f.castShadow = false; fp.add(f); }
    const emb = []; for (let i = 0; i < 9; i++) emb.push({ x: -0.25 + i * 0.06, y: 0.07, z: 0.22 + (i % 3) * 0.04, sx: 0.035, c: i % 2 ? '#ff6a1a' : '#ffa030' }); fp.add(inst(new THREE.SphereGeometry(1, 6, 4), emb, { material: mat('#ffffff', { emissive: '#ff6a1a', emissiveIntensity: 0.8 }), cast: false }));
    plight(fp, '#ff9a4a', 3.0, 4.5, 0, 0.5, 0.6);
    g.add(fp);
    // mantel: clock, candlesticks, vases
    const mcl = grp(0, 1.27, -3.15); mcl.add(box(0.36, 0.34, 0.16, '#4a2a15', 0, 0.17, 0, { round: 0.05 })); mcl.add(sph(0.12, '#4a2a15', 0, 0.34, 0, 12)); const face = cyl(0.11, 0.11, 0.02, '#f6efe0', 0, 0.2, 0.08, 18); face.rotation.x = Math.PI / 2; mcl.add(face);
    mcl.add(bx(0.01, 0.08, 0.01, '#111', 0, 0.23, 0.095, false)); const hd = bx(0.01, 0.06, 0.01, '#111', 0.02, 0.2, 0.095, false); hd.rotation.z = -1.2; mcl.add(hd); g.add(mcl);
    for (const s of [-1, 1]) { candlestick(g, s * 0.75, 1.275, -3.12, 0.2); g.add(sph(0.08, '#2f6b8a', s * 0.42, 1.36, -3.15, 12)); g.add(cyl(0.03, 0.05, 0.12, '#2f6b8a', s * 0.42, 1.46, -3.15, 10)); }
    // gilt mirror above
    const mf = grp(0, 2.3, WZ + 0.03); mf.add(bx(1.05, 1.15, 0.06, gold(), 0, 0, 0, false));
    const mm = tmat('mirror', 64, 128, (x, w, h) => { const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#d7e3e6'); gr.addColorStop(0.5, '#9fb4bb'); gr.addColorStop(1, '#c4d4d8'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.moveTo(8, 0); x.lineTo(22, 0); x.lineTo(6, 50); x.lineTo(0, 50); x.fill(); }, 1, 1, { roughness: 0.1, metalness: 0.2 });
    mf.add(plane(0.85, 0.95, mm, 0, 0, 0.035)); mf.add(sph(0.08, gold(), 0, 0.62, 0.02, 10)); g.add(mf);
    // portraits, sconces
    frame(g, -1.6, 2.35, 0.55, 0.72, 'portrait', 2, 'gold', WZ, 0.08); frame(g, 1.6, 2.35, 0.55, 0.72, 'portrait', 3, 'gold', WZ, 0.08);
    frame(g, 1.6, 3.2, 0.5, 0.36, 'horse', 0, 'gold', WZ, 0.05);
    for (const s of [-1, 1]) sconce(g, s * 0.82, 2.0);
    // window with heavy curtains (left edge), armchair (right), side table with oil lamp
    windowFull(g, -2.85, 2.2, 0.9, 1.6, { view: 'dusk', frame: '#e8dcc0', bars: [1, 2], curtains: '#8b2d3a', rod: '#d9a743', pelmet: '#6b1f2a', long: true, glow: 0.6 });
    armchair(g, 2.25, -2.95, '#8b2d3a');
    sideTable(g, -1.55, -3.1, 0.68, 0.46, '#5a3418');
    const ol = grp(-1.55, 0.7, -3.1); ol.add(sph(0.09, '#2f6b4f', 0, 0.08, 0, 12)); ol.add(cyl(0.02, 0.03, 0.08, brass(), 0, 0.18, 0, 8)); ol.add(sph(0.1, mat('#ffe2a8', { emissive: '#ffb84a', emissiveIntensity: 1.3, transparent: true, opacity: 0.9 }), 0, 0.3, 0, 14)); ol.add(cyl(0.03, 0.04, 0.12, mat('#f6efe0', { transparent: true, opacity: 0.6 }), 0, 0.44, 0, 10));
    g.add(ol);
    g.add(bx(0.18, 0.04, 0.13, '#7b241c', -1.45, 0.72, -3.0));
    // fern on a stand, books on a small shelf
    g.add(cyl(0.12, 0.15, 0.85, '#5a3418', 3.4, 0.425, -2.9, 10)); plantPot(g, 3.4, -2.9, 0.85, 0.8, 'fern', '#b87a4a');
    bookshelf(g, -3.9, -3.15, 0.9, 1.9, 0.34, '#5a3418', 4, { back: '#3a2010' });
    g.add(new THREE.AmbientLight('#ffb878', 0.35));
    return { g, bg: '#22160f', fog: ['#2a1c12', 14, 30], spot: true };
  },

  // ---------------------------------------------------------------- tavern
  tavern: (p) => {
    seed(121); const g = new THREE.Group(); const beam = '#4a2c16';
    room(g, { wall: wallMat('tavern_wall', P.plaster('#ecd4a4'), 1.4), skirt: beam, crown: null, floor: floorMat('tavern_floor', P.planks(['#6b4224', '#5e3a1f', '#74492a'], 'rgba(20,10,0,0.5)', 6), 2.6) });
    // timber framing on the wall
    for (const x of [-3.6, -2.1, 2.1, 3.6]) g.add(bx(0.2, 4.2, 0.12, beam, x, 2.1, WZ + 0.06));
    for (const y of [0.9, 3.4]) g.add(bx(40, 0.2, 0.12, beam, 0, y, WZ + 0.06));
    for (const [x, s] of [[-2.85, 1], [2.85, -1]]) { const br = bx(0.14, 1.95, 0.1, beam, x, 2.15, WZ + 0.05); br.rotation.z = s * 0.66; g.add(br); }
    // ceiling beam + lanterns
    g.add(bx(40, 0.3, 0.3, beam, 0, 3.95, -2.6, false));
    for (const x of [-1.15, 1.15]) { const ln = grp(x, 3.2, -2.6); ln.add(cyl(0.008, 0.008, 0.6, '#222', 0, 0.45, 0, 4)); ln.add(cone(0.15, 0.12, '#2a2a2a', 0, 0.2, 0, 4)); ln.add(bx(0.2, 0.26, 0.2, mat('#ffcc70', { emissive: '#ffa53a', emissiveIntensity: 1.8 }), 0, 0.02, 0, false));
      for (const a of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) ln.add(bx(0.02, 0.28, 0.02, '#2a2a2a', a[0] * 0.1, 0.02, a[1] * 0.1, false)); ln.add(bx(0.24, 0.03, 0.24, '#2a2a2a', 0, -0.13, 0, false));
      g.add(ln); }
    plight(g, '#ffa850', 4.0, 7, 0, 2.9, -2.3);
    // bottle shelves behind the bar
    const bod = [], nk = [];
    for (const sy of [1.45, 1.95, 2.45]) { g.add(bx(3.6, 0.05, 0.26, '#6b4224', 0, sy, WZ + 0.13)); for (const s of [-1, 0, 1]) g.add(bx(0.05, 0.12, 0.22, beam, s * 1.2, sy - 0.08, WZ + 0.1, false));
      for (let x = -1.7; x < 1.7; x += 0.13 + rnd() * 0.06) { if (rnd() < 0.15) continue; const h = 0.18 + rnd() * 0.08, r = 0.04 + rnd() * 0.015, c = pick(['#2f6b3a', '#7a3a12', '#c98a2a', '#3a5f7a', '#5a2a3a', '#2f6b3a']);
        bod.push({ x, y: sy + 0.025 + h / 2, z: WZ + 0.14, sx: r, sy: h, sz: r, c }); nk.push({ x, y: sy + 0.025 + h + 0.04, z: WZ + 0.14, sx: r * 0.35, sy: 0.08, sz: r * 0.35, c }); } }
    g.add(inst(new THREE.CylinderGeometry(1, 1, 1, 8), bod, { mat: { roughness: 0.25, emissive: '#1a0f05', emissiveIntensity: 0.2 } })); g.add(inst(new THREE.CylinderGeometry(1, 1, 1, 6), nk, { mat: { roughness: 0.3 } }));
    // sign board
    const sb = sign(g, 'THE RED LION', 0, 3.0, 1.9, 0.42, { bg: '#2a1508', fg: '#f2c85a', frame: '#7a4a25' });
    // bar counter
    const bar = grp(0, 0, -2.86); bar.add(bx(4.6, 1.02, 0.56, '#6b3f1f', 0, 0.51, 0)); bar.add(bx(4.8, 0.08, 0.7, '#8a5a30', 0, 1.06, 0.03));
    for (let i = 0; i < 6; i++) bar.add(bx(0.62, 0.7, 0.02, '#5a3418', -1.95 + i * 0.78, 0.48, 0.29, false)); bar.add(bx(4.6, 0.1, 0.04, '#3a2010', 0, 0.06, 0.3, false)); g.add(bar);
    for (const [x, z] of [[-1.5, -2.72], [-0.6, -2.78], [0.85, -2.7], [1.9, -2.75]]) tankard(g, x, 1.1, z);
    candlestick(g, 0.1, 1.1, -2.8, 0.15);
    // barrels on a rack (right) and standing (left)
    barrel(g, 2.55, 0.36, -3.05, 0.3, 0.75, true); barrel(g, 3.25, 0.36, -3.05, 0.3, 0.75, true); barrel(g, 2.9, 0.92, -3.05, 0.3, 0.75, true);
    barrel(g, -2.75, 0.4, -3.0, 0.32, 0.8, false); g.add(cyl(0.34, 0.34, 0.04, '#7a4c26', -2.75, 0.82, -3.0, 14)); tankard(g, -2.7, 0.84, -3.0);
    // dartboard + hanging hops + small window
    const db = grp(-1.95, 2.25, WZ + 0.04); ['#1b1b1b', '#e8d8b0', '#c0392b', '#2f6b3a', '#c0392b'].forEach((c, i) => { const d = cyl(0.24 - i * 0.045, 0.24 - i * 0.045, 0.03 + i * 0.004, c, 0, 0, 0, 20); d.rotation.x = Math.PI / 2; db.add(d); }); g.add(db);
    windowFull(g, 2.85, 2.3, 0.55, 0.7, { view: 'dusk', frame: beam, bars: [1, 1], sill: true, glow: 0.7 });
    g.add(new THREE.AmbientLight('#ffb070', 0.3));
    return { g, bg: '#2a1a0e', fog: ['#2a1a0e', 14, 30], spot: true };
  },

  // ---------------------------------------------------------------- graveyard
  graveyard: (p) => {
    seed(131); const g = new THREE.Group();
    g.add(floorPlane(floorMat('grave_grass', P.grass(['#4f6b4a', '#486244', '#587553', '#435c40']), 2.0, { roughness: 1 })));
    const path = tmat('grave_path', 256, 256, P.cobble(['#8a8478', '#7d776c', '#948e82'], '#5a564e'), 1, 1); path.map.repeat.set(1.8 / 0.9, 40 / 0.9);
    const pm = M(new THREE.PlaneGeometry(1.8, 40), path, 0, 0.008, 0, false); pm.rotation.x = -Math.PI / 2; g.add(pm);
    // headstones
    const stone = (x, z, kind, s = 1, ry = 0, c = '#9a9a9f') => { const h = grp(x, 0, z); h.rotation.y = ry; h.scale.setScalar(s);
      if (kind === 'round') { h.add(bx(0.55, 0.7, 0.14, c, 0, 0.35, 0)); const t = cyl(0.275, 0.275, 0.14, c, 0, 0.7, 0, 16); t.rotation.x = Math.PI / 2; h.add(t); h.add(bx(0.4, 0.04, 0.01, '#6f6f75', 0, 0.62, 0.075, false)); h.add(bx(0.3, 0.03, 0.01, '#6f6f75', 0, 0.52, 0.075, false)); }
      else if (kind === 'cross') { h.add(bx(0.14, 1.0, 0.12, c, 0, 0.5, 0)); h.add(bx(0.5, 0.14, 0.12, c, 0, 0.72, 0)); h.add(bx(0.4, 0.14, 0.3, c, 0, 0.07, 0)); }
      else if (kind === 'obelisk') { h.add(bx(0.4, 0.25, 0.4, c, 0, 0.125, 0)); h.add(cyl(0.12, 0.17, 1.3, c, 0, 0.9, 0, 4)); h.children[1].rotation.y = Math.PI / 4; const tp = cone(0.12, 0.2, c, 0, 1.65, 0, 4); tp.rotation.y = Math.PI / 4; h.add(tp); }
      else { h.add(bx(0.5, 0.6, 0.12, c, 0, 0.3, 0)); h.add(bx(0.56, 0.08, 0.16, c, 0, 0.62, 0)); }
      h.add(sph(0.09, '#5f7d4a', 0.18, 0.04, 0.08, 6)); g.add(h); return h; };
    stone(-1.5, -2.7, 'round', 1.1, 0.1); stone(1.45, -2.75, 'cross', 1.0, -0.12, '#a7a5a0'); stone(-0.55, -3.6, 'flat', 0.9, 0.05, '#8f8d95'); stone(0.7, -3.4, 'round', 0.85, -0.1, '#a19c94');
    stone(2.4, -3.3, 'obelisk', 1.1, 0, '#9fa0a8'); stone(-2.5, -3.5, 'cross', 1.1, 0.2, '#8f8d95'); stone(-3.5, -2.8, 'round', 1.0, 0.1); stone(3.5, -2.6, 'flat', 1.0, -0.2, '#a19c94');
    stone(-1.2, -5.2, 'round', 0.9); stone(1.6, -5.6, 'cross', 1.0); stone(-3.0, -6.0, 'obelisk', 1.0); stone(3.6, -5.0, 'round', 0.9);
    // flowers at a grave
    produce(g, -1.75, -1.25, 0.0, -2.45, 0.08, 0.04, ['#f05a5a', '#f5c542', '#ffffff'], 1);
    // iron fence with spear tips
    const bars = [], tips = []; for (let x = -9; x <= 9; x += 0.18) { if (Math.abs(x) < 0.9) continue; bars.push({ x, y: 0.7, z: -4.3, sx: 0.025, sy: 1.4, sz: 0.025 }); tips.push({ x, y: 1.45, z: -4.3, sx: 0.045, sy: 0.12, sz: 0.045 }); }
    const iron = mat('#2a2630', { roughness: 0.5, metalness: 0.3 });
    g.add(inst(new THREE.CylinderGeometry(1, 1, 1, 5), bars, { material: iron })); g.add(inst(new THREE.ConeGeometry(1, 1, 4), tips, { material: iron }));
    for (const s of [-1, 1]) { g.add(bx(8.1, 0.05, 0.04, iron, s * 4.95, 1.2, -4.3)); g.add(bx(8.1, 0.05, 0.04, iron, s * 4.95, 0.3, -4.3)); g.add(bx(0.32, 1.9, 0.32, '#77737b', s * 0.95, 0.95, -4.3)); g.add(sph(0.18, '#77737b', s * 0.95, 2.05, -4.3, 10)); }
    // bare trees
    const tree = (x, z, s) => { const t = grp(x, 0, z); t.scale.setScalar(s); const bark = mat('#3b3036'); t.add(M(new THREE.CylinderGeometry(0.14, 0.26, 2.6, 7), bark, 0, 1.3, 0));
      for (const [a, y, l, r] of [[0.7, 1.9, 1.2, 0.07], [-0.8, 2.2, 1.0, 0.06], [0.3, 2.5, 0.9, 0.05], [-0.4, 1.6, 0.8, 0.05], [1.1, 2.4, 0.7, 0.04]]) { const b = M(new THREE.CylinderGeometry(r * 0.5, r, l, 5), bark, Math.sin(a) * l * 0.45, y + Math.cos(a) * l * 0.45, 0); b.rotation.z = -a; t.add(b);
        const b2 = M(new THREE.CylinderGeometry(r * 0.3, r * 0.5, l * 0.6, 4), bark, Math.sin(a) * l * 0.9 + Math.sin(a * 0.3) * 0.2, y + Math.cos(a) * l * 0.9 + 0.15, 0.05); b2.rotation.z = -a * 0.4; t.add(b2); }
      g.add(t); };
    tree(-2.6, -5.0, 1.3); tree(3.0, -6.4, 1.5); tree(-5.5, -7.5, 1.6);
    // church silhouette with lit windows, hills
    const ch = grp(1.5, 0, -13); const cm = mat('#3a3150'); ch.add(bx(4, 3.2, 2.5, cm, 0, 1.6, 0)); const roof = M(new THREE.ConeGeometry(2.4, 1.6, 4), cm, 0, 4.0, 0); roof.rotation.y = Math.PI / 4; roof.scale.z = 0.75; ch.add(roof);
    ch.add(bx(1.4, 5.6, 1.4, cm, -2.6, 2.8, 0.2)); ch.add(cone(1.0, 2.6, cm, -2.6, 6.9, 0.2, 4)); ch.add(bx(0.06, 0.6, 0.06, '#3a3150', -2.6, 8.4, 0.2)); ch.add(bx(0.35, 0.06, 0.06, '#3a3150', -2.6, 8.5, 0.2));
    for (const x of [-1.2, 0, 1.2]) ch.add(bx(0.4, 0.9, 0.05, glow('#ff9a30', 0.7), x, 1.7, 1.27, false)); ch.add(bx(0.45, 0.6, 0.05, glow('#ff9a30', 0.7), -2.6, 4.3, 0.92, false)); g.add(ch);
    for (let i = 0; i < 4; i++) { const h = M(new THREE.SphereGeometry(10, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(i % 2 ? '#3e3a5a' : '#463f62'), -20 + i * 13, 0, -20 - (i % 2) * 4, false); h.scale.y = 0.3; g.add(h); }
    // lantern on a post
    const ln = grp(-0.85, 0, -2.7); ln.add(cyl(0.05, 0.06, 1.5, '#2a2630', 0, 0.75, 0, 6)); ln.add(bx(0.28, 0.04, 0.04, '#2a2630', 0.12, 1.5, 0)); ln.add(bx(0.16, 0.22, 0.16, mat('#ffd080', { emissive: '#ffa53a', emissiveIntensity: 2.0 }), 0.24, 1.35, 0, false)); ln.add(cone(0.13, 0.1, '#2a2630', 0.24, 1.51, 0, 4));
    plight(ln, '#ffa850', 2.5, 5, 0.24, 1.3, 0.4); g.add(ln);
    // low mist
    const mist = new THREE.MeshBasicMaterial({ color: '#c9bfe0', transparent: true, opacity: 0.18, depthWrite: false });
    for (const [x, z, w] of [[-2, -4.8, 8], [2.5, -6.5, 9], [0, -9, 14]]) { const m = M(new THREE.PlaneGeometry(w, 0.9), mist, x, 0.35, z, false); g.add(m); }
    g.add(new THREE.AmbientLight('#8a7fc0', 0.55));
    return { g, bg: '#3a2f5a', bgTex: skyTex('grave', [[0, '#2a2250'], [0.45, '#6a4f86'], [0.75, '#d0849a'], [1, '#f3b886']], { moon: true, stars: true }), fog: ['#5a4a78', 9, 30], spot: true };
  },

  // ---------------------------------------------------------------- courtroom
  courtroom: (p) => {
    seed(141); const g = new THREE.Group(); const oak = '#9a6234';
    room(g, { wall: wallMat('court_wall', P.plaster('#efe0c0', 0.6), 1.4), dado: { h: 2.4, m: tmat('court_panel', 256, 256, P.panel('#a56b3a', '#7a4a25', '#c08450'), 40 / 0.8, 2) }, rail: '#7a4a25', skirt: '#5a3418', crown: '#d9c7a0',
      floor: floorMat('court_floor', P.planks(['#8a5a30', '#7e522b', '#946236']), 2.4) });
    rug(g, 1.6, 6, rugMat('court', ['#8b2232', '#5a1420', '#d9a743', '#6e1a28'], 'plain'), 0, -0.2);
    // judge's chair + bench
    const jc = grp(0, 0, -3.25); jc.add(box(0.9, 1.5, 0.18, '#7a1f2b', 0, 1.9, 0, { round: 0.08 })); jc.add(box(1.0, 0.16, 0.22, oak, 0, 2.7, 0, { round: 0.05 })); jc.add(sph(0.08, '#d9a743', 0, 2.83, 0, 10)); g.add(jc);
    const jb = grp(0, 0, -2.92); jb.add(bx(3.0, 1.35, 0.7, oak, 0, 0.675, 0)); jb.add(bx(3.2, 0.08, 0.82, '#7a4a25', 0, 1.39, 0.02));
    for (let i = 0; i < 5; i++) { jb.add(bx(0.48, 0.9, 0.02, '#8a5530', -1.2 + i * 0.6, 0.68, 0.36, false)); jb.add(bx(0.4, 0.8, 0.02, '#b07443', -1.2 + i * 0.6, 0.68, 0.37, false)); }
    jb.add(bx(3.0, 0.14, 0.04, '#5a3418', 0, 0.07, 0.36, false)); g.add(jb);
    // gavel + block, banker's lamps, papers
    g.add(cyl(0.08, 0.08, 0.04, '#5a3418', 0.35, 1.45, -2.75, 12)); const gh = cyl(0.04, 0.04, 0.16, '#6b3f1f', 0.35, 1.5, -2.75, 10); gh.rotation.z = Math.PI / 2; g.add(gh); const gs = cyl(0.012, 0.012, 0.2, '#6b3f1f', 0.35, 1.5, -2.65, 6); gs.rotation.x = Math.PI / 2; g.add(gs);
    for (const s of [-1, 1]) { const x = s * 1.05; g.add(cyl(0.06, 0.08, 0.03, brass(), x, 1.445, -2.85, 10)); g.add(cyl(0.012, 0.012, 0.22, brass(), x, 1.55, -2.85, 6)); const sh = M(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 12, 1, false, 0, Math.PI), mat('#2f7d4f', { emissive: '#2f7d4f', emissiveIntensity: 0.4, side: THREE.DoubleSide }), x, 1.67, -2.85); sh.rotation.z = Math.PI / 2; sh.rotation.y = Math.PI; g.add(sh); g.add(bx(0.24, 0.02, 0.1, glow('#fff1c4', 1.2), x, 1.63, -2.84, false)); }
    g.add(bx(0.3, 0.02, 0.22, '#f6efe0', -0.4, 1.44, -2.75)); g.add(bx(0.28, 0.02, 0.2, '#efe5cc', -0.38, 1.46, -2.76));
    // coat of arms (shield with scales) above the chair
    const arms = ctex('court_arms', 256, 288, (x, w, h) => {
      x.fillStyle = '#d9a743'; x.beginPath(); x.moveTo(30, 20); x.lineTo(w - 30, 20); x.lineTo(w - 30, h * 0.5); x.quadraticCurveTo(w - 40, h * 0.85, w / 2, h - 12); x.quadraticCurveTo(40, h * 0.85, 30, h * 0.5); x.closePath(); x.fill();
      x.fillStyle = '#1f3d6a'; x.beginPath(); x.moveTo(44, 34); x.lineTo(w - 44, 34); x.lineTo(w - 44, h * 0.5); x.quadraticCurveTo(w - 54, h * 0.8, w / 2, h - 32); x.quadraticCurveTo(54, h * 0.8, 44, h * 0.5); x.closePath(); x.fill();
      x.strokeStyle = '#f2d27a'; x.fillStyle = '#f2d27a'; x.lineWidth = 7; x.beginPath(); x.moveTo(w / 2, 70); x.lineTo(w / 2, 200); x.moveTo(70, 100); x.lineTo(w - 70, 100); x.moveTo(90, 205); x.lineTo(w - 90, 205); x.stroke();
      for (const sx of [80, w - 80]) { x.beginPath(); x.moveTo(sx - 4, 100); x.lineTo(sx - 26, 150); x.moveTo(sx + 4, 100); x.lineTo(sx + 26, 150); x.stroke(); x.beginPath(); x.arc(sx, 150, 28, 0, Math.PI); x.fill(); }
      x.beginPath(); x.arc(w / 2, 66, 10, 0, 7); x.fill(); });
    g.add(plane(0.75, 0.84, new THREE.MeshStandardMaterial({ map: arms, transparent: true, roughness: 0.45, metalness: 0.15 }), 0, 3.25, WZ + 0.03));
    // laurel-ish wreath dots around the shield
    const lv = []; for (let i = 0; i < 18; i++) { const a = Math.PI * 0.15 + i / 17 * Math.PI * 1.7; lv.push({ x: Math.sin(a) * 0.52, y: 3.2 - Math.cos(a) * 0.52, z: WZ + 0.03, sx: 0.05, sy: 0.09, sz: 0.02, rz: -a, c: '#6b8f3a' }); } g.add(inst(new THREE.SphereGeometry(1, 6, 5), lv, { cast: false }));
    // the bar railing in front of the bench, witness box and jury hint at the sides
    railing(g, -2.6, -0.75, -2.52, 0.85, '#7a4a25'); railing(g, 0.75, 2.6, -2.52, 0.85, '#7a4a25');
    const wb = grp(3.85, 0, -1.6); wb.add(bx(1.0, 1.1, 1.0, oak, 0, 0.55, 0)); wb.add(bx(1.1, 0.06, 1.1, '#7a4a25', 0, 1.12, 0)); g.add(wb);
    // tall windows high on the wall, flags, clock
    for (const s of [-1, 1]) windowFull(g, s * 2.25, 3.25, 0.8, 1.2, { view: 'day', frame: '#efe0c0', bars: [1, 2], glow: 0.6, sill: false });
    for (const s of [-1, 1]) { const x = s * 1.85; g.add(cyl(0.025, 0.025, 2.6, '#d9a743', x, 1.3, -3.1, 6)); g.add(sph(0.05, '#d9a743', x, 2.62, -3.1, 8)); g.add(bx(0.5, 0.9, 0.03, s < 0 ? '#2f5d8a' : '#8b2d3a', x + s * 0.27, 2.1, -3.1)); }
    wallClock(g, -1.05, 2.0, WZ, 0.45, '#5a3418');
    frame(g, 1.05, 2.0, 0.42, 0.55, 'portrait', 1, 'gold', WZ, 0.06);
    pendant(g, -1.3, 3.75, -2.6, 0.5, '#2f5d4a'); pendant(g, 1.3, 3.75, -2.6, 0.5, '#2f5d4a');
    return { g, bg: '#efe0c0', fog: ['#efe0c0', 14, 30] };
  },

  // ---------------------------------------------------------------- market
  market: (p) => {
    seed(151); const g = new THREE.Group();
    g.add(floorPlane(floorMat('market_cobble', P.cobble(['#b8a88e', '#a89a80', '#c4b59a', '#9c8f78'], '#7d7262'), 1.4, { roughness: 0.9 })));
    // timber-frame houses behind
    const tf = (x, w, h, c) => { const hm = tmat('tf_' + c, 256, 256, P.plaster(c), w / 1.5, h / 1.5); g.add(M(new THREE.BoxGeometry(w, h, 2), hm, x, h / 2, -7)); const bm = mat('#4a2c16');
      for (const xx of [-w / 2 + 0.1, -w / 6, w / 6, w / 2 - 0.1]) g.add(bx(0.14, h, 0.08, bm, x + xx, h / 2, -5.98, false));
      for (const y of [0.15, h * 0.45, h - 0.1]) g.add(bx(w, 0.14, 0.08, bm, x, y, -5.98, false));
      for (const s of [-1, 1]) { const br = bx(0.1, h * 0.5, 0.06, bm, x + s * w / 3, h * 0.72, -5.97, false); br.rotation.z = s * 0.5; g.add(br); }
      const roof = M(new THREE.CylinderGeometry(0.01, w * 0.62, 1.6, 4, 1), mat('#8a3b2a'), x, h + 0.75, -7); roof.rotation.y = Math.PI / 4; roof.scale.z = 0.8; g.add(roof);
      for (const dx of [-w / 3, 0, w / 3]) windowFull(g, x + dx, h * 0.72, 0.45, 0.6, { z: -6.0, frame: '#4a2c16', view: 'dusk', bars: [1, 1], glow: 0.5, sill: false }); };
    tf(-5.2, 3, 5.5, '#efe0bc'); tf(-2.1, 3.2, 6.2, '#e8c9a0'); tf(1.2, 3.2, 5.6, '#f2e4c4'); tf(4.4, 3.2, 6.4, '#e9d0a8');
    // stalls
    const stall = (x, aw, name, goods) => { const s = grp(x, 0, -3.15); const wood = mat('#8a5a30');
      s.add(bx(1.7, 0.08, 0.8, '#a8743f', 0, 0.85, 0)); s.add(bx(1.7, 0.7, 0.04, '#8a5a30', 0, 0.45, 0.38)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) s.add(bx(0.07, sz < 0 ? 2.5 : 2.2, 0.07, wood, sx * 0.82, (sz < 0 ? 2.5 : 2.2) / 2, sz * 0.36));
      const awm = tmat('mk_awn_' + aw.join(), 256, 64, (q, w, h) => { for (let i = 0; i < 8; i++) { q.fillStyle = aw[i % 2]; q.fillRect(i * w / 8, 0, w / 8, h); } }, 1, 1, { roughness: 0.9 });
      const a = M(new THREE.BoxGeometry(1.95, 0.03, 1.15), awm, 0, 2.37, 0.12); a.rotation.x = 0.28; s.add(a);
      const val = tmat('mk_val_' + aw.join(), 256, 64, (q, w, h) => { for (let i = 0; i < 8; i++) { q.fillStyle = aw[i % 2]; q.beginPath(); q.moveTo(i * w / 8, 0); q.lineTo((i + 1) * w / 8, 0); q.lineTo((i + 0.5) * w / 8, h); q.fill(); } }, 1, 1, { transparent: true, side: THREE.DoubleSide, roughness: 0.9 });
      s.add(plane(1.95, 0.2, val, 0, 2.11, 0.68));
      const st = textTexture(name, { w: 1024, h: 300, bg: '#2f2418', fg: '#f6e7c0', font: `700 170px ${SERIF}`, pad: 30 }); s.add(plane(1.0, 0.3, new THREE.MeshStandardMaterial({ map: st }), 0, 1.65, -0.38)); s.add(bx(1.06, 0.36, 0.03, '#5a3418', 0, 1.65, -0.4, false));
      g.add(s); goods(x); };
    stall(-2.15, ['#c0392b', '#f6efe2'], 'APPLES', (x) => { for (const dx of [-0.45, 0.42]) { crate(g, x + dx, 0.89, -3.2, 0.7, 0.18, 0.6, '#b98a52'); produce(g, x + dx - 0.32, x + dx + 0.32, 1.05, -3.2, 0.55, 0.065, dx < 0 ? ['#d62828', '#e63946', '#c1121f'] : ['#7cb342', '#9ccc65', '#8bc34a'], 2); } });
    stall(0.0, ['#2f6b8a', '#f2e6c8'], 'BREAD', (x) => { const it = []; for (let i = 0; i < 7; i++) it.push({ x: x - 0.65 + i * 0.21, y: 0.96, z: -3.2 + (i % 2) * 0.12, sx: 0.09, sy: 0.07, sz: 0.16, ry: 0.4 * (i % 3 - 1), c: pick(['#d9a45a', '#c98a3a', '#e8b86a']) }); for (let i = 0; i < 5; i++) it.push({ x: x - 0.5 + i * 0.25, y: 1.07, z: -3.35, sx: 0.08, sy: 0.08, sz: 0.08, c: '#b8742a' }); g.add(inst(new THREE.SphereGeometry(1, 10, 8), it)); });
    stall(2.15, ['#2f7d4f', '#f6efe2'], 'FRESH VEG', (x) => { produce(g, x - 0.75, x - 0.05, 0.89, -3.2, 0.55, 0.1, ['#6aa84f', '#7cb342'], 1); produce(g, x + 0.05, x + 0.75, 0.89, -3.2, 0.55, 0.07, ['#f4a261', '#ee8a2a'], 2); });
    // crates, sacks, barrels at the sides
    for (const [x, z, h] of [[-3.6, -2.95, 0.4], [-3.55, -2.4, 0.4], [-3.6, -2.7, 0.8]]) { crate(g, x, h - 0.4, z, 0.55, 0.38, 0.45); }
    produce(g, -3.8, -3.3, 0.38, -2.4, 0.4, 0.07, ['#e63946', '#f4a261'], 1);
    for (const [x, z] of [[3.5, -2.8], [3.85, -3.2]]) { const s = sph(0.3, '#d8c49a', x, 0.3, z, 10); s.scale.set(1, 1.3, 0.9); g.add(s); g.add(cyl(0.08, 0.12, 0.12, '#c4ae80', x, 0.72, z, 8)); }
    barrel(g, 3.4, 0.4, -3.6, 0.32, 0.8, false);
    // bunting across the square
    const bt = []; const cs = ['#e63946', '#f4a261', '#e9c46a', '#2a9d8f', '#457b9d', '#ffffff'];
    for (const [y0, z, x0, x1] of [[3.35, -2.6, -4.5, 4.5]]) { const n = 34; for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 - Math.sin(t * Math.PI * 2) ** 2 * 0.35; bt.push({ x, y: y - 0.13, z, sx: 0.12, sy: 0.22, sz: 0.01, rx: 0, rz: Math.PI, c: cs[i % cs.length] }); } }
    g.add(inst(new THREE.ConeGeometry(1, 1, 3), bt, { cast: false, mat: { side: THREE.DoubleSide } }));
    const pts = []; for (let i = 0; i <= 34; i++) { const t = i / 34; pts.push(new THREE.Vector3(-4.5 + 9 * t, 3.35 - Math.sin(t * Math.PI * 2) ** 2 * 0.35, -2.6)); }
    g.add(M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.008, 4), mat('#f6efe2'), 0, 0, 0, false));
    return { g, bg: '#bfe3ff', bgTex: skyTex('market', [[0, '#79b8ea'], [0.6, '#cfe6f6'], [1, '#ffe8c4']], { clouds: 'rgba(255,255,255,0.9)' }), fog: ['#e8efe8', 16, 40] };
  },

  // ---------------------------------------------------------------- newsroom (old newspaper office)
  newsroom: (p) => {
    seed(161); const g = new THREE.Group();
    room(g, { wall: wallMat('news_wall', P.stripe('#efe3c4', '#e6d6b0', '#d9c69c'), 0.6), dado: { h: 1.1, m: tmat('news_dado', 256, 256, P.panel('#4f6f52', '#3a553d', '#67896a'), 40 / 0.8, 1) }, rail: '#3a2a1a', skirt: '#2a1e12', crown: '#3a2a1a',
      floor: floorMat('news_floor', P.planks(['#8a6440', '#7e5a38', '#946c46']), 2.4) });
    rug(g, 3.0, 2.2, rugMat('news', ['#7a3a2a', '#3a2018', '#d9a743', '#2f4f3a'], 'geo'), 0, -0.3);
    // masthead sign
    sign(g, p.text || 'THE DAILY', 0, 3.25, 2.9, 0.55, { bg: '#1b2a20', fg: '#f2c85a', frame: '#d9a743', font: `900 170px ${SERIF}` });
    // framed front pages
    const fp = (x, y, head, v) => { g.add(bx(0.62, 0.8, 0.04, '#2a1e12', x, y, WZ + 0.02, false)); g.add(plane(0.54, 0.72, new THREE.MeshStandardMaterial({ map: newspaperTex(head, v), roughness: 0.9 }), x, y, WZ + 0.045)); };
    fp(-1.8, 2.2, 'EXTRA!|EXTRA!', 0); fp(1.8, 2.2, 'IT WORKS!', 1); fp(-2.6, 2.1, 'BIG NEWS', 2); fp(2.6, 2.1, 'PEACE|AT LAST', 0);
    wallClock(g, 0, 2.45, WZ, 0.55, '#2a1e12');
    poster(g, (x, w, h) => { x.fillStyle = '#f4ead2'; x.fillRect(0, 0, w, h); x.fillStyle = '#8a2a2a'; x.fillRect(0, 0, w, 44); x.fillStyle = '#fff'; x.font = `700 30px ${SERIF}`; x.textAlign = 'center'; x.fillText('APRIL 1899', w / 2, 32);
      x.fillStyle = '#3a2a1a'; x.font = `600 18px ${SERIF}`; for (let i = 0; i < 30; i++) x.fillText(String(i + 1), 24 + (i % 7) * 35, 76 + Math.floor(i / 7) * 34); x.strokeStyle = '#8a2a2a'; x.lineWidth = 3; x.beginPath(); x.arc(24 + 3 * 35, 70 + 2 * 34, 15, 0, 7); x.stroke(); }, 'calendar', 1.0, 2.85, 0.42, 0.55);
    frame(g, -1.0, 2.85, 0.6, 0.42, 'sea', 1, '#2a1e12', WZ, 0.04);
    // drying line of fresh pages under the ceiling
    const dl = []; for (let i = 0; i < 9; i++) { const x = -2.2 + i * 0.55, y = 3.98 - Math.sin((i / 8) * Math.PI) * 0.12; dl.push(x); const pg = plane(0.34, 0.44, new THREE.MeshStandardMaterial({ map: newspaperTex(['EXTRA!', 'SCANDAL!', 'GOLD!|FOUND', 'VICTORY!'][i % 4], i % 3), side: THREE.DoubleSide, roughness: 0.9 }), x, y - 0.24, -2.75); pg.rotation.z = (i % 2 - 0.5) * 0.08; g.add(pg); g.add(bx(0.03, 0.06, 0.02, '#c79a45', x, y - 0.02, -2.74, false)); }
    const dlc = new THREE.CatmullRomCurve3([-2.6, -1, 0, 1, 2.6].map(x => new THREE.Vector3(x, 3.98 - Math.cos(x / 2.6 * Math.PI / 2) * 0.12, -2.76))); g.add(M(new THREE.TubeGeometry(dlc, 30, 0.006, 4), mat('#6b5030'), 0, 0, 0, false));
    // pigeonhole cabinet in the middle
    const ph = grp(0, 0, -3.18); ph.add(bx(1.1, 1.0, 0.4, '#6b4428', 0, 0.5, 0)); ph.add(bx(1.0, 0.6, 0.02, '#3a2414', 0, 1.25, -0.08));
    ph.add(bx(1.1, 0.04, 0.42, '#6b4428', 0, 1.0, 0)); for (let i = 0; i <= 5; i++) ph.add(bx(0.03, 0.6, 0.3, '#6b4428', -0.53 + i * 0.212, 1.3, 0)); for (const y of [1.2, 1.4, 1.6]) ph.add(bx(1.1, 0.03, 0.3, '#6b4428', 0, y, 0)); ph.add(bx(1.14, 0.04, 0.4, '#6b4428', 0, 1.61, 0));
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) if ((i + j) % 3 !== 2) ph.add(bx(0.17, 0.1 + j * 0.03, 0.22, j ? '#f1e8d2' : '#e8dcc0', -0.425 + i * 0.212, 1.27 + j * 0.2, 0.02, false));
    for (const s of [-1, 1]) { ph.add(bx(0.48, 0.38, 0.02, '#5a3418', s * 0.27, 0.5, 0.21, false)); ph.add(sph(0.025, '#c79a45', s * 0.08, 0.5, 0.23, 6)); }
    g.add(ph);
    // writer's desks against the wall
    const desk = (x, items) => { const d = grp(x, 0, -3.0); d.add(bx(1.3, 0.06, 0.66, '#7a4a28', 0, 0.76, 0)); d.add(bx(0.4, 0.73, 0.6, '#6b3f22', 0.42, 0.365, 0)); d.add(bx(0.05, 0.73, 0.6, '#6b3f22', -0.62, 0.365, 0)); for (const y of [0.25, 0.55]) d.add(bx(0.32, 0.2, 0.02, '#5a3418', 0.42, y, 0.31, false)); g.add(d); items(x); };
    desk(-1.65, (x) => { // typewriter + lamp
      const tw = grp(x - 0.1, 0.79, -2.92); tw.add(box(0.42, 0.14, 0.32, '#1b1b1b', 0, 0.07, 0, { round: 0.03 })); const roll = cyl(0.045, 0.045, 0.5, '#2a2a2a', 0, 0.17, -0.1, 10); roll.rotation.z = Math.PI / 2; tw.add(roll); tw.add(bx(0.24, 0.22, 0.005, '#fbf7ec', 0, 0.27, -0.1, false));
      const keys = []; for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) keys.push({ x: -0.16 + k * 0.04, y: 0.15, z: 0.04 + r * 0.04, sx: 0.013, sy: 0.015, sz: 0.013, c: '#e8e2d0' }); tw.add(inst(new THREE.CylinderGeometry(1, 1, 1, 6), keys, { cast: false })); g.add(tw);
      g.add(cyl(0.07, 0.09, 0.03, brass(), x + 0.4, 0.8, -3.1, 10)); g.add(cyl(0.012, 0.012, 0.3, brass(), x + 0.4, 0.95, -3.1, 6)); const sh = M(new THREE.CylinderGeometry(0.08, 0.08, 0.32, 12, 1, false, 0, Math.PI), mat('#2f7d4f', { emissive: '#2f7d4f', emissiveIntensity: 0.4, side: THREE.DoubleSide }), x + 0.4, 1.1, -3.05); sh.rotation.z = Math.PI / 2; sh.rotation.y = Math.PI; g.add(sh); g.add(bx(0.26, 0.02, 0.1, glow('#fff1c4', 1.3), x + 0.4, 1.06, -3.04, false));
      for (let i = 0; i < 4; i++) g.add(bx(0.22, 0.025, 0.3, i % 2 ? '#f1e8d2' : '#e6dcc4', x - 0.5, 0.8 + i * 0.026, -2.95)); });
    desk(1.65, (x) => { // candlestick telephone, paper spike, inkwell, stacks
      const ph2 = grp(x - 0.3, 0.79, -3.0); ph2.add(cyl(0.07, 0.08, 0.03, '#1b1b1b', 0, 0.015, 0, 12)); ph2.add(cyl(0.018, 0.018, 0.3, '#1b1b1b', 0, 0.18, 0, 8)); ph2.add(cyl(0.04, 0.03, 0.07, '#1b1b1b', 0, 0.35, 0.02, 10));
      const rc = cyl(0.02, 0.03, 0.12, '#1b1b1b', 0.08, 0.26, 0, 8); ph2.add(rc); g.add(ph2);
      g.add(cyl(0.04, 0.05, 0.02, '#555', x + 0.05, 0.8, -2.9, 8)); g.add(cyl(0.004, 0.004, 0.16, '#888', x + 0.05, 0.88, -2.9, 4)); for (let i = 0; i < 3; i++) g.add(bx(0.12, 0.004, 0.14, '#f1e8d2', x + 0.05, 0.84 + i * 0.03, -2.9));
      g.add(cyl(0.035, 0.04, 0.05, '#1b2a4a', x + 0.3, 0.815, -2.85, 8)); const qu = bx(0.01, 0.2, 0.04, '#f6efe0', x + 0.32, 0.9, -2.85); qu.rotation.z = -0.3; g.add(qu);
      for (let i = 0; i < 6; i++) g.add(bx(0.3, 0.03, 0.4, i % 2 ? '#f1e8d2' : '#e6dcc4', x + 0.4, 0.8 + i * 0.03, -3.1)); });
    // printing press (left side) + bundles of papers
    const pr = grp(-3.95, 0, -2.75); const iron = mat('#2a2d33', { roughness: 0.45, metalness: 0.35 });
    pr.add(bx(1.2, 0.3, 1.0, iron, 0, 0.15, 0)); for (const s of [-1, 1]) pr.add(bx(0.14, 1.6, 0.9, iron, s * 0.5, 1.0, 0));
    for (const [y, r] of [[0.75, 0.2], [1.2, 0.14], [1.55, 0.1]]) { const c = M(new THREE.CylinderGeometry(r, r, 0.9, 16), mat('#3a3d44', { metalness: 0.4, roughness: 0.4 }), 0, y, 0); c.rotation.z = Math.PI / 2; pr.add(c); }
    const wh = M(new THREE.TorusGeometry(0.4, 0.05, 6, 16), mat('#8a2a2a'), 0.62, 1.0, 0); wh.rotation.y = Math.PI / 2; pr.add(wh); for (let k = 0; k < 3; k++) { const sp = bx(0.04, 0.8, 0.04, '#8a2a2a', 0.62, 1.0, 0); sp.rotation.x = k * Math.PI / 3; pr.add(sp); }
    pr.add(bx(0.9, 0.02, 0.7, '#f1e8d2', 0, 0.95, 0.35)); g.add(pr);
    const bundle = (x, y, z, ry = 0) => { const b = grp(x, y, z); b.rotation.y = ry; b.add(bx(0.5, 0.22, 0.36, '#ece2c8', 0, 0.11, 0)); b.add(bx(0.52, 0.02, 0.04, '#8a6436', 0, 0.11, 0, false)); b.add(bx(0.04, 0.23, 0.38, '#8a6436', 0, 0.11, 0, false)); g.add(b); };
    bundle(2.7, 0, -3.1, 0.1); bundle(2.75, 0.22, -3.1, -0.15); bundle(2.7, 0.44, -3.12, 0.05); bundle(3.3, 0, -2.8, 0.4); bundle(-2.6, 0, -3.1, -0.1); bundle(-2.62, 0.22, -3.08, 0.2);
    // pendant lamps + extra light
    for (const x of [-1.65, 1.65]) pendant(g, x, 3.45, -2.7, 0.55, '#2f6b4f');
    plight(g, '#ffd59a', 2.2, 6, 0, 3.0, -2.2);
    return { g, bg: '#efe3c4', fog: ['#efe3c4', 14, 30] };
  },

  // ---------------------------------------------------------------- mansion_hall
  mansion_hall: (p) => {
    seed(171); const g = new THREE.Group();
    const wall = wallMat('mh_wall', P.trellis('#2f5f63', '#3f7579', '#d9a743'), 0.7);
    g.add(floorPlane(floorMat('mh_floor', P.checker('#f3e9d8', '#c98f7a', 2, 'rgba(120,90,70,0.15)'), 1.3, { roughness: 0.25 })));
    // front wall with an arched opening (ShapeGeometry with a hole)
    const sh = new THREE.Shape(); sh.moveTo(-20, -0.01); sh.lineTo(20, -0.01); sh.lineTo(20, 9); sh.lineTo(-20, 9); sh.closePath();
    const hole = new THREE.Path(); hole.moveTo(-1.3, 0); hole.lineTo(1.3, 0); hole.lineTo(1.3, 3.0); hole.absarc(0, 3.0, 1.3, 0, Math.PI, false); hole.lineTo(-1.3, 0); sh.holes.push(hole);
    const wg = new THREE.ShapeGeometry(sh, 24); const uv = wg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 0.7, uv.getY(i) / 0.7);
    const wm = new THREE.MeshStandardMaterial({ map: ctex('mh_wall_tile', 256, 256, P.trellis('#2f5f63', '#3f7579', '#d9a743')), roughness: 0.9 });
    g.add(M(wg, wm, 0, 0, WZ, false));
    for (const s of [-1, 1]) { const x0 = s * 1.3, x1 = s * 20; g.add(bx(Math.abs(x1 - x0), 1.0, 0.04, tmat('mh_dado', 256, 256, P.panel('#f3e6c8', '#c9a24a', '#fffaf0'), 18.7 / 0.8, 1), (x0 + x1) / 2, 0.5, WZ + 0.02, false)); g.add(bx(Math.abs(x1 - x0), 0.07, 0.08, '#d9a743', (x0 + x1) / 2, 1.0, WZ + 0.04, false)); g.add(bx(Math.abs(x1 - x0), 0.18, 0.06, '#f3e6c8', (x0 + x1) / 2, 0.09, WZ + 0.03, false)); }
    // arch trim + flanking columns
    const at = M(new THREE.TorusGeometry(1.36, 0.07, 8, 28, Math.PI), gold(), 0, 3.0, WZ + 0.04, false); g.add(at);
    for (const s of [-1, 1]) { g.add(bx(0.14, 3.0, 0.1, gold(), s * 1.36, 1.5, WZ + 0.04, false)); const x = s * 1.75; g.add(cyl(0.2, 0.2, 4.0, '#f6ecd6', x, 2.15, -3.15, 16)); g.add(box(0.52, 0.2, 0.52, '#d9a743', x, 0.1, -3.15, { mat: { metalness: 0.35, roughness: 0.35 } })); g.add(box(0.56, 0.22, 0.56, '#d9a743', x, 4.25, -3.15, { mat: { metalness: 0.35, roughness: 0.35 } })); }
    // stair hall behind the arch
    const hw = 1.6, bz = -7.2; const inner = wallMat('mh_inner', P.trellis('#285357', '#356a6e', '#c9a24a'), 0.7);
    for (const s of [-1, 1]) { const sw = M(new THREE.PlaneGeometry(4.0, 8), inner, s * hw, 4, (WZ + bz) / 2, false); sw.rotation.y = -s * Math.PI / 2; g.add(sw); }
    g.add(plane(2 * hw, 8, inner, 0, 4, bz));
    const steps = 12, rise = 0.2, run = 0.22, z0 = -3.55, sw = 2.3;
    for (let i = 0; i < steps; i++) { const y = (i + 1) * rise, z = z0 - i * run; g.add(bx(sw + 0.4, rise, run + 0.02, '#f3e9d8', 0, y - rise / 2, z - run / 2)); g.add(bx(1.2, 0.02, run + 0.02, '#9b2d30', 0, y + 0.005, z - run / 2, false)); g.add(bx(1.2, rise, 0.02, '#8a2629', 0, y - rise / 2, z + 0.005, false)); }
    const landY = steps * rise, landZ = z0 - steps * run; g.add(bx(2 * hw, landY, Math.abs(bz - landZ), '#f3e9d8', 0, landY / 2, (landZ + bz) / 2)); g.add(bx(1.2, 0.02, Math.abs(bz - landZ), '#9b2d30', 0, landY + 0.01, (landZ + bz) / 2, false));
    // banisters along the stairs
    for (const s of [-1, 1]) { const x = s * (sw / 2 + 0.1); const bal = []; for (let i = 0; i < steps; i += 1) bal.push({ x, y: (i + 1) * rise + 0.4, z: z0 - i * run - run / 2, sx: 0.03, sy: 0.8, sz: 0.03 }); g.add(inst(new THREE.CylinderGeometry(1, 0.8, 1, 6), bal, { material: mat('#f6ecd6') }));
      const len = Math.hypot(steps * run, steps * rise); const hr = bx(0.08, 0.07, len, '#6b3f22', x, rise * steps / 2 + 0.85, z0 - steps * run / 2); hr.rotation.x = Math.atan2(steps * rise, steps * run); g.add(hr);
      g.add(bx(0.18, 1.1, 0.18, '#6b3f22', x, 0.55 + rise, z0 - 0.05)); g.add(sph(0.11, gold(), x, 1.3 + rise, z0 - 0.05, 10)); }
    // landing: big portrait + tall window
    frame(g, 0, landY + 1.55, 1.0, 1.3, 'portrait', 2, 'gold', bz, 0.1);
    for (const s of [-1, 1]) sconce(g, s * 0.95, landY + 1.4, bz);
    // front wall decor: portraits, console tables with vases/candles
    for (const s of [-1, 1]) { const x = s * 2.6; frame(g, x, 2.35, 0.65, 0.85, s < 0 ? 'landscape' : 'portrait', s < 0 ? 1 : 0, 'gold', WZ, 0.09);
      g.add(bx(1.0, 0.05, 0.38, '#6b3f22', x, 0.85, -3.18)); for (const t of [-1, 1]) g.add(bx(0.05, 0.84, 0.05, '#d9a743', x + t * 0.42, 0.42, -3.18));
      g.add(cyl(0.08, 0.12, 0.3, '#2f5f8a', x - 0.2, 1.02, -3.18, 12)); for (let k = 0; k < 4; k++) g.add(sph(0.07, ['#f29bb5', '#ffffff', '#f5c542', '#f05a5a'][k], x - 0.2 + Math.cos(k * 1.6) * 0.07, 1.24 + (k % 2) * 0.06, -3.18 + Math.sin(k * 1.6) * 0.05, 8)); candlestick(g, x + 0.25, 0.875, -3.18, 0.2); }
    chandelier(g, 0, 3.75, -2.6, 0.6, 3.5);
    plantPot(g, -3.7, -2.9, 0, 1.4, 'tall', '#e8dcc6'); plantPot(g, 3.7, -2.9, 0, 1.4, 'tall', '#e8dcc6');
    rug(g, 2.2, 3.6, rugMat('mh', ['#9b2d30', '#5a1a1e', '#d9a743', '#2f5f63'], 'persian'), 0, -0.6);
    g.add(new THREE.AmbientLight('#ffcf9a', 0.25));
    return { g, bg: '#2f5f63', fog: ['#e8d8c0', 16, 34] };
  },
};

// Render-speed pass: small decor and instanced clutter don't cast shadows (they'd cost a shadow-map draw per light
// for no visible gain); big furniture keeps its contact shadows.
const _bb = new THREE.Box3(), _sz = new THREE.Vector3();
for (const [k, fn] of Object.entries(EXTRA_SETS)) {
  EXTRA_SETS[k] = (p = {}) => {
    const s = fn(p); s.g.updateMatrixWorld(true);
    s.g.traverse(o => { if (!o.isMesh || !o.castShadow) return;
      if (o.isInstancedMesh) { o.castShadow = false; return; }
      _bb.setFromObject(o).getSize(_sz); if (Math.max(_sz.x, _sz.y, _sz.z) < 0.45 || _bb.max.z < -6) o.castShadow = false; });
    return s;
  };
}

