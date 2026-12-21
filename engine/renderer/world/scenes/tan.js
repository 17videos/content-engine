// SCRIPT 12: How sunlight makes your skin tan (framed as a damage response; Cancer Council: no safe tan).
// Beach (UV arrows on a shoulder) -> skin cross-section (cells, melanocyte) -> DNA close-up (a rung snaps, p53 arrives, alarm)
// -> melanocyte makes melanin, passes packets up its arms -> caps over each nucleus (umbrella) -> beach days later (darker)
// -> leaky umbrella (UV slips past) -> beach in the shade: hat, umbrella, sunscreen.
import * as THREE from 'three';
import { TL, scene, camera, sun, canvasTex, rnd, mat, label, showLabel, run, cue, span, ease, easeOut, smooth, lerp, usePost, setFocus, setVignette, post, aimShadow } from '../base.js';
import { V, box, cyl, rbox, TX, clouds, camPath } from '../kit.js';
usePost({ ao: true, aoRadius: 0.1, bloom: 0.3, bloomThreshold: 2.0, dof: true });

// ---------------- beach ----------------
clouds([[-60, 20, 60], [20, 28, 70], [80, 16, 55]], -150);
const sandT = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#ecd7a6'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { c.fillStyle = ['#e1c890', '#f4e3bb', '#d8bd84'][(rnd() * 3) | 0]; c.globalAlpha = 0.4; c.fillRect(rnd() * w, rnd() * h, 2, 2); } c.globalAlpha = 1; }, [40, 40]);
const sand = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), mat({ map: sandT, roughness: 1 })); sand.rotation.x = -Math.PI / 2; sand.receiveShadow = true; scene.add(sand);
const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), mat({ color: '#2f8fc4', roughness: 0.15, metalness: 0.2 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.02, -112); scene.add(sea);
const foam = new THREE.Mesh(new THREE.PlaneGeometry(400, 1.2), mat({ color: '#f4f8fa', roughness: 0.5 })); foam.rotation.x = -Math.PI / 2; foam.position.set(0, 0.025, -12.4); scene.add(foam);
const towelT = canvasTex(256, 512, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f4f1ea' : '#e6533c'; c.fillRect(0, i * h / 8, w, h / 8); } });
const towel = box(0.9, 0.01, 1.9, mat({ map: towelT, roughness: 0.9 }), 0, 0.005, 0); towel.rotation.y = Math.PI / 2;
// person lying face down on the towel (head to -x)
const skinCol = new THREE.Color('#e9b796'), tanCol = new THREE.Color('#c98c62');
const skinM = mat({ color: skinCol.clone(), roughness: 0.55 }), hairM = mat({ color: '#4a3020', roughness: 0.8 }), swimM = mat({ color: '#2a5fa8', roughness: 0.6 });
const P = new THREE.Group(); P.position.set(0, 0.11, 0); scene.add(P);
{ const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.45, 8, 16), skinM); torso.rotation.z = Math.PI / 2; torso.scale.set(1, 1, 0.65); torso.position.set(-0.15, 0.02, 0); P.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 24, 16), skinM); head.position.set(-0.62, 0.04, 0); P.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.6), hairM); hair.position.set(-0.64, 0.05, 0); hair.rotation.z = Math.PI / 2 + 0.3; P.add(hair);
  const shorts = rbox(0.3, 0.17, 0.3, 0.06, swimM, 0.28, 0.0, 0, P);
  for (const s of [1, -1]) { const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.62, 6, 12), skinM); leg.rotation.z = Math.PI / 2; leg.position.set(0.78, -0.03, s * 0.08); P.add(leg);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.42, 6, 12), skinM); arm.rotation.set(0, s * 0.5, Math.PI / 2); arm.position.set(-0.75, -0.02, s * 0.2); P.add(arm); }
  P.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
const SHOULDER = V(-0.38, 0.24, 0.1);
// ending props: beach umbrella, hat, sunscreen
const umbG = new THREE.Group(); scene.add(umbG);
{ const sd = sun.position.clone().normalize(); umbG.position.set(-0.15 + sd.x / sd.y * 2.0, 0, sd.z / sd.y * 2.0); }
{ cyl(0.02, 0.02, 2.1, mat({ color: '#f2f2f2' }), 0, 1.05, 0, umbG);
  const ut = canvasTex(512, 64, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f6f3ec' : '#1f8fae'; c.fillRect(i * w / 8, 0, w / 8, h); } });
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.5, 32, 1, true), mat({ map: ut, side: THREE.DoubleSide, roughness: 0.8 })); canopy.position.y = 2.1; umbG.add(canopy);
  umbG.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
const hat = new THREE.Group(); scene.add(hat);
{ const strawM = mat({ color: '#e3c27a', roughness: 0.9 }); cyl(0.2, 0.2, 0.01, strawM, 0, 0, 0, hat); cyl(0.09, 0.1, 0.09, strawM, 0, 0.045, 0, hat); cyl(0.101, 0.101, 0.025, mat({ color: '#1d1d1f' }), 0, 0.02, 0, hat); }
const bottle = new THREE.Group(); bottle.position.set(-0.55, 0.01, 0.5); scene.add(bottle);
{ rbox(0.07, 0.17, 0.04, 0.015, mat({ color: '#ffd23f', roughness: 0.4 }), 0, 0.085, 0, bottle); cyl(0.016, 0.016, 0.03, mat({ color: '#e6533c' }), 0, 0.185, 0, bottle);
  const lt = canvasTex(128, 256, (c) => { c.fillStyle = '#fff'; c.font = '900 44px Montserrat, sans-serif'; c.textAlign = 'center'; c.fillText('SPF', 64, 110); c.fillText('50+', 64, 160); });
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.12), new THREE.MeshBasicMaterial({ map: lt, transparent: true })); lab.position.set(0, 0.09, 0.0205); bottle.add(lab); bottle.rotation.y = 0.5; }
// UV arrows (beach + skin): violet glowing shafts
const uvM = new THREE.MeshBasicMaterial({ color: '#b46bff', transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
function arrow(len, r) { const g = new THREE.Group(); const s = cyl(r, r, len, uvM, 0, len / 2, 0, g); s.castShadow = false; const h = new THREE.Mesh(new THREE.ConeGeometry(r * 2.6, r * 6, 12), uvM); h.position.y = -r * 3; h.rotation.x = Math.PI; h.castShadow = false; g.add(h); return g; }
const beachUV = Array.from({ length: 6 }, (_, i) => { const a = arrow(1.2, 0.012); a.userData.o = i / 6; a.userData.dx = (i - 2.5) * 0.12; scene.add(a); return a; });

// ---------------- skin cross-section world ----------------
const S0 = V(0, 40, 0);
const SG = new THREE.Group(); SG.position.copy(S0); scene.add(SG);
SG.add(new THREE.Mesh(new THREE.SphereGeometry(16, 32, 16), new THREE.MeshBasicMaterial({ color: '#1c1626', side: THREE.BackSide, toneMapped: false })));
{ const l = new THREE.PointLight('#fff4ea', 30, 20); l.position.set(1.5, 3, 6); SG.add(l); SG.add(new THREE.HemisphereLight('#ffffff', '#5a3a40', 1.1)); }
box(7, 1.6, 1.2, mat({ color: '#e7958a', roughness: 0.7 }), 0, -2.1, -0.4, SG);                       // dermis
const kerM = mat({ color: '#f3cdb2', roughness: 0.55 }), nucM = mat({ color: '#8a6ab8', roughness: 0.5, emissive: '#ff2a4a', emissiveIntensity: 0 });
const cells = [];
const ROWS = [[-0.12, 0.16, 0.62], [-0.42, 0.26, 0.56], [-0.76, 0.3, 0.5], [-1.1, 0.3, 0.46]];           // y, height, width
ROWS.forEach(([y, h, w], r) => { for (let x = -3.2 + (r % 2) * w / 2; x < 3.3; x += w + 0.03) { const c = rbox(w, h, 0.5, Math.min(0.06, h / 3), kerM, x, y, 0, SG);
  const nm = nucM.clone(); const n = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), nm); n.scale.set(1.2, r === 0 ? 0.5 : 0.9, 0.6); n.position.set(x, y, 0.2); SG.add(n); cells.push({ c, n, nm, x, y, r }); } });
// melanocyte in the basal layer, with dendrite arms up between cells
const melM = mat({ color: '#d9b48a', roughness: 0.5, emissive: '#3a2410', emissiveIntensity: 0 });
const MEL = V(0.0, -1.32, 0.12);
const mel = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), melM); mel.scale.set(1.3, 0.8, 0.7); mel.position.copy(MEL); SG.add(mel);
const ARM_TIPS = [V(-0.9, -0.48, 0.28), V(-0.45, -0.8, 0.28), V(0.5, -0.8, 0.28), V(0.95, -0.46, 0.28), V(0.02, -0.42, 0.28)];
const armCurves = ARM_TIPS.map(tp => new THREE.CatmullRomCurve3([MEL.clone().add(V(0, 0.05, 0.1)), MEL.clone().lerp(tp, 0.5).add(V(tp.x * 0.15, -0.05, 0.12)), tp]));
armCurves.forEach(c => { const m = new THREE.Mesh(new THREE.TubeGeometry(c, 30, 0.035, 8), melM); SG.add(m); });
const grainM = mat({ color: '#3a2214', roughness: 0.6 });
const grains = Array.from({ length: 26 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), grainM); m.userData = { o: V((rnd() - 0.5) * 0.4, (rnd() - 0.5) * 0.22, 0.12) }; SG.add(m); return m; });
const packets = Array.from({ length: 25 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), grainM); m.userData = { arm: i % 5, o: Math.floor(i / 5) / 5 + rnd() * 0.05 }; SG.add(m); return m; });
// caps over nuclei: a dome of grains above each nucleus in the upper rows
const capCells = cells.filter(c => c.r >= 1 && Math.abs(c.x) < 1.6);
const caps = capCells.map(cc => { const g = new THREE.Group(); g.position.set(cc.x, cc.y, 0.22); SG.add(g);
  for (let k = 0; k < 9; k++) { const a = Math.PI * (0.15 + 0.7 * k / 8); const m = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), grainM); m.position.set(Math.cos(a) * 0.13, Math.sin(a) * 0.1 + 0.02, 0.02); m.userData.k = k; g.add(m); } return g; });
// UV arrows in the skin
const skinUV = Array.from({ length: 7 }, (_, i) => { const a = arrow(1.4, 0.03); a.userData.o = i / 7; a.userData.x = -1.5 + i * 0.5; SG.add(a); return a; });
// alarm signals: small orange spheres drifting down to the melanocyte
const sigM = new THREE.MeshBasicMaterial({ color: '#FFA51F', toneMapped: false, transparent: true, opacity: 0 });
const sigs = Array.from({ length: 10 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), sigM); m.userData.o = i / 10; SG.add(m); return m; });
const ALARM_CELL = cells.find(c => c.r === 1 && Math.abs(c.x - 0.3) < 0.35) || cells[10];

// ---------------- DNA close-up world ----------------
const N0 = V(40, 40, 0);
const NG = new THREE.Group(); NG.position.copy(N0); scene.add(NG);
NG.add(new THREE.Mesh(new THREE.SphereGeometry(14, 32, 16), new THREE.MeshBasicMaterial({ color: '#2a1d3a', side: THREE.BackSide, toneMapped: false })));
{ const l = new THREE.PointLight('#ffffff', 30, 20); l.position.set(2, 3, 6); NG.add(l); NG.add(new THREE.HemisphereLight('#ffffff', '#443355', 1.0)); }
const railM = mat({ color: '#5ab4ff', roughness: 0.3, emissive: '#1a5aa0', emissiveIntensity: 0.3 });
const rungCols = ['#ffd23f', '#ff7a5a', '#7dff9a', '#ff5ad0'];
const HEL = { len: 4.4, r: 0.45, turns: 1.3 };
const railPts = (ph) => { const pts = []; for (let i = 0; i <= 80; i++) { const u = i / 80, a = u * HEL.turns * Math.PI * 2 + ph; pts.push(V(-HEL.len / 2 + u * HEL.len, Math.cos(a) * HEL.r, Math.sin(a) * HEL.r)); } return new THREE.CatmullRomCurve3(pts); };
for (const ph of [0, Math.PI]) NG.add(new THREE.Mesh(new THREE.TubeGeometry(railPts(ph), 160, 0.06, 10), railM));
const rungs = []; for (let i = 0; i < 22; i++) { const u = (i + 0.5) / 22, a = u * HEL.turns * Math.PI * 2, x = -HEL.len / 2 + u * HEL.len;
  const g = new THREE.Group(); g.position.x = x; g.rotation.x = a; NG.add(g);
  for (const s of [1, -1]) { const m = cyl(0.04, 0.04, HEL.r * 0.96, mat({ color: rungCols[(i + (s > 0 ? 0 : 2)) % 4], roughness: 0.4 }), 0, s * HEL.r / 2, 0, g); m.userData.s = s; }
  rungs.push(g); }
const BROKEN = rungs[11];
const flashM = new THREE.MeshBasicMaterial({ color: '#ff3b3b', transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
const flash = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), flashM); flash.position.set(BROKEN.position.x, 0, 0); NG.add(flash);
const dnaUV = arrow(2.5, 0.05); NG.add(dnaUV);
// p53: an orange protein blob with a tag
const p53 = new THREE.Group(); NG.add(p53);
{ const g = new THREE.IcosahedronGeometry(0.28, 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)); v.multiplyScalar(1 + 0.15 * Math.sin(v.x * 18) * Math.cos(v.y * 15)); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals();
  p53.add(new THREE.Mesh(g, mat({ color: '#FFA51F', roughness: 0.4, emissive: '#ff7a00', emissiveIntensity: 0.25 }))); }
const ringM = new THREE.MeshBasicMaterial({ color: '#FFA51F', transparent: true, opacity: 0, toneMapped: false, side: THREE.DoubleSide, depthWrite: false });
const rings = [0, 1, 2].map(i => { const r = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.56, 48), ringM); NG.add(r); return r; });

// ---------------- calendar (days later) ----------------
const calTex = canvasTex(256, 256, () => {}); const cal = new THREE.Sprite(new THREE.SpriteMaterial({ map: calTex, transparent: true, depthTest: false, toneMapped: false })); cal.renderOrder = 9; scene.add(cal);
function drawCal(day) { const c = calTex.image.getContext('2d'); c.clearRect(0, 0, 256, 256); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(16, 24, 224, 216, 20); c.fill(); c.fillStyle = '#e6533c'; c.beginPath(); c.roundRect(16, 24, 224, 62, [20, 20, 0, 0]); c.fill();
  c.fillStyle = '#fff'; c.font = '900 40px Montserrat, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('DAY', 128, 56); c.fillStyle = '#161618'; c.font = '900 120px Montserrat, sans-serif'; c.fillText(String(day), 128, 164); calTex.needsUpdate = true; }

label('uv', 'UV'); label('dna', 'DNA damage'); label('p53', 'p53'); label('alarm', 'Alarm'); label('mel', 'Melanocyte'); label('melanin', 'Melanin');
label('umb', 'Umbrella'); label('days', 'Days later'); label('weak', 'Weak shield'); label('nosafe', 'No safe tan');

// ---------------- timing ----------------
const T = { sun: cue('sunlight', 0, 5.5), ultra: cue('ultraviolet', 0, 6.4), uv: cue('uv', 0, 7.3), gets: cue('gets', 0, 8.3), damages: cue('damages', 0, 9.6), dna: cue('dna', 0, 10.5),
  guard: cue('guard', 0, 11.8), p53: cue('p53', 0, 12.6), spots: cue('spots', 0, 13.5), alarm: cue('alarm', 0, 16.1), deeper: cue('deeper', 0, 16.9), melanocytes: cue('melanocytes', 0, 18.7), alarm2: cue('alarm', 1, 20.1),
  making: cue('making', 0, 20.9), pass: cue('pass', 0, 24.1), above: cue('above', 0, 26.4), inside: cue('inside', 0, 27.2), gathers: cue('gathers', 0, 28.8), umb: cue('umbrella', 0, 30.7),
  takes: cue('takes', 0, 33.3), days: cue('days', 0, 35.2), but: cue('but', 0, 37.9), leaky: cue('leaky', 0, 38.7), so: cue('so', 0, 41.1), report: cue('report', 0, 43.2), cancer: cue('cancer', 0, 44.5), safe: cue('safe', 0, 46.8), end: TL.duration };
// world spans: beach [0, gets-0.2], skin [gets-0.2, damages-0.2], dna [damages-0.2, deeper-0.2], skin [deeper-0.2, takes-0.4], beach [takes-0.4, but-0.2], skin [but-0.2, so-0.2], beach [so-0.2, end]
const where = (t) => t < T.gets - 0.2 ? 'beach' : t < T.damages - 0.2 ? 'skin' : t < T.deeper - 0.2 ? 'dna' : t < T.takes - 0.4 ? 'skin' : t < T.but - 0.2 ? 'beach' : t < T.so - 0.2 ? 'skin' : 'beach';
const Sp = (x, y, z) => S0.clone().add(V(x, y, z)), Np = (x, y, z) => N0.clone().add(V(x, y, z));
const C = 0.012;
const capCell = capCells.find(c => c.r === 1 && Math.abs(c.x) < 0.4) || capCells[0];
const cam = camPath([
  { t: 0, pos: V(2.2, 1.6, 2.6), look: V(-0.2, 0.2, 0), fov: 36, drift: 0.05 },
  { t: T.sun - 0.4, pos: V(1.2, 1.1, 1.6), look: SHOULDER.clone(), fov: 34 },
  { t: T.gets - 0.2, pos: V(0.3, 0.75, 0.9), look: SHOULDER.clone(), fov: 34 },
  { t: T.gets - 0.2 + C, pos: Sp(0, -0.3, 6.2), look: Sp(0, -0.55, 0), fov: 34, drift: 0.05 },
  { t: T.damages - 0.2, pos: Sp(0.2, -0.4, 4.6), look: Sp(0.3, -0.45, 0) },
  { t: T.damages - 0.2 + C, pos: Np(0, 0.3, 6.5), look: Np(0, 0, 0), fov: 34, drift: 0.05 },
  { t: T.guard - 0.2, pos: Np(0.4, 0.4, 4.6), look: Np(0.3, 0, 0) },
  { t: T.alarm - 0.3, pos: Np(0.3, 0.5, 5.6), look: Np(0.2, 0, 0) },
  { t: T.deeper - 0.2, pos: Np(0.2, 0.5, 7.5), look: Np(0.2, 0, 0) },
  { t: T.deeper - 0.2 + C, pos: Sp(0.2, -0.7, 5.6), look: Sp(0.1, -0.9, 0), fov: 34, drift: 0.05 },
  { t: T.melanocytes + 0.3, pos: Sp(0.0, -1.0, 4.0), look: Sp(0.0, -1.1, 0) },
  { t: T.pass - 0.2, pos: Sp(0.1, -0.9, 4.4), look: Sp(0.0, -0.95, 0) },
  { t: T.above, pos: Sp(-0.1, -0.6, 5.2), look: Sp(0.0, -0.7, 0) },
  { t: T.gathers - 0.3, pos: Sp(capCell.x + 0.1, capCell.y + 0.1, 2.4), look: Sp(capCell.x, capCell.y, 0.2), drift: 0.03 },
  { t: T.takes - 0.4, pos: Sp(capCell.x + 0.05, capCell.y + 0.05, 2.2), look: Sp(capCell.x, capCell.y, 0.2) },
  { t: T.takes - 0.4 + C, pos: V(1.0, 1.0, 1.4), look: SHOULDER.clone(), fov: 34, drift: 0.04 },
  { t: T.but - 0.2, pos: V(0.6, 0.85, 1.1), look: SHOULDER.clone() },
  { t: T.but - 0.2 + C, pos: Sp(capCell.x + 0.2, capCell.y + 0.2, 3.2), look: Sp(capCell.x, capCell.y + 0.05, 0.2), fov: 34, drift: 0.04 },
  { t: T.so - 0.2, pos: Sp(capCell.x + 0.1, capCell.y + 0.1, 2.8), look: Sp(capCell.x, capCell.y + 0.05, 0.2) },
  { t: T.so - 0.2 + C, pos: V(1.7, 1.3, 2.0), look: V(-0.3, 0.3, -0.1), fov: 36, drift: 0.05 },
  { t: T.end, pos: V(2.2, 1.6, 2.5), look: V(-0.3, 0.4, -0.1), fov: 36 },
]);

const update = (t) => {
  const W = where(t); SG.visible = W === 'skin'; NG.visible = W === 'dna';
  // ---- beach ----
  const tanK = smooth(span(t, T.takes, T.days + 0.8)); skinM.color.copy(skinCol).lerp(tanCol, tanK);
  const shade = t > T.so - 0.2; umbG.visible = shade; hat.visible = shade; bottle.visible = shade;
  hat.position.set(-0.7, 0.25, 0); hat.rotation.set(0, 0, 1.2);
  const uvOn = (W === 'beach' && t < T.gets) ? smooth(span(t, T.sun - 0.2, T.ultra)) : 0; uvM.opacity = 0.85;
  beachUV.forEach(a => { const u = (t * 0.9 + a.userData.o) % 1; a.visible = uvOn > 0.01 || (W === 'beach' && t > T.takes - 0.4 && t < T.but - 0.2 && false);
    a.position.copy(SHOULDER).add(V(a.userData.dx + 0.35 * (1 - u), 0.03 + 1.0 * (1 - u), 0.15 * (1 - u))); a.rotation.set(0.15, 0, 0.35); a.scale.setScalar(uvOn > 0.01 ? 1 : 0.001); });
  // ---- skin world: UV, damage flash, alarm signals, melanin, packets, caps ----
  const skinUVOn = W === 'skin' ? (t < T.damages ? 1 : t > T.but - 0.2 ? 1 : 0) : 0;
  const leak = t > T.but - 0.2;
  skinUV.forEach((a, i) => { const u = (t * 0.8 + a.userData.o) % 1; a.visible = skinUVOn > 0;
    // first visit: arrows reach the upper cells; leaky phase: most stop at the caps, two slip through
    const stopY = leak ? (i % 3 === 1 ? -1.0 : capCell.y + 0.18) : -0.5; const y = lerp(1.4, stopY, u);
    a.position.set(leak ? capCell.x + (i - 3) * 0.09 : a.userData.x, y, 0.35); a.scale.set(1, Math.max(0.05, Math.min(1, (1.4 - y) / 1.4)) , 1); a.rotation.set(0, 0, 0.12); });
  cells.forEach(cc => { cc.nm.emissiveIntensity = (W === 'skin' && t < T.damages) ? Math.max(0, Math.sin(t * 6 + cc.x * 3)) * 0.5 * (cc.r <= 1 ? 1 : 0) : 0; });
  ALARM_CELL.nm.emissiveIntensity += 0;
  // alarm signals from the damaged cell down to the melanocyte (deeper .. melanocytes)
  const sk = W === 'skin' && t < T.making ? smooth(span(t, T.deeper - 0.2, T.deeper + 0.4)) : 0; sigM.opacity = sk;
  sigs.forEach(m => { const u = ((t - T.deeper) * 0.5 + m.userData.o) % 1; m.visible = sk > 0.01; m.position.copy(V(ALARM_CELL.x, ALARM_CELL.y, 0.3).lerp(MEL.clone().add(V(0, 0.1, 0.2)), u)); m.position.x += 0.05 * Math.sin(u * 9 + m.userData.o * 20); });
  const makeK = smooth(span(t, T.making - 0.3, T.making + 1.2)); melM.emissiveIntensity = (W === 'skin' && t > T.alarm2 - 0.3 && t < T.making + 0.5) ? 0.4 + 0.3 * Math.sin(t * 10) : 0;
  grains.forEach((g, i) => { g.visible = makeK * 26 > i; g.position.copy(MEL).add(g.userData.o).add(V(0.01 * Math.sin(t * 3 + i), 0, 0)); });
  packets.forEach(p => { const u = span(t, T.pass - 0.2 + p.userData.o * 1.6, T.pass + 0.8 + p.userData.o * 1.6); p.visible = u > 0 && u < 1; p.position.copy(armCurves[p.userData.arm].getPoint(u)).add(V(0, 0, 0.04)); });
  const capK = smooth(span(t, T.inside, T.gathers + 0.4));
  caps.forEach((g, j) => { g.children.forEach(m => { const k = smooth(span(capK * 1.2 - m.userData.k * 0.02, 0.0, 0.25)); m.visible = capK > 0.01 && (!leak || m.userData.k % 4 !== 1); m.scale.setScalar(Math.max(0.001, k)); }); });
  // ---- DNA world ----
  const snap = smooth(span(t, T.dna - 0.15, T.dna + 0.1));
  BROKEN.children.forEach(m => { m.position.y = m.userData.s * (HEL.r / 2 + 0.12 * snap); m.rotation.z = m.userData.s * 0.5 * snap; });
  flashM.opacity = W === 'dna' ? Math.max(0, 1 - Math.abs(t - T.dna) / 0.35) * 0.8 : 0; flash.visible = flashM.opacity > 0.01;
  const du = span(t, T.damages - 0.2, T.dna); dnaUV.visible = W === 'dna' && du < 1 && du > 0; dnaUV.position.set(BROKEN.position.x + 0.1, lerp(3.2, 0.5, du), 0.3); dnaUV.rotation.z = 0.1;
  const pk = ease(span(t, T.guard, T.spots)); p53.visible = W === 'dna' && t > T.guard - 0.3; p53.position.set(lerp(-3.2, BROKEN.position.x - 0.1, pk), lerp(-1.6, -0.75, pk), 0.4); p53.rotation.set(t * 0.8, t * 0.5, 0);
  const rk = W === 'dna' ? smooth(span(t, T.alarm - 0.5, T.alarm)) : 0; ringM.opacity = rk * 0.8;
  rings.forEach((r, i) => { const u = (t * 0.8 + i / 3) % 1; r.visible = rk > 0.01; r.position.set(BROKEN.position.x, 0, 0.5); r.scale.setScalar(0.6 + u * 3.5); });
  ringM.opacity = rk * 0.6;
  // ---- calendar ----
  const ck = W === 'beach' && t > T.takes - 0.4 ? smooth(span(t, T.takes - 0.2, T.takes + 0.2)) * (1 - smooth(span(t, T.but - 0.5, T.but - 0.2))) : 0;
  cal.visible = ck > 0.01; cal.material.opacity = ck; cal.scale.setScalar(0.14); cal.position.copy(SHOULDER).add(V(0.1, 0.22, 0.05)); drawCal(Math.max(1, Math.min(3, 1 + Math.floor(span(t, T.takes, T.days + 0.6) * 2.99))));

  // ---- camera / post ----
  const cs = cam(t); camera.updateMatrixWorld();
  if (W === 'beach') aimShadow([0, 0, 0], 2.5); else if (W === 'skin') aimShadow([S0.x, S0.y - 0.6, 0], 3); else aimShadow([N0.x, N0.y, 0], 3);
  const inW = W !== 'beach'; setFocus(cs.dist, inW ? 0 : 0.0008); setVignette(inW ? 0.55 : 0.2); if (post.bloom) post.bloom.enabled = !inW; if (post.ao) post.ao.enabled = !cal.visible && uvOn < 0.01;
  const vis = (a, b, f = 0.25) => span(t, a, a + f) * (1 - span(t, b - f, b));
  showLabel('uv', SHOULDER.clone().add(V(0.15, 0.6, 0.08)), [240, -200], vis(T.ultra, T.gets - 0.2));
  showLabel('dna', Np(BROKEN.position.x, 0.3, 0), [220, -320], vis(T.dna, T.guard));
  showLabel('p53', p53.position.clone().add(N0), [-220, 300], vis(T.p53 - 0.2, T.alarm - 0.2));
  showLabel('alarm', Np(BROKEN.position.x, 0.6, 0.5), [200, -360], vis(T.alarm - 0.1, T.deeper - 0.2));
  showLabel('mel', S0.clone().add(MEL), [-220, 300], vis(T.melanocytes - 0.2, T.making - 0.1));
  showLabel('melanin', S0.clone().add(MEL).add(V(0.1, 0, 0.1)), [220, 300], vis(T.making + 0.3, T.pass + 1.0));
  showLabel('umb', Sp(capCell.x, capCell.y + 0.12, 0.24), [0, -340], vis(T.umb - 0.2, T.takes - 0.4));
  showLabel('days', cal.position, [-220, -260], vis(T.days - 0.3, T.but - 0.2));
  showLabel('weak', Sp(capCell.x, capCell.y + 0.12, 0.24), [0, -340], vis(T.leaky - 0.2, T.so - 0.2));
  showLabel('nosafe', hat.position.clone().add(V(0, 0.1, 0)), [60, -330], vis(T.cancer - 0.2, T.end + 1));
};
run(update);
