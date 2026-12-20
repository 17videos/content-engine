// FULL VIDEO 2 (v2 look): How a petrol pump knows your tank is full.
// v2: detailed forecourt, sculpted hatchback, and a true 3D cut-away nozzle (hollow passages, flowing fuel, spring-loaded valve).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TL, scene, camera, mat, canvasTex, speckle, rnd, label, showLabel, run, cue, span, ease, easeOut, smooth, lerp, ORANGE, usePost, setFocus, setVignette, post } from '../base.js';
import { V, box, cyl, rbox, TX, bush, clouds, ground, camPath, hatchMat, springGeo, hatchback, gumTree } from '../kit.js';
usePost({ ao: true, aoRadius: 0.3, bloom: 0.35, bloomThreshold: 0.9, dof: true });

// ---------------- forecourt ----------------
ground(mat({ map: TX.asphalt([40, 40]), roughness: 0.95 }));
const slab = canvasTex(1024, 1024, (c, w, h) => { c.fillStyle = '#a9a49b'; c.fillRect(0, 0, w, h); speckle(c, w, h, 16000, ['#98928a', '#bab5ad', '#8a857c'], 2);
  for (let i = 0; i < 9; i++) { const x = rnd() * w, y = rnd() * h, r = 30 + rnd() * 90; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(40,36,30,0.35)'); g.addColorStop(1, 'rgba(40,36,30,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
  c.strokeStyle = 'rgba(70,66,60,0.55)'; c.lineWidth = 4; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(0, i * h / 4); c.lineTo(w, i * h / 4); c.stroke(); c.beginPath(); c.moveTo(i * w / 4, 0); c.lineTo(i * w / 4, h); c.stroke(); } }, [3, 3]);
const pad = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), mat({ map: slab, roughness: 0.85 })); pad.rotation.x = -Math.PI / 2; pad.position.set(0, 0.004, 1); pad.receiveShadow = true; scene.add(pad);
// painted bay lines
const paintM = mat({ color: '#f1f1ec', roughness: 0.7 });
for (const z of [-1.35, 5.5]) box(6, 0.004, 0.1, paintM, -0.5, 0.008, z);
const conc = mat({ map: TX.concrete([2, 1], 2), roughness: 0.9 }), kerbY = mat({ color: '#f2c318', roughness: 0.6 });
rbox(1.4, 0.15, 3.4, 0.05, conc, -1.2, 0.075, 2.85);                                // pump island
rbox(1.44, 0.06, 3.44, 0.03, kerbY, -1.2, 0.03, 2.85);
const white = mat({ color: '#f3f4f5', roughness: 0.35 }), teal = mat({ color: '#0f8f8a', roughness: 0.35 }), darkM = mat({ color: '#1f2328', roughness: 0.45 });
for (const z of [4.45]) { cyl(0.07, 0.07, 0.9, kerbY, -1.2, 0.6, z); cyl(0.075, 0.075, 0.08, darkM, -1.2, 0.9, z); }      // bollards
// dispenser: rounded body, lit header, live display, grade buttons, card panel, holster and hose boom
const dispCanvas = document.createElement('canvas'); dispCanvas.width = 512; dispCanvas.height = 360; const dispTex = new THREE.CanvasTexture(dispCanvas); dispTex.colorSpace = THREE.SRGBColorSpace;
function drawDisplay(litres) { const c = dispCanvas.getContext('2d'); c.fillStyle = '#071510'; c.fillRect(0, 0, 512, 360);
  c.fillStyle = '#7dffb0'; c.textAlign = 'right'; c.font = '800 54px Montserrat, sans-serif'; c.fillText('$', 120, 110); c.font = '800 112px Montserrat, sans-serif'; c.fillText((litres * 1.899).toFixed(2), 490, 130);
  c.font = '800 44px Montserrat, sans-serif'; c.fillStyle = '#4fd08a'; c.fillText('LITRES', 200, 250); c.font = '800 84px Montserrat, sans-serif'; c.fillStyle = '#7dffb0'; c.fillText(litres.toFixed(2), 490, 265);
  c.font = '800 34px Montserrat, sans-serif'; c.fillStyle = '#3aa86e'; c.fillText('189.9 c/L', 490, 330); dispTex.needsUpdate = true; }
drawDisplay(0);
{ const d = new THREE.Group(); d.position.set(-1.2, 0.15, 2.75); scene.add(d);
  rbox(0.74, 1.8, 0.5, 0.06, white, 0, 0.9, 0, d); rbox(0.78, 0.26, 0.54, 0.05, teal, 0, 1.86, 0, d); rbox(0.78, 0.14, 0.54, 0.04, teal, 0, 0.07, 0, d);
  const hdr = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.12), new THREE.MeshBasicMaterial({ map: TX.text('FUEL', { w: 512, h: 100, fg: '#ffffff', font: '900 80px Montserrat, sans-serif' }), transparent: true, toneMapped: false }));
  hdr.rotation.y = Math.PI; hdr.position.set(0, 1.86, -0.272); d.add(hdr);
  rbox(0.5, 0.38, 0.04, 0.02, darkM, 0, 1.38, -0.25, d);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.31), mat({ map: dispTex, emissiveMap: dispTex, emissive: '#ffffff', emissiveIntensity: 1.1, roughness: 0.15 }));
  scr.rotation.y = Math.PI; scr.position.set(0, 1.38, -0.272); d.add(scr);
  [['#d8282a', '91'], ['#f0b419', '95'], ['#1f9a4a', '98'], ['#222', 'D']].forEach(([col, txt], i) => {
    const b = rbox(0.13, 0.09, 0.03, 0.015, mat({ color: col, roughness: 0.4, emissive: col, emissiveIntensity: 0.15 }), -0.21 + i * 0.14, 1.07, -0.25, d);
    const lt = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.06), new THREE.MeshBasicMaterial({ map: TX.text(txt, { w: 256, h: 150, fg: '#fff', font: '900 110px Montserrat, sans-serif' }), transparent: true }));
    lt.rotation.y = Math.PI; lt.position.set(-0.21 + i * 0.14, 1.07, -0.267); d.add(lt); });
  rbox(0.26, 0.3, 0.03, 0.02, darkM, 0.14, 0.7, -0.25, d);                   // card/keypad panel
  for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) rbox(0.045, 0.035, 0.012, 0.008, mat({ color: '#c9ced4', metalness: 0.8, roughness: 0.3 }), 0.08 + k * 0.06, 0.62 + r * 0.05, -0.268, d);
  rbox(0.14, 0.24, 0.12, 0.03, darkM, -0.22, 0.85, -0.29, d);                 // holster
  for (const z of [-0.6, 0.6]) rbox(0.7, 0.03, 0.03, 0.01, mat({ color: '#d8282a', roughness: 0.5 }), 0, 0.3, z * 0.42, d);
}
{ // canopy with lit fascia and underside lights, shop with glazing and sign band, price pylon, gums
  rbox(9, 0.5, 7, 0.06, white, -0.5, 4.65, 1.5); rbox(9.06, 0.18, 7.06, 0.05, teal, -0.5, 4.34, 1.5);
  for (const [x, z] of [[-1.2, 1.55], [-1.2, 4.0]]) { rbox(0.3, 4.3, 0.3, 0.06, white, x, 2.15, z); rbox(0.32, 0.5, 0.32, 0.06, teal, x, 0.25, z); }
  const lit = mat({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 2.2 });
  for (let x = -4; x <= 3; x += 1.6) for (const z of [-0.5, 1.5, 3.5]) rbox(0.9, 0.03, 0.3, 0.01, lit, x, 4.25, z);
  const shopM = mat({ color: '#ece7de', roughness: 0.8 });
  box(12, 3.2, 5, shopM, 2, 1.6, -9);
  const gl = mat({ color: '#2a3b48', roughness: 0.04, metalness: 0.9, envMapIntensity: 1.4 });
  box(8, 2.3, 0.05, gl, 2, 1.25, -6.48);
  for (let x = -2; x <= 6; x += 1) box(0.06, 2.3, 0.08, darkM, x, 1.25, -6.45);
  rbox(12.2, 0.7, 5.3, 0.05, teal, 2, 3.4, -9);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.5), new THREE.MeshBasicMaterial({ map: TX.text('FUEL  ·  FOOD  ·  COFFEE', { w: 1024, h: 128, fg: '#ffffff', font: '900 64px Montserrat, sans-serif' }), transparent: true, toneMapped: false }));
  sign.position.set(2, 3.4, -6.34); scene.add(sign);
  // price pylon
  const py = new THREE.Group(); py.position.set(6.5, 0, 6.5); py.rotation.y = -0.5; scene.add(py);
  rbox(0.3, 4.5, 0.3, 0.05, darkM, 0, 2.25, 0, py); rbox(1.8, 2.2, 0.3, 0.06, white, 0, 4.2, 0, py); rbox(1.84, 0.4, 0.34, 0.06, teal, 0, 5.35, 0, py);
  ['91   189.9', '95   203.9', '98   211.9', 'DSL  199.9'].forEach((txt, i) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.4), new THREE.MeshBasicMaterial({ map: TX.text(txt, { w: 800, h: 200, bg: '#10161b', fg: '#ff9a2a', font: '800 110px Montserrat, sans-serif' }), toneMapped: false }));
    p.position.set(0, 4.95 - i * 0.48, -0.16); p.rotation.y = Math.PI; py.add(p); });
  for (const [x, z, s] of [[-9, -6, 1.3], [-6.5, -10, 1.1], [9, -4, 1.4], [12, 3, 1.2], [-10, 6, 1.25], [-13, -2, 1.1]]) gumTree(x, z, s);
  for (let x = -12; x < 14; x += 0.7) bush(x, 0.35, -12.5, 0.4, 3);
  clouds([[-40, 34, 60], [25, 48, 75], [70, 26, 55], [-80, 55, 70], [0, 70, 60]], -150);
}

// ---------------- car (sculpted hatchback); fades to an x-ray ----------------
const carB = hatchback('#d0271f');
scene.add(new THREE.AmbientLight('#fff0db', 0.55)); const car = carB.group; scene.add(car); car.rotation.y = Math.PI;   // nose to -x, fuel side (+z) faces the pump
const carMats = carB.mats;
// open fuel flap + filler neck on the +z side at the rear quarter
const FX = -1.3, MOUTH = V(FX, 0.8, 0.93), PIPE_END = V(FX, 0.42, 0.25);
{ const recess = new THREE.Mesh(new THREE.CircleGeometry(0.09, 32), mat({ color: '#111315', roughness: 0.6, transparent: true })); recess.position.set(FX, 0.8, 0.985); scene.add(recess); carMats.push(recess.material);
  const flap = new THREE.Group(); flap.position.set(FX + 0.1, 0.8, 0.985); flap.rotation.y = -1.9; scene.add(flap);
  const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.012, 32), carB.paint); fl.rotation.x = Math.PI / 2; fl.position.set(-0.1, 0, 0); flap.add(fl); }
const glassM = mat({ color: '#cfe6f5', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.5 });
const pipeLen = MOUTH.distanceTo(PIPE_END);
const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, pipeLen, 32, 1, true), glassM);
const pipeEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(0.032, 0.032, pipeLen, 8, 1, true), 1), new THREE.LineBasicMaterial({ color: '#5b6b78', transparent: true, opacity: 0 }));
pipe.position.copy(MOUTH).add(PIPE_END).multiplyScalar(0.5); pipe.quaternion.setFromUnitVectors(V(0, 1, 0), MOUTH.clone().sub(PIPE_END).normalize()); scene.add(pipe); pipe.add(pipeEdge);
const tank = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.27, 0.64, 4, 0.06), glassM); tank.position.set(FX, 0.3, 0); scene.add(tank);
const tankEdges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.72, 0.27, 0.64)), new THREE.LineBasicMaterial({ color: '#5b6b78', transparent: true, opacity: 0 })); tank.add(tankEdges);
const levelPlane = new THREE.Plane(V(0, -1, 0), 0.35);   // fuel kept below this height
const fuelM = mat({ color: '#e8a21c', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0, clippingPlanes: [levelPlane], side: THREE.DoubleSide, emissive: '#7a4300', emissiveIntensity: 0.6, envMapIntensity: 1.4 });
const fuelTank = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.255, 0.62, 4, 0.055), fuelM); fuelTank.position.copy(tank.position); scene.add(fuelTank);
const fuelPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, pipeLen, 24), fuelM); fuelPipe.position.copy(pipe.position); fuelPipe.quaternion.copy(pipe.quaternion); scene.add(fuelPipe);
// sloshing liquid surface in the tank
const surfM = mat({ color: '#ffcf62', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0, emissive: '#a86000', emissiveIntensity: 0.5, envMapIntensity: 1.6 });
const tankSurf = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.58, 24, 24), surfM); tankSurf.rotation.x = -Math.PI / 2; tankSurf.position.set(FX, 0.35, 0); scene.add(tankSurf);
const surfBase = tankSurf.geometry.attributes.position.array.slice();

// ---------------- the nozzle: a real solid with hollow passages ----------------
// nozzle-local: x along the body (spout end at x=0, hose end x=0.26), y up, z toward the camera (world -x). Cut plane: z = 0.
const noz = new THREE.Group(); noz.rotation.y = -Math.PI / 2; scene.add(noz);
const SP = 30 * Math.PI / 180, SD = V(-Math.cos(SP), -Math.sin(SP), 0), SLEN = 0.2, ROOT = V(0, 0.03, 0);
noz.position.copy(MOUTH).sub(V(0, 0.03, 0));
const tipLocal = ROOT.clone().addScaledVector(SD, SLEN), holeLocal = ROOT.clone().addScaledVector(SD, SLEN - 0.016).add(V(0.004, -0.008, 0));
const nozPlane = new THREE.Plane(); const CL = [nozPlane];
const clipMats = [];
const cm = (o) => { const m = mat({ ...o, clippingPlanes: CL }); clipMats.push(m); return m; };
const capM = hatchMat('#a9b3bd', CL); clipMats.push(capM);
const bodyM = cm({ color: '#26292e', roughness: 0.38, metalness: 0.35 }), guardM = cm({ color: '#f0b419', roughness: 0.45 }), spoutM = cm({ color: '#cdd2d8', roughness: 0.22, metalness: 1 });
const boreM = cm({ color: '#8e979f', roughness: 0.3, metalness: 0.9, side: THREE.DoubleSide }), floorM = cm({ color: '#59616a', roughness: 0.45, metalness: 0.8 });
const capOf = (mesh) => { const c = new THREE.Mesh(mesh.geometry, capM); c.position.copy(mesh.position); c.quaternion.copy(mesh.quaternion); mesh.parent.add(c); return c; };
// passages (one connected hole): main channel w/ venturi pinch + vacuum passage + diaphragm chamber + valve slot
const PASS = [[0.25, 0.019], [0.06, 0.019], [0.042, 0.025], [0.028, 0.025], [0.014, 0.022], [0.002, 0.022], [0.002, 0.038], [0.014, 0.038], [0.0255, 0.035],
  [0.0255, 0.066], [0.016, 0.066], [0.016, 0.082], [0.098, 0.082], [0.098, 0.066], [0.0315, 0.066], [0.0315, 0.035], [0.042, 0.035], [0.06, 0.041],
  [0.172, 0.041], [0.172, 0.062], [0.19, 0.062], [0.19, 0.041], [0.25, 0.041]];
const LATCHBOX = [[0.046, 0.086], [0.086, 0.086], [0.086, 0.095], [0.046, 0.095]];
const poly = (pts) => { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) s.lineTo(p[0], p[1]); s.closePath(); return s; };
const outline = () => { const s = new THREE.Shape();
  s.moveTo(0.26, 0.012); s.lineTo(0.26, 0.055); s.quadraticCurveTo(0.26, 0.066, 0.245, 0.066); s.lineTo(0.12, 0.066);
  s.quadraticCurveTo(0.11, 0.098, 0.085, 0.1); s.lineTo(0.025, 0.1); s.quadraticCurveTo(0.0, 0.098, -0.004, 0.07); s.lineTo(-0.006, 0.012);
  s.quadraticCurveTo(-0.004, 0.0, 0.01, 0.0); s.lineTo(0.245, 0.0); s.quadraticCurveTo(0.26, 0.0, 0.26, 0.012); return s; };
{ const s = outline(); s.holes.push(poly(PASS), poly(LATCHBOX));
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.006, bevelSegments: 3, curveSegments: 16 }); g.translate(0, 0, -0.025);
  const body = new THREE.Mesh(g, bodyM); body.castShadow = true; noz.add(body); capOf(body);
  // passage floors (recessed 18 mm behind the cut)
  for (const P of [PASS, LATCHBOX]) { const f = new THREE.Mesh(new THREE.ShapeGeometry(poly(P)), floorM); f.position.z = -0.018; noz.add(f); }
  // hand guard
  const o = new THREE.Shape(); o.moveTo(0.03, 0.0); o.lineTo(0.03, -0.07); o.quadraticCurveTo(0.03, -0.085, 0.05, -0.085); o.lineTo(0.215, -0.085); o.quadraticCurveTo(0.235, -0.085, 0.235, -0.065); o.lineTo(0.235, 0.0);
  o.lineTo(0.222, 0.0); o.lineTo(0.222, -0.062); o.quadraticCurveTo(0.222, -0.073, 0.21, -0.073); o.lineTo(0.055, -0.073); o.quadraticCurveTo(0.043, -0.073, 0.043, -0.06); o.lineTo(0.043, 0.0);
  const gg = new THREE.ExtrudeGeometry(o, { depth: 0.03, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2 }); gg.translate(0, 0, -0.015);
  const guard = new THREE.Mesh(gg, guardM); guard.castShadow = true; noz.add(guard); capOf(guard);
  // spout: a thick-walled pipe (lathe), plus a collar
  const sp = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0.0082, 0), new THREE.Vector2(0.0108, 0), new THREE.Vector2(0.0108, SLEN), new THREE.Vector2(0.0082, SLEN), new THREE.Vector2(0.0082, 0)], 40), spoutM);
  sp.position.copy(ROOT); sp.quaternion.setFromUnitVectors(V(0, 1, 0), SD); noz.add(sp); capOf(sp);
  const col = new THREE.Mesh(new THREE.TorusGeometry(0.0128, 0.0042, 12, 32), spoutM); col.position.copy(ROOT).addScaledVector(SD, 0.012); col.quaternion.setFromUnitVectors(V(0, 0, 1), SD); noz.add(col);
  // grip texture ribs on the handle top
  for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new RoundedBoxGeometry(0.006, 0.004, 0.05, 2, 0.0015), cm({ color: '#3a3f45', roughness: 0.6 })); r.position.set(0.14 + i * 0.018, 0.067, 0); noz.add(r); }
}
// rubber bellows boot over the spout root (outside only)
const boot = new THREE.Mesh(new THREE.LatheGeometry(Array.from({ length: 13 }, (_, i) => new THREE.Vector2(0.0145 + (i % 2) * 0.0035, i * 0.004)), 32), mat({ color: '#1a1b1d', roughness: 0.7 }));
boot.position.copy(ROOT).addScaledVector(SD, 0.0); boot.quaternion.setFromUnitVectors(V(0, 1, 0), SD); noz.add(boot); boot.castShadow = true;
// lever (pivots at its back end), hose
const lever = new THREE.Group(); lever.position.set(0.205, -0.006, 0); noz.add(lever);
{ const lg = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.011, 0.022, 2, 0.004), cm({ color: '#a4abb2', roughness: 0.3, metalness: 0.9 })); lg.position.set(-0.08, -0.016, 0); lg.rotation.z = -0.2; lever.add(lg); }
{ const hp = [V(0.26, 0.03, 0), V(0.4, 0.06, 0), V(0.62, 0.3, 0.08), V(1.0, 0.75, 0.3), V(1.35, 1.0, 0.2)];
  const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hp), 80, 0.017, 14), mat({ color: '#141516', roughness: 0.45 })); hose.castShadow = true; noz.add(hose);
  const ferr = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.04, 24), mat({ color: '#b8bec5', metalness: 1, roughness: 0.25 })); ferr.rotation.z = Math.PI / 2; ferr.position.set(0.275, 0.03, 0); noz.add(ferr); }

// internals (live inside the solid; only visible through the cut)
const flowTex = canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#e39a16'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { const x = rnd() * w, y = rnd() * h, l = 20 + rnd() * 60; const g = c.createLinearGradient(x, 0, x + l, 0); g.addColorStop(0, 'rgba(255,230,150,0)'); g.addColorStop(0.5, 'rgba(255,236,170,0.85)'); g.addColorStop(1, 'rgba(255,230,150,0)');
    c.fillStyle = g; c.fillRect(x, y, l, 2 + rnd() * 3); } }, [1, 1]);
flowTex.repeat.set(-1 / 0.08, 1 / 0.03);
const liqM = cm({ map: flowTex, color: '#ffffff', roughness: 0.06, metalness: 0.1, emissive: '#b86400', emissiveIntensity: 0.55, emissiveMap: flowTex, transparent: true, opacity: 0.93, envMapIntensity: 1.5 });
const CHAN = [[0.25, 0.019], [0.06, 0.019], [0.042, 0.025], [0.028, 0.025], [0.014, 0.022], [0.0, 0.022], [0.0, 0.038], [0.014, 0.038], [0.028, 0.035], [0.042, 0.035], [0.06, 0.041], [0.25, 0.041]];
{ const g = new THREE.ExtrudeGeometry(poly(CHAN), { depth: 0.017, bevelEnabled: false }); g.translate(0, 0, -0.0175); const l = new THREE.Mesh(g, liqM); noz.add(l); }
const flowTex2 = flowTex.clone(); flowTex2.repeat.set(1, -SLEN / 0.08); flowTex2.needsUpdate = true;
const boreLiqM = cm({ map: flowTex2, emissiveMap: flowTex2, color: '#ffffff', roughness: 0.06, emissive: '#b86400', emissiveIntensity: 0.55, transparent: true, opacity: 0.93, side: THREE.DoubleSide });
{ const b = new THREE.Mesh(new THREE.CylinderGeometry(0.0078, 0.0078, SLEN, 24, 1, true), boreLiqM); b.position.copy(ROOT).addScaledVector(SD, SLEN / 2); b.quaternion.setFromUnitVectors(V(0, 1, 0), SD); noz.add(b); }
// air tube: a translucent blue line from the sensing hole, along the spout floor, round behind the fuel channel, into the chamber
const AIR3 = [holeLocal.clone().setZ(-0.002), ROOT.clone().addScaledVector(SD, 0.03).add(V(0.002, -0.0068, -0.003)), ROOT.clone().add(V(0.004, -0.009, -0.006)), V(0.008, 0.014, -0.02), V(0.009, 0.045, -0.021), V(0.009, 0.068, -0.016), V(0.02, 0.071, -0.008)];
const airCurve = new THREE.CatmullRomCurve3(AIR3, false, 'centripetal', 0.2);
const airM = cm({ color: '#7cc4ff', roughness: 0.15, transparent: true, opacity: 0.75, emissive: '#2f86d6', emissiveIntensity: 0.9, depthWrite: false });
noz.add(new THREE.Mesh(new THREE.TubeGeometry(airCurve, 80, 0.0034, 12), airM));
const holeRing = new THREE.Mesh(new THREE.RingGeometry(0.0035, 0.0055, 24), new THREE.MeshBasicMaterial({ color: ORANGE, transparent: true, toneMapped: false, depthTest: false }));
holeRing.position.copy(holeLocal).setZ(0.004); holeRing.renderOrder = 5; noz.add(holeRing);
// diaphragm: a rubber disc (lathe) that dishes down under suction; stem, return spring and the latch pin; spring-loaded valve gate
const DIA_Y = 0.074, DIA_R = 0.04;
const diaPts = []; for (let i = 0; i <= 16; i++) diaPts.push(new THREE.Vector2(i / 16 * DIA_R, 0.0016)); for (let i = 16; i >= 0; i--) diaPts.push(new THREE.Vector2(i / 16 * DIA_R, -0.0016));
const diaGeo = new THREE.LatheGeometry(diaPts, 48); const diaBase = diaGeo.attributes.position.array.slice();
const dia = new THREE.Mesh(diaGeo, cm({ color: '#8c2a22', roughness: 0.75, side: THREE.DoubleSide })); dia.position.set(0.057, DIA_Y, 0); noz.add(dia);
const steelM = cm({ color: '#c4cad1', metalness: 1, roughness: 0.25 });
const stem = new THREE.Group(); noz.add(stem);
{ const r = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.02, 16), steelM); r.position.set(0.057, DIA_Y + 0.011, 0); stem.add(r);
  const sp = new THREE.Mesh(springGeo(0.005, 0.009, 5, 0.0007), steelM); sp.position.set(0.057, DIA_Y + 0.0016, 0); stem.add(sp);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.0016, 24), steelM); plate.position.set(0.057, DIA_Y + 0.0024, 0); stem.add(plate); }
const latchM = cm({ color: '#ffbf5a', metalness: 0.6, roughness: 0.3, emissive: '#ff8a00', emissiveIntensity: 0.0 });
const latch = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.02, 16), latchM); latch.rotation.z = Math.PI / 2; latch.position.set(0.068, 0.0905, 0); noz.add(latch);
const gate = new THREE.Group(); noz.add(gate);
{ const gb = new THREE.Mesh(new RoundedBoxGeometry(0.014, 0.024, 0.03, 2, 0.002), steelM); gate.add(gb);
  const gs = new THREE.Mesh(springGeo(0.005, 0.012, 5, 0.0008), steelM); gs.position.y = 0.012; gate.add(gs); }
gate.position.set(0.181, 0.052, 0);
// moving fuel glints and air bubbles (small 3D beads)
const fuelPath = [V(0.25, 0.03, -0.004), V(0.06, 0.03, -0.004), V(0.0, 0.03, -0.004), ROOT.clone().setZ(-0.004), tipLocal.clone().setZ(-0.004)];
const along = (path, u) => { const segs = []; let tot = 0; for (let i = 0; i < path.length - 1; i++) { const l = path[i].distanceTo(path[i + 1]); segs.push(l); tot += l; }
  let d = ((u % 1) + 1) % 1 * tot; for (let i = 0; i < segs.length; i++) { if (d <= segs[i]) return path[i].clone().lerp(path[i + 1], d / segs[i]); d -= segs[i]; } return path[path.length - 1].clone(); };
const glintM = new THREE.MeshBasicMaterial({ color: '#fff1c4', transparent: true, opacity: 0.9, toneMapped: false });
const glints = Array.from({ length: 30 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.0016, 8, 6), glintM); m.scale.set(2.2, 1, 1); noz.add(m); return m; });
const bubM = mat({ color: '#ffffff', roughness: 0.1, metalness: 0.2, emissive: '#cfe8ff', emissiveIntensity: 0.6 });
const bubbles = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.0019, 12, 10), bubM); noz.add(m); return m; });
const vacPath = [V(0.02, 0.071, -0.008), V(0.028, 0.06, -0.004), V(0.028, 0.038, -0.004), V(0.016, 0.03, -0.004), ROOT.clone().setZ(-0.004), tipLocal.clone().setZ(-0.004)];
// splash droplets
const dropM = mat({ color: '#ffc04a', roughness: 0.05, emissive: '#a05a00', emissiveIntensity: 0.6 });
const drops = Array.from({ length: 9 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.007 + 0.003 * (i % 3), 14, 12), dropM); scene.add(m); m.visible = false; return m; });

label('q', 'Tank full?'); label('hole', 'Sensing hole'); label('venturi', 'Venturi'); label('air', 'Air tube'); label('fuel', 'Fuel rises');
label('dia', 'Diaphragm'); label('latch', 'Latch'); label('valve', 'Valve'); label('mech', 'No electronics'); label('splash', 'Splash');

// ---------------- timing ----------------
const T = { look: cue('look', 0, 2.8), hole: cue('hole', 0, 5.1), as: cue('as', 0, 5.85), pinch: cue('pinch', 0, 9.0), suction2: cue('suction', 1, 11.5),
  tube: cue('tube', 0, 14.3), nothing: cue('nothing', 0, 16.2), but: cue('but', 0, 17.5), rises: cue('rises', 0, 18.7), covers: cue('covers', 0, 19.4), cant: cue("can't", 0, 20.5),
  builds: cue('builds', 0, 22.9), dia: cue('diaphragm', 0, 24.0), latch: cue('latch', 0, 25.5), valve: cue('valve', 0, 26.6), click: cue('click', 0, 28.4),
  elec: cue('electronics', 0, 30.3), early: cue('early', 0, 32.7), splash: cue('splash', 0, 33.8), end: TL.duration };
noz.updateMatrixWorld(true);
const NW = (x, y, z = 0) => noz.localToWorld(V(x, y, z));
const secCam = (cx, cy, d) => (d *= 0.78, { pos: NW(cx + 0.22 * d, cy + 0.2 * d, d), look: NW(cx, cy, 0) });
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
  { t: T.but + 0.8, pos: V(-1.9, 2.2, 1.5), look: V(-1.3, 0.5, 0.4), fov: 36, drift: 0.12 },
  { t: T.rises + 0.3, pos: V(-1.9, 2.2, 1.5), look: V(-1.3, 0.5, 0.4), fov: 36 },
  { t: T.covers - 0.1, pos: V(-2.05, 1.05, 0.5), look: V(-1.3, 0.72, 0.8), fov: 34, drift: 0.1 },
  { t: T.cant + 0.5, pos: V(-1.95, 1.0, 0.56), look: V(-1.3, 0.72, 0.8), fov: 32 },
  { t: T.builds - 0.2, ...secCam(0.1, 0.02, 0.95), drift: 0.12 },
  { t: T.valve + 0.6, ...secCam(0.12, 0.0, 1.1) },
  { t: T.click - 0.5, pos: NW(0.55, 0.4, 0.85), look: NW(0.1, -0.02, 0), drift: 0.1 },
  { t: T.early - 0.6, pos: NW(0.52, 0.38, 0.8), look: NW(0.1, -0.02, 0) },
  { t: T.early - 0.6 + C, pos: V(-1.9, 2.2, 1.5), look: V(-1.3, 0.5, 0.4), fov: 36, drift: 0.12 },
  { t: T.splash - 0.4, pos: V(-2.05, 1.05, 0.5), look: V(-1.3, 0.72, 0.8), fov: 34, drift: 0.1 },
  { t: T.end, pos: V(-1.95, 1.0, 0.56), look: V(-1.3, 0.72, 0.8), fov: 32 },
]);
const tmpQ = new THREE.Quaternion(), tmpP = new THREE.Vector3();
const xLocal = 1.0;

run((t) => {
  // x-ray: car fades to a ghost so the filler pipe and tank show (from "look" until "click"); also for the splash
  const xr = Math.max(smooth(span(t, T.look - 0.3, T.look + 0.5)) * (1 - smooth(span(t, T.click - 0.9, T.click - 0.4))), t > T.early - 0.6 ? 1 : 0);
  const cutK = smooth(span(t, T.as - 0.1, T.as + 0.5)) * (1 - smooth(span(t, T.click - 0.9, T.click - 0.5)));   // nozzle close-ups
  for (const m of carMats) { m.opacity = lerp(1, 0.08, xr) * (1 - 0.95 * cutK); m.depthWrite = xr < 0.05; if (m.clearcoat !== undefined) m.clearcoat = 1 - xr; m.envMapIntensity = 1 - 0.8 * xr; }
  car.visible = (1 - 0.85 * cutK) * lerp(1, 0.14, xr) > 0.03; if (post.ao) post.ao.enabled = xr < 0.02;
  setVignette(1.0 * cutK + 0.35 * xr * (1 - cutK));
  glassM.opacity = 0.38 * xr; tankEdges.material.opacity = 0.8 * xr; pipeEdge.material.opacity = 0.8 * xr; fuelM.opacity = 0.85 * xr; surfM.opacity = 0.7 * xr;
  // nozzle cut-away while explaining the inside
  const cutOn = (t > T.as - 0.1 && t < T.click - 0.5);
  boot.visible = !cutOn;
  noz.getWorldQuaternion(tmpQ); noz.getWorldPosition(tmpP);
  nozPlane.normal.set(0, 0, -1).applyQuaternion(tmpQ); nozPlane.constant = -nozPlane.normal.dot(tmpP);
  for (const m of clipMats) m.clippingPlanes = cutOn ? CL : [];
  capM.visible = cutOn;
  // fuel level: fills the tank, then rushes up the pipe to cover the hole; reset (lower) for the splash beat
  let level = lerp(0.33, 0.425, smooth(span(t, T.but, T.rises + 0.2))) + (0.715 - 0.425) * smooth(span(t, T.rises + 0.2, T.covers + 0.6));
  if (t > T.early - 0.6) level = 0.52 + 0.006 * Math.sin(t * 9);
  levelPlane.constant = level; tankSurf.position.y = Math.min(level, 0.425); tankSurf.visible = level < 0.43;
  { const pa = tankSurf.geometry.attributes.position, amp = 0.003 + 0.004 * smooth(span(t, T.but, T.rises)) * (1 - smooth(span(t, T.covers, T.builds)));
    for (let i = 0; i < pa.count; i++) { const x = surfBase[i * 3], y = surfBase[i * 3 + 1]; pa.setZ(i, amp * Math.sin(x * 22 + t * 5) * Math.cos(y * 17 - t * 3.4)); } pa.needsUpdate = true; tankSurf.geometry.computeVertexNormals(); }
  drawDisplay(33.8 * smooth(span(t, 0, T.click - 0.2)) + (t > T.early - 0.6 ? 0 : 0));
  // valve and lever: open until the latch trips
  const shut = easeOut(span(t, T.valve - 0.25, T.valve - 0.05));
  const flowing = (t > T.as - 0.2 && t < T.valve - 0.1) ? 1 : 0;
  gate.position.y = lerp(0.052, 0.03, shut);
  flowTex.offset.x += 0; if (flowing) { flowTex.offset.x = -t * 2.2; flowTex2.offset.y = t * 2.2; }
  lever.rotation.z = (t > T.click - 0.15 && t < T.early - 0.6) ? -0.22 * easeOut(span(t, T.click - 0.15, T.click)) : 0;
  // air gets in until the hole is covered; then suction builds and pulls the diaphragm
  const airOn = t > T.suction2 - 0.3 && t < T.covers + 0.5;
  const pull = smooth(span(t, T.builds - 0.3, T.dia + 0.3));
  { const pa = diaGeo.attributes.position; for (let i = 0; i < pa.count; i++) { const x = diaBase[i * 3], z = diaBase[i * 3 + 2], r = Math.hypot(x, z) / DIA_R;
      pa.setY(i, diaBase[i * 3 + 1] - pull * 0.007 * Math.cos(Math.min(1, r) * Math.PI / 2)); } pa.needsUpdate = true; diaGeo.computeVertexNormals(); }
  stem.position.y = -0.007 * pull;
  latch.position.x = 0.068 - 0.012 * smooth(span(t, T.latch - 0.3, T.latch));
  latchM.emissiveIntensity = (t > T.latch - 0.4 && t < T.valve + 0.6) ? 0.8 : 0.0;
  glints.forEach((d, i) => { const p = along(fuelPath, i / glints.length + t * 0.55); d.position.set(p.x, p.y + 0.008 * Math.sin(i * 7.3), -0.002 - 0.006 * ((i * 0.37) % 1)); d.visible = flowing > 0 && cutOn; });
  bubbles.forEach((b, i) => { const u = (i / bubbles.length + t * 0.32) % 1; const p = u < 0.6 ? airCurve.getPointAt(u / 0.6) : along(vacPath, (u - 0.6) / 0.4 * 0.999); b.position.copy(p); b.visible = airOn && cutOn; });
  holeRing.material.opacity = Math.max(smooth(span(t, T.hole - 0.3, T.hole)) * (1 - smooth(span(t, T.as + 0.5, T.as + 1))), smooth(span(t, T.covers - 0.2, T.covers + 0.2)) * (1 - smooth(span(t, T.builds, T.builds + 0.4))),
    smooth(span(t, T.splash, T.splash + 0.2)) * (1 - smooth(span(t, T.end - 0.8, T.end))));
  holeRing.scale.setScalar(1 + 0.25 * Math.sin(t * 10));
  // splash: droplets leap up the pipe and hit the hole
  const sp = span(t, T.splash - 0.3, T.splash + 1.0);
  drops.forEach((d, i) => { d.visible = sp > 0 && sp < 1; d.scale.setScalar(1); const u = Math.max(0, sp - i * 0.04); const start = V(FX, 0.52, 0.42 + i * 0.006), hole = NW(holeLocal.x, holeLocal.y);
    const p = start.clone().lerp(hole, Math.min(1, u * 1.3)); p.y += Math.sin(Math.min(1, u * 1.3) * Math.PI) * 0.012 + (i - 3) * 0.002; p.x = FX - 0.01; d.position.copy(p); });

  const cs = cam(t); camera.updateMatrixWorld();
  setFocus(cs.dist, cs.dist < 2 ? 0.006 : 0.0012);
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
  showLabel('splash', NW(holeLocal.x, holeLocal.y), [-160, 300], vis(T.splash - 0.1, T.end));
});
