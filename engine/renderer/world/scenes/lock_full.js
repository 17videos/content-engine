// FULL VIDEO 1: How a key actually opens a lock (world style).
import * as THREE from 'three';
import { TL, scene, camera, canvasTex, rnd, mat, label, showLabel, run, cue, span, ease, easeOut, smooth, lerp, ORANGE } from '../base.js';
import { V, box, TX, bush, tree, clouds, ground, camPath } from '../kit.js';

// ---------------- materials ----------------
const MT = {
  concrete: mat({ map: TX.concrete(), roughness: 0.9 }), wall: mat({ map: TX.boards(), roughness: 0.85 }), trim: mat({ color: '#f6f4ef', roughness: 0.5 }),
  door: mat({ color: '#1f6a73', roughness: 0.38, metalness: 0.05 }), tile: mat({ map: TX.tiles(), roughness: 0.8 }),
  glass: mat({ color: '#1d2a33', roughness: 0.04, metalness: 0.9, envMapIntensity: 1.3 }), brass: mat({ color: '#d9ae55', roughness: 0.28, metalness: 1 }),
  dark: mat({ color: '#2a2a2a', roughness: 0.6 }), pot: mat({ color: '#b5603a', roughness: 0.8 }), mat: mat({ color: '#5b4a3a', roughness: 1 }),
  inside: mat({ color: '#e9dcc6', roughness: 0.9, side: THREE.BackSide }), floorIn: mat({ color: '#9c6d43', roughness: 0.6 }),
};
// ---------------- porch set ----------------
ground();
box(2.8, 0.12, 1.7, MT.concrete, 0, 0.06, 0.92); box(1.2, 0.02, 6, MT.concrete, 0, 0.005, 4.6); box(0.9, 0.012, 0.55, MT.mat, 0, 0.126, 0.45);
const DW = 0.92, DH = 2.04, DOOR_Y = 0.13, WZ = 0.06, WALL_T = 0.2, WALL_H = 2.9, OX = DW / 2 + 0.03;
const LX = DW / 2 - 0.07, LY = 1.08;
const cutPlanes = [new THREE.Plane(V(-1, 0, 0), LX), new THREE.Plane(V(1, 0, 0), -(LX + 0.55)), new THREE.Plane(V(0, -1, 0), LY), new THREE.Plane(V(0, 1, 0), -LY)];
const setCut = (h) => { cutPlanes[2].constant = LY - h; cutPlanes[3].constant = -(LY + h); };
const cutMat = (m) => { m = m.clone(); m.clippingPlanes = cutPlanes; m.clipIntersection = true; m.side = THREE.DoubleSide; m.clipShadows = true; return m; };
const wallCut = cutMat(MT.wall), trimCut = cutMat(MT.trim), doorM = cutMat(MT.door);
const wallPiece = (x0, x1, y0, y1, m) => box(x1 - x0, y1 - y0, WALL_T, m, (x0 + x1) / 2, (y0 + y1) / 2, WZ - WALL_T / 2);
wallPiece(-5, -OX, 0, WALL_H, MT.wall); wallPiece(OX, 5, 0, WALL_H, wallCut); wallPiece(-OX, OX, DOOR_Y + DH + 0.03, WALL_H, MT.wall);
for (const s of [-1, 1]) {
  box(0.025, DH + 0.03, WALL_T, s > 0 ? trimCut : MT.trim, s * (OX - 0.0125), DOOR_Y + (DH + 0.03) / 2, WZ - WALL_T / 2);
  box(0.09, DH + 0.12, 0.025, s > 0 ? trimCut : MT.trim, s * (OX + 0.045), DOOR_Y + (DH + 0.12) / 2, WZ + 0.0125);
  const wx = s * 1.75; box(1.1, 1.25, 0.03, MT.trim, wx, 1.55, WZ + 0.015); box(0.98, 1.13, 0.02, MT.glass, wx, 1.55, WZ + 0.03);
  box(0.03, 1.13, 0.04, MT.trim, wx, 1.55, WZ + 0.04); box(1.2, 0.05, 0.1, MT.trim, wx, 0.92, WZ + 0.05);
}
box(2 * OX + 0.18, 0.09, 0.025, MT.trim, 0, DOOR_Y + DH + 0.075, WZ + 0.0125);
box(2 * OX, 0.025, WALL_T, MT.trim, 0, DOOR_Y + DH + 0.0425, WZ - WALL_T / 2);
box(10.4, 0.2, 0.08, MT.trim, 0, WALL_H + 0.05, WZ + 0.55); box(10.4, 0.03, 0.6, MT.trim, 0, WALL_H - 0.04, WZ + 0.28);
box(10.4, 0.1, 0.1, mat({ color: '#e8e8e4', roughness: 0.4, metalness: 0.3 }), 0, WALL_H + 0.08, WZ + 0.63);
{ const r = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 5), MT.tile); r.position.set(0, WALL_H + 0.1 + Math.sin(0.42) * 2.5, WZ + 0.55 - Math.cos(0.42) * 2.5); r.rotation.x = -Math.PI / 2 + 0.42; r.receiveShadow = true; scene.add(r); }
{ const room = new THREE.Mesh(new THREE.BoxGeometry(4, 2.6, 3), MT.inside); room.position.set(0, 1.42, WZ - WALL_T - 1.5); scene.add(room);
  box(4, 0.02, 3, MT.floorIn, 0, 0.12, WZ - WALL_T - 1.5); box(0.9, 0.9, 0.4, mat({ color: '#7a5a3c', roughness: 0.7 }), -1.2, 0.57, -1.6);
  const l = new THREE.PointLight('#ffd9a8', 2.5, 6); l.position.set(0, 2.3, -1.2); scene.add(l); }
for (let x = -4.6; x <= -1.3; x += 0.45) bush(x, 0.45, 0.55, 0.42, 4);
for (let x = 1.3; x <= 4.6; x += 0.45) bush(x, 0.45, 0.55, 0.42, 4);
{ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.38, 24), MT.pot); p.position.set(-0.85, 0.31, 0.45); p.castShadow = true; scene.add(p); bush(-0.85, 0.72, 0.45, 0.26, 6); }
tree(-5.2, 3.5, 1.2); tree(5.6, 2.8, 1.35); clouds();
{ box(0.12, 0.2, 0.06, MT.dark, 0.85, 1.78, WZ + 0.03); const g = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), mat({ color: '#fff4d6', emissive: '#ffcf80', emissiveIntensity: 0.3 })); g.position.set(0.85, 1.74, WZ + 0.1); scene.add(g);
  const n = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), mat({ map: TX.text('12', { w: 256, h: 256, font: '700 190px Montserrat, sans-serif' }), transparent: true, roughness: 0.4, metalness: 0.4 })); n.position.set(-0.85, 1.72, WZ + 0.002); scene.add(n); }
// wall section caps where the slot cuts through
const capWood = mat({ color: '#d2ab76', roughness: 0.85, side: THREE.DoubleSide });
const capTop = new THREE.Mesh(new THREE.PlaneGeometry(0.55, WALL_T + 0.05), capWood), capBot = capTop.clone();
for (const c of [capTop, capBot]) { c.rotation.x = -Math.PI / 2; c.position.set(LX + 0.275, LY, WZ - WALL_T / 2); scene.add(c); }

// ---------------- door (pivot on the hinge so it can swing open at the end) ----------------
const hinge = new THREE.Group(); hinge.position.set(-DW / 2, 0, 0); scene.add(hinge);
const door = new THREE.Group(); door.position.x = DW / 2; hinge.add(door);
box(DW, DH, 0.045, doorM, 0, DOOR_Y + DH / 2, 0, door);
for (const [py, ph] of [[0.42, 0.62], [1.38, 0.95]]) for (const s of [-1, 1]) { const px = s * 0.2, pw = 0.3;
  for (const [x, y, w, h] of [[px, py - ph / 2, pw, 0.03], [px, py + ph / 2, pw, 0.03], [px - pw / 2, py, 0.03, ph], [px + pw / 2, py, 0.03, ph]]) box(w, h, 0.012, doorM, x, DOOR_Y + y, 0.028, door); }
const doorCaps = [];
for (const side of [1, -1]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(0.045, 1), capWood); c.rotation.y = Math.PI / 2; c.position.set(LX + 0.0005, 0, 0); door.add(c); doorCaps.push([c, side]); }
{ const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.012, 32), MT.brass); rose.rotation.x = Math.PI / 2; rose.position.set(LX, 0.93, 0.028); door.add(rose);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.05, 16), MT.brass); neck.rotation.x = Math.PI / 2; neck.position.set(LX, 0.93, 0.055); door.add(neck);
  const lever = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.11, 6, 12), MT.brass); lever.rotation.z = Math.PI / 2; lever.position.set(LX - 0.055, 0.93, 0.078); lever.castShadow = true; door.add(lever); }

// ---------------- the lock (lock units; 1 unit = 18 mm) ----------------
const S = 0.018, R = 0.55, L = 2.6, X0 = -L / 2, X1 = L / 2;
const CH = [-0.9, -0.48, -0.06, 0.36, 0.78], KEYPIN = [0.42, 0.55, 0.36, 0.60, 0.47];
const DRIVER = 0.42, TOP = 1.55, REST = -0.1, PR = 0.085, HR = 0.84, TW = 0.33;
const LIFT = KEYPIN.map(l => R - l);
const WRONG = LIFT.map((v, i) => v + [0.16, -0.13, 0.12, -0.15, 0.1][i]);   // wrong key: splits land too high / too low
const lock = new THREE.Group(); lock.position.set(LX, LY, 0); lock.rotation.y = -Math.PI / 2; lock.scale.setScalar(S); door.add(lock);
const turn = new THREE.Group(); lock.add(turn);
const housePlane = new THREE.Plane(), plugPlane = new THREE.Plane();
const secM = (m, plane) => { m = m.clone(); m.clippingPlanes = [plane]; m.side = THREE.DoubleSide; return m; };
// metal colours, and the wooden look for the "ancient Egypt" beat
const metal = { housing: '#c3c7cc', plug: '#d6a94c', hcap: '#dfe2e6', pcap: '#efc56a', pin: '#d4a246', drv: '#8f969f', key: '#dfe3e8' };
const wood = { housing: '#8a5a32', plug: '#b07a45', hcap: '#a06a3c', pcap: '#c8935a', pin: '#9c6b3e', drv: '#7a4e2a', key: '#b5834f' };
const housingM = secM(mat({ color: metal.housing, roughness: 0.3, metalness: 1 }), housePlane);
const plugM = secM(mat({ color: metal.plug, roughness: 0.28, metalness: 1 }), plugPlane);
const housingCapM = mat({ color: metal.hcap, roughness: 0.55, metalness: 0.6 }), plugCapM = mat({ color: metal.pcap, roughness: 0.5, metalness: 0.6 });
const pinM = mat({ color: metal.pin, roughness: 0.3, metalness: 1 }), drvM = mat({ color: metal.drv, roughness: 0.3, metalness: 1 }), sprM = mat({ color: '#aab0b7', roughness: 0.35, metalness: 1 });
const nickel = mat({ color: metal.key, roughness: 0.22, metalness: 1 }), wrongM = mat({ color: '#c98f3c', roughness: 0.25, metalness: 1 });
const ringM = secM(MT.brass, housePlane);
const recol = [[housingM, 'housing'], [plugM, 'plug'], [housingCapM, 'hcap'], [plugCapM, 'pcap'], [pinM, 'pin'], [drvM, 'drv'], [nickel, 'key']];
{ const s = new THREE.Shape(), cy = Math.sqrt(HR * HR - TW * TW);
  s.moveTo(TW, cy); s.lineTo(TW, TOP); s.lineTo(-TW, TOP); s.lineTo(-TW, cy); s.absarc(0, 0, HR, Math.atan2(cy, -TW), Math.atan2(cy, TW) + 2 * Math.PI, false);
  const hole = new THREE.Path(); hole.absarc(0, 0, R + 0.01, 0, Math.PI * 2, true); s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: L - 0.1, bevelEnabled: false, curveSegments: 48 }); g.rotateY(Math.PI / 2); g.translate(X0 - 0.05, 0, 0);
  const m = new THREE.Mesh(g, housingM); m.castShadow = true; lock.add(m);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.16, 16, 48), ringM); ring.rotation.y = Math.PI / 2; ring.position.x = X1 - 0.08; lock.add(ring);
  const capBox = (x0, x1, y0, y1) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), housingCapM); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0.002); b.rotation.y = Math.PI; lock.add(b); };
  capBox(X0 - 0.05, X1 - 0.15, -HR, -R - 0.01);
  const edges = [X0 - 0.05, ...CH.flatMap(c => [c - PR - 0.015, c + PR + 0.015]), X1 - 0.15];
  for (let i = 0; i < edges.length; i += 2) capBox(edges[i], edges[i + 1], R + 0.01, TOP);
  capBox(X0 - 0.05, X1 - 0.15, TOP - 0.08, TOP); }
{ const g = new THREE.CylinderGeometry(R, R, L, 64, 1); g.rotateZ(Math.PI / 2);
  const m = new THREE.Mesh(g, plugM); m.castShadow = true; turn.add(m);
  const capBox = (x0, x1, y0, y1) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), plugCapM); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0.003); b.rotation.y = Math.PI; turn.add(b); };
  const KW0 = -0.44, KW1 = 0.17;
  capBox(X0, X1, -R, KW0);
  const edges = [X0, ...CH.flatMap(c => [c - PR - 0.015, c + PR + 0.015]), X1];
  for (let i = 0; i < edges.length; i += 2) capBox(edges[i], edges[i + 1], KW1, R);
  capBox(X0, CH[0] - 0.3, KW0, KW1);
  const face = new THREE.Mesh(new THREE.CircleGeometry(R, 48), plugM); face.rotation.y = Math.PI / 2; face.position.x = X1; turn.add(face);
  const slot = new THREE.Mesh(new THREE.PlaneGeometry(0.12, KW1 - KW0), mat({ color: '#111', roughness: 1 })); slot.rotation.y = Math.PI / 2; slot.position.set(X1 + 0.005, (KW0 + KW1) / 2, 0); turn.add(slot); }
const keyPins = [], drivers = [], springs = [], splits = [];
const glowM = new THREE.MeshBasicMaterial({ color: ORANGE, transparent: true, toneMapped: false });
const helix = (() => { const pts = []; for (let i = 0; i <= 240; i++) { const a = i / 240 * Math.PI * 2 * 8; pts.push(V(Math.cos(a) * 0.066, i / 240, Math.sin(a) * 0.066)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 360, 0.014, 6, false); })();
CH.forEach((x, i) => {
  const kp = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(PR, PR, KEYPIN[i] - 0.08, 24), pinM); body.position.y = 0.08 + (KEYPIN[i] - 0.08) / 2;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(PR, 0.08, 24), pinM); tip.rotation.x = Math.PI; tip.position.y = 0.04;
  kp.add(body, tip); kp.position.x = x; turn.add(kp); keyPins.push(kp);
  const dp = new THREE.Mesh(new THREE.CylinderGeometry(PR, PR, DRIVER, 24), drvM); dp.position.x = x; lock.add(dp); drivers.push(dp);
  const sp = new THREE.Mesh(helix, sprM); sp.position.x = x; lock.add(sp); springs.push(sp);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(PR + 0.03, 0.02, 10, 40), glowM.clone()); ring.rotation.x = Math.PI / 2; ring.position.x = x; lock.add(ring); splits.push(ring);
});
const shear = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.035), glowM.clone()); shear.position.set(0, R, -0.01); shear.rotation.y = Math.PI; lock.add(shear);
// keys: blade profile from a list of cut heights
const BOT = -0.4, TIP = -1.15;
function makeKey(lifts, m) {
  const P = [[TIP, -0.24], [CH[0] - 0.16, lifts[0]]];
  CH.forEach((c, i) => { P.push([c, lifts[i]]); if (i < CH.length - 1) P.push([(c + CH[i + 1]) / 2, Math.max(lifts[i], lifts[i + 1]) + 0.12]); });
  P.push([CH[4] + 0.18, lifts[4] + 0.1], [X1 + 0.05, 0.12]);
  const top = (u) => { if (u < P[0][0] || u > P[P.length - 1][0]) return -Infinity;
    for (let i = 1; i < P.length; i++) if (u <= P[i][0]) { const [a, ya] = P[i - 1], [b, yb] = P[i]; return lerp(ya, yb, (u - a) / (b - a)); } return -Infinity; };
  const g = new THREE.Group(); turn.add(g);
  const s = new THREE.Shape(); s.moveTo(TIP, BOT); s.lineTo(X1 + 0.3, BOT); s.lineTo(X1 + 0.3, 0.12);
  for (let i = P.length - 1; i >= 0; i--) s.lineTo(P[i][0], P[i][1]); s.lineTo(TIP, BOT);
  const bg = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }); bg.translate(0, 0, -0.05);
  const blade = new THREE.Mesh(bg, m); blade.castShadow = true; g.add(blade);
  const bs = new THREE.Shape(); bs.absarc(0, 0, 0.62, 0, Math.PI * 2); const h = new THREE.Path(); h.absarc(0.2, 0, 0.17, 0, Math.PI * 2, true); bs.holes.push(h);
  const og = new THREE.ExtrudeGeometry(bs, { depth: 0.12, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3, curveSegments: 48 }); og.translate(0, 0, -0.06);
  const bow = new THREE.Mesh(og, m); bow.position.set(X1 + 0.85, -0.14, 0); bow.castShadow = true; g.add(bow);
  g.visible = false; return { g, top };
}
const rightKey = makeKey(LIFT, nickel), wrongKey = makeKey(WRONG, wrongM);

label('pins', 'Pins'); label('springs', 'Springs'); label('driver', 'Driver pin'); label('keypin', 'Key pin');
label('case', 'Outer case'); label('cyl', 'Inner cylinder'); label('gap', 'The gap'); label('high', 'Too high'); label('low', 'Too low');
label('shear', 'Shear line'); label('egypt', 'Ancient Egypt'); label('yale', '1860s: Linus Yale Jr.');

// ---------------- timing ----------------
const c = (w, n, f) => cue(w, n, f);
const T = { inside: c('inside', 0, 3.7), pins: c('pins', 0, 5.45), springs: c('springs', 0, 7.8), two: c('two', 0, 10.0), cut: c('cut', 1, 9.63),
  gap: c('gap', 0, 12.0), outer: c('outer', 0, 12.8), inner: c('inner', 0, 13.8), cant: c("can't", 0, 15.2), wrong: c('wrong', 0, 17.2), high: c('high', 0, 18.8),
  low: c('low', 0, 19.7), right: c('right', 0, 21.1), lifts: c('lifts', 0, 22.3), shear: c('shear', 0, 25.1), nothing: c('nothing', 0, 26.8), turns: c('turns', 0, 28.5),
  ancient: c('ancient', 0, 29.4), wooden: c('wooden', 0, 30.8), linus: c('linus', 0, 32.9), today: c('today', 0, 35.7), end: TL.duration };
const LW = (x, y, z) => lock.localToWorld(V(x, y, z));
door.updateMatrixWorld(true); lock.updateMatrixWorld(true);
const secView = (dz = -12.2, x = 0.3) => ({ pos: LW(x, 0.55, dz), look: LW(x, -0.2, 0) });
const cam = camPath([
  { t: 0, pos: V(2.2, 1.25, 9.5), look: V(0.1, 2.0, 0), fov: 32, hold: 0.3 },
  { t: T.inside - 0.6, pos: V(LX + 0.35, LY + 0.05, 0.6), look: V(LX, LY, 0), fov: 30 },
  { t: T.inside + 1.1, ...secView(-12.2), drift: 0.06 },
  { t: T.gap - 0.3, ...secView(-12.2) },
  { t: T.gap + 0.4, ...secView(-11.2, 0.25), drift: 0.05 },
  { t: T.wrong - 0.4, ...secView(-13.8, 0.8) },
  { t: T.nothing - 0.4, ...secView(-13.0, 0.55) },
  { t: T.turns, pos: LW(7.5, 3.0, -10.5), look: LW(0.9, -0.1, 0), hold: 0.3 },
  { t: T.ancient + 0.2, pos: LW(4.5, 3.6, -12.5), look: LW(0.3, 0.2, 0), drift: 0.08 },
  { t: T.linus + 0.3, pos: LW(4.0, 3.0, -13.0), look: LW(0.3, 0.2, 0) },
  { t: T.linus + 1.7, pos: V(LX + 0.25, LY + 0.12, 0.75), look: V(LX - 0.05, LY, 0) },
  { t: T.end - 0.6, pos: V(2.0, 1.4, 6.8), look: V(0.0, 1.35, 0), fov: 32 },
]);
const tmpQ = new THREE.Quaternion(), tmpP = new THREE.Vector3();
const cRight = new THREE.Color(), cA = new THREE.Color(), cB = new THREE.Color();

run((t) => {
  // cut-away: opens as we arrive, closes before the final pull-back
  const cut = ease(span(t, T.inside - 0.45, T.inside + 0.3)) * (1 - ease(span(t, T.linus + 0.6, T.linus + 1.6)));
  setCut(0.002 + 0.22 * cut);
  capTop.position.y = LY + 0.22 * cut; capBot.position.y = LY - 0.22 * cut; capTop.visible = capBot.visible = false;
  for (const [cp, side] of doorCaps) { const y0 = LY + side * (side > 0 ? TOP : HR) * S, y1 = LY + side * 0.22 * cut;
    cp.visible = cut > 0.05; cp.scale.y = Math.max(0.001, Math.abs(y1 - y0)); cp.position.y = (y0 + y1) / 2; }
  // door swings open at the very end
  hinge.rotation.y = 1.1 * ease(span(t, T.end - 2.6, T.end - 0.4));

  // keys: wrong key in and out, right key in, then turn
  const wIn = ease(span(t, T.wrong - 0.3, T.wrong + 0.9)) * (1 - ease(span(t, T.low + 0.35, T.right - 0.05)));
  const rIn = ease(span(t, T.right - 0.1, T.lifts + 0.9));
  wrongKey.g.position.x = lerp(6.5, 0, wIn); wrongKey.g.visible = wIn > 0.001;
  rightKey.g.position.x = lerp(6.5, 0, rIn); rightKey.g.visible = rIn > 0.001;
  // jiggle: the cylinder tries to turn and is blocked (no key; then the wrong key)
  const jig = (t0) => { const u = span(t, t0, t0 + 0.6); return u > 0 && u < 1 ? Math.sin(u * Math.PI * 3) * 0.06 * (1 - u) : 0; };
  turn.rotation.x = jig(T.cant) + jig(T.low + 0.05) + Math.PI / 2 * ease(span(t, T.turns - 0.6, T.turns + 0.4));
  door.updateMatrixWorld(true);
  lock.getWorldQuaternion(tmpQ); lock.getWorldPosition(tmpP);
  housePlane.normal.set(0, 0, 1).applyQuaternion(tmpQ); housePlane.constant = -housePlane.normal.dot(tmpP);
  turn.getWorldQuaternion(tmpQ); plugPlane.normal.set(0, 0, 1).applyQuaternion(tmpQ); plugPlane.constant = -plugPlane.normal.dot(tmpP);
  // the lock is only needed in section while the door is cut
  housingM.clippingPlanes = ringM.clippingPlanes = cut > 0.01 ? [housePlane] : [];
  plugM.clippingPlanes = cut > 0.01 ? [plugPlane] : [];

  // pins ride whichever key is in
  const split0 = 0.08 * smooth(span(t, T.cut - 0.1, T.cut + 0.25)) * (1 - smooth(span(t, T.gap - 0.3, T.gap + 0.2)));
  const glowCut = smooth(span(t, T.cut - 0.15, T.cut + 0.2)) * (1 - smooth(span(t, T.gap - 0.3, T.gap)));
  const glowLine = smooth(span(t, T.shear - 1.3, T.shear - 0.9)) * (1 - smooth(span(t, T.turns + 0.2, T.turns + 0.8)));
  const glowWrong = smooth(span(t, T.high - 0.6, T.high - 0.3)) * (1 - smooth(span(t, T.low + 0.4, T.low + 0.7)));
  CH.forEach((x, i) => {
    let b = REST;
    if (wrongKey.g.visible) b = Math.max(b, wrongKey.top(x - wrongKey.g.position.x));
    if (rightKey.g.visible) b = Math.max(b, rightKey.top(x - rightKey.g.position.x));
    keyPins[i].position.y = b;
    const split = b + KEYPIN[i], dBot = Math.max(split, R) + split0;
    drivers[i].position.y = dBot + DRIVER / 2; springs[i].position.y = dBot + DRIVER; springs[i].scale.y = Math.max(0.05, TOP - 0.08 - (dBot + DRIVER));
    splits[i].position.y = split + split0 / 2;
    const k = Math.max(glowCut, glowLine, glowWrong); splits[i].material.opacity = k; splits[i].visible = k > 0.01;
  });
  // the gap = the shear line; shown when explaining the gap, again when every cut meets it
  const gapGlow = smooth(span(t, T.gap - 0.1, T.gap + 0.3)) * (1 - smooth(span(t, T.cant + 0.3, T.cant + 0.8)));
  shear.material.opacity = 0.9 * Math.max(gapGlow, glowLine, 0.55 * glowWrong); shear.visible = shear.material.opacity > 0.01;
  // ancient Egypt: everything turns to wood for a moment
  const w = smooth(span(t, T.ancient - 0.2, T.ancient + 0.5)) * (1 - smooth(span(t, T.linus - 0.3, T.linus + 0.3)));
  for (const [m, k] of recol) { cA.set(metal[k]); cB.set(wood[k]); m.color.lerpColors(cA, cB, w); m.metalness = lerp(k.endsWith('cap') ? 0.6 : 1, 0, w); m.roughness = lerp(0.3, 0.8, w); }

  const { dist } = cam(t);
  camera.updateMatrixWorld();
  // labels
  const vis = (a, b, fa = 0.25, fb = 0.25) => span(t, a, a + fa) * (1 - span(t, b - fb, b));
  showLabel('pins', LW(CH[1], 1.0, 0), [-150, -330], vis(T.pins - 0.1, T.springs - 0.1));
  showLabel('springs', LW(CH[3], 1.3, 0), [160, -350], vis(T.springs - 0.1, T.cut - 0.2));
  showLabel('driver', LW(CH[3], drivers[3].position.y, 0), [220, -360], vis(T.cut, T.gap - 0.1));
  showLabel('keypin', LW(CH[3], keyPins[3].position.y + 0.2, 0), [250, 190], vis(T.cut, T.gap - 0.1));
  showLabel('gap', LW(X0 + 0.15, R, 0), [150, -400], vis(T.gap - 0.05, T.outer - 0.05));
  showLabel('case', LW(X0 + 0.3, 1.3, 0), [150, -360], vis(T.outer - 0.05, T.cant + 0.4));
  showLabel('cyl', LW(X0 + 0.4, -0.3, 0), [180, 300], vis(T.inner - 0.05, T.cant + 0.4));
  showLabel('high', LW(CH[0], splits[0].position.y, 0), [-40, -420], vis(T.high - 0.1, T.low + 0.6));
  showLabel('low', LW(CH[3], splits[3].position.y, 0), [140, 330], vis(T.low - 0.1, T.low + 0.6));
  showLabel('shear', LW(X0 + 0.1, R, 0), [-60, -420], vis(T.shear - 0.05, T.nothing));
  showLabel('egypt', LW(0.3, 1.6, 0), [0, -380], vis(T.ancient, T.linus - 0.1));
  showLabel('yale', V(0.0, 2.25, 0), [0, -260], vis(T.linus + 0.1, T.end));
});
