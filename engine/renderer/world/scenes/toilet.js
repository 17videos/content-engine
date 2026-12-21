// BATCH 2 · 10 (EVOLUTION): How a hole in the ground became the dual-flush toilet.
// L1 backyard hole -> bathroom cutaway diorama: straight pipe (sewer gas climbs back) -> 1775 S-bend water seal
// -> big single-flush cistern -> c.1980 Adelaide two-button cistern -> modern 4.5 L / 3 L -> globe (Australia lit, then the world) -> small button.
import * as THREE from 'three';
import { TL, scene, camera, canvasTex, rnd, mat, label, showLabel, run, cue, span, ease, easeOut, smooth, lerp, usePost, setFocus, setVignette, post, aimShadow } from '../base.js';
import { V, box, cyl, rbox, TX, clouds, ground, camPath, gumTree } from '../kit.js';
usePost({ ao: true, aoRadius: 0.12, bloom: 0.3, bloomThreshold: 2.0, dof: true });

// ---------------- L1: backyard ----------------
ground(); clouds();
const boardsM = mat({ map: TX.boards([1, 1]), roughness: 0.8 });
{ const s = new THREE.Group(); s.position.set(-1.2, 0, -1.4); s.rotation.y = 0.35; scene.add(s);
  box(1.2, 2.1, 0.06, boardsM, 0, 1.05, -0.6, s); box(0.06, 2.1, 1.2, boardsM, -0.6, 1.05, 0, s); box(0.06, 2.1, 1.2, boardsM, 0.6, 1.05, 0, s);
  box(1.2, 2.1, 0.06, boardsM, -0.25, 1.05, 0.6, s).rotation.y = 0; const door = box(0.62, 1.9, 0.05, mat({ color: '#6b8f4e', roughness: 0.7 }), 0.62, 0.98, 0.88, s); door.rotation.y = -0.9;
  const roof = box(1.5, 0.08, 1.5, mat({ map: TX.tiles([2, 2]) }), 0, 2.2, 0, s); roof.rotation.x = 0.15;
  const moon = new THREE.Mesh(new THREE.CircleGeometry(0.06, 16, Math.PI * 0.6, Math.PI * 1.3), mat({ color: '#2a2a2a' })); moon.position.set(-0.25, 1.75, 0.64); s.add(moon);
  s.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); }
for (let x = -6; x <= 6; x += 0.16) box(0.14, 1.6, 0.03, boardsM, x, 0.8, -4.2);
gumTree(4.5, -3.5, 0.9); gumTree(-5, -2.8, 0.7);
const HOLE = V(1.0, 0, 0.6);
{ const h = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32), mat({ color: '#2a1d14', roughness: 1 })); h.rotation.x = -Math.PI / 2; h.position.copy(HOLE).add(V(0, 0.012, 0)); scene.add(h);
  const mound = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 12), mat({ color: '#7a5636', roughness: 1 })); mound.scale.set(1, 0.4, 0.8); mound.position.copy(HOLE).add(V(0.85, 0, -0.3)); mound.castShadow = true; scene.add(mound);
  const sh = new THREE.Group(); sh.position.copy(HOLE).add(V(0.9, 0.5, -0.3)); sh.rotation.z = -0.25; scene.add(sh);
  cyl(0.02, 0.02, 0.9, mat({ color: '#8a6440' }), 0, 0.25, 0, sh); box(0.22, 0.28, 0.02, mat({ color: '#9aa3ab', metalness: 0.8, roughness: 0.35 }), 0, -0.3, 0, sh); }
const squigT = canvasTex(128, 256, (c, w, h) => { c.strokeStyle = '#7fd650'; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); for (let y = 240; y > 16; y -= 4) c.lineTo(64 + Math.sin(y / 22) * 34, y); c.stroke(); });
const squig = Array.from({ length: 3 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: squigT, transparent: true, opacity: 0, depthWrite: false })); s.scale.set(0.35, 0.7, 1); scene.add(s); return s; });

// ---------------- bathroom cutaway diorama (far off, in its own pale room) ----------------
const D = V(0, 40, 0);
const BG = new THREE.Group(); BG.position.copy(D); scene.add(BG);
BG.add(new THREE.Mesh(new THREE.SphereGeometry(18, 32, 16), new THREE.MeshBasicMaterial({ color: '#d9e3ea', side: THREE.BackSide, toneMapped: false })));
{ const l = new THREE.PointLight('#ffffff', 25, 14); l.position.set(1.5, 2.5, 3); BG.add(l); BG.add(new THREE.HemisphereLight('#ffffff', '#9aa5ad', 1.0)); }
const tileT = (rep) => canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#c9d2d6'; c.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = ['#f4f6f6', '#eef1f2', '#f7f8f8'][(i + j) % 3]; c.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } }, rep);
box(3.6, 0.2, 2.6, mat({ map: tileT([5, 4]), roughness: 0.4 }), 0, 0, 0, BG);
box(3.6, 2.6, 0.12, mat({ map: tileT([5, 4]), roughness: 0.35 }), 0, 1.4, -1.3, BG);
box(3.6, 1.6, 0.75, mat({ color: '#8a6a4c', roughness: 1 }), 0, -0.9, -0.93, BG);           // soil behind the cut
box(3.6, 0.04, 0.75, mat({ color: '#6c5038' }), 0, -1.72, -0.93, BG);
const sewer = cyl(0.13, 0.13, 3.6, mat({ color: '#7d8a92', roughness: 0.5 }), 0, -1.45, -0.6, BG); sewer.rotation.z = Math.PI / 2;
// bowl + seat
const ceramic = mat({ color: '#fbfbf9', roughness: 0.18, metalness: 0.0, transparent: true });
const BOWL = V(0, 0.1, -0.45);
const bowl = new THREE.Group(); bowl.position.copy(BOWL); BG.add(bowl);
{ const pr = [[0.13, 0], [0.15, 0.06], [0.17, 0.24], [0.25, 0.36], [0.27, 0.4], [0.24, 0.41], [0.2, 0.38], [0.11, 0.26], [0.05, 0.13], [0.0, 0.12]].map(([r, y]) => new THREE.Vector2(r, y));
  const b = new THREE.Mesh(new THREE.LatheGeometry(pr, 48), ceramic); b.material.side = THREE.DoubleSide; b.scale.z = 1.25; bowl.add(b);
  const seat = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 10, 40), mat({ color: '#f2f2ee', roughness: 0.3, transparent: true })); seat.rotation.x = Math.PI / 2; seat.scale.y = 1.25; seat.position.y = 0.43; bowl.add(seat); bowl.userData.seat = seat; }
const bowlWater = new THREE.Mesh(new THREE.CircleGeometry(0.12, 24), mat({ color: '#7cc4e8', roughness: 0.1, transparent: true, opacity: 0.8 })); bowlWater.rotation.x = -Math.PI / 2; bowlWater.scale.y = 1.25; bowlWater.position.set(0, 0.24, 0); bowl.add(bowlWater);
// pipes (relative to BG): straight (L2) and S-bend (L3+), translucent PVC
const pipeM = new THREE.MeshStandardMaterial({ color: '#c3ccd2', roughness: 0.3, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide });
const P = (x, y) => V(x, y, BOWL.z);
const straightC = new THREE.CatmullRomCurve3([P(0, 0.22), P(0, -0.4), P(0, -1.0), P(0, -1.4)]);
const sC = new THREE.CatmullRomCurve3([P(0, 0.22), P(0, -0.2), P(0.04, -0.5), P(0.22, -0.64), P(0.4, -0.52), P(0.45, -0.25), P(0.6, -0.12), P(0.78, -0.3), P(0.8, -0.8), P(0.8, -1.4)], false, 'catmullrom', 0.4);
const straight = new THREE.Mesh(new THREE.TubeGeometry(straightC, 40, 0.07, 14), pipeM); BG.add(straight);
const sbend = new THREE.Mesh(new THREE.TubeGeometry(sC, 120, 0.07, 14), pipeM); BG.add(sbend);
const sealC = new THREE.CatmullRomCurve3([P(0.0, -0.36), P(0.04, -0.5), P(0.22, -0.64), P(0.4, -0.52), P(0.44, -0.36)]);
const sealM = new THREE.MeshStandardMaterial({ color: '#3aa0e0', roughness: 0.1, transparent: true, opacity: 0, emissive: '#1a6fae', emissiveIntensity: 0.4 });
const seal = new THREE.Mesh(new THREE.TubeGeometry(sealC, 40, 0.058, 12), sealM); BG.add(seal);
// stink + flush particles
const stinkM = new THREE.MeshBasicMaterial({ color: '#8fe05a', transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
const stink = Array.from({ length: 14 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05 + rnd() * 0.03, 10, 8), stinkM); m.userData.o = i / 14; BG.add(m); return m; });
const flushM = new THREE.MeshBasicMaterial({ color: '#4fb3ff', transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
const drops = Array.from({ length: 16 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), flushM); m.userData.o = i / 16; BG.add(m); return m; });
// cistern: shell (ghosted in x-ray), water block inside, flush pipe to the bowl, buttons
const CIS = V(0, 1.0, -1.08);
const cis = new THREE.Group(); cis.position.copy(CIS); BG.add(cis);
const cisM = new THREE.MeshStandardMaterial({ color: '#fbfbf9', roughness: 0.2, transparent: true, opacity: 1 });
const shell = rbox(0.72, 0.52, 0.3, 0.04, cisM, 0, 0, 0, cis);
const waterM = new THREE.MeshStandardMaterial({ color: '#3aa0e0', roughness: 0.1, transparent: true, opacity: 0, emissive: '#1a6fae', emissiveIntensity: 0.35, depthWrite: false });
const water = box(0.64, 0.44, 0.22, waterM, 0, 0, 0, cis); water.geometry.translate(0, 0.22, 0); water.position.y = -0.24;
const halfLine = box(0.68, 0.006, 0.26, new THREE.MeshBasicMaterial({ color: '#FFA51F', transparent: true, opacity: 0, toneMapped: false }), 0, -0.02, 0, cis);
const feed = cyl(0.04, 0.04, 0.55, mat({ color: '#e9ecee', roughness: 0.3 }), 0, -0.52, 0.1, cis);
const btnM = mat({ color: '#c9ced3', metalness: 0.8, roughness: 0.25 }), btnSM = mat({ color: '#c9ced3', metalness: 0.8, roughness: 0.25 });
const btnBig = cyl(0.07, 0.07, 0.025, btnM, -0.06, 0.27, 0, cis), btnSmall = cyl(0.045, 0.045, 0.025, btnSM, 0.1, 0.27, 0, cis);
const btnRing = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.075, 32), new THREE.MeshBasicMaterial({ color: '#FFA51F', transparent: true, opacity: 0, toneMapped: false, depthTest: false })); btnRing.rotation.x = -Math.PI / 2; btnRing.position.set(0.1, 0.29, 0); btnRing.renderOrder = 5; cis.add(btnRing);

// ---------------- globe (ending) ----------------
const G = V(0, 90, -100);
const GG = new THREE.Group(); GG.position.copy(G); scene.add(GG);
GG.add(new THREE.Mesh(new THREE.SphereGeometry(25, 32, 16), new THREE.MeshBasicMaterial({ color: '#0f1a24', side: THREE.BackSide, toneMapped: false })));
{ const l = new THREE.PointLight('#ffffff', 60, 40); l.position.set(4, 6, 14); GG.add(l); }
const AUS = [[113.5, -22], [114, -26], [115, -34], [117.5, -35], [124, -33.5], [129, -31.5], [131, -31.5], [135, -34.5], [138, -35.5], [140, -38], [144, -38.5], [146.5, -39], [150, -37.5], [151, -34], [153, -31], [153.5, -28], [153, -25], [150.5, -22.5], [146, -19], [145.5, -15], [143.5, -11], [142, -11.5], [141.5, -15], [140, -17.5], [137, -16], [136.5, -12.5], [132.5, -11.5], [130, -13], [129, -15], [126, -14], [122, -17], [121, -19.5], [117, -20.5]];
const gTex = canvasTex(2048, 1024, () => {}); const gC = gTex.image;
function drawGlobe(ausK) { const c = gC.getContext('2d'), w = 2048, h = 1024; c.fillStyle = '#163552'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(120,170,220,0.22)'; c.lineWidth = 3;
  for (let i = 1; i < 12; i++) { c.beginPath(); c.moveTo(0, i * h / 12); c.lineTo(w, i * h / 12); c.stroke(); } for (let i = 0; i < 24; i++) { c.beginPath(); c.moveTo(i * w / 24, 0); c.lineTo(i * w / 24, h); c.stroke(); }
  const X = (lo) => (lo + 180) / 360 * w, Y = (la) => (90 - la) / 180 * h;
  c.fillStyle = `rgba(255,165,31,${0.25 + 0.75 * ausK})`; c.beginPath(); AUS.forEach(([lo, la], i) => i ? c.lineTo(X(lo), Y(la)) : c.moveTo(X(lo), Y(la))); c.closePath(); c.fill();
  c.beginPath(); c.ellipse(X(146.6), Y(-42), 14, 12, 0, 0, 7); c.fill(); gTex.needsUpdate = true; }
const gSph = new THREE.Mesh(new THREE.SphereGeometry(4, 64, 32), mat({ map: gTex, roughness: 0.6, emissive: '#ffffff', emissiveMap: gTex, emissiveIntensity: 0.35 })); GG.add(gSph);
const CITIES = [[51.5, -0.1], [48.9, 2.3], [52.5, 13.4], [40.4, -3.7], [41.9, 12.5], [40.7, -74], [34, -118.2], [43.7, -79.4], [19.4, -99.1], [-23.5, -46.6], [-34.6, -58.4], [35.7, 139.7], [37.6, 127], [31.2, 121.5], [22.3, 114.2], [1.3, 103.8], [13.7, 100.5], [28.6, 77.2], [25.2, 55.3], [30, 31.2], [-26.2, 28], [6.5, 3.4], [-1.3, 36.8], [55.8, 37.6], [59.3, 18.1], [-36.8, 174.8], [-41.3, 174.8], [14.6, 121], [-6.2, 106.8], [21, 105.8]];
const AUSC = [[-33.9, 151.2], [-37.8, 145], [-27.5, 153], [-31.9, 115.9], [-34.9, 138.6], [-35.3, 149.1], [-42.9, 147.3], [-12.5, 130.8]];
const pinM = new THREE.MeshBasicMaterial({ color: '#7dff9a', toneMapped: false }), ausPinM = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
const llToV = (la, lo, r) => { const phi = (90 - la) * Math.PI / 180, th = (lo + 180) * Math.PI / 180; return V(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th)); };
const pins = CITIES.map(([la, lo], i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), pinM); m.position.copy(llToV(la, lo, 4.02)); gSph.add(m); m.userData.i = i; return m; });
const ausPins = AUSC.map(([la, lo], i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), ausPinM); m.position.copy(llToV(la, lo, 4.03)); gSph.add(m); m.userData.i = i; return m; });
const AUS_DIR = llToV(-26, 134, 1); const AUS_ROTY = Math.atan2(-AUS_DIR.x, AUS_DIR.z);

label('hole', 'Hole'); label('pipe', 'Pipe'); label('gas', 'Sewer gas'); label('sbend', 'S-bend'); label('cumming', 'Alexander Cumming'); label('seal', 'Water seal');
label('cistern', 'Cistern'); label('l11', 'Up to 11 L'); label('two', 'Two buttons'); label('caroma', 'Caroma · Bruce Thompson'); label('full', 'Full flush'); label('half', 'Half flush');
label('l45', '4.5 L'); label('l3', '3 L'); label('aus', 'Australian invention'); label('world', 'Used worldwide');

// ---------------- DOM: level banner + flaw ----------------
const wrap = document.getElementById('wrap');
const mk = (html, css) => { const d = document.createElement('div'); Object.assign(d.style, { position: 'absolute', fontFamily: 'Montserrat, sans-serif', opacity: 0, ...css }); d.innerHTML = html; wrap.insertBefore(d, document.getElementById('lines')); return d; };
const banner = mk('<span id="lvl" style="display:inline-block;background:rgba(22,22,24,0.9);color:#FFA51F;font-weight:900;font-size:92px;letter-spacing:3px;padding:18px 44px 14px;border-radius:6px;box-shadow:0 10px 30px rgba(0,0,0,.35)">LEVEL 1</span><div id="sub" style="margin-top:14px"><span style="display:inline-block;background:#FFA51F;color:#161618;font-weight:900;font-size:44px;letter-spacing:2px;padding:8px 22px;border-radius:4px" id="subt"></span></div>',
  { left: '0', right: '0', top: '200px', textAlign: 'center' });
const flaw = mk('<span style="display:inline-block;background:rgba(22,22,24,0.92);border-left:12px solid #ff4a3d;color:#fff;font-weight:900;font-size:58px;letter-spacing:1px;padding:16px 34px 12px;border-radius:6px;box-shadow:0 10px 30px rgba(0,0,0,.4)"><span style="color:#ff4a3d">FLAW: </span><span id="flawt"></span></span>',
  { left: '0', right: '0', top: '1380px', textAlign: 'center' });

// ---------------- timing ----------------
const T = { l1: cue('level', 0, 0.3), flaw1: cue('flaw', 0, 2.9), l2: cue('level', 1, 3.9), wash: cue('wash', 0, 4.8), pipe: cue('pipe', 0, 6.5), flaw2: cue('flaw', 1, 7.3), sewer: cue('sewer', 0, 8.4), back: cue('back', 0, 9.4),
  l3: cue('level', 2, 10.1), cumming: cue('cumming', 0, 14.2), bends: cue('bends', 0, 14.4), water3: cue('water', 1, 16.4), seals: cue('seals', 0, 17.7), toilet: cue('toilet', 0, 19.7),
  l4: cue('level', 3, 20.9), tank: cue('tank', 0, 22.3), flush4: cue('flush', 0, 23.3), eleven: cue('eleven', 0, 24.0), every: cue('every', 0, 24.9), little: cue('little', 0, 27.9),
  l5: cue('level', 4, 28.6), caroma: cue('caroma', 0, 32.5), two: cue('two', 1, 35.6), big: cue('big', 1, 36.7), small: cue('small', 0, 38.2), half: cue('half', 0, 39.0),
  l6: cue('level', 5, 39.7), four: cue('four', 1, 42.7), three: cue('three', 1, 44.6), aus: cue('australian', 0, 45.3), now: cue('now', 0, 47.5), so: cue('so', 0, 49.5), small2: cue('small', 1, 50.9), end: TL.duration };
const LV = [[T.l1, 1, ''], [T.l2, 2, ''], [T.l3, 3, '1775'], [T.l4, 4, ''], [T.l5, 5, 'c. 1980 · ADELAIDE'], [T.l6, 6, 'THE POLISHED FIX']];
const FLAWS = [[T.flaw1, T.l2 - 0.2, 'THE SMELL'], [T.flaw2, T.l3 - 0.2, 'SEWER GAS'], [T.every, T.l5 - 0.2, 'ONE BIG FLUSH']];
const lvl = (t) => t < T.l2 - 0.2 ? 1 : t < T.l3 - 0.2 ? 2 : t < T.l4 - 0.2 ? 3 : t < T.l5 - 0.2 ? 4 : t < T.l6 - 0.2 ? 5 : 6;
const C = 0.012;
const Dp = (x, y, z) => D.clone().add(V(x, y, z)), Gp = (x, y, z) => G.clone().add(V(x, y, z));
const cam = camPath([
  { t: 0, pos: V(4.6, 1.9, 6.2), look: V(0.4, 0.7, 0.0), fov: 36, drift: 0.06 },
  { t: T.flaw1 - 0.3, pos: V(3.6, 1.7, 4.6), look: V(0.8, 0.4, 0.4), fov: 34 },
  { t: T.l2 - 0.2, pos: V(3.2, 1.6, 4.0), look: V(0.9, 0.3, 0.5), fov: 34 },
  { t: T.l2 - 0.2 + C, pos: Dp(1.6, 0.9, 4.6), look: Dp(0.3, -0.35, -0.45), fov: 34, drift: 0.05 },
  { t: T.flaw2 - 0.2, pos: Dp(1.4, 0.6, 4.2), look: Dp(0.25, -0.45, -0.45) },
  { t: T.l3 - 0.2, pos: Dp(1.2, 0.5, 3.9), look: Dp(0.25, -0.45, -0.45) },
  { t: T.bends - 0.3, pos: Dp(1.0, 0.2, 3.4), look: Dp(0.35, -0.5, -0.45) },
  { t: T.bends + 0.4, pos: Dp(0.75, -0.2, 2.4), look: Dp(0.38, -0.45, -0.45), drift: 0.05 },
  { t: T.toilet - 0.2, pos: Dp(0.8, -0.1, 2.6), look: Dp(0.38, -0.4, -0.45) },
  { t: T.toilet + 0.5, pos: Dp(1.4, 0.7, 3.8), look: Dp(0.25, -0.1, -0.6) },
  { t: T.l4 - 0.2, pos: Dp(1.4, 0.8, 3.8), look: Dp(0.2, 0.0, -0.6) },
  { t: T.l4 - 0.2 + C, pos: Dp(1.3, 1.2, 3.4), look: Dp(0.1, 0.65, -0.8), fov: 34, drift: 0.05 },
  { t: T.l5 - 0.2, pos: Dp(1.1, 1.3, 3.2), look: Dp(0.05, 0.7, -0.8) },
  { t: T.l5 - 0.2 + C, pos: Dp(0.6, 1.9, 0.9), look: Dp(0.0, 1.2, -1.05), fov: 34, drift: 0.04 },
  { t: T.two + 0.5, pos: Dp(0.55, 1.85, 0.8), look: Dp(0.0, 1.22, -1.05) },
  { t: T.big - 0.1, pos: Dp(0.9, 1.3, 2.6), look: Dp(0.0, 0.85, -1.0) },
  { t: T.l6 - 0.2, pos: Dp(0.9, 1.3, 2.5), look: Dp(0.0, 0.9, -1.0) },
  { t: T.l6 - 0.2 + C, pos: Dp(-0.9, 1.2, 2.3), look: Dp(0.0, 0.9, -1.0), fov: 34, drift: 0.05 },
  { t: T.aus - 0.2, pos: Dp(-0.8, 1.2, 2.2), look: Dp(0.0, 0.9, -1.0) },
  { t: T.aus - 0.2 + C, pos: Gp(0, 0, 11.5), look: Gp(0, 0, 0), fov: 38, drift: 0.04 },
  { t: T.now, pos: Gp(0, 0, 12.5), look: Gp(0, 0, 0), fov: 38 },
  { t: T.so - 0.2, pos: Gp(0, 0, 15), look: Gp(0, 0, 0), fov: 38 },
  { t: T.so - 0.2 + C, pos: Dp(0.35, 1.75, 0.7), look: Dp(0.05, 1.22, -1.05), fov: 34, drift: 0.04 },
  { t: T.end, pos: Dp(0.3, 1.6, 0.6), look: Dp(0.08, 1.25, -1.05), fov: 34 },
]);

const update = (t) => {
  const L = lvl(t), inG = t > T.aus - 0.2 && t < T.so - 0.2, inD = L >= 2 && !inG;
  // ---- L1 stink lines ----
  squig.forEach((s, i) => { const u = ((t - T.flaw1 + 0.4) * 0.6 + i / 3) % 1; const on = L === 1 && t > T.flaw1 - 0.4; s.visible = on; s.material.opacity = on ? Math.sin(u * Math.PI) * 0.9 : 0;
    s.position.copy(HOLE).add(V((i - 1) * 0.25, 0.4 + u * 1.0, 0)); });
  // ---- pipes ----
  const sOn = L >= 3 ? smooth(span(t, T.bends - 0.1, T.bends + 0.4)) : 0;
  straight.visible = L === 2 || (L === 3 && sOn < 0.5); sbend.visible = L >= 3 && sOn >= 0.5; sbend.scale.y = 1;
  pipeM.opacity = L === 3 ? 0.4 + 0.25 * Math.abs(Math.sin((t - T.bends) * 8)) * (1 - span(t, T.bends, T.bends + 0.6)) : 0.4;
  const sealK = L >= 3 ? smooth(span(t, T.water3 - 0.2, T.water3 + 0.6)) : 0; sealM.opacity = sealK * 0.85; seal.visible = sealK > 0.01; seal.scale.setScalar(1);
  // x-ray the bowl in the pipe shots
  const xray = (L === 2 || L === 3) ? 1 : 0; ceramic.opacity = 1 - 0.55 * xray; bowl.userData.seat.material.opacity = 1 - 0.55 * xray; ceramic.depthWrite = !xray;
  // ---- stink: climbs from the sewer; L2 straight out of the bowl, L3 stops at the water ----
  const stOn = L === 2 ? smooth(span(t, T.flaw2 - 0.2, T.sewer)) : L === 3 ? smooth(span(t, T.water3, T.water3 + 0.4)) * (1 - smooth(span(t, T.toilet, T.toilet + 0.5))) : 0;
  stinkM.opacity = stOn * 0.75;
  stink.forEach(m => { m.visible = stOn > 0.01; if (!m.visible) return; const u = ((t * 0.35 + m.userData.o) % 1);
    if (L === 2) { const s = 1 - u; if (u < 0.75) m.position.copy(straightC.getPoint(Math.max(0, 1 - u / 0.75))); else { const k = (u - 0.75) / 0.25; m.position.copy(P(Math.sin(m.userData.o * 20) * 0.15 * k, 0.22 + k * 0.8, 0)).add(V(0, 0, BOWL.z * 0 )); m.position.z = BOWL.z; } }
    else { const sStop = 0.58; m.position.copy(sC.getPoint(1 - u * (1 - sStop))); if (u > 0.85) m.position.x += Math.sin(t * 9 + m.userData.o * 30) * 0.02; }
    m.scale.setScalar(1 + 0.3 * Math.sin(t * 4 + m.userData.o * 9)); });
  // ---- flush water: L2 wash, L4/L5 flushes ----
  const flushes = [[T.wash, T.pipe], [T.flush4, T.flush4 + 1.6], [T.big, T.big + 1.3], [T.small, T.small + 1.0], [T.small2, T.small2 + 1.0]];
  const fl = flushes.find(([a, b]) => t > a && t < b + 0.6); flushM.opacity = fl ? 0.85 * (1 - span(t, fl[1], fl[1] + 0.6)) : 0;
  const curve = L === 2 ? straightC : sC;
  drops.forEach(m => { m.visible = !!fl && flushM.opacity > 0.01; if (!m.visible) return; const u = ((t - fl[0]) * 0.9 + m.userData.o) % 1; m.position.copy(curve.getPoint(u)); });
  // ---- cistern ----
  const cisOn = L >= 4 ? smooth(span(t, T.l4 - 0.2, T.tank)) : 0; cis.visible = cisOn > 0.01; cis.scale.set(1, L >= 6 ? 0.85 : 1, L >= 6 ? 0.7 : 1); cis.position.y = CIS.y + (1 - cisOn) * 0.4;
  cisM.opacity = L >= 4 ? 1 - 0.6 * smooth(span(t, T.tank, T.tank + 0.4)) : 1; cisM.depthWrite = cisM.opacity > 0.9; waterM.opacity = cisOn * smooth(span(t, T.tank, T.tank + 0.4)) * 0.8;
  let lev = 1;
  const drain = (a, to, dur) => { const k = smooth(span(t, a, a + dur)); return k; };
  if (L === 4) lev = 1 - drain(T.flush4, 0, 1.2) + smooth(span(t, T.little - 1.5, T.little));
  if (L === 5) { lev = 1 - drain(T.big, 0, 1.0) + smooth(span(t, T.big + 1.0, T.small - 0.1)); lev -= 0.6 * drain(T.small, 0, 0.7); }
  if (L === 6) lev = inG ? 1 : 1;
  if (t > T.so - 0.2) lev = 1 - 0.4 * drain(T.small2, 0, 0.7);
  water.scale.y = Math.max(0.02, lev); water.visible = waterM.opacity > 0.01;
  halfLine.material.opacity = (L === 6 && !inG) ? smooth(span(t, T.four - 0.3, T.four)) : 0; halfLine.position.y = -0.24 + 0.44 * 0.6; halfLine.visible = halfLine.material.opacity > 0.01;
  const two = L >= 5 || t > T.so - 0.2; btnBig.visible = btnSmall.visible = cisOn > 0.01 && two;
  if (L === 4) { btnBig.visible = cisOn > 0.01; btnBig.position.x = 0; } else btnBig.position.x = -0.06;
  const press = (a) => Math.max(0, 1 - Math.abs(t - a - 0.1) / 0.18) * 0.014;
  btnBig.position.y = 0.27 - press(T.big) - (L === 4 ? press(T.flush4) : 0); btnSmall.position.y = 0.27 - press(T.small) - press(T.small2);
  btnRing.material.opacity = (L === 5 ? smooth(span(t, T.two, T.two + 0.3)) * (1 - span(t, T.big - 0.3, T.big)) : 0) + (t > T.so - 0.2 ? smooth(span(t, T.so, T.so + 0.4)) : 0); btnRing.visible = btnRing.material.opacity > 0.01;
  // ---- globe ----
  GG.visible = inG; const ausK = smooth(span(t, T.aus - 0.1, T.aus + 0.6)); drawGlobe(ausK);
  gSph.rotation.set(-0.44, AUS_ROTY + Math.max(0, t - T.now + 0.3) * 0.35, 0);
  ausPins.forEach(p => { const k = smooth(span(t, T.aus + 0.2 + p.userData.i * 0.12, T.aus + 0.4 + p.userData.i * 0.12)); p.visible = k > 0.01; p.scale.setScalar(Math.max(0.001, k)); });
  pins.forEach(p => { const k = smooth(span(t, T.now + p.userData.i * 0.05, T.now + 0.2 + p.userData.i * 0.05)); p.visible = k > 0.01; p.scale.setScalar(Math.max(0.001, k) * (1 + 0.2 * Math.sin(t * 5 + p.userData.i))); });

  // ---- camera / post ----
  const cs = cam(t); camera.updateMatrixWorld();
  if (inD) aimShadow([D.x, D.y, D.z], 3); else aimShadow([0.5, 0, 0], 8);
  setFocus(cs.dist, inD || inG ? 0 : 0.0012); setVignette(inG ? 0.5 : 0.25); if (post.ao) post.ao.enabled = !inG && L !== 1; if (post.bloom) post.bloom.enabled = !inD;
  // ---- DOM ----
  const lv = LV.filter(([a]) => t >= a - 0.1).pop();
  if (lv) { document.getElementById('lvl').textContent = 'LEVEL ' + lv[1]; const k = easeOut(span(t, lv[0] - 0.1, lv[0] + 0.15));
    const st = document.getElementById('subt'); st.textContent = lv[2]; st.parentElement.style.display = lv[2] ? 'block' : 'none';
    banner.style.opacity = k * (1 - span(t, T.aus - 0.4, T.aus - 0.1)); banner.style.transform = `scale(${0.7 + 0.3 * k})`; }
  const f = FLAWS.find(([a, b]) => t >= a - 0.05 && t < b);
  if (f) { document.getElementById('flawt').textContent = f[2]; const k = easeOut(span(t, f[0] - 0.05, f[0] + 0.15)); flaw.style.opacity = k * (1 - span(t, f[1] - 0.2, f[1])); flaw.style.transform = `scale(${0.8 + 0.2 * k})`; } else flaw.style.opacity = 0;
  const vis = (a, b, k = 0.25) => span(t, a, a + k) * (1 - span(t, b - k, b));
  const W = (x, y, z) => BG.localToWorld(V(x, y, z));
  showLabel('hole', HOLE, [-200, 200], vis(1.4, T.l2 - 0.3));
  showLabel('pipe', W(0, -0.6, BOWL.z), [-260, 120], vis(T.pipe - 0.2, T.flaw2 + 0.4));
  showLabel('gas', W(0, -1.0, BOWL.z), [260, -60], vis(T.sewer - 0.2, T.flaw2 + 0.9 > T.sewer ? T.l3 - 0.3 : T.l3 - 0.3));
  showLabel('cumming', W(0.3, -0.55, BOWL.z), [0, -420], vis(T.cumming - 0.6, T.bends + 0.6));
  showLabel('sbend', W(0.6, -0.15, BOWL.z), [200, -300], vis(T.bends + 0.6, T.water3 - 0.1));
  showLabel('seal', W(0.22, -0.64, BOWL.z), [0, 300], vis(T.water3 + 0.2, T.l4 - 0.4));
  showLabel('cistern', W(0.36, 1.1, -1.08), [220, -240], vis(T.tank - 0.1, T.eleven - 0.1));
  showLabel('l11', W(0.3, 0.8, -1.08), [240, 200], vis(T.eleven - 0.1, T.l5 - 0.4));
  showLabel('caroma', W(0, 1.28, -1.08), [0, 560], vis(T.caroma - 0.2, T.two - 0.2));
  showLabel('two', W(0.02, 1.28, -1.08), [0, 560], vis(T.two - 0.1, T.big - 0.3));
  showLabel('full', W(-0.06, 1.28, -1.08), [-220, 280], vis(T.big - 0.1, T.small - 0.2));
  showLabel('half', W(0.1, 1.28, -1.08), [220, 280], vis(T.small - 0.1, T.l6 - 0.4));
  showLabel('l45', W(-0.3, 1.1, -1.08), [-240, -160], vis(T.four - 0.2, T.aus - 0.4));
  showLabel('l3', W(0.3, 0.98, -1.08), [240, 120], vis(T.three - 0.2, T.aus - 0.4));
  showLabel('aus', G.clone().add(V(0.8, -1.2, 4)), [0, 380], vis(T.aus + 0.2, T.so - 0.3));
  showLabel('world', G.clone().add(V(0, 4, 0)), [0, -260], vis(T.now + 0.4, T.so - 0.3));
};
run(update);
