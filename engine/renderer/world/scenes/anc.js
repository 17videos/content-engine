// BATCH 2 · 8: How noise-cancelling headphones make silence.
// Sunlit plane cabin (wing + engine outside the window) -> a diagram set: air particles bunching (push/pull),
// a cut-away ear cup (mic, chip, speaker, cushion), the noise wave, its flipped copy and their flat sum; the high "ding" leaks past.
import * as THREE from 'three';
import { TL, scene, camera, mat, canvasTex, speckle, rnd, label, showLabel, run, cue, span, ease, easeOut, smooth, lerp, usePost, setFocus, setVignette, post } from '../base.js';
import { V, box, cyl, rbox, TX, clouds, camPath } from '../kit.js';
usePost({ ao: true, aoRadius: 0.15, bloom: 0.3, bloomThreshold: 2.0, dof: true });

// ---------------- cabin ----------------
clouds([[-60, -8, 70], [30, -14, 90], [90, -4, 60], [-120, 6, 80], [10, 20, 70]], -150);
clouds([[-60, -10, 70], [40, -6, 80], [100, 8, 60]], -150, Math.PI);
scene.add(new THREE.AmbientLight('#fff4e6', 0.9));
const lampL = new THREE.PointLight('#fff1dc', 3, 6); lampL.position.set(0, 1.9, 0); scene.add(lampL);
const cabM = mat({ color: '#eceae5', roughness: 0.7, side: THREE.BackSide });
const fus = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.95, 14, 48, 1, true), cabM); fus.rotation.z = Math.PI / 2; fus.position.y = 1.0; scene.add(fus);
// windows: holes are faked with bright sky planes + frames on the right (+z) wall
const winTex = canvasTex(256, 384, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3d8ae0'); g.addColorStop(0.6, '#a9d2f5'); g.addColorStop(1, '#f2f7fb'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 14; i++) { const x = rnd() * w, y = h * (0.55 + rnd() * 0.4), r = 30 + rnd() * 50; const gg = c.createRadialGradient(x, y, 0, x, y, r); gg.addColorStop(0, 'rgba(255,255,255,0.95)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gg; c.fillRect(0, 0, w, h); }
  c.fillStyle = '#dfe3e8'; c.beginPath(); c.moveTo(0, h * 0.62); c.lineTo(w, h * 0.72); c.lineTo(w, h * 0.8); c.lineTo(0, h * 0.74); c.fill();
  c.fillStyle = '#b9c0c7'; c.beginPath(); c.ellipse(w * 0.45, h * 0.83, w * 0.22, h * 0.07, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = '#5c646c'; c.beginPath(); c.ellipse(w * 0.25, h * 0.83, w * 0.05, h * 0.06, 0, 0, Math.PI * 2); c.fill(); });
const winM = new THREE.MeshBasicMaterial({ map: winTex, toneMapped: false }), frameM = mat({ color: '#d9d6cf', roughness: 0.6 });
for (let x = -5; x <= 5; x += 0.9) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.38), winM); w.position.set(x, 1.45, 1.84); w.rotation.y = Math.PI; w.rotation.x = -0.25; scene.add(w);
  const f = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 32), frameM); f.scale.set(0.9, 1.25, 1); f.position.set(x, 1.45, 1.83); f.rotation.y = Math.PI; f.rotation.x = -0.25; scene.add(f); }
// outside: wing and engine, seen through the windows
{ const wingM = mat({ color: '#e4e7ea', roughness: 0.4, metalness: 0.3 }); const wing = box(3.2, 0.08, 9, wingM, 0.5, 0.6, 6.5); wing.rotation.y = -0.35; wing.castShadow = false;
  const eng = cyl(0.55, 0.5, 1.8, mat({ color: '#c9ced3', roughness: 0.35, metalness: 0.5 }), 1.2, 0.0, 4.2); eng.rotation.z = Math.PI / 2;
  const intake = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.06, 12, 40), mat({ color: '#8d949b', metalness: 0.8, roughness: 0.3 })); intake.position.set(2.1, 0, 4.2); intake.rotation.y = Math.PI / 2; scene.add(intake); }
// floor, aisle carpet, overhead bins, seats
box(14, 0.05, 3.4, mat({ color: '#5a6170', roughness: 0.9 }), 0, -0.05, 0).castShadow = false;
box(14, 0.01, 0.55, mat({ color: '#2d3a5c', roughness: 0.9 }), 0, -0.02, -0.2);
for (const z of [1.25, -1.6]) { const b = rbox(14, 0.42, 0.6, 0.08, mat({ color: '#f3f1ec', roughness: 0.6 }), 0, 2.25, z); b.castShadow = false; }
const seatM = mat({ color: '#2f4a7a', roughness: 0.8 }), seat2M = mat({ color: '#263d66', roughness: 0.8 }), headM = mat({ color: '#e8e2d4', roughness: 0.8 });
for (let x = -5; x <= 4; x += 0.85) for (const z of [0.4, 0.9, 1.4, -0.8, -1.3]) { rbox(0.5, 0.12, 0.46, 0.05, seatM, x, 0.45, z); const bk = rbox(0.12, 0.75, 0.46, 0.05, seat2M, x - 0.24, 0.85, z); bk.rotation.z = 0.12; rbox(0.13, 0.18, 0.4, 0.05, headM, x - 0.3, 1.2, z); }
// headphones on the window seat
const hp = new THREE.Group(); hp.position.set(0.0, 0.56, 1.4); hp.rotation.set(0, 0.5, 0); hp.scale.setScalar(1.3); scene.add(hp);
const hpM = mat({ color: '#1f2228', roughness: 0.4, metalness: 0.2 }), padM = mat({ color: '#2c3038', roughness: 0.9 }), accentM = mat({ color: '#d0a86a', metalness: 1, roughness: 0.3 });
for (const s of [1, -1]) { const g = new THREE.Group(); g.position.set(0, 0.06, s * 0.09); g.rotation.x = s * Math.PI / 2 * 0.0; hp.add(g);
  const cup = cyl(0.06, 0.065, 0.04, hpM, 0, 0, 0, g); cup.rotation.x = Math.PI / 2; const pad = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.018, 12, 32), padM); pad.position.z = -s * 0.025; g.add(pad);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.004, 8, 32), accentM); ring.position.z = s * 0.021; g.add(ring); }
{ const pts = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI; pts.push(V(0, 0.06 + Math.sin(a) * 0.13, Math.cos(a) * 0.09)); }
  const band = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.012, 8), hpM); band.rotation.z = -1.2; band.position.y = -0.02; hp.add(band); }
hp.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
// anti-noise rings that pulse out of the cups at the end
const pulseM = new THREE.MeshBasicMaterial({ color: '#5ab4ff', transparent: true, opacity: 0, toneMapped: false, side: THREE.DoubleSide, depthWrite: false });
const pulses = Array.from({ length: 3 }, () => { const r = new THREE.Mesh(new THREE.RingGeometry(0.07, 0.078, 48), pulseM); r.position.copy(hp.position).add(V(0, 0.06, 0)); r.rotation.x = -Math.PI / 2; scene.add(r); return r; });

// ---------------- diagram set ----------------
const D = V(0, 40, -60);
const DG = new THREE.Group(); DG.position.copy(D); scene.add(DG);
DG.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: '#1a2632', side: THREE.BackSide, toneMapped: false })));
{ const l = new THREE.PointLight('#ffffff', 40, 20); l.position.set(1, 3, 5); DG.add(l, new THREE.HemisphereLight('#ffffff', '#334455', 1.3)); }
// a wave strip: a plane whose shader draws y = A sin(kx - wt + ph) + B sin(3kx - 3wt) as a glowing line
function waveStrip(x0, x1, y, h, col) {
  const u = { A: { value: 0 }, B: { value: 0 }, k: { value: 9 }, w: { value: 6 }, t: { value: 0 }, ph: { value: 0 }, col: { value: new THREE.Color(col) }, alpha: { value: 0 }, reveal: { value: 1 }, len: { value: x1 - x0 }, h: { value: h } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vu; void main(){ vu = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float A, B, k, w, t, ph, alpha, reveal, len, h; uniform vec3 col; varying vec2 vu;
      void main(){ float x = vu.x * len; if (vu.x > reveal) discard; float y = (vu.y - 0.5) * h;
        float f = A * sin(k * x - w * t + ph) + B * sin(k * 3.3 * x - w * 3.3 * t);
        float d = abs(y - f); float core = 1.0 - smoothstep(0.012, 0.03, d); float glow = (1.0 - smoothstep(0.0, 0.11, d)) * 0.35;
        float a = (core + glow) * alpha; if (a < 0.01) discard; gl_FragColor = vec4(mix(col, vec3(1.0), core * 0.35), a); }` });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, h), m); p.position.set((x0 + x1) / 2, y, 0.02); DG.add(p); return u; }
// air particles (push/pull band) above the incoming wave
const airM = mat({ color: '#cfe8ff', roughness: 0.4, emissive: '#4a7fb0', emissiveIntensity: 0.4 });
const air = []; for (let i = 0; i < 60; i++) for (let j = 0; j < 7; j++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), airM); m.userData.x = -3.0 + i * 0.05 + (j % 2) * 0.025; m.position.set(m.userData.x, 1.25 + j * 0.07, 0); DG.add(m); air.push(m); }
// the ear cup, cut in half: shell (C-shape slice), cushion, mic, chip, speaker cone; the ear on the right
const shellM = mat({ color: '#2a2e35', roughness: 0.45, metalness: 0.2 }), capM = mat({ color: '#59616b', roughness: 0.5 });
{ const s = new THREE.Shape(); s.moveTo(0.75, 0.62); s.lineTo(0.15, 0.62); s.quadraticCurveTo(-0.05, 0.62, -0.05, 0.42); s.lineTo(-0.05, -0.42); s.quadraticCurveTo(-0.05, -0.62, 0.15, -0.62); s.lineTo(0.75, -0.62);
  s.lineTo(0.75, -0.54); s.lineTo(0.17, -0.54); s.quadraticCurveTo(0.03, -0.54, 0.03, -0.4); s.lineTo(0.03, 0.4); s.quadraticCurveTo(0.03, 0.54, 0.17, 0.54); s.lineTo(0.75, 0.54); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }); g.translate(0, 0, -0.5);
  DG.add(new THREE.Mesh(g, [capM, shellM]));
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.05, 12, 48, Math.PI * 0.45), shellM); band.position.set(0.35, 0.05, -0.25); band.rotation.z = Math.PI * 0.3; DG.add(band); }
const cushM = mat({ color: '#3b4049', roughness: 0.95 });
for (const s of [1, -1]) { const c = rbox(0.22, 0.24, 0.5, 0.1, cushM, 0.84, s * 0.48, -0.25, DG); }
const cushGlowM = new THREE.MeshBasicMaterial({ color: '#FFA51F', transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
const cushGlow = [1, -1].map(s => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.28), cushGlowM); m.position.set(0.84, s * 0.48, 0.03); DG.add(m); return m; });
const mic = cyl(0.05, 0.05, 0.08, mat({ color: '#9aa3ab', metalness: 0.8, roughness: 0.3 }), -0.1, 0.25, 0, DG); mic.rotation.z = Math.PI / 2;
const micRingM = new THREE.MeshBasicMaterial({ color: '#FFA51F', transparent: true, opacity: 0, toneMapped: false, depthTest: false });
const micRing = new THREE.Mesh(new THREE.RingGeometry(0.08, 0.1, 32), micRingM); micRing.position.set(-0.1, 0.25, 0.05); micRing.renderOrder = 5; DG.add(micRing);
const chipM = mat({ color: '#1f6b3a', roughness: 0.4, emissive: '#2fff8a', emissiveIntensity: 0 });
const chip = rbox(0.16, 0.12, 0.04, 0.01, chipM, 0.2, 0.3, 0, DG); for (let i = 0; i < 4; i++) for (const s of [1, -1]) box(0.012, 0.03, 0.01, mat({ color: '#c9ced4', metalness: 1 }), 0.14 + i * 0.04, 0.3 + s * 0.07, 0, DG);
const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.06, 0.25, 0), V(0.05, 0.27, 0), V(0.12, 0.3, 0)]), 12, 0.008, 6), mat({ color: '#c08a3a', metalness: 1 })); DG.add(wire);
const coneM = mat({ color: '#8b939b', metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide });
const cone = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0.04, 0), new THREE.Vector2(0.3, 0.18)], 40), coneM); cone.rotation.z = -Math.PI / 2; cone.position.set(0.32, -0.12, -0.25); DG.add(cone);
const magnet = cyl(0.09, 0.09, 0.1, mat({ color: '#3a3f46', metalness: 0.8 }), 0.27, -0.12, -0.25, DG); magnet.rotation.z = Math.PI / 2;
const wire2 = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0.24, 0.24, 0), V(0.24, 0.05, 0), V(0.25, -0.05, 0)]), 12, 0.008, 6), mat({ color: '#c08a3a', metalness: 1 })); DG.add(wire2);
// ear (stylised) on the right
{ const s = new THREE.Shape(); s.moveTo(0, 0.42); s.bezierCurveTo(0.32, 0.45, 0.34, -0.05, 0.16, -0.22); s.bezierCurveTo(0.08, -0.34, 0.0, -0.42, -0.06, -0.36); s.lineTo(-0.02, -0.2); s.bezierCurveTo(0.1, -0.12, 0.2, 0.1, 0.12, 0.24); s.bezierCurveTo(0.08, 0.32, 0.0, 0.3, -0.04, 0.3); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4 }); const ear = new THREE.Mesh(g, mat({ color: '#e0a98a', roughness: 0.6 })); ear.position.set(1.05, 0.0, -0.1); DG.add(ear);
  const canal = cyl(0.05, 0.05, 0.1, mat({ color: '#7a4a38' }), 1.06, -0.04, 0.0, DG); canal.rotation.x = Math.PI / 2; }
// waves: outside noise (orange), the flipped copy shown above the chip (orange + blue), inside the cup: leak (orange), anti (blue), sum (white)
const wOut = waveStrip(-3.0, -0.12, 0.0, 0.8, '#ffa53a');
const wTopN = waveStrip(-0.25, 0.75, 1.05, 0.5, '#ffa53a'), wTopA = waveStrip(-0.25, 0.75, 0.72, 0.5, '#5ab4ff');
const wInN = waveStrip(0.42, 1.0, -0.12, 0.5, '#ffa53a'), wInA = waveStrip(0.42, 1.0, -0.12, 0.5, '#5ab4ff'), wSum = waveStrip(0.42, 1.0, -0.12, 0.5, '#ffffff');
const wHigh = waveStrip(-3.0, 0.75, 0.48, 0.6, '#ff5ad0');

label('hum', 'Engine hum'); label('push', 'Push'); label('pull', 'Pull'); label('mic', 'Mic'); label('chip', 'Chip'); label('anti', 'Anti-noise');
label('noise', 'Noise'); label('spk', 'Speaker'); label('cancel', 'Cancelled'); label('low', 'Low hum: cancelled'); label('high', 'Sudden, high sound'); label('pad', 'Padding blocks it');

// ---------------- timing ----------------
const T = { sound: cue('sound', 1, 3.7), push: cue('push', 0, 5.5), pull: cue('pull', 0, 5.8), push2: cue('push', 1, 6.2), mic: cue('microphone', 0, 8.0), noise: cue('noise', 0, 9.8),
  chip: cue('chip', 0, 11.6), flips: cue('flips', 0, 11.9), pullW: cue('pull', 2, 13.6), pushW: cue('push', 2, 15.3), spk: cue('speaker', 0, 17.6), cancel: cue('cancel', 0, 20.3),
  works: cue('works', 0, 21.8), low: cue('low', 0, 22.7), sudden: cue('sudden', 0, 24.4), padded: cue('padded', 0, 26.9), so: cue('so', 1, 29.5), quiet: cue('quietest', 0, 30.1), making: cue('making', 0, 32.1), end: TL.duration };
const DW = (x, y, z = 0) => D.clone().add(V(x, y, z));
const C = 0.012;
const cam = camPath([
  { t: 0, pos: V(0.38, 1.55, -0.35), look: V(0.15, 0.85, 1.5), fov: 36 },
  { t: T.sound - 0.4, pos: V(0.32, 1.15, 0.55), look: V(0.0, 0.64, 1.38), fov: 34 },
  { t: T.sound - 0.4 + C, ...{ pos: DW(-1.6, 0.9, 5.6), look: DW(-1.6, 0.75, 0) }, fov: 34, drift: 0.08 },
  { t: T.mic - 0.4, pos: DW(-1.4, 0.8, 5.4), look: DW(-1.4, 0.65, 0) },
  { t: T.mic + 0.3, pos: DW(0.1, 0.4, 4.2), look: DW(0.1, 0.25, 0), fov: 34, drift: 0.08 },
  { t: T.chip - 0.2, pos: DW(0.15, 0.6, 4.4), look: DW(0.2, 0.5, 0) },
  { t: T.chip + 0.5, pos: DW(0.25, 0.75, 4.0), look: DW(0.25, 0.7, 0), drift: 0.08 },
  { t: T.spk - 0.3, pos: DW(0.3, 0.6, 4.0), look: DW(0.3, 0.5, 0) },
  { t: T.spk + 0.4, pos: DW(0.65, 0.0, 3.4), look: DW(0.65, -0.08, 0), drift: 0.1 },
  { t: T.works - 0.3, pos: DW(0.6, 0.05, 3.5), look: DW(0.6, -0.05, 0) },
  { t: T.works + 0.4, pos: DW(-0.6, 0.35, 5.6), look: DW(-0.4, 0.2, 0), drift: 0.06 },
  { t: T.so - 0.4, pos: DW(-0.5, 0.35, 5.4), look: DW(-0.3, 0.2, 0) },
  { t: T.so - 0.4 + C, pos: V(0.32, 1.15, 0.6), look: V(0.0, 0.64, 1.38), fov: 34, drift: 0.1 },
  { t: T.end, pos: V(0.4, 1.5, -0.3), look: V(0.15, 0.85, 1.5), fov: 36 },
]);

const update = (t) => {
  const inD = t > T.sound - 0.4 && t < T.so - 0.4;
  const setW = (u, o) => { u.t.value = t; Object.entries(o).forEach(([k, v]) => u[k].value = v); };
  // outside noise wave travels in from the left from the "sound" beat
  const nk = smooth(span(t, T.sound - 0.3, T.sound + 0.3));
  setW(wOut, { A: 0.18, alpha: nk, reveal: Math.min(1, span(t, T.sound - 0.3, T.sound + 1.2) * 1.3) });
  // air particles: bunch up (push) and spread (pull) with the same wave
  const ak = smooth(span(t, T.sound, T.sound + 0.4)) * (1 - smooth(span(t, T.mic + 0.3, T.mic + 0.8)));
  air.forEach(m => { const x = m.userData.x; m.position.x = x - 0.06 * Math.cos(9 * (x + 3.0) - 6 * t) * ak; m.visible = ak > 0.02; });
  micRingM.opacity = smooth(span(t, T.mic - 0.2, T.mic + 0.2)) * (1 - smooth(span(t, T.chip - 0.3, T.chip))); micRing.scale.setScalar(1 + 0.15 * Math.sin(t * 9));
  chipM.emissiveIntensity = t > T.chip - 0.2 ? 0.6 + 0.3 * Math.sin(t * 12) : 0;
  // the flip: the noise copied above the chip, then its upside-down twin appears under it
  const fk = smooth(span(t, T.chip - 0.1, T.chip + 0.3)) * (1 - smooth(span(t, T.spk - 0.2, T.spk + 0.2)));
  setW(wTopN, { A: 0.14, alpha: fk, ph: 0 }); setW(wTopA, { A: 0.14, alpha: fk * smooth(span(t, T.flips, T.flips + 0.5)), ph: Math.PI });
  // inside the cup: leaked noise + anti-noise, then the sum flattens
  const ik = smooth(span(t, T.spk - 0.3, T.spk + 0.2));
  const ck = smooth(span(t, T.cancel - 0.6, T.cancel + 0.1));
  const highOn = smooth(span(t, T.sudden - 0.3, T.sudden + 0.2)) * (1 - smooth(span(t, T.so - 0.8, T.so - 0.4)));
  setW(wInN, { A: 0.11, alpha: ik * (1 - ck) * 0.9, ph: 0 }); setW(wInA, { A: 0.11, alpha: ik * smooth(span(t, T.spk + 0.2, T.spk + 0.7)) * (1 - ck) * 0.9, ph: Math.PI });
  setW(wSum, { A: 0.11 * (1 - ck), alpha: ik * ck, B: 0.05 * highOn * 0.35 });
  // the high, sudden sound: a jagged burst that rides in, mostly soaked up by the cushion
  setW(wHigh, { A: 0.0, B: 0.07 * (1 - 0.65 * smooth(span(t, T.padded - 0.3, T.padded + 0.4))), k: 9, w: 6, alpha: highOn, reveal: Math.min(1, span(t, T.sudden - 0.3, T.sudden + 0.8) * 1.2) });
  cushGlowM.opacity = 0.35 * smooth(span(t, T.padded - 0.3, T.padded + 0.2)) * (1 - smooth(span(t, T.so - 0.8, T.so - 0.4)));
  // end: blue anti-noise rings pulse out of the headphones
  const ek = smooth(span(t, T.quiet - 0.2, T.quiet + 0.4)); pulseM.opacity = 0.0;
  pulses.forEach((p, i) => { const u = (t * 0.7 + i / 3) % 1; p.scale.setScalar(1 + u * 2.5); p.visible = ek > 0.01; p.material.opacity = ek * (1 - u) * 0.8; });
  pulseM.opacity = ek * 0.6;

  const cs = cam(t); camera.updateMatrixWorld();
  setFocus(cs.dist, inD ? 0 : 0.0015); setVignette(inD ? 0.55 : 0.2); if (post.ao) post.ao.enabled = !inD;
  const vis = (a, b, fa = 0.25, fb = 0.25) => span(t, a, a + fa) * (1 - span(t, b - fb, b));
  showLabel('hum', V(-0.5, 1.4, 1.8), [140, 260], vis(0.4, T.sound - 0.4));
  const pX = (ph) => { const x = ((6 * t + ph) / 9) % (Math.PI * 2 / 9); return x; };
  showLabel('push', DW(-2.2, 1.5), [0, -320], vis(T.push - 0.1, T.mic - 0.4) * (Math.sin(t * 6) > 0 ? 1 : 0.35));
  showLabel('pull', DW(-1.0, 1.5), [0, -320], vis(T.pull - 0.1, T.mic - 0.4) * (Math.sin(t * 6) <= 0 ? 1 : 0.35));
  showLabel('mic', DW(-0.1, 0.25), [-200, -300], vis(T.mic - 0.1, T.chip - 0.2));
  showLabel('chip', DW(0.2, 0.3), [220, 320], vis(T.chip - 0.1, T.spk - 0.3));
  showLabel('noise', DW(0.6, 1.05), [220, -240], vis(T.flips, T.spk - 0.3));
  showLabel('anti', DW(0.6, 0.72), [200, 170], vis(T.flips + 0.4, T.spk - 0.3));
  showLabel('spk', DW(0.4, -0.12, -0.25), [-220, 320], vis(T.spk - 0.1, T.cancel - 0.3));
  showLabel('cancel', DW(0.72, -0.12), [80, -360], vis(T.cancel - 0.1, T.works - 0.3));
  showLabel('low', DW(-1.5, 0.0), [0, 360], vis(T.low - 0.3, T.so - 0.4));
  showLabel('high', DW(-1.5, 0.55), [0, -380], vis(T.sudden - 0.1, T.padded - 0.2));
  showLabel('pad', DW(0.84, 0.48), [0, -380], vis(T.padded - 0.1, T.so - 0.4));
};
run(update);
