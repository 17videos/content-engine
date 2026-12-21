// BATCH 2 · 5: Why your microwave doesn't cook from the inside out.
// Sunny kitchen; the microwave opens up (ghosted shell) to show the magnetron and bouncing waves; a water-molecule
// close-up; a pie cut in half that heats from the outside in; a hot-spot map with the turntable; the door mesh vs a 12 cm wave.
import * as THREE from 'three';
import { TL, scene, camera, mat, canvasTex, speckle, rnd, label, showLabel, run, cue, span, ease, easeOut, smooth, lerp, usePost, setFocus, setVignette, post } from '../base.js';
import { V, box, cyl, rbox, TX, bush, clouds, ground, camPath, gumTree } from '../kit.js';
usePost({ ao: true, aoRadius: 0.08, bloom: 0.3, bloomThreshold: 2.2, dof: true });

const setTr = (m, on) => { if (m.transparent !== on) { m.transparent = on; m.needsUpdate = true; } };
const ghost = (ms, k, min = 0.08) => { for (const m of ms) { setTr(m, k > 0.001); m.opacity = lerp(1, min, k); m.depthWrite = k < 0.5; } };

// ---------------- kitchen ----------------
ground(mat({ map: TX.grass(), roughness: 1 }));
clouds([[-40, 34, 60], [25, 48, 75], [70, 26, 55]], -150);
for (const [x, z, s] of [[-4, -7, 1.2], [3, -8, 1.4], [7, -6, 1.1]]) gumTree(x, z, s);
const floorTex = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#c9a77c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { c.fillStyle = ['#bf9b6e', '#d2b088', '#c4a073'][i % 3]; c.fillRect(0, i * h / 8, w, h / 8 - 3); } speckle(c, w, h, 3000, ['#a9875c', '#dcbd94'], 2); }, [6, 6]);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), mat({ map: floorTex, roughness: 0.7 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.003, 1.5); floor.receiveShadow = true; scene.add(floor);
const tileTex = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#cfd3d4'; c.fillRect(0, 0, w, h); const rows = 8, cols = 4;
  for (let r = 0; r < rows; r++) for (let k = -1; k <= cols; k++) { const x = (k + (r % 2) * 0.5) * w / cols, y = r * h / rows; const g = c.createLinearGradient(0, y, 0, y + h / rows); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#eef1f2'); c.fillStyle = g; c.beginPath(); c.roundRect(x + 3, y + 3, w / cols - 6, h / rows - 6, 6); c.fill(); } }, [6, 3]);
const wallM = mat({ color: '#f1ece2', roughness: 0.9 });
// back wall with a window cut out (four pieces), tiled splashback
box(1.6, 2.6, 0.1, wallM, -2.2, 1.3, -0.4); box(1.6, 2.6, 0.1, wallM, 2.2, 1.3, -0.4); box(2.8, 0.5, 0.1, wallM, 0, 2.35, -0.4); box(2.8, 1.25, 0.1, wallM, 0, 0.62, -0.4);
const splash = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.45), mat({ map: tileTex, roughness: 0.25 })); splash.position.set(0, 1.15, -0.345); scene.add(splash);
const frameM = mat({ color: '#ffffff', roughness: 0.5 });
for (const x of [-1.4, 1.4]) box(0.06, 0.85, 0.14, frameM, x, 1.68, -0.4); for (const y of [1.25, 2.1]) box(2.86, 0.06, 0.14, frameM, 0, y, -0.4); box(0.04, 0.85, 0.08, frameM, 0, 1.68, -0.4);
box(6, 2.6, 0.1, wallM, -3.0, 1.3, 1.6).rotation.y = Math.PI / 2;
// benchtop + cabinets
const stone = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#e9e6e0'; c.fillRect(0, 0, w, h); speckle(c, w, h, 6000, ['#cfcac2', '#f7f5f1', '#bdb7ad'], 2); }, [4, 1]);
rbox(6, 0.04, 0.66, 0.01, mat({ map: stone, roughness: 0.3 }), 0, 0.9, -0.02);
const cabM = mat({ color: '#2f5d55', roughness: 0.55 }), handleM = mat({ color: '#c8a970', metalness: 1, roughness: 0.3 });
for (let x = -2.7; x < 3; x += 0.6) { rbox(0.58, 0.8, 0.02, 0.01, cabM, x + 0.3, 0.46, 0.3); rbox(0.16, 0.015, 0.02, 0.006, handleM, x + 0.3, 0.8, 0.32); }
box(6, 0.86, 0.6, mat({ color: '#244a44', roughness: 0.7 }), 0, 0.43, -0.03);
for (let x = -2.7; x < -1.4; x += 0.6) rbox(0.58, 0.7, 0.34, 0.01, cabM, x + 0.3, 2.0, -0.17);
for (let x = 1.5; x < 3; x += 0.6) rbox(0.58, 0.7, 0.34, 0.01, cabM, x + 0.3, 2.0, -0.17);
// props: kettle, plant, chopping board
{ const k = cyl(0.08, 0.1, 0.2, mat({ color: '#e04f3a', roughness: 0.3, metalness: 0.2 }), 0.95, 1.02, -0.15); cyl(0.03, 0.05, 0.03, mat({ color: '#222' }), 0.95, 1.135, -0.15);
  cyl(0.07, 0.06, 0.12, mat({ color: '#d9cbb5', roughness: 0.8 }), -0.85, 0.98, -0.18); bush(-0.85, 1.12, -0.18, 0.12, 6);
  rbox(0.4, 0.02, 0.28, 0.01, mat({ color: '#b88a55', roughness: 0.6 }), 1.4, 0.93, -0.05); }

// ---------------- the microwave ----------------
// body 0.52 (x) × 0.31 (y) × 0.42 (z), front faces +z. Cavity: x -0.25..0.1, y 0.95..1.19, z -0.17..0.17
const MW = new THREE.Group(); scene.add(MW);
const Y0 = 0.92, shellM = mat({ color: '#e8eaec', roughness: 0.35, metalness: 0.3 }), innerM = mat({ color: '#4a5158', roughness: 0.6, metalness: 0.15, envMapIntensity: 0.4, side: THREE.DoubleSide });
const darkM = mat({ color: '#1c1f23', roughness: 0.4 });
const shellMats = [shellM];
// shell from panels (open at the door so the food shows through the glass)
const topP = rbox(0.52, 0.014, 0.42, 0.006, shellM, 0, Y0 + 0.303, 0, MW); rbox(0.52, 0.014, 0.42, 0.006, shellM, 0, Y0 + 0.007, 0, MW);
for (const x of [-0.253, 0.253]) rbox(0.014, 0.31, 0.42, 0.006, shellM, x, Y0 + 0.155, 0, MW);
rbox(0.52, 0.31, 0.014, 0.006, shellM, 0, Y0 + 0.155, -0.203, MW); rbox(0.012, 0.29, 0.4, 0.004, shellM, 0.105, Y0 + 0.155, 0, MW);
// inside (visible when the shell ghosts): cavity walls
const CX = -0.075, CW = 0.35, CY = 1.07, CH = 0.24, CD = 0.34;
const cav = new THREE.Mesh(new THREE.BoxGeometry(CW, CH, CD), innerM); cav.position.set(CX, CY, 0); cav.geometry.groups.forEach((g, i) => { }); MW.add(cav);
const cavTop = innerM.clone(); cav.material = [innerM, innerM, cavTop, innerM, new THREE.MeshBasicMaterial({ visible: false }), innerM];
const cavMats = [innerM]; innerM.side = THREE.BackSide;
// door: dark glass with a printed dot mesh, frame and handle
const meshTex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#0c0f12'; c.fillRect(0, 0, w, h); c.fillStyle = '#4a5560'; for (let y = 4; y < h; y += 9) for (let x = (y / 9 % 2) * 4.5 + 4; x < w; x += 9) { c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill(); } }, [3, 2]);
const doorGlassM = mat({ map: meshTex, color: '#ffffff', roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.55, envMapIntensity: 1.5 });
const doorFrameM = mat({ color: '#20242a', roughness: 0.35 });
const door = new THREE.Group(); door.position.set(-0.26, Y0 + 0.155, 0.212); MW.add(door);   // hinge on the left edge
rbox(0.39, 0.29, 0.02, 0.012, doorFrameM, 0.195, 0, 0, door);
const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.2), doorGlassM); doorGlass.position.set(0.18, 0, 0.0105); door.add(doorGlass);
rbox(0.02, 0.2, 0.03, 0.008, mat({ color: '#b9c0c7', metalness: 1, roughness: 0.25 }), 0.36, 0, 0.02, door);
// control panel with a lit display and buttons
const dispCanvas = document.createElement('canvas'); dispCanvas.width = 256; dispCanvas.height = 96; const dispTex = new THREE.CanvasTexture(dispCanvas); dispTex.colorSpace = THREE.SRGBColorSpace;
function drawClock(s) { const c = dispCanvas.getContext('2d'); c.fillStyle = '#051008'; c.fillRect(0, 0, 256, 96); c.fillStyle = '#6dff9c'; c.font = '800 70px Montserrat, sans-serif'; c.textAlign = 'center';
  const m = Math.floor(s / 60), ss = Math.floor(s % 60); c.fillText(`${m}:${String(ss).padStart(2, '0')}`, 128, 74); dispTex.needsUpdate = true; }
drawClock(150);
rbox(0.12, 0.29, 0.01, 0.006, darkM, 0.195, Y0 + 0.155, 0.212, MW);
const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.034), mat({ map: dispTex, emissiveMap: dispTex, emissive: '#ffffff', emissiveIntensity: 1.2 })); scr.position.set(0.195, Y0 + 0.25, 0.218); MW.add(scr);
for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) rbox(0.022, 0.016, 0.006, 0.004, mat({ color: '#9aa3ab', metalness: 0.7, roughness: 0.3 }), 0.165 + k * 0.03, Y0 + 0.2 - r * 0.026, 0.219, MW);
rbox(0.07, 0.02, 0.006, 0.006, mat({ color: '#1fa35a', roughness: 0.4, emissive: '#1fa35a', emissiveIntensity: 0.3 }), 0.195, Y0 + 0.06, 0.219, MW);
for (const x of [-0.22, 0.22]) for (const z of [-0.17, 0.17]) cyl(0.015, 0.015, 0.012, darkM, x, Y0 + 0.006, z, MW);
// magnetron (behind the control panel) + waveguide into the cavity's right wall; interior light
const magM = mat({ color: '#b9c0c7', metalness: 0.9, roughness: 0.3 }), finM = mat({ color: '#d0d5da', metalness: 0.9, roughness: 0.35 });
const MAG = V(0.19, 1.07, -0.05);
const mag = new THREE.Group(); mag.position.copy(MAG); MW.add(mag);
rbox(0.08, 0.08, 0.08, 0.008, magM, 0, 0, 0, mag); for (let i = 0; i < 6; i++) box(0.09, 0.004, 0.09, finM, 0, -0.05 + i * 0.012, 0, mag);
cyl(0.012, 0.012, 0.04, mat({ color: '#c58b3a', metalness: 1, roughness: 0.3 }), -0.05, 0.02, 0, mag).rotation.z = Math.PI / 2;
rbox(0.06, 0.07, 0.05, 0.006, magM, -0.1, 0.03, 0, MW).position.set(0.13, 1.1, -0.05);
const magGlow = new THREE.PointLight('#ff9a4a', 0, 0.4); magGlow.position.set(0.12, 1.1, -0.05); MW.add(magGlow);
const lamp = new THREE.PointLight('#fff0c8', 0, 0.8); lamp.position.set(CX, 1.17, 0.05); MW.add(lamp);
// turntable + bowl with food (a frozen lasagne-style meal)
const plateM = mat({ color: '#cfe8ee', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.35 });
const turn = new THREE.Group(); turn.position.set(CX, 0.955, 0); MW.add(turn);
cyl(0.14, 0.14, 0.006, plateM, 0, 0, 0, turn);
const bowlPts = []; for (let i = 0; i <= 12; i++) { const a = i / 12; bowlPts.push(new THREE.Vector2(0.06 + 0.035 * Math.sin(a * Math.PI / 2), a * 0.05)); } bowlPts.push(new THREE.Vector2(0.088, 0.05));
const bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 40), mat({ color: '#f4f1ea', roughness: 0.25, side: THREE.DoubleSide })); bowl.position.y = 0.004; turn.add(bowl); bowl.castShadow = true;
const foodM = mat({ color: '#c8532c', roughness: 0.6, emissive: '#ff5a10', emissiveIntensity: 0 });
const food = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.07, 0.035, 40), foodM); food.position.y = 0.03; turn.add(food);
for (let i = 0; i < 9; i++) { const g = new THREE.Mesh(new THREE.IcosahedronGeometry(0.012 + rnd() * 0.008, 0), mat({ color: ['#f3e3a0', '#e9c66a', '#7a9a3a'][i % 3], roughness: 0.7 })); g.position.set((rnd() - 0.5) * 0.11, 0.05, (rnd() - 0.5) * 0.11); turn.add(g); }
const steamM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false });
const steam = Array.from({ length: 8 }, (_, i) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.02 + 0.006 * (i % 3), 10, 8), steamM); turn.add(s); return s; });
// spoon for the end
const spoon = new THREE.Group(); scene.add(spoon); { const s = mat({ color: '#d7dce1', metalness: 1, roughness: 0.2 }); const h = cyl(0.004, 0.004, 0.16, s, 0, 0.08, 0, spoon); const b = new THREE.Mesh(new THREE.SphereGeometry(0.018, 16, 10), s); b.scale.set(1, 0.35, 1.4); spoon.add(b); } spoon.visible = false;

// ---------------- waves bouncing in the cavity ----------------
// each ray: a bounce path in the cavity, drawn as a wavy glowing ribbon with a travelling texture
const waveTex = canvasTex(256, 16, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,170,60,0)'); g.addColorStop(0.65, 'rgba(255,190,90,0.95)'); g.addColorStop(1, 'rgba(255,240,200,1)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }, [6, 1]);
const waveM = new THREE.MeshBasicMaterial({ map: waveTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
const IN = V(0.1, 1.1, -0.05);
const bouncePaths = [
  [IN, V(-0.25, 1.17, 0.08), V(-0.1, 0.96, 0.16), V(0.1, 1.15, -0.1), V(-0.2, 1.05, -0.17)],
  [IN, V(-0.15, 0.96, -0.14), V(-0.25, 1.12, 0.12), V(0.05, 1.19, 0.15), V(0.1, 0.99, -0.03)],
  [IN, V(-0.05, 1.19, 0.12), V(-0.25, 0.99, -0.05), V(-0.02, 1.12, -0.17), V(0.1, 1.03, 0.14)],
];
const waves = bouncePaths.map(path => { const pts = []; const N = 220; let tot = 0; const seg = []; for (let i = 0; i < path.length - 1; i++) { const l = path[i].distanceTo(path[i + 1]); seg.push(l); tot += l; }
  for (let i = 0; i <= N; i++) { let d = i / N * tot, k = 0; while (k < seg.length - 1 && d > seg[k]) { d -= seg[k]; k++; } const a = path[k], b = path[k + 1], p = a.clone().lerp(b, Math.min(1, d / seg[k]));
    const dir = b.clone().sub(a).normalize(), side = dir.clone().cross(V(0, 1, 0)); if (side.length() < 0.1) side.set(1, 0, 0); side.normalize();
    p.addScaledVector(side, 0.012 * Math.sin(i / N * tot / 0.03 * Math.PI * 2)); pts.push(p); }
  const tex = waveTex.clone(); tex.needsUpdate = true; tex.repeat.set(tot / 0.12, 1);
  const m = waveM.clone(); m.map = tex; const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.0035, 6), m); MW.add(mesh); return mesh; });

// ---------------- close-up 1: water molecules (a little world far away) ----------------
const MOL = V(40, 40, 0);
const molG = new THREE.Group(); molG.position.copy(MOL); scene.add(molG);
const molBg = new THREE.Mesh(new THREE.SphereGeometry(15, 32, 16), new THREE.MeshBasicMaterial({ color: '#1b2c3c', side: THREE.BackSide, toneMapped: false })); molG.add(molBg);
{ const l = new THREE.PointLight('#ffffff', 6, 12); l.position.set(1, 2, 3); molG.add(l, new THREE.HemisphereLight('#ffffff', '#334455', 1.2)); }
const oM = mat({ color: '#e5483b', roughness: 0.3, emissive: '#ff6a1a', emissiveIntensity: 0 }), hM = mat({ color: '#f4f6f8', roughness: 0.3, emissive: '#ff6a1a', emissiveIntensity: 0 });
const signTex = (s, col) => canvasTex(128, 128, (c) => { c.fillStyle = col; c.font = '900 110px Montserrat, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 64, 70); });
const minusM = new THREE.SpriteMaterial({ map: signTex('−', '#ffffff'), depthTest: false, transparent: true, opacity: 0 }), plusM = new THREE.SpriteMaterial({ map: signTex('+', '#ffffff'), depthTest: false, transparent: true, opacity: 0 });
const mols = [];
for (let i = 0; i < 14; i++) { const g = new THREE.Group(); g.position.set((rnd() - 0.5) * 3.2, (rnd() - 0.5) * 4.2, (rnd() - 0.5) * 1.6 - 0.3); molG.add(g);
  const o = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), oM); g.add(o);
  const a = 52.25 * Math.PI / 180; for (const s of [1, -1]) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 12), hM); h.position.set(Math.sin(a) * 0.26 * s, -Math.cos(a) * 0.26, 0); g.add(h); }
  if (i === 0) { const mi = new THREE.Sprite(minusM); mi.scale.setScalar(0.28); mi.position.set(0, 0.05, 0.3); g.add(mi); const pl = new THREE.Sprite(plusM); pl.scale.setScalar(0.22); pl.position.set(0, -0.2, 0.3); g.add(pl); }
  mols.push({ g, ph: rnd() * 6, base: (rnd() - 0.5) * 0.6 }); }
mols[0].g.position.set(0, 0.3, 0.6);
// the field: a big arrow that flips up/down
const arrowM = mat({ color: '#ffb23a', emissive: '#ff8a00', emissiveIntensity: 0.8, transparent: true, opacity: 0.9 });
const arrow = new THREE.Group(); arrow.position.set(1.55, 0, -0.5); molG.add(arrow);
cyl(0.06, 0.06, 2.2, arrowM, 0, 0, 0, arrow); cyl(0.0, 0.18, 0.4, arrowM, 0, 1.25, 0, arrow);

// ---------------- close-up 2: a frozen pie cut in half ----------------
const PIE = V(-40, 40, 0);
const pieG = new THREE.Group(); pieG.position.copy(PIE); scene.add(pieG);
pieG.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: '#203241', side: THREE.BackSide, toneMapped: false })));
{ const l = new THREE.PointLight('#ffffff', 8, 14); l.position.set(2, 3, 5); pieG.add(new THREE.HemisphereLight('#ffffff', '#445566', 1.6), l); }
const crustM = mat({ color: '#9a5a26', roughness: 0.7 });
const PR = 1.2, PH = 0.7;
const halfPie = new THREE.Mesh(new THREE.CylinderGeometry(PR, PR * 0.92, PH, 48, 1, false, 0, Math.PI), crustM); halfPie.rotation.y = Math.PI / 2; pieG.add(halfPie);   // keeps the back half (z<0)
const heatU = { front: { value: 0 }, glow: { value: 0 } };
const cutM = new THREE.ShaderMaterial({ uniforms: heatU, side: THREE.DoubleSide,
  vertexShader: 'varying vec2 vu; void main(){ vu = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform float front, glow; varying vec2 vu;
    void main(){ vec2 p = vec2((vu.x - 0.5) * 2.4, (vu.y - 0.5) * 0.7);
      float edge = min(min(1.2 - abs(p.x), 0.35 - p.y), p.y + 0.35);   // distance in from the nearest outside surface
      vec3 frozen = vec3(0.72, 0.86, 0.97), hot = vec3(1.0, 0.45, 0.12), warm = vec3(0.95, 0.75, 0.45);
      float h = 1.0 - smoothstep(front - 0.05, front + 0.05, edge);
      vec3 c = mix(frozen, mix(warm, hot, 1.0 - smoothstep(front * 0.3, front, edge)), h * glow);
      float ice = step(0.5, fract(sin(dot(floor(vu * 60.0), vec2(12.9898, 78.233))) * 43758.5453)) * 0.06 * (1.0 - h * glow);
      gl_FragColor = vec4(c + ice, 1.0);
#include <colorspace_fragment>
    }` });
const cut = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.7), cutM); cut.position.z = 0.001; pieG.add(cut);
// crust rim on the cut face
for (const s of [1, -1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.06, PH, 0.02), crustM); r.position.set(s * 1.19, 0, 0.005); pieG.add(r); }
const topCrust = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.05, 0.02), crustM); topCrust.position.set(0, PH / 2, 0.005); pieG.add(topCrust);
// small wave arrows hitting the pie from outside
const pArrows = [[-1.6, 0, 0], [1.6, 0, Math.PI], [0, 0.85, -Math.PI / 2]].map(([x, y, r]) => { const g = new THREE.Group(); g.position.set(x, y, 0.2); g.rotation.z = r; pieG.add(g);
  cyl(0.03, 0.03, 0.3, arrowM, 0, 0, 0, g).rotation.z = Math.PI / 2; const h = cyl(0.0, 0.08, 0.14, arrowM, 0.2, 0, 0, g); h.rotation.z = -Math.PI / 2; return g; });

// ---------------- hot-spot map over the plate (fixed to the oven, not the plate) ----------------
const spotU = { k: { value: 0 } };
const spotM = new THREE.ShaderMaterial({ uniforms: spotU, transparent: true, depthWrite: false, toneMapped: false,
  vertexShader: 'varying vec2 vu; void main(){ vu = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform float k; varying vec2 vu;
    void main(){ vec2 p = vu * 2.0 - 1.0; float r = length(p); if (r > 1.0) discard;
      float s = sin(p.x * 7.0 + 0.6) * sin(p.y * 6.0 - 0.4);   // standing-wave pattern
      vec3 c = s > 0.0 ? vec3(1.0, 0.35, 0.1) : vec3(0.25, 0.55, 1.0);
      gl_FragColor = vec4(c, k * 0.85 * smoothstep(0.1, 0.5, abs(s)) * (1.0 - smoothstep(0.9, 1.0, r))); }` });
const spots = new THREE.Mesh(new THREE.CircleGeometry(0.16, 48), spotM); spots.rotation.x = -Math.PI / 2; spots.position.set(CX, 1.0, 0); spots.renderOrder = 3; MW.add(spots);

// ---------------- close-up 3: the door mesh vs a 12 cm wave (scaled up) ----------------
const DM = V(0, 40, 40);
const dmG = new THREE.Group(); dmG.position.copy(DM); scene.add(dmG);
dmG.add(new THREE.Mesh(new THREE.SphereGeometry(15, 32, 16), new THREE.MeshBasicMaterial({ color: '#1b2633', side: THREE.BackSide, toneMapped: false })));
{ const l = new THREE.PointLight('#ffffff', 8, 14); l.position.set(3, 3, 4); dmG.add(new THREE.HemisphereLight('#ffffff', '#334455', 1.4), l); }
const holeTex = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#000000'; for (let y = 16; y < h; y += 32) for (let x = 16 + ((y - 16) / 32 % 2) * 16; x < w; x += 32) { c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); } }, [3, 3], false);
const sheet = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), mat({ color: '#3c4550', metalness: 0.8, roughness: 0.35, alphaMap: holeTex, alphaTest: 0.5, side: THREE.DoubleSide })); sheet.rotation.y = Math.PI / 2; dmG.add(sheet);
// big wave (inside, x<0) that bounces off the sheet; light rays that pass straight through
const bigWaveM = new THREE.MeshBasicMaterial({ color: '#ffa53a', transparent: true, opacity: 0, toneMapped: false, side: THREE.DoubleSide });
const bigWave = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 44 }, (_, i) => V(-2.15 + i * 0.05, Math.sin(i * 0.05 / 1.2 * Math.PI * 2) * 0.35, 0))), 200, 0.05, 8), bigWaveM); dmG.add(bigWave);
const lightM = new THREE.MeshBasicMaterial({ color: '#fff3a0', transparent: true, opacity: 0, toneMapped: false });
const rays = Array.from({ length: 6 }, (_, i) => { const r = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, k) => V(-2 + k * 0.1, Math.sin(k * 3.1) * 0.015, 0))), 120, 0.008, 6), lightM); r.position.set(0, -0.9 + i * 0.36, 0.3 - (i % 2) * 0.6); dmG.add(r); return r; });
const sizeBar = (len, col) => { const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: col, toneMapped: false, transparent: true, opacity: 0 }); g.add(new THREE.Mesh(new THREE.BoxGeometry(len, 0.02, 0.02), m)); for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.14, 0.02), m); e.position.x = s * len / 2; g.add(e); } dmG.add(g); g.userData.m = m; return g; };
const waveBar = sizeBar(1.2, '#ffa53a'); waveBar.position.set(-2.1, 0.6, 0);
const holeRingM = new THREE.MeshBasicMaterial({ color: '#ffa53a', toneMapped: false, transparent: true, opacity: 0, depthTest: false });
const holeRing = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.08, 32), holeRingM); holeRing.rotation.y = Math.PI / 2; holeRing.position.set(0.02, 3 * (16 / 512) * 0 + 0.0, 0); holeRing.renderOrder = 6; dmG.add(holeRing);

label('mag', 'Magnetron'); label('rate', '2.45 billion / sec'); label('water', 'Water'); label('lop', 'Lopsided'); label('heat', 'Heat');
label('cm', '~2 cm'); label('frozen', 'Still frozen'); label('spots', 'Hot spots'); label('cold', 'Cold spots'); label('holes', 'Holes ~1 mm'); label('wave', 'Wave ~12 cm'); label('light', 'Light gets through');

// ---------------- timing ----------------
const T = { part: cue('part', 0, 3.9), mag: cue('magnetron', 0, 4.5), billion: cue('billion', 0, 8.0), water: cue('water', 0, 10.1), yanks: cue('yanks', 0, 12.6), jig: cue('jiggling', 0, 14.9),
  but: cue('but', 0, 16.1), couple: cue('couple', 0, 17.6), middle: cue('middle', 0, 19.2), frozen: cue('frozen', 0, 22.9), bounce: cue('bounce', 0, 24.9), hot: cue('hot', 0, 25.4), cold: cue('cold', 0, 25.9),
  plate: cue('plate', 0, 27.1), door: cue('door', 0, 30.4), holes: cue('holes', 0, 31.4), waves3: cue('waves', 3, 33.7), squeeze: cue('squeeze', 0, 34.9), light: cue('light', 0, 36.0),
  stir: cue('stir', 0, 38.7), thats: cue("that's", 0, 39.5), end: TL.duration };
const C = 0.012;
const front = (d, a, b) => ({ pos: V(CX + a, CY + b, 0.2 + d), look: V(CX, CY - 0.02, 0) });
const cam = camPath([
  { t: 0, pos: V(1.6, 1.55, 2.6), look: V(-0.05, 1.05, 0), fov: 34 },
  { t: T.part - 0.3, pos: V(0.35, 1.25, 0.95), look: V(-0.05, 1.06, 0), fov: 30 },
  { t: T.mag + 0.3, pos: V(0.42, 1.62, 0.78), look: V(0.0, 1.04, -0.03), fov: 34, drift: 0.12 },
  { t: T.water - 0.4, pos: V(0.36, 1.58, 0.7), look: V(-0.02, 1.04, -0.03), fov: 34 },
  { t: T.water - 0.4 + C, pos: MOL.clone().add(V(0.4, 0.4, 5.2)), look: MOL.clone(), fov: 34, drift: 0.12 },
  { t: T.but - 0.35, pos: MOL.clone().add(V(0.1, 0.3, 3.6)), look: MOL.clone().add(V(0, 0.2, 0)), fov: 34 },
  { t: T.but - 0.35 + C, pos: PIE.clone().add(V(1.7, 2.4, 6.4)), look: PIE.clone().add(V(0, -0.1, 0)), fov: 34, drift: 0.1 },
  { t: T.bounce - 0.45, pos: PIE.clone().add(V(1.1, 1.6, 5.6)), look: PIE.clone().add(V(0, -0.1, 0)), fov: 34 },
  { t: T.bounce - 0.45 + C, pos: V(CX + 0.05, 1.62, 0.38), look: V(CX, 0.98, 0.0), fov: 36, drift: 0.1 },
  { t: T.door - 0.6, pos: V(CX + 0.04, 1.55, 0.34), look: V(CX, 0.98, 0.0), fov: 36 },
  { t: T.door - 0.6 + C, pos: V(-0.06, 1.08, 0.75), look: V(-0.07, 1.07, 0.2), fov: 30 },
  { t: T.holes - 0.2, pos: V(-0.07, 1.075, 0.34), look: V(-0.07, 1.075, 0.2), fov: 30 },
  { t: T.holes - 0.2 + C, pos: DM.clone().add(V(-3.6, 1.3, 5.6)), look: DM.clone().add(V(-0.8, 0, 0)), fov: 36, drift: 0.08 },
  { t: T.stir - 0.6, pos: DM.clone().add(V(-3.3, 1.2, 5.2)), look: DM.clone().add(V(-0.7, 0, 0)), fov: 36 },
  { t: T.stir - 0.6 + C, pos: V(0.5, 1.35, 0.9), look: V(-0.08, 1.0, 0.05), fov: 32, drift: 0.12 },
  { t: T.end, pos: V(0.9, 1.45, 1.6), look: V(-0.05, 1.02, 0.0), fov: 32 },
]);

const update = (t) => {
  const inside = t > T.part - 0.4 && t < T.door - 0.6;
  // shell ghosts so the cavity shows (magnetron beat + hot spots beat); door glass clears
  const gk = Math.max(smooth(span(t, T.part - 0.4, T.part + 0.3)) * (1 - smooth(span(t, T.water - 0.6, T.water - 0.4))), (t > T.bounce - 0.45 && t < T.door - 0.6) ? 1 : 0);
  const open = gk > 0.5; topP.visible = !open; door.visible = !open || t > T.stir - 0.6; cavTop.visible = !open;
  // interior on while cooking; magnetron glow; display counts down
  const cooking = t < T.stir - 0.6;
  lamp.intensity = cooking ? 0.5 : 0.2; if (post.bloom) post.bloom.enabled = !inside && t < T.stir - 0.6; magGlow.intensity = (t > T.mag - 0.3 && t < T.water) ? 0.8 + 0.4 * Math.sin(t * 40) : 0;
  drawClock(cooking ? Math.max(0, 150 - t * 3) : 0);
  turn.rotation.y = cooking ? t * 0.9 : (T.stir - 0.6) * 0.9;
  // waves: on during magnetron + bounce beats
  const wk = Math.max(smooth(span(t, T.mag - 0.2, T.mag + 0.6)) * (1 - smooth(span(t, T.water - 0.7, T.water - 0.45))), (t > T.bounce - 0.45 && t < T.door - 0.6) ? smooth(span(t, T.bounce - 0.4, T.bounce)) * 0.3 : 0);
  const inBounce = t > T.bounce - 0.45 && t < T.door - 0.6;
  waves.forEach((w, i) => { w.material.opacity = inBounce && i > 0 ? 0 : wk; w.material.map.offset.x = -t * 3.0 - i * 0.3; w.visible = w.material.opacity > 0.01; });
  // hot spots + food heating patches
  spotU.k.value = smooth(span(t, T.hot - 0.2, T.hot + 0.4)) * (t < T.door - 0.6 ? 1 : 0); spots.visible = spotU.k.value > 0.01;
  foodM.emissiveIntensity = t > T.bounce - 0.45 && t < T.door ? 0.12 + 0.08 * Math.sin(t * 6) : (t > T.stir ? 0.1 : 0);
  steamM.opacity = t > T.stir - 0.6 ? 0.18 * smooth(span(t, T.stir - 0.6, T.stir + 0.4)) : 0;
  steam.forEach(s => s.visible = false);
  steam.forEach((s, i) => { const u = (t * 0.4 + i / steam.length) % 1; s.position.set(Math.sin(i * 2.1) * 0.04, 0.06 + u * 0.2, Math.cos(i * 1.7) * 0.04); s.scale.setScalar(0.5 + u); });
  // door opens at the end; spoon stirs
  door.rotation.y = -1.7 * ease(span(t, T.stir - 0.6, T.stir + 0.2));
  spoon.visible = t > T.stir - 0.2; { const a = t * 5; spoon.position.set(CX + Math.cos(a) * 0.035, 1.02, Math.sin(a) * 0.035 + 0.02); spoon.rotation.set(0.8 + 0.12 * Math.sin(a), 0, 0.2 * Math.cos(a)); }
  // molecules: the field flips; lopsided molecules swing to follow; they warm up
  const fs = Math.sin((t - T.water) * Math.PI * 2 * 1.1) >= 0 ? 1 : -1, yk = smooth(span(t, T.yanks - 0.5, T.yanks));
  arrow.rotation.z = fs > 0 ? 0 : Math.PI; arrowM.opacity = 0.9 * yk;
  mols.forEach((m, i) => { const target = (fs > 0 ? 0 : Math.PI) * yk + m.base * (1 - yk); const jig = smooth(span(t, T.jig - 0.4, T.jig + 0.4));
    m.g.rotation.z = lerp(m.g.rotation.z || 0, target + 0.25 * Math.sin(t * 13 + m.ph) * jig, 1); m.g.rotation.y = 0.4 * Math.sin(t * 0.7 + m.ph);
    m.g.position.x += 0; });
  const warmth = smooth(span(t, T.jig - 0.5, T.jig + 0.6)); oM.emissiveIntensity = hM.emissiveIntensity = 0.5 * warmth;
  minusM.opacity = plusM.opacity = smooth(span(t, T.water + 0.4, T.water + 0.8));
  // pie: heat soaks a couple of cm in, then creeps inwards; arrows show the waves arriving from outside
  heatU.glow.value = smooth(span(t, T.but - 0.2, T.but + 0.3)); heatU.front.value = lerp(0.0, 0.2, smooth(span(t, T.but, T.couple + 0.3))) + 0.08 * smooth(span(t, T.middle, T.frozen - 0.2));
  arrow.visible = arrowM.opacity > 0.01; bigWave.visible = bigWaveM.opacity > 0.01; rays.forEach(r => r.visible = lightM.opacity > 0.01);
  pArrows.forEach((a, i) => { a.visible = t < T.middle; a.children.forEach(c => { }); a.position.x = a.position.x; const s = (t * 1.5 + i * 0.3) % 1; a.scale.setScalar(t > T.but - 0.35 ? 1 : 0); a.children[0].position.x = s * 0.1; a.children[1].position.x = 0.2 + s * 0.1; });
  // door close-up: the big wave reaches the mesh and bounces; light rays go straight through
  const dk = smooth(span(t, T.holes - 0.2, T.holes + 0.4));
  bigWaveM.opacity = dk; bigWave.position.x = lerp(-1.4, 0, smooth(span(t, T.holes, T.waves3))) - 0.05; bigWave.scale.x = 1;
  { const bounce = smooth(span(t, T.waves3, T.squeeze + 0.6)); bigWave.position.x = lerp(bigWave.position.x, -0.9, bounce); }
  waveBar.userData.m.opacity = smooth(span(t, T.waves3 - 0.6, T.waves3)) * (1 - smooth(span(t, T.light - 0.3, T.light)));
  holeRingM.opacity = smooth(span(t, T.holes, T.holes + 0.3)) * (1 - smooth(span(t, T.light - 0.3, T.light))); holeRing.scale.setScalar(1 + 0.2 * Math.sin(t * 9));
  lightM.opacity = smooth(span(t, T.light - 0.3, T.light + 0.2)); rays.forEach((r, i) => { r.position.x = ((t * 2.4 + i * 0.37) % 1) * 3.6 - 2.2; });

  const cs = cam(t); camera.updateMatrixWorld();
  setFocus(cs.dist, inside ? 0 : (cs.dist < 1 ? 0.0006 : 0.0012));
  setVignette(inside ? 0.45 : (t > T.water - 0.4 && t < T.bounce) || (t > T.holes && t < T.stir - 0.6) ? 0.6 : 0.15);
  if (post.ao) post.ao.enabled = !(t > T.water - 0.4 && t < T.bounce - 0.45) && !(t > T.holes - 0.2) && !inside;
  const vis = (a, b, fa = 0.25, fb = 0.25) => span(t, a, a + fa) * (1 - span(t, b - fb, b));
  showLabel('mag', MW.localToWorld(MAG.clone()), [-60, -420], vis(T.mag - 0.1, T.billion - 0.2));
  showLabel('rate', MW.localToWorld(V(-0.1, 1.12, 0.05)), [0, -480], vis(T.billion - 0.2, T.water - 0.45));
  showLabel('water', MOL.clone().add(V(0, 0.3, 0.6)), [-160, -420], vis(T.water - 0.2, T.yanks - 0.2));
  showLabel('lop', MOL.clone().add(V(0, 0.3, 0.6)), [240, -240], vis(T.water + 0.4, T.yanks + 0.3));
  showLabel('heat', MOL.clone().add(V(0.8, 1.1, 0)), [0, -360], vis(T.jig - 0.1, T.but - 0.35));
  showLabel('cm', PIE.clone().add(V(-1.12, 0.0, 0.05)), [0, -480], vis(T.couple - 0.3, T.middle + 0.3));
  showLabel('frozen', PIE.clone().add(V(0, -0.05, 0.05)), [0, 420], vis(T.middle + 0.8, T.bounce - 0.45));
  showLabel('spots', MW.localToWorld(V(CX + 0.08, 1.0, -0.04)), [180, -380], vis(T.hot - 0.1, T.door - 0.6));
  showLabel('cold', MW.localToWorld(V(CX - 0.09, 1.0, 0.03)), [-160, 400], vis(T.cold - 0.1, T.door - 0.6));
  showLabel('holes', DM.clone().add(V(0.02, 0, 0)), [260, -360], vis(T.holes, T.light - 0.1));
  showLabel('wave', DM.clone().add(V(-2.1, 0.6, 0)), [-40, -300], vis(T.waves3 - 0.5, T.light - 0.1));
  showLabel('light', DM.clone().add(V(1.0, 0.3, 0.3)), [80, -380], vis(T.light - 0.1, T.stir - 0.6));
};
run(update);
