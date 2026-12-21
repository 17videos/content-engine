// BATCH 2 · 7: How your card pays with no battery.
// Sunny cafe counter; the card goes x-ray (coil antenna + chip); the terminal's alternating field (loops that flip colour);
// current runs round the coil and wakes the chip; the chip answers with a one-time code; pulled away, the power fades.
import * as THREE from 'three';
import { TL, scene, camera, mat, canvasTex, speckle, rnd, label, showLabel, run, cue, span, ease, easeOut, smooth, lerp, usePost, setFocus, setVignette, post } from '../base.js';
import { V, box, cyl, rbox, TX, bush, clouds, ground, camPath, gumTree } from '../kit.js';
usePost({ ao: true, aoRadius: 0.03, bloom: 0.35, bloomThreshold: 2.0, dof: true });
const setTr = (m, on) => { if (m.transparent !== on) { m.transparent = on; m.needsUpdate = true; } };

// ---------------- cafe ----------------
ground(mat({ map: TX.grass(), roughness: 1 }));
clouds([[-40, 34, 60], [25, 48, 75], [70, 26, 55]], -150);
for (const [x, z, s] of [[-4, -8, 1.3], [5, -9, 1.2]]) gumTree(x, z, s);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), mat({ map: TX.concrete([5, 5], 4), roughness: 0.8 })); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.003; floor.receiveShadow = true; scene.add(floor);
const wallM = mat({ color: '#e9dfcf', roughness: 0.9 });
box(1.4, 3, 0.1, wallM, -2.3, 1.5, -1.2); box(1.4, 3, 0.1, wallM, 2.3, 1.5, -1.2); box(3.2, 0.6, 0.1, wallM, 0, 2.7, -1.2); box(3.2, 1.0, 0.1, wallM, 0, 0.5, -1.2);
for (const x of [-1.6, 1.6]) box(0.06, 1.4, 0.14, mat({ color: '#2c2c2c' }), x, 1.7, -1.2);
// menu board
const menu = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.7), mat({ map: canvasTex(512, 360, (c, w, h) => { c.fillStyle = '#1e2522'; c.fillRect(0, 0, w, h); c.fillStyle = '#f4efe2'; c.font = '900 52px Montserrat, sans-serif'; c.fillText('COFFEE', 30, 70);
  c.font = '800 34px Montserrat, sans-serif'; [['Flat white', '5.50'], ['Long black', '5.00'], ['Latte', '5.50'], ['Banana bread', '6.00']].forEach(([a, b], i) => { c.fillText(a, 30, 140 + i * 56); c.fillText(b, 400, 140 + i * 56); }); }), roughness: 0.8 }));
menu.position.set(-2.3, 1.9, -1.14); scene.add(menu);
// counter: timber front, stone top
const timber = canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#9a6a3e'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { c.fillStyle = ['#8d5f36', '#a77447', '#94653b'][(x / 32) % 3]; c.fillRect(x, 0, 30, h); } speckle(c, w, h, 2000, ['#7a5230', '#b8875a'], 2); }, [3, 1]);
box(3.2, 0.96, 0.6, mat({ map: timber, roughness: 0.7 }), 0, 0.48, 0);
const stone = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#f1eee8'; c.fillRect(0, 0, w, h); speckle(c, w, h, 6000, ['#d9d4cb', '#fbfaf7', '#c7c1b6'], 2); }, [3, 1]);
rbox(3.3, 0.04, 0.7, 0.01, mat({ map: stone, roughness: 0.25 }), 0, 0.98, 0);
const TOP = 1.0;
// espresso machine, cups, plant
{ rbox(0.6, 0.42, 0.4, 0.04, mat({ color: '#c8cdd2', metalness: 0.9, roughness: 0.25 }), 0.95, TOP + 0.21, -0.12); rbox(0.6, 0.06, 0.42, 0.02, mat({ color: '#c0392b', roughness: 0.4 }), 0.95, TOP + 0.45, -0.12);
  for (const x of [0.8, 1.1]) cyl(0.025, 0.03, 0.08, mat({ color: '#222', metalness: 0.5 }), x, TOP + 0.13, 0.08);
  for (let i = 0; i < 4; i++) cyl(0.04, 0.032, 0.08, mat({ color: '#f5f2ec', roughness: 0.3 }), 1.25 - i * 0.09, TOP + 0.5, -0.2);
  cyl(0.09, 0.07, 0.18, mat({ color: '#c97b4a', roughness: 0.8 }), -1.2, TOP + 0.09, -0.15); bush(-1.2, TOP + 0.3, -0.15, 0.18, 7); }
// coffee cup to slide across at the end
const cupG = new THREE.Group(); scene.add(cupG);
{ const lat = []; for (let i = 0; i <= 10; i++) lat.push(new THREE.Vector2(0.035 + 0.012 * i / 10, i / 10 * 0.085)); cupG.add(new THREE.Mesh(new THREE.LatheGeometry(lat, 32), mat({ color: '#f7f4ee', roughness: 0.3, side: THREE.DoubleSide })));
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.045, 32), mat({ color: '#6b3f22', roughness: 0.3 })); coffee.rotation.x = -Math.PI / 2; coffee.position.y = 0.078; cupG.add(coffee);
  const art = new THREE.Mesh(new THREE.CircleGeometry(0.018, 24), mat({ color: '#e9d2b0' })); art.rotation.x = -Math.PI / 2; art.position.y = 0.079; cupG.add(art);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.005, 8, 20, Math.PI), mat({ color: '#f7f4ee' })); handle.position.set(0.048, 0.045, 0); handle.rotation.z = -Math.PI / 2; cupG.add(handle);
  const sauc = cyl(0.07, 0.06, 0.008, mat({ color: '#f7f4ee', roughness: 0.3 }), 0, 0.004, 0, cupG); cupG.traverse(o => o.castShadow = true); }

// ---------------- payment terminal ----------------
const term = new THREE.Group(); term.position.set(0, TOP, 0.06); term.rotation.y = 0.0; scene.add(term);
const tBody = mat({ color: '#1c1f24', roughness: 0.45 });
rbox(0.085, 0.035, 0.17, 0.012, tBody, 0, 0.0175, 0, term);
const scrCanvas = document.createElement('canvas'); scrCanvas.width = 256; scrCanvas.height = 256; const scrTex = new THREE.CanvasTexture(scrCanvas); scrTex.colorSpace = THREE.SRGBColorSpace;
let scrState = '';
function drawScreen(st) { if (st === scrState) return; scrState = st; const c = scrCanvas.getContext('2d'); c.fillStyle = st === 'ok' ? '#0f5132' : '#0d1b2a'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#ffffff'; c.textAlign = 'center';
  c.font = '900 56px Montserrat, sans-serif'; c.fillText('$5.50', 128, 80);
  if (st === 'ok') { c.font = '900 120px Montserrat, sans-serif'; c.fillText('✓', 128, 200); c.font = '900 30px Montserrat, sans-serif'; c.fillText('APPROVED', 128, 240); }
  else { c.strokeStyle = '#ffffff'; c.lineWidth = 9; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(100, 170, 22 + i * 18, -0.8, 0.8); c.stroke(); } c.font = '900 30px Montserrat, sans-serif'; c.fillText('TAP', 128, 245); }
  scrTex.needsUpdate = true; }
drawScreen('tap');
const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.07), mat({ map: scrTex, emissiveMap: scrTex, emissive: '#ffffff', emissiveIntensity: 1.0, roughness: 0.15 })); screen.rotation.x = -Math.PI / 2; screen.position.set(0, 0.0355, -0.04); term.add(screen);
for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) rbox(0.018, 0.004, 0.012, 0.003, mat({ color: '#3a3f46', roughness: 0.4 }), -0.022 + k * 0.022, 0.036, 0.022 + r * 0.016, term);
// reader coil ring under the screen (shown in x-ray)
const readerM = mat({ color: '#d8873a', metalness: 1, roughness: 0.3, emissive: '#ff7a1a', emissiveIntensity: 0, transparent: true, opacity: 0 });
const readerCoil = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.0018, 8, 48), readerM); readerCoil.rotation.x = Math.PI / 2; readerCoil.position.set(0, 0.03, -0.04); term.add(readerCoil);
const PAD = V(0, TOP + 0.036, 0.02);   // world centre of the tap area

// ---------------- the card ----------------
const CW = 0.0856, CH = 0.054, CT = 0.0009;
const card = new THREE.Group(); scene.add(card);
const faceTex = canvasTex(856, 540, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#0f7d84'); g.addColorStop(0.55, '#205a9e'); g.addColorStop(1, '#4b2c86'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 6; i++) { c.strokeStyle = 'rgba(255,255,255,0.06)'; c.lineWidth = 30; c.beginPath(); c.arc(w * 0.9, h * 1.1, 200 + i * 70, 0, 7); c.stroke(); }
  c.fillStyle = '#ffffff'; c.font = '900 50px Montserrat, sans-serif'; c.fillText('DEBIT', 60, 100); c.font = '800 54px Montserrat, sans-serif'; c.fillText('••••  ••••  ••••  4821', 60, 420);
  c.strokeStyle = '#ffffff'; c.lineWidth = 9; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(700, 110, 18 + i * 16, -0.8, 0.8); c.stroke(); } });
const cardMats = [];
const cm = (o) => { const m = mat({ ...o, transparent: false }); cardMats.push(m); return m; };
const cardFace = cm({ map: faceTex, roughness: 0.35, metalness: 0.1 }), cardEdge = cm({ color: '#1d3f6e', roughness: 0.4 });
const cardBody = new THREE.Mesh(new THREE.BoxGeometry(CW, CT, CH), [cardEdge, cardEdge, cardFace, cm({ color: '#dfe4ea', roughness: 0.5 }), cardEdge, cardEdge]); card.add(cardBody);
cardBody.geometry.attributes.uv && 0;
const chipM = mat({ color: '#e0b54a', metalness: 1, roughness: 0.25, emissive: '#ffb000', emissiveIntensity: 0 });
const chip = rbox(0.012, 0.0005, 0.009, 0.001, chipM, -0.027, CT / 2 + 0.0003, -0.004, card);
for (let i = 0; i < 3; i++) box(0.011, 0.0002, 0.0004, mat({ color: '#a0812e' }), -0.027, CT / 2 + 0.0006, -0.0065 + i * 0.0025, card);
// coil antenna: a rounded-rectangle spiral of 4 turns, inset from the edge, ending at the chip
const coilPts = []; { const turns = 4;
  for (let k = 0; k <= turns * 64; k++) { const u = k / 64, a = u * Math.PI * 2, inset = 0.003 + u * 0.0016;
    const hx = CW / 2 - inset, hz = CH / 2 - inset, c = Math.cos(a), s = Math.sin(a); const sx = Math.sign(c) * Math.pow(Math.abs(c), 0.25), sz = Math.sign(s) * Math.pow(Math.abs(s), 0.25);
    coilPts.push(V(sx * hx, 0, sz * hz)); }
  const e = coilPts[coilPts.length - 1]; coilPts.push(e.clone().lerp(V(-0.027, 0, -0.004), 0.5), V(-0.027, 0, -0.004)); }
const coilCurve = new THREE.CatmullRomCurve3(coilPts, false, 'catmullrom', 0.1);
const coilM = mat({ color: '#d8873a', metalness: 1, roughness: 0.3, emissive: '#ff7a1a', emissiveIntensity: 0, transparent: true, opacity: 0 });
const coil = new THREE.Mesh(new THREE.TubeGeometry(coilCurve, 1200, 0.0006, 6), coilM); card.add(coil);
const sparkM = new THREE.MeshBasicMaterial({ color: '#fff2a8', toneMapped: false, transparent: true, opacity: 0 });
const sparks = Array.from({ length: 36 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.0007, 8, 6), sparkM); card.add(m); return m; });

// ---------------- the field: loops that flip direction (colour + flow) ----------------
const flowTex = canvasTex(256, 8, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,255,255,0.15)'); g.addColorStop(0.8, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0.15)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }, [5, 1]);
const fieldM = new THREE.MeshBasicMaterial({ map: flowTex, color: '#ffa53a', transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
const field = new THREE.Group(); field.position.copy(PAD); scene.add(field);
for (let k = 0; k < 8; k++) for (const sc of [1, 0.62]) { const pts = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI; pts.push(V(Math.cos(a) * 0.032 * sc + 0.032 * sc, Math.sin(a) * 0.05 * sc, 0)); }
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.0007, 6), fieldM); m.rotation.y = k / 8 * Math.PI * 2; field.add(m); }
// reply ripples (chip -> terminal) and code digits
const rippleM = new THREE.MeshBasicMaterial({ color: '#7fd4ff', transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
const ripples = Array.from({ length: 3 }, () => { const r = new THREE.Mesh(new THREE.RingGeometry(0.02, 0.022, 48), rippleM); r.rotation.x = -Math.PI / 2; scene.add(r); return r; });
const codeTex = canvasTex(512, 128, (c, w, h) => { c.fillStyle = 'rgba(13,27,42,0.9)'; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 20); c.fill(); c.fillStyle = '#7fd4ff'; c.font = '900 70px Montserrat, sans-serif'; c.textAlign = 'center'; c.fillText('7F·3A·C9·E2', w / 2, 90); });
const code = new THREE.Sprite(new THREE.SpriteMaterial({ map: codeTex, transparent: true, opacity: 0, depthTest: false })); code.scale.set(0.09, 0.0225, 1); code.renderOrder = 7; scene.add(code);
// distance ruler for "a few centimetres"
const rulerM = new THREE.MeshBasicMaterial({ color: '#FFA51F', toneMapped: false, transparent: true, opacity: 0 });
const ruler = new THREE.Group(); ruler.position.copy(PAD).add(V(0.06, 0, 0)); scene.add(ruler);
{ ruler.add(new THREE.Mesh(new THREE.BoxGeometry(0.0012, 0.04, 0.0012), rulerM)).position.y = 0.02; for (let i = 0; i <= 4; i++) { const tk = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.0012, 0.0012), rulerM); tk.position.y = i * 0.01; ruler.add(tk); } }

label('nobat', 'No battery'); label('coil', 'Antenna coil'); label('chip', 'Chip'); label('mhz', '13.56 MHz'); label('power', 'Power');
label('awake', 'Chip wakes up'); label('code', 'One-time code'); label('gone', 'Power gone'); label('cm', 'A few cm'); label('paid', 'Paid');

// ---------------- timing ----------------
const T = { bat: cue('battery', 0, 1.6), so: cue('so', 0, 2.3), hidden: cue('hidden', 0, 4.3), coil: cue('coil', 0, 5.4), chip: cue('chip', 0, 9.0), term: cue('terminal', 1, 10.3), flips: cue('flips', 0, 12.0),
  bring: cue('bring', 0, 15.8), pushes: cue('pushes', 0, 17.9), wake: cue('wake', 0, 21.2), answers: cue('answers', 0, 22.8), sends: cue('sends', 0, 24.4), code: cue('code', 0, 25.1),
  pull: cue('pull', 0, 28.1), gone: cue('gone', 0, 29.4), why: cue('why', 0, 30.6), fades: cue('fades', 0, 32.6), no2: cue('no', 1, 34.5), powered: cue('powered', 0, 35.5), end: TL.duration };
// card pose: hovering -> quick tap at the start; held up for the x-ray; above the pad for the field; pulled up and away
const cardPose = (t) => { const hover = PAD.clone().add(V(0, 0.012, 0));
  if (t < T.so + 0.4) { const k = smooth(span(t, 0.0, 0.9)); return { p: V(0.12, TOP + 0.18, 0.18).lerp(hover, k), r: lerp(0.9, 0, k) }; }
  if (t < T.term - 0.4) return { p: V(-0.02, TOP + 0.17, 0.12), r: 0, up: smooth(span(t, T.so + 0.4, T.hidden)) };
  if (t < T.bring) return { p: V(-0.02, TOP + 0.17, 0.12).lerp(V(-0.12, TOP + 0.16, 0.1), smooth(span(t, T.term - 0.4, T.term + 0.4))), r: 0, up: 1 - smooth(span(t, T.term - 0.4, T.term + 0.2)) };
  if (t < T.pull) return { p: V(-0.12, TOP + 0.16, 0.1).lerp(hover.clone().add(V(0, 0.004, 0)), ease(span(t, T.bring, T.bring + 1.0))), r: 0 };
  if (t < T.no2) return { p: hover.clone().add(V(0, 0.004, 0)).lerp(PAD.clone().add(V(0.0, 0.08, 0.03)), ease(span(t, T.pull, T.pull + 1.4))), r: 0, tilt: smooth(span(t, T.pull, T.pull + 1.0)) };
  return { p: PAD.clone().add(V(0.0, 0.08, 0.03)).lerp(V(-0.25, TOP + 0.25, 0.3), ease(span(t, T.no2, T.no2 + 1.2))), r: 0.5, tilt: 1 }; };
const UPQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0)));
const C = 0.012;
const cam = camPath([
  { t: 0, pos: V(0.45, TOP + 0.5, 1.2), look: V(0.0, TOP + 0.06, 0.04), fov: 34 },
  { t: T.so, pos: V(0.16, TOP + 0.22, 0.42), look: V(0.0, TOP + 0.04, 0.04), fov: 34 },
  { t: T.hidden - 0.2, pos: V(0.02, TOP + 0.2, 0.5), look: V(-0.02, TOP + 0.16, 0.12), fov: 32 },
  { t: T.hidden + 0.4, pos: V(-0.02, TOP + 0.175, 0.44), look: V(-0.02, TOP + 0.17, 0.12), fov: 32, drift: 0.08 },
  { t: T.term - 0.4, pos: V(-0.02, TOP + 0.175, 0.42), look: V(-0.02, TOP + 0.17, 0.12), fov: 32 },
  { t: T.term + 0.4, pos: V(0.13, TOP + 0.2, 0.32), look: V(0.0, TOP + 0.06, 0.03), fov: 34, drift: 0.08 },
  { t: T.bring, pos: V(0.12, TOP + 0.19, 0.3), look: V(-0.02, TOP + 0.07, 0.04), fov: 34 },
  { t: T.pushes - 0.3, pos: V(0.09, TOP + 0.16, 0.2), look: V(0.0, TOP + 0.05, 0.03), fov: 34, drift: 0.08 },
  { t: T.answers + 0.6, pos: V(0.1, TOP + 0.14, 0.22), look: V(0.0, TOP + 0.045, 0.03), fov: 34 },
  { t: T.pull - 0.2, pos: V(0.12, TOP + 0.13, 0.26), look: V(0.0, TOP + 0.05, 0.03), fov: 34 },
  { t: T.pull + 1.2, pos: V(0.2, TOP + 0.14, 0.34), look: V(0.0, TOP + 0.09, 0.03), fov: 34, drift: 0.06 },
  { t: T.no2 - 0.2, pos: V(0.2, TOP + 0.13, 0.34), look: V(0.0, TOP + 0.08, 0.03), fov: 34 },
  { t: T.end, pos: V(0.5, TOP + 0.45, 1.0), look: V(0.0, TOP + 0.08, 0.04), fov: 34 },
]);

const update = (t) => {
  const cp = cardPose(t); card.position.copy(cp.p); card.rotation.set(0.7 * (cp.tilt || 0), 0.25, cp.r);
  if (cp.up) card.quaternion.slerp(UPQ, cp.up);
  // x-ray card from "hidden" until the card is pulled away
  const xr = smooth(span(t, T.hidden - 0.3, T.hidden + 0.3)) * (1 - smooth(span(t, T.gone + 0.6, T.why + 0.2)));
  for (const m of cardMats) { setTr(m, xr > 0.001); m.opacity = lerp(1, 0.18, xr); m.depthWrite = xr < 0.5; }
  coilM.opacity = xr; readerM.opacity = smooth(span(t, T.term - 0.3, T.term + 0.2)) * (1 - smooth(span(t, T.no2 - 0.4, T.no2)));
  // field: visible from "terminal makes" until the end beat; flips colour; shrinks with distance at the end
  const fk = smooth(span(t, T.term - 0.2, T.term + 0.4)) * (1 - smooth(span(t, T.no2, T.no2 + 0.6)));
  const flip = Math.sin(t * Math.PI * 2 * 1.4) > 0; fieldM.color.set(flip ? '#ffa53a' : '#5ab4ff'); flowTex.offset.x = (flip ? -1 : 1) * t * 1.5;
  fieldM.opacity = 0.85 * fk; field.visible = fk > 0.01; readerM.emissiveIntensity = fk * (flip ? 0.9 : 0.4);
  // current in the coil + chip wakes, while the card sits in the field
  const pw = smooth(span(t, T.pushes - 0.3, T.pushes + 0.3)) * (1 - smooth(span(t, T.pull + 0.3, T.gone)));
  coilM.emissiveIntensity = 1.2 * pw * (0.7 + 0.3 * Math.sin(t * 20)); sparkM.opacity = pw;
  sparks.forEach((s, i) => { const u = (i / sparks.length + t * 0.18) % 1; s.position.copy(coilCurve.getPointAt(u)); s.position.y = 0.0006; s.visible = pw > 0.02; });
  chipM.emissiveIntensity = 1.4 * smooth(span(t, T.wake - 0.2, T.wake + 0.2)) * (1 - smooth(span(t, T.pull + 0.3, T.gone)));
  // chip replies: ripples run from the card down to the terminal; the code drops into the terminal; screen approves
  const rp = t > T.answers - 0.1 && t < T.code + 1.0;
  ripples.forEach((r, i) => { const u = ((t - T.answers) * 1.4 + i / 3) % 1; r.position.copy(card.position).lerp(PAD, u); r.position.y += 0.001; r.scale.setScalar(1 + u * 0.4); r.visible = rp; });
  rippleM.opacity = rp ? 0.8 : 0;
  const ck = span(t, T.sends, T.code + 1.0); code.position.copy(card.position).add(V(0, 0.02, 0)).lerp(PAD.clone().add(V(0, 0.01, 0)), ease(ck)); code.material.opacity = ck > 0 && ck < 1 ? Math.min(1, ck * 6, (1 - ck) * 6) : 0; code.visible = code.material.opacity > 0.01;
  ruler.visible = true;
  drawScreen((t > T.so - 0.2 && t < T.hidden - 0.3) || t > T.code + 0.9 ? 'ok' : 'tap');
  // ruler during "fades within a few centimetres"
  rulerM.opacity = smooth(span(t, T.fades - 0.3, T.fades)) * (1 - smooth(span(t, T.no2 - 0.3, T.no2))); ruler.visible = rulerM.opacity > 0.01;
  field.scale.setScalar(t > T.fades - 0.4 ? lerp(1, 0.85, smooth(span(t, T.fades - 0.4, T.fades + 0.6))) : 1);
  // coffee slides across at the end
  cupG.position.set(lerp(0.45, 0.1, ease(span(t, T.powered - 0.6, T.end - 0.3))), TOP, 0.18); cupG.visible = t > T.no2;

  const cs = cam(t); camera.updateMatrixWorld();
  setFocus(cs.dist, cs.dist < 0.5 ? 0.0005 : 0.0012);
  setVignette(xr > 0.2 ? 0.45 : 0.15); if (post.ao) post.ao.enabled = xr < 0.05;
  const vis = (a, b, fa = 0.25, fb = 0.25) => span(t, a, a + fa) * (1 - span(t, b - fb, b));
  const CWp = (x, z) => card.localToWorld(V(x, CT, z));
  showLabel('nobat', CWp(0.02, 0.0), [0, -420], vis(T.bat - 0.4, T.hidden - 0.2));
  showLabel('coil', CWp(CW / 2 - 0.004, CH / 2 - 0.01), [160, -420], vis(T.coil - 0.2, T.term - 0.4));
  showLabel('chip', CWp(-0.027, -0.004), [-200, 360], vis(T.chip - 0.3, T.term - 0.4));
  showLabel('mhz', PAD.clone().add(V(0.03, 0.05, 0)), [140, -420], vis(T.flips - 0.4, T.bring));
  showLabel('power', CWp(CW / 2 - 0.004, 0), [180, -380], vis(T.pushes - 0.1, T.wake - 0.1));
  showLabel('awake', CWp(-0.027, -0.004), [-160, -420], vis(T.wake - 0.1, T.answers + 0.2));
  showLabel('code', code.position, [0, -360], vis(T.code - 0.3, T.pull - 0.1));
  showLabel('gone', CWp(0, 0), [0, -400], vis(T.gone - 0.2, T.why + 0.4));
  showLabel('cm', ruler.position.clone().add(V(0, 0.04, 0)), [160, -300], vis(T.fades - 0.2, T.no2 - 0.1));
  showLabel('paid', PAD.clone().add(V(0, 0, -0.06)), [-60, -420], vis(T.powered - 0.3, T.end));
};
run(update);
