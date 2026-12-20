// Clean "how it works" explainer style: one object, soft light background, a single accent colour,
// thin callout labels and calm captions. Everything is a pure function of t (deterministic frames).
import * as THREE from 'three';

export const TL = window.__TIMELINE;
export const W = 1080, H = 1920;
export const ACCENT = TL.accent || '#2F6BFF';
document.documentElement.style.setProperty('--accent', ACCENT);

// ---------- easing helpers ----------
export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
export const ease = (x) => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };   // cubic in-out
export const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
export const back = (x) => { x = clamp01(x); const c = 1.4; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
export const span = (t, a, b) => clamp01((t - a) / (b - a));
export const lerp = (a, b, k) => a + (b - a) * k;
export const lerpV = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
// time of the n-th spoken occurrence of a word (cues come from the narration's word timing)
export function cue(word, n = 0, fallback = 0) {
  const w = word.toLowerCase(); let k = 0;
  for (const [x, s] of TL.timing || []) if (x.toLowerCase().replace(/[^a-z0-9']/g, '') === w) { if (k++ === n) return s; }
  return fallback;
}

// ---------- three.js stage ----------
const canvas = document.getElementById('c');
const RS = Math.min(1, Math.max(0.4, +(new URLSearchParams(location.search).get('rs') || TL.renderScale || 1)));
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(Math.round(W * RS), Math.round(H * RS), false);
canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
renderer.setClearColor(0x000000, 0);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(26, W / H, 0.1, 100);
scene.add(new THREE.HemisphereLight('#ffffff', '#dfe5ee', 1.6));
const key = new THREE.DirectionalLight('#ffffff', 2.2); key.position.set(3, 8, 6); key.castShadow = true;
key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 8; key.shadow.bias = -0.0004;
Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 30 });
scene.add(key);
const fill = new THREE.DirectionalLight('#dfe9ff', 0.7); fill.position.set(-5, 2, 3); scene.add(fill);
// soft contact shadow on an invisible floor
export const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.10 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

// ---------- materials ----------
export const M = {
  glass: (c = '#cfdbe8', o = 0.22) => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: o, roughness: 0.15, metalness: 0, depthWrite: false, side: THREE.DoubleSide }),
  solid: (c, r = 0.45, m = 0.15) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }),
  glow: (c = ACCENT) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 1, toneMapped: false }),
  line: (c = '#8e9aab', o = 0.55) => new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: o }),
};
export function outline(mesh, c, o) {   // thin technical outline on a see-through part
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 25), M.line(c, o));
  mesh.add(e); return e;
}

// ---------- overlays: title, captions, labels, progress ----------
const $ = (id) => document.getElementById(id);
$('eyebrow').textContent = TL.eyebrow || 'How it works';
$('title').textContent = TL.title || '';
const capEl = $('cap'), labsEl = $('labs'), linesEl = $('lines'), barEl = document.querySelector('#bar i');
const labels = {};
export function label(id, text) {
  const el = document.createElement('div'); el.className = 'lab'; el.innerHTML = `<span class="dot"></span>${text}`; labsEl.appendChild(el);
  const ln = document.createElementNS('http://www.w3.org/2000/svg', 'line'); ln.setAttribute('stroke', ACCENT); ln.setAttribute('stroke-width', '3');
  ln.setAttribute('stroke-linecap', 'round'); linesEl.appendChild(ln);
  const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); dot.setAttribute('r', '7'); dot.setAttribute('fill', ACCENT); linesEl.appendChild(dot);
  labels[id] = { el, ln, dot }; return labels[id];
}
const v3 = new THREE.Vector3();
const toScreen = (p) => { v3.set(...p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; };
// place a label: anchor = 3D point it points at, offset = where the pill sits relative to it (px), k = visibility 0..1
export function showLabel(id, anchor, offset, k) {
  const L = labels[id]; if (!L) return;
  const [ax, ay] = toScreen(anchor), bx = ax + offset[0], by = ay + offset[1];
  const kk = easeOut(k);
  L.el.style.left = bx + 'px'; L.el.style.top = by + 'px';
  L.el.style.opacity = kk; L.el.style.transform = `translate(-50%,-50%) scale(${0.9 + 0.1 * kk})`;
  const lx = lerp(ax, bx, kk), ly = lerp(ay, by, kk);
  L.ln.setAttribute('x1', ax); L.ln.setAttribute('y1', ay); L.ln.setAttribute('x2', lx); L.ln.setAttribute('y2', ly);
  L.ln.setAttribute('opacity', kk > 0.01 ? 1 : 0); L.dot.setAttribute('cx', ax); L.dot.setAttribute('cy', ay); L.dot.setAttribute('opacity', kk);
}

// captions: 2-4 word chunks from the word timing; spoken word in accent, upcoming words dimmed
const chunks = [];
{ let cur = [];
  for (const w of TL.timing || []) { cur.push(w); const txt = cur.map(x => x[0]).join(' ');
    if (cur.length >= 4 || txt.length > 16 || /[,.!?]$/.test(w[0])) { chunks.push(cur); cur = []; } }
  if (cur.length) chunks.push(cur); }
function drawCaption(t) {
  const c = chunks.find((ch, i) => t >= ch[0][1] - 0.05 && t < (chunks[i + 1] ? chunks[i + 1][0][1] - 0.05 : ch[ch.length - 1][2] + 0.6));
  if (!c) { capEl.style.opacity = 0; return; }
  capEl.innerHTML = c.map(([w, s]) => `<span class="${t >= s ? 'on' : 'dim'}">${w.replace(/[,.]$/, '')}</span>`).join(' ');
  const k = easeOut((t - c[0][1] + 0.05) / 0.15);
  capEl.style.opacity = k; capEl.style.transform = `translateY(${(1 - k) * 16}px)`;
  // only the newest spoken word is accent; earlier words of the chunk go dark again
  const spans = capEl.querySelectorAll('span'); let last = -1;
  c.forEach(([, s], i) => { if (t >= s) last = i; });
  spans.forEach((sp, i) => { sp.className = i === last ? 'on' : i < last ? '' : 'dim'; });
}

// the scene module supplies update(t) (moves objects, camera, labels); base draws overlays and renders
export function run(update) {
  window.renderFrame = (t) => {
    update(t);
    camera.updateMatrixWorld();
    const tk = easeOut(t / 0.5);
    $('eyebrow').style.opacity = tk; $('title').style.opacity = tk;
    $('title').style.transform = `translateY(${(1 - tk) * 20}px)`;
    drawCaption(t);
    barEl.style.width = (100 * clamp01(t / TL.duration)).toFixed(2) + '%';
    renderer.render(scene, camera);
  };
  window.__ready = document.fonts.ready.then(() => true);
}
