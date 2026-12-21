// BATCH 2 · 6: How your seatbelt knows when to lock.
// A parked hatchback goes x-ray to show the seat and belt; the retractor is shown in an enlarged close-up set
// (spool, spring, ratchet teeth, lock 1 = weighted catch on fast pull, lock 2 = pendulum on hard braking).
import * as THREE from 'three';
import { TL, scene, camera, mat, canvasTex, speckle, rnd, label, showLabel, run, cue, span, ease, easeOut, smooth, lerp, usePost, setFocus, setVignette, post } from '../base.js';
import { V, box, cyl, rbox, TX, bush, clouds, ground, camPath, springGeo, hatchback, gumTree } from '../kit.js';
usePost({ ao: true, aoRadius: 0.2, bloom: 0.25, bloomThreshold: 2.2, dof: true });
const setTr = (m, on) => { if (m.transparent !== on) { m.transparent = on; m.needsUpdate = true; } };

// ---------------- street ----------------
ground(mat({ map: TX.grass(), roughness: 1 }));
const road = new THREE.Mesh(new THREE.PlaneGeometry(400, 7), mat({ map: TX.asphalt([80, 2]), roughness: 0.95 })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.005, 0); road.receiveShadow = true; scene.add(road);
const lineM = mat({ color: '#f2f2ec', roughness: 0.6 });
for (let x = -200; x < 200; x += 6) box(3, 0.004, 0.12, lineM, x, 0.008, -0.2);
const kerbM = mat({ map: TX.concrete([40, 1], 1), roughness: 0.9 });
box(400, 0.15, 0.3, kerbM, 0, 0.075, 3.6); box(400, 0.14, 2.2, mat({ map: TX.concrete([60, 3], 3), roughness: 0.9 }), 0, 0.07, 4.85);
for (let x = -60; x < 80; x += 9) gumTree(x + rnd() * 3, 7.5 + rnd() * 2, 1 + rnd() * 0.4);
for (let x = -60; x < 80; x += 1.4) bush(x, 0.3, 6.2, 0.45, 3);
for (let x = -40; x < 60; x += 14) { const h = rbox(6, 3, 6, 0.1, mat({ map: TX.brick([3, 2]), roughness: 0.9 }), x, 1.5, 14); rbox(6.6, 0.6, 6.6, 0.1, mat({ map: TX.tiles([4, 2]), roughness: 0.8 }), x, 3.3, 14); }
clouds([[-40, 34, 60], [25, 48, 75], [70, 26, 55], [-80, 55, 70], [0, 70, 60]], -150);

// ---------------- car + interior ----------------
const carB = hatchback('#2f6fb3', { plate: 'BLT·5AF' }); const car = carB.group; scene.add(car); car.position.set(0, 0, 1.6);
const carMats = carB.mats;
const inner = new THREE.Group(); car.add(inner);
const seatM = mat({ color: '#8a8f98', roughness: 0.8 }), seat2M = mat({ color: '#9aa0a8', roughness: 0.85 });
for (const z of [0.42, -0.42]) { rbox(0.5, 0.12, 0.5, 0.05, seatM, -0.25, 0.52, z, inner); const back = rbox(0.12, 0.62, 0.5, 0.05, seat2M, -0.55, 0.88, z, inner); back.rotation.z = 0.18; rbox(0.1, 0.16, 0.3, 0.04, seatM, -0.64, 1.28, z, inner); }
rbox(0.4, 0.3, 1.6, 0.06, mat({ color: '#1f2226', roughness: 0.6 }), 0.55, 0.85, 0, inner);   // dash
const wheelT = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.02, 12, 40), mat({ color: '#18191b', roughness: 0.5 })); wheelT.position.set(0.3, 0.98, 0.42); wheelT.rotation.y = Math.PI / 2; wheelT.rotation.x = 0.3; inner.add(wheelT);
rbox(0.1, 0.06, 0.06, 0.02, mat({ color: '#b8bec5', metalness: 1, roughness: 0.25 }), -0.15, 0.6, 0.12, inner);   // buckle
// chips packet on the passenger seat
const chips = rbox(0.18, 0.04, 0.24, 0.03, mat({ color: '#f2c318', roughness: 0.4, emissive: '#7a5a00', emissiveIntensity: 0.15 }), -0.2, 0.6, -0.42, inner); chips.rotation.y = 0.4;
// belt webbing: retractor at the pillar foot -> D-ring at the pillar top -> tongue (moves) -> buckle; lap part tongue -> floor anchor
const RET_IN = V(-0.66, 0.45, 0.78), DRING = V(-0.66, 1.36, 0.76), BUCKLE = V(-0.15, 0.62, 0.12), ANCHOR = V(-0.45, 0.42, 0.8), PARK = V(-0.62, 0.95, 0.74);
const webM = mat({ color: '#30343c', roughness: 0.9, emissive: '#0a0c10' });
const segs = [0, 1, 2, 3, 4].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.006, 0.048), webM); m.castShadow = true; inner.add(m); return m; });
const placeSeg = (m, a, b) => { const d = b.clone().sub(a); m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.set(Math.max(0.001, d.length()), 1, 1); m.quaternion.setFromUnitVectors(V(1, 0, 0), d.normalize()); };
const tongue = rbox(0.05, 0.08, 0.012, 0.006, mat({ color: '#c9ced4', metalness: 1, roughness: 0.25 }), 0, 0, 0, inner);
const pullArrowM = mat({ color: '#FFA51F', emissive: '#ff8a00', emissiveIntensity: 0.6, transparent: true, opacity: 0 });
const pullArrow = new THREE.Group(); inner.add(pullArrow); { cyl(0.012, 0.012, 0.16, pullArrowM, 0, 0.08, 0, pullArrow); cyl(0, 0.03, 0.05, pullArrowM, 0, 0.18, 0, pullArrow); }
const retBox = rbox(0.08, 0.14, 0.06, 0.015, mat({ color: '#4b4f56', roughness: 0.5, metalness: 0.4 }), RET_IN.x, RET_IN.y - 0.04, RET_IN.z, inner);
const retRing = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.004, 8, 40), new THREE.MeshBasicMaterial({ color: '#FFA51F', toneMapped: false, transparent: true, opacity: 0, depthTest: false }));
retRing.position.copy(RET_IN).add(V(0, -0.03, 0.04)); retRing.renderOrder = 5; inner.add(retRing);

// ---------------- the retractor (enlarged close-up set, ~10x) ----------------
const R0 = V(0, 40, -40);
const RG = new THREE.Group(); RG.position.copy(R0); scene.add(RG);
RG.add(new THREE.Mesh(new THREE.SphereGeometry(16, 32, 16), new THREE.MeshBasicMaterial({ color: '#1d2a36', side: THREE.BackSide, toneMapped: false })));
{ const l = new THREE.PointLight('#ffffff', 30, 20); l.position.set(3, 4, 6); const l2 = new THREE.PointLight('#cfe4ff', 12, 20); l2.position.set(-4, 1, 3); RG.add(l, l2, new THREE.HemisphereLight('#ffffff', '#334455', 1.2)); }
const steelM = mat({ color: '#b9c0c7', metalness: 0.9, roughness: 0.3 }), frameM = mat({ color: '#6d747c', metalness: 0.8, roughness: 0.4 });
const ghostFrameM = mat({ color: '#8b939b', metalness: 0.7, roughness: 0.35, transparent: true, opacity: 0.18, depthWrite: false });
// U-frame: back plate + two side plates (the near plate is see-through)
box(2.2, 2.9, 0.08, frameM, 0, -0.1, -0.95, RG); box(0.08, 2.9, 2.0, frameM, -1.1, -0.1, 0.0, RG).visible = false;
box(2.2, 2.9, 0.06, frameM, 0, -0.1, -0.78, RG); box(2.2, 2.9, 0.06, ghostFrameM, 0, -0.1, 0.78, RG);
// spool + wound webbing (radius shrinks as belt pays out); stripes show it turning
const spool = new THREE.Group(); RG.add(spool);
const wrapTex = canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#2b2e35'; c.fillRect(0, 0, w, h); c.fillStyle = '#3d4149'; for (let x = 0; x < w; x += 32) c.fillRect(x, 0, 10, h); speckle(c, w, h, 800, ['#24262b', '#4a4e57'], 2); }, [4, 1]);
const wrapM = mat({ map: wrapTex, roughness: 0.9 });
const wrap = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.3, 48), wrapM); wrap.rotation.x = Math.PI / 2; spool.add(wrap);
const axle = cyl(0.12, 0.12, 2.1, steelM, 0, 0, 0, RG); axle.rotation.x = Math.PI / 2;
// webbing strip leaving the top of the wrap, going up and out
const strip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 3.2, 1.28), mat({ map: (() => { const t = wrapTex.clone(); t.needsUpdate = true; t.repeat.set(1, 6); t.rotation = Math.PI / 2; return t; })(), roughness: 0.9 })); RG.add(strip);
// ratchet wheel (sawtooth) on the near side, fixed to the spool
const NT = 14, RO = 0.78, RI = 0.62;
const ratchet = new THREE.Group(); ratchet.position.z = 0.88; RG.add(ratchet);
{ const s = new THREE.Shape(); for (let i = 0; i < NT; i++) { const a0 = i / NT * Math.PI * 2, a1 = (i + 1) / NT * Math.PI * 2; const p0 = [Math.cos(a0) * RI, Math.sin(a0) * RI], p1 = [Math.cos(a1 - 0.02) * RO, Math.sin(a1 - 0.02) * RO], p2 = [Math.cos(a1) * RI, Math.sin(a1) * RI];
    if (i === 0) s.moveTo(...p0); s.lineTo(...p1); s.lineTo(...p2); }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 }); g.translate(0, 0, -0.05);
  const r = new THREE.Mesh(g, mat({ color: '#d6dbe0', metalness: 1, roughness: 0.22 })); r.castShadow = true; ratchet.add(r);
  const hub = cyl(0.2, 0.2, 0.14, steelM, 0, 0, 0, ratchet); hub.rotation.x = Math.PI / 2; }
const teethM = new THREE.MeshBasicMaterial({ color: '#FFA51F', toneMapped: false, transparent: true, opacity: 0, depthTest: false });
const teethRing = new THREE.Mesh(new THREE.RingGeometry(RO - 0.02, RO + 0.04, 64), teethM); teethRing.position.z = 0.95; teethRing.renderOrder = 5; RG.add(teethRing);
// spring cover on the far side with a visible flat spiral spring
const spiralPts = []; for (let i = 0; i <= 400; i++) { const a = i / 400 * Math.PI * 2 * 6, r = 0.12 + i / 400 * 0.5; spiralPts.push(V(Math.cos(a) * r, Math.sin(a) * r, 0)); }
const spiral = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiralPts), 600, 0.012, 6), mat({ color: '#e0b04a', metalness: 0.9, roughness: 0.3 })); spiral.position.z = -1.05; RG.add(spiral);
const sCover = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.12, 48), mat({ color: '#2a2d32', roughness: 0.5, transparent: true, opacity: 0.25, depthWrite: false })); sCover.rotation.x = Math.PI / 2; sCover.position.z = -1.12; RG.add(sCover);
// LOCK 1: a weighted catch (pivot on the frame, upper right); swings in to grab a tooth when the spool whips round
const catch1 = new THREE.Group(); catch1.position.set(0.98, 0.72, 0.92); RG.add(catch1);
const c1M = mat({ color: '#ff8a1f', roughness: 0.35, metalness: 0.3, emissive: '#ff5a00', emissiveIntensity: 0 });
{ const arm = rbox(0.5, 0.08, 0.06, 0.03, c1M, -0.25, 0, 0, catch1); const tip = rbox(0.1, 0.16, 0.06, 0.03, c1M, -0.48, -0.08, 0, catch1); tip.rotation.z = 0.5;
  const wt = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), mat({ color: '#3b3f45', metalness: 0.8, roughness: 0.3 })); wt.position.set(0.06, 0.0, 0); catch1.add(wt);
  const pv = cyl(0.04, 0.04, 0.12, steelM, 0, 0, 0, catch1); pv.rotation.x = Math.PI / 2; }
// LOCK 2: pendulum in a cup below; it tips and lifts a catch (blue lever) into the bottom teeth
const pend = new THREE.Group(); pend.position.set(0.2, -1.12, 0.95); RG.add(pend);
const c2M = mat({ color: '#3a8de0', roughness: 0.35, metalness: 0.3, emissive: '#1f6ad0', emissiveIntensity: 0 });
{ const rod = cyl(0.025, 0.025, 0.36, steelM, 0, -0.18, 0, pend); const ball = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), mat({ color: '#2f3338', metalness: 0.9, roughness: 0.25 })); ball.position.y = -0.4; pend.add(ball);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.05, 0.06, 24), steelM); cap.position.y = 0.0; pend.add(cap); }
const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.3, 32, 1, true), mat({ color: '#8b939b', metalness: 0.7, roughness: 0.35, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })); cup.position.set(0.2, -1.42, 0.95); RG.add(cup);
const lever = new THREE.Group(); lever.position.set(-0.45, -0.98, 0.95); RG.add(lever);
{ rbox(0.72, 0.06, 0.06, 0.03, c2M, 0.36, 0, 0, lever); const tip = rbox(0.06, 0.16, 0.06, 0.03, c2M, 0.6, 0.08, 0, lever); const pv = cyl(0.04, 0.04, 0.12, steelM, 0, 0, 0, lever); pv.rotation.x = Math.PI / 2; }
const lockFlashM = new THREE.MeshBasicMaterial({ color: '#ff4a3d', toneMapped: false, transparent: true, opacity: 0, depthTest: false });
const lockFlash = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.22, 40), lockFlashM); lockFlash.renderOrder = 6; RG.add(lockFlash);

label('slow', 'Slowly: slides'); label('yank', 'Yank: locked'); label('spool', 'Spool'); label('spring', 'Spring'); label('teeth', 'Teeth');
label('l1', 'Lock 1: belt'); label('catch', 'Weighted catch'); label('l2', 'Lock 2: car'); label('pend', 'Pendulum'); label('brake', 'Hard braking');
label('barely', 'Barely moves'); label('chips', 'Chips'); label('mech', 'Purely mechanical'); label('ret', 'Retractor');

// ---------------- timing ----------------
const T = { pull: cue('pull', 0, 0.3), yank: cue('yank', 0, 3.2), locks: cue('locks', 0, 4.2), how: cue('how', 0, 4.7), belt: cue('belt', 0, 6.3), spool: cue('spring-loaded', 0, 7.2), teeth: cue('teeth', 0, 8.9),
  l1: cue('lock', 0, 10.3), spin: cue('spin', 0, 12.5), fast: cue('fast', 0, 13.7), catch1: cue('catch', 0, 14.8), grabs: cue('grabs', 0, 15.8),
  l2: cue('lock', 1, 17.1), car: cue('car', 0, 19.8), pend: cue('pendulum', 0, 21.0), when: cue('when', 0, 22.4), brakes: cue('brakes', 0, 23.1), tips: cue('tips', 0, 25.1), pushes: cue('pushes', 0, 25.9), teeth3: cue('teeth', 2, 27.3),
  normal: cue('normal', 0, 28.1), barely: cue('barely', 0, 29.1), lean: cue('lean', 0, 30.6), chips: cue('chips', 0, 31.8), two: cue('two', 1, 32.6), mech: cue('mechanical', 0, 34.3), end: TL.duration };
const C = 0.012;
const RW = (x, y, z) => R0.clone().add(V(x, y, z));
// car motion: parked for the intro; drives for the braking + normal-driving shots
const BRAKE_AT = T.brakes, V0 = 9;
const carX = (t) => { if (t < T.when - 0.1) return 0; if (t < T.tips - 0.3) { const u = t - (T.when - 0.1), tb = BRAKE_AT - (T.when - 0.1);
    if (u < tb) return V0 * u; const d = Math.min(u - tb, 0.8); return V0 * tb + V0 * d - V0 / 1.6 * d * d; }
  if (t > T.normal - 0.2 && t < T.lean - 0.3) return 30 + 7 * (t - T.normal); return 0; };
const CARZ = 1.6;
const cam = camPath([
  { t: 0, pos: V(3.4, 1.7, 7.4), look: V(-0.2, 0.8, 1.6), fov: 34 },
  { t: T.pull + 0.5, pos: V(0.9, 1.75, 3.9), look: V(-0.4, 0.85, 2.0), fov: 34 },
  { t: T.how, pos: V(0.8, 1.7, 3.7), look: V(-0.45, 0.85, 2.05), fov: 34 },
  { t: T.how + 1.0, pos: V(0.1, 0.95, 3.3), look: V(-0.66, 0.5, 2.38), fov: 32 },
  { t: T.how + 1.0 + C, pos: RW(2.6, 1.6, 5.2), look: RW(0, -0.1, 0.3), fov: 34, drift: 0.1 },
  { t: T.l1 - 0.2, pos: RW(2.3, 1.4, 4.7), look: RW(0, 0.1, 0.4), fov: 34 },
  { t: T.catch1 - 0.6, pos: RW(1.6, 1.4, 3.6), look: RW(0.5, 0.45, 0.8), fov: 34, drift: 0.12 },
  { t: T.l2 - 0.1, pos: RW(1.5, 1.2, 3.5), look: RW(0.5, 0.4, 0.8), fov: 34 },
  { t: T.l2 + 0.6, pos: RW(2.0, -0.2, 4.6), look: RW(0.1, -0.75, 0.8), fov: 34, drift: 0.1 },
  { t: T.when - 0.1, pos: RW(1.9, -0.3, 4.4), look: RW(0.1, -0.75, 0.8), fov: 34 },
  { t: T.when - 0.1 + C, pos: V(-5, 1.3, 5.4), look: V(1, 0.8, CARZ), fov: 36 },
  { t: T.tips - 0.3, pos: V(14, 1.2, 5.4), look: V(18.5, 0.7, CARZ), fov: 36 },
  { t: T.tips - 0.3 + C, pos: RW(2.0, -0.5, 4.4), look: RW(0.1, -0.75, 0.8), fov: 34, drift: 0.12 },
  { t: T.normal - 0.2, pos: RW(1.9, -0.5, 4.2), look: RW(0.1, -0.75, 0.8), fov: 34 },
  { t: T.normal - 0.2 + C, pos: V(27, 1.1, 5.4), look: V(30.5, 0.7, CARZ), fov: 36 },
  { t: T.barely - 0.1, pos: V(33.5, 1.1, 5.4), look: V(37.5, 0.7, CARZ), fov: 36 },
  { t: T.barely - 0.1 + C, pos: RW(1.8, -0.7, 4.0), look: RW(0.15, -1.0, 0.9), fov: 34 },
  { t: T.lean - 0.3, pos: RW(1.7, -0.7, 3.8), look: RW(0.15, -1.0, 0.9), fov: 34 },
  { t: T.lean - 0.3 + C, pos: V(0.9, 1.9, 3.6), look: V(-0.3, 0.7, 1.5), fov: 36, drift: 0.1 },
  { t: T.two - 0.3, pos: V(0.85, 1.85, 3.5), look: V(-0.3, 0.7, 1.5), fov: 36 },
  { t: T.two - 0.3 + C, pos: RW(3.2, 1.0, 5.6), look: RW(0.2, -0.3, 0.4), fov: 36, drift: 0.12 },
  { t: T.end, pos: RW(2.6, 0.8, 4.8), look: RW(0.2, -0.3, 0.4), fov: 36 },
]);

// spool angle: integrate a speed profile (positive = paying out)
const spoolSpeed = (t) => { if (t < T.l1) return 0; if (t < T.spin) return 0.8; if (t < T.catch1 + 0.6) return lerp(0.8, 9, smooth(span(t, T.spin, T.fast))); if (t < T.l2) return 0;
  if (t > T.lean - 0.3 && t < T.two) return 0; return 0; };
const ANG = []; { let a = 0; for (let i = 0; i <= TL.duration * 60; i++) { ANG.push(a); a += spoolSpeed(i / 60) / 60; } }
const spoolAng = (t) => ANG[Math.max(0, Math.min(ANG.length - 1, Math.round(t * 60)))];

const update = (t) => {
  // ---- car ----
  const cx = carX(t); car.position.set(cx, 0, CARZ);
  const decel = t > BRAKE_AT && t < BRAKE_AT + 1.0 ? Math.sin(span(t, BRAKE_AT, BRAKE_AT + 1.0) * Math.PI) : 0;
  const bob = t > T.normal - 0.2 && t < T.lean - 0.3 ? 0.012 * Math.sin(t * 9) : 0;
  car.rotation.z = -0.035 * decel; car.position.y = bob - 0.02 * decel;
  carB.wheels.forEach(w => { w.rotation.y = -cx / 0.34; });
  const xr = (t < T.how + 1.1 || (t > T.lean - 0.4 && t < T.two)) ? smooth(span(t, T.pull - 0.1, T.pull + 0.5)) || (t > T.lean - 0.4 ? 1 : 0) : 0;
  const xray = t > T.lean - 0.4 && t < T.two ? 1 : xr;
  for (const m of carMats) { setTr(m, xray > 0.001); m.opacity = lerp(1, 0.05, xray); m.depthWrite = xray < 0.5; }
  inner.visible = xray > 0.02 || t < 0.1;
  // belt tongue: slides out slowly, then a yank that stops dead; parked again after; reaches toward the chips later
  let tongueP = PARK.clone();
  const slow = smooth(span(t, T.pull + 0.4, T.yank - 0.1)) * 0.35, yank = easeOut(span(t, T.yank, T.yank + 0.25)) * 0.12;
  tongueP.lerp(BUCKLE, slow + yank);
  if (t > T.lean - 0.4) tongueP = PARK.clone().lerp(V(-0.3, 0.75, 0.0), smooth(span(t, T.lean - 0.2, T.chips + 0.3)));
  // route around the seat: shoulder strap wraps the front of the backrest's outer edge, lap strap goes over the cushion edge
  const pk = Math.min(1, tongueP.distanceTo(PARK) / 0.25);
  const E = DRING.clone().lerp(tongueP, 0.5).lerp(V(-0.44, 1.18, 0.7), pk), Lp = tongueP.clone().lerp(ANCHOR, 0.5).lerp(V(-0.4, 0.62, 0.7), pk);
  placeSeg(segs[0], RET_IN, DRING); placeSeg(segs[1], DRING, E); placeSeg(segs[2], E, tongueP); placeSeg(segs[3], tongueP, Lp); placeSeg(segs[4], Lp, ANCHOR);
  tongue.position.copy(tongueP); tongue.lookAt(car.localToWorld(DRING.clone()));
  const locked1 = t > T.yank + 0.25 && t < T.how + 1.1;
  pullArrow.position.copy(tongueP).add(V(0.05, 0.02, -0.05)); pullArrow.quaternion.setFromUnitVectors(V(0, 1, 0), BUCKLE.clone().sub(PARK).normalize());
  pullArrowM.opacity = t < T.yank + 0.25 ? smooth(span(t, T.pull + 0.2, T.pull + 0.5)) : 0; pullArrow.scale.setScalar(t > T.yank ? 1.4 : 1); pullArrow.visible = pullArrowM.opacity > 0.01;
  retRing.material.opacity = smooth(span(t, T.how + 0.3, T.how + 0.6)); retRing.visible = t > T.how + 0.2 && t < T.how + 1.1;
  // ---- retractor ----
  const a = spoolAng(t);
  const rw = 0.66 - 0.06 * clampA(a / 40);
  wrap.scale.set(rw, 1, rw); wrapTex.offset.x = a / (Math.PI * 2);
  strip.position.set(rw + 0.02, 1.5, 0); strip.material.map.offset.y = -a * rw / 3.2 * 6 / 6;
  ratchet.rotation.z = -a; spiral.rotation.z = -a * 0.5;
  // lock 1: catch swings in when the spool whips round
  const c1 = smooth(span(t, T.catch1 - 0.3, T.swings())) * (t < T.l2 ? 1 : 0) + (t > T.two ? smooth(span(t, T.two, T.two + 0.4)) : 0);
  catch1.rotation.z = lerp(0.35, -0.02, Math.min(1, c1)); c1M.emissiveIntensity = c1 > 0.95 && t > T.grabs - 0.2 ? 0.7 : 0.05;
  // lock 2: pendulum tips on braking, lever rises into the teeth
  const brakeTip = smooth(span(t, T.tips - 0.6, T.tips)) * (t < T.normal - 0.2 ? 1 : 0);
  const sway = t > T.barely - 0.1 && t < T.lean ? 0.06 * Math.sin(t * 8) : 0;
  const finalTip = t > T.two ? smooth(span(t, T.mech - 0.4, T.mech)) : 0;
  pend.rotation.z = 0.55 * Math.max(brakeTip, finalTip) + sway + 0.03 * Math.sin(t * 2.3) * (t > T.pend - 0.4 && t < T.when ? 1 : 0);
  const lift = smooth(span(t, T.pushes - 0.3, T.pushes + 0.2)) * (t < T.normal - 0.2 ? 1 : 0) + finalTip;
  lever.rotation.z = 0.2 * Math.min(1, lift) - 0.04; c2M.emissiveIntensity = lift > 0.9 ? 0.7 : 0.05;
  // flashes where a catch meets the teeth
  const f1 = (t > T.grabs - 0.1 && t < T.l2 - 0.2) || (t > T.two + 0.4 && t < T.mech - 0.2), f2 = (t > T.pushes + 0.2 && t < T.normal - 0.4) || t > T.mech + 0.2;
  lockFlashM.opacity = (f1 || f2) ? 0.8 * (0.6 + 0.4 * Math.sin(t * 14)) : 0; lockFlash.position.copy(f2 && !f1 ? V(0.18, -0.74, 1.0) : V(0.55, 0.55, 1.0));
  teethM.opacity = smooth(span(t, T.teeth - 0.3, T.teeth)) * (1 - smooth(span(t, T.l1 - 0.3, T.l1)));

  const cs = cam(t);
  const drive1 = t > T.when - 0.1 && t < T.tips - 0.3, drive2 = t > T.normal - 0.2 && t < T.barely - 0.1;
  if (drive1 || drive2) { const k = drive1 ? span(t, T.when - 0.1, T.tips - 0.3) : span(t, T.normal - 0.2, T.barely - 0.1);
    camera.position.set(cx + lerp(6.5, 5.5, k), 1.35, -4.2); camera.lookAt(cx + 0.2, 0.75, CARZ); camera.fov = 36; camera.updateProjectionMatrix(); cs.dist = 8.6; }
  camera.updateMatrixWorld();
  const inRet = cs.pos.y > 30;
  setFocus(cs.dist, inRet ? 0 : (cs.dist < 2 ? 0.0012 : 0.0015));
  setVignette(inRet ? 0.55 : 0.15); if (post.ao) post.ao.enabled = !inRet && xray < 0.05;
  if (post.bloom) post.bloom.enabled = !inRet || true;
  const vis = (a, b, fa = 0.25, fb = 0.25) => span(t, a, a + fa) * (1 - span(t, b - fb, b));
  const CW = (p) => car.localToWorld(p.clone());
  showLabel('slow', CW(tongueP), [-60, -380], vis(T.pull + 0.4, T.yank));
  showLabel('yank', CW(tongueP), [-40, -380], vis(T.yank + 0.2, T.how + 0.4));
  showLabel('ret', CW(RET_IN), [120, -360], vis(T.how + 0.4, T.how + 1.0));
  showLabel('spool', RW(0.3, 0.0, 0.7), [-260, 300], vis(T.spool - 0.3, T.l1 - 0.2));
  showLabel('spring', RW(-0.4, 0.4, -1.05), [-200, -380], vis(T.spool + 0.3, T.l1 - 0.2));
  showLabel('teeth', RW(0.55, 0.55, 0.95), [200, -380], vis(T.teeth - 0.2, T.l1 - 0.2));
  showLabel('l1', RW(0.5, 0.6, 0.9), [0, -460], vis(T.l1 - 0.1, T.catch1 - 0.6));
  showLabel('catch', RW(0.7, 0.68, 0.95), [160, -400], vis(T.catch1 - 0.4, T.l2 - 0.1));
  showLabel('l2', RW(0.1, -0.95, 0.9), [0, -440], vis(T.l2 - 0.1, T.pend - 0.2));
  showLabel('pend', RW(0.2, -1.4, 0.95), [-220, 300], vis(T.pend - 0.2, T.when - 0.1));
  showLabel('brake', V(cx + 1.6, 1.2, CARZ), [0, -420], vis(BRAKE_AT - 0.1, T.tips - 0.3));
  showLabel('barely', RW(0.2, -1.4, 0.95), [-200, 300], vis(T.barely - 0.1, T.lean - 0.3));
  showLabel('chips', CW(V(-0.2, 0.62, -0.42)), [-220, -320], vis(T.chips - 0.4, T.two - 0.3));
  showLabel('mech', RW(0.2, -0.2, 0.9), [0, -520], vis(T.mech - 0.3, T.end));
};
function clampA(x) { return Math.max(0, Math.min(1, x)); }
T.swings = () => cue('swings', 0, 15.1);
run(update);
