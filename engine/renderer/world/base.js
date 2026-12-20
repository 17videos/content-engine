// "World" explainer style: a sunlit, textured 3D setting with cut-away views inside it,
// chunky outlined captions and dark orange-text label boxes. Frames are a pure function of t.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const TL = window.__TIMELINE;
export const W = 1080, H = 1920;
export const ORANGE = '#FFA51F';

// ---------- easing ----------
export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
export const ease = (x) => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
export const span = (t, a, b) => clamp01((t - a) / (b - a));
export const lerp = (a, b, k) => a + (b - a) * k;
export const lerpV = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
export function cue(word, n = 0, fallback = 0) {
  const w = word.toLowerCase(); let k = 0;
  for (const [x, s] of TL.timing || []) if (x.toLowerCase().replace(/[^a-z0-9']/g, '') === w) { if (k++ === n) return s; }
  return fallback;
}
// deterministic noise for textures
let seed = 7; export const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// ---------- renderer, sky, sun ----------
const canvas = document.getElementById('c');
const RS = Math.min(1, Math.max(0.4, +(new URLSearchParams(location.search).get('rs') || TL.renderScale || 1)));
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(Math.round(W * RS), Math.round(H * RS), false);
canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.85;
renderer.localClippingEnabled = true;

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(30, W / H, 0.004, 400);

const SUN = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(52), THREE.MathUtils.degToRad(35));
// sky: a clean saturated gradient dome (deep blue overhead -> pale at the horizon), like a game-engine skybox
const skyMat = () => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
  uniforms: { top: { value: new THREE.Color('#2f7fdc') }, mid: { value: new THREE.Color('#7db8ef') }, hor: { value: new THREE.Color('#dcefff') }, ground: { value: new THREE.Color('#8a9a7a') } },
  vertexShader: 'varying vec3 vd; void main(){ vd = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform vec3 top, mid, hor, ground; varying vec3 vd;
    void main(){ float h = vd.y; vec3 c = h > 0.0 ? mix(mix(hor, mid, smoothstep(0.0, 0.18, h)), top, smoothstep(0.18, 0.75, h)) : mix(hor, ground, smoothstep(0.0, 0.05, -h));
      gl_FragColor = vec4(c, 1.0);
#include <colorspace_fragment>
    }` });
export const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), skyMat()); scene.add(sky);
// image-based light from the same sky, so metal and glass reflect it
{ const pm = new THREE.PMREMGenerator(renderer); const sc = new THREE.Scene(); sc.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMat()));
  scene.environment = pm.fromScene(sc, 0.02).texture; scene.environmentIntensity = 0.75; pm.dispose(); }
export const sun = new THREE.DirectionalLight("#fff3e0", 3.4); sun.position.copy(SUN).multiplyScalar(20);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.002; sun.shadow.radius = 3;
scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight('#cfe4ff', '#6d6150', 0.5));
// keep the shadow map tight around what the camera looks at (sharp shadows in close-ups too)
export function aimShadow(target, size) {
  sun.target.position.set(...target); sun.position.copy(SUN).multiplyScalar(Math.max(4, size * 4)).add(sun.target.position);
  Object.assign(sun.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0.01, far: size * 10 });
  sun.shadow.camera.updateProjectionMatrix();
}

// ---------- procedural textures ----------
export function canvasTex(w, h, draw, repeat = [1, 1], srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function speckle(ctx, w, h, n, cols, size = 2) { for (let i = 0; i < n; i++) { ctx.fillStyle = cols[(rnd() * cols.length) | 0]; ctx.globalAlpha = 0.15 + rnd() * 0.35; ctx.fillRect(rnd() * w, rnd() * h, size * (0.5 + rnd()), size * (0.5 + rnd())); } ctx.globalAlpha = 1; }
export const mat = (o) => new THREE.MeshStandardMaterial(o);

// ---------- overlays ----------
const $ = (id) => document.getElementById(id);
const capEl = $('cap'), labsEl = $('labs'), linesEl = $('lines');
const labels = {};
export function label(id, text) {
  const el = document.createElement('div'); el.className = 'lab'; el.textContent = text; labsEl.appendChild(el);
  const ln = document.createElementNS('http://www.w3.org/2000/svg', 'line'); ln.setAttribute('stroke', ORANGE); ln.setAttribute('stroke-width', '5'); linesEl.appendChild(ln);
  const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); dot.setAttribute('r', '10'); dot.setAttribute('fill', ORANGE);
  dot.setAttribute('stroke', '#161618'); dot.setAttribute('stroke-width', '4'); linesEl.appendChild(dot);
  labels[id] = { el, ln, dot };
}
const v3 = new THREE.Vector3();
export const toScreen = (p) => { v3.copy(p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; };
// anchor: THREE.Vector3 (world) the label points at; offset px; k visibility 0..1
export function showLabel(id, anchor, offset, k) {
  const L = labels[id]; const kk = easeOut(k);
  if (kk < 0.01) { L.el.style.opacity = 0; L.ln.setAttribute('opacity', 0); L.dot.setAttribute('opacity', 0); return; }
  const [ax, ay] = toScreen(anchor);
  // keep the whole box on screen (and clear of the caption band)
  const hw = (L.el.offsetWidth || 300) / 2 + 30, hh = (L.el.offsetHeight || 70) / 2 + 30;
  const bx = Math.min(W - hw, Math.max(hw, ax + offset[0])), by = Math.min(H - 260, Math.max(hh + 60, ay + offset[1]));
  L.el.style.left = bx + 'px'; L.el.style.top = by + 'px'; L.el.style.opacity = kk;
  L.el.style.transform = `translate(-50%,-50%) scale(${0.85 + 0.15 * kk})`;
  L.ln.setAttribute('x1', ax); L.ln.setAttribute('y1', ay); L.ln.setAttribute('x2', lerp(ax, bx, kk)); L.ln.setAttribute('y2', lerp(ay, by, kk));
  L.ln.setAttribute('opacity', 1); L.dot.setAttribute('cx', ax); L.dot.setAttribute('cy', ay); L.dot.setAttribute('opacity', 1);
}
// captions: chunks of 1-3 words (max ~14 chars), each pops in on its first word
const chunks = [];
{ let cur = [];
  for (const w of TL.timing || []) { cur.push(w); const txt = cur.map(x => x[0]).join(' ');
    if (cur.length >= 3 || txt.length > 12 || /[,.!?]$/.test(w[0])) { chunks.push(cur); cur = []; } }
  if (cur.length) chunks.push(cur); }
function drawCaption(t) {
  const i = chunks.findIndex((ch, j) => t >= ch[0][1] - 0.04 && t < (chunks[j + 1] ? chunks[j + 1][0][1] - 0.04 : ch[ch.length - 1][2] + 0.5));
  if (i < 0) { capEl.style.opacity = 0; return; }
  const c = chunks[i];
  capEl.textContent = c.map(x => x[0].replace(/[,.]$/, '')).join(' ');
  const k = easeOut((t - c[0][1] + 0.04) / 0.12);
  capEl.style.opacity = 1; capEl.style.transform = `scale(${0.82 + 0.18 * k})`;
}

// ---------- optional post-processing (ambient occlusion, bloom, depth of field) ----------
// Scenes opt in with usePost({...}); the approved lock video renders without it.
let composer = null; export const post = {};
export function usePost({ ao = true, aoRadius = 0.25, bloom = 0.3, bloomThreshold = 0.85, dof = true } = {}) {
  const rw = Math.round(W * RS), rh = Math.round(H * RS);
  const rt = new THREE.WebGLRenderTarget(rw, rh, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, rt); composer.setPixelRatio(1); composer.setSize(rw, rh);
  composer.addPass(new RenderPass(scene, camera));
  if (ao) { const g = new GTAOPass(scene, camera, rw, rh); g.output = GTAOPass.OUTPUT.Default; g.blendIntensity = 1.0;
    g.updateGtaoMaterial({ radius: aoRadius, distanceExponent: 1.5, thickness: 1, scale: 1, samples: 12 }); g.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
    composer.addPass(g); post.ao = g; }
  if (bloom) { const b = new UnrealBloomPass(new THREE.Vector2(rw, rh), bloom, 0.5, bloomThreshold); composer.addPass(b); post.bloom = b; }
  if (dof) { const d = new BokehPass(scene, camera, { focus: 3, aperture: 0, maxblur: 0.008 }); composer.addPass(d); post.dof = d; }
  composer.addPass(new OutputPass());
}
// focus distance in world units; aperture ~ blur strength (0 = off)
export function setFocus(dist, aperture = 0.002) { if (!post.dof) return; const u = post.dof.uniforms; u.focus.value = dist; u.aperture.value = aperture / Math.max(0.05, dist); post.dof.enabled = aperture > 0; }

export function setVignette(k) { const v = document.getElementById('vig'); if (v) v.style.opacity = k; }

export function run(update) {
  window.renderFrame = (t) => { update(t);
    if (TL.debugCam) { const d = TL.debugCam; camera.position.set(d[0], d[1], d[2]); camera.lookAt(d[3], d[4], d[5]); camera.fov = d[6] || 30; camera.near = 0.01; camera.far = 800; camera.updateProjectionMatrix(); if (post.dof) post.dof.enabled = false; }
    camera.updateMatrixWorld(); sky.position.copy(camera.position); drawCaption(t);
    if (composer) composer.render(); else renderer.render(scene, camera); };
  window.__ready = document.fonts.load('800 80px Montserrat').then(() => document.fonts.ready).then(() => true);
}
