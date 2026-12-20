// FULL VIDEO 4 (evolution format): Sydney's bins vs the cockatoos (world style).
import * as THREE from 'three';
import { TL, scene, camera, canvasTex, rnd, mat, label, showLabel, run, cue, span, ease, easeOut, smooth, lerp, ORANGE } from '../base.js';
import { V, box, cyl, TX, bush, tree, clouds, ground, camPath } from '../kit.js';

// ---------------- street (road along x; bin on the nature strip facing the road, +z) ----------------
ground();
const road = new THREE.Mesh(new THREE.PlaneGeometry(600, 7), mat({ map: TX.asphalt([90, 1]), roughness: 0.95 })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.012, 3.8); road.receiveShadow = true; scene.add(road);
box(600, 0.15, 0.3, mat({ color: '#c9c4ba', roughness: 0.85 }), 0, 0.075, 0.2);                     // kerb
box(600, 0.06, 1.6, mat({ map: TX.concrete([200, 1], 1), roughness: 0.9 }), 0, 0.03, -2.6);         // footpath
const brickM = mat({ map: TX.brick([4, 2]), roughness: 0.85 }), roofM = mat({ map: TX.tiles([4, 2]), roughness: 0.8 });
function house(x, z, w = 10, s = 1) {
  box(w, 3.0, 8, brickM, x, 1.5, z);
  const r = new THREE.Mesh(new THREE.ConeGeometry(w * 0.72, 2.6, 4), roofM); r.rotation.y = Math.PI / 4; r.scale.set(1, 1, 0.8); r.position.set(x, 4.3, z); r.castShadow = true; scene.add(r);
  box(1.0, 2.1, 0.05, mat({ color: '#3c4b5a', roughness: 0.5 }), x - 1.5, 1.05, z + 4.01); box(2.2, 1.3, 0.05, mat({ color: '#1d2a33', roughness: 0.05, metalness: 0.9 }), x + 2.2, 1.7, z + 4.01);
}
for (let i = -5; i <= 5; i++) house(i * 13, -9.5);
for (let i = -5; i <= 5; i++) { box(12.6, 1.0, 0.06, mat({ color: '#e9e6df', roughness: 0.7 }), i * 13, 0.5, -3.6); }   // front fences
for (const [x, z, s] of [[-7, -5.5, 1.5], [9, -5.0, 1.7], [-20, -6, 1.4], [24, -5.5, 1.6], [-4, 9.5, 1.5], [12, 10, 1.4]]) tree(x, z, s, true);
for (let x = -60; x < 60; x += 0.9) if (Math.abs(x) > 2) bush(x, 0.3, -3.9, 0.35, 2);
const cloudGrp = clouds([[-40, 34, 60], [25, 48, 75], [70, 26, 55], [-80, 55, 70], [0, 70, 60]], -150);
// power poles + lines (the flock watches from here at the end)
const poleM = mat({ color: '#6b5a48', roughness: 0.9 });
for (const x of [-14, 14]) { cyl(0.13, 0.16, 9, poleM, x, 4.5, -1.6); box(1.6, 0.12, 0.12, poleM, x, 8.2, -1.6); }
const wires = [-0.6, 0, 0.6].map(dz => { const pts = []; for (let k = 0; k <= 40; k++) { const x = -14 + 28 * k / 40; pts.push(V(x, 8.25 - 0.6 * Math.sin(Math.PI * k / 40), -1.6 + dz * 0)); }
  pts.forEach(p => p.x += 0); const g = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.012, 5), mat({ color: '#222' }));
  g.position.z = dz * 0; g.position.x = 0; g.position.y = 0; scene.add(g); return pts; });
// aerial suburb for the map beat (instanced houses over a big area)
const suburbs = new THREE.Group(); scene.add(suburbs);
{ const n = 2600, g = new THREE.BoxGeometry(1, 1, 1), m = new THREE.InstancedMesh(g, mat({ color: '#e7dccb', roughness: 0.9 }), n), rf = new THREE.InstancedMesh(g, roofM, n);
  const o = new THREE.Object3D(); let k = 0;
  for (let gx = -26; gx < 26 && k < n; gx++) for (let gz = -26; gz < 26 && k < n; gz++) { if (rnd() < 0.08) continue; const x = gx * 22 + (rnd() - 0.5) * 6, z = gz * 22 + (rnd() - 0.5) * 6;
    if (Math.hypot(x, z) < 60) continue;
    o.position.set(x, 1.5, z); o.scale.set(9, 3, 8); o.rotation.y = 0; o.updateMatrix(); m.setMatrixAt(k, o.matrix);
    o.position.y = 3.4; o.scale.set(9.6, 0.8, 8.6); o.updateMatrix(); rf.setMatrixAt(k, o.matrix); k++; }
  m.count = rf.count = k; suburbs.add(m, rf);
  const rm = mat({ map: TX.asphalt([30, 1]), roughness: 0.95 });
  for (let i = -26; i <= 26; i += 2) { const a = new THREE.Mesh(new THREE.PlaneGeometry(1200, 6), rm); a.rotation.x = -Math.PI / 2; a.position.set(0, 0.01, i * 22 + 11); suburbs.add(a);
    const b = a.clone(); b.rotation.z = Math.PI / 2; b.position.set(i * 22 + 11, 0.011, 0); suburbs.add(b); }
  }
// suburb markers: 3 in 2018 (south), spreading to 44 by 2019
const markerM = new THREE.MeshBasicMaterial({ color: ORANGE, transparent: true, toneMapped: false });
const markers = []; { const seeds = [V(40, 0, 260), V(-80, 0, 300), V(110, 0, 330)];
  seeds.forEach(p => markers.push({ p, t0: 0 }));
  for (let i = 0; i < 41; i++) { const src = markers[(rnd() * markers.length) | 0].p; const p = src.clone().add(V((rnd() - 0.5) * 220, 0, -60 - rnd() * 140)); p.x = Math.max(-480, Math.min(480, p.x)); p.z = Math.max(-500, p.z); markers.push({ p, t0: 0.08 + 0.92 * i / 41, src }); }
  markers.forEach(mk => { const d = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 2, 24), markerM.clone()); d.position.copy(mk.p).setY(6); scene.add(d); mk.m = d;
    if (mk.src) { const l = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(mk.src.clone().setY(5), mk.p.clone().setY(5)), 1, 1.6, 4), markerM.clone()); scene.add(l); mk.l = l; } }); }

// ---------------- the wheelie bin (240 L, red lid) ----------------
const binBodyM = mat({ color: '#2f5a3a', roughness: 0.55 }), lidM = mat({ color: '#c62e2a', roughness: 0.45 }), blackM = mat({ color: '#1b1c1e', roughness: 0.7 });
function makeBin(withLid = true) {
  const b = new THREE.Group();
  const g = new THREE.BoxGeometry(0.58, 0.98, 0.72, 2, 2, 2); { const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const k = (a.getY(i) + 0.49) / 0.98; a.setX(i, a.getX(i) * (0.88 + 0.12 * k)); a.setZ(i, a.getZ(i) * (0.88 + 0.12 * k)); } g.computeVertexNormals(); }
  const body = new THREE.Mesh(g, binBodyM); body.position.y = 0.49; body.castShadow = body.receiveShadow = true; b.add(body);
  box(0.6, 0.04, 0.05, binBodyM, 0, 0.96, 0.345, b); box(0.6, 0.04, 0.05, binBodyM, 0, 0.96, -0.345, b);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 20), blackM); w.rotation.z = Math.PI / 2; w.position.set(s * 0.3, 0.1, -0.33); w.castShadow = true; b.add(w); }
  box(0.5, 0.04, 0.05, blackM, 0, 0.9, -0.42, b);                     // handle
  const hinge = new THREE.Group(); hinge.position.set(0, 0.99, -0.37); b.add(hinge);
  const lid = box(0.64, 0.045, 0.78, lidM, 0, 0.02, 0.39, hinge); box(0.64, 0.06, 0.03, lidM, 0, -0.01, 0.775, hinge);
  b.userData = { hinge };
  return b;
}
const bin = makeBin(); bin.position.set(0, 0, -0.6); scene.add(bin);
const BW = (x, y, z) => bin.localToWorld(V(x, y, z));
// defences
const binLocal = (o, x, y, z) => { o.position.set(x, y, z); bin.userData.hinge.add(o); return o; };   // things that sit on the lid
const brick = box(0.23, 0.076, 0.11, mat({ map: TX.brick([0.5, 0.25]), roughness: 0.9 }), 0, 0, 0, scene); brick.visible = false;
const snake = new THREE.Group(); { const pts = []; for (let k = 0; k <= 30; k++) { const u = k / 30; pts.push(V(Math.sin(u * Math.PI * 2.2) * 0.12, 0.02, (u - 0.5) * 0.55)); }
  const s = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.018, 8), mat({ color: '#5f6b2a', roughness: 0.5 })); s.castShadow = true; snake.add(s);
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 8), mat({ color: '#5f6b2a', roughness: 0.5 })); h.scale.set(1, 0.7, 1.4); h.position.copy(pts[30]); snake.add(h); }
binLocal(snake, 0.05, 0.045, 0.35); snake.visible = false;
const shoe = new THREE.Group(); { const sole = box(0.11, 0.03, 0.28, mat({ color: '#f2f2f2' }), 0, 0.015, 0, shoe); const up = new THREE.Mesh(new RoundedBox(0.1, 0.09, 0.22), mat({ color: '#2d5fb0', roughness: 0.6 })); up.position.set(0, 0.07, -0.02); up.castShadow = true; shoe.add(up); }
binLocal(shoe, -0.15, 0.045, 0.45); shoe.rotation.y = 0.4; shoe.visible = false;
const sticks = new THREE.Group(); for (let i = 0; i < 3; i++) { const s = cyl(0.008, 0.01, 0.5, mat({ color: '#7a5a3a', roughness: 0.9 }), (i - 1) * 0.18, 0.02, 0.0, sticks, 6); s.rotation.x = Math.PI / 2 + 0.3; s.rotation.z = 0.2 * (i - 1); }
binLocal(sticks, 0, 0.0, 0.02); sticks.visible = false;
const noodle = cyl(0.035, 0.035, 0.64, mat({ color: '#ff4fa0', roughness: 0.8 }), 0, 0.0, 0.79, scene, 20); noodle.removeFromParent(); noodle.rotation.z = Math.PI / 2; bin.userData.hinge.add(noodle); noodle.visible = false;
const spikes = new THREE.Group(); for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.07, 6), mat({ color: '#e8e8e8', roughness: 0.4 })); c.position.set((i - 3) * 0.08, 0.035, j * 0.06 - 0.03); spikes.add(c); }
binLocal(spikes, 0, 0.045, 0.55); spikes.visible = false;
const lockGrp = new THREE.Group(); bin.add(lockGrp); { const steel = mat({ color: '#b8bdc3', roughness: 0.3, metalness: 1 });
  box(0.05, 0.16, 0.02, steel, 0.0, 0.92, 0.405, lockGrp); box(0.08, 0.03, 0.05, steel, 0.0, 1.03, 0.395, lockGrp);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.006, 8, 20), steel); ring.position.set(0, 0.99, 0.418); lockGrp.add(ring); } lockGrp.visible = false;
// rubbish that flies out when the bin is raided
const junk = [mat({ color: '#f1e6c8' }), mat({ color: '#d33' }), mat({ color: '#f5c542' })].map((m, i) => { const j = new THREE.Mesh(i ? new THREE.BoxGeometry(0.12, 0.02, 0.1) : new THREE.IcosahedronGeometry(0.05, 0), m); j.castShadow = true; scene.add(j); j.visible = false; return j; });
function RoundedBox(w, h, d) { return new THREE.BoxGeometry(w, h, d); }
// other bins down the street, each with a different defence (for the "3,000 bins" beat)
const others = []; for (let i = 1; i <= 7; i++) for (const s of [-1, 1]) { const b = makeBin(); b.position.set(s * i * 6.5, 0, -0.6); scene.add(b); others.push(b);
  const kind = (i + (s > 0 ? 3 : 0)) % 5; const h = b.userData.hinge;
  if (kind === 0) box(0.23, 0.076, 0.11, mat({ color: '#a4553a' }), 0.05, 0.08, 0.35, h); if (kind === 1) { const n = cyl(0.035, 0.035, 0.64, mat({ color: '#3fb6ff' }), 0, 0, 0.79, h, 16); n.rotation.z = Math.PI / 2; }
  if (kind === 2) box(0.1, 0.09, 0.26, mat({ color: '#e0c060' }), -0.1, 0.08, 0.4, h); if (kind === 3) box(0.5, 0.025, 0.04, mat({ color: '#e8e8e8' }), 0, 0.06, 0.6, h);
  if (kind === 4) for (let q = 0; q < 2; q++) { const st = cyl(0.008, 0.01, 0.5, mat({ color: '#7a5a3a' }), (q - 0.5) * 0.2, 0.02, 0.1, h, 6); st.rotation.x = Math.PI / 2 + 0.3; } }

// ---------------- the cockatoo ----------------
const white = mat({ color: '#f7f6f1', roughness: 0.75 }), yellow = mat({ color: '#ffd21f', roughness: 0.6 }), beakM = mat({ color: '#2e3034', roughness: 0.4 }), eyeM = mat({ color: '#0b0b0b', roughness: 0.2 }), ringM = mat({ color: '#cfe6ff', roughness: 0.5 }), legM = mat({ color: '#5d6066', roughness: 0.7 });
function makeBird() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.position.y = 0.11;
  const torso = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), white); torso.scale.set(0.07, 0.1, 0.075); torso.rotation.x = 0.45; body.add(torso);
  const head = new THREE.Group(); head.position.set(0, 0.11, 0.05); body.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.055, 18, 14), white); head.add(skull);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.05, 10), beakM); beak.rotation.x = Math.PI / 2 + 0.7; beak.position.set(0, -0.012, 0.055); head.add(beak);
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), ringM); r.position.set(s * 0.038, 0.012, 0.03); head.add(r);
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), eyeM); e.position.set(s * 0.045, 0.013, 0.034); head.add(e); }
  const crest = new THREE.Group(); crest.position.set(0, 0.035, -0.01); head.add(crest);
  const petals = []; for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.09, 6), yellow); p.geometry.translate(0, 0.045, 0); const pv = new THREE.Group(); pv.add(p); pv.rotation.set(-0.9 - i * 0.12, 0, (i % 2 ? 1 : -1) * 0.06 * i); crest.add(pv); petals.push(pv); }
  const wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * 0.06, 0.04, 0); body.add(w);
    const f = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), white); f.scale.set(0.02, 0.085, 0.06); f.position.set(s * 0.01, -0.03, -0.02); f.rotation.x = 0.5; w.add(f);
    const tipY = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), yellow); tipY.scale.set(0.012, 0.04, 0.03); tipY.position.set(s * 0.012, -0.08, -0.06); w.add(tipY); return w; });
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 8), white); tail.rotation.x = -2.2; tail.position.set(0, -0.06, -0.08); body.add(tail);
  for (const s of [-1, 1]) { const l = cyl(0.006, 0.006, 0.06, legM, s * 0.025, 0.03, 0.0, root, 6); const ft = box(0.02, 0.008, 0.04, legM, s * 0.025, 0.004, 0.01, root); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  root.userData = { body, head, crest, petals, wings };
  return root;
}
// pose: hop (0..1 lift), pitch (peck/lean), tilt (head), crestUp (0..1), flap (0..1), wingSpread (0..1)
function pose(b, { hop = 0, pitch = 0, tilt = 0, crestUp = 0, flap = 0, spread = 0, t = 0 }) {
  const u = b.userData; u.body.position.y = 0.11 + hop * 0.06; u.body.rotation.x = pitch; u.head.rotation.z = tilt; u.head.rotation.x = -pitch * 0.4;
  u.petals.forEach((p, i) => p.rotation.x = lerp(-1.25 - i * 0.05, -0.3 - i * 0.2, crestUp));
  u.wings.forEach((w, i) => { const s = i ? 1 : -1; const a = spread * (0.8 + 0.7 * Math.sin(t * 28)) * flap + spread * 0.3; w.rotation.z = s * a; w.rotation.y = s * spread * 0.4; });
}
const bird = makeBird(); scene.add(bird); bird.scale.setScalar(1.5);
const bird2 = makeBird(); scene.add(bird2); bird2.scale.setScalar(1.5); bird2.visible = false;
// the flock on the wires (ending)
const flock = []; for (let i = 0; i < 26; i++) { const f = makeBird(); f.scale.setScalar(1.5); const w = wires[i % 3]; const k = 4 + ((i * 7) % 33); const p = w[k]; f.position.set(p.x + (i % 2) * 0.2, p.y - 0.01, -1.6); f.rotation.y = 0; scene.add(f); f.visible = false; flock.push(f); }

// ---------------- level banner ----------------
const banner = document.createElement('div');
Object.assign(banner.style, { position: 'absolute', left: '0', right: '0', top: '210px', textAlign: 'center', fontFamily: 'Montserrat, sans-serif', opacity: 0 });
banner.innerHTML = '<span id="lvl" style="display:inline-block;background:rgba(22,22,24,0.9);color:#FFA51F;font-weight:900;font-size:92px;letter-spacing:3px;padding:18px 44px 14px;border-radius:6px;box-shadow:0 10px 30px rgba(0,0,0,.35)">LEVEL 1</span>';
document.getElementById('wrap').insertBefore(banner, document.getElementById('lines'));
label('easy', 'Normal bin'); label('beak', 'Beak under the lid'); label('y18', '2018: 3 suburbs'); label('y19', 'End of 2019: 44 suburbs'); label('learn', 'Learned from each other');
label('brick', 'Brick'); label('snake', 'Rubber snake'); label('checked', '3,000+ bins checked'); label('shoe', 'Shoe'); label('sticks', 'Sticks'); label('noodle', 'Pool noodle'); label('spikes', 'Spikes');
label('fifty', '50+ defences'); label('lock', 'Bin lock'); label('race', 'Arms race');

// ---------------- timing ----------------
const T = { l1: cue('level', 0, 0.35), easy: cue('easy', 0, 2.6), until: cue('until', 0, 3.5), prise: cue('prise', 0, 6.0), beak: cue('beak', 0, 7.5), shuffle: cue('shuffle', 0, 7.8),
  flip: cue('flip', 0, 9.7), in: cue('in', 0, 11.4), three: cue('three', 0, 14.2), by: cue('by', 0, 15.8), n44: cue('fortyfour', 0, 16.6), learning: cue('learning', 0, 19.2),
  l2: cue('level', 1, 20.3), brick: cue('brick', 0, 21.56), shoves: cue('shoves', 0, 23.3), l3: cue('level', 2, 24.3), snake: cue('snake', 0, 25.6), turns: cue('turns', 0, 26.2), scared: cue('scared', 0, 27.4),
  l4: cue('level', 3, 28.1), researchers: cue('researchers', 0, 30.0), shoes: cue('shoes', 0, 32.95), sticks: cue('sticks', 0, 33.34), pool: cue('pool', 0, 33.73), spikes: cue('spikes', 0, 34.78),
  people: cue('people', 0, 35.9), fifty: cue('fifty', 0, 37.4), l5: cue('level', 4, 39.1), lock: cue('lock', 0, 39.9), cant: cue("can't", 0, 41.3), sold: cue('sold', 0, 43.3),
  and: cue('scientists', 0, 45.5), watching: cue('watching', 0, 46.3), because: cue('because', 0, 48.8), arms: cue('arms', 0, 51.1), end: TL.duration };
const levels = [[T.l1, 1], [T.l2, 2], [T.l3, 3], [T.l4, 4], [T.l5, 5]];
bin.updateMatrixWorld(true);
const binView = (dx = 1.3, dy = 1.75, dz = 2.6, ly = 0.9) => ({ pos: V(dx, dy, dz - 0.6), look: V(0, ly, -0.6) });
const cam = camPath([
  { t: 0, ...binView(2.2, 1.6, 4.2, 0.8), fov: 34, drift: 0.15 },
  { t: T.until + 0.6, ...binView(1.4, 1.7, 3.0, 0.95) },
  { t: T.prise + 0.2, ...binView(-1.3, 1.55, 1.9, 1.0), drift: 0.12 },
  { t: T.flip + 0.6, ...binView(-1.6, 1.8, 2.5, 0.95) },
  { t: T.in + 0.7, pos: V(60, 760, 620), look: V(0, 0, 60), fov: 40 },
  { t: T.learning + 0.3, pos: V(30, 820, 560), look: V(0, 0, 0), fov: 40 },
  { t: T.l2 + 0.5, ...binView(1.5, 1.6, 2.6, 0.95), fov: 34 },
  { t: T.shoves + 0.6, ...binView(1.2, 1.5, 2.3, 1.0), drift: 0.1 },
  { t: T.snake + 0.2, ...binView(-0.9, 1.5, 2.0, 1.0), drift: 0.1 },
  { t: T.l4 + 0.3, ...binView(-1.0, 1.6, 2.3, 1.0) },
  { t: T.researchers + 0.6, pos: V(-14, 4.5, 9), look: V(4, 0.6, -0.6), fov: 34, drift: 0.05 },
  { t: T.shoes - 0.4, pos: V(-12, 4.2, 8.5), look: V(4, 0.6, -0.6), fov: 34 },
  { t: T.shoes + 0.2, ...binView(1.2, 1.9, 2.4, 1.0), fov: 34, drift: 0.08 },
  { t: T.people - 0.2, ...binView(1.4, 2.0, 2.6, 1.0) },
  { t: T.fifty - 0.4, pos: V(12, 5, 10), look: V(-3, 0.6, -0.6), fov: 34 },
  { t: T.l5 - 0.1, pos: V(10, 4.6, 9), look: V(-3, 0.6, -0.6), fov: 34 },
  { t: T.lock + 0.3, ...binView(-1.5, 1.35, 1.8, 0.95), fov: 32, drift: 0.1 },
  { t: T.sold + 0.5, ...binView(-1.7, 1.45, 2.0, 0.95), fov: 32 },
  { t: T.watching + 0.5, pos: V(4.5, 2.2, 8.5), look: V(0, 4.0, -1.2), fov: 38, drift: 0.08 },
  { t: T.end, pos: V(5.5, 2.0, 11), look: V(0, 4.6, -1.2), fov: 40 },
]);
// bird choreography helpers (bin-local)
const binTop = 1.0, rimL = -0.27;
function birdAt(b, x, y, z, heading) { b.position.copy(BW(x, y, z)); b.rotation.y = heading; }

run((t) => {
  const H = bin.userData.hinge;
  // ----- LEVEL 1: fly in, prise, shuffle, flip -----
  let lid = 0;
  const flyIn = span(t, T.until - 0.3, T.until + 0.9);
  const sh = smooth(span(t, T.shuffle - 0.1, T.flip - 0.1));
  if (t < T.prise - 0.2) lid = 0; else if (t < T.shuffle - 0.1) lid = 0.18 * smooth(span(t, T.prise - 0.2, T.beak)); else if (t < T.flip - 0.1) lid = 0.18 + 0.9 * sh; else lid = 1.08 + (3.95 - 1.08) * easeOut(span(t, T.flip - 0.1, T.flip + 0.35));
  // ----- LEVELS 2-5 start with a closed lid -----
  if (t > T.in) lid = 0;
  if (t > T.l5) { const tug = span(t, T.cant - 0.5, T.sold); lid = tug > 0 && tug < 1 ? Math.abs(Math.sin(tug * 30)) * 0.02 : 0; }
  H.rotation.x = -lid;
  // bird
  let bp = { x: rimL, y: binTop, z: 0.3, h: 0 }, ps = { t };
  if (t < T.until - 0.3) { bird.visible = false; }
  else if (t < T.until + 0.9) { bird.visible = true; const u = easeOut(flyIn); const start = V(-3, 3.2, 2.5), end = BW(0.0, binTop + 0.04, 0.2);
    bird.position.copy(start.lerp(end, u)); bird.position.y += Math.sin(u * Math.PI) * 0.4; bird.rotation.y = 0.9; ps = { t, flap: 1 - u * 0.6, spread: 1 - smooth(span(u, 0.85, 1)), crestUp: 1 }; pose(bird, ps); }
  else if (t < T.in) { bird.visible = true;
    if (t < T.prise - 0.2) { birdAt(bird, 0.0, binTop + 0.04, 0.2, 0); pose(bird, { t, crestUp: 0.6 - 0.6 * span(t, T.until + 0.9, T.until + 1.6), tilt: 0.2 * Math.sin(t * 2) }); }
    else if (t < T.shuffle - 0.1) { birdAt(bird, 0.0, 0.93, 0.47, Math.PI); pose(bird, { t, pitch: 0.7 + 0.1 * Math.sin(t * 9), crestUp: 0.3 }); }   // on the front rim, beak under the lid lip
    else if (t < T.flip + 0.4) { const z = lerp(0.36, -0.2, sh); birdAt(bird, rimL, 0.98, z, -Math.PI / 2); pose(bird, { t, hop: Math.abs(Math.sin(t * 12)) * 0.4, pitch: 0.5, crestUp: 0.4 }); }
    else { birdAt(bird, rimL + 0.05, 0.98, 0.25, Math.PI / 2); pose(bird, { t, pitch: 0.9 + 0.3 * Math.sin(t * 7), crestUp: 0.8, spread: 0.2 }); }
  } else if (t < T.l2) bird.visible = false;
  // rubbish flies out after the flip
  junk.forEach((j, i) => { const u = span(t, T.flip + 0.3 + i * 0.25, T.flip + 1.2 + i * 0.25); j.visible = u > 0 && t < T.in;
    const p = BW(0.05 * i, 0.95, 0.05).lerp(BW(0.6 - i * 0.5, 0.02, 0.9 + i * 0.2), u); p.y += Math.sin(u * Math.PI) * 0.5; j.position.copy(p); j.rotation.set(u * 6, u * 4, 0); });
  // ----- LEVEL 2: brick drops on, bird shoves it off -----
  const onBin = (x, z, hd) => birdAt(bird, x, binTop + 0.04, z, hd);
  if (t >= T.l2 && t < T.l4 + 0.2) {
    bird.visible = t > T.brick + 0.2;
    if (t < T.l3) { onBin(-0.12, 0.35, 0.6); pose(bird, { t, pitch: t > T.shoves - 0.2 && t < T.shoves + 0.5 ? 0.6 : 0.1, crestUp: 0.5 }); }
    else { onBin(-0.1, 0.05, 0.5); const cur = t > T.turns ? 1 : 0; pose(bird, { t, tilt: 0.45 * Math.sin(t * 3) * (1 - cur * 0.5), pitch: cur * (0.5 + 0.3 * Math.sin(t * 8)), crestUp: 0.9 - cur * 0.6 }); }
  }
  brick.visible = t > T.brick - 0.5 && t < T.l3 + 0.5;
  { const drop = easeOut(span(t, T.brick - 0.5, T.brick)); const p = BW(0.08, binTop + 0.08, 0.15); p.y += (1 - drop) * 1.5;
    const push = span(t, T.shoves - 0.1, T.shoves + 0.6); if (push > 0) { p.add(V(0.45 * push, 0, 0)); p.y -= Math.max(0, push - 0.35) / 0.65 * 1.0 * (push > 0.35 ? 1 : 0); }
    brick.position.copy(p); brick.rotation.set(0, 0.3, push > 0.35 ? -push * 2.5 : 0); if (p.y < 0.04) brick.position.y = 0.04; }
  snake.visible = t > T.snake - 0.3 && t < T.l4 + 0.1; snake.scale.setScalar(easeOut(span(t, T.snake - 0.3, T.snake)));
  // ----- LEVEL 4: creative defences pop on -----
  const pop = (o, t0) => { const k = easeOut(span(t, t0 - 0.15, t0 + 0.1)); o.visible = k > 0.01 && t < T.l5; o.scale.setScalar(Math.max(0.001, k * (1 + 0.15 * Math.sin(Math.min(1, span(t, t0, t0 + 0.4)) * Math.PI)))); };
  pop(shoe, T.shoes); pop(sticks, T.sticks); pop(noodle, T.pool); pop(spikes, T.spikes);
  if (t >= T.l4 + 0.2 && t < T.l5) bird.visible = false;
  // ----- LEVEL 5: bin lock; the bird tugs, lid won't move -----
  lockGrp.visible = t > T.lock - 0.3; lockGrp.scale.setScalar(Math.max(0.001, easeOut(span(t, T.lock - 0.3, T.lock))));
  if (t >= T.l5 && t < T.watching) { bird.visible = t > T.lock; birdAt(bird, 0.17, 0.93, 0.47, Math.PI); const tug = t > T.cant - 0.5 && t < T.sold;
    pose(bird, { t, pitch: tug ? 0.75 + 0.15 * Math.sin(t * 30) : 0.3, crestUp: tug ? 0.4 : 0.9, spread: tug ? 0.3 : 0, flap: tug ? 1 : 0 }); }
  if (t >= T.watching) { bird.visible = true; birdAt(bird, 0.0, binTop + 0.04, 0.1, 0.3); pose(bird, { t, tilt: 0.3 * Math.sin(t * 2), crestUp: 1 }); }
  flock.forEach((f, i) => { f.visible = t > T.and - 0.2; pose(f, { t: t + i, tilt: 0.35 * Math.sin(t * 1.5 + i), crestUp: 0.5 + 0.5 * Math.sin(t * 0.7 + i * 1.3) }); f.rotation.y = 0.2 * Math.sin(i) ; });
  // suburb markers (aerial)
  const mapOn = t > T.in - 0.3 && t < T.l2;
  markers.forEach(mk => { const k = mk.t0 === 0 ? smooth(span(t, T.three - 0.6, T.three - 0.2)) : smooth(span(t, lerp(T.by - 0.2, T.n44 + 0.3, mk.t0), lerp(T.by - 0.2, T.n44 + 0.3, mk.t0) + 0.3));
    mk.m.visible = mapOn && k > 0.01; mk.m.scale.setScalar(Math.max(0.001, k) * (1 + 0.1 * Math.sin(t * 5)));
    if (mk.l) { mk.l.visible = mapOn && k > 0.01 && t > T.learning - 0.5; } });
  // banner
  const lv = levels.filter(([a]) => t >= a - 0.1).pop();
  if (lv) { document.getElementById('lvl').textContent = 'LEVEL ' + lv[1]; const k = easeOut(span(t, lv[0] - 0.1, lv[0] + 0.15)); banner.style.opacity = (mapOn ? 0 : 1) * k; banner.style.transform = `scale(${0.7 + 0.3 * k})`; }
  if (t > T.and - 0.3) banner.style.opacity = 1 - span(t, T.and - 0.3, T.and);

  cam(t); camera.updateMatrixWorld(); cloudGrp.visible = camera.position.y < 60;
  const vis = (a, b, fa = 0.25, fb = 0.25) => span(t, a, a + fa) * (1 - span(t, b - fb, b));
  showLabel('easy', BW(0, 1.0, 0.2), [-200, -300], vis(T.easy - 0.6, T.until));
  showLabel('beak', BW(0, 0.98, 0.42), [-150, -330], vis(T.beak - 0.4, T.shuffle + 0.3));
  showLabel('y18', V(20, 0, 290), [0, -520], vis(T.three - 0.4, T.by - 0.1));
  showLabel('y19', V(0, 0, 100), [0, -460], vis(T.n44 - 0.4, T.learning + 0.2));
  showLabel('learn', V(0, 0, 100), [0, -460], vis(T.learning + 0.2, T.l2));
  showLabel('brick', brick.position, [220, -300], vis(T.brick - 0.1, T.shoves));
  showLabel('snake', snake.localToWorld(V(0, 0, 0)), [230, -300], vis(T.snake - 0.1, T.scared + 0.4));
  showLabel('checked', V(-3, 1.2, -0.6), [0, -420], vis(T.researchers + 0.4, T.shoes - 0.4));
  showLabel('shoe', shoe.localToWorld(V(0, 0.08, 0)), [-250, -260], vis(T.shoes, T.people));
  showLabel('sticks', sticks.localToWorld(V(0, 0.02, 0)), [260, -420], vis(T.sticks, T.people));
  showLabel('noodle', noodle.localToWorld(V(0, 0, 0)), [-230, 260], vis(T.pool, T.people));
  showLabel('spikes', spikes.localToWorld(V(0, 0.05, 0)), [250, -250], vis(T.spikes, T.people));
  showLabel('fifty', V(-3, 1.4, -0.6), [0, -420], vis(T.fifty - 0.3, T.l5 - 0.2));
  showLabel('lock', BW(0, 0.99, 0.42), [230, 280], vis(T.lock, T.and - 0.3));
  showLabel('race', V(0, 7.6, -1.6), [0, -260], vis(T.arms - 0.2, T.end));
});
