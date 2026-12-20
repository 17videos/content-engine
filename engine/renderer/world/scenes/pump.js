// FULL VIDEO 2: How a petrol pump knows your tank is full (world style).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TL, scene, camera, mat, label, showLabel, run, cue, span, ease, easeOut, smooth, lerp, ORANGE } from '../base.js';
import { V, box, cyl, TX, bush, tree, clouds, ground, camPath } from '../kit.js';

// ---------------- forecourt ----------------
ground(mat({ map: TX.asphalt([40, 40]), roughness: 0.95 }));
const conc = mat({ map: TX.concrete([2, 1], 2), roughness: 0.9 });
box(1.4, 0.15, 3.4, conc, -1.2, 0.075, 2.85);                                     // pump island
const white = mat({ color: '#f4f5f6', roughness: 0.45 }), teal = mat({ color: '#0f8f8a', roughness: 0.4 }), darkM = mat({ color: '#22262b', roughness: 0.5 });
{ // dispenser (unbranded)
  const d = new THREE.Group(); d.position.set(-1.2, 0.15, 2.75); scene.add(d);
  box(0.7, 1.75, 0.45, white, 0, 0.875, 0, d); box(0.72, 0.18, 0.47, teal, 0, 1.62, 0, d); box(0.72, 0.12, 0.47, teal, 0, 0.12, 0, d);
  box(0.42, 0.3, 0.02, darkM, 0, 1.2, -0.235, d);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.26), new THREE.MeshBasicMaterial({ map: TX.text('$ 64.20', { w: 512, h: 350, bg: '#0b1a12', fg: '#7dffb0', font: '800 120px Montserrat, sans-serif' }), toneMapped: false }));
  scr.rotation.y = Math.PI; scr.position.set(0, 1.2, -0.247); d.add(scr);
  box(0.12, 0.2, 0.1, darkM, 0.22, 0.85, -0.27, d);                                 // holster
}
{ // canopy on pillars, with a shop and trees behind
  box(9, 0.35, 7, white, -0.5, 4.6, 1.5); box(9.05, 0.12, 7.05, teal, -0.5, 4.38, 1.5);
  for (const [x, z] of [[-1.2, 1.55], [-1.2, 4.0]]) cyl(0.12, 0.12, 4.4, white, x, 2.2, z);
  const lit = mat({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.6 });
  for (let x = -4; x <= 3; x += 1.6) for (const z of [-0.5, 1.5, 3.5]) box(0.8, 0.02, 0.25, lit, x, 4.41, z);
  box(12, 3.2, 5, mat({ color: '#e9e4da', roughness: 0.8 }), 2, 1.6, -9); box(8, 2.2, 0.05, mat({ color: '#1e2a33', roughness: 0.05, metalness: 0.9 }), 2, 1.3, -6.48);
  box(12.2, 0.5, 5.2, teal, 2, 3.3, -9);
  for (const [x, z, s] of [[-9, -6, 1.3], [-6.5, -10, 1.1], [9, -4, 1.4], [12, 3, 1.2], [-10, 6, 1.25]]) tree(x, z, s, true);
  for (let x = -12; x < 14; x += 0.7) bush(x, 0.35, -12.5, 0.4, 3);
  clouds([[-40, 34, 60], [25, 48, 75], [70, 26, 55], [-80, 55, 70], [0, 70, 60]], -150);
}

// ---------------- car (stylised hatchback); can turn to x-ray ----------------
const carPaint = mat({ color: '#c8322b', roughness: 0.25, metalness: 0.35, transparent: true });
const carGlass = mat({ color: '#1b2630', roughness: 0.05, metalness: 0.8, transparent: true });
const carDark = mat({ color: '#1d1f22', roughness: 0.6, transparent: true });
const carMats = [carPaint, carGlass, carDark];
const car = new THREE.Group(); scene.add(car);
{ const body = new THREE.Mesh(new RoundedBoxGeometry(3.9, 0.75, 1.8, 6, 0.18), carPaint); body.position.set(0, 0.62, 0); car.add(body);
  const cab = new THREE.Mesh(new RoundedBoxGeometry(2.3, 0.62, 1.6, 6, 0.22), carGlass); cab.position.set(0.05, 1.22, 0); car.add(cab);
  const roof = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.08, 1.5, 4, 0.04), carPaint); roof.position.set(0.05, 1.53, 0); car.add(roof);
  for (const [x, z] of [[-1.25, 0.82], [1.3, 0.82], [-1.25, -0.82], [1.3, -0.82]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 28), carDark); w.rotation.x = Math.PI / 2; w.position.set(x, 0.33, z); car.add(w);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.25, 20), mat({ color: '#b9bec4', metalness: 1, roughness: 0.3, transparent: true })); hub.rotation.x = Math.PI / 2; hub.position.copy(w.position); car.add(hub); carMats.push(hub.material); }
  const lamp = mat({ color: '#ffd9d0', emissive: '#ff2a1a', emissiveIntensity: 0.4, transparent: true }); carMats.push(lamp);
  box(0.06, 0.16, 0.4, lamp, -1.96, 0.78, 0.6, car); box(0.06, 0.16, 0.4, lamp, -1.96, 0.78, -0.6, car);
  car.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); }
// filler pipe + tank (visible through the x-ray)
const FX = -1.3, MOUTH = V(FX, 0.8, 0.93), PIPE_END = V(FX, 0.42, 0.25);
const glassM = mat({ color: '#cfe6f5', roughness: 0.05, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide });
const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, MOUTH.distanceTo(PIPE_END), 32, 1, true), glassM);
const pipeEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(0.03, 0.03, MOUTH.distanceTo(PIPE_END), 8, 1, true), 1), new THREE.LineBasicMaterial({ color: '#5b6b78', transparent: true, opacity: 0 }));
pipe.position.copy(MOUTH).add(PIPE_END).multiplyScalar(0.5); pipe.quaternion.setFromUnitVectors(V(0, 1, 0), MOUTH.clone().sub(PIPE_END).normalize()); scene.add(pipe); pipe.add(pipeEdge);
const tank = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.26, 0.62), glassM); tank.position.set(FX, 0.3, 0); scene.add(tank);
const tankEdges = new THREE.LineSegments(new THREE.EdgesGeometry(tank.geometry), new THREE.LineBasicMaterial({ color: '#5b6b78', transparent: true, opacity: 0 })); tank.add(tankEdges);
const levelPlane = new THREE.Plane(V(0, -1, 0), 0.35);   // fuel kept below this height
const fuelM = mat({ color: '#e0a024', roughness: 0.15, transparent: true, opacity: 0, clippingPlanes: [levelPlane], side: THREE.DoubleSide, emissive: '#5a3500', emissiveIntensity: 0.4 });
const fuelTank = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.25, 0.6), fuelM); fuelTank.position.copy(tank.position); scene.add(fuelTank);
const fuelPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, MOUTH.distanceTo(PIPE_END), 24), fuelM); fuelPipe.position.copy(pipe.position); fuelPipe.quaternion.copy(pipe.quaternion); scene.add(fuelPipe);
// level surface discs (so the top of the fuel reads as a liquid surface)
const surfM = new THREE.MeshBasicMaterial({ color: '#ffd26a', transparent: true, opacity: 0, toneMapped: false });
const tankSurf = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.6), surfM); tankSurf.rotation.x = -Math.PI / 2; tankSurf.position.set(FX, 0.35, 0); scene.add(tankSurf);

// ---------------- the nozzle ----------------
// nozzle-local 2D: x along the body (spout end at x=0, hose end at x=0.26), y up. Local z faces the camera (world -x).
const noz = new THREE.Group(); noz.rotation.y = -Math.PI / 2; scene.add(noz);
const SP = 30 * Math.PI / 180, SD = V(-Math.cos(SP), -Math.sin(SP), 0), SLEN = 0.2, ROOT = V(0, 0.03, 0);
noz.position.copy(MOUTH).sub(V(0, 0.03, 0)).add(V(0, 0, 0.0));   // spout root sits at the filler mouth
const tipLocal = ROOT.clone().addScaledVector(SD, SLEN), holeLocal = ROOT.clone().addScaledVector(SD, SLEN - 0.016).add(V(0.004, -0.008, 0));
const nozPlane = new THREE.Plane();
const clipM = (o) => mat({ ...o, clippingPlanes: [nozPlane], side: THREE.DoubleSide });
const bodyM = clipM({ color: '#2b2e33', roughness: 0.45, metalness: 0.3 }), guardM = clipM({ color: '#1f9a4a', roughness: 0.6 }), spoutM = clipM({ color: '#c9ced4', roughness: 0.25, metalness: 1 });
{ const s = new THREE.Shape();
  s.moveTo(0.26, 0.012); s.lineTo(0.26, 0.055); s.quadraticCurveTo(0.26, 0.066, 0.245, 0.066); s.lineTo(0.12, 0.066);
  s.quadraticCurveTo(0.11, 0.098, 0.085, 0.1); s.lineTo(0.025, 0.1); s.quadraticCurveTo(0.0, 0.098, -0.004, 0.07); s.lineTo(-0.006, 0.012);
  s.quadraticCurveTo(-0.004, 0.0, 0.01, 0.0); s.lineTo(0.245, 0.0); s.quadraticCurveTo(0.26, 0.0, 0.26, 0.012);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.006, bevelSegments: 3, curveSegments: 16 }); g.translate(0, 0, -0.025);
  const body = new THREE.Mesh(g, bodyM); body.castShadow = true; noz.add(body);
  // hand guard loop
  const o = new THREE.Shape(); o.moveTo(0.03, 0.0); o.lineTo(0.03, -0.07); o.quadraticCurveTo(0.03, -0.085, 0.05, -0.085); o.lineTo(0.215, -0.085); o.quadraticCurveTo(0.235, -0.085, 0.235, -0.065); o.lineTo(0.235, 0.0);
  o.lineTo(0.222, 0.0); o.lineTo(0.222, -0.062); o.quadraticCurveTo(0.222, -0.073, 0.21, -0.073); o.lineTo(0.055, -0.073); o.quadraticCurveTo(0.043, -0.073, 0.043, -0.06); o.lineTo(0.043, 0.0);
  const gg = new THREE.ExtrudeGeometry(o, { depth: 0.03, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2 }); gg.translate(0, 0, -0.015);
  const guard = new THREE.Mesh(gg, guardM); guard.castShadow = true; noz.add(guard);
  // spout tube
  const sg = new THREE.CylinderGeometry(0.0105, 0.0105, SLEN, 28, 1, true); const sp = new THREE.Mesh(sg, spoutM);
  sp.position.copy(ROOT).addScaledVector(SD, SLEN / 2); sp.quaternion.setFromUnitVectors(V(0, 1, 0), SD); noz.add(sp);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0125, 0.004, 10, 28), spoutM); ring.position.copy(ROOT).addScaledVector(SD, 0.01); ring.quaternion.setFromUnitVectors(V(0, 0, 1), SD); noz.add(ring);
}
// lever (pivots at its back end), hose
const lever = new THREE.Group(); lever.position.set(0.205, -0.006, 0); noz.add(lever);
{ const lg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.011, 0.022), clipM({ color: '#9aa1a8', roughness: 0.35, metalness: 0.9 })); lg.position.set(-0.08, -0.016, 0); lg.rotation.z = -0.2; lever.add(lg); }
{ const hp = [V(0.26, 0.03, 0), V(0.4, 0.06, 0), V(0.62, 0.3, 0.08), V(1.0, 0.75, 0.3), V(1.35, 1.0, 0.2)];
  const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hp), 60, 0.016, 12), mat({ color: '#141516', roughness: 0.7 })); hose.castShadow = true; noz.add(hose); }

// section internals (on the cut face, local z = 0)
const sec = new THREE.Group(); noz.add(sec); sec.visible = false;
const secFaceM = mat({ color: '#c9ced5', roughness: 0.55, metalness: 0.4 }), chanM = mat({ color: '#2a2f36', roughness: 0.8 }), airTubeM = mat({ color: '#4d6c88', roughness: 0.6 });
const flat = (pts, m, z) => { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) s.lineTo(p[0], p[1]);
  const me = new THREE.Mesh(new THREE.ShapeGeometry(s), m); me.position.z = z; sec.add(me); return me; };
const rect = (x0, y0, x1, y1, m, z) => flat([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], m, z);
const strip = (a, b, w, m, z) => { const d = b.clone().sub(a).normalize(), n = V(-d.y, d.x, 0).multiplyScalar(w / 2);
  return flat([[a.x + n.x, a.y + n.y], [b.x + n.x, b.y + n.y], [b.x - n.x, b.y - n.y], [a.x - n.x, a.y - n.y]], m, z); };
{ // section face: same outline as the body
  const s = new THREE.Shape();
  s.moveTo(0.26, 0.012); s.lineTo(0.26, 0.055); s.quadraticCurveTo(0.26, 0.066, 0.245, 0.066); s.lineTo(0.12, 0.066);
  s.quadraticCurveTo(0.11, 0.098, 0.085, 0.1); s.lineTo(0.025, 0.1); s.quadraticCurveTo(0.0, 0.098, -0.004, 0.07); s.lineTo(-0.006, 0.012);
  s.quadraticCurveTo(-0.004, 0.0, 0.01, 0.0); s.lineTo(0.245, 0.0); s.quadraticCurveTo(0.26, 0.0, 0.26, 0.012);
  const f = new THREE.Mesh(new THREE.ShapeGeometry(s, 16), secFaceM); f.position.z = 0.0004; sec.add(f);
  // spout wall section
  strip(ROOT, tipLocal, 0.021, secFaceM, 0.0004);
}
// main fuel channel with the venturi pinch, then the spout bore
flat([[0.262, 0.019], [0.06, 0.019], [0.042, 0.025], [0.028, 0.025], [0.014, 0.022], [-0.002, 0.022], [-0.002, 0.038], [0.014, 0.038], [0.028, 0.035], [0.042, 0.035], [0.06, 0.041], [0.262, 0.041]], chanM, 0.0008);
strip(ROOT, tipLocal, 0.015, chanM, 0.0008);
rect(0.026, 0.035, 0.031, 0.083, chanM, 0.0008);              // vacuum passage: venturi throat -> chamber
rect(0.016, 0.076, 0.104, 0.092, chanM, 0.0008);              // diaphragm chamber
rect(0.172, 0.041, 0.19, 0.062, chanM, 0.0008);               // valve slot
// air tube: tip hole -> along the spout floor -> up the front of the body -> chamber
const AIR = [holeLocal.clone(), ROOT.clone().addScaledVector(SD, 0.012).add(V(0.003, -0.006, 0)), V(0.009, 0.012, 0), V(0.009, 0.084, 0), V(0.024, 0.084, 0)];
for (let i = 0; i < AIR.length - 1; i++) strip(AIR[i], AIR[i + 1], 0.004, airTubeM, 0.0011);
const holeRing = new THREE.Mesh(new THREE.RingGeometry(0.0035, 0.0055, 24), new THREE.MeshBasicMaterial({ color: ORANGE, transparent: true, toneMapped: false }));
holeRing.position.copy(holeLocal).setZ(0.0016); noz.add(holeRing);
// diaphragm, stem + latch pin, valve gate
const diaM = mat({ color: '#7a1f1f', roughness: 0.7 });
const dia = new THREE.Mesh(new THREE.PlaneGeometry(0.082, 0.004, 16, 1), diaM); dia.position.set(0.06, 0.084, 0.0013); sec.add(dia);
const diaBase = dia.geometry.attributes.position.array.slice();
const stem = new THREE.Group(); sec.add(stem);
{ rect(0.058, 0.084, 0.062, 0.106, mat({ color: '#9aa1a8', metalness: 0.8, roughness: 0.3 }), 0.0014).removeFromParent(); }
const stemRod = new THREE.Mesh(new THREE.PlaneGeometry(0.004, 0.024), mat({ color: '#9aa1a8', metalness: 0.8, roughness: 0.3 })); stemRod.position.set(0.06, 0.096, 0.0014); stem.add(stemRod);
const latchM = new THREE.MeshBasicMaterial({ color: '#ffbf5a', toneMapped: false });
const latch = new THREE.Mesh(new THREE.PlaneGeometry(0.016, 0.006), latchM); latch.position.set(0.069, 0.106, 0.0015); stem.add(latch);
const notch = rect(0.074, 0.101, 0.09, 0.111, chanM, 0.0009);
const gate = new THREE.Mesh(new THREE.PlaneGeometry(0.014, 0.026), mat({ color: '#e6e9ec', metalness: 0.6, roughness: 0.3 })); gate.position.set(0.181, 0.052, 0.0014); sec.add(gate);
// moving fuel dashes and air bubbles
const fuelPath = [V(0.262, 0.03, 0), V(0.06, 0.03, 0), V(0.0, 0.03, 0), ROOT.clone(), tipLocal.clone()];
const airPath = [...AIR, V(0.028, 0.08, 0), V(0.028, 0.036, 0), V(0.016, 0.03, 0), ROOT.clone(), tipLocal.clone()];
const along = (path, u) => { const segs = []; let tot = 0; for (let i = 0; i < path.length - 1; i++) { const l = path[i].distanceTo(path[i + 1]); segs.push(l); tot += l; }
  let d = ((u % 1) + 1) % 1 * tot; for (let i = 0; i < segs.length; i++) { if (d <= segs[i]) return path[i].clone().lerp(path[i + 1], d / segs[i]); d -= segs[i]; } return path[path.length - 1].clone(); };
const dashM = new THREE.MeshBasicMaterial({ color: '#ffb534', transparent: true, toneMapped: false });
const dashes = Array.from({ length: 36 }, () => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.0028, 10), dashM); sec.add(m); return m; });
const bubM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, toneMapped: false });
const bubbles = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.0022, 12), bubM); sec.add(m); return m; });
// splash droplets
const dropM = new THREE.MeshBasicMaterial({ color: '#ffc04a', transparent: true, toneMapped: false });
const drops = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.003 + 0.0015 * (i % 3), 10, 8), dropM); scene.add(m); m.visible = false; return m; });

label('q', 'Tank full?'); label('hole', 'Sensing hole'); label('venturi', 'Venturi'); label('air', 'Air tube'); label('fuel', 'Fuel rises');
label('dia', 'Diaphragm'); label('latch', 'Latch'); label('valve', 'Valve'); label('mech', 'No electronics'); label('splash', 'Splash');

// ---------------- timing ----------------
const T = { look: cue('look', 0, 2.8), hole: cue('hole', 0, 5.1), as: cue('as', 0, 5.85), pinch: cue('pinch', 0, 9.0), suction2: cue('suction', 1, 11.5),
  tube: cue('tube', 0, 14.3), nothing: cue('nothing', 0, 16.2), but: cue('but', 0, 17.5), rises: cue('rises', 0, 18.7), covers: cue('covers', 0, 19.4), cant: cue("can't", 0, 20.5),
  builds: cue('builds', 0, 22.9), dia: cue('diaphragm', 0, 24.0), latch: cue('latch', 0, 25.5), valve: cue('valve', 0, 26.6), click: cue('click', 0, 28.4),
  elec: cue('electronics', 0, 30.3), early: cue('early', 0, 32.7), splash: cue('splash', 0, 33.8), end: TL.duration };
noz.updateMatrixWorld(true);
const NW = (x, y, z = 0) => noz.localToWorld(V(x, y, z));
const secCam = (cx, cy, d) => ({ pos: NW(cx, cy, d), look: NW(cx, cy, 0) });
const tankCam = (y, z, d) => ({ pos: V(FX - d, y, z), look: V(FX, y, z) });
const C = 0.012;   // fast "cut" between two keys
const cam = camPath([
  { t: 0, pos: V(-7.8, 1.7, 3.0), look: V(-1.1, 0.95, 0.6), fov: 34, hold: 0.2 },
  { t: T.look - 0.2, pos: V(-3.6, 1.45, 2.0), look: V(-1.3, 0.85, 1.0), fov: 30 },
  { t: T.look + 0.9, ...tankCam(0.72, 0.85, 1.25), drift: 0.15 },
  { t: T.as - 0.1, ...tankCam(0.74, 0.86, 1.1) },
  { t: T.as + 0.9, ...secCam(0.06, 0.0, 1.45), drift: 0.12 },
  { t: T.pinch - 0.4, ...secCam(0.06, 0.0, 1.3) },
  { t: T.suction2, ...secCam(0.05, 0.0, 1.3), drift: 0.1 },
  { t: T.but - 0.2, ...secCam(0.05, 0.0, 1.4) },
  { t: T.but + 0.8, ...tankCam(0.55, 0.45, 3.4), drift: 0.12 },
  { t: T.cant + 0.5, ...tankCam(0.6, 0.6, 2.6) },
  { t: T.builds - 0.2, ...secCam(0.1, 0.02, 0.95), drift: 0.12 },
  { t: T.valve + 0.6, ...secCam(0.12, 0.0, 1.1) },
  { t: T.click - 0.5, pos: NW(0.55, 0.4, 0.85), look: NW(0.1, -0.02, 0), drift: 0.1 },
  { t: T.early - 0.6, pos: NW(0.52, 0.38, 0.8), look: NW(0.1, -0.02, 0) },
  { t: T.early - 0.6 + C, ...tankCam(0.6, 0.6, 1.7), drift: 0.18 },
  { t: T.end, ...tankCam(0.6, 0.6, 1.4) },
]);
const tmpQ = new THREE.Quaternion(), tmpP = new THREE.Vector3();
const xLocal = 1.0;

run((t) => {
  // x-ray: car fades to a ghost so the filler pipe and tank show (from "look" until "click"); also for the splash
  const xr = Math.max(smooth(span(t, T.look - 0.3, T.look + 0.5)) * (1 - smooth(span(t, T.click - 0.9, T.click - 0.4))), t > T.early - 0.6 ? 1 : 0);
  for (const m of carMats) { m.opacity = lerp(1, 0.12, xr); m.depthWrite = xr < 0.05; }
  glassM.opacity = 0.38 * xr; tankEdges.material.opacity = 0.8 * xr; pipeEdge.material.opacity = 0.8 * xr; fuelM.opacity = 0.85 * xr; surfM.opacity = 0.7 * xr;
  // nozzle cut-away while explaining the inside
  const cutOn = (t > T.as - 0.1 && t < T.click - 0.5);
  noz.getWorldQuaternion(tmpQ); noz.getWorldPosition(tmpP);
  nozPlane.normal.set(0, 0, -1).applyQuaternion(tmpQ); nozPlane.constant = -nozPlane.normal.dot(tmpP);
  for (const m of [bodyM, guardM, spoutM]) m.clippingPlanes = cutOn ? [nozPlane] : [];
  sec.visible = cutOn;
  // fuel level: fills the tank, then rushes up the pipe to cover the hole; reset (lower) for the splash beat
  let level = lerp(0.33, 0.425, smooth(span(t, T.but, T.rises + 0.2))) + (0.715 - 0.425) * smooth(span(t, T.rises + 0.2, T.covers + 0.6));
  if (t > T.early - 0.6) level = 0.52 + 0.006 * Math.sin(t * 9);
  levelPlane.constant = level; tankSurf.position.y = Math.min(level, 0.425); tankSurf.visible = level < 0.43;
  // valve and lever: open until the latch trips
  const shut = easeOut(span(t, T.valve - 0.25, T.valve - 0.05));
  const flowing = (t > T.as - 0.2 && t < T.valve - 0.1) ? 1 : 0;
  gate.position.y = lerp(0.052, 0.03, shut);
  lever.rotation.z = (t > T.click - 0.15 && t < T.early - 0.6) ? -0.22 * easeOut(span(t, T.click - 0.15, T.click)) : 0;
  // air gets in until the hole is covered; then suction builds and pulls the diaphragm
  const airOn = t > T.suction2 - 0.3 && t < T.covers + 0.5;
  const pull = smooth(span(t, T.builds - 0.3, T.dia + 0.3));
  const pa = dia.geometry.attributes.position;
  for (let i = 0; i < pa.count; i++) { const x = diaBase[i * 3]; pa.setY(i, diaBase[i * 3 + 1] - pull * 0.008 * Math.cos(x / 0.041 * Math.PI / 2)); }
  pa.needsUpdate = true;
  stem.position.y = -0.006 * pull;
  latch.position.x = 0.069 - 0.012 * smooth(span(t, T.latch - 0.3, T.latch));
  latchM.color.set(t > T.latch - 0.4 && t < T.valve + 0.6 ? '#ffbf5a' : '#c9ced4');
  dashes.forEach((d, i) => { const p = along(fuelPath, i / dashes.length + t * 0.55); d.position.set(p.x, p.y, 0.0018); d.visible = flowing > 0 && cutOn; });
  bubbles.forEach((b, i) => { const p = along(airPath, i / bubbles.length + t * 0.32); b.position.set(p.x, p.y, 0.002); b.visible = airOn && cutOn; });
  holeRing.material.opacity = Math.max(smooth(span(t, T.hole - 0.3, T.hole)) * (1 - smooth(span(t, T.as + 0.5, T.as + 1))), smooth(span(t, T.covers - 0.2, T.covers + 0.2)) * (1 - smooth(span(t, T.builds, T.builds + 0.4))),
    smooth(span(t, T.splash, T.splash + 0.2)) * (1 - smooth(span(t, T.end - 0.8, T.end))));
  holeRing.scale.setScalar(1 + 0.25 * Math.sin(t * 10));
  // splash: droplets leap up the pipe and hit the hole
  const sp = span(t, T.splash - 0.25, T.splash + 0.45);
  drops.forEach((d, i) => { d.visible = sp > 0 && sp < 1; const u = sp; const start = V(FX, 0.52, 0.42 + i * 0.006), hole = NW(holeLocal.x, holeLocal.y);
    const p = start.clone().lerp(hole, Math.min(1, u * 1.3)); p.y += Math.sin(Math.min(1, u * 1.3) * Math.PI) * 0.012 + (i - 3) * 0.002; p.x = FX - 0.01; d.position.copy(p); });

  cam(t); camera.updateMatrixWorld();
  const vis = (a, b, fa = 0.25, fb = 0.25) => span(t, a, a + fa) * (1 - span(t, b - fb, b));
  showLabel('q', V(FX - 0.2, 0.62, 0.0), [0, -420], vis(0.6, T.look - 0.2));
  showLabel('hole', NW(holeLocal.x, holeLocal.y), [-200, 300], vis(T.hole - 0.3, T.as + 0.4));
  showLabel('venturi', NW(0.03, 0.03), [-120, -380], vis(T.pinch - 0.1, T.suction2 + 0.3));
  showLabel('air', NW(0.009, 0.06), [-200, -320], vis(T.tube - 0.3, T.but - 0.2));
  showLabel('fuel', V(FX, Math.min(level, 0.7), 0.55), [-150, 300], vis(T.rises - 0.2, T.builds - 0.4));
  showLabel('dia', NW(0.06, 0.084), [0, -380], vis(T.dia - 0.2, T.latch - 0.1));
  showLabel('latch', NW(0.069, 0.106), [200, -360], vis(T.latch - 0.1, T.valve - 0.1));
  showLabel('valve', NW(0.181, 0.035), [60, 340], vis(T.valve - 0.1, T.click - 0.5));
  showLabel('mech', NW(0.12, 0.05), [0, -420], vis(T.elec - 0.4, T.early - 0.6));
  showLabel('splash', V(FX, 0.56, 0.5), [-120, 330], vis(T.splash - 0.1, T.end));
});
