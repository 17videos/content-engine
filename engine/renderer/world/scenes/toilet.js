// BATCH 2 · 10 (EVOLUTION): How a hole in the ground became the dual-flush toilet.
// L1 backyard hole -> bathroom cutaway diorama: straight pipe (sewer gas climbs back) -> 1775 S-bend water seal
// -> big single-flush cistern -> c.1980 Adelaide two-button cistern -> modern 4.5 L / 3 L -> globe (Australia lit, then the world) -> small button.
import * as THREE from 'three';
import { TL, scene, camera, canvasTex, rnd, mat, label, showLabel, run, cue, span, ease, easeOut, smooth, lerp, usePost, setFocus, setVignette, post, aimShadow } from '../base.js';
import { makeEvo } from '../evo.js';
import { V, box, cyl, rbox, TX, clouds, ground, camPath, gumTree } from '../kit.js';
import { makeSmoke, drift, makeFly, flyUpdate } from '../fx.js';
import { LAND } from '../geo_land.js';
import { sweep, blobGeo } from '../anat.js';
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
// rim of trampled mud, stones and weeds around the hole
{ const rimM = mat({ color: '#5a3f28', roughness: 1 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.07, 10, 40), rimM); rim.rotation.x = -Math.PI / 2; rim.scale.z = 0.35; rim.position.copy(HOLE).add(V(0, 0.01, 0)); rim.receiveShadow = true; scene.add(rim);
  const stoneM = mat({ color: '#8d8a80', roughness: 0.95 });
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + rnd() * 0.3, r = 0.56 + rnd() * 0.12; const st = new THREE.Mesh(blobGeo(0.05 + rnd() * 0.05, 2, 0.25, 2.5, i), stoneM); st.scale.y = 0.55; st.position.copy(HOLE).add(V(Math.cos(a) * r, 0.02, Math.sin(a) * r)); st.castShadow = st.receiveShadow = true; scene.add(st); }
  const weedM = mat({ color: '#5f7a32', roughness: 0.9, side: THREE.DoubleSide });
  for (let i = 0; i < 26; i++) { const a = rnd() * Math.PI * 2, r = 0.7 + rnd() * 0.5; const b = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.18 + rnd() * 0.16, 4), weedM); b.position.copy(HOLE).add(V(Math.cos(a) * r, 0.08, Math.sin(a) * r)); b.rotation.set((rnd() - 0.5) * 0.6, 0, (rnd() - 0.5) * 0.6); scene.add(b); }
  // planks thrown across one side + bucket + lantern on a post
  const plankM = mat({ color: '#7a5a3c', roughness: 0.9 });
  [[-0.15, 0.25], [0.05, 0.1]].forEach(([dz, ry]) => { const pl = box(1.1, 0.04, 0.16, plankM, 0, 0.03, 0, scene); pl.position.copy(HOLE).add(V(-0.05, 0.04, dz - 0.32)); pl.rotation.y = ry; pl.castShadow = pl.receiveShadow = true; });
  const bucketM = mat({ color: '#8f969b', metalness: 0.55, roughness: 0.45, envMapIntensity: 0.6 });
  const bk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.28, 24, 1, true), bucketM); bk.material.side = THREE.DoubleSide; bk.position.copy(HOLE).add(V(-0.85, 0.14, 0.35)); bk.castShadow = true; scene.add(bk);
  const hd = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.006, 6, 24, Math.PI), bucketM); hd.position.copy(bk.position).add(V(0, 0.14, 0)); hd.rotation.y = 0.4; scene.add(hd);
  const post = cyl(0.03, 0.035, 1.5, mat({ color: '#6e4f33', roughness: 0.9 }), HOLE.x - 0.75, 0.75, HOLE.z - 0.55); post.castShadow = true;
  const lan = new THREE.Group(); lan.position.set(HOLE.x - 0.66, 1.18, HOLE.z - 0.55); scene.add(lan);
  const lanM = mat({ color: '#3d4448', metalness: 0.5, roughness: 0.5 });
  cyl(0.06, 0.07, 0.02, lanM, 0, -0.12, 0, lan); cyl(0.03, 0.06, 0.05, lanM, 0, 0.1, 0, lan);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.18, 16), mat({ color: '#ffe2a8', emissive: '#ff9b3a', emissiveIntensity: 0.6, roughness: 0.2 })); lan.add(glass);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.004, 6, 16), lanM); hook.position.y = 0.16; lan.add(hook); }
// rotary clothesline with flapping sheets (behind the hole)
const sheets = [];
{ const CL = V(2.3, 0, -2.6), clM = mat({ color: '#b9bec2', metalness: 0.5, roughness: 0.4, envMapIntensity: 0.5 });
  cyl(0.03, 0.03, 2.2, clM, CL.x, 1.1, CL.z);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.3; const arm = cyl(0.012, 0.012, 1.5, clM, CL.x + Math.cos(a) * 0.72, 2.1, CL.z + Math.sin(a) * 0.72); arm.rotation.set(0, -a, Math.PI / 2 - 0.12); }
  const cols = ['#f4f1e8', '#d9e6ef', '#f0d9d2'];
  for (let k = 0; k < 3; k++) { const a = k * 0.9 - 0.4; const g = new THREE.PlaneGeometry(0.55, 0.75, 12, 12); g.translate(0, -0.375, 0);
    const m = new THREE.Mesh(g, mat({ color: cols[k], roughness: 0.9, side: THREE.DoubleSide })); m.position.set(CL.x + Math.cos(a) * 0.55, 2.12, CL.z + Math.sin(a) * 0.55); m.rotation.y = -a + Math.PI / 2; m.castShadow = true; scene.add(m);
    m.userData.base = g.attributes.position.array.slice(); m.userData.k = k; sheets.push(m); } }
// gas plume out of the hole (soft puffs) + flies
const plume = makeSmoke(90, { colors: ['#a7a43c', '#8c8f34', '#b3a04a', '#7e7a30'] });
const flies = Array.from({ length: 7 }, () => { const f = makeFly(1.6); scene.add(f); return f; });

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
const gas = makeSmoke(110, { colors: ['#7f8a2c', '#6b7428', '#8f8232', '#5e6624'], parent: BG });
const bflies = Array.from({ length: 3 }, () => { const f = makeFly(1.0); BG.add(f); return f; });
// bathroom detail: skirting, window, towel rail + towel, toilet-roll holder, bath mat, vent pipe, soil stones
{ box(3.6, 0.12, 0.03, mat({ color: '#b9c3c8', roughness: 0.3 }), 0, 0.16, -1.225, BG);
  const win = new THREE.Group(); win.position.set(-1.05, 1.75, -1.23); BG.add(win);
  box(0.62, 0.72, 0.04, mat({ color: '#f2f2ee', roughness: 0.4 }), 0, 0, 0, win);
  box(0.54, 0.64, 0.02, mat({ color: '#cfe9ff', emissive: '#bfe3ff', emissiveIntensity: 0.9, roughness: 0.1 }), 0, 0, 0.02, win);
  box(0.54, 0.025, 0.03, mat({ color: '#f2f2ee' }), 0, 0, 0.035, win); box(0.025, 0.64, 0.03, mat({ color: '#f2f2ee' }), 0, 0, 0.035, win);
  box(0.7, 0.04, 0.12, mat({ color: '#f2f2ee', roughness: 0.4 }), 0, -0.38, 0.05, win);
  const chromeM = mat({ color: '#d6dade', metalness: 0.7, roughness: 0.2, envMapIntensity: 0.5 });
  const rail = cyl(0.012, 0.012, 0.62, chromeM, 1.15, 1.25, -1.15, BG); rail.rotation.z = Math.PI / 2;
  [-0.3, 0.3].forEach(dx => cyl(0.012, 0.012, 0.1, chromeM, 1.15 + dx, 1.25, -1.19, BG).rotation.x = Math.PI / 2);
  const tg = new THREE.PlaneGeometry(0.5, 0.7, 10, 14); const tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) { const y = tp.getY(i), x = tp.getX(i); tp.setZ(i, 0.025 * Math.sin(x * 22) * (0.5 - y / 0.7)); }
  tg.computeVertexNormals(); const towel = new THREE.Mesh(tg, mat({ color: '#5aa6a0', roughness: 1, side: THREE.DoubleSide })); towel.position.set(1.15, 0.9, -1.12); BG.add(towel);
  const towT = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 12), towel.material); towT.rotation.z = Math.PI / 2; towT.position.set(1.15, 1.25, -1.15); BG.add(towT);
  const hold = cyl(0.008, 0.008, 0.16, chromeM, -0.62, 0.62, -1.17, BG); hold.rotation.z = Math.PI / 2;
  cyl(0.015, 0.015, 0.06, chromeM, -0.7, 0.62, -1.2, BG).rotation.x = Math.PI / 2;
  const roll = cyl(0.065, 0.065, 0.11, mat({ color: '#fbfbf7', roughness: 0.95 }), -0.62, 0.62, -1.17, BG); roll.rotation.z = Math.PI / 2;
  const sheet = box(0.11, 0.16, 0.004, roll.material, -0.62, 0.52, -1.105, BG);
  const matG = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.015, 40), mat({ color: '#7d8fb3', roughness: 1 })); matG.scale.z = 0.55; matG.position.set(0, 0.108, 0.3); BG.add(matG);
  const vent = cyl(0.045, 0.045, 3.6, mat({ color: '#c3ccd2', roughness: 0.4 }), 1.55, 0.2, -1.12, BG);
  const soilStM = mat({ color: '#6e5640', roughness: 1 });
  for (let i = 0; i < 40; i++) { const st = new THREE.Mesh(blobGeo(0.03 + rnd() * 0.06, 2, 0.3, 2.5, i + 40), i % 3 ? soilStM : mat({ color: '#8b8579', roughness: 0.9 }));
    st.scale.y = 0.6; st.position.set(-1.75 + rnd() * 3.5, -0.15 - rnd() * 1.5, -0.55); BG.add(st); }
  box(3.6, 0.05, 0.01, mat({ color: '#5c4430', roughness: 1 }), 0, -0.55, -0.555, BG);
  [-1.2, -0.4, 0.4, 1.2].forEach(x => { const j = cyl(0.15, 0.15, 0.08, mat({ color: '#6c7880', roughness: 0.5 }), x, -1.45, -0.6, BG); j.rotation.z = Math.PI / 2; }); }
// flowing water: streaked translucent column inside the pipe (head/tail revealed), swirl in the bowl, sheet down the bowl wall
const streakT = canvasTex(512, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2f8fd8'); g.addColorStop(0.5, '#6cc4f4'); g.addColorStop(1, '#2f8fd8'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { const x = rnd() * w, y = rnd() * h, l = 20 + rnd() * 90; c.strokeStyle = `rgba(255,255,255,${0.25 + rnd() * 0.55})`; c.lineWidth = 1 + rnd() * 3; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + l * 0.3, y + (rnd() - 0.5) * 6, x + l * 0.7, y + (rnd() - 0.5) * 6, x + l, y); c.stroke(); }
  for (let i = 0; i < 120; i++) { c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.arc(rnd() * w, rnd() * h, 1 + rnd() * 2.5, 0, 7); c.fill(); } }, [5, 1]);
const flowM = new THREE.MeshStandardMaterial({ map: streakT, transparent: true, opacity: 0, roughness: 0.05, emissive: '#1a6fae', emissiveIntensity: 0.35, depthWrite: false, side: THREE.DoubleSide });
const flowTubes = [[straightC, 80], [sC, 180]].map(([c, n]) => { const m = new THREE.Mesh(new THREE.TubeGeometry(c, n, 0.056, 16), flowM); m.userData.n = n; m.renderOrder = 2; BG.add(m); return m; });
const sheetT = canvasTex(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); for (let i = 0; i < 160; i++) { const x = rnd() * w, y = rnd() * h, l = 30 + rnd() * 90; c.strokeStyle = `rgba(255,255,255,${0.3 + rnd() * 0.6})`; c.lineWidth = 1 + rnd() * 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rnd() - 0.5) * 8, y + l); c.stroke(); }
  c.fillStyle = 'rgba(90,170,230,0.35)'; c.fillRect(0, 0, w, h); }, [6, 1]);
const sheetM = new THREE.MeshStandardMaterial({ map: sheetT, transparent: true, opacity: 0, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide });
const swirlT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#5db8ec'; c.fillRect(0, 0, w, h); c.translate(128, 128);
  for (let k = 0; k < 5; k++) { c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 5; c.beginPath(); for (let a = 0; a < 7; a += 0.05) { const r = 120 - a * 16; c.lineTo(Math.cos(a + k * 1.25) * r, Math.sin(a + k * 1.25) * r); } c.stroke(); } });
const swirlM = new THREE.MeshStandardMaterial({ map: swirlT, roughness: 0.08, transparent: true, opacity: 0, depthWrite: false });
const swirl = new THREE.Mesh(new THREE.CircleGeometry(0.135, 40), swirlM); swirl.rotation.x = -Math.PI / 2; swirl.position.y = 0.245; swirl.scale.y = 1.25; swirl.renderOrder = 3; bowl.add(swirl);
const sheet = (() => { const pr = [[0.06, 0.15], [0.11, 0.255], [0.19, 0.37], [0.235, 0.395]].map(([r, y]) => new THREE.Vector2(r, y)); const m = new THREE.Mesh(new THREE.LatheGeometry(pr, 48), sheetM); m.scale.set(0.97, 1, 1.25 * 0.97); m.renderOrder = 3; bowl.add(m); return m; })();
// cistern: shell (ghosted in x-ray), water block inside, flush pipe to the bowl, buttons
const CIS = V(0, 1.0, -1.08);
const cis = new THREE.Group(); cis.position.copy(CIS); BG.add(cis);
const cisM = new THREE.MeshStandardMaterial({ color: '#fbfbf9', roughness: 0.2, transparent: true, opacity: 1 });
const shell = rbox(0.72, 0.52, 0.3, 0.04, cisM, 0, 0, 0, cis);
const waterM = new THREE.MeshStandardMaterial({ color: '#3aa0e0', roughness: 0.1, transparent: true, opacity: 0, emissive: '#1a6fae', emissiveIntensity: 0.35, depthWrite: false });
const water = box(0.64, 0.44, 0.22, waterM, 0, 0, 0, cis); water.geometry.translate(0, 0.22, 0); water.position.y = -0.24;
const halfLine = box(0.68, 0.006, 0.26, new THREE.MeshBasicMaterial({ color: '#FFA51F', transparent: true, opacity: 0, toneMapped: false }), 0, -0.02, 0, cis);
const feed = cyl(0.04, 0.04, 0.55, mat({ color: '#e9ecee', roughness: 0.3, transparent: true, opacity: 0.45, depthWrite: false }), 0, -0.52, 0.1, cis);
const feedW = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 16, 1, true), sheetM.clone()); feedW.material.map = streakT.clone(); feedW.material.map.repeat.set(2, 1); feedW.material.map.rotation = Math.PI / 2; feedW.position.set(0, -0.52, 0.1); feedW.renderOrder = 3; cis.add(feedW);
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
const inPoly = (poly, [x, y]) => { let ins = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins; } return ins; };
const AUSI = LAND.map((p, i) => (inPoly(p, [134, -25]) || inPoly(p, [146.6, -42]) ? i : -1)).filter(i => i >= 0);
function drawGlobe(ausK) { const c = gC.getContext('2d'), w = 2048, h = 1024; c.fillStyle = '#163552'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(120,170,220,0.22)'; c.lineWidth = 3;
  for (let i = 1; i < 12; i++) { c.beginPath(); c.moveTo(0, i * h / 12); c.lineTo(w, i * h / 12); c.stroke(); } for (let i = 0; i < 24; i++) { c.beginPath(); c.moveTo(i * w / 24, 0); c.lineTo(i * w / 24, h); c.stroke(); }
  const X = (lo) => (lo + 180) / 360 * w, Y = (la) => (90 - la) / 180 * h;
  const path = (poly) => { c.beginPath(); poly.forEach(([lo, la], i) => i ? c.lineTo(X(lo), Y(la)) : c.moveTo(X(lo), Y(la))); c.closePath(); };
  c.fillStyle = '#3d6b5a'; c.strokeStyle = 'rgba(190,230,210,0.5)'; c.lineWidth = 2;
  LAND.forEach((poly, i) => { if (AUSI.includes(i)) return; path(poly); c.fill(); c.stroke(); });
  const o = new THREE.Color('#3d6b5a').lerp(new THREE.Color('#FFA51F'), ausK);
  c.fillStyle = '#' + o.getHexString(); c.strokeStyle = `rgba(255,236,190,${0.4 + 0.6 * ausK})`; c.lineWidth = 3;
  AUSI.forEach(i => { path(LAND[i]); c.fill(); c.stroke(); }); gTex.needsUpdate = true; }
let globeK = -1; const drawGlobeQ = (k) => { const q = Math.round(k * 20) / 20; if (q !== globeK) { globeK = q; drawGlobe(q); } };
const gSph = new THREE.Mesh(new THREE.SphereGeometry(4, 64, 32), mat({ map: gTex, roughness: 0.6, emissive: '#ffffff', emissiveMap: gTex, emissiveIntensity: 0.35 })); GG.add(gSph);
const CITIES = [[51.5, -0.1], [48.9, 2.3], [52.5, 13.4], [40.4, -3.7], [41.9, 12.5], [40.7, -74], [34, -118.2], [43.7, -79.4], [19.4, -99.1], [-23.5, -46.6], [-34.6, -58.4], [35.7, 139.7], [37.6, 127], [31.2, 121.5], [22.3, 114.2], [1.3, 103.8], [13.7, 100.5], [28.6, 77.2], [25.2, 55.3], [30, 31.2], [-26.2, 28], [6.5, 3.4], [-1.3, 36.8], [55.8, 37.6], [59.3, 18.1], [-36.8, 174.8], [-41.3, 174.8], [14.6, 121], [-6.2, 106.8], [21, 105.8]];
const AUSC = [[-33.9, 151.2], [-37.8, 145], [-27.5, 153], [-31.9, 115.9], [-34.9, 138.6], [-35.3, 149.1], [-42.9, 147.3], [-12.5, 130.8]];
const pinM = new THREE.MeshBasicMaterial({ color: '#7dff9a', toneMapped: false }), ausPinM = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
const llToV = (la, lo, r) => { const phi = (90 - la) * Math.PI / 180, th = (lo + 180) * Math.PI / 180; return V(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th)); };
const pins = CITIES.map(([la, lo], i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), pinM); m.position.copy(llToV(la, lo, 4.02)); gSph.add(m); m.userData.i = i; return m; });
const ausPins = AUSC.map(([la, lo], i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), ausPinM); m.position.copy(llToV(la, lo, 4.03)); gSph.add(m); m.userData.i = i; return m; });
const AUS_DIR = llToV(-26, 134, 1); const AUS_ROTY = Math.atan2(-AUS_DIR.x, AUS_DIR.z);

label('gas', 'Sewer gas'); label('cumming', 'Alexander Cumming'); label('seal', 'Water seal');
label('cistern', 'Cistern'); label('caroma', 'Caroma · Bruce Thompson'); label('full', 'Full flush'); label('half', 'Half flush');


// ---------------- timing ----------------
const T = { l1: 0.3, flaw1: cue('stank', 0, 3.8), l2: cue('so', 0, 4.4), wash: cue('washed', 0, 5.1), pipe: cue('pipe', 0, 6.8), flaw2: cue('but', 0, 7.2), sewer: cue('sewer', 0, 8.3), back: cue('back', 0, 9.1),
  l3: cue('in', 1, 10.0), cumming: cue('cumming', 0, 13.2), bends: cue('bent', 0, 13.7), water3: cue('water', 1, 15.6), seals: cue('seals', 0, 16.9), toilet: cue('toilet', 1, 18.9),
  l4: cue('then', 0, 20.1), tank: cue('tank', 0, 21.0), flush4: cue('flush', 0, 21.7), eleven: cue('eleven', 0, 22.4), every: cue('every', 0, 23.5), little: cue('time', 0, 24.1),
  l5: cue('so', 1, 25.1), caroma: cue('caroma', 0, 27.2), two: cue('two', 0, 30.1), big: cue('big', 1, 31.4), small: cue('small', 0, 33.0), half: cue('half', 0, 33.8),
  l6: cue("today's", 0, 34.4), four: cue('four', 0, 35.8), three: cue('three', 0, 37.6), aus: cue('australian', 0, 38.4), now: cue('now', 0, 40.6), so: cue('so', 2, 42.6), small2: cue('small', 1, 43.9), end: TL.duration };
const BW = (x, y, z) => { BG.updateMatrixWorld(); return BG.localToWorld(V(x, y, z)); };
const evo = makeEvo({
  eras: [[T.l3, T.l4 - 0.2, '1775'], [T.l5, T.l6 - 0.2, 'c. 1980 · ADELAIDE'], [T.l6, T.aus - 0.2, 'TODAY']],
  keys: [[T.l1 + 0.4, T.l2 - 0.2, 'HOLE', () => HOLE.clone().add(V(0, 0.9, 0))], [T.pipe - 0.3, T.l3 - 0.2, 'PIPE', () => BW(0.5, -0.5, BOWL.z)],
    [T.bends + 0.2, T.l4 - 0.2, 'S-BEND', () => BW(0.4, 0.05, BOWL.z)], [T.eleven, T.l5 - 0.2, '11 LITRES', () => BW(0, 1.5, -1.08)],
    [T.two, T.l6 - 0.2, 'TWO BUTTONS', () => BW(0.02, 1.45, -1.08)], [T.four - 0.2, T.aus - 0.2, '4.5 L / 3 L', () => BW(0, 1.45, -1.08)],
    [T.aus + 0.4, T.so - 0.2, 'AUSSIE', () => G.clone().add(V(0, 4.9, 0))]],
  fades: [T.l2 - 0.2, T.aus - 0.2, T.so - 0.2] });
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
  { t: T.l4 + 0.7, pos: Dp(1.3, 1.2, 3.4), look: Dp(0.1, 0.65, -0.8), fov: 34, drift: 0.05 },
  { t: T.l5 - 0.2, pos: Dp(1.1, 1.3, 3.2), look: Dp(0.05, 0.7, -0.8) },
  { t: T.l5 + 0.7, pos: Dp(0.6, 1.9, 0.9), look: Dp(0.0, 1.2, -1.05), fov: 34, drift: 0.04 },
  { t: T.two + 0.5, pos: Dp(0.55, 1.85, 0.8), look: Dp(0.0, 1.22, -1.05) },
  { t: T.big - 0.1, pos: Dp(0.9, 1.3, 2.6), look: Dp(0.0, 0.85, -1.0) },
  { t: T.l6 - 0.2, pos: Dp(0.9, 1.3, 2.5), look: Dp(0.0, 0.9, -1.0) },
  { t: T.l6 + 0.7, pos: Dp(-0.9, 1.2, 2.3), look: Dp(0.0, 0.9, -1.0), fov: 34, drift: 0.05 },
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
  { const on = L === 1 ? 0.3 + 0.7 * smooth(span(t, T.flaw1 - 0.8, T.flaw1)) : 0;
    for (let i = 0; i < plume.n; i++) { if (!on) { plume.hide(i); continue; } const u = (t * 0.2 + i / plume.n + 0.37 * (i % 3)) % 1;
      const p = HOLE.clone().add(V(u * 0.35, 0.05 + u * 1.25, -u * 0.1)).add(drift(i, u, t, 0.1 + 0.4 * u));
      plume.set(i, p, 0.3 + 0.75 * u, on * 0.8 * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 1.3 * Math.min(1, u * 6), i * 1.3 + t * (0.25 + (i % 5) * 0.05)); }
    plume.commit();
    flies.forEach((f, i) => { f.visible = L === 1; if (f.visible) flyUpdate(f, t + i * 3.1, HOLE.clone().add(V(0.05, 0.55, 0)), 0.6, 0.28, 0.45, i); });
    if (L === 1) sheets.forEach(m => { const a = m.geometry.attributes.position, b = m.userData.base, k = m.userData.k;
      for (let i = 0; i < a.count; i++) { const x = b[i * 3], y = b[i * 3 + 1]; a.setZ(i, (-y / 0.75) * (0.09 * Math.sin(x * 7 + t * 3.2 + k * 2 - y * 4) + 0.12)); }
      a.needsUpdate = true; m.geometry.computeVertexNormals(); }); }
  // ---- pipes ----
  const sOn = L >= 3 ? smooth(span(t, T.bends - 0.1, T.bends + 0.4)) : 0;
  straight.visible = L === 2 || (L === 3 && sOn < 0.5); sbend.visible = L >= 3 && sOn >= 0.5; sbend.scale.y = 1;
  pipeM.opacity = L === 3 ? 0.4 + 0.25 * Math.abs(Math.sin((t - T.bends) * 8)) * (1 - span(t, T.bends, T.bends + 0.6)) : 0.4;
  const sealK = L >= 3 ? smooth(span(t, T.water3 - 0.2, T.water3 + 0.6)) : 0; sealM.opacity = sealK * 0.85; seal.visible = sealK > 0.01; seal.scale.setScalar(1);
  // x-ray the bowl in the pipe shots
  const xray = (L === 2 || L === 3) ? 1 : 0; ceramic.opacity = 1 - 0.55 * xray; bowl.userData.seat.material.opacity = 1 - 0.55 * xray; ceramic.depthWrite = !xray;
  // ---- stink: climbs from the sewer; L2 straight out of the bowl, L3 stops at the water ----
  const stOn = L === 2 ? smooth(span(t, T.flaw2 - 0.2, T.sewer)) : L === 3 ? smooth(span(t, T.water3, T.water3 + 0.4)) * (1 - smooth(span(t, T.toilet, T.toilet + 0.5))) : 0;
  for (let i = 0; i < gas.n; i++) { if (stOn < 0.01) { gas.hide(i); continue; } const u = (t * 0.28 + i / gas.n + 0.31 * (i % 4)) % 1; const j = drift(i, u, t, 0.035); let p, sz, a;
    if (L === 2) { if (u < 0.5) { p = straightC.getPoint(1 - u / 0.5).add(V(j.x, 0, j.z)); sz = 0.2 + 0.03 * Math.sin(i); a = 0.95; }
      else { const k = (u - 0.5) / 0.5; p = P(0, 0.3 + k * 1.0, 0.05).add(drift(i + 50, k, t, 0.06 + 0.4 * k)); sz = 0.16 + 0.45 * k; a = 0.9 * (1 - k) ** 0.7; } }
    else { const sStop = 0.58, v = 1 - (1 - u) ** 2.2; p = sC.getPoint(1 - v * (1 - sStop)).add(V(j.x, 0, j.z)); sz = 0.19 + 0.06 * v; a = 0.95 * Math.min(1, u * 5) * (1 - 0.25 * v); if (u > 0.8) p.x += Math.sin(t * 9 + i * 3) * 0.012; }
    gas.set(i, p, sz, a * stOn, i * 0.9 + t * 0.4); }
  gas.commit();
  bflies.forEach((f, i) => { f.visible = L === 2 && t > T.sewer - 0.3; if (f.visible) flyUpdate(f, t + i * 2.3, P(0, 0.85, 0), 0.32, 0.18, 0.25, i + 3); });
  // ---- flush water: L2 wash, L4/L5 flushes ----
  const flushes = [[T.wash, T.pipe], [T.flush4, T.flush4 + 1.6], [T.big, T.big + 1.3], [T.small, T.small + 1.0], [T.small2, T.small2 + 1.0]];
  const fl = flushes.find(([a, b]) => t > a && t < b + 0.8);
  const fk = fl ? span(t, fl[0], fl[1] + 0.8) : 0, fOn = fl ? smooth(span(t, fl[0], fl[0] + 0.15)) * (1 - smooth(span(t, fl[1] + 0.2, fl[1] + 0.8))) : 0;
  flowM.opacity = 0.82 * fOn; streakT.offset.x = -t * 2.4;
  flowTubes.forEach((m, i) => { const mine = (L === 2 ? 0 : 1) === i; m.visible = mine && fOn > 0.01; if (!m.visible) return; const n = m.userData.n, rs = 16 * 6;
    const head = Math.floor(n * smooth(Math.min(1, fk * 2.2))), tail = Math.floor(n * smooth(Math.max(0, (fk - 0.55) * 2.2)));
    m.geometry.setDrawRange(tail * rs, Math.max(0, head - tail) * rs); });
  sheetM.opacity = 0.9 * fOn * (1 - smooth(span(fk, 0.5, 0.8))); sheet.visible = sheetM.opacity > 0.01; sheetT.offset.y = t * 2.2;
  swirlM.opacity = 0.9 * fOn; swirl.visible = swirlM.opacity > 0.01; swirl.rotation.z = -t * 5;
  bowlWater.position.y = 0.24 - 0.07 * Math.sin(Math.PI * Math.min(1, fk * 1.3)) * (fl ? 1 : 0); swirl.position.y = bowlWater.position.y + 0.004;
  feedW.material.opacity = (L >= 4 || t > T.so - 0.2) && fl ? 0.85 * fOn * (1 - smooth(span(fk, 0.45, 0.7))) : 0; feedW.visible = feedW.material.opacity > 0.01; feedW.material.map.offset.x = t * 3;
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
  halfLine.material.opacity = (L === 6 && !inG && t < T.aus) ? smooth(span(t, T.four - 0.3, T.four)) : 0; halfLine.position.y = -0.24 + 0.44 * 0.6; halfLine.visible = halfLine.material.opacity > 0.01;
  const two = L >= 5 || t > T.so - 0.2; btnBig.visible = btnSmall.visible = cisOn > 0.01 && two;
  if (L === 4) { btnBig.visible = cisOn > 0.01; btnBig.position.x = 0; } else btnBig.position.x = -0.06;
  const press = (a) => Math.max(0, 1 - Math.abs(t - a - 0.1) / 0.18) * 0.014;
  btnBig.position.y = 0.27 - press(T.big) - (L === 4 ? press(T.flush4) : 0); btnSmall.position.y = 0.27 - press(T.small) - press(T.small2);
  btnRing.material.opacity = (L === 5 ? smooth(span(t, T.two, T.two + 0.3)) * (1 - span(t, T.big - 0.3, T.big)) : 0) + (t > T.so - 0.2 ? smooth(span(t, T.so, T.so + 0.4)) : 0); btnRing.visible = btnRing.material.opacity > 0.01;
  // ---- globe ----
  GG.visible = inG; const ausK = smooth(span(t, T.aus - 0.1, T.aus + 0.6)); if (inG) drawGlobeQ(ausK);
  gSph.rotation.set(-0.44, AUS_ROTY + Math.max(0, t - T.now + 0.3) * 0.35, 0);
  ausPins.forEach(p => { const k = smooth(span(t, T.aus + 0.2 + p.userData.i * 0.12, T.aus + 0.4 + p.userData.i * 0.12)); p.visible = k > 0.01; p.scale.setScalar(Math.max(0.001, k)); });
  pins.forEach(p => { const k = smooth(span(t, T.now + p.userData.i * 0.05, T.now + 0.2 + p.userData.i * 0.05)); p.visible = k > 0.01; p.scale.setScalar(Math.max(0.001, k) * (1 + 0.2 * Math.sin(t * 5 + p.userData.i))); });

  // ---- camera / post ----
  const cs = cam(t); camera.updateMatrixWorld();
  if (inD) aimShadow([D.x, D.y, D.z], 3); else aimShadow([0.5, 0, 0], 8);
  setFocus(cs.dist, inD || inG ? 0 : 0.0012); setVignette(inG ? 0.5 : 0.25); if (post.ao) post.ao.enabled = !inG && L !== 1; if (post.bloom) post.bloom.enabled = !inD;
  evo(t);
  const vis = (a, b, k = 0.25) => span(t, a, a + k) * (1 - span(t, b - k, b));
  const W = (x, y, z) => BG.localToWorld(V(x, y, z));
  showLabel('gas', W(0, -1.0, BOWL.z), [260, -60], vis(T.sewer - 0.2, T.flaw2 + 0.9 > T.sewer ? T.l3 - 0.3 : T.l3 - 0.3));
  showLabel('cumming', W(0.3, -0.55, BOWL.z), [0, -420], vis(T.cumming - 0.6, T.bends + 0.6));
  showLabel('seal', W(0.22, -0.64, BOWL.z), [0, 300], vis(T.water3 + 0.2, T.l4 - 0.4));
  showLabel('cistern', W(0.36, 1.1, -1.08), [220, -240], vis(T.tank - 0.1, T.eleven - 0.1));
  showLabel('caroma', W(0, 1.28, -1.08), [0, 560], vis(T.caroma - 0.2, T.two - 0.2));
  showLabel('full', W(-0.06, 1.28, -1.08), [-220, 280], vis(T.big - 0.1, T.small - 0.2));
  showLabel('half', W(0.1, 1.28, -1.08), [220, 280], vis(T.small - 0.1, T.l6 - 0.4));
};
run(update);
