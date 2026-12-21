// BATCH 2 · 9 (EVOLUTION): How a gas lamp became Sydney's smart traffic lights.
// One sunny intersection, re-dressed per level: 1868 gas semaphore (explodes) -> 1914 electric red/green (no warning)
// -> 1920 Detroit tower with amber -> fixed timer (blind) -> 1960s inductive loop in the road (x-ray) -> 1970s SCATS city network -> the world.
import * as THREE from 'three';
import { TL, scene, camera, canvasTex, rnd, mat, label, showLabel, run, cue, span, ease, easeOut, smooth, lerp, usePost, setFocus, setVignette, post, aimShadow } from '../base.js';
import { makeEvo } from '../evo.js';
import { V, box, cyl, rbox, TX, clouds, ground, camPath, hatchback, gumTree, bush } from '../kit.js';
import { LAND } from '../geo_land.js';
import { makeSmoke, drift } from '../fx.js';
usePost({ ao: true, aoRadius: 0.25, bloom: 0.35, bloomThreshold: 1.6, dof: true });

// ---------------- street: main road along x, cross road along z, intersections at x=0 and x=30 ----------------
ground(); clouds();
const roadM = mat({ map: TX.asphalt([60, 1.2]), roughness: 0.95 }), roadZM = mat({ map: TX.asphalt([1.2, 30]), roughness: 0.95 });
const roadX = new THREE.Mesh(new THREE.PlaneGeometry(300, 7), roadM); roadX.rotation.x = -Math.PI / 2; roadX.position.set(0, 0.012, 0); roadX.receiveShadow = true; scene.add(roadX);
for (const ix of [0, 30]) { const r = new THREE.Mesh(new THREE.PlaneGeometry(7, 150), roadZM); r.rotation.x = -Math.PI / 2; r.position.set(ix, 0.014, 0); r.receiveShadow = true; scene.add(r); }
const paintM = mat({ color: '#f2efe6', roughness: 0.7 });
for (let x = -140; x < 140; x += 3) if (Math.abs(x) > 5 && Math.abs(x - 30) > 5) box(1.6, 0.005, 0.12, paintM, x, 0.016, 0).receiveShadow = true;
for (const ix of [0, 30]) { box(0.35, 0.005, 3.3, paintM, ix - 4.2, 0.017, -1.75); box(0.35, 0.005, 3.3, paintM, ix + 4.2, 0.017, 1.75); }
const kerbM = mat({ color: '#c9c4ba', roughness: 0.85 }), pathM = mat({ map: TX.concrete([40, 1], 1), roughness: 0.9 });
for (const s of [1, -1]) for (const [a, b] of [[-150, -3.5], [3.5, 26.5], [33.5, 150]]) { const w = b - a, cx = (a + b) / 2;
  box(w, 0.15, 0.3, kerbM, cx, 0.075, s * 3.65); box(w, 0.06, 2.4, pathM, cx, 0.03, s * 5.0); }
// corner buildings (brick terraces) and street trees
const brickM = mat({ map: TX.brick([3, 2]), roughness: 0.85 }), winM = mat({ color: '#25343f', roughness: 0.05, metalness: 0.9, envMapIntensity: 1.4 }), trimM = mat({ color: '#efe9dd', roughness: 0.6 });
function block(x, z, w, d, h) { const g = box(w, h, d, brickM, x, h / 2, z); g.castShadow = true; g.receiveShadow = true;
  const face = z > 0 ? z - d / 2 - 0.02 : z + d / 2 + 0.02;
  for (let fx = x - w / 2 + 1.2; fx < x + w / 2 - 0.8; fx += 2.2) for (let fy = 1.6; fy < h - 0.8; fy += 2.6) { box(1.1, 1.5, 0.06, winM, fx, fy, face); box(1.3, 0.12, 0.12, trimM, fx, fy - 0.8, face); }
  box(w + 0.2, 0.3, d + 0.2, trimM, x, h, z); }
for (const s of [1, -1]) { block(-12, s * 16, 14, 8, 9); block(15, s * 16, 18, 8, 7.5); block(44, s * 16, 18, 8, 10); }
for (const [x, z] of [[-20, 5.4], [-28, 5.6], [10, 5.5], [21, -5.5], [-16, -5.6], [40, 5.5]]) gumTree(x, z, 0.8);
// ground-floor shopfronts with striped awnings + painted signs, forecourt paving between footpath and shops
const SHOPS = ['BAKERY', 'NEWSAGENCY', 'HARDWARE', 'CHEMIST', 'TAILOR', 'GROCER', 'CAFE', 'BUTCHER', 'BOOKS', 'FLORIST', 'BANK', 'POST OFFICE'];
const awnT = (a, b) => canvasTex(256, 64, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? a : b; c.fillRect(i * 32, 0, 32, h); } c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(0, h - 8, w, 8); }, [2, 1]);
const AWN = [['#c8322b', '#f4efe2'], ['#2f6b4f', '#f4efe2'], ['#1f4f8a', '#f4efe2'], ['#e0a020', '#f7f2e4']].map(([a, b]) => mat({ map: awnT(a, b), roughness: 0.85, side: THREE.DoubleSide }));
const glowM = ['#ffe3b0', '#ffd7a0', '#e8f0ff', '#ffe9c8'].map(c => mat({ color: '#2a2622', emissive: c, emissiveIntensity: 0.55, roughness: 0.1, metalness: 0.2 }));
const frameM = mat({ color: '#3b3430', roughness: 0.6 }), shelfM = mat({ color: '#8a5a3a', roughness: 0.8 });
let shopN = 0;
for (const s of [1, -1]) for (const [bx, bw] of [[-12, 14], [15, 18], [44, 18]]) {
  const face = s * 12 - s * 0.02; box(bw, 0.06, 5.8, pathM, bx, 0.02, s * 9.1).receiveShadow = true;
  for (let x = bx - bw / 2 + 2.2; x < bx + bw / 2 - 1.5; x += 4.3) { const k = shopN++;
    box(3.4, 2.2, 0.08, glowM[k % 4], x, 1.25, face); box(3.6, 0.12, 0.2, frameM, x, 2.38, face); box(0.1, 2.3, 0.16, frameM, x - 1.75, 1.2, face); box(0.1, 2.3, 0.16, frameM, x + 1.75, 1.2, face);
    box(0.9, 2.1, 0.1, frameM, x + 1.1, 1.05, face - s * 0.02); for (let sh = 0; sh < 3; sh++) box(1.9, 0.05, 0.3, shelfM, x - 0.5, 0.6 + sh * 0.55, face + s * 0.2);
    for (let it = 0; it < 7; it++) box(0.16, 0.2 + rnd() * 0.15, 0.14, mat({ color: ['#c8322b', '#e0a020', '#3a8f5a', '#2f6fd0', '#f2efe6'][(rnd() * 5) | 0], roughness: 0.7 }), x - 1.3 + it * 0.27, 0.73 + ((it * 3 + k) % 3) * 0.55, face + s * 0.2);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.55), mat({ map: TX.text(SHOPS[k % SHOPS.length], { w: 1024, h: 160, bg: ['#1f2a44', '#f4efe2', '#2f3b2f', '#6b1f1a'][k % 4], fg: k % 4 === 1 ? '#20262c' : '#f4e6c0', font: '800 96px Montserrat, sans-serif' }), roughness: 0.6 }));
    sign.position.set(x, 2.78, face - s * 0.05); sign.rotation.y = s > 0 ? Math.PI : 0; scene.add(sign);
    const aw = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 1.3), AWN[k % 4]); aw.position.set(x, 2.2, face - s * 0.6); aw.rotation.set(s * (-Math.PI / 2 + 0.55), 0, 0); aw.castShadow = true; scene.add(aw);
    const val = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 0.22), AWN[k % 4]); val.position.set(x, 1.86, face - s * 1.15); val.rotation.y = s > 0 ? Math.PI : 0; scene.add(val); } }
// street lamps + bins + bollards along both footpaths
const poleM = mat({ color: '#3f4a44', roughness: 0.5, metalness: 0.4 }), lampGM = mat({ color: '#fff4dc', emissive: '#ffd99a', emissiveIntensity: 0.4, roughness: 0.2 });
for (const s of [1, -1]) for (let x = -44; x < 60; x += 11) { if (Math.abs(x) < 6 || Math.abs(x - 30) < 6) continue;
  const g = new THREE.Group(); g.position.set(x + (s > 0 ? 3 : 0), 0, s * 4.15); scene.add(g);
  cyl(0.2, 0.24, 0.3, poleM, 0, 0.15, 0, g); cyl(0.06, 0.08, 3.6, poleM, 0, 1.9, 0, g); const arm = cyl(0.035, 0.035, 0.9, poleM, 0, 3.65, -s * 0.4, g); arm.rotation.x = Math.PI / 2;
  cyl(0.22, 0.12, 0.2, poleM, 0, 3.6, -s * 0.85, g); const gl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), lampGM); gl.position.set(0, 3.45, -s * 0.85); g.add(gl);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  if ((x / 11 | 0) % 2 === 0) { const b = cyl(0.25, 0.22, 0.75, mat({ color: '#2f5b3a', roughness: 0.6 }), x + 1.6, 0.4, s * 5.9); b.castShadow = true; cyl(0.27, 0.27, 0.06, mat({ color: '#e0a020' }), x + 1.6, 0.8, s * 5.9); } }
// pedestrians strolling on the footpaths (stateless loop)
function walker(top, legs, hat) { const g = new THREE.Group(); const legsG = [];
  for (const sd of [1, -1]) { const l = new THREE.Group(); l.position.set(0, 0.85, sd * 0.09); g.add(l); cyl(0.065, 0.055, 0.82, legs, 0, -0.41, 0, l); box(0.22, 0.08, 0.1, mat({ color: '#2a2422' }), 0.05, -0.83, 0, l); legsG.push(l); }
  rbox(0.26, 0.62, 0.4, 0.09, top, 0, 1.16, 0, g); const hd = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), mat({ color: ['#e0b090', '#c68a62', '#8a5a3c', '#f0c8a8'][(rnd() * 4) | 0], roughness: 0.6 })); hd.position.y = 1.62; g.add(hd);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mat({ color: ['#2a1d14', '#6b4a2a', '#1a1a1a', '#b08850'][(rnd() * 4) | 0], roughness: 0.8 })); hair.position.y = 1.64; hair.rotation.z = 0.3; g.add(hair);
  if (hat) { cyl(0.17, 0.17, 0.02, hat, 0, 1.73, 0, g); cyl(0.11, 0.12, 0.12, hat, 0, 1.8, 0, g); }
  const armsG = []; for (const sd of [1, -1]) { const a = new THREE.Group(); a.position.set(0, 1.42, sd * 0.24); g.add(a); cyl(0.05, 0.045, 0.6, top, 0, -0.3, 0, a); armsG.push(a); }
  g.userData = { legsG, armsG }; g.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(g); return g; }
const TOPS = ['#c8322b', '#2f6fd0', '#e8e4dc', '#3a8f5a', '#e0a020', '#6b4a8a', '#d06a8a', '#2a3540'].map(c => mat({ color: c, roughness: 0.8 }));
const LEGS = ['#1f2a44', '#3a3a3a', '#6b5a48', '#2a3540'].map(c => mat({ color: c, roughness: 0.85 }));
const hatM = mat({ color: '#2a2622', roughness: 0.7 });
const peds = Array.from({ length: 16 }, (_, i) => { const w = walker(TOPS[i % 8], LEGS[i % 4], i % 3 === 0 ? hatM : null); w.userData.x0 = -30 + rnd() * 70; w.userData.v = (i % 2 ? 1 : -1) * (1.0 + rnd() * 0.4); w.userData.z = (i % 4 < 2 ? 1 : -1) * (4.6 + rnd() * 1.0); w.userData.ph = rnd() * 6; return w; });
// 1910s-20s motor car for the early levels
function vintage(color = '#1c1d20') { const g = new THREE.Group(); const body = mat({ color, roughness: 0.3, metalness: 0.3 }), blk = mat({ color: '#141414', roughness: 0.6 }), br = mat({ color: '#d7b05a', metalness: 0.9, roughness: 0.3, envMapIntensity: 0.6 });
  box(3.2, 0.14, 1.3, blk, 0, 0.55, 0, g); rbox(1.0, 0.55, 0.9, 0.08, body, 1.2, 0.9, 0, g); box(0.08, 0.6, 0.95, br, 1.73, 0.92, 0, g);
  rbox(1.7, 0.6, 1.4, 0.08, body, -0.3, 0.95, 0, g); rbox(0.5, 0.55, 1.3, 0.12, mat({ color: '#6b3a22', roughness: 0.8 }), -0.6, 1.3, 0, g);
  box(1.9, 0.06, 1.5, blk, -0.35, 2.1, 0, g); for (const [x, z] of [[0.5, 0.7], [0.5, -0.7], [-1.15, 0.7], [-1.15, -0.7]]) cyl(0.025, 0.025, 0.9, blk, x, 1.65, z, g);
  const ws = box(0.03, 0.55, 1.3, mat({ color: '#a8c4d8', roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.45 }), 0.55, 1.5, 0, g);
  for (const z of [0.72, -0.72]) { box(2.4, 0.05, 0.25, blk, -0.1, 0.48, z, g); const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.18, 16), br); hl.rotation.z = Math.PI / 2; hl.position.set(1.8, 1.2, z * 0.62); g.add(hl);
    const fend = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 6, 20, Math.PI), blk); fend.position.set(1.05, 0.48, z); g.add(fend); const fr = fend.clone(); fr.position.x = -1.15; g.add(fr); }
  const wheels = []; const tyreM = mat({ color: '#1a1a1a', roughness: 0.9 }), spokeM = mat({ color: '#e8dcc0', roughness: 0.5 });
  for (const x of [1.05, -1.15]) for (const z of [0.72, -0.72]) { const wg = new THREE.Group(); wg.position.set(x, 0.42, z); wg.rotation.x = Math.PI / 2; g.add(wg); wheels.push(wg);
    const ty = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.06, 10, 28), tyreM); ty.rotation.x = Math.PI / 2; wg.add(ty);
    for (let k = 0; k < 10; k++) { const sp = cyl(0.015, 0.015, 0.66, spokeM, 0, 0, 0, wg); sp.rotation.set(Math.PI / 2, 0, 0); sp.rotation.z = 0; sp.rotation.y = 0; sp.rotateOnWorldAxis(V(0, 1, 0), 0); sp.rotation.set(0, k * Math.PI / 10, Math.PI / 2); }
    cyl(0.07, 0.07, 0.12, br, 0, 0, 0, wg); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(g); return { group: g, wheels }; }
const vint = vintage('#1c1d20');
const exhaust = makeSmoke(24, { colors: ['#9a9a96', '#b4b2aa'] });

// ---------------- people ----------------
const navy = mat({ color: '#1f2a44', roughness: 0.8 }), skin = mat({ color: '#e0b090', roughness: 0.6 }), brass = mat({ color: '#d7b05a', metalness: 1, roughness: 0.3 });
function officer(helmet = 'london') { const g = new THREE.Group();
  for (const s of [1, -1]) cyl(0.08, 0.07, 0.85, navy, 0, 0.43, s * 0.1, g);
  rbox(0.32, 0.7, 0.42, 0.1, navy, 0, 1.18, 0, g); for (let i = 0; i < 4; i++) cyl(0.015, 0.015, 0.01, brass, 0.165, 0.95 + i * 0.14, 0, g).rotation.z = Math.PI / 2;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 16), skin); head.position.y = 1.68; g.add(head);
  if (helmet === 'london') { cyl(0.13, 0.15, 0.22, navy, 0, 1.86, 0, g); const top = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), navy); top.position.y = 1.97; g.add(top); cyl(0.03, 0.03, 0.06, brass, 0, 2.1, 0, g); }
  else { cyl(0.16, 0.16, 0.05, navy, 0.03, 1.8, 0, g); cyl(0.13, 0.13, 0.12, navy, 0, 1.86, 0, g); box(0.1, 0.02, 0.24, mat({ color: '#111' }), 0.15, 1.78, 0, g); }
  const arms = []; for (const s of [1, -1]) { const a = new THREE.Group(); a.position.set(0, 1.46, s * 0.26); g.add(a); cyl(0.06, 0.05, 0.62, navy, 0, -0.3, 0, a); const h = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), skin); h.position.y = -0.64; a.add(h); arms.push(a); }
  g.userData.arms = arms; g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }

// ---------------- signals per level ----------------
const SIG = V(-4.6, 0, -4.4);                         // corner the car stops at
const lampMat = (c) => new THREE.MeshStandardMaterial({ color: '#222', emissive: c, emissiveIntensity: 0, roughness: 0.3 });
const blackM = mat({ color: '#1d1f22', roughness: 0.5, metalness: 0.3 }), greenPaint = mat({ color: '#2f5b3a', roughness: 0.6, metalness: 0.2 });
// L1: gas semaphore with arms + lantern, worked by a lever
const L1 = new THREE.Group(); L1.position.copy(SIG); scene.add(L1);
cyl(0.14, 0.2, 6.0, greenPaint, 0, 3.0, 0, L1); cyl(0.35, 0.4, 0.4, greenPaint, 0, 0.2, 0, L1);
const armsL1 = [1, -1].map(s => { const p = new THREE.Group(); p.position.set(0.15, 5.4, 0); p.rotation.y = s > 0 ? 0 : Math.PI; L1.add(p); const a = box(0.06, 0.22, 1.5, mat({ color: '#c8322b', roughness: 0.5 }), 0, 0, 0.75, p); box(0.07, 0.04, 1.5, mat({ color: '#f2efe6' }), 0, 0, 0.75, p); return p; });
const lantern = new THREE.Group(); lantern.position.set(0, 6.25, 0); L1.add(lantern);
rbox(0.5, 0.5, 0.5, 0.05, greenPaint, 0, 0, 0, lantern); const lanTop = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.35, 4), greenPaint); lanTop.position.y = 0.42; lanTop.rotation.y = Math.PI / 4; lantern.add(lanTop);
const gasR = lampMat('#ff3b2b'), gasG = lampMat('#47ff7a');
const gasLamp = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), gasR); gasLamp.position.set(0.22, 0, 0); lantern.add(gasLamp);
const lever = new THREE.Group(); lever.position.set(0.3, 1.0, 0.35); L1.add(lever); cyl(0.03, 0.03, 0.8, blackM, 0, 0.4, 0, lever); cyl(0.05, 0.05, 0.12, brass, 0, 0.8, 0, lever);
const cop1 = officer('london'); cop1.position.set(SIG.x + 0.9, 0, SIG.z + 0.5); cop1.rotation.y = -2.4; scene.add(cop1);
// explosion: fireball, smoke, debris
const fireM = new THREE.MeshBasicMaterial({ color: '#ffb040', transparent: true, opacity: 0, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending });
const fire = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), fireM); fire.position.copy(SIG).add(V(0, 6.25, 0)); scene.add(fire);
const smokeM = new THREE.MeshStandardMaterial({ color: '#6b6b6b', transparent: true, opacity: 0, roughness: 1, depthWrite: false });
const smoke = Array.from({ length: 10 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5 + rnd() * 0.4, 14, 10), smokeM); m.userData.d = V(rnd() - 0.5, 0.6 + rnd(), rnd() - 0.5); m.position.copy(fire.position); scene.add(m); return m; });
const debris = Array.from({ length: 14 }, () => { const m = box(0.12, 0.05, 0.12, greenPaint, 0, 0, 0); m.userData.v = V((rnd() - 0.5) * 6, 3 + rnd() * 4, (rnd() - 0.2) * 6); m.userData.r = V(rnd() * 9, rnd() * 9, rnd() * 9); return m; });
const leak = Array.from({ length: 6 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: '#d8f0c8', transparent: true, opacity: 0, depthWrite: false })); m.userData.i = i; scene.add(m); return m; });
// L2: Cleveland electric red/green box on a post
const L2 = new THREE.Group(); L2.position.copy(SIG); scene.add(L2);
cyl(0.1, 0.12, 3.6, blackM, 0, 1.8, 0, L2); rbox(0.5, 1.05, 0.45, 0.06, mat({ color: '#2b2e33', roughness: 0.5 }), 0, 3.9, 0, L2);
const elR = lampMat('#ff3b2b'), elG = lampMat('#47ff7a');
[[elR, 4.15], [elG, 3.65]].forEach(([m, y]) => { const d = cyl(0.17, 0.17, 0.06, m, 0.23, y, 0, L2); d.rotation.z = Math.PI / 2; const h = cyl(0.2, 0.2, 0.18, blackM, 0.3, y + 0.12, 0, L2); h.scale.set(1, 1, 1); h.rotation.z = Math.PI / 2; h.scale.set(1, 1, 0.6); });
// L3: Detroit four-way tower in the middle of the intersection, officer in the booth
const L3 = new THREE.Group(); L3.position.set(0, 0, 0); scene.add(L3);
cyl(0.5, 0.65, 0.35, mat({ color: '#c9c4ba' }), 0, 0.17, 0, L3); cyl(0.22, 0.26, 3.4, greenPaint, 0, 1.9, 0, L3);
rbox(1.1, 1.55, 1.1, 0.08, mat({ color: '#2b2e33', roughness: 0.5 }), 0, 4.25, 0, L3);
const towR = lampMat('#ff3b2b'), towA = lampMat('#ffb21f'), towG = lampMat('#47ff7a');
for (let f = 0; f < 4; f++) { const a = f * Math.PI / 2; [[towR, 4.7], [towA, 4.25], [towG, 3.8]].forEach(([m, y]) => { const d = cyl(0.16, 0.16, 0.05, m, Math.cos(a) * 0.57, y, Math.sin(a) * 0.57, L3); d.rotation.set(0, -a, Math.PI / 2); }); }
rbox(1.6, 0.12, 1.6, 0.04, greenPaint, 0, 5.1, 0, L3); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; cyl(0.03, 0.03, 2.0, greenPaint, Math.cos(a) * 0.72, 6.1, Math.sin(a) * 0.72, L3); }
const umb = new THREE.Mesh(new THREE.ConeGeometry(1.2, 0.45, 8), mat({ color: '#e9e3d3', roughness: 0.7 })); umb.position.y = 7.3; L3.add(umb);
const cop3 = officer('detroit'); cop3.scale.setScalar(0.9); cop3.position.set(0, 5.16, 0); cop3.rotation.y = -0.6; L3.add(cop3);
// L4-L5: modern three-aspect signal (+ timer dial in L4); also at the second intersection
function modern(p) { const g = new THREE.Group(); g.position.copy(p); scene.add(g); cyl(0.09, 0.11, 3.2, mat({ color: '#a8adb3', metalness: 0.6, roughness: 0.4 }), 0, 1.6, 0, g);
  rbox(0.42, 1.25, 0.36, 0.06, mat({ color: '#1f2226', roughness: 0.5 }), 0, 3.55, 0, g); const ms = [lampMat('#ff3b2b'), lampMat('#ffb21f'), lampMat('#47ff7a')];
  ms.forEach((m, i) => { const d = cyl(0.14, 0.14, 0.04, m, 0.19, 3.95 - i * 0.4, 0, g); d.rotation.z = Math.PI / 2; const v = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.2, 20, 1, true, 0, Math.PI), blackM); v.position.set(0.3, 4.05 - i * 0.4, 0); v.rotation.set(0, 0, Math.PI / 2); g.add(v); });
  g.userData.ms = ms; g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }
const L4 = modern(SIG), L4b = modern(SIG.clone().add(V(30, 0, 0)));
const setLights = (ms, r, a, g) => { ms[0].emissiveIntensity = r * 3; ms[1].emissiveIntensity = a * 3; ms[2].emissiveIntensity = g * 3; };
const dialTex = canvasTex(256, 256, () => {}); const dialC = dialTex.image;
function drawDial(f) { const c = dialC.getContext('2d'); c.fillStyle = '#0c0d0f'; c.fillRect(0, 0, 256, 256);
  c.strokeStyle = '#2a2d31'; c.lineWidth = 20; c.beginPath(); c.arc(128, 128, 96, 0, 7); c.stroke();
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r0 = i % 5 ? 108 : 100; c.strokeStyle = i % 5 ? '#55595e' : '#c9ced3'; c.lineWidth = i % 5 ? 2 : 4; c.beginPath(); c.moveTo(128 + Math.sin(a) * r0, 128 - Math.cos(a) * r0); c.lineTo(128 + Math.sin(a) * 118, 128 - Math.cos(a) * 118); c.stroke(); }
  c.strokeStyle = '#ff3b2b'; c.lineWidth = 20; c.lineCap = 'butt'; c.beginPath(); c.arc(128, 128, 96, -Math.PI / 2 + f * Math.PI * 2, Math.PI * 1.5); c.stroke();
  c.fillStyle = '#ff5a40'; c.font = '900 84px Montserrat, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(Math.ceil((1 - f) * 30)), 128, 132);
  c.strokeStyle = '#ffffff'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(128 + Math.sin(f * Math.PI * 2) * 62, 128 - Math.cos(f * Math.PI * 2) * 62); c.lineTo(128 + Math.sin(f * Math.PI * 2) * 112, 128 - Math.cos(f * Math.PI * 2) * 112); c.stroke(); dialTex.needsUpdate = true; }
// physical countdown timer mounted on the pole: housing, hood, emissive face (opaque, AO-safe)
const dial = new THREE.Group(); dial.position.copy(SIG).add(V(0.0, 2.35, 0)); dial.rotation.y = -0.86; scene.add(dial);
{ const hM = mat({ color: '#1f2226', roughness: 0.45, metalness: 0.3 });
  rbox(0.62, 0.62, 0.2, 0.05, hM, 0, 0, 0.2, dial); box(0.08, 0.12, 0.16, hM, 0, 0, 0.06, dial);
  const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.14, 28, 1, true, -Math.PI / 2, Math.PI), hM); hood.material.side = THREE.DoubleSide; hood.rotation.x = Math.PI / 2; hood.position.set(0, 0.02, 0.36); dial.add(hood);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.27, 48), new THREE.MeshStandardMaterial({ color: '#111', emissive: '#ffffff', emissiveMap: dialTex, emissiveIntensity: 1.6, map: dialTex, roughness: 0.3 })); face.position.z = 0.305; dial.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.015, 8, 48), mat({ color: '#a8adb3', metalness: 0.7, roughness: 0.3, envMapIntensity: 0.5 })); rim.position.z = 0.305; dial.add(rim);
  const btn = new THREE.Group(); btn.position.set(0.04, -1.2, 0.12); dial.add(btn); rbox(0.16, 0.26, 0.1, 0.03, mat({ color: '#e0a020', roughness: 0.5 }), 0, 0, 0, btn);
  const bb = cyl(0.04, 0.04, 0.03, mat({ color: '#c9ced3', metalness: 0.7, roughness: 0.3 }), 0, -0.04, 0.05, btn); bb.rotation.x = Math.PI / 2; }
// L5: x-ray loop in the road, field lines above it
const LOOP = V(-6.5, 0, -1.75);
const loopM = new THREE.MeshBasicMaterial({ color: '#FFA51F', toneMapped: false, transparent: true, opacity: 0 });
const loopTube = (() => { const pts = [V(-1.3, 0, -1), V(1.3, 0, -1), V(1.3, 0, 1), V(-1.3, 0, 1)]; const c = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.05);
  const m = new THREE.Mesh(new THREE.TubeGeometry(c, 80, 0.05, 8, true), loopM); m.position.copy(LOOP).add(V(0, 0.03, 0)); scene.add(m); return m; })();
const slotM = new THREE.MeshBasicMaterial({ color: '#0e0f11', transparent: true, opacity: 0, depthWrite: false });
const slot = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 2.3), slotM); slot.rotation.x = -Math.PI / 2; slot.position.copy(LOOP).add(V(0, 0.02, 0)); scene.add(slot);
const fieldM = new THREE.MeshBasicMaterial({ color: '#5ab4ff', toneMapped: false, transparent: true, opacity: 0, depthWrite: false });
const fields = Array.from({ length: 5 }, (_, i) => { const r = 0.5 + i * 0.28; const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.025, 8, 64, Math.PI), fieldM);
  m.position.copy(LOOP).add(V(0, 0.02, 0)); m.userData.r = r; scene.add(m); return m; });
// cars
const carA = hatchback('#2f6fd0', { plate: 'SIG·001' }); scene.add(carA.group);
const queueCars = ['#c8322b', '#e8e4dc', '#3a8f5a', '#e0a020'].map((c, i) => { const h = hatchback(c, { plate: 'Q·' + i }); scene.add(h.group); return h; });
const carFade = (h, v) => { h.group.visible = v; };

// ---------------- SCATS map world + globe ----------------
const MW = V(0, 60, -120);
const MG = new THREE.Group(); MG.position.copy(MW); scene.add(MG);
MG.add(new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ color: '#0f1a24', side: THREE.BackSide, toneMapped: false })));
const mapBase = new THREE.Mesh(new THREE.PlaneGeometry(14, 22), new THREE.MeshBasicMaterial({ color: '#16242f', toneMapped: false })); mapBase.position.z = -0.05; MG.add(mapBase);
const NX = 5, NY = 8, GX = 2.4, GY = 2.5; const nodes = [];
const roadLM = new THREE.MeshBasicMaterial({ color: '#33485a', toneMapped: false });
for (let i = 0; i < NX; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.14, GY * (NY - 1) + 1.2), roadLM); m.position.set((i - (NX - 1) / 2) * GX, 0, -0.03); MG.add(m); }
for (let j = 0; j < NY; j++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(GX * (NX - 1) + 1.2, 0.14), roadLM); m.position.set(0, (j - (NY - 1) / 2) * GY, -0.03); MG.add(m); }
// harbour + bridge hint (top of map)
const harbour = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.4), new THREE.MeshBasicMaterial({ color: '#1d3f5e', toneMapped: false })); harbour.position.set(0, 10.4, -0.04); MG.add(harbour);
const CPU = V(0, 0, 0.35);
const cpu = rbox(1.3, 1.0, 0.5, 0.08, mat({ color: '#2b3540', emissive: '#FFA51F', emissiveIntensity: 0.25, roughness: 0.4 }), CPU.x, CPU.y, CPU.z, MG);
const linkM = new THREE.LineBasicMaterial({ color: '#FFA51F', transparent: true, opacity: 0, toneMapped: false });
for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { const p = V((i - (NX - 1) / 2) * GX, (j - (NY - 1) / 2) * GY, 0.05);
  const nm = new THREE.MeshBasicMaterial({ color: '#47ff7a', toneMapped: false }); const n = new THREE.Mesh(new THREE.CircleGeometry(0.2, 20), nm); n.position.copy(p); MG.add(n);
  const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints([p, CPU]), linkM); MG.add(ln); nodes.push({ n, nm, p, d: p.length(), ph: rnd() }); }
const dotM = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
const dots = Array.from({ length: 70 }, () => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.07, 10), dotM); m.userData = { lane: (rnd() * (NX + NY)) | 0, o: rnd(), v: 0.6 + rnd() * 0.8 }; MG.add(m); return m; });
const bldM = [new THREE.MeshStandardMaterial({ color: '#2a3c4e', roughness: 0.7, emissive: '#0d1a26' }), new THREE.MeshStandardMaterial({ color: '#33495e', roughness: 0.7, emissive: '#101e2b' })];
for (let i = 0; i < NX - 1; i++) for (let j = 0; j < NY - 1; j++) { const cx0 = (i - (NX - 1) / 2 + 0.5) * GX, cy0 = (j - (NY - 1) / 2 + 0.5) * GY;
  for (let k = 0; k < 4; k++) { const bw = 0.5 + rnd() * 0.4, bh = 0.5 + rnd() * 0.5, bz = 0.1 + rnd() * 0.5; const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bz), bldM[k % 2]);
    b.position.set(cx0 + ((k % 2) - 0.5) * 1.0, cy0 + ((k >> 1) - 0.5) * 1.05, bz / 2 - 0.02); MG.add(b); } }
const pulseM = new THREE.MeshBasicMaterial({ color: '#ffd37a', toneMapped: false });
const pulses = Array.from({ length: 60 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), pulseM); m.userData = { n: (rnd() * NX * NY) | 0, o: rnd(), up: i % 2 }; MG.add(m); return m; });
const countTex = canvasTex(512, 128, () => {}); const countSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: countTex, transparent: true, depthTest: false, toneMapped: false })); countSpr.scale.set(4, 1, 1); MG.add(countSpr); countSpr.renderOrder = 9;
// globe
const GW = MW.clone().add(V(0, 0, 0));
const globe = new THREE.Group(); globe.position.copy(GW); scene.add(globe);
const gTex = canvasTex(2048, 1024, (c, w, h) => { c.fillStyle = '#163552'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(120,170,220,0.25)'; c.lineWidth = 2;
  for (let i = 1; i < 12; i++) { c.beginPath(); c.moveTo(0, i * h / 12); c.lineTo(w, i * h / 12); c.stroke(); } for (let i = 0; i < 24; i++) { c.beginPath(); c.moveTo(i * w / 24, 0); c.lineTo(i * w / 24, h); c.stroke(); }
  c.fillStyle = '#3d6b5a'; c.strokeStyle = 'rgba(190,230,210,0.55)'; c.lineWidth = 1.5;
  LAND.forEach(poly => { c.beginPath(); poly.forEach(([lo, la], i) => { const x = (lo + 180) / 360 * w, y = (90 - la) / 180 * h; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); c.fill(); c.stroke(); }); });
const gSph = new THREE.Mesh(new THREE.SphereGeometry(4, 64, 32), mat({ map: gTex, roughness: 0.6, emissive: '#0b2036', emissiveIntensity: 0.6 })); globe.add(gSph);
// city clusters (approximate lat/lon of SCATS regions: Australia, NZ, Asia, Middle East, Europe, Americas)
const CITIES = [[-33.9, 151.2], [-37.8, 145], [-27.5, 153], [-31.9, 115.9], [-34.9, 138.6], [-36.8, 174.8], [-41.3, 174.8], [1.3, 103.8], [3.1, 101.7], [31.2, 121.5], [22.3, 114.2], [13.7, 100.5], [-6.2, 106.8], [14.6, 121],
  [25.2, 55.3], [24.7, 46.7], [29.4, 48], [53.3, -6.3], [51.5, -0.1], [40.4, -3.7], [44.4, 26.1], [32.1, 34.8], [-33.4, -70.6], [19.4, -99.1], [42.4, -83], [45.5, -73.6], [-23.5, -46.6], [6.5, 3.4], [-26.2, 28], [28.6, 77.2], [19, 72.8], [35.7, 51.4]];
const pinM = new THREE.MeshBasicMaterial({ color: '#FFA51F', toneMapped: false });
const pins = CITIES.map(([la, lo], i) => { const phi = (90 - la) * Math.PI / 180, th = (lo + 180) * Math.PI / 180;
  const p = V(-4.02 * Math.sin(phi) * Math.cos(th), 4.02 * Math.cos(phi), 4.02 * Math.sin(phi) * Math.sin(th)); const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), pinM); m.position.copy(p); globe.add(m); m.userData.i = i; return m; });
{ const l = new THREE.PointLight('#ffffff', 60, 40); l.position.copy(MW).add(V(4, 6, 14)); scene.add(l); }

label('officer', 'Police officer'); label('potts', 'William Potts');
label('empty', 'Nobody coming'); label('field', 'Magnetic field'); 

// ---------------- timing ----------------
const T = { l1: 0.3, gas: cue('gas', 0, 3.6), worked: cue('worked', 0, 4.0), police: cue('police', 0, 5.5), leaked: cue('leaked', 0, 8.0), boom: cue('exploded', 0, 8.1),
  l2: cue('so', 0, 10.1), elec: cue('electric', 0, 11.1), red: cue('red', 0, 11.6), green: cue('green', 0, 12.2), nogas: cue('no', 0, 12.5), flaw2: cue('but', 0, 13.6), sw: cue('switched', 0, 14.1),
  l3: cue('so', 1, 17.4), potts: cue('potts', 0, 19.6), amber: cue('amber', 0, 20.2), change: cue('red', 1, 21.3),
  l4: cue('then', 0, 23.0), timers: cue('timers', 0, 24.1), flaw4: cue('but', 1, 24.8), blind: cue('blind', 0, 25.6), red4: cue('red', 2, 26.7), empty: cue('nobody', 0, 27.1),
  l5: cue('so', 2, 28.4), loop: cue('loop', 0, 29.7), metal: cue('metal', 0, 31.9), field: cue('field', 0, 33.2), knows: cue('knows', 0, 34.2), flaw5: cue('but', 2, 35.6), corner: cue('corner', 0, 37.1),
  l6: cue('so', 3, 37.9), eng: cue('engineers', 1, 38.9), link: cue('linked', 0, 39.4), counts: cue('counts', 0, 41.6), resh: cue('reshuffles', 0, 42.8), today: cue('today', 0, 46.1), sixty: cue('sixty', 0, 47.9), end: TL.duration };
const evo = makeEvo({
  eras: [[T.l1, T.l2 - 0.2, '1868 · LONDON'], [T.l2, T.l3 - 0.2, '1914 · CLEVELAND'], [T.l3, T.l4 - 0.2, '1920 · DETROIT'], [T.l5, T.l6 - 0.2, '1960s'], [T.l6, T.today - 0.2, '1970s · SYDNEY']],
  keys: [[T.gas, T.boom - 0.05, 'GAS', () => SIG.clone().add(V(0, 6.9, 0))], [T.boom, T.l2 - 0.2, 'BOOM', () => fire.position.clone().add(V(0, 0.8, 0))],
    [T.elec, T.flaw2, 'ELECTRIC', () => SIG.clone().add(V(0.3, 4.7, 0))], [T.sw, T.l3 - 0.2, 'NO WARNING', () => vint.group.position.clone().add(V(0, 2.6, 0))],
    [T.amber, T.l4 - 0.2, 'AMBER', () => V(0, 5.3, 0)], [T.timers, T.flaw4 + 0.3, 'TIMER', () => dial.position.clone().add(V(0, 0.75, 0))],
    [T.loop, T.flaw5, 'LOOP', () => LOOP.clone().add(V(0, 1.4, 0))], [T.flaw5 + 0.3, T.l6 - 0.2, 'ALONE', () => V(30 - 6 - 2 * 4.6, 2.5, -1.75)],
    [T.link, T.today - 0.2, 'SCATS', () => MWp(0, 1.4, 0.6)], [T.sixty - 0.3, T.end + 1, '65,000+', () => MWp(0, -5.0, 0)]],
  fades: [T.l6 - 0.2] });
const lvl = (t) => t < T.l2 - 0.2 ? 1 : t < T.l3 - 0.2 ? 2 : t < T.l4 - 0.2 ? 3 : t < T.l5 - 0.2 ? 4 : t < T.l6 - 0.2 ? 5 : 6;

// car motion: cruise in, ease to a stop at xs (front bumper ~2 m ahead of the group origin)
const STOP = SIG.x + 0.3 - 2.0;
const cruise = (t, t0, t1, x0, x1) => { const u = span(t, t0, t1); return lerp(x0, x1, 1 - (1 - u) * (1 - u)); };
const C = 0.012;
const SW = (x, y, z, lx, ly, lz, fov = 34) => ({ pos: V(x, y, z), look: V(lx, ly, lz), fov });
const MWp = (x, y, z) => MW.clone().add(V(x, y, z));
const cam = camPath([
  { t: 0, ...SW(-1.5, 2.6, 9.5, -4.6, 3.6, -4.4), drift: 0.06 },
  { t: T.gas - 0.3, ...SW(-2.5, 4.5, 4.5, -4.6, 5.9, -4.4) },
  { t: T.gas + 0.4, ...SW(-2.8, 5.0, 2.2, -4.5, 6.0, -4.4), drift: 0.05 },
  { t: T.police - 0.4, ...SW(-2.9, 4.8, 2.4, -4.5, 5.8, -4.4) },
  { t: T.police + 0.1, ...SW(-1.6, 1.8, 2.2, -3.8, 1.4, -3.9), drift: 0.06 },
  { t: T.leaked - 0.3, ...SW(-1.7, 2.2, 2.4, -3.9, 2.0, -3.9) },
  { t: T.leaked + 0.1, ...SW(0.5, 3.0, 9.5, -4.4, 4.2, -4.4), drift: 0.08 },
  { t: T.l2 - 0.2, ...SW(0.2, 3.0, 9.8, -4.4, 4.0, -4.4) },
  { t: T.l2 + 0.6, ...SW(-0.8, 2.6, 6.5, -4.6, 3.4, -4.4), drift: 0.06 },
  { t: T.green + 0.3, ...SW(-1.0, 2.4, 6.8, -4.6, 3.0, -4.4) },
  { t: T.green + 1.0, ...SW(2.0, 2.4, 9.5, -6.0, 1.8, -3.0) },
  { t: T.l3 - 0.2, ...SW(2.2, 2.2, 9.0, -5.5, 1.4, -2.5) },
  { t: T.l3 + 0.6, ...SW(4.5, 3.2, 9.0, 0, 4.4, 0), drift: 0.06 },
  { t: T.potts - 0.5, ...SW(3.6, 6.0, 5.6, 0, 6.0, 0) },
  { t: T.potts + 0.3, ...SW(3.2, 6.4, 4.4, 0, 6.2, 0) },
  { t: T.amber - 0.3, ...SW(3.2, 3.8, 7.5, -1.5, 3.5, -1) },
  { t: T.l4 - 0.2, ...SW(3.0, 3.0, 10.5, -4.5, 2.2, -2.5) },
  { t: T.l4 + 1.0, ...SW(-9.0, 2.6, 0.2, -4.4, 2.2, -4.0), drift: 0.04 },
  { t: T.flaw4 - 0.2, ...SW(-8.4, 2.6, -0.3, -4.4, 2.25, -4.0) },
  { t: T.blind + 0.1, ...SW(-9.0, 7.0, 11.0, 1.0, 0.5, -1.0) },
  { t: T.l5 - 0.2, ...SW(-8.8, 7.2, 11.2, 1.0, 0.5, -1.0) },
  { t: T.l5 + 0.6, ...SW(-6.5, 4.4, 5.0, -6.5, 0.0, -1.75), drift: 0.05 },
  { t: T.field - 0.6, ...SW(-6.0, 3.2, 3.4, -6.5, 0.2, -1.75) },
  { t: T.knows + 0.3, ...SW(-5.0, 3.0, 4.5, -5.0, 2.0, -3.0) },
  { t: T.flaw5 - 0.4, ...SW(-4.0, 4.0, 7.0, 0, 1.6, -2.5) },
  { t: T.flaw5 + 0.6, ...SW(2.0, 15, 14, 22, 0, -1.0), fov: 40 },
  { t: T.l6 - 0.2, ...SW(3.0, 15.5, 14, 23, 0, -1.0), fov: 40 },
  { t: T.l6 - 0.2 + C, pos: MWp(0, -2, 26), look: MWp(0, 1, 0), fov: 40, drift: 0.04 },
  { t: T.link + 1.5, pos: MWp(0, -3, 25), look: MWp(0, 0, 0), fov: 40 },
  { t: T.counts + 0.4, pos: MWp(2.5, -1, 13), look: MWp(1.2, 1.2, 0), fov: 36 },
  { t: T.today - 0.3, pos: MWp(0.5, -2, 22), look: MWp(0, 0, 0), fov: 40 },
  { t: T.today + 0.6, pos: MWp(0, 0, 15), look: MWp(0, 0, 0), fov: 40, drift: 0.05 },
  { t: T.end, pos: MWp(0, 0, 14), look: MWp(0, 0, 0), fov: 38 },
]);

const update = (t) => {
  const L = lvl(t), inMap = L === 6;
  const pop = (g, t0) => { const k = easeOut(span(t, t0, t0 + 0.45)); g.scale.set(1, Math.max(0.001, k), 1); };
  pop(L2, T.l2 - 0.2); pop(L3, T.l3 - 0.2); pop(L4, T.l4 - 0.2);
  L1.visible = cop1.visible = L === 1; L2.visible = L === 2; L3.visible = L === 3; L4.visible = L === 4 || L === 5; L4b.visible = L === 5;
  // ---- L1 gas semaphore ----
  const boomK = span(t, T.boom - 0.05, T.boom + 1.4);
  const go1 = Math.sin(t * 1.6) > 0; armsL1.forEach(p => p.rotation.z = (go1 ? -0.9 : 0) * (1 - smooth(span(t, T.boom - 0.05, T.boom))));
  gasR.emissiveIntensity = !go1 ? 2.4 : 0; gasG.emissiveIntensity = go1 ? 2.4 : 0; gasLamp.material = go1 ? gasG : gasR; lantern.visible = t < T.boom;
  lever.rotation.z = go1 ? 0.5 : -0.3; cop1.userData.arms[0].rotation.z = go1 ? 1.2 : 0.7; cop1.userData.arms[1].rotation.z = 0.1;
  const knock = smooth(span(t, T.boom, T.boom + 0.4)); cop1.rotation.z = knock * 0.5; cop1.position.set(SIG.x + 1.2 + knock * 0.8, 0, SIG.z + 1.0 + knock * 0.8);
  fireM.opacity = L === 1 ? Math.max(0, 1 - boomK * 1.6) * (t > T.boom - 0.05 ? 1 : 0) : 0; fire.visible = fireM.opacity > 0.01; fire.scale.setScalar(0.3 + easeOut(boomK) * 2.2);
  smokeM.opacity = L === 1 ? smooth(span(t, T.boom, T.boom + 0.3)) * 0.85 : 0;
  smoke.forEach(m => { const u = Math.max(0, t - T.boom); m.position.copy(fire.position).addScaledVector(m.userData.d, u * 0.8); m.scale.setScalar(0.5 + u * 0.4); m.visible = smokeM.opacity > 0.01; });
  debris.forEach(m => { const u = t - T.boom; m.visible = L === 1 && u > 0; if (!m.visible) return; const v = m.userData.v; const y = 6.25 + v.y * u - 4.9 * u * u;
    m.position.set(SIG.x + v.x * Math.min(u, 1.2), Math.max(0.03, y), SIG.z + v.z * Math.min(u, 1.2)); if (y > 0.03) m.rotation.set(m.userData.r.x * u, m.userData.r.y * u, 0); });
  leak.forEach(m => { const u = ((t - T.leaked) * 0.8 + m.userData.i / 6) % 1; const on = L === 1 && t > T.leaked - 0.2 && t < T.boom; m.visible = on; m.material.opacity = on ? 0.6 * (1 - u) : 0;
    m.position.copy(SIG).add(V(0.3 + u * 0.4, 6.0 + u * 0.8, 0.2 + u * 0.3)); m.scale.setScalar(0.6 + u * 1.5); });
  // ---- L2 electric ----
  const l2green = t < T.red ? 1 : t < T.green ? 0 : t < T.sw ? 1 : 0; elG.emissiveIntensity = l2green * 3; elR.emissiveIntensity = (1 - l2green) * 3;
  // ---- L3 tower: green -> amber -> red ----
  const s3 = t < T.amber ? 0 : t < T.change ? 1 : 2; towG.emissiveIntensity = s3 === 0 ? 3 : 0; towA.emissiveIntensity = s3 === 1 ? 3 : 0; towR.emissiveIntensity = s3 === 2 ? 3 : 0;
  cop3.userData.arms[0].rotation.z = s3 === 1 ? 2.4 + 0.2 * Math.sin(t * 8) : 0.2;
  // ---- L4/L5 modern lights ----
  if (L === 4) setLights(L4.userData.ms, 1, 0, 0);
  if (L === 5) { const g = t > T.knows ? smooth(span(t, T.knows, T.knows + 0.1)) : 0; setLights(L4.userData.ms, 1 - g, 0, g); setLights(L4b.userData.ms, 1, 0, 0); }
  dial.visible = L === 4; if (L === 4) drawDial(Math.max(0, (t - T.l4 + 3) / 30) % 1); dial.scale.setScalar(Math.max(0.001, easeOut(span(t, T.timers - 0.4, T.timers + 0.1))));
  // ---- cars ----
  const car = carA.group; let cx = -60, pitch = 0;
  if (L === 2) { const brake = T.sw + 0.05; if (t < brake) cx = lerp(-40, STOP - 0.2, span(t, T.green + 0.6, brake)); else { const u = span(t, brake, brake + 0.55); cx = lerp(STOP - 0.2, STOP + 1.6, 1 - (1 - u) * (1 - u)); pitch = Math.sin(Math.PI * Math.min(1, u * 1.2)) * 0.06; }
    if (t < T.green + 0.6) cx = -60; }
  if (L === 3) { cx = cruise(t, T.potts - 0.6, T.change + 0.4, -34, STOP); pitch = span(t, T.amber, T.amber + 0.3) * (1 - span(t, T.change + 0.2, T.change + 0.6)) * 0.015; }
  if (L === 4) cx = STOP;
  if (L === 5) { cx = cruise(t, T.l5 - 0.2, T.metal, -30, LOOP.x + 0.2); const u = Math.max(0, t - T.knows - 0.4); cx = Math.min(cx + 2.5 * u * u, 30 - 6 - 4 * 4.6); }
  const early = L === 2 || L === 3;
  car.visible = !early && L >= 2 && L <= 5 && cx > -55; car.position.set(cx, 0, -1.75); car.rotation.z = -pitch; carA.wheels.forEach(w => { w.rotation.y = -cx / 0.34; });
  vint.group.visible = early && cx > -55; vint.group.position.set(cx + 0.3, 0, -1.75); vint.group.rotation.z = -pitch; vint.wheels.forEach(w => { w.rotation.y = -cx / 0.42; });
  for (let i = 0; i < exhaust.n; i++) { if (!vint.group.visible) { exhaust.hide(i); continue; } const u = (t * 0.9 + i / exhaust.n) % 1;
    exhaust.set(i, V(cx + 0.3 - 1.75 - u * 1.2, 0.35 + u * 0.7, -1.75 - 0.45).add(drift(i, u, t, 0.25 * u)), 0.15 + 0.55 * u, 0.4 * (1 - u) * Math.min(1, u * 8), i + t * 0.5); }
  exhaust.commit();
  peds.forEach(w => { const d = w.userData; w.visible = !inMap; if (inMap) return; const x = -30 + ((((d.x0 + 30 + d.v * t) % 80) + 80) % 80);
    w.position.set(x, 0.06, d.z); w.rotation.y = d.v > 0 ? 0 : Math.PI; const sw = Math.sin(x * 3.4 * Math.sign(d.v) + d.ph);
    d.legsG[0].rotation.z = sw * 0.45; d.legsG[1].rotation.z = -sw * 0.45; d.armsG[0].rotation.z = -sw * 0.35; d.armsG[1].rotation.z = sw * 0.35; w.position.y = 0.06 + Math.abs(Math.cos(x * 3.4 + d.ph)) * 0.03; });
  carA.mats.forEach(m => { m.opacity = 1; m.depthWrite = true; });
  queueCars.forEach((q, i) => { q.group.visible = L === 5; q.group.position.set(30 - 6 - i * 4.6, 0, -1.75); });
  // ---- L5 x-ray loop ----
  const xr = L === 5 ? smooth(span(t, T.l5 - 0.1, T.loop)) * (1 - smooth(span(t, T.flaw5 + 0.2, T.flaw5 + 0.8))) : 0;
  if (xr > 0.01) carA.mats.forEach(m => { m.opacity = 1 - 0.7 * xr; m.depthWrite = xr < 0.5; });
  loopM.opacity = xr; slotM.opacity = xr * 0.55; loopTube.visible = slot.visible = xr > 0.01;
  const carOver = smooth(span(Math.abs(cx - 0.2 - LOOP.x), 3.5, 0.6)) * smooth(span(t, T.metal - 0.6, T.metal));
  fieldM.opacity = xr * 0.8; fields.forEach((f, i) => { f.visible = xr > 0.01; const sq = 1 - 0.45 * carOver * (1 + 0.15 * Math.sin(t * 20 + i)); f.scale.set(1.3, sq + 0.05 * Math.sin(t * 3 + i), 1); });
  // ---- L6 SCATS map ----
  MG.visible = globe.visible = inMap;
  const mapK = smooth(span(t, T.l6 - 0.2, T.today + 0.2)) * (1 - smooth(span(t, T.today - 0.1, T.today + 0.5)));
  MG.children.forEach(o => { if (o !== MG.children[0]) o.visible = t < T.today + 0.5; });
  linkM.opacity = smooth(span(t, T.link - 0.2, T.link + 1.2)) * 0.55 * (1 - smooth(span(t, T.today - 0.1, T.today + 0.4)));
  const resh = smooth(span(t, T.resh - 0.2, T.resh + 0.6));
  nodes.forEach(({ nm, d, ph }) => { const lit = t > T.link - 0.2 + d * 0.08; const fixedPh = (t * 0.6 + ph) % 1; const wave = (t * 0.9 - d * 0.12) % 1;
    const ph2 = resh > 0.5 ? wave : fixedPh; nm.color.set(ph2 < 0.5 ? '#47ff7a' : ph2 < 0.6 ? '#ffb21f' : '#ff3b2b'); nm.color.multiplyScalar(lit ? 1.4 : 0.6); });
  dots.forEach(m => { const u = m.userData; const along = ((u.o + t * u.v * 0.15) % 1) * 2 - 1;
    if (u.lane < NX) m.position.set((u.lane - (NX - 1) / 2) * GX + 0.07, along * GY * (NY - 1) / 2, 0.04); else m.position.set(along * GX * (NX - 1) / 2, (u.lane - NX - (NY - 1) / 2) * GY - 0.07, 0.04); });
  { const pk = smooth(span(t, T.link + 0.2, T.link + 1.0)) * (1 - smooth(span(t, T.today - 0.2, T.today + 0.2)));
    pulses.forEach(m => { const u = m.userData; m.visible = pk > 0.01; if (!m.visible) return; const k = (t * 0.7 + u.o) % 1; const P0 = nodes[u.n].p;
      m.position.lerpVectors(u.up ? P0 : CPU, u.up ? CPU : P0, k); m.position.z = 0.08; m.scale.setScalar(pk * (0.6 + 0.6 * Math.sin(Math.PI * k))); }); }
  cpu.material.emissiveIntensity = 0.25 + (t > T.link ? 0.5 + 0.3 * Math.sin(t * 6) : 0);
  { const c = countTex.image.getContext('2d'); c.clearRect(0, 0, 512, 128); const on = t > T.counts - 0.2 && t < T.today - 0.2; countSpr.visible = on;
    if (on) { c.fillStyle = 'rgba(22,22,24,0.9)'; c.beginPath(); c.roundRect(0, 8, 512, 112, 18); c.fill(); c.fillStyle = '#FFA51F'; c.font = '900 64px Montserrat, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText((1200 + Math.floor((t - T.counts) * 517)).toLocaleString('en-AU') + ' cars', 256, 66); } countTex.needsUpdate = true; countSpr.position.set(1.2, -1.4, 0.6); }
  // globe
  const gk = smooth(span(t, T.today - 0.2, T.today + 0.6)); gSph.visible = gk > 0.01; globe.scale.setScalar(Math.max(0.001, gk)); globe.rotation.y = -2.2 + t * 0.12; globe.rotation.x = 0.35;
  pins.forEach(p => { const k = smooth(span(t, T.today + 0.4 + p.userData.i * 0.1, T.today + 0.6 + p.userData.i * 0.1)); p.visible = k > 0.01; p.scale.setScalar(Math.max(0.001, k) * (1 + 0.25 * Math.sin(t * 5 + p.userData.i))); });

  // ---- camera, post ----
  const cs = cam(t); camera.updateMatrixWorld();
  if (!inMap) aimShadow([camera.position.x * 0.3 + cs.look.x * 0.7, 0, cs.look.z * 0.7], 14);
  setFocus(cs.dist, inMap ? 0 : 0.0008); setVignette(inMap ? 0.5 : 0.25); if (post.ao) post.ao.enabled = !inMap; if (post.bloom) post.bloom.enabled = true;
  evo(t);
  const vis = (a, b, f = 0.25) => span(t, a, a + f) * (1 - span(t, b - f, b));
  showLabel('officer', cop1.position.clone().add(V(0, 1.9, 0)), [-200, -260], vis(T.police, T.leaked - 0.3));
  showLabel('potts', V(0, 6.6, 0), [-240, -200], vis(T.potts - 0.2, T.amber - 0.3));
  showLabel('empty', V(0, 0.1, 6), [0, -200], vis(T.blind + 0.2, T.l5 - 0.4));
  showLabel('field', LOOP.clone().add(V(0, 1.0, 0)), [-220, -260], vis(T.field - 0.6, T.knows + 0.2));
};
run(update);
