// SCRIPT 11: How a cut heals itself. (v2: detailed rebuild)
// Kitchen: a jointed hand steadies a tomato, the chef's knife slips, a bead of blood wells on the fingertip.
// Inside: a medical-illustration skin block (painted cross-section: corneum, epidermal cells, rete ridges, dermis collagen, fat
// lobules; 3D hair follicles, sebaceous glands, capillary loops, sweat glands, a cut artery) with true biconcave red cells,
// activating spiky platelets, a fibrin mesh, a drying crust, neutrophils that chase and swallow flagellated bacteria,
// spindle fibroblasts spinning collagen, sprouting vessels, sheets of new skin cells, then the scar.
import * as THREE from 'three';
import { TL, scene, camera, canvasTex, rnd, mat, label, showLabel, run, cue, span, ease, easeOut, smooth, lerp, usePost, setFocus, setVignette, post, aimShadow, speckle } from '../base.js';
import { V, box, cyl, rbox, clouds, camPath, bush } from '../kit.js';
import { sweep, grow, blobGeo, wobble, rbcGeo, plateletGeo, bacterium, skinBump, skinTone, buildHand, tissueShader, phys, fbm3, noise3 } from '../anat.js';
usePost({ ao: true, aoRadius: 0.06, bloom: 0.25, bloomThreshold: 2.2, dof: true });

// =============================== KITCHEN ===============================
clouds([[-30, 10, 40], [20, 16, 50], [60, 6, 40]], -80);
const marbleT = canvasTex(1024, 512, (c, w, h) => { c.fillStyle = '#efeae3'; c.fillRect(0, 0, w, h); speckle(c, w, h, 6000, ['#e2dcd3', '#f8f5f0', '#d8d1c6'], 3);
  for (let i = 0; i < 26; i++) { c.strokeStyle = `rgba(120,112,104,${0.08 + rnd() * 0.25})`; c.lineWidth = 0.6 + rnd() * 2.2; c.beginPath(); let x = rnd() * w, y = rnd() * h; c.moveTo(x, y);
    for (let k = 0; k < 8; k++) { x += 40 + rnd() * 90; y += (rnd() - 0.5) * 90; c.lineTo(x, y); } c.stroke(); } }, [1.5, 1]);
const benchM = phys({ map: marbleT, roughness: 0.18, clearcoat: 0.6, clearcoatRoughness: 0.2 });
box(3, 0.04, 0.72, benchM, 0, 0.9, 0); box(3, 0.86, 0.64, mat({ color: '#2f5f55', roughness: 0.45 }), 0, 0.44, 0.03);
for (const x of [-1.0, 0, 1.0]) { box(0.01, 0.8, 0.005, mat({ color: '#244a42' }), x, 0.45, 0.352); box(0.14, 0.012, 0.012, mat({ color: '#c9c9c9', metalness: 1, roughness: 0.25 }), x + 0.12, 0.78, 0.36); }
const tileC = (bump) => canvasTex(512, 512, (c, w, h) => { c.fillStyle = bump ? '#303030' : '#cfd6d8'; c.fillRect(0, 0, w, h);
  for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { const x = (i + (j % 2) * 0.5) * 128, y = j * 64; c.fillStyle = bump ? '#d0d0d0' : ['#f7f8f6', '#f1f3f1', '#f9faf8'][(rnd() * 3) | 0]; c.beginPath(); c.roundRect(x + 3, y + 3, 122, 58, 5); c.fill(); } }, [4, 2.4], !bump);
box(3, 1.2, 0.04, phys({ map: tileC(false), bumpMap: tileC(true), bumpScale: 1.5, roughness: 0.12, clearcoat: 0.8 }), 0, 1.52, -0.36);
{ const win = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.7), new THREE.MeshBasicMaterial({ color: '#a8d6f7', toneMapped: false })); win.position.set(0.6, 1.62, -0.335); scene.add(win);
  const fr = mat({ color: '#ffffff', roughness: 0.4 }); box(1.1, 0.06, 0.06, fr, 0.6, 1.98, -0.33); box(1.1, 0.06, 0.12, fr, 0.6, 1.26, -0.3); box(0.06, 0.75, 0.06, fr, 0.6, 1.62, -0.33); box(0.06, 0.75, 0.06, fr, 0.07, 1.62, -0.33); box(0.06, 0.75, 0.06, fr, 1.13, 1.62, -0.33);
  cyl(0.06, 0.045, 0.1, mat({ color: '#c46a45', roughness: 0.7 }), 0.35, 1.33, -0.27); bush(0.35, 1.43, -0.27, 0.07, 7); }
// background: bowl of tomatoes, oil bottle, utensil jar
const tomSkin = phys({ color: '#d42b1e', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 });
function tomatoGeo(R) { const g = new THREE.SphereGeometry(R, 48, 32); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(z, x); const k = 1 + 0.035 * Math.cos(a * 6) * (1 - Math.abs(y / R)); p.setXYZ(i, x * k, y * 0.84 - (y > 0 ? 0.08 * R * Math.exp(-((x * x + z * z) / (R * R * 0.08))) : 0), z * k); }
  g.computeVertexNormals(); return g; }
const calyxM = mat({ color: '#3f7a2a', roughness: 0.6 });
function tomato(R, parent = scene) { const g = new THREE.Group(); const b = new THREE.Mesh(tomatoGeo(R), tomSkin); b.castShadow = b.receiveShadow = true; g.add(b);
  const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r = i % 2 ? R * 0.12 : R * 0.42; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const cx = new THREE.Mesh(new THREE.ExtrudeGeometry(st, { depth: R * 0.03, bevelEnabled: true, bevelSize: R * 0.02, bevelThickness: R * 0.02, bevelSegments: 2 }), calyxM); cx.rotation.x = -Math.PI / 2; cx.position.y = R * 0.78; g.add(cx);
  cyl(R * 0.05, R * 0.07, R * 0.22, calyxM, 0, R * 0.88, 0, g, 8); parent.add(g); return g; }
{ const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), phys({ color: '#f4efe6', roughness: 0.15, clearcoat: 1, side: THREE.DoubleSide })); bowl.position.set(-0.45, 1.05, -0.18); bowl.castShadow = true; scene.add(bowl);
  [[-0.47, 1.0, -0.17], [-0.4, 1.0, -0.2], [-0.5, 1.0, -0.22], [-0.44, 1.05, -0.2], [-0.38, 1.0, -0.13]].forEach(([x, y, z]) => tomato(0.04).position.set(x, y, z));
  const bot = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.035, 0], [0.037, 0.02], [0.037, 0.17], [0.02, 0.21], [0.012, 0.24], [0.012, 0.27], [0, 0.27]].map(([a, b]) => new THREE.Vector2(a, b)), 32), phys({ color: '#a8b54a', roughness: 0.05, transparent: true, opacity: 0.85, clearcoat: 1 }));
  bot.position.set(0.42, 0.92, -0.22); scene.add(bot); cyl(0.05, 0.045, 0.14, phys({ color: '#e9e4dc', roughness: 0.2, clearcoat: 1 }), 0.6, 0.99, -0.2);
  for (let i = 0; i < 4; i++) { const u = cyl(0.005, 0.005, 0.24, mat({ color: i % 2 ? '#7a5a3a' : '#bfc3c6', metalness: i % 2 ? 0 : 1, roughness: 0.3 }), 0.6 + (i - 1.5) * 0.015, 1.1, -0.2 + (i % 2) * 0.01); u.rotation.z = (i - 1.5) * 0.12; } }
// chopping board with grain + juice
const woodT = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#c99a63'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 140; i++) { c.strokeStyle = `rgba(${120 + rnd() * 40 | 0},${80 + rnd() * 30 | 0},40,${0.15 + rnd() * 0.3})`; c.lineWidth = 1 + rnd() * 3; c.beginPath(); const y = rnd() * h; c.moveTo(0, y); for (let x = 0; x <= w; x += 32) c.lineTo(x, y + Math.sin(x * 0.01 + i) * 6 + (rnd() - 0.5) * 3); c.stroke(); }
  for (let i = 0; i < 8; i++) { c.fillStyle = 'rgba(200,50,40,0.18)'; c.beginPath(); c.ellipse(200 + rnd() * 200, 200 + rnd() * 150, 10 + rnd() * 25, 6 + rnd() * 12, rnd() * 3, 0, 7); c.fill(); } });
rbox(0.46, 0.022, 0.3, 0.008, phys({ map: woodT, roughness: 0.55, clearcoat: 0.2 }), 0.02, 0.931, 0.04);
const BT = 0.942;   // board top
// the hand (left, claw grip) and the tomato under its fingertips
const skinM = phys({ color: '#e2a487', map: skinTone(), roughness: 0.5, sheen: 0.6, sheenRoughness: 0.4, sheenColor: new THREE.Color('#ffd2bd'), bumpMap: skinBump(), bumpScale: 0.6, clearcoat: 0.08 });
const nailM = phys({ color: '#e8b8a8', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide });
const sleeveM = mat({ color: '#2d4f7c', roughness: 0.85 });
const HL = buildHand({ skinM, nailM, sleeveM, flex: [[0.55, 1.0, 0.45], [0.5, 1.05, 0.45], [0.5, 1.0, 0.45], [0.5, 0.95, 0.4]], thumb: [0.6, 0.4], spread: 0.05 });
const tipAvg = HL.tips.reduce((a, b) => a.add(b), V(0, 0, 0)).multiplyScalar(0.25);
const TR = 0.042; const tomLocal = tipAvg.clone().add(V(0.03, -0.028, -0.004));
const HY = BT + TR * 0.84 - tomLocal.y;   // hand height so the tomato sits on the board
const HP = V(-0.07, HY, 0.03); HL.group.position.copy(HP); scene.add(HL.group);
const tom = tomato(TR); tom.position.copy(tomLocal).add(HP); tom.position.y = BT + TR * 0.84;
// two cut slices on the board, showing the inside (locules + seeds)
const sliceT = canvasTex(256, 256, (c) => { const g = c.createRadialGradient(128, 128, 20, 128, 128, 128); g.addColorStop(0, '#f5856a'); g.addColorStop(0.85, '#e4462f'); g.addColorStop(1, '#c8261a'); c.fillStyle = g; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill();
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; c.fillStyle = '#f9b27c'; c.beginPath(); c.ellipse(128 + Math.cos(a) * 62, 128 + Math.sin(a) * 62, 36, 24, a, 0, 7); c.fill();
    for (let k = 0; k < 7; k++) { c.fillStyle = '#f3dfa0'; c.beginPath(); c.ellipse(128 + Math.cos(a) * (50 + k % 3 * 9), 128 + Math.sin(a) * (50 + k % 3 * 9) + (k - 3) * 4, 5, 3, a, 0, 7); c.fill(); } }
  c.strokeStyle = '#ffb08e'; c.lineWidth = 6; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 - 0.4; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + Math.cos(a) * 110, 128 + Math.sin(a) * 110); c.stroke(); } });
for (const [x, z, r] of [[0.13, 0.07, 0.4], [0.16, 0.0, -0.3]]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.007, 40), [mat({ color: '#d42b1e', roughness: 0.3 }), phys({ map: sliceT, roughness: 0.15, clearcoat: 1 }), phys({ map: sliceT, roughness: 0.15, clearcoat: 1 })]);
  s.position.set(x, BT + 0.004, z); s.rotation.set(0.05, r, 0.03); s.castShadow = s.receiveShadow = true; scene.add(s); }
// chef's knife: extruded blade with a bevel, bolster, riveted handle
const knife = new THREE.Group(); scene.add(knife);
{ const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.17, 0); s.quadraticCurveTo(0.215, 0.004, 0.23, 0.04); s.lineTo(0.0, 0.045); s.lineTo(0, 0);
  const bl = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.0008, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0012, bevelSegments: 2 }), phys({ color: '#eef1f4', metalness: 0.75, roughness: 0.22, clearcoat: 0.6, envMapIntensity: 0.6 }));
  bl.geometry.translate(0, -0.045, -0.0004); bl.rotation.y = -Math.PI / 2; knife.add(bl); bl.castShadow = true;
  rbox(0.006, 0.03, 0.014, 0.003, phys({ color: '#c6cbcf', metalness: 1, roughness: 0.25 }), 0, -0.022, -0.006, knife);
  const hd = rbox(0.016, 0.028, 0.12, 0.008, phys({ color: '#1f1b1a', roughness: 0.35, clearcoat: 0.6 }), 0, -0.02, -0.07, knife); hd.castShadow = true;
  for (const z of [-0.035, -0.07, -0.105]) { const rv = cyl(0.0035, 0.0035, 0.0172, phys({ color: '#d0d4d8', metalness: 1, roughness: 0.2 }), 0, -0.02, z, knife, 12); rv.rotation.z = Math.PI / 2; } }
// ---- slicing set-up: the tomato is already part-sliced (clipped at the cut plane, with a seeded cut face); one more slice falls away
const tomBody = tom.children[0]; const R2 = TR;
const X1 = tom.position.x + 0.012;                                   // last good slice plane
{ tomBody.geometry = tomBody.geometry.clone(); const p = tomBody.geometry.attributes.position, lx = X1 - tom.position.x;   // real cut: flatten everything past the plane
  for (let i = 0; i < p.count; i++) if (p.getX(i) > lx) p.setX(i, lx); tomBody.geometry.computeVertexNormals(); }
const faceR = Math.sqrt(R2 * R2 - (X1 - tom.position.x) ** 2) * 1.03;
const faceM = phys({ map: sliceT, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
{ const f = new THREE.Mesh(new THREE.CircleGeometry(faceR, 48), faceM); f.rotation.y = Math.PI / 2; f.scale.y = 0.84; f.position.set(X1 + 0.0002, tom.position.y, tom.position.z); scene.add(f); }
const slab = new THREE.Group(); scene.add(slab);                     // the falling slice (pivot = its bottom-right edge)
{ const r = Math.sqrt(R2 * R2 - (X1 + 0.005 - tom.position.x) ** 2) * 1.03; const g = new THREE.CylinderGeometry(r, r * 0.97, 0.009, 44); g.rotateZ(-Math.PI / 2);
  const m = new THREE.Mesh(g, [mat({ color: '#d42b1e', roughness: 0.3 }), faceM, faceM]); m.scale.set(1, 0.84, 1); m.position.set(0.0045, r * 0.84, 0); m.castShadow = m.receiveShadow = true; slab.add(m); slab.userData.r = r; }
slab.position.set(X1, BT, tom.position.z);
// ---- where the blade meets the hand: scan the plane x = XS from above; the highest skin it meets is where it bites
scene.updateMatrixWorld(true);
const idx = HL.joints[0];
const XS = idx[2].clone().lerp(idx[3], 0.3).add(HP).x;
const ray = new THREE.Raycaster(); const handMeshes = [HL.group.children[1], HL.group.children[2]];   // index finger + its nail
const hitAt = (x, z) => { ray.set(V(x, 1.4, z), V(0, -1, 0)); return ray.intersectObjects(handMeshes, false)[0]; };
let best = null; for (let z = -0.06; z <= 0.13; z += 0.0008) { const h = hitAt(XS, z); if (h && (!best || h.point.y > best.point.y)) best = h; }
const TIP = best.point.clone(); const nZ = best.face.normal.clone().transformDirection(best.object.matrixWorld).normalize();
const dI = V(1, 0, 0).addScaledVector(nZ, -nZ.x).normalize(), bI = V(0, 0, 1);
const CC = TIP.clone(), RS = 0.009;
// ---- the wound lives in a group that moves with the hand when it flinches
const woundG = new THREE.Group(); scene.add(woundG);
const cutM = phys({ color: '#6e0710', roughness: 0.25, clearcoat: 1, transparent: true, opacity: 0 });
const cutPts = []; for (let i = 0; i <= 14; i++) { const z = TIP.z - 0.0035 + 0.007 * i / 14; const h = hitAt(XS + 0.0002 * Math.sin(i * 1.7), z); if (h && Math.abs(h.point.y - TIP.y) < 0.006) cutPts.push(h.point.clone().addScaledVector(h.face.normal.clone().transformDirection(h.object.matrixWorld), 0.00015)); }
const cutLine = new THREE.Mesh(sweep(cutPts, (u) => 0.00035 * Math.pow(Math.sin(Math.PI * u), 0.7) + 0.00006, { seg: 40, sides: 8, up: V(1, 0, 0) }), cutM); woundG.add(cutLine);
const bloodM = phys({ color: '#9a0c14', roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02 });
const drop = new THREE.Mesh(new THREE.SphereGeometry(0.0022, 24, 16), bloodM); woundG.add(drop);
// trickle: let a bead run downhill over the skin (project gravity onto the surface, re-snap each step)
const flow = [TIP.clone()]; { let p = TIP.clone(), n = nZ.clone(); const back = new THREE.Raycaster();
  for (let i = 0; i < 9; i++) { const g = V(0, -1, 0).addScaledVector(n, n.y).normalize(); const q = p.clone().addScaledVector(g, 0.0014); back.set(q.clone().addScaledVector(n, 0.004), n.clone().negate());
    const h = back.intersectObjects(handMeshes, false)[0]; if (!h || h.distance > 0.007) break; n = h.face.normal.clone().transformDirection(h.object.matrixWorld).normalize(); p = h.point.clone(); flow.push(p.clone().addScaledVector(n, 0.0005)); } }
const trickle = new THREE.Mesh(sweep(flow, (u) => 0.0008 * (1 - 0.35 * u) + 0.0003, { seg: 30, sides: 8, capEnd: 0.25, capStart: 0.1 }), bloodM); woundG.add(trickle);
// ending props: tiny crusted scab on the fingertip, a picking finger, a road-works barrier
const scabTip = new THREE.Mesh(blobGeo(0.003, 3, 0.2, 3, 2, [1.5, 0.75, 0.28]), phys({ color: '#5e2116', roughness: 0.9, clearcoat: 0.1 }));
{ const Xc = V(0, 0, 1).addScaledVector(nZ, -nZ.z).normalize(); scabTip.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Xc, V(0, 0, 0).crossVectors(nZ, Xc), nZ)); }
scabTip.position.copy(TIP).addScaledVector(nZ, 0.0003); scene.add(scabTip);
// the other hand reaches in, index finger out, to pick at the scab
const HR = buildHand({ skinM, nailM, sleeveM: mat({ color: '#7d3b3b', roughness: 0.85 }), flex: [[0.05, 0.12, 0.08], [1.1, 1.5, 0.9], [1.15, 1.5, 0.9], [1.1, 1.4, 0.85]], thumb: [0.9, 0.6], spread: 0.03 });
const H2 = new THREE.Group(); H2.add(HR.group); scene.add(H2);
{ const A = V(-0.75, -0.42, -0.5).normalize(); const Y = V(0, 1, 0).addScaledVector(A, -A.y).normalize(); const Z = V(0, 0, 0).crossVectors(A, Y);
  H2.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(A, Y, Z)); HR.group.position.copy(HR.tips[0]).negate(); H2.userData.X = A.clone().negate(); }
const sign = new THREE.Group(); scene.add(sign);
{ const st = canvasTex(128, 32, (c, w, h) => { for (let i = -2; i < 12; i++) { c.fillStyle = i % 2 ? '#1d1d1f' : '#FFA51F'; c.beginPath(); c.moveTo(i * 12, 0); c.lineTo(i * 12 + 12, 0); c.lineTo(i * 12 + 24, h); c.lineTo(i * 12 + 12, h); c.fill(); } });
  box(0.016, 0.004, 0.0008, new THREE.MeshBasicMaterial({ map: st, toneMapped: false }), 0, 0.009, 0, sign); for (const s of [1, -1]) { box(0.0009, 0.009, 0.0009, mat({ color: '#eee' }), s * 0.006, 0.0045, 0, sign); box(0.004, 0.0008, 0.003, mat({ color: '#333' }), s * 0.006, 0.0004, 0, sign); }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.0012, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffb020', toneMapped: false })); lamp.position.set(0.006, 0.0118, 0); sign.add(lamp); }

// =============================== INSIDE THE SKIN ===============================
const W0 = V(0, 40, 0);
const SG = new THREE.Group(); SG.position.copy(W0); scene.add(SG);
SG.add(new THREE.Mesh(new THREE.SphereGeometry(18, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false,
  vertexShader: 'varying vec3 vd; void main(){ vd = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'varying vec3 vd; void main(){ vec3 a = vec3(0.30,0.11,0.15), b = vec3(0.07,0.03,0.06); gl_FragColor = vec4(mix(b, a, smoothstep(-0.6, 0.8, vd.y) * (0.6 + 0.4 * vd.z)), 1.0); }' })));
{ const key = new THREE.PointLight('#fff1e4', 34, 24); key.position.set(2.2, 3.2, 6.5); SG.add(key);
  const rim = new THREE.PointLight('#bcd6ff', 22, 14); rim.position.set(-2.5, 2.8, -1.5); SG.add(rim);
  const low = new THREE.PointLight('#ff9a8a', 10, 10); low.position.set(0, -3.2, 3.5); SG.add(low);
  SG.add(new THREE.HemisphereLight('#ffffff', '#5a3040', 0.9)); }
const NW = 0.62, ND = 1.32, Z0 = -2.4, ZD = 2.4, VY = -0.95, FATY = -1.85, BOT = -2.9;
const jag = (y, s) => 0.022 * noise3(y * 9, s * 4, 1) + 0.012 * noise3(y * 31, s * 7, 2);
const xw = (y, s = 1) => (y < -ND ? 0 : NW * (1 + y / ND)) + (y < -ND + 0.05 ? 0 : jag(y, s));   // wall distance from centre at height y
const junc = (x) => -0.2 - 0.045 * Math.sin(x * 7.5 + 0.3) - 0.015 * Math.sin(x * 19);

// ---- painted cross-section for the cut face (x -3.2..3.2, y BOT..0.12) ----
const XA = -3.2, XB = 3.2, YA = BOT, YB = 0.12, TW = 2048, TH = 1024;
const px = (x) => (x - XA) / (XB - XA) * TW, py = (y) => (YB - y) / (YB - YA) * TH, pu = TW / (XB - XA);
const faceTex = canvasTex(TW, TH, (c) => {
  let g = c.createLinearGradient(0, py(-0.2), 0, py(FATY)); g.addColorStop(0, '#f6c0b2'); g.addColorStop(0.25, '#eeaa9d'); g.addColorStop(1, '#de8f86'); c.fillStyle = g; c.fillRect(0, 0, TW, TH);
  for (let i = 0; i < 2600; i++) { const x = rnd() * TW, y = py(-0.32 - rnd() * 1.5), L = 20 + rnd() * 70, a = (rnd() - 0.5) * 0.7;
    c.strokeStyle = rnd() > 0.5 ? `rgba(255,222,214,${0.25 + rnd() * 0.35})` : `rgba(190,100,96,${0.15 + rnd() * 0.25})`; c.lineWidth = 1.5 + rnd() * 4; c.beginPath(); c.moveTo(x, y);
    c.bezierCurveTo(x + L * 0.33, y + Math.sin(a) * L * 0.3 + 6, x + L * 0.66, y + Math.sin(a) * L * 0.6 - 6, x + L, y + Math.sin(a) * L); c.stroke(); }
  for (let i = 0; i < 900; i++) { const x = rnd() * TW, y = py(junc((x / pu) + XA) - 0.02 - rnd() * 0.14); c.strokeStyle = `rgba(255,235,228,${0.3 + rnd() * 0.3})`; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 8, y + (rnd() - 0.5) * 14, x + 18, y + (rnd() - 0.5) * 10); c.stroke(); }
  for (let i = 0; i < 420; i++) { const x = rnd() * TW, y = py(-0.28 - rnd() * 1.52); c.fillStyle = `rgba(110,60,120,${0.45 + rnd() * 0.3})`; c.beginPath(); c.ellipse(x, y, 4 + rnd() * 4, 1.6 + rnd(), (rnd() - 0.5) * 0.6, 0, 7); c.fill(); }
  const vess = (y, r, cIn, cOut, cWall) => { g = c.createLinearGradient(0, py(y + r), 0, py(y - r)); g.addColorStop(0, cWall); g.addColorStop(0.15, cOut); g.addColorStop(0.5, cIn); g.addColorStop(0.85, cOut); g.addColorStop(1, cWall); c.fillStyle = g; c.fillRect(0, py(y + r), TW, py(y - r) - py(y + r)); };
  vess(VY, 0.15, '#4a060c', '#7d1018', '#c45060'); vess(-1.5, 0.1, '#2c1238', '#4b2350', '#9a6f9e');
  const fy = (x) => FATY + 0.06 * Math.sin(x * 3);
  c.fillStyle = '#f3d27a'; c.beginPath(); c.moveTo(0, TH); for (let X = 0; X <= TW; X += 8) c.lineTo(X, py(fy(X / pu + XA))); c.lineTo(TW, TH); c.fill();
  for (let j = 0; j < 14; j++) for (let i = 0; i < 64; i++) { const x = i * 33 + (j % 2) * 16 + (rnd() - 0.5) * 10, y = py(fy(x / pu + XA)) + 18 + j * 30 + (rnd() - 0.5) * 8; if (y > TH + 20) continue;
    const r = 13 + rnd() * 5; const gg = c.createRadialGradient(x - 4, y - 4, 2, x, y, r); gg.addColorStop(0, '#fff7d8'); gg.addColorStop(0.7, '#f8de8a'); gg.addColorStop(1, '#e2b85a'); c.fillStyle = gg;
    c.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2 + j; const rr = r * (0.9 + rnd() * 0.15); c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill(); c.strokeStyle = 'rgba(205,150,90,0.8)'; c.lineWidth = 1.5; c.stroke(); }
  c.strokeStyle = 'rgba(214,120,120,0.75)'; c.lineWidth = 4; for (let i = 0; i < 12; i++) { let x = rnd() * TW, y = py(FATY); c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (rnd() - 0.5) * 70; y += 40; c.lineTo(x, y); } c.stroke(); }
  c.fillStyle = '#efcdb8'; c.beginPath(); c.moveTo(0, 0); for (let X = 0; X <= TW; X += 6) c.lineTo(X, py(junc(X / pu + XA))); c.lineTo(TW, 0); c.fill();
  for (let X = 0; X <= TW; X += 9) { const x0 = X / pu + XA, y0 = junc(x0), y1 = junc(x0 + 0.01), ang = Math.atan2(-(y1 - y0) * pu, 0.01 * pu); const cx = X, cy = py(y0) - 9;
    c.save(); c.translate(cx, cy); c.rotate(ang); c.fillStyle = '#e8b79c'; c.strokeStyle = '#c98f74'; c.lineWidth = 1; c.beginPath(); c.ellipse(0, 0, 4.4, 9, 0, 0, 7); c.fill(); c.stroke();
    c.fillStyle = '#6f4a78'; c.beginPath(); c.ellipse(0, 1.5, 2.6, 4.2, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(110,60,30,0.85)'; c.beginPath(); c.ellipse(0, -4.5, 3, 1.8, 0, 0, 7); c.fill(); c.restore(); }
  for (let pass = 0; pass < 2; pass++) for (let X = 0; X < TW; X += 14) for (let Y = py(0.0) + 6; Y < TH; Y += 13) {
    const x = X + (rnd() - 0.5) * 7 + (pass ? 7 : 0), y = Y + (rnd() - 0.5) * 5 + (pass ? 6 : 0); const yy = YB - y / TH * (YB - YA), jy = junc(x / pu + XA); if (yy < jy + 0.05) break;
    const f = Math.min(1, (yy - jy) / (-jy)); const rx = 7 + f * 3, ry = Math.max(2.2, 6.5 - f * 4.5);
    c.fillStyle = f > 0.8 ? '#f6e1cf' : f > 0.6 ? '#f0d3bd' : '#efcab3'; c.strokeStyle = f > 0.6 ? '#d9b49b' : '#cf9e86'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, rx, ry, (rnd() - 0.5) * 0.3, 0, 7); c.fill(); c.stroke();
    if (f < 0.75) { c.fillStyle = `rgba(110,72,125,${0.85 - f * 0.6})`; c.beginPath(); c.ellipse(x, y, 2.4, Math.max(1.2, ry * 0.5), 0, 0, 7); c.fill(); }
    if (f > 0.55 && f < 0.8) { c.fillStyle = 'rgba(90,60,80,0.6)'; for (let k = 0; k < 3; k++) c.fillRect(x + (rnd() - 0.5) * rx, y + (rnd() - 0.5) * ry, 1.5, 1.5); } }
  c.strokeStyle = 'rgba(240,215,195,0.9)'; for (let k = 0; k < 6; k++) { c.lineWidth = 2; c.beginPath(); c.moveTo(0, py(-0.004 - k * 0.006)); for (let X = 0; X <= TW; X += 20) c.lineTo(X, py(-0.004 - k * 0.006) + (rnd() - 0.5) * 2); c.stroke(); }
  c.fillStyle = 'rgba(255,248,240,0.6)'; c.fillRect(0, py(0.0) - 2, TW, 4);
}, [1, 1]);
faceTex.wrapS = faceTex.wrapT = THREE.ClampToEdgeWrapping; faceTex.repeat.set(1 / (XB - XA), 1 / (YB - YA)); faceTex.offset.set(-XA / (XB - XA), -YA / (YB - YA));
const capM = phys({ map: faceTex, bumpMap: faceTex, bumpScale: 2.0, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.4, emissive: '#ff2a2a', emissiveIntensity: 0 });
const U = { uInfl: { value: 0 }, uBlood: { value: 0 }, uNW: { value: NW }, uND: { value: ND }, uVY: { value: VY } };
const sideM = tissueShader(phys({ color: '#ffffff', roughness: 0.6, clearcoat: 0.3, clearcoatRoughness: 0.5 }), `
  float j = -0.2 - 0.045*sin(vLp.x*7.5+0.3) - 0.015*sin(vLp.x*19.0);
  float n = fbm(vLp*14.0); float fy = ${FATY.toFixed(2)} + 0.06*sin(vLp.x*3.0);
  vec3 corn = vec3(0.95,0.85,0.76), epi = vec3(0.92,0.74,0.62), pap = vec3(0.95,0.68,0.62), ret = vec3(0.86,0.52,0.50), fat = vec3(0.96,0.83,0.46);
  col = vLp.y > -0.03 ? corn : (vLp.y > j ? epi : (vLp.y > fy ? mix(ret, pap, smoothstep(j-0.35, j, vLp.y)) : fat));
  col *= 0.86 + 0.28*n;
  if (vLp.y < j && vLp.y > fy) col *= 0.9 + 0.14*sin(vLp.y*80.0 + vLp.z*9.0 + 8.0*fbm(vLp*3.0));
  if (vLp.y < fy) col *= 0.85 + 0.2*smoothstep(0.2, 0.6, vnoise(vLp*26.0));
  if (vLp.y > -0.012) col *= 0.88 + 0.12*smoothstep(0.25, 0.55, vnoise(vLp*140.0));
  float wd = abs(vLp.x) - uNW*(1.0 + vLp.y/uND);
  float bl = (1.0 - smoothstep(0.0, 0.1, wd)) * step(-uND-0.05, vLp.y) * uBlood;
  col = mix(col, vec3(0.42,0.03,0.05), clamp(bl*(0.55+0.6*n), 0.0, 1.0));
  col = mix(col, col*vec3(1.25,0.6,0.58), uInfl * step(vLp.y, j));
  float vd = length(vec2(vLp.z + 0.02, vLp.y - uVY));
  if (wd < 0.05) { col = mix(col, vec3(0.78,0.2,0.24), 1.0 - smoothstep(0.15, 0.17, vd)); col = mix(col, vec3(0.22,0.01,0.03), 1.0 - smoothstep(0.11, 0.125, vd)); }
`, U);
const halves = [];
for (const s of [-1, 1]) {
  const pts = []; pts.push([s * 3.2, BOT], [s * 3.2, 0]);
  for (let x = 3.2; x > xw(0, s) + 0.01; x -= 0.05) pts.push([s * x, 0.006 * noise3(x * 6, s, 3)]);
  for (let y = 0; y >= -ND; y -= 0.02) pts.push([s * xw(y, s), y]);
  pts.push([0, -ND], [0, BOT]);
  if (s > 0) pts.reverse();
  const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: ZD, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, Z0);
  const m = new THREE.Mesh(g, [capM, sideM]); m.receiveShadow = true; m.castShadow = true; SG.add(m); halves.push(m);
}
// ---- 3D anatomy embedded in the face (bulging relief) ----
const embedded = new THREE.Group(); SG.add(embedded);
const vesWallM = phys({ color: '#c33c48', roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.15 });
for (const s of [-1, 1]) for (const dy of [0.15, -0.15]) { const x0 = xw(VY + dy * 0.6, s) + 0.01, pts = []; for (let x = x0; x < 3.3; x += 0.2) pts.push(V(s * x, VY + dy + 0.006 * Math.sin(x * 5), 0.01));
  const m = new THREE.Mesh(sweep(pts, () => 0.028, { seg: 60, sides: 10, up: V(0, 0, 1) }), vesWallM); m.castShadow = true; embedded.add(m); }
const veinM = phys({ color: '#7a4f8c', roughness: 0.3, clearcoat: 0.8 });
for (const dy of [0.1, -0.1]) { const pts = []; for (let x = -3.3; x <= 3.3; x += 0.2) pts.push(V(x, -1.5 + dy + 0.01 * Math.sin(x * 4), 0.01)); embedded.add(new THREE.Mesh(sweep(pts, () => 0.02, { seg: 80, sides: 8, up: V(0, 0, 1) }), veinM)); }
const capA = phys({ color: '#d2303c', roughness: 0.3, clearcoat: 0.8 }), capV = phys({ color: '#8e4a8e', roughness: 0.3, clearcoat: 0.8 });
for (let x = -3.0; x < 3.05; x += 0.42) { if (Math.abs(x) < NW + 0.25) continue; const top = junc(x) - 0.02; const s2 = 0.035;
  embedded.add(new THREE.Mesh(sweep([V(x - s2, VY + 0.17, 0.0), V(x - s2 - 0.02, (VY + top) / 2, 0.01), V(x - s2 * 0.5, top, 0.012), V(x + s2 * 0.5, top, 0.012)], () => 0.013, { seg: 30, sides: 6, up: V(0, 0, 1) }), capA));
  embedded.add(new THREE.Mesh(sweep([V(x + s2 * 0.5, top, 0.012), V(x + s2 + 0.02, (VY + top) / 2, 0.01), V(x + s2, -1.42, 0.0)], () => 0.012, { seg: 30, sides: 6, up: V(0, 0, 1) }), capV)); }
const folM = phys({ color: '#efc3b0', roughness: 0.4, clearcoat: 0.6 }), hairM = phys({ color: '#3a2418', roughness: 0.35, clearcoat: 0.8 }), sebM = phys({ color: '#fbefc8', roughness: 0.25, clearcoat: 1, sheen: 0.5 }), musM = phys({ color: '#c9646a', roughness: 0.5 });
for (const [x, s] of [[-1.2, -1], [1.3, 1], [-2.5, -1], [2.6, 1]]) {
  const base = V(x - s * 0.25, -1.45, 0.02), top = V(x + s * 0.12, 0, 0.02);
  const fm = new THREE.Mesh(sweep([base, base.clone().lerp(top, 0.5).add(V(0, 0, 0.01)), top], (u) => 0.085 * (1 - 0.35 * u) * (u < 0.12 ? 1.25 : 1), { seg: 40, sides: 16, capStart: 0.1, up: V(0, 0, 1) }), folM); fm.scale.z = 0.6; embedded.add(fm);
  const bulb = new THREE.Mesh(blobGeo(0.12, 3, 0.08, 3, x), folM); bulb.position.copy(base); bulb.scale.z = 0.6; embedded.add(bulb);
  const pap = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), capA); pap.position.copy(base).add(V(0, -0.03, 0.04)); embedded.add(pap);
  const dir = top.clone().sub(base).normalize(); const out = top.clone().addScaledVector(dir, 0.55).add(V(s * 0.15, 0, 0.25));
  const hs = new THREE.Mesh(sweep([base.clone().add(V(0, 0.05, 0.05)), base.clone().lerp(top, 0.5).add(V(0, 0, 0.05)), top.clone().add(V(0, 0, 0.05)), out], (u) => 0.026 * (1 - 0.5 * u), { seg: 50, sides: 8, capEnd: 0.03 }), hairM); hs.castShadow = true; embedded.add(hs);
  for (let k = 0; k < 7; k++) { const sb = new THREE.Mesh(new THREE.SphereGeometry(0.045 + 0.015 * noise3(k, x, 0), 14, 10), sebM); sb.position.copy(base.clone().lerp(top, 0.62)).add(V(-s * (0.1 + (k % 3) * 0.05), (Math.floor(k / 3) - 1) * 0.06, 0.02)); sb.scale.z = 0.6; embedded.add(sb); }
  embedded.add(new THREE.Mesh(sweep([base.clone().lerp(top, 0.4).add(V(-s * 0.06, 0, 0.02)), V(x - s * 0.38, -0.5, 0.02), V(x - s * 0.5, junc(x - s * 0.5) - 0.03, 0.02)], (u) => 0.022 * (1 - 0.4 * u), { seg: 20, sides: 6 }), musM));
}
const ductM = phys({ color: '#f1c8d0', roughness: 0.35, clearcoat: 0.7 });
for (const x of [-2.0, 2.05]) { const pts = []; for (let i = 0; i <= 80; i++) { const a = i * 0.55; pts.push(V(x + 0.11 * Math.cos(a) + 0.02 * Math.sin(i), -2.05 + 0.1 * Math.sin(a) + i * 0.0015, 0.04 + 0.02 * Math.sin(a * 0.5))); }
  embedded.add(new THREE.Mesh(sweep(pts, () => 0.02, { seg: 240, sides: 6 }), ductM));
  const d = []; for (let i = 0; i <= 20; i++) { const y = -1.9 + i / 20 * 1.9; d.push(V(x + 0.05 * Math.sin(i * 0.9), y, 0.02)); } embedded.add(new THREE.Mesh(sweep(d, () => 0.016, { seg: 60, sides: 6 }), ductM)); }
{ const nM = phys({ color: '#f2d36b', roughness: 0.35, clearcoat: 0.5 }); const pts = []; for (let x = -3.3; x <= 3.3; x += 0.3) pts.push(V(x, -1.72 + 0.05 * Math.sin(x * 2), 0.02)); embedded.add(new THREE.Mesh(sweep(pts, () => 0.028, { seg: 80, sides: 8 }), nM));
  for (const x of [-2.2, -1.6, 1.7, 2.3]) embedded.add(new THREE.Mesh(sweep([V(x, -1.72, 0.02), V(x + 0.1, -1.2, 0.02), V(x + 0.05, -0.6, 0.02), V(x + 0.12, junc(x) - 0.03, 0.02)], (u) => 0.014 * (1 - 0.6 * u), { seg: 30, sides: 6 }), nM)); }
{ const fG = blobGeo(1, 2, 0.1, 2, 4); const fM = phys({ color: '#f6d77c', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1, sheen: 0.4 });
  const im = new THREE.InstancedMesh(fG, fM, 160); const o = new THREE.Object3D(); let n = 0;
  for (let i = 0; i < 400 && n < 160; i++) { const x = (rnd() * 2 - 1) * 3.1, y = FATY - 0.12 - rnd() * 0.95; o.position.set(x, y, 0); const r = 0.07 + rnd() * 0.05; o.scale.set(r, r * 0.95, r * 0.5); o.rotation.set(rnd() * 3, rnd() * 3, 0); o.updateMatrix(); im.setMatrixAt(n++, o.matrix); }
  im.count = n; im.castShadow = true; embedded.add(im); }
const flapM = phys({ color: '#f1d6c2', roughness: 0.5, clearcoat: 0.3, side: THREE.DoubleSide });
for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const z = -0.2 - k * 0.3 + noise3(k, s, 0) * 0.05; const f = new THREE.Mesh(new THREE.PlaneGeometry(0.06 + 0.04 * Math.abs(noise3(k, s, 1)), 0.12, 2, 4), flapM);
  const p = f.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.06; p.setZ(i, -y * y * 2.5); } f.geometry.computeVertexNormals();
  f.position.set(s * (xw(0, s) - 0.01), 0.04, z); f.rotation.set(-Math.PI / 2, 0, 0); f.rotateY(s * 0.9); SG.add(f); }

// ---- the wound fills: blood pool -> clot ; collagen tissue rising ----
const notch = new THREE.Shape([new THREE.Vector2(-NW - 0.04, 0.02), new THREE.Vector2(NW + 0.04, 0.02), new THREE.Vector2(0, -ND - 0.04)]);
const notchGeo = new THREE.ExtrudeGeometry(notch, { depth: ZD - 0.02, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.0, bevelSegments: 3 }); notchGeo.translate(0, 0, Z0 + 0.01);
const poolTop = new THREE.Plane(V(0, -1, 0), 0), poolBot = new THREE.Plane(V(0, 1, 0), 0), colTop = new THREE.Plane(V(0, -1, 0), 0);
const poolM = phys({ color: '#7d0a14', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.6, clippingPlanes: [poolTop, poolBot], depthWrite: false });
const pool = new THREE.Mesh(notchGeo, poolM); pool.renderOrder = 2; SG.add(pool);
const granT = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#eaa79c'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) { const x = rnd() * w, y = rnd() * h, L = 20 + rnd() * 50; c.strokeStyle = rnd() > 0.4 ? `rgba(255,232,224,${0.3 + rnd() * 0.4})` : `rgba(196,92,92,${0.2 + rnd() * 0.3})`; c.lineWidth = 1 + rnd() * 3;
    c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + L / 3, y + (rnd() - 0.5) * 12, x + 2 * L / 3, y + (rnd() - 0.5) * 12, x + L, y + (rnd() - 0.5) * 8); c.stroke(); }
  for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(200,40,50,${0.25 + rnd() * 0.3})`; c.beginPath(); c.arc(rnd() * w, rnd() * h, 2 + rnd() * 4, 0, 7); c.fill(); }
  for (let i = 0; i < 120; i++) { c.fillStyle = 'rgba(110,60,120,0.6)'; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 5, 2, rnd() * 0.5, 0, 7); c.fill(); } }, [1.6, 1.6]);
const colFillM = phys({ map: granT, bumpMap: granT, bumpScale: 2, roughness: 0.45, sheen: 0.6, sheenColor: new THREE.Color('#ffe0d8'), clearcoat: 0.5, clippingPlanes: [colTop] });
const colFill = new THREE.Mesh(notchGeo, colFillM); SG.add(colFill);
// ---- red blood cells ----
const rbcM = phys({ color: '#c8141f', roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.25, sheen: 0.6, sheenColor: new THREE.Color('#ff7070') });
const NR = 190; const rbc = new THREE.InstancedMesh(rbcGeo(0.052), rbcM, NR); rbc.castShadow = true; SG.add(rbc);
const RB = Array.from({ length: NR }, (_, i) => { const y = -0.06 - rnd() * (ND * 0.92); const lim = Math.max(0.02, xw(y) - 0.07);
  return { s: i % 2 ? 1 : -1, a: rnd(), lane: (rnd() - 0.5) * 0.16, rest: V((rnd() * 2 - 1) * lim, y, -0.45 + rnd() * 0.62), rx: rnd() * 6, ry: rnd() * 6, sp: 0.7 + rnd() * 0.5 }; });
// ---- platelets ----
const platM = phys({ color: '#f3e3a6', roughness: 0.35, clearcoat: 0.6, sheen: 0.8, sheenColor: new THREE.Color('#fff3c0'), emissive: '#e8c060', emissiveIntensity: 0.12 });
const PL = Array.from({ length: 54 }, (_, i) => { const s = i % 2 ? 1 : -1; const near = rnd() < 0.6; const y = near ? VY + (rnd() - 0.5) * 0.5 : -0.08 - rnd() * 1.1;
  const m = new THREE.Mesh(plateletGeo(0.03, 10 + (i % 4), i), platM); m.castShadow = true; SG.add(m);
  return { m, s, y, z: -0.35 + rnd() * 0.5, o: rnd(), clump: rnd(), rx: rnd() * 6 }; });
// ---- fibrin mesh ----
const fibM = phys({ color: '#f7edc6', roughness: 0.35, clearcoat: 0.5, emissive: '#ffe9a8', emissiveIntensity: 0.22, transparent: true, opacity: 1 });
const FB = Array.from({ length: 120 }, (_, i) => { const y1 = -0.03 - rnd() * ND * 0.95, y2 = Math.min(-0.03, y1 + (rnd() - 0.5) * 0.6); const z1 = -0.5 + rnd() * 0.68, z2 = z1 + (rnd() - 0.5) * 0.4;
  const a = V(-xw(y1) + 0.01, y1, z1), b = V(xw(y2) - 0.01, y2, z2); if (i % 3 === 0) { b.lerp(a, 0.3 + rnd() * 0.3); b.z += (rnd() - 0.5) * 0.3; }
  const mid = a.clone().lerp(b, 0.5).add(V(0, -0.03 - rnd() * 0.05, (rnd() - 0.5) * 0.08)); const r = 0.0028 + rnd() * 0.0018;
  const m = new THREE.Mesh(sweep(i % 2 ? [a, mid, b] : [b, mid, a], () => r, { seg: 24, sides: 5 }), fibM); SG.add(m); return { m, o: rnd() }; });
// ---- scab crust ----
const crustT = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#7a2a1c'; c.fillRect(0, 0, w, h); speckle(c, w, h, 9000, ['#4a160f', '#923826', '#5e1d14', '#b0533a', '#3a0f0a'], 4);
  c.strokeStyle = 'rgba(25,6,4,0.85)'; for (let i = 0; i < 40; i++) { c.lineWidth = 1 + rnd() * 2.5; c.beginPath(); let x = rnd() * w, y = rnd() * h; c.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rnd() - 0.5) * 60; y += (rnd() - 0.5) * 60; c.lineTo(x, y); } c.stroke(); } }, [2, 2]);
const scabM = phys({ map: crustT, bumpMap: crustT, bumpScale: 3, color: '#ff5a5a', roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.1, transparent: true, opacity: 0 });
const scabG = new THREE.Group(); SG.add(scabG);
{ const g = new THREE.BoxGeometry(1.0, 1.0, 1.0, 64, 6, 64); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) * (2 * NW + 0.36), y = p.getY(i), z = p.getZ(i) * (ZD - 0.04); const ex = Math.max(0, 1 - Math.abs(x) / (NW + 0.18));
    const top = 0.035 + 0.09 * Math.sqrt(ex) + 0.04 * fbm3(x * 5, z * 5, 1) * ex, bot = -0.03 - 0.03 * ex;
    p.setXYZ(i, x * (1 + 0.04 * noise3(z * 3, 0, 0)), y > 0 ? top : bot, z + Z0 / 2); }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, scabM); m.castShadow = m.receiveShadow = true; scabG.add(m); }
// ---- germs ----
const germM = phys({ color: '#7cc44a', roughness: 0.3, clearcoat: 0.8, sheen: 0.5, emissive: '#2e7a18', emissiveIntensity: 0.25 }), flM = mat({ color: '#b8e08a', roughness: 0.5 });
const coccM = phys({ color: '#9a62c8', roughness: 0.3, clearcoat: 0.8, emissive: '#4a2070', emissiveIntensity: 0.25 });
const GERMS = [];
for (let i = 0; i < 12; i++) { const y = -0.18 - rnd() * 0.85; const lim = Math.max(0.05, xw(y) - 0.12); let g;
  if (i % 4 === 3) { g = new THREE.Group(); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 10), coccM); b.position.set(k * 0.04 - 0.06, 0.006 * Math.sin(k * 2), 0); g.add(b); } }
  else g = bacterium(germM, flM, 0.075, 0.019);
  g.userData.p = V((rnd() * 2 - 1) * lim, y, 0.12 + rnd() * 0.08); g.userData.r = rnd() * 6; SG.add(g); GERMS.push(g); }
// ---- neutrophils ----
const wbcM = phys({ color: '#e4e1f0', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.15, sheen: 1, sheenColor: new THREE.Color('#c8d4ff'), transparent: true, opacity: 0.58, depthWrite: false });
const nucM = phys({ color: '#6a3c92', roughness: 0.35, clearcoat: 0.5 }), granM = mat({ color: '#e7a6c8', roughness: 0.5 });
const WBC = [0, 1, 2].map(i => { const g = new THREE.Group(); const geo = blobGeo(0.12, 4, 0.06, 2, i * 3); const mem = new THREE.Mesh(geo, wbcM); mem.renderOrder = 3; g.add(mem);
  const lobes = [V(-0.045, 0.01, 0), V(0.0, -0.02, 0.01), V(0.045, 0.012, -0.005)]; lobes.forEach(p => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 12), nucM); l.position.copy(p); l.scale.set(1, 0.8, 0.8); g.add(l); });
  g.add(new THREE.Mesh(sweep(lobes, () => 0.012, { seg: 20, sides: 6 }), nucM));
  for (let k = 0; k < 26; k++) { const d = V(noise3(k, i, 1), noise3(i, k, 2), noise3(1, i, k)).normalize().multiplyScalar(0.06 + 0.04 * Math.abs(noise3(k, k, i))); const gr = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 5), granM); gr.position.copy(d); g.add(gr); }
  g.userData = { mem, base: Float32Array.from(geo.attributes.position.array) }; SG.add(g); return g; });
// ---- fibroblasts + collagen ----
const colM = phys({ color: '#fbe2d8', roughness: 0.35, sheen: 1, sheenColor: new THREE.Color('#ffffff'), clearcoat: 0.5, emissive: '#ffcabb', emissiveIntensity: 0.08 });
const NC = 30; const COL = [];
for (let k = 0; k < NC; k++) { const y = -ND + 0.08 + (k / (NC - 1)) * (ND - 0.3) + (rnd() - 0.5) * 0.03; const w = xw(y) - 0.02; const z0 = 0.05 + rnd() * 0.13; const s = k % 2 ? 1 : -1; const strands = [];
  for (let q = 0; q < 3; q++) { const pts = []; for (let i = 0; i <= 30; i++) { const u = i / 30, x = s * (-w + 2 * w * u), ph = u * 22 + q * 2.09;
      pts.push(V(x, y + 0.018 * Math.sin(u * 9 + k) + 0.011 * Math.cos(ph), z0 + 0.011 * Math.sin(ph) + 0.04 * Math.sin(u * 4 + k))); }
    const m = new THREE.Mesh(sweep(pts, () => 0.0075, { seg: 90, sides: 5 }), colM); m.castShadow = true; SG.add(m); strands.push(m); }
  COL.push({ strands, y, s, z0, w }); }
const fibroM = phys({ color: '#e7a2c6', roughness: 0.35, clearcoat: 0.6, sheen: 0.8, sheenColor: new THREE.Color('#ffd8ee') });
const FIBRO = [3, 8, 13, 18, 23, 27].map((k, i) => { const g = new THREE.Group(); const body = new THREE.Mesh(sweep([V(-0.2, 0, 0), V(-0.08, 0.02, 0), V(0.06, -0.01, 0), V(0.2, 0.012, 0)], (u) => 0.05 * Math.pow(Math.sin(Math.PI * u), 0.8), { seg: 40, sides: 14, wob: 0.12, seed: i }), fibroM); body.castShadow = true; g.add(body);
  const n = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), nucM); n.scale.set(1.6, 0.8, 0.8); g.add(n);
  for (let q = 0; q < 3; q++) g.add(new THREE.Mesh(sweep([V(0.18, 0, 0), V(0.24, 0.02 * (q - 1), 0.01 * q), V(0.29, 0.045 * (q - 1), 0)], () => 0.006, { seg: 10, sides: 4, capEnd: 0.3 }), fibroM));
  g.userData.k = k; SG.add(g); return g; });
// ---- new blood vessels ----
const sproutM = phys({ color: '#c92c38', roughness: 0.25, clearcoat: 0.9 }), tipM = new THREE.MeshStandardMaterial({ color: '#ff8a8a', emissive: '#ff4040', emissiveIntensity: 0.9 });
const SPR = [];
for (const s of [-1, 1]) { const o = V(s * (xw(VY) - 0.02), VY, 0.05);
  const main = [o, V(s * xw(VY) * 0.7, VY + 0.12, 0.07), V(s * 0.22, VY + 0.32, 0.08), V(s * 0.04, VY + 0.5, 0.08), V(-s * 0.06, VY + 0.58, 0.08)];
  const low = [o.clone().add(V(0, -0.05, 0)), V(s * xw(VY) * 0.6, VY - 0.12, 0.06), V(s * 0.12, VY - 0.18, 0.07), V(-s * 0.02, VY - 0.2, 0.07)];
  const br = [main[2].clone(), V(s * 0.3, VY + 0.5, 0.09), V(s * 0.36, VY + 0.68, 0.08)];
  [[main, 0], [low, 0.25], [br, 0.6]].forEach(([pts, d]) => { const m = new THREE.Mesh(sweep(pts, (u) => 0.026 * (1 - 0.35 * u), { seg: 60, sides: 10 }), sproutM); SG.add(m);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 10), tipM); SG.add(tip); SPR.push({ m, tip, d }); }); }
// ---- new skin cells ----
const epiCellM = phys({ color: '#eab096', roughness: 0.32, clearcoat: 0.6, sheen: 0.5, sheenColor: new THREE.Color('#ffe0d0') });
const EPC = 9, EPR = 2, EPZ = 6, NE = 2 * EPC * EPR * EPZ; const epi = new THREE.InstancedMesh(blobGeo(1, 2, 0.12, 2.5, 7), epiCellM, NE); epi.castShadow = true; SG.add(epi);
const scarM = phys({ color: '#f6d6c8', roughness: 0.45, sheen: 0.8, clearcoat: 0.4, transparent: true, opacity: 0 });
const scarPatch = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-NW - 0.02, 0.012), new THREE.Vector2(NW + 0.02, 0.012), new THREE.Vector2(NW * 0.7, -0.24), new THREE.Vector2(-NW * 0.7, -0.24)]), { depth: ZD - 0.03, bevelEnabled: false }), scarM);
scarPatch.geometry.translate(0, 0, Z0 + 0.02); SG.add(scarPatch);
const motes = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff9fa8', transparent: true, opacity: 0.35, depthWrite: false }), 70); SG.add(motes);
const MO = Array.from({ length: 70 }, () => ({ p: V((rnd() - 0.5) * 4, -2.4 + rnd() * 2.8, 0.4 + rnd() * 2.5), r: 0.004 + rnd() * 0.012, ph: rnd() * 6 }));
// strength bar (DOM, so it never meets the AO pass)
const barEl = document.createElement('div'); barEl.style.cssText = 'position:absolute;left:150px;right:150px;top:1440px;background:rgba(22,22,24,0.9);border-radius:22px;padding:26px 34px 30px;opacity:0;font-family:Montserrat,sans-serif;font-weight:900;color:#fff;box-shadow:0 10px 30px rgba(0,0,0,.4)';
barEl.innerHTML = '<div style="display:flex;justify-content:space-between;font-size:44px;letter-spacing:1px"><span id="bm">MONTH 1</span><span id="bp" style="color:#FFA51F">0%</span></div><div style="margin-top:18px;height:40px;border-radius:12px;background:#3a3a40;position:relative;overflow:hidden"><div id="bf" style="height:100%;width:0;background:linear-gradient(90deg,#ff8a1f,#FFA51F);border-radius:12px"></div><div style="position:absolute;right:0;top:0;bottom:0;border-left:4px dashed #fff"></div></div><div style="margin-top:10px;font-size:28px;color:#bbb;text-align:right;letter-spacing:1px">ORIGINAL SKIN = 100%</div>';
document.getElementById('wrap').appendChild(barEl);
const bm = barEl.querySelector('#bm'), bp = barEl.querySelector('#bp'), bfill = barEl.querySelector('#bf');

label('cut', 'Cut'); label('plat', 'Platelets'); label('plug', 'Plug'); label('fib', 'Fibrin threads'); label('scab', 'Scab'); label('wbc', 'White blood cells'); label('germ', 'Germs');
label('col', 'Collagen'); label('ves', 'New blood vessels'); label('skin', 'New skin'); label('scar', 'Scar'); label('site', 'Building site'); label('art', 'Torn blood vessel'); label('fb', 'Builder cells');

// =============================== TIMING ===============================
const T = { slice: cue('slice', 0, 0.8), within: cue('within', 0, 1.6), tiny: cue('tiny', 0, 4.7), plat: cue('platelets', 0, 5.7), stick: cue('stick', 0, 7.1), plug: cue('plug', 0, 8.4),
  release: cue('release', 0, 9.6), threads: cue('threads', 0, 10.9), clot: cue('clot', 0, 12.7), dries: cue('dries', 0, 14.2), scab: cue('scab', 0, 14.8), under: cue('underneath', 0, 16.5), germs: cue('germs', 0, 18.6),
  red: cue('red', 0, 21.2), builder: cue('builder', 0, 22.7), collagen: cue('collagen', 0, 23.7), vessels: cue('vessels', 0, 25.7), newskin: cue('new', 1, 27.8), meet: cue('meet', 0, 31.5), falls: cue('falls', 0, 33.4),
  patch: cue('patch', 0, 34.7), scar: cue('scar', 0, 36.5), eighty: cue('eighty', 0, 37.7), so: cue('so', 0, 41.0), ripping: cue('ripping', 0, 42.7), end: TL.duration };
const IN0 = T.tiny - 0.3, IN1 = T.so - 0.25;
const Wp = (x, y, z) => W0.clone().add(V(x, y, z));
const C = 0.012;
const cam = camPath([
  { t: 0, pos: V(X1 + 0.12, 1.08, 0.36), look: V(X1 - 0.03, 0.975, 0.03), fov: 30, drift: 0.03 },
  { t: 0.42, pos: V(X1 + 0.1, 1.07, 0.33), look: V(X1 - 0.035, 0.98, 0.035), fov: 30 },
  { t: 0.55, pos: V(X1 + 0.09, 1.065, 0.32), look: V(X1 - 0.035, 0.98, 0.035), fov: 30 },
  { t: 0.55 + C, pos: V(0.1, 1.17, 0.38), look: V(-0.02, 0.99, 0.04), fov: 30, drift: 0.02 },
  { t: 1.15, pos: V(0.09, 1.16, 0.355), look: V(-0.02, 0.99, 0.04), fov: 30 },
  { t: T.within + 0.3, pos: TIP.clone().add(V(0.06, 0.08, 0.18)), look: TIP.clone().add(V(0, -0.008, 0)), fov: 30 },
  { t: IN0, pos: TIP.clone().add(V(0.025, 0.035, 0.07)), look: TIP.clone(), fov: 30 },
  { t: IN0 + C, pos: Wp(0.9, -0.2, 7.6), look: Wp(0, -0.85, 0), fov: 34, drift: 0.06 },
  { t: T.plat - 0.1, pos: Wp(0.7, -0.3, 6.6), look: Wp(0, -0.8, 0) },
  { t: T.plat + 0.7, pos: Wp(0.55, -0.55, 2.6), look: Wp(-0.3, -0.8, 0), drift: 0.05 },
  { t: T.plug - 0.3, pos: Wp(0.45, -0.5, 2.7), look: Wp(-0.25, -0.8, 0) },
  { t: T.plug + 0.3, pos: Wp(-0.35, -0.45, 3.6), look: Wp(0, -0.65, 0), drift: 0.05 },
  { t: T.threads - 0.4, pos: Wp(-0.3, -0.45, 3.4), look: Wp(0, -0.6, 0) },
  { t: T.threads + 0.3, pos: Wp(0.5, -0.3, 2.4), look: Wp(0, -0.5, 0), drift: 0.06 },
  { t: T.dries - 0.4, pos: Wp(0.45, -0.2, 2.5), look: Wp(0, -0.4, 0) },
  { t: T.scab, pos: Wp(0.35, 1.0, 2.9), look: Wp(0, -0.05, -0.3), drift: 0.04 },
  { t: T.under - 0.3, pos: Wp(0.3, 0.95, 3.0), look: Wp(0, -0.05, -0.3) },
  { t: T.under + 0.4, pos: Wp(0, -0.35, 4.2), look: Wp(0, -0.5, 0) },
  { t: T.germs - 1.0, pos: Wp(0, -0.35, 4.0), look: Wp(0, -0.5, 0) },
  { t: T.germs - 0.2, pos: Wp(-0.25, -0.4, 2.6), look: Wp(-0.05, -0.55, 0), drift: 0.05 },
  { t: T.red - 0.6, pos: Wp(-0.2, -0.4, 2.6), look: Wp(0, -0.55, 0) },
  { t: T.red + 0.1, pos: Wp(0.6, -0.3, 6.4), look: Wp(0, -0.7, 0), drift: 0.03 },
  { t: T.builder - 0.2, pos: Wp(0.5, -0.4, 6.2), look: Wp(0, -0.7, 0) },
  { t: T.builder + 0.6, pos: Wp(0.6, -0.75, 2.5), look: Wp(0, -0.85, 0), drift: 0.05 },
  { t: T.vessels - 0.4, pos: Wp(0.5, -0.7, 2.6), look: Wp(0, -0.75, 0) },
  { t: T.vessels + 0.3, pos: Wp(-0.5, -0.75, 3.0), look: Wp(0, -0.7, 0), drift: 0.04 },
  { t: T.newskin - 0.3, pos: Wp(-0.4, -0.6, 3.1), look: Wp(0, -0.55, 0) },
  { t: T.newskin + 0.4, pos: Wp(0.45, 0.15, 2.4), look: Wp(0, -0.12, 0), drift: 0.06 },
  { t: T.meet + 0.2, pos: Wp(0.3, 0.12, 2.3), look: Wp(0, -0.12, 0) },
  { t: T.falls, pos: Wp(0.1, 0.35, 4.0), look: Wp(0, -0.15, 0), drift: 0.03 },
  { t: T.patch + 0.2, pos: Wp(0.1, 0.3, 4.1), look: Wp(0, -0.2, 0) },
  { t: T.scar, pos: Wp(0.5, -0.4, 7.2), look: Wp(0, -0.9, 0), drift: 0.04 },
  { t: IN1, pos: Wp(0.45, -0.4, 7.4), look: Wp(0, -0.9, 0) },
  { t: IN1 + C, pos: TIP.clone().add(V(0.04, 0.12, 0.21)), look: TIP.clone().add(V(0.015, -0.005, 0)), fov: 30, drift: 0.03 },
  { t: T.end, pos: TIP.clone().add(V(0.035, 0.11, 0.19)), look: TIP.clone().add(V(0.015, -0.005, 0)), fov: 30 },
]);
const o3 = new THREE.Object3D(), tmpV = V(0, 0, 0);
// neutrophil schedule (stateless): germ j belongs to cell j%3, eaten at fixed times
const EAT = GERMS.map((g, j) => T.germs - 0.9 + Math.floor(j / 3) * 0.85 + (j % 3) * 0.25);
const START = [0, 1, 2].map(i => V(i === 1 ? 0.05 : (i - 1) * (xw(VY) - 0.05), VY + (i === 1 ? -0.25 : 0.05), 0.17));
function wbcPos(i, t) { const mine = GERMS.map((g, j) => j).filter(j => j % 3 === i);
  let from = START[i], fromT = T.under + i * 0.25, target = null, nextT = 0;
  for (const j of mine) { const g = GERMS[j].userData.p; if (t < EAT[j]) { target = g; nextT = EAT[j]; break; } from = g; fromT = EAT[j]; }
  if (!target) return { p: from.clone().setZ(0.17), dir: null, k: 0 };
  const k = ease(span(t, fromT + 0.25, nextT - 0.05)); const p = from.clone().lerp(target, k); p.z = 0.17;
  const dir = target.clone().sub(p); dir.z = 0; const dl = dir.length(); return { p, dir: dl > 0.01 ? dir : null, k: span(t, nextT - 0.6, nextT - 0.1) }; }

const update = (t) => {
  const inside = t > IN0 && t < IN1, Wy = W0.y;
  SG.visible = inside;
  // ---------------- kitchen ----------------
  // knife: finishes a slice (0-0.3s), lifts and drifts left, comes down on the finger (contact ~0.95s), bites, then the hand flinches
  const KZ = TIP.z - 0.15, ka = 0.07, zl = TIP.z - KZ, edgeOff = 0.045 * Math.cos(ka) + zl * Math.sin(ka);
  const tC = T.slice + 0.17, tA = 0.3, tB = 0.55;
  const yTop = BT + 0.1, yBoard = BT + 0.0015 + 0.045 * Math.cos(ka) + (tom.position.z - KZ) * Math.sin(ka);
  let kx, ky, kr = 0;
  if (t < tA) { kx = X1; ky = lerp(yBoard + 0.03, yBoard, smooth(span(t, 0, tA))); }
  else if (t < tB) { const u = smooth(span(t, tA, tB)); kx = lerp(X1, XS + 0.004, u); ky = lerp(yBoard, yTop + edgeOff, u); }
  else if (t < tC + 0.12) { const u = span(t, tB, tC); kx = XS + 0.004 * (1 - u); ky = lerp(yTop + edgeOff, TIP.y + edgeOff, u * u) - 0.0012 * smooth(span(t, tC, tC + 0.08)); }
  else { const u = easeOut(span(t, tC + 0.12, tC + 0.55)); kx = XS + 0.04 * u; ky = TIP.y + edgeOff - 0.0012 + 0.07 * u; kr = 0.15 * u; }
  knife.position.set(kx, ky, KZ + 0.012 * Math.sin(t * 9) * (t < tA ? 1 : 0)); knife.rotation.set(ka, 0, kr);
  knife.visible = t < IN1 && t < tC + 1.2;
  // slice falls over to the right
  const fall = easeOut(span(t, 0.22, 0.6)); slab.rotation.z = -fall * (Math.PI / 2 - 0.05); slab.position.x = X1 + 0.009 + fall * 0.004 - 0.009 * (1 - fall); slab.visible = t < IN0;
  // flinch: the hand jerks back and up, then settles back down
  const fl = smooth(span(t, tC + 0.04, tC + 0.2)) * (1 - smooth(span(t, tC + 0.45, T.within + 0.3)));
  const off = V(-0.03 * fl, 0.018 * fl, 0.004 * fl); HL.group.position.copy(HP).add(off); woundG.position.copy(off);
  const cutK = smooth(span(t, tC, tC + 0.06)) * (t < IN1 ? 1 : 0); cutM.opacity = cutK; cutLine.visible = cutK > 0.01;
  const dk = easeOut(span(t, tC + 0.25, T.within + 1.2)) * (t < IN1 ? 1 : 0); drop.visible = dk > 0.01; drop.scale.set(Math.max(0.01, dk * 0.95), Math.max(0.01, dk * 0.8), Math.max(0.01, dk * 0.45)); drop.position.copy(TIP).addScaledVector(nZ, 0.0005 * dk);
  drop.quaternion.setFromUnitVectors(V(0, 0, 1), nZ);
  trickle.visible = false;
  scabTip.visible = t > IN1;
  const appr = smooth(span(t, T.so + 0.2, T.ripping)) * (1 - smooth(span(t, T.ripping + 0.4, T.ripping + 1.2)) * 0.7);
  H2.visible = t > IN1; H2.position.copy(TIP).addScaledVector(H2.userData.X, 0.004 + 0.05 * (1 - appr)).addScaledVector(nZ, 0.006);
  const sk = easeOut(span(t, T.ripping + 0.3, T.ripping + 0.6)); sign.visible = t > IN1 && sk > 0.01; sign.scale.setScalar(Math.max(0.001, sk)); sign.position.copy(TIP).add(V(0.002, 0.0035, 0.002)); sign.rotation.y = 0.2;
  // ---------------- inside ----------------
  if (inside) {
    U.uBlood.value = smooth(span(t, IN0, IN0 + 0.8)) * (1 - 0.6 * smooth(span(t, T.builder, T.newskin)));
    const poolLvl = lerp(-ND - 0.05, 0.03, easeOut(span(t, IN0 + 0.2, T.plat + 0.8)));
    const colLevel = lerp(-ND - 0.06, -0.16, smooth(span(t, T.builder - 0.2, T.newskin + 0.3)));
    poolTop.constant = Wy + poolLvl; poolBot.constant = -(Wy + colLevel); colTop.constant = Wy + colLevel; colFill.visible = t > T.builder - 0.2;
    const clotK = smooth(span(t, T.release, T.clot + 0.5)); poolM.color.set('#7d0a14').lerp(new THREE.Color('#4a0810'), clotK); poolM.roughness = lerp(0.12, 0.55, clotK); poolM.clearcoat = 1 - 0.7 * clotK;
    poolM.opacity = lerp(0.55, 0.8, clotK) * (1 - 0.8 * smooth(span(t, T.germs, T.builder))) * (1 - smooth(span(t, T.builder, T.collagen))); pool.visible = poolM.opacity > 0.01;
    rbc.visible = t < T.newskin + 1.2;
    const fadeR = 1 - smooth(span(t, T.germs + 0.4, T.builder + 0.6)) * 0.85 - 0.15 * smooth(span(t, T.builder, T.collagen + 0.5));
    RB.forEach((u, i) => { const e = IN0 + 0.15 + u.a * (T.plug - IN0 - 0.6); const xv = xw(VY + u.lane * 0.5) - 0.02;
      if (t < e) { const x = u.s * (xv + u.sp * (e - t)); o3.position.set(x, VY + u.lane, 0.07); o3.rotation.set(Math.PI / 2 + 0.3 * Math.sin(t * 2 + u.rx), u.ry, 0.4 * Math.sin(t + u.rx)); o3.scale.setScalar(Math.abs(x) > 3.3 ? 0 : 1); }
      else { const k = easeOut(span(t, e, e + 0.9)); const p0 = V(u.s * xv, VY + u.lane, 0.07); const mid = p0.clone().lerp(u.rest, 0.5).add(V(0, 0.12, 0.15));
        const a = p0.clone().lerp(mid, k), b = mid.clone().lerp(u.rest, k); o3.position.copy(a.lerp(b, k)); const sl = 1 - 0.85 * clotK;
        o3.position.x += 0.02 * Math.sin(t * 1.3 * sl + u.rx) * sl; o3.position.y += 0.015 * Math.cos(t * 1.1 * sl + u.ry) * sl;
        o3.rotation.set(u.rx + t * 0.6 * sl * (1 - k * 0.5), u.ry + t * 0.4 * sl, 0); o3.scale.setScalar(fadeR); }
      if (o3.position.y > 0.05) o3.scale.setScalar(0); o3.updateMatrix(); rbc.setMatrixAt(i, o3.matrix); });
    rbc.instanceMatrix.needsUpdate = true;
    PL.forEach((u) => { const arr = T.tiny - 0.2 + u.o * 1.6; const k = easeOut(span(t, arr, arr + 0.9)); const act = smooth(span(t, arr + 0.5, arr + 1.0));
      const edge = V(u.s * (xw(u.y) - 0.035), u.y, u.z); const clump = edge.clone().lerp(V(u.s * 0.08 * u.clump, VY + (u.y - VY) * 0.4, u.z * 0.6), smooth(span(t, T.stick, T.plug)) * (u.clump > 0.35 ? 0.85 * u.clump : 0));
      const st = V(u.s * (xw(VY) + 0.6 + u.o * 0.8), VY + (u.o - 0.5) * 0.2, 0.08);
      u.m.position.copy(st.lerp(clump, k)); u.m.rotation.set(u.rx + t * 3 * (1 - k), u.rx * 2 + t * 2 * (1 - k), 0); u.m.morphTargetInfluences[0] = act;
      u.m.visible = k > 0.001 && t < T.newskin + 0.5; u.m.scale.setScalar(Math.max(0.001, 1 - smooth(span(t, T.builder - 0.4, T.collagen + 0.3)))); });
    const fibOut = 1 - smooth(span(t, T.builder - 0.4, T.collagen)); fibM.opacity = fibOut;
    FB.forEach(f => { const s0 = T.release - 0.1 + f.o * 1.6; grow(f.m, easeOut(span(t, s0, s0 + 0.7))); if (fibOut < 0.01) f.m.visible = false; });
    const scabK = smooth(span(t, T.clot - 0.3, T.scab)); scabM.opacity = scabK; scabG.visible = scabK > 0.01 && t < T.falls + 1.2;
    const dry = smooth(span(t, T.dries - 0.2, T.scab + 0.6)); scabM.color.set('#ff6a6a').lerp(new THREE.Color('#ffffff'), dry); scabM.roughness = lerp(0.12, 0.85, dry); scabM.clearcoat = 1 - 0.85 * dry;
    scabG.scale.set(1, lerp(0.3, 1, scabK), 1);
    const off = smooth(span(t, T.falls - 0.25, T.falls + 0.7)); scabG.position.set(off * 1.4, off * 1.3 + 0.03 * Math.sin(t * 9) * span(t, T.falls - 0.6, T.falls - 0.25) * (1 - off), off * 1.2); scabG.rotation.set(off * 0.4, 0, -off * 0.7);
    const infl = smooth(span(t, T.red - 0.5, T.red + 0.2)) * (1 - smooth(span(t, T.builder, T.builder + 1.0))); U.uInfl.value = infl; capM.emissiveIntensity = infl * 0.35;
    halves.forEach(h => h.scale.set(1, 1 + 0.03 * infl, 1 + 0.06 * infl)); embedded.scale.set(1, 1 + 0.03 * infl, 1);
    const gIn = smooth(span(t, T.dries - 0.4, T.dries + 0.3));
    GERMS.forEach((g, j) => { const e = EAT[j]; const w = wbcPos(j % 3, Math.min(t, e - 0.001)); const eat = smooth(span(t, e - 0.15, e + 0.35));
      const p = g.userData.p.clone().add(V(0.02 * Math.sin(t * 3 + j), 0.015 * Math.cos(t * 2.3 + j), 0)); g.position.copy(p.lerp(w.p, eat));
      g.rotation.set(0, 0, g.userData.r + 0.4 * Math.sin(t * 2 + j)); if (g.userData.fl) g.userData.fl.rotation.x = t * 25;
      g.scale.setScalar(Math.max(0.001, gIn * (1 - 0.75 * eat) * (1 - smooth(span(t, e + 0.3, e + 0.9))))); g.visible = t > T.dries - 0.4 && t < e + 0.9 && t < T.builder; });
    const wk = smooth(span(t, T.under - 0.2, T.under + 0.5)) * (1 - smooth(span(t, T.builder - 0.3, T.builder + 0.3)));
    WBC.forEach((g, i) => { g.visible = wk > 0.01; if (!g.visible) return; const w = wbcPos(i, t); const em = smooth(span(t, T.under + i * 0.25, T.under + i * 0.25 + 0.8));
      const port = V(i === 1 ? 0.05 : (i - 1) * xw(VY), VY, 0.12); g.position.copy(port.lerp(w.p, em)); g.scale.set(lerp(0.5, 1, em), lerp(0.7, 1, em), 1);
      g.scale.multiplyScalar(Math.max(0.001, wk)); const ps = w.dir ? { dir: w.dir.clone().normalize(), cos: 0.55, len: 0.6 * Math.sin(Math.PI * Math.min(1, w.k)) } : null;
      wobble(g.userData.mem, g.userData.base, t + i * 3, 0.09, 3.2, 1.1, ps); g.rotation.z = 0.2 * Math.sin(t * 0.7 + i); });
    COL.forEach((c, k) => { const s0 = T.builder - 0.1 + (k / NC) * (T.newskin - T.builder - 0.2); const g = easeOut(span(t, s0, s0 + 1.3)); c.strands.forEach(m => grow(m, g)); c.g = g; });
    const scK = smooth(span(t, T.patch - 0.2, T.scar + 0.6)); colM.color.set('#fbe2d8').lerp(new THREE.Color('#fff4ef'), scK); colFillM.color.set('#ffffff').lerp(new THREE.Color('#ffe6e0'), scK); colFillM.emissive.set('#ffffff'); colFillM.emissiveIntensity = 0.12 * scK;
    FIBRO.forEach((f, i) => { const c = COL[f.userData.k]; const g = c.g; f.visible = g > 0.01 && g < 0.995 && t < T.newskin + 1;
      const x = c.s * (-c.w + 2 * c.w * g); f.position.set(x + c.s * 0.16, c.y + 0.03 * Math.sin(t * 3 + i), c.z0 + 0.05); f.rotation.set(0, c.s > 0 ? 0 : Math.PI, 0.08 * Math.sin(t * 2 + i));
      f.scale.set(1 + 0.08 * Math.sin(t * 6 + i), 1 - 0.06 * Math.sin(t * 6 + i), 1); });
    SPR.forEach(s => { const k = smooth(span(t, T.vessels - 0.7 + s.d, T.vessels + 1.2 + s.d)); grow(s.m, k); s.m.visible = s.m.visible && t < T.scar - 0.1; s.m.scale.setScalar(1);
      s.tip.visible = k > 0.02 && k < 0.99; if (s.tip.visible) { s.m.geometry.userData.curve.getPointAt(k, tmpV); s.tip.position.copy(tmpV); s.tip.scale.setScalar(0.8 + 0.25 * Math.sin(t * 8)); } });
    const f = smooth(span(t, T.newskin - 0.1, T.meet + 0.05)); let n = 0; const cellsOut = smooth(span(t, T.patch - 0.3, T.patch + 0.6));
    for (const s of [-1, 1]) for (let r = 0; r < EPR; r++) for (let zl = 0; zl < EPZ; zl++) for (let c = 0; c < EPC; c++) {
      const y = -0.065 - r * 0.085, xwy = xw(y), sp = xwy / EPC * 1.02; const lag = r * 0.04 + zl * 0.01; const p = (f * (1 + lag) - lag) * xwy - c * sp;
      if (p < -sp * 0.4 || f <= 0) { o3.scale.setScalar(0); } else { const x = s * (xwy - p); o3.position.set(Math.abs(x) < 0.03 ? s * 0.03 : x, y + 0.008 * Math.sin(t * 4 + c + zl), 0.15 - zl * 0.13);
        const sz = 0.045 * (1 - cellsOut); o3.scale.set(sz * (1 + 0.15 * Math.sin(t * 5 + c * 2)), sz * 0.85, sz); o3.rotation.set(c, zl, r); }
      o3.updateMatrix(); epi.setMatrixAt(n++, o3.matrix); }
    epi.instanceMatrix.needsUpdate = true; epi.visible = f > 0 && cellsOut < 0.99;
    scarM.opacity = smooth(span(t, T.patch - 0.3, T.patch + 0.4)); scarPatch.visible = scarM.opacity > 0.01;
    scarM.color.set('#f2c4b4').lerp(new THREE.Color('#fbe8e0'), smooth(span(t, T.scar - 0.3, T.scar + 0.6)));
    MO.forEach((m, i) => { o3.position.copy(m.p).add(V(0.05 * Math.sin(t * 0.3 + m.ph), 0.04 * Math.sin(t * 0.25 + m.ph * 2), 0)); o3.scale.setScalar(m.r); o3.rotation.set(0, 0, 0); o3.updateMatrix(); motes.setMatrixAt(i, o3.matrix); }); motes.instanceMatrix.needsUpdate = true;
  }
  const bk = smooth(span(t, T.scar - 0.2, T.scar + 0.2)) * (1 - smooth(span(t, IN1 - 0.35, IN1 - 0.05)));
  barEl.style.opacity = bk; if (bk > 0) { const pk = easeOut(span(t, T.scar, T.eighty + 0.3)); bp.textContent = Math.round(80 * pk) + '%'; bfill.style.width = (80 * pk) + '%'; bm.textContent = 'MONTH ' + Math.max(1, Math.round(12 * smooth(span(t, T.patch, T.eighty + 0.6)))); }
  // ---------------- camera / post ----------------
  const cs = cam(t); camera.updateMatrixWorld();
  if (inside) aimShadow([W0.x, W0.y - 0.6, 0], 3.2); else aimShadow([TIP.x, TIP.y, TIP.z], 0.3);
  setFocus(cs.dist, inside ? 0.0012 : 0.00045); setVignette(inside ? 0.5 : 0.18); if (post.bloom) post.bloom.enabled = !inside;
  const vis = (a, b, f = 0.25) => span(t, a, a + f) * (1 - span(t, b - f, b));
  showLabel('cut', TIP.clone().add(woundG.position), [240, -300], vis(T.slice + 0.2, IN0 - 0.1));
  showLabel('art', Wp(xw(VY) + 0.25, VY + 0.12, 0.05), [120, -420], vis(IN0 + 0.4, T.plat - 0.15));
  showLabel('plat', PL[0].m.position.clone().add(W0), [-60, -420], vis(T.plat, T.plug - 0.15));
  showLabel('plug', Wp(-0.05, VY + 0.05, 0.1), [200, 380], vis(T.plug - 0.1, T.release + 0.1));
  showLabel('fib', Wp(0.1, -0.35, 0.12), [160, -420], vis(T.threads - 0.2, T.dries - 0.2));
  showLabel('scab', Wp(0.2, 0.14, 0), [160, -330], vis(T.scab - 0.2, T.under + 0.2));
  showLabel('wbc', WBC[0].position.clone().add(W0), [-60, 420], vis(T.under + 0.6, T.germs - 0.3));
  showLabel('germ', GERMS[4].position.clone().add(W0), [180, -380], vis(T.germs - 0.3, T.red - 0.4));
  showLabel('fb', FIBRO[1].position.clone().add(W0), [-120, -420], vis(T.builder + 0.2, T.collagen - 0.05));
  showLabel('col', Wp(0.05, -0.95, 0.1), [140, 400], vis(T.collagen - 0.05, T.vessels - 0.2));
  showLabel('ves', SPR[0].tip.position.clone().add(W0), [-140, -400], vis(T.vessels - 0.1, T.newskin - 0.4));
  showLabel('skin', Wp(-0.3, -0.07, 0.1), [-100, -400], vis(T.newskin + 0.6, T.falls + 0.2));
  showLabel('scar', Wp(0, -0.02, 0), [0, -400], vis(T.scar - 0.2, IN1 - 0.3));
  showLabel('site', TIP.clone().add(V(0.002, 0.012, 0.002)), [-180, -330], vis(T.ripping + 0.4, T.end + 1));
};
run(update);
