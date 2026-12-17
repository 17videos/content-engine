// Procedural sets and props. Each set is a small low-poly diorama facing the camera (+z).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EXTRA_PROPS } from './props_extra.js';
import { EXTRA_SETS } from './sets_extra.js';

const cache = new Map();
let _seed = 12345; const rand = () => { _seed = (_seed * 16807) % 2147483647; return _seed / 2147483647; };
export function mat(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (!cache.has(k)) cache.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o }));
  return cache.get(k);
}
export function box(w, h, d, color, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(o.round ? new RoundedBoxGeometry(w, h, d, 2, Math.min(o.round, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d), mat(color, o.mat));
  m.position.set(x, y, z); m.castShadow = o.cast !== false; m.receiveShadow = true; return m;
}
export function cyl(rt, rb, h, color, x = 0, y = 0, z = 0, seg = 16, o = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color, o.mat));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m;
}
function sphere(r, color, x, y, z, seg = 12) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(6, seg * 0.6)), mat(color));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m;
}

// text on a canvas texture (signs, notes, boards, emoji icons)
export function textTexture(text, { w = 1024, h = 512, bg = '#ffffff', fg = '#1b1b1b', font = '800 120px "Baloo 2", sans-serif', border = null, pad = 40 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  if (border) { g.strokeStyle = border; g.lineWidth = 24; g.strokeRect(12, 12, w - 24, h - 24); }
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = parseInt(font.match(/(\d+)px/)[1]);
  const lines = () => {
    g.font = font.replace(/\d+px/, size + 'px');
    const words = String(text).split(/\s+/), out = []; let cur = '';
    for (const wd of words) { const t = cur ? cur + ' ' + wd : wd; if (g.measureText(t).width > w - pad * 2 && cur) { out.push(cur); cur = wd; } else cur = t; }
    out.push(cur); return out;
  };
  let L = lines();
  while ((L.length * size * 1.1 > h - pad * 2 || L.some(l => g.measureText(l).width > w - pad * 2)) && size > 20) { size -= 6; L = lines(); }
  L.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (L.length - 1) / 2) * size * 1.1));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function panel(text, w, h, opts = {}) {
  const ratio = w / h, tw = 1024, th = Math.round(1024 / ratio);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: textTexture(text, { w: tw, h: th, ...opts }), roughness: 0.6, transparent: !opts.bg }));
  m.receiveShadow = true; return m;
}
function gradientTexture(top, bottom) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function checker(a, b, n = 16) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  const s = 512 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s, j * s, s, s); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function planks(a, b) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(0, i * 64, 512, 64); g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect((i * 173) % 512, i * 64, 4, 64); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function floor(color, size = 30, tex = null, repeat = 6) {
  const m = new THREE.MeshStandardMaterial({ color: tex ? '#ffffff' : color, roughness: 0.9, map: tex });
  if (tex) tex.repeat.set(repeat, repeat);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; return f;
}
function wall(color, z = -4, w = 30, h = 8) { const m = box(w, h, 0.2, color, 0, h / 2, z, { cast: false }); return m; }
function windowPane(x, y, z, w = 1.4, h = 1.2, sky = '#bfe3ff') {
  const g = new THREE.Group();
  g.add(box(w + 0.12, h + 0.12, 0.05, '#ffffff', 0, 0, 0, { cast: false }));
  g.add(box(w, h, 0.06, sky, 0, 0, 0.01, { mat: { emissive: sky, emissiveIntensity: 0.35 }, cast: false }));
  g.add(box(0.05, h, 0.08, '#ffffff', 0, 0, 0.03, { cast: false })); g.add(box(w, 0.05, 0.08, '#ffffff', 0, 0, 0.03, { cast: false }));
  g.position.set(x, y, z); return g;
}

// ---------- Props ----------
export const PROPS = {
  desk: () => { const g = new THREE.Group(); g.add(box(1.6, 0.08, 0.8, '#c99a6b', 0, 0.75, 0, { round: 0.02 })); for (const x of [-0.72, 0.72]) g.add(box(0.06, 0.75, 0.7, '#a77b52', x, 0.375, 0)); return g; },
  chair: () => { const g = new THREE.Group(); g.add(box(0.5, 0.08, 0.5, '#3b4a6b', 0, 0.45, 0)); g.add(box(0.5, 0.6, 0.06, '#3b4a6b', 0, 0.78, -0.22)); g.add(cyl(0.03, 0.03, 0.45, '#555', 0, 0.22, 0, 8)); return g; },
  computer: () => { const g = new THREE.Group(); g.add(box(0.62, 0.4, 0.04, '#222', 0, 0.3, 0, { round: 0.02 })); g.add(box(0.56, 0.34, 0.01, '#7fb3ff', 0, 0.3, 0.022, { mat: { emissive: '#4f8fff', emissiveIntensity: 0.5 } })); g.add(box(0.06, 0.12, 0.06, '#333', 0, 0.06, 0)); return g; },
  clock: () => { const g = new THREE.Group(); const f = cyl(0.3, 0.3, 0.05, '#ffffff', 0, 0, 0, 32); f.rotation.x = Math.PI / 2; g.add(f); const r = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 8, 32), mat('#333')); g.add(r); const h1 = box(0.02, 0.17, 0.01, '#111', 0, 0.07, 0.03); const h2 = box(0.02, 0.24, 0.01, '#111', 0.06, 0.03, 0.035); h2.rotation.z = -1.1; g.add(h1, h2); return g; },
  plant: () => { const g = new THREE.Group(); g.add(cyl(0.18, 0.13, 0.35, '#d36b3c', 0, 0.175, 0)); for (let i = 0; i < 6; i++) { const l = sphere(0.16, i % 2 ? '#3f9b4b' : '#4fb35b', Math.cos(i) * 0.12, 0.5 + (i % 3) * 0.12, Math.sin(i) * 0.12, 8); g.add(l); } return g; },
  tree: () => { const g = new THREE.Group(); g.add(cyl(0.1, 0.15, 1.4, '#7a5230', 0, 0.7, 0, 8)); g.add(sphere(0.8, '#4c9e45', 0, 1.9, 0, 8)); g.add(sphere(0.55, '#5ab552', 0.35, 2.3, 0.1, 8)); return g; },
  pine: () => { const g = new THREE.Group(); g.add(cyl(0.08, 0.12, 0.6, '#6b4428', 0, 0.3, 0, 6)); for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.75 - i * 0.18, 0.9, 7), mat('#2f7d3f')); c.position.y = 0.9 + i * 0.5; c.castShadow = true; g.add(c); } return g; },
  dead_tree: () => { const g = new THREE.Group(); g.add(cyl(0.2, 0.3, 3.2, '#3d3631', 0, 1.6, 0, 7)); const b1 = cyl(0.05, 0.09, 0.9, '#3d3631', 0.3, 2.4, 0, 6); b1.rotation.z = -0.8; const b2 = cyl(0.04, 0.07, 0.7, '#3d3631', -0.25, 2.8, 0, 6); b2.rotation.z = 0.7; g.add(b1, b2); return g; },
  bench: () => { const g = new THREE.Group(); g.add(box(1.6, 0.08, 0.45, '#a8743f', 0, 0.45, 0)); g.add(box(1.6, 0.35, 0.06, '#a8743f', 0, 0.75, -0.2)); for (const x of [-0.7, 0.7]) g.add(box(0.06, 0.45, 0.4, '#333', x, 0.22, 0)); return g; },
  trophy: () => { const g = new THREE.Group(); const gold = { mat: { metalness: 0.7, roughness: 0.25 } }; g.add(cyl(0.22, 0.12, 0.35, '#e8b923', 0, 0.55, 0, 20, gold)); g.add(cyl(0.04, 0.04, 0.2, '#e8b923', 0, 0.3, 0, 8, gold)); g.add(box(0.3, 0.15, 0.3, '#5a3a1e', 0, 0.12, 0)); return g; },
  book: () => box(0.25, 0.05, 0.35, '#c0392b', 0, 0.025, 0, { round: 0.01 }),
  box: () => box(0.6, 0.5, 0.6, '#c89b5e', 0, 0.25, 0, { round: 0.02 }),
  lightbulb: () => { const g = new THREE.Group(); g.add(sphere(0.22, '#fff3a0', 0, 0.3, 0, 16)); g.children[0].material = new THREE.MeshStandardMaterial({ color: '#fff3a0', emissive: '#ffd84d', emissiveIntensity: 1.2 }); g.add(cyl(0.09, 0.09, 0.14, '#888', 0, 0.06, 0)); return g; },
  money: () => { const g = new THREE.Group(); for (let i = 0; i < 4; i++) g.add(box(0.5, 0.06, 0.25, '#6fbf5a', (i % 2) * 0.05, 0.03 + i * 0.06, 0)); return g; },
  brain: () => { const g = new THREE.Group(); for (let i = 0; i < 9; i++) g.add(sphere(0.16, '#f2a3b3', Math.cos(i * 0.7) * 0.18, 0.3 + Math.sin(i * 1.3) * 0.1, Math.sin(i * 0.7) * 0.12, 10)); return g; },
  phone: () => { const g = new THREE.Group(); g.add(box(0.08, 0.16, 0.012, '#222', 0, 0, 0, { round: 0.006 })); g.add(box(0.07, 0.14, 0.004, '#8fd0ff', 0, 0, 0.007, { mat: { emissive: '#4fa0ff', emissiveIntensity: 0.6 } })); return g; },
  car: (p = {}) => { const g = new THREE.Group(); const c = p.color || '#e74c3c'; g.add(box(2.2, 0.55, 1.1, c, 0, 0.5, 0, { round: 0.12 })); g.add(box(1.2, 0.45, 1.0, c, -0.1, 0.95, 0, { round: 0.12 })); g.add(box(1.1, 0.35, 1.02, '#9fd4ff', -0.1, 0.97, 0)); for (const x of [-0.7, 0.7]) for (const z of [-0.55, 0.55]) { const w = cyl(0.25, 0.25, 0.18, '#222', x, 0.25, z, 16); w.rotation.x = Math.PI / 2; g.add(w); } return g; },
  racecar: (p = {}) => { const g = new THREE.Group(); const c = p.color || '#d61f26'; g.add(box(2.8, 0.3, 0.7, c, 0, 0.35, 0, { round: 0.1 })); g.add(box(0.5, 0.06, 1.3, '#222', 1.45, 0.3, 0)); g.add(box(0.3, 0.3, 1.1, '#222', -1.35, 0.7, 0)); g.add(box(0.5, 0.25, 0.4, '#111', -0.2, 0.55, 0)); for (const x of [-1.0, 1.0]) for (const z of [-0.6, 0.6]) { const w = cyl(0.3, 0.3, 0.3, '#1a1a1a', x, 0.3, z, 16); w.rotation.x = Math.PI / 2; g.add(w); } return g; },
  train: (p = {}) => { const g = new THREE.Group(); const c = p.color || '#f2f2f2'; g.add(box(10, 2.6, 2.6, c, 0, 1.6, 0, { round: 0.25 })); g.add(box(10, 0.35, 2.62, p.stripe || '#2e8b57', 0, 1.2, 0)); for (let i = -4; i <= 4; i += 1.6) g.add(box(1.0, 0.8, 2.64, '#2a3a4a', i, 2.15, 0)); return g; },
  ladder: () => { const g = new THREE.Group(); for (const x of [-0.25, 0.25]) g.add(box(0.07, 2.2, 0.07, '#a7783f', x, 1.1, 0)); for (let y = 0.25; y < 2.1; y += 0.32) g.add(box(0.5, 0.05, 0.05, '#a7783f', 0, y, 0)); return g; },
  sandbags: () => { const g = new THREE.Group(); for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) g.add(box(0.55, 0.22, 0.38, '#b59a6a', (i - (4 - r) / 2) * 0.56, 0.11 + r * 0.21, 0, { round: 0.08 })); return g; },
  bed: () => { const g = new THREE.Group(); g.add(box(1.2, 0.4, 2.1, '#8a5a35', 0, 0.2, 0)); g.add(box(1.15, 0.2, 2.0, '#ffffff', 0, 0.5, 0, { round: 0.08 })); g.add(box(1.15, 0.12, 1.3, '#5b8fd9', 0, 0.62, 0.35, { round: 0.05 })); g.add(box(0.6, 0.12, 0.35, '#ffffff', 0, 0.66, -0.75, { round: 0.06 })); return g; },
  door: () => { const g = new THREE.Group(); g.add(box(1.0, 2.1, 0.08, '#8a5a35', 0, 1.05, 0)); g.add(sphere(0.05, '#e0b84a', 0.38, 1.0, 0.06)); return g; },
  cup: () => { const g = new THREE.Group(); g.add(cyl(0.06, 0.05, 0.12, '#ffffff', 0, 0.06, 0)); return g; },
  rock: () => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 0), mat('#8a8a8a')); m.position.y = 0.3; m.scale.y = 0.7; m.castShadow = true; return m; },
  flask: () => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.3, 16), new THREE.MeshStandardMaterial({ color: '#7ee0a0', transparent: true, opacity: 0.8, emissive: '#3fbf6f', emissiveIntensity: 0.3 })); c.position.y = 0.15; g.add(c); g.add(cyl(0.04, 0.04, 0.15, '#dddddd', 0, 0.37, 0, 8)); return g; },
  planet: (p = {}) => sphere(p.size || 1.2, p.color || '#e0874a', 0, p.size || 1.2, 0, 32),
  // ---- animals (simple, cute, low-poly) ----
  bird: (p = {}) => { const g = new THREE.Group(); const c = p.color || '#9aa3b5'; const b = sphere(0.16, c, 0, 0.2, 0, 14); b.scale.set(1, 0.9, 1.3); g.add(b); g.add(sphere(0.1, c, 0, 0.36, 0.13, 12)); const neck = sphere(0.09, '#6f8f7f', 0, 0.29, 0.1, 10); g.add(neck); const bk = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 6), mat('#e0a030')); bk.rotation.x = Math.PI / 2; bk.position.set(0, 0.35, 0.25); g.add(bk); for (const s of [1, -1]) { g.add(sphere(0.022, '#111', s * 0.055, 0.39, 0.2, 6)); const w = sphere(0.1, '#7d8699', s * 0.13, 0.22, -0.02, 10); w.scale.set(0.4, 0.7, 1.2); g.add(w); g.add(cyl(0.012, 0.012, 0.1, '#e07a40', s * 0.05, 0.05, 0, 4)); } const tl = box(0.14, 0.03, 0.16, '#6b7385', 0, 0.2, -0.24); tl.rotation.x = 0.3; g.add(tl); g.userData.anim = 'peck'; return g; },
  dog: (p = {}) => { const g = new THREE.Group(); const c = p.color || '#c98a4b'; g.add(box(0.6, 0.3, 0.3, c, 0, 0.45, 0, { round: 0.12 })); g.add(box(0.3, 0.28, 0.28, c, 0.38, 0.65, 0, { round: 0.1 })); g.add(box(0.14, 0.12, 0.16, '#e8c9a0', 0.55, 0.6, 0, { round: 0.05 })); g.add(sphere(0.035, '#111', 0.62, 0.64, 0)); for (const s of [1, -1]) { g.add(sphere(0.025, '#111', 0.5, 0.72, s * 0.08, 6)); const ear = box(0.06, 0.16, 0.1, '#7a4a25', 0.33, 0.72, s * 0.15, { round: 0.03 }); g.add(ear); for (const x of [-0.2, 0.2]) g.add(cyl(0.045, 0.045, 0.32, c, x, 0.16, s * 0.1, 8)); } const t = cyl(0.03, 0.03, 0.25, c, -0.38, 0.6, 0, 6); t.rotation.z = 0.8; g.add(t); g.rotation.y = -Math.PI / 2; const w = new THREE.Group(); w.add(g); w.userData.anim = 'bob'; return w; },
  cat: (p = {}) => { const g = new THREE.Group(); const c = p.color || '#8a8f99'; g.add(box(0.45, 0.22, 0.22, c, 0, 0.3, 0, { round: 0.1 })); g.add(sphere(0.15, c, 0.28, 0.48, 0, 12)); for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.1, 4), mat(c)); e.position.set(0.28, 0.63, s * 0.08); g.add(e); g.add(sphere(0.022, '#2a6a2a', 0.42, 0.5, s * 0.06, 6)); for (const x of [-0.15, 0.15]) g.add(cyl(0.03, 0.03, 0.2, c, x, 0.1, s * 0.07, 6)); } const t = cyl(0.02, 0.025, 0.4, c, -0.3, 0.5, 0, 6); t.rotation.z = 0.5; g.add(t); g.rotation.y = -Math.PI / 2; const w = new THREE.Group(); w.add(g); w.userData.anim = 'bob'; return w; },
  rabbit: (p = {}) => { const g = new THREE.Group(); const c = p.color || '#f2efe9'; g.add(sphere(0.18, c, 0, 0.18, 0, 12)); g.add(sphere(0.12, c, 0, 0.36, 0.1, 12)); for (const s of [1, -1]) { const e = sphere(0.05, c, s * 0.05, 0.55, 0.08, 8); e.scale.set(0.6, 2.4, 0.6); g.add(e); g.add(sphere(0.02, '#111', s * 0.05, 0.4, 0.21, 6)); } g.add(sphere(0.02, '#f29bb0', 0, 0.35, 0.22, 6)); g.userData.anim = 'hop'; return g; },
  horse: (p = {}) => { const g = new THREE.Group(); const c = p.color || '#8a5a35'; g.add(box(1.2, 0.5, 0.45, c, 0, 1.05, 0, { round: 0.18 })); const n = box(0.25, 0.6, 0.25, c, 0.6, 1.4, 0, { round: 0.1 }); n.rotation.z = -0.5; g.add(n); g.add(box(0.45, 0.22, 0.22, c, 0.85, 1.7, 0, { round: 0.08 })); for (const s of [1, -1]) { g.add(sphere(0.025, '#111', 0.85, 1.78, s * 0.1, 6)); for (const x of [-0.45, 0.45]) g.add(cyl(0.06, 0.05, 0.85, c, x, 0.42, s * 0.15, 8)); } g.add(box(0.5, 0.15, 0.06, '#2a1a10', 0.45, 1.6, 0)); g.rotation.y = -Math.PI / 2; const w = new THREE.Group(); w.add(g); w.userData.anim = 'bob'; return w; },
  cow: (p = {}) => { const g = PROPS.horse({ color: '#f4f4f4' }); g.traverse(o => { if (o.isMesh && o.material.color && o.material.color.getHexString() === 'f4f4f4' && rand() < 0.3) o.material = mat('#222'); }); return g; },
  emu: (p = {}) => { const g = new THREE.Group(); const c = p.color || '#6b5a48'; const b = sphere(0.35, c, 0, 1.0, 0, 12); b.scale.set(1, 0.8, 1.3); g.add(b); g.add(cyl(0.05, 0.07, 0.7, '#8a7a68', 0, 1.5, 0.25, 8)); g.add(sphere(0.1, '#8a7a68', 0, 1.85, 0.3, 10)); const bk = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 6), mat('#333')); bk.rotation.x = Math.PI / 2; bk.position.set(0, 1.84, 0.44); g.add(bk); for (const s of [1, -1]) { g.add(sphere(0.025, '#b35a1f', s * 0.07, 1.9, 0.36, 6)); g.add(cyl(0.025, 0.025, 0.75, '#6b5a48', s * 0.12, 0.38, 0, 6)); } g.userData.anim = 'bob'; return g; },
  chicken: (p = {}) => { const g = PROPS.bird({ color: '#ffffff' }); g.scale.setScalar(1.4); g.add(sphere(0.05, '#e0302a', 0, 0.47, 0.13, 8)); return g; },
  fish: (p = {}) => { const g = new THREE.Group(); const c = p.color || '#ff8c3a'; const b = sphere(0.2, c, 0, 0, 0, 14); b.scale.set(1.5, 1, 0.5); g.add(b); const t = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.2, 4), mat(c)); t.rotation.z = Math.PI / 2; t.position.x = -0.38; g.add(t); g.add(sphere(0.03, '#111', 0.2, 0.05, 0.09, 6)); g.position.y = 1; g.userData.anim = 'swim'; return g; },
  mouse: (p = {}) => { const g = new THREE.Group(); const c = p.color || '#a0a0a8'; const b = sphere(0.12, c, 0, 0.1, 0, 10); b.scale.set(1, 0.8, 1.4); g.add(b); for (const s of [1, -1]) g.add(sphere(0.05, '#f0b0c0', s * 0.07, 0.2, 0.08, 8)); g.add(sphere(0.015, '#111', 0, 0.12, 0.17, 6)); g.userData.anim = 'bob'; return g; },
  // ---- vehicles & objects ----
  missile: (p = {}) => { const g = new THREE.Group(); const c = p.color || '#7d8a6a'; const body = cyl(0.18, 0.18, 1.6, c, 0, 0, 0, 16); g.add(body); const nose = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.5, 16), mat(p.nose || '#c9c9c9')); nose.position.y = 1.05; nose.castShadow = true; g.add(nose); for (let i = 0; i < 4; i++) { const f = box(0.02, 0.35, 0.3, '#5a6550', 0, -0.65, 0); f.rotation.y = i * Math.PI / 2; f.position.x = Math.cos(i * Math.PI / 2) * 0.2; f.position.z = Math.sin(i * Math.PI / 2) * 0.2; g.add(f); } g.rotation.z = p.flying ? -1.2 : 0; g.position.y = p.flying ? 2.5 : 0.95; const w = new THREE.Group(); w.add(g); if (p.flying) w.userData.anim = 'fly'; return w; },
  rocket: (p = {}) => { const g = PROPS.missile({ color: p.color || '#f2f2f2', nose: '#e74c3c' }); g.userData.anim = p.flying ? 'launch' : undefined; return g; },
  bomb: () => { const g = new THREE.Group(); g.add(sphere(0.3, '#222', 0, 0.3, 0, 16)); g.add(cyl(0.06, 0.06, 0.1, '#444', 0, 0.62, 0, 8)); const f = cyl(0.012, 0.012, 0.15, '#c9a060', 0.04, 0.72, 0, 4); f.rotation.z = -0.4; g.add(f); return g; },
  plane: (p = {}) => { const g = new THREE.Group(); const c = p.color || '#b8c4cc'; const f = cyl(0.25, 0.18, 2.4, c, 0, 0, 0, 12); f.rotation.z = Math.PI / 2; g.add(f); g.add(box(0.5, 0.05, 3.0, c, 0.2, 0, 0)); g.add(box(0.3, 0.5, 0.05, c, -1.1, 0.3, 0)); g.add(box(0.3, 0.05, 1.0, c, -1.1, 0.05, 0)); g.position.y = p.y ?? 3; g.userData.anim = 'fly'; return g; },
  ship: (p = {}) => { const g = new THREE.Group(); g.add(box(3, 0.6, 0.9, p.color || '#4a5560', 0, 0.3, 0, { round: 0.2 })); g.add(box(1.0, 0.6, 0.6, '#e8e8e8', 0.2, 0.9, 0)); g.add(cyl(0.12, 0.12, 0.6, '#c0392b', 0.2, 1.5, 0, 10)); g.userData.anim = 'bob'; return g; },
  tank: (p = {}) => { const g = new THREE.Group(); const c = p.color || '#5f6b4a'; g.add(box(2.0, 0.5, 1.2, '#333', 0, 0.3, 0, { round: 0.2 })); g.add(box(1.8, 0.4, 1.0, c, 0, 0.7, 0, { round: 0.06 })); g.add(box(0.9, 0.35, 0.8, c, -0.1, 1.05, 0, { round: 0.1 })); const b = cyl(0.06, 0.06, 1.2, c, 0.85, 1.05, 0, 8); b.rotation.z = Math.PI / 2; g.add(b); return g; },
  cannon: () => { const g = new THREE.Group(); const b = cyl(0.14, 0.2, 1.4, '#333', 0, 0.75, 0, 14); b.rotation.z = Math.PI / 2 - 0.3; g.add(b); for (const s of [1, -1]) { const w = cyl(0.35, 0.35, 0.08, '#6b4a2b', -0.1, 0.35, s * 0.3, 14); w.rotation.x = Math.PI / 2; g.add(w); } return g; },
  screen: (p = {}) => { const g = new THREE.Group(); g.add(box(1.6, 1.0, 0.08, '#222', 0, 1.6, 0, { round: 0.03 })); const pn = panel(p.text || '', 1.5, 0.9, { bg: p.bg || '#1f3b5c', fg: '#ffffff' }); pn.position.set(0, 1.6, 0.045); pn.material.emissive = new THREE.Color('#ffffff'); pn.material.emissiveMap = pn.material.map; pn.material.emissiveIntensity = 0.5; g.add(pn); g.add(box(0.08, 1.1, 0.08, '#333', 0, 0.55, -0.05)); return g; },
  map: (p = {}) => { const g = new THREE.Group(); const pn = panel(p.text || '', 1.4, 1.0, { bg: '#f1e3b8', fg: '#7a4a25', border: '#a8743f' }); pn.position.set(0, 1.0, 0.02); g.add(pn); g.add(box(1.5, 0.05, 0.05, '#7a4a25', 0, 1.52, 0)); return g; },
  target: () => { const g = new THREE.Group(); ['#e74c3c', '#ffffff', '#e74c3c', '#ffffff', '#e74c3c'].forEach((c, i) => { const d = cyl(0.5 - i * 0.1, 0.5 - i * 0.1, 0.02 + i * 0.005, c, 0, 1.0, 0, 24); d.rotation.x = Math.PI / 2; g.add(d); }); g.add(box(0.06, 1.0, 0.06, '#7a4a25', 0, 0.5, -0.05)); return g; },
  crate_gold: () => { const g = new THREE.Group(); for (let i = 0; i < 6; i++) g.add(box(0.3, 0.12, 0.15, '#e8b923', (i % 3 - 1) * 0.32, 0.06 + Math.floor(i / 3) * 0.13, 0, { mat: { metalness: 0.7, roughness: 0.25 } })); return g; },
  // Text-bearing props: sign, note, board, icon (emoji), label
  sign: (p = {}) => { const g = new THREE.Group(); const pn = panel(p.text || '?', 1.4, 0.7, { bg: p.bg || '#ffffff', fg: p.fg || '#1b1b1b', border: p.border || '#1b1b1b' }); pn.position.set(0, 1.9, 0.03); g.add(pn); g.add(box(1.46, 0.76, 0.05, '#555', 0, 1.9, 0)); g.add(box(0.07, 1.6, 0.07, '#555', 0, 0.8, -0.03)); return g; },
  board: (p = {}) => { const g = new THREE.Group(); g.add(box(2.4, 1.4, 0.06, '#6b4a2b', 0, 1.6, 0)); const pn = panel(p.text || '', 2.25, 1.25, { bg: p.bg || '#2f4f3f', fg: p.fg || '#ffffff', font: '700 110px "Baloo 2", sans-serif' }); pn.position.set(0, 1.6, 0.035); g.add(pn); return g; },
  note: (p = {}) => { const pn = panel(p.text || '', 0.22, 0.3, { bg: '#fffdf2', fg: '#333', font: '700 90px "Baloo 2", sans-serif', w: 512 }); pn.material.side = THREE.DoubleSide; return pn; },
  icon: (p = {}) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.font = '200px "Noto Color Emoji"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.text || '❓', 128, 140); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t })); s.scale.setScalar(p.size || 0.7); s.position.y = 0; s.userData.billboard = true; return s; },
};
Object.assign(PROPS, EXTRA_PROPS);
export const PROP_NAMES = Object.keys(PROPS);

// ---------- Sets ----------
export const SETS = {
  studio: (p) => { const g = new THREE.Group(); const c = p.color || '#ffd9a8'; g.add(floor(c)); g.add(wall(c, -5, 40, 14)); return { g, bg: c, fog: [c, 14, 30] }; },
  office: (p) => {
    const g = new THREE.Group(); g.add(floor('#8fa3b8')); g.add(wall(p.wall || '#e9e1d3', -3.5));
    g.add(windowPane(-2.2, 2.0, -3.38)); g.add(windowPane(2.4, 2.0, -3.38));
    const clk = PROPS.clock(); clk.position.set(0.2, 2.6, -3.35); g.add(clk);
    const d = PROPS.desk(); d.position.set(1.6, 0, -1.8); g.add(d); const pc = PROPS.computer(); pc.position.set(1.6, 0.79, -1.95); g.add(pc);
    const pl = PROPS.plant(); pl.position.set(-2.6, 0, -2.8); g.add(pl);
    g.add(box(0.8, 1.3, 0.6, '#9aa3ad', 3.4, 0.65, -3.0));
    return { g, bg: '#e9e1d3', fog: ['#e9e1d3', 12, 28] };
  },
  station: (p) => {
    const g = new THREE.Group(); g.add(floor(null, 30, checker('#e9e9ee', '#d5d6de', 20), 1));
    g.add(wall('#f0f0f4', -4)); g.add(box(30, 0.6, 0.25, '#2f6fb3', 0, 3.6, -3.85, { cast: false }));
    const s = panel(p.text || 'CENTRAL', 3.0, 0.7, { bg: '#ffffff', fg: '#1b1b1b', border: '#2f6fb3' }); s.position.set(-0.8, 2.6, -3.85); g.add(s);
    const tt = panel('8:14  LOCAL\n8:15  RAPID', 1.4, 0.6, { bg: '#1c2433', fg: '#ffcf4a', font: '700 120px monospace' }); tt.position.set(2.3, 2.6, -3.85); g.add(tt);
    for (let i = -3; i <= 3; i++) { if (i === 0) continue; const gate = new THREE.Group(); gate.add(box(0.25, 1.0, 1.2, '#cfd5dd', 0, 0.5, 0, { round: 0.05 })); gate.add(box(0.27, 0.06, 1.0, '#2f6fb3', 0, 1.0, 0)); gate.position.set(i * 1.1, 0, -1.6); g.add(gate); }
    g.add(box(30, 0.01, 0.3, '#f2c230', 0, 0.006, 1.2, { cast: false }));
    for (const x of [-4.5, 4.5]) g.add(box(0.5, 4, 0.5, '#d9dde3', x, 2, -2.5));
    return { g, bg: '#f0f0f4', fog: ['#f0f0f4', 12, 28] };
  },
  platform: (p) => {
    const g = new THREE.Group(); g.add(floor('#c9c9cf')); g.add(box(30, 1.2, 4, '#9a9aa2', 0, -0.6, -4.2)); g.add(box(30, 0.02, 0.35, '#f2c230', 0, 0.01, -1.7, { cast: false }));
    const t = PROPS.train(p); t.position.set(p.trainX ?? 0, -1.2, -4.2); g.add(t);
    g.add(wall('#bcd4e6', -7, 40, 12));
    return { g, bg: '#cfe6f5', fog: ['#cfe6f5', 14, 32] };
  },
  street: (p) => {
    const g = new THREE.Group(); g.add(floor('#5d6168')); g.add(box(30, 0.15, 3, '#b9b4aa', 0, 0.075, -2.2));
    for (let i = -3; i <= 3; i++) g.add(box(0.8, 0.01, 0.12, '#ffffff', i * 2, 0.006, 1.5, { cast: false }));
    const cols = ['#e7a977', '#8fb3d9', '#e6d39a', '#c98c8c', '#9cc59a'];
    for (let i = -4; i <= 4; i++) { const h = 3 + ((i * 7 + 11) % 4); const b = box(2.2, h, 2, cols[(i + 10) % 5], i * 2.4, h / 2, -5); g.add(b); for (let y = 1; y < h - 0.5; y += 1.1) for (const x of [-0.5, 0.5]) g.add(box(0.5, 0.6, 0.05, '#cfe8ff', i * 2.4 + x, y, -3.98, { cast: false })); }
    return { g, bg: '#bfe3ff', bgTex: gradientTexture('#8fcaf5', '#e6f5ff'), fog: ['#d9efff', 14, 34] };
  },
  trench: (p) => {
    const g = new THREE.Group(); g.add(floor(null, 30, planks('#a8794a', '#9c6f42'), 4));
    g.add(box(30, 2.6, 0.6, '#7a5a3a', 0, 1.3, -2.2)); g.add(box(30, 2.6, 0.6, '#7a5a3a', 0, 1.3, 3.5));
    for (let x = -8; x <= 8; x += 1.2) g.add(box(0.12, 2.6, 0.12, '#8c6a45', x, 1.3, -1.85));
    const sb = PROPS.sandbags(); sb.position.set(0, 2.6, -2.2); g.add(sb); const sb2 = PROPS.sandbags(); sb2.position.set(-3.5, 2.6, -2.2); g.add(sb2);
    const ld = PROPS.ladder(); ld.position.set(1.6, 0, -1.75); ld.rotation.x = -0.12; g.add(ld);
    const grass = box(60, 0.2, 40, '#5aa84a', 0, 2.55, -22); g.add(grass);
    for (let i = 0; i < 6; i++) { const h = new THREE.Mesh(new THREE.SphereGeometry(8, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#4f9e42')); h.position.set(-25 + i * 10, 0, -28 - (i % 2) * 6); h.scale.y = 0.35; g.add(h); }
    for (let i = 0; i < 40; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), mat(i % 3 ? '#e74c3c' : '#ffffff')); f.position.set(-8 + (i * 37 % 160) / 10, 2.7, -3 - (i * 13 % 50) / 10); g.add(f); }
    if (p.deadTree !== false) { const dt = PROPS.dead_tree(); dt.position.set(-1.2, 2.5, -5); g.add(dt); }
    return { g, bg: '#8fcaf5', bgTex: gradientTexture('#5fa8e8', '#d6efff'), fog: ['#cfe8fb', 18, 45] };
  },
  battlefield: (p) => {
    const g = new THREE.Group(); g.add(floor('#5aa84a'));
    for (let i = 0; i < 6; i++) { const h = new THREE.Mesh(new THREE.SphereGeometry(8, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#4f9e42')); h.position.set(-25 + i * 10, 0, -20 - (i % 2) * 6); h.scale.y = 0.35; g.add(h); }
    for (let x = -6; x <= 6; x += 1.5) { const post = box(0.08, 0.9, 0.08, '#6b4a2b', x, 0.45, -3); g.add(post); }
    g.add(box(12, 0.02, 0.02, '#555', 0, 0.75, -3)); g.add(box(12, 0.02, 0.02, '#555', 0, 0.45, -3));
    const dt = PROPS.dead_tree(); dt.position.set(p.treeX ?? 1.5, 0, -2.2); g.add(dt);
    return { g, bg: '#8fcaf5', bgTex: gradientTexture('#5fa8e8', '#d6efff'), fog: ['#cfe8fb', 16, 40] };
  },
  lab: (p) => {
    const g = new THREE.Group(); g.add(floor(null, 30, checker('#7f93a6', '#6f8396', 24), 1)); g.add(wall(p.wall || '#7ec4c1', -3.5));
    g.add(box(3.2, 0.9, 0.8, '#eef1f4', 1.6, 0.45, -2.6)); g.add(box(3.3, 0.06, 0.85, '#2f3a48', 1.6, 0.92, -2.6));
    for (let i = 0; i < 4; i++) { const f = PROPS.flask(); f.position.set(0.5 + i * 0.7, 0.95, -2.6); g.add(f); }
    const b = PROPS.board({ text: p.text || '', bg: '#ffffff', fg: '#2f3a48' }); b.position.set(-1.8, 0, -3.3); g.add(b);
    return { g, bg: '#7ec4c1', fog: ['#7ec4c1', 12, 28] };
  },
  home: (p) => {
    const g = new THREE.Group(); g.add(floor(null, 30, planks('#c79a68', '#bb8e5d'), 5)); g.add(wall(p.wall || '#f3e3c8', -3.5));
    g.add(windowPane(-1.8, 2.0, -3.38, 1.6, 1.3)); const rug = box(3, 0.02, 2, '#d9785b', 0, 0.01, -0.5, { cast: false }); g.add(rug);
    const sofa = new THREE.Group(); sofa.add(box(2.4, 0.45, 0.9, '#5b7fd1', 0, 0.35, 0, { round: 0.1 })); sofa.add(box(2.4, 0.6, 0.25, '#5b7fd1', 0, 0.75, -0.35, { round: 0.1 })); for (const x of [-1.2, 1.2]) sofa.add(box(0.25, 0.6, 0.9, '#4a6cba', x, 0.5, 0, { round: 0.1 })); sofa.position.set(1.8, 0, -2.6); g.add(sofa);
    const pl = PROPS.plant(); pl.position.set(-3.2, 0, -2.8); g.add(pl);
    return { g, bg: '#f3e3c8', fog: ['#f3e3c8', 12, 28] };
  },
  park: (p) => {
    const g = new THREE.Group(); g.add(floor('#6cbf5a')); g.add(box(2, 0.01, 30, '#e0cfa5', 0, 0.006, 0, { cast: false }));
    for (const [x, z, t] of [[-3.5, -3, 'tree'], [3.8, -4, 'tree'], [-6, -7, 'pine'], [6, -8, 'pine'], [1.5, -9, 'tree']]) { const tr = PROPS[t](); tr.position.set(x, 0, z); g.add(tr); }
    const bn = PROPS.bench(); bn.position.set(2.2, 0, -1.8); g.add(bn);
    return { g, bg: '#9fd6ff', bgTex: gradientTexture('#7cc4f5', '#e8f7ff'), fog: ['#d6efff', 16, 40] };
  },
  classroom: (p) => {
    const g = new THREE.Group(); g.add(floor(null, 30, planks('#c9a072', '#be956a'), 5)); g.add(wall('#f2d49b', -3.5));
    const b = PROPS.board({ text: p.text || '' }); b.position.set(0, 0, -3.35); b.scale.setScalar(1.3); g.add(b);
    for (const x of [-2.5, 2.5]) { const d = PROPS.desk(); d.scale.setScalar(0.7); d.position.set(x, 0, 0.5); g.add(d); }
    return { g, bg: '#e8efe0', fog: ['#e8efe0', 12, 28] };
  },
  ballroom: (p) => {
    const g = new THREE.Group(); g.add(floor(null, 30, checker('#c9935a', '#b98350', 24), 1)); g.add(wall('#3b2a4a', -5, 40, 12));
    for (let x = -6; x <= 6; x += 3) g.add(cyl(0.3, 0.3, 6, '#e8dcc8', x, 3, -4.6));
    return { g, bg: '#2a1e36', fog: ['#2a1e36', 12, 30], spot: true };
  },
  racetrack: (p) => {
    const g = new THREE.Group(); g.add(floor('#4a4d52')); g.add(box(30, 0.01, 0.15, '#ffffff', 0, 0.006, 1.8, { cast: false }));
    for (let i = -12; i < 12; i++) g.add(box(1, 0.5, 0.3, i % 2 ? '#d61f26' : '#ffffff', i, 0.25, -3.2));
    g.add(box(30, 4, 0.3, '#f1a91f', 0, 2, -6)); g.add(box(8, 3, 0.2, '#2a2d33', -2, 1.5, -5.8));
    return { g, bg: '#8fcaf5', bgTex: gradientTexture('#6fb6ec', '#dff1ff'), fog: ['#dff1ff', 16, 40] };
  },
  space: (p) => {
    const g = new THREE.Group(); const gr = new THREE.Mesh(new THREE.SphereGeometry(60, 24, 16), mat('#9a9aa3')); gr.position.y = -59.8; gr.receiveShadow = true; g.add(gr);
    const stars = new THREE.BufferGeometry(); const pts = []; for (let i = 0; i < 1500; i++) { const a = rand() * Math.PI * 2, b = rand() * Math.PI * 0.5, r = 80; pts.push(Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r, Math.sin(a) * Math.cos(b) * r); }
    stars.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: '#ffffff', size: 0.25 })));
    const pl = PROPS.planet({ size: 5, color: '#e0874a' }); pl.position.set(-9, 6, -40); g.add(pl);
    return { g, bg: '#05060f', fog: null };
  },
  kitchen: (p) => {
    const g = new THREE.Group(); g.add(floor(null, 30, checker('#ffffff', '#222222', 20), 1)); g.add(wall('#f6efe2', -3.5));
    g.add(box(6, 0.9, 0.8, '#d5dbe0', 0, 0.45, -3.0)); g.add(box(6, 0.06, 0.85, '#7a7f87', 0, 0.92, -3.0)); g.add(box(6, 0.7, 0.4, '#d5dbe0', 0, 2.4, -3.2));
    return { g, bg: '#f6efe2', fog: ['#f6efe2', 12, 28] };
  },
  hospital: (p) => {
    const g = new THREE.Group(); g.add(floor('#cfe3e6')); g.add(wall('#eaf4f4', -3.5));
    const b = PROPS.bed(); b.position.set(1.8, 0, -2.0); b.rotation.y = Math.PI / 2; g.add(b);
    g.add(box(0.6, 1.6, 0.4, '#bfc9cc', -2.6, 0.8, -3.0));
    return { g, bg: '#eaf4f4', fog: ['#eaf4f4', 12, 28] };
  },
};
Object.assign(SETS, EXTRA_SETS);
export const SET_NAMES = Object.keys(SETS);
