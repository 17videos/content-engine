// Plays a timeline deterministically: window.renderFrame(t) draws the exact frame for time t.
import * as THREE from 'three';
import { makeCharacter as makeBlock, pose, lerpPose, applyPose } from './characters.js';
import { makeCharacter as makeToy } from './toy.js';
import { SETS, PROPS } from './sets.js';

const TL = window.__TIMELINE;
const W = TL.width || 1080, H = TL.height || 1920;
const brand = TL.brand || {};
const makeCharacter = brand.charStyle === 'blocky' ? makeBlock : makeToy;

// ---------- DOM overlays ----------
document.documentElement.style.setProperty('--hi', brand.highlight || '#FFD84D');
document.documentElement.style.setProperty('--capfont', brand.captionFont || '"Baloo 2"');
document.documentElement.style.setProperty('--captop', (brand.captionTop ?? 62) + '%');
const capEl = document.getElementById('cap'), labelEl = document.getElementById('label'), flashEl = document.getElementById('flash');
if (brand.uppercase) capEl.style.textTransform = 'uppercase';

// ---------- Three.js ----------
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 200);

function seeded(n) { let a = n * 9301 + 49297; return () => { a = (a * 9301 + 49297) % 233280; return a / 233280; }; }
const easeInOut = (x) => { x = Math.max(0, Math.min(1, x)); return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };

const FACING = { camera: 0, left: -Math.PI / 2, right: Math.PI / 2, away: Math.PI, tl: -0.6, tr: 0.6 };

// ---------- Build one scene ----------
function buildScene(sc, idx) {
  const scene = new THREE.Scene();
  const set = (SETS[sc.set?.name] || SETS.studio)(sc.set?.params || {});
  scene.add(set.g);
  scene.background = set.bgTex || new THREE.Color(set.bg);
  if (set.fog) scene.fog = new THREE.Fog(...set.fog);
  scene.add(new THREE.HemisphereLight('#eaf2ff', '#a08c74', set.spot ? 0.5 : 0.95));
  const sun = new THREE.DirectionalLight('#fff1dc', set.spot ? 0.6 : 2.6);
  sun.position.set(4, 9, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
  sun.shadow.bias = -0.0005; sun.shadow.radius = 4; scene.add(sun);
  if (set.spot) { const sp = new THREE.SpotLight('#fff1d0', 60, 20, 0.45, 0.5); sp.position.set(0, 9, 2); sp.castShadow = true; scene.add(sp); scene.add(sp.target); }

  const actors = {}, focus = [];
  for (const a of sc.actors || []) {
    const ch = makeCharacter(a); scene.add(ch);
    actors[a.id] = { spec: a, ch, phase: (a.id.length * 0.37) % 1 };
  }
  for (const p of sc.props || []) {
    const make = PROPS[p.type]; if (!make) continue;
    const obj = make(p);
    if (p.scale) obj.scale.setScalar(p.scale);
    if (p.rot) obj.rotation.y = p.rot * Math.PI / 180;
    if (p.held_by && actors[p.held_by]) {
      const hand = actors[p.held_by].ch.userData.parts.arms[1].hand;
      obj.position.set(0, -0.08, 0.06); obj.rotation.x = -0.2; hand.add(obj);
    } else { obj.position.set(p.x || 0, p.y || 0, p.z || 0); scene.add(obj); }
    obj.userData.appear = p.appear;  // fraction of scene when it pops in
    if (!p.held_by && p.focus !== false && !['desk', 'chair', 'bench', 'bed', 'door', 'train', 'board'].includes(p.type)) focus.push({ x: p.x || 0, z: p.z || 0, w: ['tank', 'car', 'racecar', 'horse', 'cow', 'ship', 'plane', 'missile'].includes(p.type) ? 0.9 : 0.35 });
  }
  return { scene, actors, sc, rnd: seeded(idx + 1), props: scene, focus };
}

// ---------- Actor state at local time ----------
function actorState(A, lt, dur) {
  const s = A.spec;
  const seq = (s.actions && s.actions.length) ? s.actions : [{ at: 0, do: s.action || 'idle', expr: s.expr, to: s.to }];
  const segs = seq.map((x, i) => ({ ...x, t0: (x.at || 0) * dur, t1: i + 1 < seq.length ? (seq[i + 1].at || 0) * dur : dur }));
  let cur = 0; for (let i = 0; i < segs.length; i++) if (lt >= segs[i].t0) cur = i;
  // position: walk segments move between waypoints
  let x = s.x || 0, z = s.z || 0, heading = null;
  for (let i = 0; i <= cur; i++) {
    const g = segs[i]; if (!g.to) continue;
    const u = i < cur ? 1 : easeInOut((lt - g.t0) / Math.max(0.01, g.t1 - g.t0));
    const nx = x + (g.to[0] - x) * u, nz = z + (g.to[1] - z) * u;
    if (i === cur && u < 1) heading = Math.atan2(g.to[0] - x, g.to[1] - z);
    x = nx; z = nz;
  }
  const g = segs[cur];
  let p = pose(g.do, lt - g.t0, A.phase * 5);
  if (cur > 0 && lt - g.t0 < 0.18) p = lerpPose(pose(segs[cur - 1].do, lt - segs[cur - 1].t0, A.phase * 5), p, (lt - g.t0) / 0.18);
  let expr = g.expr || p.expr || s.expr || 'neutral';
  if (p.expr === 'talk' && g.expr) expr = (Math.floor(lt * 7) % 2) ? 'talk' : g.expr;
  const blinkT = (lt + A.phase * 3) % 3.3;
  if (blinkT < 0.12 && ['neutral', 'smug', 'sad', 'worried', 'angry'].includes(expr)) expr = 'blink';
  let face = g.face ?? s.facing ?? 'camera';
  let yaw = typeof face === 'number' ? face * Math.PI / 180 : (FACING[face] ?? 0);
  if (heading !== null && p.move) yaw = heading;
  return { x, z, yaw, p, expr };
}

// ---------- Camera ----------
const PRESET = { wide: [6.2, 2.0, 1.05], medium: [3.7, 1.5, 1.2], close: [2.4, 1.6, 1.45], low: [3.0, 0.5, 1.35], two: [4.6, 1.6, 1.12], over: [0, 0, 0] };
function placeCamera(S, shot, lt, positions) {
  // Auto-framing: fit the shot's actors plus the scene's subject props inside the narrow 9:16 frame.
  const ids = shot.target ? [].concat(shot.target) : Object.keys(positions);
  const pts = [];
  for (const id of ids) if (positions[id]) pts.push({ x: positions[id].x, z: positions[id].z, w: 0.35 });
  if (shot.cam !== 'close') { for (const id of Object.keys(positions)) if (!ids.includes(id)) pts.push({ ...positions[id], w: 0.35 }); pts.push(...S.focus); }
  if (!pts.length) pts.push({ x: shot.at ? shot.at[0] : 0, z: shot.at ? shot.at[1] : 0, w: 0.4 });
  const minX = Math.min(...pts.map(p => p.x - p.w)), maxX = Math.max(...pts.map(p => p.x + p.w));
  const tx = shot.cam === 'close' ? pts[0].x : (minX + maxX) / 2;
  const tz = shot.cam === 'close' ? pts[0].z : pts.reduce((a, p) => a + p.z, 0) / pts.length;
  const halfW = (maxX - minX) / 2 + 0.25;
  const hfov = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(20)) * W / H);
  const fitD = halfW / Math.tan(hfov / 2) + Math.max(0, ...pts.map(p => p.z - tz));
  const u = (lt - shot.t0) / Math.max(0.01, shot.t1 - shot.t0);
  const drift = Math.sin(lt * 0.9 + shot.seed * 10) * 0.03;
  if (shot.cam === 'over') {
    camera.position.set(tx + drift, Math.max(4.6, fitD * 0.9) - u * 0.4, tz + 2.6); camera.lookAt(tx, 0.7, tz);
  } else {
    let [d0, h, ly] = PRESET[shot.cam] || PRESET.medium;
    // close-ups follow the character's real head height (kids are shorter)
    if (shot.cam === 'close') { const sc = (positions[ids[0]] || {}).s || 1; h *= sc; ly *= sc; d0 *= Math.max(0.8, sc); }
    const yaw = (shot.yaw ?? 0) * Math.PI / 180;
    const d = Math.max(d0, shot.cam === 'close' ? 0 : Math.min(fitD, 9)) * (1.06 - 0.1 * easeInOut(u)) * (shot.zoom || 1);
    camera.position.set(tx + Math.sin(yaw) * d + drift, h + (shot.cam === 'low' ? 0 : drift), tz + Math.cos(yaw) * d);
    camera.lookAt(tx, ly + (shot.lookY || 0), tz);
  }
  // quick punch-in at the start of a shot
  const k = Math.min(1, (lt - shot.t0) / 0.22);
  camera.fov = 40 * (shot.punch ? (0.9 + 0.1 * easeInOut(k)) : 1);
  camera.updateProjectionMatrix();
}

// ---------- Main entry ----------
const built = new Map();
let currentIdx = -1;
function sceneAt(t) { for (let i = 0; i < TL.scenes.length; i++) if (t < TL.scenes[i].end) return i; return TL.scenes.length - 1; }

window.renderFrame = (t) => {
  const idx = sceneAt(t);
  if (idx !== currentIdx) {
    // free the previous scene's GPU memory
    if (built.has(currentIdx)) { built.get(currentIdx).scene.traverse(o => o.geometry && o.geometry.dispose()); built.delete(currentIdx); }
    if (!built.has(idx)) built.set(idx, buildScene(TL.scenes[idx], idx));
    currentIdx = idx;
  }
  const S = built.get(idx), sc = S.sc, lt = t - sc.start, dur = sc.end - sc.start;
  const positions = {};
  for (const id in S.actors) {
    const A = S.actors[id], st = actorState(A, lt, dur);
    A.ch.position.set(st.x, st.p.bob - st.p.sitDrop * 0.9, st.z);
    A.ch.rotation.set(-st.p.fall * 1.45, st.yaw, 0);
    applyPose(A.ch, st.p, st.expr);
    positions[id] = { x: st.x, z: st.z, s: A.ch.scale.x };
  }
  S.scene.traverse(o => { if (o.userData.appear !== undefined) { const at = o.userData.appear * dur; const k = Math.max(0, Math.min(1, (lt - at) / 0.25)); const s = k < 1 ? k * 1.15 : 1; o.visible = lt >= at; o.scale.setScalar((o.userData.baseScale ??= o.scale.x) * (k < 1 ? s : 1)); } });
  S.scene.traverse(o => { const an = o.userData.anim; if (!an) return; o.userData.base ??= o.position.clone(); const b = o.userData.base;
    if (an === 'bob') o.position.y = b.y + Math.abs(Math.sin(lt * 5)) * 0.04;
    else if (an === 'hop') o.position.y = b.y + Math.max(0, Math.sin(lt * 6)) * 0.25;
    else if (an === 'peck') { o.rotation.x = Math.max(0, Math.sin(lt * 10)) * 0.5; }
    else if (an === 'swim') { o.position.y = b.y + Math.sin(lt * 3) * 0.08; o.rotation.y = Math.sin(lt * 2) * 0.3; }
    else if (an === 'fly') { o.position.x = b.x + (lt - dur / 2) * 1.2; o.position.y = b.y + Math.sin(lt * 2) * 0.1; }
    else if (an === 'launch') { o.position.y = b.y + Math.max(0, lt - 0.5) ** 2 * 1.5; } });
  const shots = (sc.shots && sc.shots.length ? sc.shots : [{ cam: 'medium' }]).map((s, i, arr) => ({ ...s, seed: i + idx, t0: (s.at || 0) * dur, t1: i + 1 < arr.length ? (arr[i + 1].at || 0) * dur : dur }));
  let shot = shots[0]; for (const s of shots) if (lt >= s.t0) shot = s;
  placeCamera(S, shot, lt, positions);
  renderer.render(S.scene, camera);

  // captions
  const cap = (TL.captions || []).find(c => t >= c.start && t < c.end);
  if (cap) {
    if (capEl.dataset.k !== String(cap.start)) { capEl.innerHTML = cap.words.map(w => `<span class="${w.hi ? 'hi' : ''}">${w.w}</span>`).join(' '); capEl.dataset.k = String(cap.start); }
    const k = Math.min(1, (t - cap.start) / 0.12);
    capEl.style.transform = `translate(-50%,-50%) scale(${0.82 + 0.26 * Math.sin(k * Math.PI * 0.75) + (k >= 1 ? 0 : 0)})`;
    capEl.style.opacity = 1;
  } else capEl.style.opacity = 0;
  // big labels (e.g. "SORRY WE'RE EARLY")
  const lab = (TL.labels || []).find(l => t >= l.start && t < l.end);
  if (lab) {
    labelEl.textContent = lab.text; const k = Math.min(1, (t - lab.start) / 0.18);
    labelEl.style.transform = `translate(-50%,0) rotate(${lab.tilt ?? -3}deg) scale(${0.6 + 0.4 * k + 0.08 * Math.sin(k * Math.PI)})`; labelEl.style.opacity = 1;
  } else labelEl.style.opacity = 0;
  // white flash on scene cuts that ask for it
  const fl = sc.flash ? Math.max(0, 1 - lt / 0.15) : 0; flashEl.style.opacity = fl * 0.7;
};
window.__ready = document.fonts.ready.then(() => true);
