// SCRIPT 11: How a cut heals itself.
// Sunny kitchen: knife slips, cut fingertip -> cross-section of skin (epidermis / dermis / fat) with a V-shaped cut and an open blood vessel:
// platelets plug -> fibrin threads -> clot dries into a scab -> white blood cells eat germs (red, puffy) -> collagen + new vessels
// -> new skin crawls in under the scab, scab falls off -> scar (about 80% strength) -> back to the finger: don't pick it.
import * as THREE from 'three';
import { TL, scene, camera, renderer, canvasTex, rnd, mat, label, showLabel, run, cue, span, ease, easeOut, smooth, lerp, usePost, setFocus, setVignette, post, aimShadow } from '../base.js';
import { V, box, cyl, rbox, TX, clouds, camPath } from '../kit.js';
usePost({ ao: true, aoRadius: 0.06, bloom: 0.3, bloomThreshold: 2.0, dof: true });
renderer.localClippingEnabled = true;

// ---------------- kitchen + hand ----------------
clouds([[-30, 10, 40], [20, 16, 50], [60, 6, 40]], -80);
const benchM = mat({ color: '#d9c7a8', roughness: 0.55 }), cabM = mat({ color: '#3f7a6a', roughness: 0.6 });
box(3, 0.04, 0.7, benchM, 0, 0.9, 0); box(3, 0.86, 0.62, cabM, 0, 0.44, 0.02);
const tileT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#c9d2d6'; c.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { c.fillStyle = (i + j) % 2 ? '#f4f6f6' : '#eef1f2'; c.fillRect(i * 64 + 2, j * 32 + 2, 60, 28); } }, [6, 3]);
box(3, 1.2, 0.04, mat({ map: tileT, roughness: 0.3 }), 0, 1.5, -0.36);
{ const win = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.7), new THREE.MeshBasicMaterial({ color: '#9fd0f5', toneMapped: false })); win.position.set(0.6, 1.62, -0.335); scene.add(win);
  box(1.08, 0.05, 0.05, mat({ color: '#fff' }), 0.6, 1.97, -0.33); box(1.08, 0.05, 0.05, mat({ color: '#fff' }), 0.6, 1.27, -0.33); box(0.05, 0.75, 0.05, mat({ color: '#fff' }), 0.6, 1.62, -0.33); }
const board = rbox(0.42, 0.02, 0.28, 0.01, mat({ map: TX.boards([1, 1]), roughness: 0.6 }), 0, 0.93, 0.05);
const tomM = mat({ color: '#d8352a', roughness: 0.3 }), tomIn = mat({ color: '#f06a4a', roughness: 0.5 });
for (const [x, z] of [[0.1, 0.1], [0.14, 0.02]]) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.035, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), tomM); h.position.set(x, 0.94, z); scene.add(h);
  const f = new THREE.Mesh(new THREE.CircleGeometry(0.035, 24), tomIn); f.rotation.x = -Math.PI / 2; f.position.set(x - 0.08, 0.941, z + 0.02); scene.add(f); }
const knife = new THREE.Group(); knife.position.set(0.02, 0.945, 0.12); knife.rotation.y = 0.5; scene.add(knife);
box(0.16, 0.004, 0.03, mat({ color: '#dfe4e8', metalness: 1, roughness: 0.2 }), -0.08, 0, 0, knife); rbox(0.1, 0.016, 0.022, 0.006, mat({ color: '#2b2b2e' }), 0.05, 0, 0, knife);
const skinM = mat({ color: '#e7b08f', roughness: 0.55 });
function hand() { const g = new THREE.Group(); rbox(0.085, 0.024, 0.08, 0.012, skinM, 0, 0.012, 0, g);
  const fingers = [[-0.028, 0.075], [-0.009, 0.082], [0.01, 0.078], [0.027, 0.064]].map(([z, L], i) => { const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, L, 6, 12), skinM); f.rotation.z = Math.PI / 2; f.position.set(-0.042 - L / 2, 0.011, z); g.add(f); return f; });
  const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.045, 6, 12), skinM); th.rotation.set(0, 0.9, Math.PI / 2); th.position.set(-0.02, 0.01, -0.055); g.add(th);
  const wr = cyl(0.03, 0.032, 0.08, skinM, 0.07, 0.014, 0, g); wr.rotation.z = Math.PI / 2; wr.scale.set(1, 1, 1.3);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.userData.fingers = fingers; return g; }
const H = hand(); H.position.set(-0.02, 0.94, -0.02); scene.add(H);
const TIP = V(-0.02 - 0.042 - 0.07, 0.94 + 0.02, -0.02 - 0.028);           // top of the index fingertip
const cutM = new THREE.MeshStandardMaterial({ color: '#a3161a', roughness: 0.3, transparent: true, opacity: 0 });
const cutLine = box(0.018, 0.0015, 0.003, cutM, TIP.x, TIP.y - 0.0005, TIP.z); cutLine.rotation.y = 0.3;
const drop = new THREE.Mesh(new THREE.SphereGeometry(0.004, 16, 12), new THREE.MeshStandardMaterial({ color: '#b3121a', roughness: 0.1, metalness: 0.1 })); scene.add(drop);
const scabTip = box(0.016, 0.0025, 0.005, mat({ color: '#5a2418', roughness: 0.9 }), TIP.x, TIP.y + 0.0004, TIP.z); scabTip.rotation.y = 0.3;
const H2 = new THREE.Group(); scene.add(H2); { const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.09, 6, 12), skinM); f.rotation.z = Math.PI / 2; H2.add(f);
  const nail = rbox(0.012, 0.002, 0.012, 0.002, mat({ color: '#f3d0c0', roughness: 0.3 }), -0.04, 0.008, 0, H2); }
// tiny road-works sign on the scab (the ending)
const sign = new THREE.Group(); scene.add(sign);
{ const st = canvasTex(128, 64, (c, w, h) => { for (let i = -2; i < 10; i++) { c.fillStyle = i % 2 ? '#1d1d1f' : '#FFA51F'; c.beginPath(); c.moveTo(i * 16, 0); c.lineTo(i * 16 + 16, 0); c.lineTo(i * 16 + 48, h); c.lineTo(i * 16 + 32, h); c.fill(); } });
  const bar = box(0.02, 0.005, 0.001, new THREE.MeshBasicMaterial({ map: st, toneMapped: false }), 0, 0.008, 0, sign); for (const s of [1, -1]) box(0.0012, 0.01, 0.0012, mat({ color: '#eee' }), s * 0.008, 0.005, 0, sign); }

// ---------------- skin cross-section world ----------------
const W0 = V(0, 40, 0);
const SG = new THREE.Group(); SG.position.copy(W0); scene.add(SG);
SG.add(new THREE.Mesh(new THREE.SphereGeometry(16, 32, 16), new THREE.MeshBasicMaterial({ color: '#2a1b22', side: THREE.BackSide, toneMapped: false })));
{ const l = new THREE.PointLight('#fff4ea', 30, 20); l.position.set(1.5, 3, 6); SG.add(l); SG.add(new THREE.HemisphereLight('#ffffff', '#5a3a40', 1.1)); }
const NW = 0.7, ND = 1.3, Z0 = -2.4, ZD = 2.4;                  // notch half-width at top, notch depth, block z from -2.4 to 0 (front face at z=0)
const xl = (y) => y < -ND ? 0 : -NW * (1 + y / ND);
const epiM = mat({ color: '#f0c3a2', roughness: 0.6 }), derM = mat({ color: '#e7958a', roughness: 0.7, emissive: '#ff2a2a', emissiveIntensity: 0 }), fatM = mat({ color: '#f3d88c', roughness: 0.8 });
function slab(pts, m, mirror) { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(mirror ? -x : x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: ZD, bevelEnabled: false }); g.translate(0, 0, Z0); const me = new THREE.Mesh(g, m); SG.add(me); return me; }
const layers = [];
for (const mir of [false, true]) {
  layers.push(slab(mir ? [[-3, 0], [-3, -0.25], [xl(-0.25), -0.25], [xl(0), 0]] : [[-3, 0], [xl(0), 0], [xl(-0.25), -0.25], [-3, -0.25]], epiM, mir));
  layers.push(slab(mir ? [[-3, -0.25], [-3, -1.6], [0, -1.6], [0, -ND], [xl(-0.25), -0.25]] : [[-3, -0.25], [xl(-0.25), -0.25], [0, -ND], [0, -1.6], [-3, -1.6]], derM, mir));
  layers.push(slab(mir ? [[-3, -1.6], [-3, -2.4], [0, -2.4], [0, -1.6]] : [[-3, -1.6], [0, -1.6], [0, -2.4], [-3, -2.4]], fatM, mir)); }
// fat lobules on the cut face, skin texture lines on top
for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.12 + rnd() * 0.05, 12, 8), mat({ color: '#f7e2a0', roughness: 0.7 })); const x = (rnd() * 2 - 1) * 2.8; m.position.set(x, -1.75 - rnd() * 0.55, 0.0); m.scale.z = 0.3; SG.add(m); }
// open blood vessel (half tube bulging from the cut face), cut at the wound
const vesM = mat({ color: '#c2202b', roughness: 0.35, side: THREE.DoubleSide }), vesIn = mat({ color: '#6b0d14', roughness: 0.6, side: THREE.DoubleSide });
const VY = -1.0;
for (const s of [1, -1]) { const v = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.6, 24, 1, true, 0, Math.PI), vesM); v.rotation.set(0, 0, Math.PI / 2); v.rotation.order = 'ZXY'; v.position.set(s * (0.45 + 1.3), VY, 0.0); SG.add(v);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.32), vesIn); fl.position.set(s * (0.45 + 1.3), VY, -0.001); SG.add(fl); }
// fills inside the notch: clot (dark red), collagen (pale pink), clipped from below by a moving plane
const notchShape = new THREE.Shape([new THREE.Vector2(-NW, 0), new THREE.Vector2(NW, 0), new THREE.Vector2(0, -ND)]);
const notchGeo = new THREE.ExtrudeGeometry(notchShape, { depth: ZD - 0.02, bevelEnabled: false }); notchGeo.translate(0, 0, Z0 + 0.01);
const clotClip = new THREE.Plane(V(0, -1, 0), 0), colClip = new THREE.Plane(V(0, -1, 0), 0);
const clotM = new THREE.MeshStandardMaterial({ color: '#8e1620', roughness: 0.5, transparent: true, opacity: 0, clippingPlanes: [clotClip] });
const colM = new THREE.MeshStandardMaterial({ color: '#f2c9c0', roughness: 0.7, clippingPlanes: [colClip], emissive: '#ff9a8a', emissiveIntensity: 0.05 });
const clotFill = new THREE.Mesh(notchGeo, clotM); SG.add(clotFill); const colFill = new THREE.Mesh(notchGeo, colM); SG.add(colFill);
// red blood cells (discs) and platelets (small spiky blobs)
const rbcM = mat({ color: '#d42a33', roughness: 0.4 });
const rbcGeo = new THREE.TorusGeometry(0.06, 0.035, 10, 20);
const rbcs = Array.from({ length: 40 }, (_, i) => { const m = new THREE.Mesh(rbcGeo, rbcM); m.userData = { a: rnd(), b: rnd(), c: rnd(), s: rnd() > 0.5 ? 1 : -1 }; SG.add(m); return m; });
const platM = mat({ color: '#f6e7b8', roughness: 0.5, emissive: '#f0d070', emissiveIntensity: 0.2 });
const platGeo = new THREE.IcosahedronGeometry(0.05, 0);
const plats = Array.from({ length: 30 }, (_, i) => { const m = new THREE.Mesh(platGeo, platM); const side = i % 2 ? 1 : -1; const y = -0.1 - rnd() * 1.0; m.userData = { side, y, z: 0.05 + rnd() * 0.1, o: rnd(), x0: side * (1.6 + rnd() * 0.8) }; SG.add(m); return m; });
// fibrin threads
const fibM = new THREE.MeshStandardMaterial({ color: '#fff3d0', emissive: '#ffe9a8', emissiveIntensity: 0.4, roughness: 0.4, transparent: true, opacity: 0 });
const fibs = Array.from({ length: 22 }, (_, i) => { const y1 = -0.05 - rnd() * 1.1, y2 = -0.05 - rnd() * 1.1; const a = V(xl(y1) + 0.02, y1, 0.06 + rnd() * 0.1), b = V(-xl(y2) - 0.02, y2, 0.06 + rnd() * 0.1);
  const c = new THREE.CatmullRomCurve3([a, a.clone().lerp(b, 0.5).add(V(0, (rnd() - 0.5) * 0.2, 0.05)), b]); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 16, 0.008, 5), fibM); m.userData.o = rnd(); SG.add(m); return m; });
// scab crust on top of the cut
const scabM = new THREE.MeshStandardMaterial({ color: '#9a1e22', roughness: 0.9, transparent: true, opacity: 0 });
const scabG = new THREE.Group(); SG.add(scabG);
const scab = rbox(1.7, 0.16, ZD - 0.05, 0.06, scabM, 0, 0.03, Z0 + ZD / 2, scabG);
for (let i = 0; i < 18; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.1 + rnd() * 0.06, 8, 6), scabM); b.position.set((rnd() - 0.5) * 1.5, 0.08, Z0 + rnd() * ZD); b.scale.y = 0.4; scabG.add(b); }
// germs + white blood cells
const germM = mat({ color: '#6cc04a', roughness: 0.5, emissive: '#3a8a20', emissiveIntensity: 0.3 });
const germs = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.08, 4, 8), germM); const y = -0.15 - rnd() * 0.75; m.position.set(xl(y) * (0.2 + rnd() * 0.5) * (rnd() > 0.5 ? 1 : -1), y, 0.12); m.rotation.z = rnd() * 3; m.userData.p = m.position.clone(); SG.add(m); return m; });
const wbcM = mat({ color: '#f4f1ec', roughness: 0.35, emissive: '#cfd8ff', emissiveIntensity: 0.1 });
const wbcGeo = (() => { const g = new THREE.IcosahedronGeometry(0.15, 3); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)); v.multiplyScalar(1 + 0.12 * Math.sin(v.x * 30) * Math.sin(v.y * 27)); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; })();
const nucM = mat({ color: '#8a6ab8', roughness: 0.5 });
const wbcs = [0, 1, 2].map(i => { const g = new THREE.Group(); g.add(new THREE.Mesh(wbcGeo, wbcM)); const n = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), nucM); n.position.z = 0.09; n.scale.set(1.3, 0.7, 0.6); g.add(n); g.userData.i = i; SG.add(g); return g; });
// collagen ropes + new vessels sprouting into the gap
const ropeM = mat({ color: '#fbe3da', roughness: 0.5, emissive: '#ffd0c0', emissiveIntensity: 0.15 });
const ropes = Array.from({ length: 12 }, (_, i) => { const y = -1.2 + i * 0.095; const w = -xl(y) - 0.03; const pts = []; for (let k = 0; k <= 10; k++) pts.push(V(-w + 2 * w * k / 10, y + 0.02 * Math.sin(k * 1.7 + i), 0.08)); const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.018, 6), ropeM); m.userData.y = y; SG.add(m); return m; });
const sproutM = mat({ color: '#c8303a', roughness: 0.4 });
const sprouts = [[-1, 0.0], [1, 0.3], [-1, 0.55], [1, -0.25]].map(([s, k], i) => { const a = V(s * 0.45, VY + 0.02 * i, 0.08); const pts = [a, V(s * 0.3, VY + 0.12 + k * 0.2, 0.09), V(s * 0.15, VY + 0.28 + k * 0.25, 0.1), V(s * 0.02, VY + 0.45 + k * 0.3, 0.1)];
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.018, 8); const m = new THREE.Mesh(g, sproutM); m.userData.n = g.index.count; SG.add(m); return m; });
// new skin: two epidermis tongues growing in from the edges under the scab
const newSkinM = mat({ color: '#f4cfb3', roughness: 0.6 });
const tongues = [1, -1].map(s => { const m = box(1, 0.2, ZD - 0.04, newSkinM, 0, -0.12, Z0 + ZD / 2, SG); m.geometry.translate(s * -0.5, 0, 0); m.position.x = s * NW; m.userData.s = s; return m; });
// strength bar (scar)
const barTex = canvasTex(512, 160, () => {}); const barSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: barTex, transparent: true, depthTest: false, toneMapped: false })); barSpr.scale.set(1.5, 0.47, 1); barSpr.position.set(0, -1.95, 0.6); barSpr.renderOrder = 9; SG.add(barSpr);
function drawBar(k, op) { const c = barTex.image.getContext('2d'); c.clearRect(0, 0, 512, 160); if (op < 0.01) { barTex.needsUpdate = true; return; }
  c.fillStyle = 'rgba(22,22,24,0.92)'; c.beginPath(); c.roundRect(4, 4, 504, 152, 18); c.fill(); c.font = '900 40px Montserrat, sans-serif'; c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText('STRENGTH', 30, 46); c.fillStyle = '#FFA51F'; c.textAlign = 'right'; c.fillText(Math.round(80 * k) + '%', 482, 46);
  c.fillStyle = '#3a3a40'; c.beginPath(); c.roundRect(30, 92, 452, 34, 10); c.fill(); c.fillStyle = '#FFA51F'; c.beginPath(); c.roundRect(30, 92, 452 * 0.8 * k, 34, 10); c.fill();
  c.strokeStyle = '#fff'; c.setLineDash([6, 6]); c.lineWidth = 3; c.beginPath(); c.moveTo(482, 84); c.lineTo(482, 134); c.stroke(); c.setLineDash([]); barTex.needsUpdate = true; }

label('cut', 'Cut'); label('plat', 'Platelets'); label('plug', 'Plug'); label('fib', 'Fibrin threads'); label('scab', 'Scab'); label('wbc', 'White blood cells'); label('germ', 'Germs');
label('col', 'Collagen'); label('ves', 'New blood vessels'); label('skin', 'New skin'); label('scar', 'Scar'); label('site', 'Building site');

// ---------------- timing ----------------
const T = { slice: cue('slice', 0, 0.8), within: cue('within', 0, 1.6), tiny: cue('tiny', 0, 4.7), plat: cue('platelets', 0, 5.7), stick: cue('stick', 0, 7.1), plug: cue('plug', 0, 8.4),
  release: cue('release', 0, 9.6), threads: cue('threads', 0, 10.9), clot: cue('clot', 0, 12.7), dries: cue('dries', 0, 14.2), scab: cue('scab', 0, 14.8), under: cue('underneath', 0, 16.5), germs: cue('germs', 0, 18.6),
  red: cue('red', 0, 21.2), builder: cue('builder', 0, 22.7), collagen: cue('collagen', 0, 23.7), vessels: cue('vessels', 0, 25.7), newskin: cue('new', 1, 27.8), meet: cue('meet', 0, 31.5), falls: cue('falls', 0, 33.4),
  patch: cue('patch', 0, 34.7), scar: cue('scar', 0, 36.5), eighty: cue('eighty', 0, 37.7), so: cue('so', 0, 41.0), ripping: cue('ripping', 0, 42.7), end: TL.duration };
const IN0 = T.tiny - 0.3, IN1 = T.so - 0.25;   // inside the skin
const Wp = (x, y, z) => W0.clone().add(V(x, y, z));
const C = 0.012;
const cam = camPath([
  { t: 0, pos: V(0.02, 1.25, 0.6), look: V(-0.04, 0.94, 0.0), fov: 34, drift: 0.02 },
  { t: T.within - 0.1, pos: V(-0.12, 1.06, 0.2), look: TIP.clone(), fov: 32 },
  { t: IN0, pos: TIP.clone().add(V(-0.01, 0.05, 0.07)), look: TIP.clone(), fov: 30 },
  { t: IN0 + C, pos: Wp(0, -0.4, 7.0), look: Wp(0, -0.7, 0), fov: 34, drift: 0.05 },
  { t: T.plat + 0.3, pos: Wp(0.2, -0.45, 5.4), look: Wp(0, -0.55, 0) },
  { t: T.under - 0.3, pos: Wp(-0.2, -0.3, 5.0), look: Wp(0, -0.45, 0) },
  { t: T.under + 0.4, pos: Wp(0.3, -0.5, 4.6), look: Wp(0, -0.55, 0), drift: 0.05 },
  { t: T.builder - 0.2, pos: Wp(0.2, -0.6, 5.0), look: Wp(0, -0.6, 0) },
  { t: T.builder + 0.5, pos: Wp(-0.3, -0.7, 4.8), look: Wp(0, -0.7, 0), drift: 0.05 },
  { t: T.newskin - 0.2, pos: Wp(0.1, -0.4, 5.0), look: Wp(0, -0.4, 0) },
  { t: T.newskin + 0.4, pos: Wp(0.3, -0.1, 4.4), look: Wp(0, -0.25, 0), drift: 0.05 },
  { t: T.patch - 0.2, pos: Wp(0.2, -0.2, 5.0), look: Wp(0, -0.4, 0) },
  { t: T.patch + 0.6, pos: Wp(0, -0.8, 7.4), look: Wp(0, -1.0, 0), drift: 0.04 },
  { t: IN1, pos: Wp(0, -0.8, 7.6), look: Wp(0, -1.0, 0) },
  { t: IN1 + C, pos: TIP.clone().add(V(0.04, 0.07, 0.12)), look: TIP.clone().add(V(0.01, 0, 0)), fov: 32, drift: 0.01 },
  { t: T.end, pos: TIP.clone().add(V(0.03, 0.06, 0.1)), look: TIP.clone().add(V(0.01, 0, 0)), fov: 32 },
]);

const update = (t) => {
  const inside = t > IN0 && t < IN1, Wy = W0.y;
  SG.visible = inside;
  // ---- kitchen: the slip, the cut, the drop; ending: scab, other finger, sign ----
  const slip = smooth(span(t, T.slice - 0.3, T.slice + 0.1)); knife.position.set(0.02 - 0.09 * slip, 0.945 + 0.02 * Math.sin(slip * Math.PI), 0.12 - 0.12 * slip); knife.rotation.y = 0.5 + 0.6 * slip;
  const cutK = smooth(span(t, T.slice, T.slice + 0.15)) * (t < IN1 ? 1 : 0); cutM.opacity = cutK; cutLine.visible = cutK > 0.01;
  const dk = smooth(span(t, T.slice + 0.3, T.within + 1.5)) * (t < IN1 ? 1 : 0); drop.visible = dk > 0.01; drop.scale.setScalar(Math.max(0.01, dk * 0.6)); drop.position.copy(TIP).add(V(0, 0.003 * dk, 0));
  scabTip.visible = t > IN1;
  const appr = smooth(span(t, T.so + 0.2, T.ripping)) * (1 - smooth(span(t, T.ripping + 0.4, T.ripping + 1.2)) * 0.6);
  H2.visible = t > IN1; H2.position.copy(TIP).add(V(0.12 - 0.1 * appr, 0.035 + 0.01 * (1 - appr), 0.06 - 0.05 * appr)); H2.rotation.set(0, -0.5, -0.35);
  const sk = easeOut(span(t, T.ripping + 0.3, T.ripping + 0.6)); sign.visible = t > IN1 && sk > 0.01; sign.scale.setScalar(Math.max(0.001, sk)); sign.position.copy(TIP).add(V(0, 0.001, 0.001)); sign.rotation.y = 0.3;
  // ---- clipping planes follow the group height ----
  const clotK = smooth(span(t, T.release, T.clot)) * (1 - smooth(span(t, T.builder, T.newskin)));
  clotM.opacity = clotK * 0.85; clotFill.visible = clotK > 0.01; clotClip.constant = Wy + 0.02;       // whole notch
  const colLevel = lerp(-ND - 0.05, -0.2, smooth(span(t, T.builder - 0.2, T.newskin + 0.3)));
  colClip.constant = Wy + colLevel; colFill.visible = t > T.builder - 0.2;
  // after the scab falls: the healed patch reads as scar (paler)
  const scarK = smooth(span(t, T.scar - 0.3, T.scar + 0.4)); colM.color.set('#f2c9c0').lerp(new THREE.Color('#fbe9e2'), scarK); newSkinM.color.set('#f4cfb3').lerp(new THREE.Color('#fbe2d2'), scarK);
  // ---- red blood cells spill from the open vessel and pool in the cut ----
  rbcs.forEach((m, i) => { const u = m.userData; const spill = span(t, IN0 + 0.1 + u.a * 2.0, IN0 + 1.1 + u.a * 2.0);
    const p0 = V(u.s * (0.6 + u.b * 1.6), VY, 0.08), p1 = V(xl(-0.15 - u.c * 1.0) * (0.85 - 0.7 * u.b) * u.s * -1, -0.15 - u.c * 1.05, 0.1 + 0.08 * u.b);
    m.position.copy(p0.clone().lerp(p1, easeOut(spill))); m.position.x += 0.02 * Math.sin(t * 3 + i); m.rotation.set(u.a * 6 + t * 0.4 * (1 - spill), u.b * 6, 0);
    m.visible = t < T.builder + 1.5 && m.position.y < 0.05; m.scale.setScalar(1 - 0.8 * smooth(span(t, T.builder, T.builder + 1.5))); });
  // ---- platelets fly in and stick to the cut edges ----
  plats.forEach(m => { const u = m.userData; const k = easeOut(span(t, T.tiny + u.o * 1.6, T.tiny + 0.9 + u.o * 1.6)); const edge = V(u.side * -xl(u.y) * 0.95 * -1 * -1, u.y, u.z);
    edge.x = u.side * (-xl(u.y)) - u.side * 0.03 - u.side * 0.12 * smooth(span(t, T.stick, T.plug)) * (u.o > 0.5 ? 1 : 0.4);
    m.position.copy(V(u.x0, u.y - 0.4, u.z).lerp(edge, k)); m.rotation.set(t * 2 * (1 - k) + u.o * 5, u.o * 9, 0); m.visible = k > 0.001 && t < T.newskin; });
  // ---- fibrin threads ----
  fibM.opacity = smooth(span(t, T.release, T.threads)) * (1 - smooth(span(t, T.builder, T.collagen))); fibs.forEach(f => { f.visible = fibM.opacity > 0.01 && span(t, T.release + f.userData.o * 1.2, T.release + f.userData.o * 1.2 + 0.2) > 0; });
  // ---- scab: darkens, then lifts off ----
  const scabK = smooth(span(t, T.clot - 0.2, T.scab)); scabM.opacity = scabK; scabG.visible = scabK > 0.01 && t < T.falls + 1.0;
  scabM.color.set('#9a1e22').lerp(new THREE.Color('#4a1a12'), smooth(span(t, T.dries, T.scab + 0.5)));
  const off = smooth(span(t, T.falls - 0.2, T.falls + 0.6)); scabG.position.set(off * 1.6, off * 1.2, off * 0.8); scabG.rotation.z = -off * 0.6;
  // ---- germs + white blood cells; inflammation glow ----
  const wk = smooth(span(t, T.under - 0.3, T.under + 0.4)) * (1 - smooth(span(t, T.builder - 0.3, T.builder + 0.2)));
  wbcs.forEach((g, i) => { g.visible = wk > 0.01; const seq = germs.filter((_, j) => j % 3 === i); const tt = Math.max(0, Math.min(seq.length - 1, Math.floor((t - (T.germs - 0.9)) / 0.9))); const fr = Math.max(0, (t - (T.germs - 0.9)) / 0.9 - tt); const prv = seq[Math.max(0, tt - 1)].userData.p; const tgt = tt > 0 ? prv.clone().lerp(seq[tt].userData.p, ease(Math.min(1, fr * 2))) : seq[0].userData.p;
    const p0 = V((i - 1) * 1.5, VY - 0.05, 0.15); const into = ease(span(t, T.under + i * 0.3, T.germs - 0.6)); const path = p0.clone().lerp(V(tgt.x, tgt.y, 0.15), into); const wob = 0.03 * Math.sin(t * 5 + i);
    g.position.copy(path).add(V(wob, 0, 0)); g.scale.set(1 + 0.08 * Math.sin(t * 7 + i), 1 - 0.08 * Math.sin(t * 7 + i), 1); });
  germs.forEach((m, i) => { const on = t > T.dries - 0.3 && t < T.builder; const eatT = T.germs - 0.6 + i * 0.3;
    const gone = smooth(span(t, eatT, eatT + 0.3));
    m.visible = on && gone < 0.99; m.scale.setScalar(Math.max(0.01, (1 - gone) * smooth(span(t, T.dries - 0.3, T.dries + 0.2)))); m.position.copy(m.userData.p).add(V(0.02 * Math.sin(t * 4 + i), 0.02 * Math.cos(t * 3 + i), 0)); });
  const infl = smooth(span(t, T.red - 0.4, T.red + 0.2)) * (1 - smooth(span(t, T.builder, T.builder + 0.8))); derM.emissiveIntensity = infl * 0.5;
  layers.forEach(l => l.scale.set(1, 1 + 0.05 * infl, 1 + 0.05 * infl));
  // ---- collagen ropes + new vessels ----
  ropes.forEach(r => { r.visible = colLevel > r.userData.y - 0.02 && t > T.collagen - 0.4; });
  sprouts.forEach((s, i) => { const k = smooth(span(t, T.vessels - 0.6 + i * 0.15, T.vessels + 0.8 + i * 0.15)); s.visible = k > 0.01 && t < T.scar - 0.2; s.geometry.setDrawRange(0, Math.floor(s.userData.n * k / 3) * 3); });
  // ---- new skin crawls in ----
  const sk2 = smooth(span(t, T.newskin - 0.1, T.meet + 0.1));
  tongues.forEach(m => { m.visible = sk2 > 0.01; m.scale.x = Math.max(0.001, sk2 * NW * 1.01); m.position.x = m.userData.s * NW; });
  // ---- strength bar ----
  const bk = smooth(span(t, T.scar - 0.2, T.scar + 0.2)) * (1 - smooth(span(t, IN1 - 0.3, IN1))); barSpr.visible = inside && bk > 0.01; drawBar(easeOut(span(t, T.scar, T.eighty + 0.3)), bk);

  // ---- camera / post ----
  const cs = cam(t); camera.updateMatrixWorld();
  if (inside) aimShadow([W0.x, W0.y - 0.6, 0], 3); else aimShadow([TIP.x, TIP.y, TIP.z], 0.35);
  setFocus(cs.dist, inside ? 0 : 0.00035); setVignette(inside ? 0.55 : 0.2); if (post.bloom) post.bloom.enabled = !inside; if (post.ao) post.ao.enabled = !(inside && bk > 0.01);
  const vis = (a, b, f = 0.25) => span(t, a, a + f) * (1 - span(t, b - f, b));
  showLabel('cut', TIP, [220, -260], vis(T.slice + 0.2, IN0 - 0.1));
  showLabel('plat', Wp(-0.55, -0.6, 0.1), [-240, -340], vis(T.plat - 0.1, T.plug - 0.1));
  showLabel('plug', Wp(0, -0.5, 0.1), [220, 340], vis(T.plug - 0.1, T.release));
  showLabel('fib', Wp(0.1, -0.45, 0.12), [220, -340], vis(T.threads - 0.2, T.dries));
  showLabel('scab', Wp(0.3, 0.12, 0), [200, -300], vis(T.scab - 0.2, T.under + 0.2));
  showLabel('wbc', wbcs[0].position.clone().add(W0), [-230, 330], vis(T.under + 0.4, T.red));
  showLabel('germ', germs[1].userData.p.clone().add(W0), [230, -300], vis(T.dries, T.germs + 0.2));
  showLabel('col', Wp(0, -0.9, 0.1), [-220, 330], vis(T.collagen - 0.2, T.vessels - 0.2));
  showLabel('ves', Wp(0.15, -0.65, 0.1), [220, 330], vis(T.vessels - 0.2, T.newskin - 0.3));
  showLabel('skin', Wp(-0.35, -0.12, 0.05), [-220, -330], vis(T.crawl ?? T.newskin + 0.6, T.falls + 0.2));
  showLabel('scar', Wp(0, -0.1, 0), [0, -360], vis(T.scar - 0.2, IN1 - 0.2));
  showLabel('site', TIP.clone().add(V(0, 0.012, 0)), [-200, -300], vis(T.ripping + 0.4, T.end + 1));
};
run(update);
