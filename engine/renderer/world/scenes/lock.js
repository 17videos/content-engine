// How a key opens a lock: a sunny front porch, push in to the door's lock, then a cut-away
// through the door shows the real pin-tumbler mechanism at work.
import * as THREE from 'three';
import { TL, scene, camera, sun, aimShadow, canvasTex, speckle, rnd, mat, label, showLabel, run, cue,
         span, ease, easeOut, smooth, lerp, lerpV, ORANGE } from '../base.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const box = (w, h, d, m, x, y, z, parent = scene) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; parent.add(b); return b; };

// ---------------- textures ----------------
const grassTex = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#5f8f3a'; c.fillRect(0, 0, w, h); speckle(c, w, h, 9000, ['#4c7a2c', '#78a84a', '#3e6a26', '#8cbc58'], 3); }, [40, 40]);
const concreteTex = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#c9c4ba'; c.fillRect(0, 0, w, h); speckle(c, w, h, 7000, ['#b3ada2', '#dcd7cd', '#a39d92'], 2);
  c.strokeStyle = 'rgba(90,85,78,0.5)'; c.lineWidth = 3; for (let i = 0; i <= 2; i++) { c.beginPath(); c.moveTo(0, i * h / 2); c.lineTo(w, i * h / 2); c.stroke(); c.beginPath(); c.moveTo(i * w / 2, 0); c.lineTo(i * w / 2, h); c.stroke(); } }, [3, 2]);
const boardTex = canvasTex(256, 512, (c, w, h) => { const n = 8, bh = h / n;   // weatherboards
  for (let i = 0; i < n; i++) { const g = c.createLinearGradient(0, i * bh, 0, (i + 1) * bh); g.addColorStop(0, '#d8cfbb'); g.addColorStop(0.12, '#f3ecdc'); g.addColorStop(1, '#ebe3d0');
    c.fillStyle = g; c.fillRect(0, i * bh, w, bh); c.fillStyle = 'rgba(60,50,35,0.35)'; c.fillRect(0, (i + 1) * bh - 3, w, 3); }
  speckle(c, w, h, 1500, ['#cfc6b2', '#fffaf0'], 2); }, [8, 4.8]);
const tileTex = canvasTex(512, 512, (c, w, h) => { const rows = 8, cols = 6; c.fillStyle = '#7a3220'; c.fillRect(0, 0, w, h);
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols + 1; k++) { const x = (k + (r % 2) * 0.5) * w / cols, y = r * h / rows;
    const g = c.createLinearGradient(0, y, 0, y + h / rows); g.addColorStop(0, '#b65a3a'); g.addColorStop(1, '#8a3a24'); c.fillStyle = g;
    c.beginPath(); c.roundRect(x - w / cols / 2 + 3, y + 2, w / cols - 6, h / rows - 2, 10); c.fill(); } speckle(c, w, h, 2500, ['#5e2618', '#c46a48'], 2); }, [10, 4]);
const woodEnd = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#d9b583'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(140,95,50,0.35)'; c.lineWidth = 2;
  for (let i = 0; i < 40; i++) { c.beginPath(); const y = rnd() * h; c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + rnd() * 10 - 5, w * 0.7, y + rnd() * 10 - 5, w, y + rnd() * 8 - 4); c.stroke(); } });
const leafTex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#3f6e2a'; c.fillRect(0, 0, w, h); speckle(c, w, h, 3000, ['#2f5a1e', '#5d9440', '#4a7f30', '#76ad52'], 6); }, [2, 2]);

// ---------------- materials ----------------
const MT = {
  grass: mat({ map: grassTex, roughness: 1 }), concrete: mat({ map: concreteTex, roughness: 0.9 }),
  wall: mat({ map: boardTex, roughness: 0.85 }), trim: mat({ color: '#f6f4ef', roughness: 0.5 }),
  door: mat({ color: '#1f6a73', roughness: 0.38, metalness: 0.05 }), tile: mat({ map: tileTex, roughness: 0.8 }),
  glass: mat({ color: '#1d2a33', roughness: 0.04, metalness: 0.9, envMapIntensity: 1.3 }),
  brass: mat({ color: '#d9ae55', roughness: 0.28, metalness: 1 }), steel: mat({ color: '#b8bdc3', roughness: 0.32, metalness: 1 }),
  dark: mat({ color: '#2a2a2a', roughness: 0.6 }), leaf: mat({ map: leafTex, roughness: 0.9, flatShading: true }),
  trunk: mat({ color: '#6b4a2f', roughness: 0.9 }), pot: mat({ color: '#b5603a', roughness: 0.8 }), mat: mat({ color: '#5b4a3a', roughness: 1 }),
  inside: mat({ color: '#e9dcc6', roughness: 0.9, side: THREE.BackSide }), floorIn: mat({ color: '#9c6d43', roughness: 0.6 }),
};

// ---------------- the world ----------------
const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), MT.grass); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
box(2.8, 0.12, 1.7, MT.concrete, 0, 0.06, 0.92);                       // porch slab
box(1.2, 0.02, 6, MT.concrete, 0, 0.005, 4.6);                          // path
box(0.9, 0.012, 0.55, MT.mat, 0, 0.126, 0.45);                          // doormat
// house front wall with the door opening (x -0.5..0.5, y 0.12..2.2) and two windows
const DW = 0.92, DH = 2.04, DOOR_Y = 0.13, WZ = 0.06, WALL_T = 0.2, WALL_H = 2.9;
const OX = DW / 2 + 0.03;   // opening half-width (door + gap)
const wallM = [MT.wall, MT.wall, MT.wall, MT.wall, MT.wall, MT.wall];
const wallPiece = (x0, x1, y0, y1) => box(x1 - x0, y1 - y0, WALL_T, wallM, (x0 + x1) / 2, (y0 + y1) / 2, WZ - WALL_T / 2);
wallPiece(-5, -OX, 0, WALL_H); wallPiece(OX, 5, 0, WALL_H); wallPiece(-OX, OX, DOOR_Y + DH + 0.03, WALL_H);
for (const s of [-1, 1]) {   // jambs + architraves + windows
  box(0.025, DH + 0.03, WALL_T, MT.trim, s * (OX - 0.0125), DOOR_Y + (DH + 0.03) / 2, WZ - WALL_T / 2);
  box(0.09, DH + 0.12, 0.025, MT.trim, s * (OX + 0.045), DOOR_Y + (DH + 0.12) / 2 - 0.0, WZ + 0.0125);
  const wx = s * 1.75; box(1.1, 1.25, 0.03, MT.trim, wx, 1.55, WZ + 0.015); box(0.98, 1.13, 0.02, MT.glass, wx, 1.55, WZ + 0.03);
  box(0.03, 1.13, 0.04, MT.trim, wx, 1.55, WZ + 0.04); box(1.2, 0.05, 0.1, MT.trim, wx, 0.92, WZ + 0.05);
}
box(2 * OX + 0.18, 0.09, 0.025, MT.trim, 0, DOOR_Y + DH + 0.075, WZ + 0.0125);
box(2 * OX, 0.025, WALL_T, MT.trim, 0, DOOR_Y + DH + 0.0125 + 0.03, WZ - WALL_T / 2);
// eave + roof
box(10.4, 0.2, 0.08, MT.trim, 0, WALL_H + 0.05, WZ + 0.55);            // fascia
box(10.4, 0.03, 0.6, MT.trim, 0, WALL_H - 0.04, WZ + 0.28);            // soffit
box(10.4, 0.1, 0.1, mat({ color: '#e8e8e4', roughness: 0.4, metalness: 0.3 }), 0, WALL_H + 0.08, WZ + 0.63);   // gutter
{ const r = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 5), MT.tile); r.position.set(0, WALL_H + 0.1 + Math.sin(0.42) * 2.5, WZ + 0.55 - Math.cos(0.42) * 2.5);
  r.rotation.x = -Math.PI / 2 + 0.42; r.receiveShadow = true; scene.add(r); }
// inside: a warm hallway seen through the cut
{ const room = new THREE.Mesh(new THREE.BoxGeometry(4, 2.6, 3), MT.inside); room.position.set(0, 1.42, WZ - WALL_T - 1.5); scene.add(room);
  box(4, 0.02, 3, MT.floorIn, 0, 0.12, WZ - WALL_T - 1.5); const l = new THREE.PointLight('#ffd9a8', 2.5, 6); l.position.set(0, 2.3, -1.2); scene.add(l); }
// garden: hedges, pot plant, two trees, wall lamp, house number
function bush(x, y, z, r, n, parent = scene) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r * (0.55 + rnd() * 0.45), 1), MT.leaf);
    m.position.set((rnd() - 0.5) * r * 1.6, (rnd() - 0.2) * r * 0.9, (rnd() - 0.5) * r * 1.2); m.castShadow = m.receiveShadow = true; g.add(m); }
  return g;
}
for (let x = -4.6; x <= -1.3; x += 0.45) bush(x, 0.45, 0.55, 0.42, 4);
for (let x = 1.3; x <= 4.6; x += 0.45) bush(x, 0.45, 0.55, 0.42, 4);
{ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.38, 24), MT.pot); p.position.set(-0.85, 0.31, 0.45); p.castShadow = true; scene.add(p); bush(-0.85, 0.72, 0.45, 0.26, 6); }
for (const [x, z, s] of [[-5.2, 3.5, 1.2], [5.6, 2.8, 1.35]]) {
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * s, 0.16 * s, 2.6 * s, 10), MT.trunk); tr.position.set(x, 1.3 * s, z); tr.castShadow = true; scene.add(tr);
  bush(x, 3.1 * s, z, 1.0 * s, 9);
}
{ box(0.12, 0.2, 0.06, MT.dark, 0.85, 1.78, WZ + 0.03); const g = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), mat({ color: '#fff4d6', emissive: '#ffcf80', emissiveIntensity: 0.3 })); g.position.set(0.85, 1.74, WZ + 0.1); scene.add(g);
  const num = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#20262c'; c.font = '700 190px Montserrat, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('12', w / 2, h / 2 + 10); });
  const n = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), mat({ map: num, transparent: true, roughness: 0.4, metalness: 0.4 })); n.position.set(-0.85, 1.72, WZ + 0.002); scene.add(n); }
// clouds: soft billboards far behind the house
{ const ct = canvasTex(512, 256, (c, w, h) => { for (let i = 0; i < 26; i++) { const x = w * (0.15 + rnd() * 0.7), y = h * (0.45 + rnd() * 0.25), r = 40 + rnd() * 70;
    const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } });
  for (const [x, y, s] of [[-40, 34, 60], [25, 48, 75], [70, 26, 55], [-80, 55, 70], [0, 70, 60]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s / 2), new THREE.MeshBasicMaterial({ map: ct, transparent: true, depthWrite: false, fog: false, opacity: 0.95, toneMapped: false })); m.position.set(x, y, -150); scene.add(m); } }

// ---------------- the cut-away: a slot cut through door, jamb and wall to the right of the lock ----------------
const LX = DW / 2 - 0.07, LY = 1.08;                       // lock position on the door (70 mm backset)
// three.js clips where n.p + c < 0; with clipIntersection only the overlap of all four is removed
const cutPlanes = [new THREE.Plane(V(-1, 0, 0), LX), new THREE.Plane(V(1, 0, 0), -(LX + 0.55)), new THREE.Plane(V(0, -1, 0), LY), new THREE.Plane(V(0, 1, 0), -LY)];
const setCut = (h) => { cutPlanes[2].constant = LY - h; cutPlanes[3].constant = -(LY + h); };
setCut(0);
const cutMat = (m) => { m = m.clone(); m.clippingPlanes = cutPlanes; m.clipIntersection = true; m.side = THREE.DoubleSide; m.clipShadows = true; return m; };
// door leaf (painted, raised panels) — cut by the slot
const doorM = cutMat(MT.door), trimCut = cutMat(MT.trim), wallCut = cutMat(MT.wall);
const door = new THREE.Group(); scene.add(door);
box(DW, DH, 0.045, doorM, 0, DOOR_Y + DH / 2, 0, door);
for (const [py, ph] of [[0.42, 0.62], [1.38, 0.95]]) for (const s of [-1, 1]) {   // panel mouldings
  const px = s * 0.2, pw = 0.3;
  for (const [x, y, w, h] of [[px, py - ph / 2, pw, 0.03], [px, py + ph / 2, pw, 0.03], [px - pw / 2, py, 0.03, ph], [px + pw / 2, py, 0.03, ph]]) box(w, h, 0.012, doorM, x, DOOR_Y + y, 0.028, door);
}
// re-skin the jamb/architrave/wall on the cut side so they are cut too
scene.traverse(o => { if (o.isMesh && o.position.x > LX && o.position.x - (o.geometry.parameters?.width || 0) / 2 < LX + 0.55 && Math.abs(o.position.z) < 0.4 && o.position.y < 2.4 && o.position.y > 0.2) {
  if (o.material === MT.trim) o.material = trimCut; else if (Array.isArray(o.material)) o.material = wallCut; } });
// section caps (flat faces where the slot cuts through wood/wall)
const capWood = mat({ map: woodEnd, roughness: 0.8, side: THREE.DoubleSide });
const caps = new THREE.Group(); scene.add(caps);
const capTop = new THREE.Mesh(new THREE.PlaneGeometry(0.55, WALL_T + 0.05), capWood), capBot = capTop.clone();
for (const c of [capTop, capBot]) { c.rotation.x = -Math.PI / 2; c.position.set(LX + 0.275, LY, WZ - WALL_T / 2 + 0.0); caps.add(c); }

// door section faces at x = LX, above and below the lock body
const doorCaps = [];
for (const side of [1, -1]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(0.045, 1), mat({ color: '#d2ab76', roughness: 0.85, side: THREE.DoubleSide })); c.rotation.y = Math.PI / 2; c.position.set(LX + 0.0005, 0, 0); scene.add(c); doorCaps.push([c, side]); }
// ---------------- the lock (lock units; 1 unit = 18 mm) ----------------
const S = 0.018;
const R = 0.55, L = 2.6, X0 = -L / 2, X1 = L / 2;
const CH = [-0.9, -0.48, -0.06, 0.36, 0.78], KEYPIN = [0.42, 0.55, 0.36, 0.60, 0.47];
const DRIVER = 0.42, TOP = 1.55, REST = -0.1, PR = 0.085, HR = 0.84, TW = 0.33;
const LIFT = KEYPIN.map(l => R - l);
const lock = new THREE.Group(); lock.position.set(LX, LY, 0); lock.rotation.y = -Math.PI / 2; lock.scale.setScalar(S); scene.add(lock);
const turn = new THREE.Group(); lock.add(turn);
const housePlane = new THREE.Plane(V(-1, 0, 0), LX);       // keep world x <= LX (lock-local z >= 0)
const plugPlane = new THREE.Plane();
const secM = (m, plane) => { m = m.clone(); m.clippingPlanes = [plane]; m.side = THREE.DoubleSide; return m; };
const housingM = secM(mat({ color: '#c3c7cc', roughness: 0.3, metalness: 1 }), housePlane);
const plugM = secM(mat({ color: '#d6a94c', roughness: 0.28, metalness: 1 }), plugPlane);
const housingCapM = mat({ color: '#dfe2e6', roughness: 0.55, metalness: 0.6 }), plugCapM = mat({ color: '#efc56a', roughness: 0.5, metalness: 0.6 });
{ // housing body: round sleeve + tower, as an extrusion along the axis
  const s = new THREE.Shape(), cy = Math.sqrt(HR * HR - TW * TW);
  s.moveTo(TW, cy); s.lineTo(TW, TOP); s.lineTo(-TW, TOP); s.lineTo(-TW, cy); s.absarc(0, 0, HR, Math.atan2(cy, -TW), Math.atan2(cy, TW) + 2 * Math.PI, false);
  const hole = new THREE.Path(); hole.absarc(0, 0, R + 0.01, 0, Math.PI * 2, true); s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: L - 0.1, bevelEnabled: false, curveSegments: 48 }); g.rotateY(Math.PI / 2); g.translate(X0 - 0.05, 0, 0);
  const m = new THREE.Mesh(g, housingM); m.castShadow = true; lock.add(m);
  // collar ring on the outside face of the door
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.16, 16, 48), secM(MT.brass, housePlane)); ring.rotation.y = Math.PI / 2; ring.position.x = X1 - 0.08; lock.add(ring);
  // section face of the housing: bottom strip + tower with open chambers
  const capBox = (x0, x1, y0, y1) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), housingCapM); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0.002); b.rotation.y = Math.PI; lock.add(b); };
  capBox(X0 - 0.05, X1 - 0.15, -HR, -R - 0.01);
  const edges = [X0 - 0.05, ...CH.flatMap(c => [c - PR - 0.015, c + PR + 0.015]), X1 - 0.15];
  for (let i = 0; i < edges.length; i += 2) capBox(edges[i], edges[i + 1], R + 0.01, TOP);
  capBox(X0 - 0.05, X1 - 0.15, TOP - 0.08, TOP);   // chamber tops
}
// plug
{ const g = new THREE.CylinderGeometry(R, R, L, 64, 1); g.rotateZ(Math.PI / 2);
  const m = new THREE.Mesh(g, plugM); m.castShadow = true; turn.add(m);
  const capBox = (x0, x1, y0, y1) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), plugCapM); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0.003); b.rotation.y = Math.PI; turn.add(b); };
  const KW0 = -0.44, KW1 = 0.17;                                     // keyway (open slot the key slides into)
  capBox(X0, X1, -R, KW0);
  const edges = [X0, ...CH.flatMap(c => [c - PR - 0.015, c + PR + 0.015]), X1];
  for (let i = 0; i < edges.length; i += 2) capBox(edges[i], edges[i + 1], KW1, R);
  capBox(X0, CH[0] - 0.3, KW0, KW1);                                  // keyway ends at the back
  const face = new THREE.Mesh(new THREE.CircleGeometry(R, 48), plugM); face.rotation.y = Math.PI / 2; face.position.x = X1; turn.add(face);
  const slot = new THREE.Mesh(new THREE.PlaneGeometry(0.12, KW1 - KW0), mat({ color: '#111', roughness: 1 })); slot.rotation.y = Math.PI / 2; slot.position.set(X1 + 0.005, (KW0 + KW1) / 2, 0); turn.add(slot);
}
// pins and springs (shown whole, as in a cut-away model)
const keyPins = [], drivers = [], springs = [], splits = [];
const glowM = new THREE.MeshBasicMaterial({ color: ORANGE, transparent: true, toneMapped: false });
const helix = (() => { const pts = []; for (let i = 0; i <= 240; i++) { const a = i / 240 * Math.PI * 2 * 8; pts.push(V(Math.cos(a) * 0.066, i / 240, Math.sin(a) * 0.066)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 360, 0.014, 6, false); })();
const pinM = mat({ color: '#d4a246', roughness: 0.3, metalness: 1 }), drvM = mat({ color: '#8f969f', roughness: 0.3, metalness: 1 }), sprM = mat({ color: '#aab0b7', roughness: 0.35, metalness: 1 });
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
// key
const BOT = -0.4, TIP = -1.15;
const prof = (() => { const P = [[TIP, -0.24], [CH[0] - 0.16, LIFT[0]]];
  CH.forEach((c, i) => { P.push([c, LIFT[i]]); if (i < CH.length - 1) P.push([(c + CH[i + 1]) / 2, Math.max(LIFT[i], LIFT[i + 1]) + 0.12]); });
  P.push([CH[4] + 0.18, LIFT[4] + 0.1], [X1 + 0.05, 0.12]); return P; })();
const bladeTop = (u) => { if (u < prof[0][0] || u > prof[prof.length - 1][0]) return -Infinity;
  for (let i = 1; i < prof.length; i++) if (u <= prof[i][0]) { const [a, ya] = prof[i - 1], [b, yb] = prof[i]; return lerp(ya, yb, (u - a) / (b - a)); } return -Infinity; };
const key = new THREE.Group(); turn.add(key);
{ const s = new THREE.Shape(); s.moveTo(TIP, BOT); s.lineTo(X1 + 0.3, BOT); s.lineTo(X1 + 0.3, 0.12);
  for (let i = prof.length - 1; i >= 0; i--) s.lineTo(prof[i][0], prof[i][1]); s.lineTo(TIP, BOT);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }); g.translate(0, 0, -0.05);
  const nickel = mat({ color: '#dfe3e8', roughness: 0.22, metalness: 1 });
  const blade = new THREE.Mesh(g, nickel); blade.castShadow = true; key.add(blade);
  const bs = new THREE.Shape(); bs.absarc(0, 0, 0.62, 0, Math.PI * 2); const h = new THREE.Path(); h.absarc(0.2, 0, 0.17, 0, Math.PI * 2, true); bs.holes.push(h);
  const bg = new THREE.ExtrudeGeometry(bs, { depth: 0.12, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3, curveSegments: 48 }); bg.translate(0, 0, -0.06);
  const bow = new THREE.Mesh(bg, nickel); bow.position.set(X1 + 0.85, -0.14, 0); bow.castShadow = true; key.add(bow); }
// lever handle under the lock
{ const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.012, 32), MT.brass); rose.rotation.x = Math.PI / 2; rose.position.set(LX, 0.93, 0.028); rose.castShadow = true; scene.add(rose);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.05, 16), MT.brass); neck.rotation.x = Math.PI / 2; neck.position.set(LX, 0.93, 0.055); scene.add(neck);
  const lever = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.11, 6, 12), MT.brass); lever.rotation.z = Math.PI / 2; lever.position.set(LX - 0.055, 0.93, 0.078); lever.castShadow = true; scene.add(lever); }

label('pins', 'Pins'); label('driver', 'Driver pin'); label('keypin', 'Key pin'); label('shear', 'Shear line');

// ---------------- timing ----------------
const tPins = cue('pins', 0, 1.85), tCut = cue('cut', 0, 2.93), tKey = cue('key', 0, 4.23), tExact = cue('exact', 0, 5.82), tCyl = cue('cylinder', 0, 7.64);
const LW = (x, y, z) => lock.localToWorld(V(x, y, z));   // lock units -> world
const tmpQ = new THREE.Quaternion();

run((t) => {
  // cut-away opens while we push in
  const cut = ease(span(t, 1.55, 2.35)); setCut(0.002 + 0.22 * cut);
  capTop.position.y = LY + 0.22 * cut; capBot.position.y = LY - 0.22 * cut; caps.visible = cut > 0.3;
  for (const [c, side] of doorCaps) { const y0 = LY + side * (side > 0 ? TOP : HR) * S, y1 = LY + side * 0.22 * cut;
    c.visible = cut > 0.05; c.scale.y = Math.max(0.001, Math.abs(y1 - y0)); c.position.y = (y0 + y1) / 2; }
  // key in, then turn
  const ins = ease(span(t, tKey - 0.7, tExact - 0.2));
  key.position.x = lerp(6.5, 0, ins); key.visible = t > tKey - 0.75;
  turn.rotation.x = Math.PI / 2 * ease(span(t, tCyl - 0.1, tCyl + 0.95));
  lock.updateMatrixWorld(true);
  turn.getWorldQuaternion(tmpQ); plugPlane.normal.set(0, 0, 1).applyQuaternion(tmpQ); plugPlane.constant = -plugPlane.normal.dot(lock.position);
  // pins ride the key
  const gap = 0.08 * smooth(span(t, tCut - 0.1, tCut + 0.25)) * (1 - smooth(span(t, tKey - 0.9, tKey - 0.4)));
  const glowCut = smooth(span(t, tCut - 0.15, tCut + 0.2)) * (1 - smooth(span(t, tKey - 0.8, tKey - 0.4)));
  const glowLine = smooth(span(t, tExact - 0.1, tExact + 0.3)) * (1 - smooth(span(t, tCyl + 0.3, tCyl + 0.9)));
  CH.forEach((x, i) => {
    const bottom = Math.max(REST, bladeTop(x - key.position.x)); keyPins[i].position.y = bottom;
    const split = bottom + KEYPIN[i], dBot = Math.max(split, R) + gap;
    drivers[i].position.y = dBot + DRIVER / 2; springs[i].position.y = dBot + DRIVER; springs[i].scale.y = Math.max(0.05, TOP - 0.08 - (dBot + DRIVER));
    splits[i].position.y = split + gap / 2; splits[i].material.opacity = Math.max(glowCut, glowLine); splits[i].visible = splits[i].material.opacity > 0.01;
  });
  shear.material.opacity = 0.9 * glowLine; shear.visible = glowLine > 0.01;

  // camera: wide porch -> in front of the lock -> side-on to the cut-away -> three-quarter view for the turn
  const wideP = V(2.2, 1.25, 9.5), wideL = V(0.1, 2.0, 0);
  const nearP = V(LX + 0.35, LY + 0.05, 0.55), nearL = V(LX, LY, 0);
  const secP = LW(0.35, 0.55, -14.5), secL = LW(0.35, -0.2, 0);
  const turnP = LW(7.5, 3.0, -10.5), turnL = LW(0.9, -0.1, 0);
  const a = ease(span(t, 0, 1.9)), b = ease(span(t, 1.6, 2.9)), c = ease(span(t, tCyl - 0.6, tCyl + 0.9));
  // push in on a log scale so the approach speed feels even
  const pA = new THREE.Vector3().lerpVectors(wideP, nearP, 1 - Math.pow(1 - a, 1.6));
  let pos = pA.lerp(secP, b), look = wideL.clone().lerp(nearL, a).lerp(secL, b);
  pos.lerp(turnP, c); look.lerp(turnL, c);
  pos.x += Math.sin(t * 0.6) * 0.002 * b; pos.y += Math.sin(t * 0.8) * 0.0015 * b;   // slight handheld drift up close
  camera.position.copy(pos); camera.lookAt(look);
  camera.fov = lerp(32, 30, b); camera.near = lerp(0.05, 0.004, b); camera.updateProjectionMatrix();
  aimShadow(look.toArray(), lerp(4, 0.12, b));

  // labels
  camera.updateMatrixWorld();
  showLabel('pins', LW(CH[1], 1.15, 0), [-120, -330], span(t, tPins - 0.1, tPins + 0.2) * (1 - span(t, tCut - 0.35, tCut - 0.1)));
  const kc = span(t, tCut - 0.05, tCut + 0.25) * (1 - span(t, tKey - 0.7, tKey - 0.45));
  showLabel('driver', LW(CH[3], drivers[3].position.y, 0), [200, -360], kc);
  showLabel('keypin', LW(CH[3], keyPins[3].position.y + 0.2, 0), [250, 190], kc);
  showLabel('shear', LW(X0 + 0.1, R, 0), [-120, -380], span(t, tExact, tExact + 0.3) * (1 - span(t, tCyl - 0.5, tCyl - 0.2)));
});
