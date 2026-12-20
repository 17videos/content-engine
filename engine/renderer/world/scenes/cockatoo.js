// FULL VIDEO 4 v2 (evolution format): Sydney's bins vs the cockatoos.
// Each level fixes the last level's flaw; level 6 is the engineered answer (gravity lock), shown in x-ray on a real truck lift.
import { installPhysicsCheck } from '../physics.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TL, scene, camera, canvasTex, rnd, mat, label, showLabel, run, cue, span, ease, easeOut, smooth, lerp, ORANGE, usePost, setFocus, setVignette, post } from '../base.js';
import { V, box, cyl, rbox, TX, bush, clouds, ground, camPath, gumTree, springGeo } from '../kit.js';
usePost({ ao: true, aoRadius: 0.35, bloom: 0.25, bloomThreshold: 1.0, dof: true });

// ---------------- street (road along x; bins on the nature strip facing the road, +z) ----------------
ground();
const road = new THREE.Mesh(new THREE.PlaneGeometry(600, 7), mat({ map: TX.asphalt([90, 1]), roughness: 0.95 })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.012, 3.8); road.receiveShadow = true; scene.add(road);
const lineT = canvasTex(512, 16, (c, w, h) => { c.fillStyle = '#f4f1e8'; c.fillRect(0, 4, w * 0.55, 8); }, [120, 1]);
const cl = new THREE.Mesh(new THREE.PlaneGeometry(600, 0.14), mat({ map: lineT, transparent: true, roughness: 0.8 })); cl.rotation.x = -Math.PI / 2; cl.position.set(0, 0.015, 3.8); scene.add(cl);
box(600, 0.15, 0.3, mat({ color: '#c9c4ba', roughness: 0.85 }), 0, 0.075, 0.2);                     // kerb
box(600, 0.06, 1.6, mat({ map: TX.concrete([200, 1], 1), roughness: 0.9 }), 0, 0.03, -2.6);         // footpath
const brickM = mat({ map: TX.brick([4, 2]), roughness: 0.85 }), roofM = mat({ map: TX.tiles([4, 2]), roughness: 0.75 });
const frameM = mat({ color: '#f5f5f2', roughness: 0.5 }), winM = mat({ color: '#25343f', roughness: 0.05, metalness: 0.9, envMapIntensity: 1.4 });
const renderCols = ['#efe6d6', '#dfe6e6', '#f1e3d6'];
function house(x, z, w = 10, i = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  rbox(w, 3.0, 8, 0.05, i % 2 ? brickM : mat({ color: renderCols[i % 3], roughness: 0.85 }), 0, 1.5, 0, g);
  const r = new THREE.Mesh(new THREE.ConeGeometry(w * 0.72, 2.6, 4), roofM); r.rotation.y = Math.PI / 4; r.scale.set(1, 1, 0.8); r.position.set(0, 4.3, 0); r.castShadow = true; g.add(r);
  rbox(1.1, 2.2, 0.1, 0.03, frameM, -1.5, 1.1, 4.0, g); rbox(0.95, 2.05, 0.06, 0.02, mat({ color: ['#7a2e2a', '#2f4f6e', '#3f5d3a'][i % 3], roughness: 0.5 }), -1.5, 1.05, 4.04, g);
  for (const wx of [1.6, 3.4]) { rbox(1.4, 1.5, 0.1, 0.03, frameM, wx, 1.7, 4.0, g); box(1.24, 1.34, 0.06, winM, wx, 1.7, 4.03, g); }
  box(0.25, 0.4, 1.6, mat({ color: '#c9c4ba', roughness: 0.9 }), -1.5, 0.2, 4.8, g);   // step
}
for (let i = -5; i <= 5; i++) house(i * 13, -9.5, 10, i + 5);
for (let i = -5; i <= 5; i++) for (let k = -6; k <= 6; k++) if (Math.abs(k) > 0) box(0.09, 1.0, 0.9, mat({ color: '#efebe3', roughness: 0.7 }), i * 13 + k * 0.95, 0.5, -3.6);   // picket-ish fences
for (const [x, z, s] of [[-7, -5.5, 1.25], [9, -5.0, 1.35], [-20, -6, 1.2], [24, -5.5, 1.3], [-4, 9.5, 1.3], [12, 10, 1.2], [30, 9.5, 1.2]]) gumTree(x, z, s);
for (let x = -60; x < 60; x += 0.9) if (Math.abs(x) > 2) bush(x, 0.3, -3.9, 0.35, 2);
const cloudGrp = clouds([[-40, 34, 60], [25, 48, 75], [70, 26, 55], [-80, 55, 70], [0, 70, 60]], -150);
const poleM = mat({ color: '#6b5a48', roughness: 0.9 });
for (const x of [-14, 14]) { cyl(0.13, 0.16, 9, poleM, x, 4.5, -1.6); box(1.6, 0.12, 0.12, poleM, x, 8.2, -1.6); }
const wires = [0].map(() => { const pts = []; for (let k = 0; k <= 40; k++) pts.push(V(-14 + 28 * k / 40, 8.25 - 0.6 * Math.sin(Math.PI * k / 40), -1.6));
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.012, 5), mat({ color: '#222' }))); return pts; });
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


// ---------------- the wheelie bin (240 L: dark green body, red lid) ----------------
const binBodyM = mat({ color: '#2f5a3a', roughness: 0.5 }), lidM = mat({ color: '#c62e2a', roughness: 0.4 }), blackM = mat({ color: '#1b1c1e', roughness: 0.7 }), greyM = mat({ color: '#8d9399', roughness: 0.4, metalness: 0.6 });
function makeBin() {
  const b = new THREE.Group();
  const g = new RoundedBoxGeometry(0.58, 0.98, 0.72, 4, 0.05); { const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const k = (a.getY(i) + 0.49) / 0.98; a.setX(i, a.getX(i) * (0.86 + 0.14 * k)); a.setZ(i, a.getZ(i) * (0.86 + 0.14 * k)); } g.computeVertexNormals(); }
  // hollow: drop the flat top face so the bin is open under the lid
  { const pos = g.attributes.position, nrm = g.attributes.normal, idx = g.index ? g.index.array : null, keep = [];
    const n = idx ? idx.length : pos.count;
    for (let i = 0; i < n; i += 3) { const v = [0, 1, 2].map(k => idx ? idx[i + k] : i + k);
      const top = v.every(j => pos.getY(j) > 0.43 && nrm.getY(j) > 0.6 && Math.abs(pos.getX(j)) < 0.255 && Math.abs(pos.getZ(j)) < 0.315); if (!top) keep.push(...v); }
    g.setIndex(keep); }
  const body = new THREE.Mesh(g, binBodyM); body.position.y = 0.49; body.castShadow = body.receiveShadow = true; b.add(body);
  // inside walls (open-top tapered box) + rubbish bag, so the open bin has real contents
  { const ig = new THREE.BoxGeometry(0.5, 0.9, 0.64, 1, 1, 1); ig.clearGroups(); const ia = ig.attributes.position;
    for (let i = 0; i < ia.count; i++) { const k = (ia.getY(i) + 0.45) / 0.9; ia.setX(i, ia.getX(i) * (0.86 + 0.14 * k)); ia.setZ(i, ia.getZ(i) * (0.86 + 0.14 * k)); }
    const keep = []; const ix = ig.index.array; for (let i = 0; i < ix.length; i += 3) { if (![0, 1, 2].every(k => ia.getY(ix[i + k]) > 0.44)) keep.push(ix[i], ix[i + 1], ix[i + 2]); } ig.setIndex(keep); ig.computeVertexNormals();
    const inner = new THREE.Mesh(ig, mat({ color: '#1f3a27', roughness: 0.7, side: THREE.DoubleSide })); inner.position.y = 0.52; inner.userData.noPhysics = true; b.add(inner);
    const bg = new THREE.IcosahedronGeometry(1, 3); const ba = bg.attributes.position; for (let i = 0; i < ba.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(ba, i); v.multiplyScalar(1 + 0.08 * Math.sin(v.x * 7) * Math.cos(v.z * 6 + v.y * 4)); ba.setXYZ(i, v.x, v.y, v.z); } bg.computeVertexNormals();
    const bag = new THREE.Mesh(bg, mat({ color: '#25272a', roughness: 0.3 })); bag.scale.set(0.22, 0.2, 0.28); bag.position.set(0, 0.66, 0); bag.userData.noPhysics = true; b.add(bag); b.userData.bagMesh = bag; }
  for (const [w, d, x, z] of [[0.62, 0.06, 0, 0.35], [0.62, 0.06, 0, -0.35], [0.06, 0.76, 0.28, 0], [0.06, 0.76, -0.28, 0]]) rbox(w, 0.05, d, 0.02, binBodyM, x, 0.955, z, b);   // moulded rim (a frame, not a lid)
  for (let i = 0; i < 3; i++) rbox(0.01, 0.5, 0.04, 0.004, binBodyM, -0.255 - 0.012 * (i % 1), 0.45, -0.2 + i * 0.2, b);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 24), blackM); w.rotation.z = Math.PI / 2; w.position.set(s * 0.31, 0.1, -0.33); w.castShadow = true; b.add(w);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.065, 16), greyM); hub.rotation.z = Math.PI / 2; hub.position.copy(w.position); b.add(hub); }
  cyl(0.012, 0.012, 0.66, greyM, 0, 0.1, -0.33, b).rotation.z = Math.PI / 2;
  rbox(0.5, 0.045, 0.06, 0.02, blackM, 0, 0.91, -0.44, b);                     // handle
  for (const s of [-1, 1]) rbox(0.04, 0.1, 0.08, 0.015, blackM, s * 0.23, 0.92, -0.41, b);
  const hinge = new THREE.Group(); hinge.position.set(0, 0.99, -0.37); b.add(hinge);
  rbox(0.66, 0.05, 0.8, 0.02, lidM, 0, 0.02, 0.39, hinge); rbox(0.66, 0.07, 0.035, 0.012, lidM, 0, -0.01, 0.775, hinge);
  rbox(0.4, 0.012, 0.3, 0.005, mat({ color: '#b52824', roughness: 0.5 }), 0, 0.048, 0.38, hinge);
  b.userData = { hinge, bag: b.userData.bagMesh };
  b.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return b;
}
const BIN0 = V(0, 0, -0.6);
const bin = makeBin(); bin.position.copy(BIN0); scene.add(bin);
const H = bin.userData.hinge;
const BW = (x, y, z) => bin.localToWorld(V(x, y, z));
// defences
const brick = box(0.23, 0.076, 0.11, mat({ map: TX.brick([0.5, 0.25]), roughness: 0.9 }), 0, 0, 0, scene); brick.visible = false;
const snake = new THREE.Group(); { const pts = []; for (let k = 0; k <= 30; k++) { const u = k / 30; pts.push(V(Math.sin(u * Math.PI * 2.2) * 0.12, 0.02, (u - 0.5) * 0.55)); }
  const sm = mat({ map: canvasTex(256, 32, (c, w, h) => { c.fillStyle = '#5f6b2a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 24; i++) { c.fillStyle = i % 2 ? '#3d4519' : '#7d8a3a'; c.fillRect(i * w / 24, 0, w / 48, h); } }, [1, 1]), roughness: 0.45 });
  const s = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.018, 8), sm); s.castShadow = true; snake.add(s);
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 8), sm); h.scale.set(1, 0.7, 1.4); h.position.copy(pts[30]); snake.add(h); }
snake.position.set(0.05, 0.045, 0.35); H.add(snake); snake.visible = false;
// level 4: a thick stick jammed through the hinge gap (lid can't rotate)
const jam = new THREE.Group(); { const st = cyl(0.02, 0.024, 0.95, mat({ color: '#7a5a3a', roughness: 0.9 }), 0, 0, 0, jam, 8); st.rotation.z = Math.PI / 2;
  for (const [x, a] of [[-0.3, 0.5], [0.25, -0.6]]) { const tw = cyl(0.006, 0.008, 0.12, mat({ color: '#6a4c30' }), x, 0.04, 0.02, jam, 6); tw.rotation.z = a; } }
jam.position.set(0, 0.985, -0.415); bin.add(jam); jam.visible = false;
// level 5: an occy strap with hooks, lid lip -> bin front
const strap = new THREE.Group(); { const sm = mat({ color: '#111', roughness: 0.6 }), hk = mat({ color: '#f2c318', roughness: 0.4, metalness: 0.3 });
  const s = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 1.03, 0.43), V(0, 0.98, 0.45), V(0, 0.82, 0.42), V(0, 0.62, 0.395)]), 24, 0.008, 8), sm); strap.add(s);
  for (const p of [V(0, 1.035, 0.42), V(0, 0.61, 0.39)]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.004, 8, 16, Math.PI * 1.4), hk); h.position.copy(p); h.rotation.y = Math.PI / 2; strap.add(h); } }
bin.add(strap); strap.visible = false;
// level 6: GRAVITY LOCK. A weighted hook hangs from a pivot on the lid's front lip and hooks under a catch on the bin.
// It always hangs toward the ground, so it only lets go when the bin is upside down.
const catchBar = rbox(0.1, 0.02, 0.07, 0.007, greyM, 0, 0.869, 0.378, bin); catchBar.visible = false;
const lockHousingM = mat({ color: '#2a2d31', roughness: 0.4, metalness: 0.4, transparent: true, opacity: 1 });
const lockAsm = new THREE.Group(); lockAsm.position.set(0, -0.02, 0.81); lockAsm.scale.setScalar(1.6); H.add(lockAsm);     // pivot (hinge-local)
const housing = rbox(0.085, 0.14, 0.05, 0.012, lockHousingM, 0, -0.045, 0.01, H); housing.position.set(0, -0.092, 0.822); housing.scale.setScalar(1.6);
const steel = mat({ color: '#c7ccd2', metalness: 1, roughness: 0.25 }), weightM = mat({ color: '#e0582c', metalness: 0.5, roughness: 0.35, emissive: '#7a1e00', emissiveIntensity: 0 });
const hookM = mat({ color: '#ffb534', metalness: 0.6, roughness: 0.3, emissive: '#ff8a00', emissiveIntensity: 0 });
{ const arm = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.075, 0.008), hookM); arm.position.set(0, -0.037, 0); lockAsm.add(arm);
  const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.01, 0.03), hookM); tooth.position.set(0, -0.072, -0.012); lockAsm.add(tooth);
  const wArm = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.05, 8), steel); wArm.position.set(0.022, -0.025, 0.008); lockAsm.add(wArm);
  const w = new THREE.Mesh(new THREE.SphereGeometry(0.017, 20, 14), weightM); w.position.set(0.022, -0.055, 0.008); lockAsm.add(w);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.06, 12), steel); pin.rotation.z = Math.PI / 2; lockAsm.add(pin); }
const lockParts = [housing, lockAsm]; lockParts.forEach(o => o.visible = false);
// rubbish (falls out when the bin is tipped and the lid opens)
const junkMats = [mat({ color: '#f1e6c8' }), mat({ color: '#d33' }), mat({ color: '#f5c542' }), mat({ color: '#3a7bd5' }), mat({ color: '#eee' })];
const junk = Array.from({ length: 10 }, (_, i) => { const j = new THREE.Mesh(i % 2 ? new THREE.BoxGeometry(0.14, 0.03, 0.1) : new THREE.IcosahedronGeometry(0.06, 0), junkMats[i % 5]); j.castShadow = true; scene.add(j); j.visible = false; return j; });
// other bins down the street (they all get gravity locks near the end)
const others = []; for (let i = 1; i <= 7; i++) for (const s of [-1, 1]) { const b = makeBin(); b.position.set(s * i * 6.5, 0, -0.6); scene.add(b);
  const lk = rbox(0.085, 0.14, 0.05, 0.012, lockHousingM.clone(), 0, -0.065, 0.815, b.userData.hinge); lk.visible = false; others.push({ b, lk }); }

// ---------------- the garbage truck (side loader, arm on the kerb side) ----------------
const truck = new THREE.Group(); scene.add(truck);
{ const cabM = mat({ color: '#f2f2ee', roughness: 0.35 }), bodyM = mat({ color: '#2f7d4a', roughness: 0.45 }), stripe = mat({ color: '#f2c318', roughness: 0.5 }), darkG = mat({ color: '#1d2328', roughness: 0.05, metalness: 0.9 });
  rbox(2.2, 2.4, 2.4, 0.18, cabM, 3.3, 1.65, 0, truck); rbox(0.06, 0.9, 2.1, 0.03, darkG, 4.41, 2.15, 0, truck); rbox(1.2, 0.8, 0.04, 0.02, darkG, 3.4, 2.2, -1.21, truck);
  rbox(3.6, 3.0, 2.5, 0.12, bodyM, -1.85, 2.05, 0, truck); rbox(5.82, 0.22, 2.52, 0.05, stripe, -0.75, 1.0, 0, truck);   // compactor body + stripe
  // open-top hopper between the body and the cab: the bin is tipped into this (low loading wall on the kerb side, -z)
  { const hopM = mat({ color: '#285f3a', roughness: 0.5 }), inM = mat({ color: '#18241c', roughness: 0.9 });
    rbox(2.2, 0.9, 2.5, 0.08, hopM, 1.05, 1.0, 0, truck);                        // floor block
    rbox(2.1, 0.02, 2.3, 0.005, inM, 1.05, 1.46, 0, truck);                      // dark hopper floor
    rbox(0.1, 2.1, 2.5, 0.03, hopM, 2.1, 2.5, 0, truck);                         // cab-side wall
    rbox(2.2, 2.1, 0.1, 0.03, hopM, 1.05, 2.5, 1.2, truck);                      // far wall
    rbox(2.2, 0.75, 0.1, 0.03, hopM, 1.05, 1.82, -1.2, truck);                   // low loading wall
    rbox(2.24, 0.08, 0.16, 0.03, stripe, 1.05, 2.22, -1.2, truck);               // loading edge trim
    for (const [x, z, r] of [[0.5, 0.3, 0.32], [1.3, -0.2, 0.28], [0.9, 0.7, 0.3], [1.6, 0.5, 0.25]]) { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat({ color: '#2a2b2d', roughness: 0.35 })); l.scale.y = 0.55; l.position.set(x, 1.47 + r * 0.4, z); truck.add(l); } }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.7), new THREE.MeshBasicMaterial({ map: TX.text('WASTE · RECYCLING', { w: 1024, h: 200, fg: '#ffffff', font: '900 92px Montserrat, sans-serif' }), transparent: true }));
  sign.position.set(-1.9, 2.4, -1.27); sign.rotation.y = Math.PI; truck.add(sign);
  for (const x of [3.4, -0.4, -2.4]) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.4, 28), blackM); w.rotation.x = Math.PI / 2; w.position.set(x, 0.52, s * 1.05); truck.add(w);
    const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.42, 16), greyM); hb.rotation.x = Math.PI / 2; hb.position.copy(w.position); truck.add(hb); }
  truck.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material = o.material.clone(); } }); }
// x-ray the truck during the level-6 close-up so the tipped bin's lid + lock read
const setTr = (m, on) => { if (m.transparent !== on) { m.transparent = on; m.needsUpdate = true; } };   // three.js must recompile when transparency toggles
function ghostTruck(k) { truck.traverse(o => { if (o.isMesh) { const m = o.material; setTr(m, k > 0.001); m.opacity = 1 - 0.82 * k; m.depthWrite = k < 0.3; o.castShadow = k < 0.3; } }); }
const TRUCK_Z = 2.25, ARM_X = 0.8;            // arm sits mid-truck on the kerb (-z) side
const armM = mat({ color: '#f2c318', roughness: 0.4, metalness: 0.3 });
const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1, 0.16), armM); arm.castShadow = true; scene.add(arm);
const claw = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.12, 0.08, 2, 0.03), armM); claw.castShadow = true; scene.add(claw);
// bin lift: u 0..1 -> bin pose (tipped toward the truck, +z) — returns tilt
const LIFT_TOP = V(0, 4.15, 0.75);
function liftPose(u) {   // 0-0.35 up+tip, 0.35-0.7 hold, 0.7-1 down
  const k = u < 0.35 ? ease(u / 0.35) : u < 0.7 ? 1 : 1 - ease((u - 0.7) / 0.3);
  const p = BIN0.clone().lerp(LIFT_TOP, k); p.y += Math.sin(k * Math.PI) * 0.55;
  const shake = u > 0.38 && u < 0.66 ? Math.sin(u * 160) * 0.06 : 0;
  bin.position.copy(p); bin.rotation.set(k * 2.55 + shake, 0, 0); return k * 2.55 + shake;
}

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
const flock = []; for (let i = 0; i < 18; i++) { const f = makeBird(); f.scale.setScalar(1.5); const p = wires[0][4 + ((i * 7) % 33)]; f.position.set(p.x + (i % 2) * 0.2, p.y - 0.01, -1.6); scene.add(f); f.visible = false; flock.push(f); }

// ---------------- evolution lineup (ending): levels 1-6 side by side ----------------
const LX = 40; const lineup = [];
for (let i = 0; i < 6; i++) { const b = makeBin(); b.position.set(LX + i * 1.1, 0, -0.6); scene.add(b); lineup.push(b); const h = b.userData.hinge;
  if (i === 1) box(0.23, 0.076, 0.11, mat({ map: TX.brick([0.5, 0.25]) }), 0.05, 0.08, 0.35, h);
  if (i === 2) { const s2 = snake.clone(); s2.visible = true; h.add(s2); }
  if (i === 3) { const j2 = jam.clone(); j2.visible = true; b.add(j2); }
  if (i === 4) { const s3 = strap.clone(); s3.visible = true; b.add(s3); }
  if (i === 5) { const hs = housing.clone(); hs.visible = true; h.add(hs); const c2 = catchBar.clone(); c2.visible = true; b.add(c2); } }

// ---------------- DOM: level banner, flaw box, calendar ----------------
const wrap = document.getElementById('wrap');
const mk = (html, css) => { const d = document.createElement('div'); Object.assign(d.style, { position: 'absolute', fontFamily: 'Montserrat, sans-serif', opacity: 0, ...css }); d.innerHTML = html; wrap.insertBefore(d, document.getElementById('lines')); return d; };
const banner = mk('<span id="lvl" style="display:inline-block;background:rgba(22,22,24,0.9);color:#FFA51F;font-weight:900;font-size:92px;letter-spacing:3px;padding:18px 44px 14px;border-radius:6px;box-shadow:0 10px 30px rgba(0,0,0,.35)">LEVEL 1</span><div id="sub" style="margin-top:14px"><span style="display:inline-block;background:#FFA51F;color:#161618;font-weight:900;font-size:44px;letter-spacing:2px;padding:8px 22px;border-radius:4px" id="subt"></span></div>',
  { left: '0', right: '0', top: '200px', textAlign: 'center' });
const flaw = mk('<span style="display:inline-block;background:rgba(22,22,24,0.92);border-left:12px solid #ff4a3d;color:#fff;font-weight:900;font-size:58px;letter-spacing:1px;padding:16px 34px 12px;border-radius:6px;box-shadow:0 10px 30px rgba(0,0,0,.4)"><span style="color:#ff4a3d">FLAW: </span><span id="flawt"></span></span>',
  { left: '0', right: '0', top: '1380px', textAlign: 'center' });
const cal = mk(`<div style="background:rgba(22,22,24,0.92);padding:26px 36px;border-radius:8px;box-shadow:0 10px 30px rgba(0,0,0,.4);font-weight:900;font-size:48px;color:#fff">
  <div style="color:#FFA51F;font-size:38px;letter-spacing:2px;margin-bottom:8px">BIN NIGHT: UNCLIP IT</div>
  ${[1, 2, 3, 4].map(i => `<div id="w${i}" style="opacity:0;display:flex;justify-content:space-between"><span>Week ${i}</span><span id="wm${i}" style="color:#7dff9a">✓</span></div>`).join('')}</div>`,
  { left: '150px', right: '150px', top: '420px' });
label('beak', 'Beak under the lid'); label('y18', '2018: 3 suburbs'); label('y19', '2019: 44 suburbs');
label('brick', 'Brick'); label('snake', 'Rubber snake'); label('jam', 'Stick in the hinge'); label('strap', 'Clip');
label('weight', 'Weight'); label('latch', 'Latch'); label('catch', 'Catch'); label('trial', 'Council trials'); label('nope', "Can't flip it");

// ---------------- timing ----------------
const T = { l1: cue('level', 0, 0.35), then: cue('then', 0, 2.6), prise: cue('prise', 0, 4.2), beak: cue('beak', 0, 5.2), walk: cue('walk', 0, 5.5), flip: cue('flip', 0, 6.6),
  other: cue('other', 0, 8.0), three: cue('three', 0, 9.6), n44: cue('fortyfour', 0, 12.3), l2: cue('level', 1, 14.0), brick: cue('brick', 0, 16.0), flaw2: cue('flaw', 0, 16.9), push: cue('push', 0, 17.8),
  l3: cue('level', 2, 18.9), snake: cue('snake', 0, 20.6), works: cue('works', 0, 21.8), realise: cue('realise', 0, 22.5), moves: cue('moves', 0, 23.5),
  l4: cue('level', 3, 24.2), jam: cue('jam', 0, 25.0), cant: cue("can't", 0, 26.2), birds: cue('birds', 0, 27.1), garbage: cue('garbage', 0, 28.7), truck: cue('truck', 0, 29.1),
  l5: cue('level', 4, 29.9), clip: cue('clip', 0, 31.1), undo: cue('undo', 0, 31.8), forget: cue('forget', 0, 33.2), nothing: cue('nothing', 0, 34.3),
  l6: cue('level', 5, 35.5), lock: cue('lock', 0, 37.1), upright: cue('upright', 0, 37.5), latch: cue('latch', 0, 38.7), when: cue('when', 0, 40.0), weight: cue('weight', 0, 42.2), falls: cue('falls', 0, 43.5),
  flipb: cue('flip', 2, 44.4), locks: cue('locks', 0, 45.6), cock: cue('cockatoo', 1, 46.8), councils: cue('councils', 0, 48.9), from: cue('from', 0, 51.2), end: TL.duration };
const LV = [[T.l1, 1, '2018'], [T.l2, 2, ''], [T.l3, 3, ''], [T.l4, 4, ''], [T.l5, 5, ''], [T.l6, 6, 'THE POLISHED FIX']];
const FLAWS = [[T.flaw2, T.l3 - 0.2, 'BIRDS PUSH'], [T.realise, T.l4 - 0.2, 'FEAR WEARS OFF'], [T.truck - 0.2, T.l5 - 0.2, "TRUCK CAN'T EMPTY IT"], [T.forget + 0.6, T.l6 - 0.2, 'YOU HAVE TO REMEMBER']];
// truck lift windows
const LIFT4 = [T.garbage - 0.5, T.l5 - 0.25], LIFT5 = [T.forget + 0.45, T.l6 - 0.25], LIFT6 = [T.when + 0.1, T.locks + 0.1];
const TRUCK_IN4 = T.birds - 0.3, TRUCK_IN5 = T.forget - 0.2 + 0.013, TRUCK_IN6 = T.when - 0.9;   // L5: arrives on the cut to the wide shot (the close-up camera sits where the truck parks)
// the truck leaves on the cut away from each lift (so it is never parked on top of the next close-up camera)
const TRUCK_OUT4 = T.l5 - 0.2 + 0.006, TRUCK_OUT5 = T.l6 - 0.2 + 0.006, TRUCK_OUT6 = T.cock - 0.2 + 0.006;
bin.updateMatrixWorld(true);
const binView = (dx = 1.3, dy = 1.75, dz = 2.6, ly = 0.9) => ({ pos: V(dx, dy, dz - 0.6), look: V(0, ly, -0.6) });
const C = 0.012;
const truckWide = { pos: V(-8.5, 3.4, -3.2), look: V(0.2, 2.3, 0.5), fov: 40 };
const cam = camPath([
  { t: 0, ...binView(2.2, 1.6, 4.2, 0.8), fov: 34, drift: 0.15 },
  { t: T.then + 0.6, ...binView(1.4, 1.7, 3.0, 0.95) },
  { t: T.prise + 0.2, ...binView(-1.3, 1.55, 1.9, 1.0), drift: 0.12 },
  { t: T.flip + 0.6, ...binView(-1.6, 1.8, 2.5, 0.95) },
  { t: T.other + 0.4, pos: V(60, 760, 620), look: V(0, 0, 60), fov: 40 },
  { t: T.n44 + 0.6, pos: V(30, 820, 560), look: V(0, 0, 0), fov: 40 },
  { t: T.l2 + 0.4, ...binView(1.5, 1.6, 2.6, 0.95), fov: 34 },
  { t: T.push + 0.4, ...binView(1.2, 1.5, 2.3, 1.0), drift: 0.1 },
  { t: T.snake + 0.2, ...binView(-0.9, 1.5, 2.0, 1.0), drift: 0.1 },
  { t: T.l4 - 0.1, ...binView(-1.0, 1.6, 2.3, 1.0) },
  { t: T.jam + 0.3, ...binView(1.3, 1.7, -1.2, 1.0), drift: 0.1 },
  { t: T.birds - 0.1, ...binView(1.5, 1.8, -1.5, 1.0) },
  { t: T.birds + 0.7, ...truckWide, drift: 0.06 },
  { t: T.l5 - 0.2, ...truckWide },
  { t: T.l5 - 0.2 + C, ...binView(1.1, 1.3, 2.0, 0.85), fov: 34, drift: 0.1 },
  { t: T.forget - 0.2, ...binView(1.3, 1.4, 2.3, 0.85) },
  { t: T.forget - 0.2 + C, ...truckWide },
  { t: T.l6 - 0.2, ...truckWide },
  { t: T.l6 - 0.2 + C, ...binView(1.4, 1.5, 2.4, 0.9), fov: 34 },
  { t: T.lock - 0.1, ...binView(0.9, 1.3, 1.7, 0.92) },
  { t: T.upright + 0.3, pos: BW(0.75, 1.02, 0.95), look: BW(0, 0.93, 0.42), fov: 32, drift: 0.12 },
  { t: T.when - 0.4, pos: BW(0.62, 1.0, 0.85), look: BW(0, 0.93, 0.42), fov: 32 },
  { t: T.when - 0.4 + C, pos: V(8.5, 3.4, -3.0), look: V(0, 2.4, 0.5), fov: 40 },
  { t: T.locks + 0.3, pos: V(7.2, 2.8, -2.8), look: V(0, 1.5, 0.0), fov: 40 },
  { t: T.cock - 0.2, pos: V(6.9, 2.7, -2.75), look: V(0, 1.45, 0.0), fov: 40 },
  { t: T.cock - 0.2 + C, ...binView(1.2, 1.4, 2.2, 0.95), fov: 34, drift: 0.1 },
  { t: T.councils - 0.3, ...binView(1.3, 1.5, 2.4, 0.95) },
  { t: T.councils + 0.4, pos: V(-16, 5.5, 11), look: V(4, 0.6, -0.6), fov: 34, drift: 0.06 },
  { t: T.from - 0.2, pos: V(-14, 5.0, 10), look: V(4, 0.6, -0.6), fov: 34 },
  { t: T.from - 0.2 + C, pos: V(LX - 1.9, 2.0, 2.9), look: V(LX + 2.4, 0.55, -0.6), fov: 44 },
  { t: T.end - 1.2, pos: V(LX + 5.0, 1.75, 2.4), look: V(LX + 5.5, 0.75, -0.6), fov: 32, hold: 0.0 },
  { t: T.end, pos: V(LX + 5.2, 1.6, 2.0), look: V(LX + 5.5, 0.85, -0.6), fov: 32 },
]);
label('n1', '1'); label('n2', '2'); label('n3', '3'); label('n4', '4'); label('n5', '5'); label('n6', '6');
const binTop = 1.0, rimL = -0.27;
function birdAt(b, x, y, z, heading) { b.position.copy(BW(x, y + 0.025, z)); b.rotation.y = heading; }
const lockW = new THREE.Vector3();

const STATICS = scene.children.slice();   // everything built so far except the movers below is static scenery
const update = (t) => {
  // ---- truck + bin lift state ----
  let tilt = 0, liftU = -1, truckIn = -99, win = null;
  for (const [w, tin, tout] of [[LIFT4, TRUCK_IN4, TRUCK_OUT4], [LIFT5, TRUCK_IN5, TRUCK_OUT5], [LIFT6, TRUCK_IN6, TRUCK_OUT6]]) if (t >= tin && t < tout) { win = w; truckIn = tin; }
  bin.position.copy(BIN0); bin.rotation.set(0, 0, 0);
  if (win) { const arrive = easeOut(span(t, truckIn, truckIn + Math.min(1.0, win[0] - 0.55 - truckIn))); truck.visible = true; truck.position.set(lerp(-30, -ARM_X, arrive), 0, TRUCK_Z);
    liftU = span(t, win[0], win[1]); if (liftU > 0 && liftU < 1) tilt = liftPose(liftU); }
  else truck.visible = false;
  bin.updateMatrixWorld(true);
  // arm from the truck side to the bin's middle
  arm.visible = claw.visible = !!win;
  if (win) { const base = V(truck.position.x + ARM_X, 1.3, TRUCK_Z - 1.42), grab = BW(0, 0.32, 0.42);
    const reach = smooth(span(t, win[0] - 0.5, win[0])) * (1 - smooth(span(t, win[1] - 0.2, win[1] + 0.25)));
    const tip = base.clone().lerp(grab, reach); arm.position.copy(base).lerp(tip, 0.5); arm.scale.set(1, Math.max(0.01, base.distanceTo(tip)), 1);
    arm.quaternion.setFromUnitVectors(V(0, 1, 0), tip.clone().sub(base).normalize()); claw.position.copy(tip); claw.quaternion.copy(bin.quaternion); }
  // ---- lid ----
  let lid = 0;
  if (t < T.other) { const sh = smooth(span(t, T.walk - 0.1, T.flip - 0.1));
    if (t < T.prise - 0.2) lid = 0; else if (t < T.walk - 0.1) lid = 0.18 * smooth(span(t, T.prise - 0.2, T.beak)); else if (t < T.flip - 0.1) lid = 0.18 + 0.9 * sh; else lid = 1.08 + (3.95 - 1.08) * easeOut(span(t, T.flip - 0.1, T.flip + 0.35)); }
  if (t > T.l4 && t < T.l5) { const tug = span(t, T.cant - 0.4, T.birds - 0.2); if (tug > 0 && tug < 1) lid = Math.abs(Math.sin(tug * 28)) * 0.025; }
  if (win === LIFT6) lid = 2.1 * smooth(span(tilt, 1.9, 2.45)) * smooth(span(t, T.falls - 0.35, T.falls + 0.25));
  if (t > T.cock && t < T.councils) { const tug = span(t, T.cock + 0.4, T.councils - 0.6); if (tug > 0 && tug < 1) lid = Math.abs(Math.sin(tug * 30)) * 0.02; }
  H.rotation.x = -lid;
  // ---- defences ----
  const pop = (o, t0, t1) => { const k = easeOut(span(t, t0 - 0.25, t0)); o.visible = k > 0.01 && t < t1; o.scale.setScalar(Math.max(0.001, k)); };
  brick.visible = t > T.brick - 0.5 && t < T.l3;
  { const drop = easeOut(span(t, T.brick - 0.5, T.brick)); const p = BW(0.08, binTop + 0.08, 0.15); p.y += (1 - drop) * 1.5;
    const push = span(t, T.push - 0.1, T.push + 0.6); if (push > 0) { p.add(V(0.45 * push, 0, 0)); p.y -= push > 0.35 ? (push - 0.35) / 0.65 : 0; }
    brick.position.copy(p); brick.rotation.set(0, 0.3, push > 0.35 ? -push * 2.5 : 0); if (p.y < 0.04) brick.position.y = 0.04; }
  pop(snake, T.snake, T.l4);
  pop(jam, T.jam + 0.2, T.l5 - 0.2);
  pop(strap, T.clip, T.l6 - 0.2);
  const lockOn = t > T.lock - 0.3 && t < T.from;
  lockParts.forEach(o => o.visible = lockOn); catchBar.visible = lockOn;
  housing.scale.setScalar(Math.max(0.001, easeOut(span(t, T.lock - 0.3, T.lock))));
  // x-ray of the lock: housing goes see-through for the mechanism beats
  const xr = smooth(span(t, T.upright - 0.2, T.upright + 0.3)) * (1 - smooth(span(t, T.locks + 0.5, T.locks + 1.0)));
  lockHousingM.opacity = lerp(1, 0.18, xr); lockHousingM.depthWrite = xr < 0.1;
  // weighted hook: hangs toward the ground (relative angle = -(bin tilt + lid angle)), but swings late (on "swings")
  const lagK = win === LIFT6 ? (tilt > 0.3 ? smooth(span(t, T.weight - 0.1, T.weight + 0.45)) : 1) : 1;
  lockAsm.rotation.x = Math.max(-2.4, Math.min(0.3, -(tilt * lagK + H.rotation.x)));
  const engaged = Math.abs(lockAsm.rotation.x) < 0.5;
  hookM.emissiveIntensity = xr * (engaged ? 0.25 : 0.9) + (t > T.locks - 0.15 && t < T.locks + 0.5 ? 1.2 : 0); weightM.emissiveIntensity = xr * 0.6;
  others.forEach(({ lk }) => lk.visible = t > T.councils - 0.3);
  // ---- rubbish ----
  { const bag = bin.userData.bag, u = win === LIFT6 ? span(t, T.falls - 0.1, T.falls + 0.7) : 0; bag.position.y = 0.66 + u * u * 2.6; bag.visible = t < T.falls + 0.7; }   // emptied by the truck at level 6
  junk.forEach((j, i) => {
    if (t < T.other) { const u = span(t, T.flip + 0.3 + i * 0.12, T.flip + 1.2 + i * 0.12); j.visible = i < 4;   // sitting on the bag inside the bin, then flung out
      const rest = BW(-0.12 + 0.08 * i, 0.84 + (i % 2 ? 0 : 0.03), -0.12 + 0.1 * (i % 2)), land = BIN0.clone().add(V(0.6 - i * 0.35, i % 2 ? 0.017 : 0.052, 1.0 + i * 0.15));
      const p = rest.lerp(land, u); p.y += Math.sin(u * Math.PI) * 0.5; j.position.copy(p); j.rotation.set(u * 6, u * 4, 0); return; }
    if (win === LIFT6 && lid > 0.6) { const u = span(t, T.falls + 0.1 + i * 0.07, T.falls + 0.9 + i * 0.07); j.visible = u > 0 && u < 1; const s = BW(0, 0.75, 0.1); const e = V(truck.position.x + ARM_X + (i - 5) * 0.12, 1.56, TRUCK_Z - 0.3 + (i % 3) * 0.25);
      j.position.copy(s.lerp(e, u)); j.position.y -= u * u * 0.3; j.rotation.set(u * 7, u * 5, 0); return; }
    j.visible = false; });
  // ---- bird ----
  let bv = false;
  if (t >= T.then - 0.3 && t < T.other) { bv = true;
    if (t < T.then + 0.9) { const u = easeOut(span(t, T.then - 0.3, T.then + 0.9)); const s = V(-3, 3.2, 2.5), e = BW(0.0, binTop + 0.04, 0.2); bird.position.copy(s.lerp(e, u)); bird.position.y += Math.sin(u * Math.PI) * 0.4; bird.rotation.y = 0.9; pose(bird, { t, flap: 1 - u * 0.6, spread: 1 - smooth(span(u, 0.85, 1)), crestUp: 1 }); }
    else if (t < T.prise - 0.2) { birdAt(bird, 0.0, binTop + 0.04, 0.2, 0); pose(bird, { t, crestUp: 0.5, tilt: 0.2 * Math.sin(t * 2) }); }
    else if (t < T.walk - 0.1) { birdAt(bird, 0.0, 0.93, 0.53, Math.PI); pose(bird, { t, pitch: 0.7 + 0.1 * Math.sin(t * 9), crestUp: 0.3 }); }
    else if (t < T.flip + 0.4) { const z = lerp(0.36, -0.2, smooth(span(t, T.walk - 0.1, T.flip - 0.1))); birdAt(bird, rimL, 0.98, z, -Math.PI / 2); pose(bird, { t, hop: Math.abs(Math.sin(t * 12)) * 0.4, pitch: 0.5, crestUp: 0.4 }); }
    else { birdAt(bird, rimL + 0.05, 0.98, 0.25, Math.PI / 2); pose(bird, { t, pitch: 0.9 + 0.3 * Math.sin(t * 7), crestUp: 0.8, spread: 0.2 }); } }
  const onBin = (x, z, hd) => birdAt(bird, x, binTop + 0.04, z, hd);
  if (t >= T.brick + 0.2 && t < T.l3) { bv = true; onBin(-0.12, 0.35, 0.6); pose(bird, { t, pitch: t > T.push - 0.2 && t < T.push + 0.5 ? 0.6 : 0.1, crestUp: 0.5 }); }
  if (t >= T.l3 && t < T.l4) { bv = t > T.snake - 0.2;
    const scared = smooth(span(t, T.snake, T.snake + 0.25)) * (1 - smooth(span(t, T.realise - 0.2, T.realise + 0.4)));
    onBin(-0.1, lerp(0.05, -0.25, scared), 0.5); pose(bird, { t, hop: scared * Math.abs(Math.sin(t * 9)) * 0.6, crestUp: 0.3 + 0.7 * scared, spread: scared * 0.5, flap: scared, tilt: 0.3 * Math.sin(t * 3),
      pitch: t > T.realise + 0.4 ? 0.6 + 0.3 * Math.sin(t * 8) : 0 }); }
  if (t >= T.l4 && t < T.birds + 0.6) { bv = t > T.l4 + 0.3; birdAt(bird, 0.0, 0.93, 0.53, Math.PI); const tug = t > T.cant - 0.4 && t < T.birds - 0.2;
    if (t < T.birds - 0.2) pose(bird, { t, pitch: tug ? 0.75 + 0.15 * Math.sin(t * 30) : 0.3, crestUp: tug ? 0.4 : 0.8, spread: tug ? 0.3 : 0, flap: tug ? 1 : 0 });
    else { const u = easeOut(span(t, T.birds - 0.2, T.birds + 0.6)); bird.position.add(V(-u * 3.0, u * 2.6, -u * 0.3)); pose(bird, { t, flap: 1, spread: 1, crestUp: 0.2 }); } }
  if (t >= T.l5 + 0.2 && t < T.forget - 0.2) { bv = true; onBin(0.12, -0.1, -0.4); pose(bird, { t, tilt: 0.35 * Math.sin(t * 2.4), crestUp: 0.5, pitch: 0.2 * Math.sin(t * 3) }); }
  if (t >= T.cock - 0.15 && t < T.councils) { bv = true;
    if (t < T.cock + 0.4) { const u = easeOut(span(t, T.cock - 0.15, T.cock + 0.4)); bird.position.copy(V(-2.2, 2.6, 1.8).lerp(BW(0.0, 0.93, 0.53), u)); bird.rotation.y = Math.PI; pose(bird, { t, flap: 1 - u, spread: 1 - u, crestUp: 1 }); }
    else { birdAt(bird, 0.0, 0.93, 0.53, Math.PI); const tug = t < T.councils - 0.6; pose(bird, { t, pitch: tug ? 0.75 + 0.15 * Math.sin(t * 30) : 0.1, crestUp: tug ? 0.4 : 0.0, flap: tug ? 1 : 0, spread: tug ? 0.3 : 0, tilt: tug ? 0 : 0.4 }); } }
  if (t >= T.from) { bv = true; bird.position.set(LX + 5.5, binTop + 0.04 + 0.0, -0.5); bird.rotation.y = 0.4; pose(bird, { t, tilt: 0.3 * Math.sin(t * 2), crestUp: 0.6 + 0.4 * Math.sin(t * 1.3) }); }
  bird.visible = bv;
  flock.forEach((f, i) => { f.visible = t > T.councils - 0.3 && t < T.from; pose(f, { t: t + i, tilt: 0.35 * Math.sin(t * 1.5 + i), crestUp: 0.5 + 0.5 * Math.sin(t * 0.7 + i * 1.3) }); });
  // ---- aerial suburb markers ----
  const mapOn = t > T.other - 0.3 && t < T.l2 && cam(t).pos.y > 40;   // never leave the map markers in a street shot
  markers.forEach(m => { const k = m.t0 === 0 ? smooth(span(t, T.three - 0.6, T.three - 0.2)) : smooth(span(t, lerp(T.three + 1.2, T.n44 + 0.3, m.t0), lerp(T.three + 1.2, T.n44 + 0.3, m.t0) + 0.3));
    m.m.visible = mapOn && k > 0.01; m.m.scale.setScalar(Math.max(0.001, k) * (1 + 0.1 * Math.sin(t * 5))); if (m.l) m.l.visible = mapOn && k > 0.01; });
  // ---- DOM ----
  const lv = LV.filter(([a]) => t >= a - 0.1).pop();
  if (lv) { document.getElementById('lvl').textContent = 'LEVEL ' + lv[1]; const k = easeOut(span(t, lv[0] - 0.1, lv[0] + 0.15));
    const st = document.getElementById('subt'); st.textContent = lv[2]; st.parentElement.style.display = lv[2] ? 'block' : 'none';
    banner.style.opacity = (mapOn ? 0 : 1) * k * (1 - span(t, T.cock - 0.4, T.cock - 0.1)); banner.style.transform = `scale(${0.7 + 0.3 * k})`; }
  const fl = FLAWS.find(([a, b]) => t >= a - 0.05 && t < b);
  if (fl) { document.getElementById('flawt').textContent = fl[2]; const k = easeOut(span(t, fl[0] - 0.05, fl[0] + 0.15)); flaw.style.opacity = k * (1 - span(t, fl[1] - 0.2, fl[1])); flaw.style.transform = `scale(${0.8 + 0.2 * k})`; } else flaw.style.opacity = 0;
  cal.style.opacity = smooth(span(t, T.undo - 0.3, T.undo)) * (1 - smooth(span(t, T.forget + 0.3, T.forget + 0.6)));
  [T.undo, T.undo + 0.35, T.undo + 0.7, T.forget].forEach((a, i) => { document.getElementById('w' + (i + 1)).style.opacity = smooth(span(t, a - 0.1, a + 0.1));
    if (i === 3) { const m = document.getElementById('wm4'); m.textContent = '✗ FORGOT'; m.style.color = '#ff4a3d'; } });

  // ---- camera: path, plus a tracking shot on the lifted bin during level 6 ----
  const cs = cam(t);
  const trk = win === LIFT6 ? smooth(span(t, T.when + 0.9, T.when + 1.6)) * (1 - smooth(span(t, T.flipb + 0.2, T.flipb + 0.9))) : 0;
  if (trk > 0) { const lw = catchBar.getWorldPosition(new THREE.Vector3());  // bin-fixed, so the camera doesn't swing with the opening lid
    const pb = smooth(span(t, T.falls - 0.55, T.falls + 0.2)); const p = lw.clone().add(V(0.3, -0.45, 0.72).lerp(V(-1.3, 0.7, 2.9), pb)), l = lw.clone().add(V(0, -0.12, 0).lerp(V(0, 0.2, -0.15), pb)); camera.position.lerp(p, trk); camera.lookAt(cs.look.clone().lerp(l, trk)); }
  ghostTruck(trk); setTr(armM, trk > 0.001); armM.opacity = 1 - 0.8 * trk; armM.depthWrite = trk < 0.3;
  camera.updateMatrixWorld(); cloudGrp.visible = camera.position.y < 60;
  const focusD = trk > 0 ? camera.position.distanceTo(lockAsm.getWorldPosition(new THREE.Vector3())) : cs.dist;
  setFocus(focusD, focusD < 3 ? 0.0025 : 0.0008); if (post.ao) post.ao.enabled = camera.position.y < 60;
  setVignette(0.55 * Math.max(xr, trk));
  const vis = (a, b, fa = 0.25, fb = 0.25) => span(t, a, a + fa) * (1 - span(t, b - fb, b));
  showLabel('beak', BW(0, 0.98, 0.42), [-150, -330], vis(T.beak - 0.4, T.walk + 0.3));
  showLabel('y18', V(20, 0, 290), [0, -520], vis(T.three - 0.4, T.three + 1.6));
  showLabel('y19', V(0, 0, 100), [0, -460], vis(T.n44 - 0.2, T.l2 - 0.1) * (camera.position.y > 40 ? 1 : 0));
  showLabel('brick', brick.position, [220, -300], vis(T.brick - 0.1, T.push));
  showLabel('snake', snake.localToWorld(V(0, 0, 0)), [230, -300], vis(T.snake - 0.1, T.works + 0.4));
  showLabel('jam', jam.localToWorld(V(0.3, 0, 0)), [200, -330], vis(T.jam + 0.2, T.birds - 0.1));
  showLabel('nope', BW(0, 1.0, 0.4), [-200, -320], vis(T.cant, T.birds - 0.2));
  showLabel('strap', strap.localToWorld(V(0, 0.85, 0.44)), [220, 250], vis(T.clip, T.forget - 0.2));
  showLabel('latch', lockAsm.localToWorld(V(0, -0.072, -0.012)), [-260, 260], vis(T.latch - 0.2, T.when - 0.4));
  showLabel('weight', lockAsm.localToWorld(V(0.022, -0.055, 0.008)), [230, 240], vis(T.weighted ?? (T.upright + 0.6), T.when - 0.4));
  showLabel('catch', BW(0, 0.912, 0.385), [-240, -300], vis(T.latch + 0.3, T.when - 0.4));
  if (trk > 0.5) showLabel('weight', lockAsm.localToWorld(V(0.022, -0.055, 0.008)), [230, 240], vis(T.weight - 0.2, T.falls - 0.1));
  showLabel('trial', V(-3, 1.4, -0.6), [0, -420], vis(T.councils, T.from - 0.2));
  lineup.forEach((b, i) => { const a = b.localToWorld(V(0, 1.12, 0)), q = a.clone().project(camera); const on = Math.max(0, Math.min(1, (0.92 - Math.abs(q.x)) / 0.12));
    showLabel('n' + (i + 1), a, [0, -170], vis(T.from + i * 0.45, T.end + 1) * on); });
};
run(update);
{ const movers = new Set([bin, truck, bird, arm, claw, brick, cloudGrp, suburbs, ...junk, ...flock, ...lineup, ...others.map(o => o.b ?? o)]);
  const statics = STATICS.filter(o => !movers.has(o) && !o.isLight && !o.isCamera);
  const binBody = [], lidParts = [H]; bin.children.forEach(c => { if (c !== H) binBody.push(c); });
  installPhysicsCheck({ update, duration: TL.duration, camera, scene, tol: 0.02,
    groups: { bin: binBody, lid: lidParts, truck: [truck], bird: [bird], junk, arm: [arm], claw: [claw], brick: [brick], world: statics, others: others.map(o => o.b ?? o) },
    pairs: [['bin', 'truck'], ['lid', 'truck'], ['bin', 'world'], ['lid', 'world'], ['bird', 'bin'], ['bird', 'lid'], ['bird', 'world'], ['bird', 'truck'], ['junk', 'truck'], ['junk', 'world'],
            ['lid', 'bin'], ['arm', 'bin'], ['claw', 'bin'], ['brick', 'lid'], ['truck', 'world'], ['truck', 'others'], ['bin', 'others']],
    ground: ['bin', 'lid', 'bird', 'junk', 'truck'], camSolids: ['world', 'truck', 'bin', 'lid', 'others'] }); }
