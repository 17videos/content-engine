// Plays a timeline deterministically: window.renderFrame(t) draws the exact frame for time t.
import * as THREE from 'three';
import { makeCharacter as makeBlock, pose, lerpPose, applyPose, PRESETS } from './characters.js';
const PRESETS_SCALE = (a) => (PRESETS[a.type]?.scale || 1) * 0.95;
import { makeCharacter as makeToy } from './toy.js';
import { SETS, PROPS } from './sets.js';
import { HANDHELD, ON_SURFACE, SURFACES, FREESTANDING, USE_ACTS, handFor, attachHeld, updateHeld } from './props_extra.js';
import { ALIAS as EXPR_ALIAS } from './toy_face.js';
import { segmentPose, applyRig, blend as blendRig, MOVING, TALKING, SITTING, clipPose, postureAfter } from './mocap.js';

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
// brand look: colour grade, vignette, fog, caption style (all optional; per-scene `mood` overrides the grade)
const LOOK = brand.look || {};
const CAP_STYLES = new Set(['bouncy', 'serif', 'bold']);
const capStyleOf = (sc) => CAP_STYLES.has(sc.captionStyle) ? sc.captionStyle : CAP_STYLES.has(LOOK.captionStyle) ? LOOK.captionStyle : 'bouncy';
const tintEl = document.getElementById('tint'), vigEl = document.getElementById('vig'), chatEl = document.getElementById('chat');
const GRADES = new Set(['normal', 'night', 'warm', 'cool']);
const gradeOf = (sc) => GRADES.has(sc.mood) ? sc.mood : GRADES.has(LOOK.grade) ? LOOK.grade : 'normal';
// screen-space tint (soft-light) per grade, on top of the lighting change
const TINT = { night: 'rgba(40,46,150,0.55)', warm: 'rgba(255,150,70,0.35)', cool: 'rgba(70,130,255,0.3)' };
const clamp01 = (x) => Math.max(0, Math.min(1, x));

// ---------- Three.js ----------
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
// speed: draw the 3D scene at a lower internal resolution and let the browser scale it up; captions, labels
// and chat bubbles are HTML on top, so text stays sharp at full 1080x1920. renderScale 1 = full resolution.
const RS = Math.min(1, Math.max(0.4, +(new URLSearchParams(location.search).get('rs') || TL.renderScale || 1)));
const SHADOW = RS < 1 ? 1024 : 2048;
renderer.setPixelRatio(1); renderer.setSize(Math.round(W * RS), Math.round(H * RS), false);
canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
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
  const hemi = new THREE.HemisphereLight('#eaf2ff', '#a08c74', set.spot ? 0.5 : 0.95); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff1dc', set.spot ? 0.6 : 2.6);
  sun.position.set(4, 9, 6); sun.castShadow = true; sun.shadow.mapSize.set(SHADOW, SHADOW);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
  sun.shadow.bias = -0.0005; sun.shadow.radius = 4; scene.add(sun);
  if (set.spot) { const sp = new THREE.SpotLight('#fff1d0', 60, 20, 0.45, 0.5); sp.position.set(0, 9, 2); sp.castShadow = true; scene.add(sp); scene.add(sp.target); }
  const grade = gradeOf(sc), exposure = applyGrade(scene, set, grade);

  const actors = {}, focus = [];
  // personal space: no two characters start or end a walk closer than MIN (gestures like crouch/pickup step forward)
  {
    const MIN = 1.15, pts = [];
    for (const a of sc.actors || []) { pts.push({ a, o: a, k: null }); for (const x of a.actions || []) if (x.to) pts.push({ a, o: x, k: 'to' }); }
    const gx = (p) => p.k ? p.o.to[0] : (p.o.x || 0), gz = (p) => p.k ? p.o.to[1] : (p.o.z || 0);
    const sx = (p, v) => { v = Math.max(-2.3, Math.min(2.3, v)); if (p.k) p.o.to = [v, p.o.to[1]]; else p.o.x = v; };
    for (let it = 0; it < 30; it++) {
      let moved = false;
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const P = pts[i], Q = pts[j]; if (P.a === Q.a) continue;
        const dx = gx(Q) - gx(P), dz = gz(Q) - gz(P), d = Math.hypot(dx, dz); if (d >= MIN) continue;
        // push sideways (screen x), keeping each character on its own side
        const side = Math.abs(dx) > 1e-3 ? Math.sign(dx) : ((P.a.x || 0) <= (Q.a.x || 0) ? 1 : -1);
        const need = Math.sqrt(Math.max(0, MIN * MIN - dz * dz)) - Math.abs(dx);
        sx(P, gx(P) - side * (need / 2 + 0.01)); sx(Q, gx(Q) + side * (need / 2 + 0.01)); moved = true;
      }
      if (!moved) break;
    }
  }
  for (const a of sc.actors || []) {
    const ch = makeCharacter(a); scene.add(ch);
    actors[a.id] = { spec: a, ch, phase: (a.id.length * 0.37) % 1 };
  }
  // ---- staging rules ("physics"): chairs under sitters, small things in hands, symbols float, everything else on the floor, nothing inside a character
  const props = (sc.props || []).map(p => ({ ...p }));
  const sitters = (sc.actors || []).filter(a => (a.actions || [{ do: a.action }]).some(x => SITTING.has(x.do) && x.do !== 'drive'));
  const seatAt = (a) => { const sc0 = (a.scale || 1) * (PRESETS_SCALE(a)), yaw = typeof a.facing === 'number' ? a.facing * Math.PI / 180 : (FACING[a.facing] ?? 0);
    const r = clipPose('Sitting_Idle_Loop', 0).root, lx = r[0] * sc0, lz = r[2] * sc0;
    return { x: (a.x || 0) + lx * Math.cos(yaw) + lz * Math.sin(yaw), z: (a.z || 0) - lx * Math.sin(yaw) + lz * Math.cos(yaw), yaw, s: sc0 }; };
  for (const a of sitters) {
    const st = seatAt(a);
    for (let i = props.length - 1; i >= 0; i--) if (['chair', 'bench'].includes(props[i].type) && Math.hypot((props[i].x || 0) - st.x, (props[i].z || 0) - st.z) < 0.9) props.splice(i, 1);
    props.push({ type: 'chair', x: st.x, z: st.z, rot: st.yaw * 180 / Math.PI, _seat: st.s, _for: a.id });
  }
  // small things go in a hand; with no free hand, onto a surface (an existing desk/table nearby, or a small table we bring);
  // never alone on the floor. Big things rest on the floor and are kept clear of the characters below.
  const SYMBOL = new Set(['icon', 'lightbulb', 'brain']);
  const acts = (a) => (a.actions && a.actions.length) ? a.actions : [{ do: a.action || 'idle' }];
  const handsUsed = {};   // actor id -> Set of hand indices already holding something
  const useHand = (id, hi) => (handsUsed[id] ||= new Set()).add(hi);
  for (const p of props) if (p.held_by && !actors[p.held_by]) delete p.held_by;
  for (const p of props) if (p.held_by) { const a = actors[p.held_by].spec; let hi = handFor(p.type, acts(a)); if (handsUsed[a.id]?.has(hi)) hi = 1 - hi; p._hand = hi; useHand(a.id, hi); }
  const surfaceProps = props.filter(p => SURFACES.has(p.type) && p.y === undefined);
  const nearSurface = (p, r) => { let best = null, bd = r; for (const s of surfaceProps) { const d = Math.hypot((s.x || 0) - (p.x || 0), (s.z || 0) - (p.z || 0)); if (d < bd) { bd = d; best = s; } } return best; };
  const free = (a) => !handsUsed[a.id] || handsUsed[a.id].size === 0;
  for (const p of props) if (HANDHELD.has(p.type) && !p.held_by && p.held_by !== false && p.y === undefined) {
    const cand = (sc.actors || []).filter(free), dist = (a) => Math.hypot((a.x || 0) - (p.x || 0), (a.z || 0) - (p.z || 0));
    const users = cand.filter(a => acts(a).some(x => USE_ACTS.has(x.do)));
    // an item put right by a desk/table (and nobody is using objects) is meant to be on it
    const surf = nearSurface(p, 0.9);
    let best = null;
    if (users.length) best = users.sort((a, b) => dist(a) - dist(b))[0];
    else if (!(surf && cand.every(a => dist(a) > Math.hypot((surf.x || 0) - (p.x || 0), (surf.z || 0) - (p.z || 0))))) best = cand.sort((a, b) => dist(a) - dist(b))[0];
    if (best) { p.held_by = best.id; p._hand = handFor(p.type, acts(best)); useHand(best.id, p._hand); }
  }
  // everything small and unheld needs a surface: the nearest desk/table within 1.5 m, else a small table of its own
  for (const p of [...props]) if ((HANDHELD.has(p.type) || ON_SURFACE.has(p.type)) && !FREESTANDING.has(p.type) && !p.held_by && p.y === undefined) {
    let s = nearSurface(p, 1.5);
    if (!s) { s = { type: 'table', x: p.x || 0, z: p.z || 0, _auto: true }; props.push(s); surfaceProps.push(s); }
    (s._items ||= []).push(p); p._on = s;
  }
  const placed = [], checked = [];
  const build = (p, held) => { const make = (held && p.type === 'money') ? PROPS.cash : PROPS[p.type]; return make ? make(held ? { ...p, _held: true } : p) : null; };
  for (const p of props) {
    if (p._on) continue;   // built with its surface
    const held = !!(p.held_by && actors[p.held_by]);
    let obj = build(p, held); if (!obj) continue;
    obj.name ||= p.type;
    if (p.scale) obj.scale.setScalar(p.scale);
    if (held) {
      attachHeld(actors[p.held_by].ch, obj, p.type, p._hand ?? 1);
    } else {
      if (p.rot) obj.rotation.y = p.rot * Math.PI / 180;
      obj.position.set(p.x || 0, p.y || 0, p.z || 0);
      if (p._seat) { obj.scale.set(p._seat, 0.37 * p._seat / 0.49, p._seat); obj.userData.seatFor = p._for; }
      scene.add(obj); obj.updateMatrixWorld(true);
      if (p.type === 'planet' && sc.set?.name !== 'space' && p.y === undefined) { obj.position.set(p.x || 0, 2.6, Math.min(p.z || 0, -4.5)); }
      else if (SYMBOL.has(p.type) && p.y === undefined) { obj.position.y = 1.75; obj.userData.anim ??= 'bob'; obj.userData.symbol = true; }
      else if (!['fly', 'launch'].includes(obj.userData.anim)) {
        if (p.y === undefined) { const bb = new THREE.Box3().setFromObject(obj); if (isFinite(bb.min.y)) obj.position.y -= bb.min.y; }   // rest on the floor
        if (Math.abs(obj.position.y - (p.y || 0)) > 0.01) {
          // wrap it in a pivot at floor level, so the pop-in scale grows it from the floor (not from underground)
          const w = new THREE.Group(); w.name = obj.name; w.position.set(obj.position.x, p.y || 0, obj.position.z); w.userData = obj.userData; obj.userData = {};
          scene.remove(obj); obj.position.set(0, obj.position.y - (p.y || 0), 0); w.rotation.y = obj.rotation.y; obj.rotation.y = 0; w.add(obj); scene.add(w); w.updateMatrixWorld(true); obj = w;
        }
        checked.push(obj); if (!p._nopush) placed.push(obj);
      }
      // items standing on this surface: children of it (so they move with it), spread along its top, front half
      if (p._items) {
        obj.updateMatrixWorld(true);
        const bb = new THREE.Box3().setFromObject(obj), n = p._items.length, cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
        const span = Math.max(0, (bb.max.x - bb.min.x) - 0.3), order = [...p._items].sort((a, b) => (a.x || 0) - (b.x || 0));
        order.forEach((it, k) => {
          const io = build(it, false); if (!io) return;
          if (it.scale) io.scale.setScalar(it.scale);
          io.rotation.y = (it.rot || 0) * Math.PI / 180;
          const ib = new THREE.Box3().setFromObject(io);
          const x = n === 1 ? Math.max(bb.min.x + 0.12, Math.min(bb.max.x - 0.12, p._auto ? cx : (it.x ?? cx))) : cx - span / 2 + span * k / (n - 1);
          // highest point of the surface under the item (a desk top, not a computer already standing there)
          io.position.set(x, bb.max.y - ib.min.y, Math.min(bb.max.z - 0.1, cz + (bb.max.z - cz) * 0.25));
          scene.add(io); obj.attach(io);
          io.userData.appear = it.appear;
          if (it.focus !== false) { const wp = io.getWorldPosition(new THREE.Vector3()); focus.push({ x: wp.x, z: wp.z, w: 0.3 }); }
        });
      }
    }
    obj.userData.appear = p.appear;  // fraction of scene when it pops in
    if (!p.held_by && p.focus !== false && !['desk', 'chair', 'bench', 'bed', 'door', 'train', 'board'].includes(p.type) && !(p._auto)) focus.push({ x: p.x || 0, z: p.z || 0, w: ['tank', 'car', 'racecar', 'horse', 'cow', 'ship', 'plane', 'missile'].includes(p.type) ? 0.9 : 0.35 });
    if (p._auto) focus.push({ x: p.x || 0, z: p.z || 0, w: 0.4 });
  }
  // keep floor props out of the characters: every spot a character stands, walks to or sits is kept clear
  const spots = [];
  for (const a of sc.actors || []) {
    // footprint: at least the character's own legs+skirt width (a bride's dress is wider than trousers), plus a margin for clip sway
    const ch = actors[a.id]?.ch, P = ch?.userData.parts, fb = new THREE.Box3();
    if (P?.legs) { ch.updateMatrixWorld(true); for (const l of P.legs) fb.expandByObject(l); P.upper.children.forEach(o => { if (o.isMesh) fb.expandByObject(o); }); fb.expandByObject(P.head); }
    const own = fb.isEmpty() ? 0 : Math.max(fb.max.x - fb.min.x, fb.max.z - fb.min.z) / 2 + 0.1;
    // sitters stick their knees out in front of the chair: keep a bigger zone clear around them
    const sits = (a.actions || []).some(x => SITTING.has(x.do));
    const r = Math.max(0.4 * PRESETS_SCALE(a) * (a.scale || 1) / 0.95, own) + (sits ? 0.3 : 0);
    spots.push({ x: a.x || 0, z: a.z || 0, r, id: a.id });
    for (const x of a.actions || []) if (x.to) spots.push({ x: x.to[0], z: x.to[1], r, id: a.id });
  }
  // search nearby positions (closest first; ties prefer behind the actors, then beside) for one clear of every
  // spot and of props already settled, so a prop between two people isn't pushed back and forth
  const OFFS = [];
  for (let dx = -3; dx <= 3; dx += 0.1) for (let dz = -2.5; dz <= 1.2; dz += 0.1) OFFS.push([dx, dz, Math.hypot(dx, dz) + (dz > 0 ? 0.5 : 0)]);   // moving a prop toward the camera costs extra: it would hide the actors
  OFFS.sort((a, b) => a[2] - b[2]);
  const settled = [];
  for (const obj of placed) {
    const bb = new THREE.Box3().setFromObject(obj), base = obj.position.clone();
    const extra = bb.max.y - bb.min.y > 0.9 ? 0.25 : 0;
    const clear = (dx, dz) => spots.every(sp => { const r = sp.r + extra; return obj.userData.seatFor === sp.id ||
        bb.max.x + dx + r <= sp.x || bb.min.x + dx - r >= sp.x || bb.max.z + dz + r <= sp.z || bb.min.z + dz - r >= sp.z; }) &&
      settled.every(o => bb.max.x + dx <= o.min.x || bb.min.x + dx >= o.max.x || bb.max.z + dz <= o.min.z || bb.min.z + dz >= o.max.z);
    const off = OFFS.find(([dx, dz]) => clear(dx, dz));
    if (off && (off[0] || off[1])) { obj.position.set(base.x + off[0], base.y, base.z + off[1]); obj.updateMatrixWorld(true); }
    settled.push(new THREE.Box3().setFromObject(obj));
  }
  // walk around furniture instead of through it: if a straight walk crosses a prop, add a detour corner
  const boxes2d = placed.map(o => { const b = new THREE.Box3().setFromObject(o); return { x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, o }; });
  const hits = (ax, az, bx, bz, r, skip) => boxes2d.some(b => {
    if (b.o.userData.seatFor === skip) return false;
    const x0 = b.x0 - r, x1 = b.x1 + r, z0 = b.z0 - r, z1 = b.z1 + r; let t0 = 0, t1 = 1;
    for (const [p, d, lo, hi] of [[ax, bx - ax, x0, x1], [az, bz - az, z0, z1]]) {
      if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return false; continue; }
      let u = (lo - p) / d, v = (hi - p) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return false;
    }
    return true; });
  for (const id in actors) {
    const a = actors[id].spec; if (!a.actions) continue;
    const r = 0.28 * PRESETS_SCALE(a) / 0.95; let px = a.x || 0, pz = a.z || 0;
    const acts = a.actions.map(x => ({ ...x })), out = [];
    for (let k = 0; k < acts.length; k++) {
      const x = acts[k]; out.push(x); if (!x.to) continue;
      const [bx, bz] = x.to;
      if (hits(px, pz, bx, bz, r, id)) {
        let best = null;
        for (const b of boxes2d) for (const [cx, cz] of [[b.x0 - r - 0.05, b.z0 - r - 0.05], [b.x0 - r - 0.05, b.z1 + r + 0.05], [b.x1 + r + 0.05, b.z0 - r - 0.05], [b.x1 + r + 0.05, b.z1 + r + 0.05]]) {
          if (hits(px, pz, cx, cz, r * 0.9, id) || hits(cx, cz, bx, bz, r * 0.9, id)) continue;
          const L = Math.hypot(cx - px, cz - pz) + Math.hypot(bx - cx, bz - cz); if (!best || L < best.L) best = { cx, cz, L, l1: Math.hypot(cx - px, cz - pz) };
        }
        if (best) {
          const at0 = x.at || 0, at1 = k + 1 < acts.length ? (acts[k + 1].at ?? 1) : 1, mid = at0 + (at1 - at0) * best.l1 / best.L;
          out.pop(); out.push({ ...x, to: [best.cx, best.cz] }, { ...x, at: +mid.toFixed(4), to: [bx, bz], on: undefined, cont: true });
        }
      }
      px = bx; pz = bz;
    }
    a.actions = out;
  }
  // characters who fall/get knocked over in this scene: frame them wider so a body on the floor stays in shot
  const falls = new Set((sc.actors || []).filter(a => (a.actions || []).some(x => ['fall', 'knockback', 'roll'].includes(x.do))).map(a => a.id));
  return { scene, actors, sc, rnd: seeded(idx + 1), props: scene, focus, placed, checked, falls, grade, exposure };
}

// ---------- Brand look: colour grade + fog (works on any set: re-lights whatever lights the set brought) ----------
let nightSkyTex = null;
function nightSky() {
  if (nightSkyTex) return nightSkyTex;
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 1024);
  gr.addColorStop(0, '#060818'); gr.addColorStop(0.5, '#141a3c'); gr.addColorStop(0.78, '#2c2a5a'); gr.addColorStop(1, '#4a3a6a');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 1024);
  const r = seeded(77);
  for (let i = 0; i < 260; i++) { const x = r() * 512, y = r() * 700, a = 0.25 + r() * 0.75, s = r() < 0.08 ? 2.2 : 1.1; g.fillStyle = `rgba(235,238,255,${a * (1 - y / 800)})`; g.beginPath(); g.arc(x, y, s, 0, 6.283); g.fill(); }
  const mg = g.createRadialGradient(380, 190, 10, 380, 190, 120); mg.addColorStop(0, 'rgba(220,225,255,0.45)'); mg.addColorStop(1, 'rgba(220,225,255,0)');
  g.fillStyle = mg; g.fillRect(240, 50, 280, 280); g.fillStyle = '#eef0ff'; g.beginPath(); g.arc(380, 190, 34, 0, 6.283); g.fill();
  g.fillStyle = 'rgba(180,185,215,0.5)'; for (const [x, y, s] of [[370, 180, 8], [392, 200, 6], [372, 206, 4]]) { g.beginPath(); g.arc(x, y, s, 0, 6.283); g.fill(); }
  nightSkyTex = new THREE.CanvasTexture(c); nightSkyTex.colorSpace = THREE.SRGBColorSpace; return nightSkyTex;
}
// returns the tone-mapping exposure for the scene
function applyGrade(scene, set, grade) {
  const lights = []; scene.traverse(o => { if (o.isLight) lights.push(o); });
  const C = (c) => new THREE.Color(c);
  let exposure = 1.05;
  if (grade === 'night') {
    for (const l of lights) {
      if (l.isHemisphereLight) { l.color.set('#8a96d8'); l.groundColor.set('#2a2440'); l.intensity *= set.spot ? 0.5 : 0.32; }
      else if (l.isDirectionalLight) { l.color.set('#a8b6ff'); l.intensity *= set.spot ? 0.3 : 0.18; }
      else if (l.isAmbientLight) { l.color.lerp(C('#5a62b0'), 0.7); l.intensity *= 0.45; }
      else if (l.isSpotLight) { l.color.lerp(C('#c4ccff'), 0.5); l.intensity *= 0.55; }
      else if (l.isPointLight) l.intensity *= 1.6;   // practical lamps carry the night
    }
    // moonlit rim from behind both sides + a soft cool key from the camera side, so faces stay readable
    for (const [c, i, x, y, z] of [['#a596ff', 2.2, -6, 5, -6], ['#86b0ff', 1.6, 6, 4, -6]]) {
      const d = new THREE.DirectionalLight(c, i); d.position.set(x, y, z); d.castShadow = false; scene.add(d);
    }
    // the key is a soft-edged pool from the camera side: it lights the characters (around x=0) more than the back wall
    const key = new THREE.SpotLight('#d0d6ff', 1.1, 0, 0.42, 0.9, 0); key.position.set(0.8, 3.2, 8); key.target.position.set(0, 1.0, 0);
    key.castShadow = false; scene.add(key, key.target);
    const dark = (c) => C(c).lerp(C('#0a0c24'), 0.78);
    if (set.bgTex) scene.background = nightSky();
    else scene.background = dark(set.bg);
    if (scene.fog) scene.fog.color = set.bgTex ? C('#1c1d44') : dark(set.fog ? set.fog[0] : set.bg);
    exposure = set.spot ? 1.0 : set.bgTex ? 0.85 : 0.68;   // bright indoor sets (pale walls/floors, no sky) need less exposure to read as night
  } else if (grade === 'warm' || grade === 'cool') {
    const w = grade === 'warm';
    for (const l of lights) {
      if (l.isHemisphereLight) { l.color.set(w ? '#ffe2bf' : '#d6e4ff'); l.groundColor.set(w ? '#a8785a' : '#7a8698'); }
      else if (l.isDirectionalLight) l.color.set(w ? '#ffc890' : '#d4e2ff');
      else if (l.isAmbientLight || l.isSpotLight) l.color.lerp(C(w ? '#ffc890' : '#c8d8ff'), 0.4);
    }
    if (!set.bgTex && scene.background?.isColor) scene.background.lerp(C(w ? '#ffb070' : '#8fb0ff'), 0.2);
    if (scene.fog) scene.fog.color.lerp(C(w ? '#ffb070' : '#8fb0ff'), 0.2);
  }
  // brand fog 0..1: pull the fog in (characters at the front stay clear, the background melts away)
  const f = clamp01(+LOOK.fog || 0);
  if (f > 0) {
    if (!scene.fog) scene.fog = new THREE.Fog(scene.background?.isColor ? scene.background.clone() : C(set.bg || '#888'), 14, 30);
    scene.fog.near += (5 - scene.fog.near) * f; scene.fog.far += (16 - scene.fog.far) * f;
  }
  return exposure;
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
// tw: this actor's dialogue windows in scene-local time ([{start,end}]) when the scene has `talk` windows and the actor is
// in one of them; null otherwise (then TALKING actions / expr 'talk' drive the mouth, as before)
function actorState(A, lt, dur, tw = null) {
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
    segs.forEach((sg, i) => {
      sg.rate = 1;
      if (!sg.to || !NAT_SPEED[sg.do]) return;
      let px = s.x || 0, pz = s.z || 0; for (let j = 0; j < i; j++) if (segs[j].to) { px = segs[j].to[0]; pz = segs[j].to[1]; }
      const v = Math.hypot(sg.to[0] - px, sg.to[1] - pz) / Math.max(0.3, sg.t1 - sg.t0) * 1.35;   // eased: peak speed ~1.35x average
      sg.rate = Math.max(0.45, Math.min(1.4, v / NAT_SPEED[sg.do]));
    });
    segs.forEach((sg, i) => { if (sg.cont && i > 0) sg.ct0 = segs[i - 1].ct0 ?? segs[i - 1].t0; });
    rig = segmentPose(segs, cur, lt, A.phase * 5);
    const BL = 0.35;
    if (cur > 0 && !g.cont && lt - g.t0 < BL) rig = blendRig(segmentPose(segs, cur - 1, lt, A.phase * 5), rig, easeInOut((lt - g.t0) / BL));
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
  if (tw) {
    // per-speaker lip-sync: mouth moves only inside this actor's dialogue windows, whatever the body is doing
    let k = 0; for (const w of tw) if (lt >= w.start && lt < w.end) k = Math.max(k, Math.min(1, (lt - w.start) / 0.08, (w.end - lt) / 0.08));
    if (k > 0) { const tk = lipFlap(lt, A.fseed); fx.talk = tk.o * k; fx.vowel = tk.v; }
  } else if (talking) { const tk = lipFlap(lt, A.fseed); fx.talk = tk.o * Math.min(1, (lt - g.t0) / 0.1); fx.vowel = tk.v; }
  const look = g.look ?? s.look;
  if (look !== undefined) { const L = { left: -1, right: 1, up: 0, down: 0, camera: 0 }; fx.look = typeof look === 'number' ? look : (L[look] ?? 0); fx.lookY = look === 'up' ? 1 : look === 'down' ? -1 : 0; }
  let face = g.face ?? s.facing ?? 'camera';
  let yaw = typeof face === 'number' ? face * Math.PI / 180 : (FACING[face] ?? 0);
  if (heading !== null && p.move) yaw = heading;
  if (['fall', 'knockback'].includes(g.do) && Math.abs(yaw) < 1.0) { const k = Math.min(1, Math.max(0, (lt - g.t0) / 0.3)); yaw += ((x <= 0 ? 1 : -1) * Math.PI / 2 - yaw) * k * k * (3 - 2 * k); }
  return { x, z, yaw, p, expr, fx, rig, act: g.do, seated: MOCAP && cur > 0 && postureAfter(segs, cur - 1) !== 'stand' };
}

// ---------- Camera ----------
const PRESET = { wide: [6.2, 2.0, 1.05], medium: [3.7, 1.5, 1.2], close: [2.4, 1.6, 1.45], low: [3.0, 0.5, 1.35], two: [4.6, 1.6, 1.12], over: [0, 0, 0] };
function placeCamera(S, shot, lt, positions) {
  // Auto-framing: fit the shot's actors plus the scene's subject props inside the narrow 9:16 frame.
  const ids = shot.target ? [].concat(shot.target) : Object.keys(positions);
  const pts = [];
  for (const id of ids) if (positions[id]) pts.push({ x: positions[id].x, z: positions[id].z, w: positions[id].w ?? 0.35 });
  if (shot.cam !== 'close') { for (const id of Object.keys(positions)) if (!ids.includes(id)) pts.push({ ...positions[id], w: positions[id].w ?? 0.35 }); pts.push(...S.focus); }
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

// ---------- Text-message chat panel (DOM overlay, a pure function of t) ----------
const CHAT = { typing: 0.6, pop: 0.22, gap: 12, groupGap: 26, pad: 28, fade: 0.3 };
const esc = (x) => String(x ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const easeOutBack = (x) => { x = clamp01(x); const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
let chatIdx = -2, chat = null;
function buildChat(idx) {
  chatIdx = idx; chat = null; chatEl.innerHTML = ''; chatEl.style.opacity = 0;
  const sc = TL.scenes[idx];
  const msgs = (TL.chat || []).filter(m => m && m.scene === idx && m.text != null).map(m => ({ ...m, side: m.side === 'right' ? 'right' : 'left' })).sort((a, b) => a.start - b.start);
  if (!msgs.length) return;
  chatEl.classList.toggle('dark', gradeOf(sc) === 'night');
  const title = sc.chat_title || (msgs.find(m => m.side === 'left') || {}).name || '';
  const initial = [...String(title).trim()][0] || '?';
  chatEl.innerHTML = `<div class="hd"><div class="bk">&#8249;</div><div class="av">${esc(initial.toUpperCase())}</div><div class="nm">${esc(title)}</div></div><div class="bd"><div class="col"></div></div>`;
  const col = chatEl.querySelector('.col'), body = chatEl.querySelector('.bd');
  // group chat (several different senders on the left): show the sender's name above their bubbles
  const group = new Set(msgs.filter(m => m.side === 'left').map(m => m.name).filter(Boolean)).size > 1;
  const items = msgs.map((m, i) => {
    const prev = msgs[i - 1], next = msgs[i + 1], sd = m.side === 'right' ? 'r' : 'l';
    const el = document.createElement('div'); el.className = 'it ' + sd;
    const who = group && sd === 'l' && (!prev || prev.side !== m.side || prev.name !== m.name) ? `<div class="who">${esc(m.name)}</div>` : '';
    const tail = !next || next.side !== m.side || (group && next.name !== m.name);
    el.innerHTML = `${who}<div class="b${tail ? ' tail' : ''}">${esc(m.text)}</div>`;
    // "typing..." bubble ~0.6 s before the message, on the sender's side (skipped if the previous message leaves no room)
    const ts = Math.max(m.start - CHAT.typing, prev ? prev.start + 0.15 : -1e9);
    let typ = null;
    if (m.start - ts >= 0.25) { typ = document.createElement('div'); typ.className = 'it ' + sd; typ.innerHTML = `<div class="b tail"><div class="dots"><i></i><i></i><i></i></div></div>`; col.appendChild(typ); }
    col.appendChild(el);
    const sameSide = prev && prev.side === m.side;
    return { el, typ, ts: typ ? ts : m.start, start: m.start, gap: i === 0 ? 0 : sameSide ? CHAT.gap : CHAT.groupGap };
  });
  for (const it of items) { it.h = it.el.offsetHeight; it.th = it.typ ? it.typ.offsetHeight : 0; it.el.style.opacity = 0; if (it.typ) it.typ.style.opacity = 0; }
  const tIn = Math.max(sc.start, items[0].ts - 0.25);
  // the 3D picture is framed for the phone from the scene start if the panel comes in early, else it eases down with it
  chat = { col, items, areaH: body.clientHeight, tIn, tOut: sc.end, shiftIn: tIn - sc.start < 1.0 ? sc.start - 1 : tIn };
}
// draws the panel at time t; returns its visibility 0..1
const chatShiftAt = (t) => chat ? easeInOut((t - chat.shiftIn) / CHAT.fade) : 0;
function drawChat(t) {
  if (!chat) return 0;
  const vis = clamp01((t - chat.tIn) / CHAT.fade) * clamp01((chat.tOut - t) / CHAT.fade);
  chatEl.style.opacity = vis;
  chatEl.style.transform = `translateY(${(-40 * (1 - easeInOut(vis))).toFixed(1)}px) scale(${(0.96 + 0.04 * easeInOut(vis)).toFixed(4)})`;
  if (vis <= 0) return 0;
  let y = CHAT.pad;
  for (const it of chat.items) {
    if (t < it.ts) { it.el.style.opacity = 0; if (it.typ) it.typ.style.opacity = 0; continue; }
    y += it.gap;
    if (t < it.start) {   // typing indicator
      const k = clamp01((t - it.ts) / 0.15), e = easeOutBack(k);
      it.typ.style.top = y + 'px'; it.typ.style.opacity = Math.min(1, k * 2);
      const b = it.typ.firstChild; b.style.transform = `scale(${(0.5 + 0.5 * e).toFixed(4)})`;
      // the three dots bounce in turn
      b.firstChild.querySelectorAll('i').forEach((d, j) => { const ph = ((t - it.ts) * 2.6 - j * 0.18) % 1; const up = ph < 0.4 ? Math.sin(ph / 0.4 * Math.PI) : 0; d.style.transform = `translateY(${(-9 * up).toFixed(1)}px)`; d.style.opacity = 0.55 + 0.45 * up; });
      it.el.style.opacity = 0; y += it.th * easeInOut(k);
    } else {              // the message pops in, replacing the typing bubble
      if (it.typ) it.typ.style.opacity = 0;
      const k = clamp01((t - it.start) / CHAT.pop);
      it.el.style.top = y + 'px'; it.el.style.opacity = Math.min(1, k * 3);
      const b = it.el.querySelector('.b'); b.style.transform = k < 1 ? `scale(${(0.4 + 0.6 * easeOutBack(k)).toFixed(4)})` : '';
      y += it.th + (it.h - it.th) * easeInOut(k);
    }
  }
  // older bubbles scroll up when the column is full
  const scroll = Math.max(0, y + CHAT.pad - chat.areaH);
  chat.col.style.transform = `translateY(${(-scroll).toFixed(1)}px)`;
  return vis;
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
  // dialogue windows overlapping this scene, per actor id, in scene-local time
  // (when the scene has any dialogue window, every actor id listed anywhere in `talk` moves its mouth only inside its own windows;
  //  scenes without windows, and actors never listed, keep the old behaviour: TALKING actions / expr 'talk' flap the mouth)
  if (!S.talkWins) {
    S.talkWins = {};
    const wins = (TL.talk || []).filter(w => w && w.id != null && w.end > w.start);
    const here = wins.filter(w => w.end > sc.start && w.start < sc.end);
    if (here.length) {
      for (const w of wins) if (S.actors[w.id]) S.talkWins[w.id] ||= [];
      for (const w of here) if (S.actors[w.id]) S.talkWins[w.id].push({ start: w.start - sc.start, end: w.end - sc.start });
    }
  }
  const positions = {};
  for (const id in S.actors) {
    const A = S.actors[id], st = actorState(A, lt, dur, S.talkWins[id] || null);
    if (st.rig) {
      const sc = A.ch.scale.x, c = Math.cos(st.yaw), sn = Math.sin(st.yaw);
      let [rx, ry, rz] = st.rig.root;
      // falls travel far in the source clips: keep the body near its spot so it stays in frame
      if (['fall', 'knockback', 'roll'].includes(st.act)) { const h = Math.hypot(rx, rz), m = 0.3; if (h > m) { rx *= m / h; rz *= m / h; } }
      A.ch.position.set(st.x + (rx * c + rz * sn) * sc, ry * sc, st.z + (-rx * sn + rz * c) * sc);
      A.ch.rotation.set(-(st.rig.fall || 0) * 1.45, st.yaw, 0);
    } else {
      A.ch.position.set(st.x, st.p.bob - st.p.sitDrop * 0.9, st.z);
      A.ch.rotation.set(-st.p.fall * 1.45, st.yaw, 0);
    }
    // face first (with blend/talk/blink layers), then the pose; applyPose repeats the same name, which setExpr treats as a no-op
    const nm = brand.charStyle === 'blocky' ? (st.fx.talk > 0.4 ? 'talk' : st.fx.blink > 0.6 && ['neutral', 'smug', 'sad', 'worried', 'angry'].includes(EXPR_ALIAS[st.expr] || st.expr) ? 'blink' : (EXPR_ALIAS[st.expr] || st.expr)) : st.expr;
    A.ch.userData.parts.setExpr(nm, st.fx);
    if (st.rig) {
      applyRig(A.ch, st.rig);
      // foot planting: our legs are proportioned differently from the source animations, so put the lowest shoe on the floor
      // (standing/walking: both ways; everything else: only lift out of the floor, never pull down)
      A.ch.updateMatrixWorld(true);
      const fb = new THREE.Box3(); for (const an of A.ch.userData.parts.ankles) fb.expandByObject(an);
      const g = st.act, air = ['jump', 'fall', 'knockback', 'roll', 'climb', 'swim', 'get_up'].includes(g) || SITTING.has(g) || st.seated;
      if (!air || fb.min.y < 0) A.ch.position.y -= fb.min.y;
      if (air) { A.ch.updateMatrixWorld(true); const wb = new THREE.Box3().setFromObject(A.ch); if (wb.min.y < 0) A.ch.position.y -= wb.min.y; }
    } else applyPose(A.ch, st.p.expr ? { ...st.p, expr: null } : st.p, nm);
    updateHeld(A.ch, A.spec, lt, dur);   // carried items: arm bend + keep them upright
    let px = st.x;
    if (S.falls.has(id)) { A.ch.updateMatrixWorld(true); const wb = new THREE.Box3().setFromObject(A.ch); px = (wb.min.x + wb.max.x) / 2; }   // a body on the floor: frame the body, not the feet
    positions[id] = { x: px, z: st.z, s: A.ch.scale.x, w: S.falls.has(id) ? 1.0 : 0.35 };
  }
  S.scene.traverse(o => { if (o.userData.appear !== undefined) { const at = o.userData.appear * dur; const k = Math.max(0, Math.min(1, (lt - at) / 0.25)); const s = k < 1 ? k * 1.15 : 1; o.visible = lt >= at; o.scale.setScalar((o.userData.baseScale ??= o.scale.x) * (k < 1 ? s : 1)); } });
  S.scene.traverse(o => { const an = o.userData.anim; if (!an) return; o.userData.base ??= o.position.clone(); const b = o.userData.base;
    if (an === 'bob') o.position.y = b.y + Math.abs(Math.sin(lt * 5)) * 0.04;
    else if (an === 'hop') o.position.y = b.y + Math.max(0, Math.sin(lt * 6)) * 0.25;
    else if (an === 'peck') { o.rotation.x = Math.max(0, Math.sin(lt * 10)) * 0.5; }
    else if (an === 'swim') { o.position.y = b.y + Math.sin(lt * 3) * 0.08; o.rotation.y = Math.sin(lt * 2) * 0.3; }
    else if (an === 'fly') { o.position.x = b.x + (lt - dur / 2) * 1.2; o.position.y = b.y + Math.sin(lt * 2) * 0.1; }
    else if (an === 'launch') { o.position.y = b.y + Math.max(0, lt - 0.5) ** 2 * 1.5; } });
  const shots = (sc.shots && sc.shots.length ? sc.shots : [{ cam: 'medium' }]).map((s, i, arr) => ({ ...s,
    cam: S.falls.size && ['close', 'medium', 'low'].includes(s.cam || 'medium') ? 'two' : s.cam, seed: i + idx, t0: (s.at || 0) * dur, t1: i + 1 < arr.length ? (arr[i + 1].at || 0) * dur : dur }));
  let shot = shots[0]; for (const s of shots) if (lt >= s.t0) shot = s;
  placeCamera(S, shot, lt, positions);
  // chat panel on screen: slide the 3D picture down so the characters show below the phone
  if (chatIdx !== idx) buildChat(idx);
  const chatVis = drawChat(t);
  const shift = (LOOK.chatShift ?? 0.3) * chatShiftAt(t);
  if (shift > 0.001) camera.setViewOffset(W, H, 0, -shift * H, W, H); else camera.clearViewOffset();
  renderer.toneMappingExposure = S.exposure ?? 1.05;
  renderer.render(S.scene, camera);
  // grade tint + vignette
  const tint = TINT[S.grade];
  tintEl.style.opacity = tint ? 1 : 0; if (tint) tintEl.style.background = tint;
  vigEl.style.opacity = clamp01(sc.vignette ?? LOOK.vignette ?? (S.grade === 'night' ? 0.55 : 0));

  // captions
  const CAP_STYLE = capStyleOf(sc);
  if (capEl.dataset.st !== CAP_STYLE) { capEl.classList.toggle('serif', CAP_STYLE === 'serif'); capEl.classList.toggle('bold', CAP_STYLE === 'bold'); labelEl.classList.toggle('serif', CAP_STYLE === 'serif'); capEl.dataset.st = CAP_STYLE; }
  const cap = (TL.captions || []).find(c => t >= c.start && t < c.end);
  // captions move below the phone panel while it is on screen
  const capTop = brand.captionTop ?? 62, chatTop = LOOK.chatCaptionTop ?? 84;
  capEl.style.top = chatVis > 0 ? (capTop + (Math.max(capTop, chatTop) - capTop) * easeInOut(Math.min(1, chatVis * 2))).toFixed(2) + '%' : '';
  if (cap) {
    if (capEl.dataset.k !== String(cap.start)) { capEl.innerHTML = cap.words.map(w => `<span class="${w.hi ? 'hi' : ''}">${w.w}</span>`).join(' '); capEl.dataset.k = String(cap.start); }
    if (CAP_STYLE === 'serif') {   // elegant: soft fade + small rise, no bounce
      // quick fade (short captions spent most of their time half-transparent with a slow one)
      const k = easeInOut(clamp01((t - cap.start) / 0.1));
      capEl.style.transform = `translate(-50%,-50%) translateY(${(10 * (1 - k)).toFixed(1)}px)`;
      capEl.style.opacity = (k * clamp01((cap.end - t) / 0.06)).toFixed(3);
    } else if (CAP_STYLE === 'bold') {   // hard pop: lands slightly big, settles fast
      const k = clamp01((t - cap.start) / 0.1);
      capEl.style.transform = `translate(-50%,-50%) scale(${(1.14 - 0.14 * k).toFixed(4)})`;
      capEl.style.opacity = 1;
    } else {
      const k = Math.min(1, (t - cap.start) / 0.12);
      capEl.style.transform = `translate(-50%,-50%) scale(${0.82 + 0.26 * Math.sin(k * Math.PI * 0.75)})`;
      capEl.style.opacity = 1;
    }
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

// ---------- Physics check: samples every scene and reports clipping (used by quality control) ----------
window.physicsCheck = (perScene = 8) => {
  const issues = [], box = () => new THREE.Box3();
  const vol = (b) => b.isEmpty() ? 0 : (b.max.x - b.min.x) * (b.max.y - b.min.y) * (b.max.z - b.min.z);
  // body = legs + torso + head (arms excluded: hands are allowed to touch things)
  const bodyBox = (ch) => { const b = box(), P = ch.userData.parts; ch.updateMatrixWorld(true);
    for (const part of [P.upper, ...P.legs]) part.traverse(o => { if (!o.isMesh) return; if (P.arms.some(a => { let q = o; while (q) { if (q === a.sh) return true; q = q.parent; } return false; })) return; b.expandByObject(o); });
    return b; };
  TL.scenes.forEach((sc, si) => {
    for (let k = 0; k < perScene; k++) {
      const t = sc.start + (sc.end - sc.start) * (k + 0.5) / perScene;
      window.renderFrame(t);
      const S = built.get(currentIdx), ids = Object.keys(S.actors), boxes = {};
      for (const id of ids) {
        const ch = S.actors[id].ch, b = bodyBox(ch); boxes[id] = b;
        const feet = box().setFromObject(ch);
        if (feet.min.y < -0.06) issues.push({ t: +t.toFixed(2), scene: si, kind: 'character below floor', who: id, depth: +(-feet.min.y).toFixed(2) });
      }
      for (const o of S.checked) {
        if (!o.visible) continue;   // not popped in yet (scaled to 0 at its origin)
        const pb = box().setFromObject(o);
        if (pb.min.y < -0.03) issues.push({ t: +t.toFixed(2), scene: si, kind: 'prop below floor', who: o.name || 'prop' });
        for (const id of ids) {
          if (o.userData.seatFor === id) continue;
          const b = boxes[id].clone().expandByScalar(-0.06), ib = b.intersect(pb.clone());
          if (vol(ib) > 0.004) issues.push({ t: +t.toFixed(2), scene: si, kind: 'prop inside character', who: id, prop: o.name, vol: +vol(ib).toFixed(3) });
        }
      }
      for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
        const ib = boxes[ids[i]].clone().expandByScalar(-0.05).intersect(boxes[ids[j]].clone().expandByScalar(-0.05));
        if (vol(ib) > 0.01) issues.push({ t: +t.toFixed(2), scene: si, kind: 'characters overlapping', who: ids[i] + '+' + ids[j] });
      }
    }
  });
  return issues;
};
