// Plays a timeline deterministically: window.renderFrame(t) draws the exact frame for time t.
import * as THREE from 'three';
import { makeCharacter as makeBlock, pose, lerpPose, applyPose } from './characters.js';
import { makeCharacter as makeToy } from './toy.js';
import { SETS, PROPS } from './sets.js';
import { ALIAS as EXPR_ALIAS } from './toy_face.js';
import { actionPose, applyRig, blend as blendRig, MOVING, TALKING } from './mocap.js';

const TL = window.__TIMELINE;
const W = TL.width || 1080, H = TL.height || 1920;
const brand = TL.brand || {};
const makeCharacter = brand.charStyle === 'blocky' ? makeBlock : makeToy;
const MOCAP = brand.charStyle !== 'blocky';
// natural ground speed of each moving clip (m/s at toy scale), used to match feet to the actual movement
const NAT_SPEED = { walk: 0.95, walk_formal: 0.9, run: 2.2, sprint: 3.4, sneak: 0.6, carry: 0.8, zombie: 0.5, swim: 0.8 };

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

// ---------- Faces: deterministic lip flap and blinking ----------
const hash1 = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
// mouth openness 0..1 and vowel roundness for talking: irregular syllables (~6-8 per second) grouped into words with short pauses
function lipFlap(t, seed) {
  const x = t * 6.8 + 0.45 * Math.sin(t * 2.3 + seed * 9) + seed * 17;
  const i = Math.floor(x), f = x - i;
  const word = Math.floor(t * 1.15 + seed * 5 + 0.3 * Math.sin(t * 0.7));
  const pause = hash1(word * 3.1 + seed * 50) < 0.2 && (t * 1.15 + seed * 5 + 0.3 * Math.sin(t * 0.7)) % 1 > 0.72;
  const amp = pause ? 0 : hash1(i + seed * 91) < 0.12 ? 0.15 : 0.35 + 0.65 * hash1(i * 1.37 + 7 + seed * 13);
  return { o: amp * (0.15 + 0.85 * Math.pow(Math.sin(Math.PI * f), 0.8)), v: hash1(i * 2.11 + 3 + seed * 29) };
}
// blink closure 0..1: irregular intervals (1.8-5 s), fast close / slower open, occasional double blink
function blinkAt(t, seed) {
  const curve = (d) => d < 0 ? 0 : d < 0.055 ? d / 0.055 : d < 0.085 ? 1 : d < 0.21 ? 1 - (d - 0.085) / 0.125 : 0;
  let tb = 0.3 + hash1(seed * 37) * 2.2, b = 0;
  for (let k = 0; tb < t + 0.01 && k < 400; k++) {
    b = Math.max(b, curve(t - tb));
    if (hash1(seed * 11 + k * 5.3) < 0.18) b = Math.max(b, curve(t - tb - 0.26));
    tb += 1.8 + 3.2 * hash1(seed * 23 + k * 1.7);
  }
  return b;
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
  let rig = null;
  if (MOCAP) {
    const rate = (sg, i) => {
      if (!sg.to || !NAT_SPEED[sg.do]) return 1;
      let px = s.x || 0, pz = s.z || 0; for (let j = 0; j < i; j++) if (segs[j].to) { px = segs[j].to[0]; pz = segs[j].to[1]; }
      const v = Math.hypot(sg.to[0] - px, sg.to[1] - pz) / Math.max(0.3, sg.t1 - sg.t0) * 1.35;   // eased: peak speed ~1.35x average
      return Math.max(0.45, Math.min(1.4, v / NAT_SPEED[sg.do]));
    };
    rig = actionPose(g.do, lt - g.t0, A.phase * 5, rate(g, cur));
    if (cur > 0 && lt - g.t0 < 0.22) { const sp = segs[cur - 1]; rig = blendRig(actionPose(sp.do, lt - sp.t0, A.phase * 5, rate(sp, cur - 1)), rig, easeInOut((lt - g.t0) / 0.22)); }
    if (MOVING.has(g.do)) p.move = 1;
  }
  // expression: explicit segment/actor expr wins over the action's default face; 'talk' becomes a lip-flap layer
  const segExpr = (sg, pe) => { const e = sg.expr || (pe && pe !== 'talk' ? pe : null) || s.expr || 'neutral'; return e === 'talk' ? 'neutral' : e; };
  const expr = segExpr(g, p.expr);
  const talking = (g.talk ?? s.talk ?? TALKING.has(g.do)) || g.expr === 'talk' || (!g.expr && s.expr === 'talk');
  // when did this expression start (consecutive segments with the same face keep running), and what was before it
  let i0 = cur, prev = null;
  while (i0 > 0) { const sp = segs[i0 - 1], pe = segExpr(sp, pose(sp.do, Math.max(0, lt - sp.t0), A.phase * 5).expr); if (pe !== expr) { prev = pe; break; } i0--; }
  const et = lt - segs[i0].t0;
  if (A.fseed === undefined) { let h = 7; for (const ch of String(s.id)) h = (h * 31 + ch.charCodeAt(0)) % 9973; A.fseed = h / 9973; }
  const fx = { t: lt, et, blink: blinkAt(lt, A.fseed), talk: 0, vowel: 0.5 };
  if (prev && et < 0.16) { fx.from = prev; fx.k = et / 0.16; }
  if (talking) { const tk = lipFlap(lt, A.fseed); fx.talk = tk.o * Math.min(1, (lt - g.t0) / 0.1); fx.vowel = tk.v; }
  const look = g.look ?? s.look;
  if (look !== undefined) { const L = { left: -1, right: 1, up: 0, down: 0, camera: 0 }; fx.look = typeof look === 'number' ? look : (L[look] ?? 0); fx.lookY = look === 'up' ? 1 : look === 'down' ? -1 : 0; }
  let face = g.face ?? s.facing ?? 'camera';
  let yaw = typeof face === 'number' ? face * Math.PI / 180 : (FACING[face] ?? 0);
  if (heading !== null && p.move) yaw = heading;
  return { x, z, yaw, p, expr, fx, rig };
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
    if (st.rig) {
      const sc = A.ch.scale.x, [rx, ry, rz] = st.rig.root, c = Math.cos(st.yaw), sn = Math.sin(st.yaw);
      A.ch.position.set(st.x + (rx * c + rz * sn) * sc, ry * sc, st.z + (-rx * sn + rz * c) * sc);
      A.ch.rotation.set(-(st.rig.fall || 0) * 1.45, st.yaw, 0);
    } else {
      A.ch.position.set(st.x, st.p.bob - st.p.sitDrop * 0.9, st.z);
      A.ch.rotation.set(-st.p.fall * 1.45, st.yaw, 0);
    }
    // face first (with blend/talk/blink layers), then the pose; applyPose repeats the same name, which setExpr treats as a no-op
    const nm = brand.charStyle === 'blocky' ? (st.fx.talk > 0.4 ? 'talk' : st.fx.blink > 0.6 && ['neutral', 'smug', 'sad', 'worried', 'angry'].includes(EXPR_ALIAS[st.expr] || st.expr) ? 'blink' : (EXPR_ALIAS[st.expr] || st.expr)) : st.expr;
    A.ch.userData.parts.setExpr(nm, st.fx);
    if (st.rig) applyRig(A.ch, st.rig); else applyPose(A.ch, st.p.expr ? { ...st.p, expr: null } : st.p, nm);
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
