// FULL VIDEO 3: How your phone's GPS finds you (world style). Two sets: a street (metres) and orbit (1 unit = 1000 km).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TL, scene, camera, canvasTex, rnd, mat, label, showLabel, run, cue, span, ease, easeOut, smooth, lerp, ORANGE } from '../base.js';
import { V, box, cyl, TX, bush, tree, clouds, camPath } from '../kit.js';

const street = new THREE.Group(), space = new THREE.Group(); scene.add(street, space);
const skyDome = scene.children.find(o => o.isMesh && o.geometry?.type === 'SphereGeometry');
const wrap = document.getElementById('wrap');
const flash = document.createElement('div'); Object.assign(flash.style, { position: 'absolute', inset: '0', background: '#fff', opacity: 0, pointerEvents: 'none' }); wrap.insertBefore(flash, document.getElementById('lines'));

// ======================= STREET =======================
const roadM = mat({ map: TX.asphalt([2, 60]), roughness: 0.95 });
{ const g = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), mat({ map: TX.grass(), roughness: 1 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; street.add(g); }
const road = new THREE.Mesh(new THREE.PlaneGeometry(8, 400), roadM); road.rotation.x = -Math.PI / 2; road.position.y = 0.01; road.receiveShadow = true; street.add(road);
const dashT = canvasTex(64, 512, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(w * 0.35, 0, w * 0.3, h * 0.45); }, [1, 60]);
const dashes = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 400), new THREE.MeshStandardMaterial({ map: dashT, transparent: true, roughness: 0.8 })); dashes.rotation.x = -Math.PI / 2; dashes.position.y = 0.02; street.add(dashes);
const footM = mat({ map: TX.concrete([1, 80], 1), roughness: 0.9 });
for (const s of [-1, 1]) box(2, 0.12, 400, footM, s * 5, 0.06, 0, street);
const scroll = new THREE.Group(); street.add(scroll);   // roadside houses/trees, scrolled past the car
const houseCols = ['#e9e1cf', '#d9e4e6', '#efe3d8', '#e4e8d9'], roofM = mat({ map: TX.tiles([3, 2]), roughness: 0.8 });
for (let i = 0; i < 16; i++) for (const s of [-1, 1]) {
  const z = -i * 14 + (s > 0 ? 7 : 0), x = s * 11;
  box(7, 3, 8, mat({ color: houseCols[(i + (s > 0)) % 4], roughness: 0.85 }), x, 1.5, z, scroll);
  const r = new THREE.Mesh(new THREE.ConeGeometry(6.2, 2.2, 4), roofM); r.rotation.y = Math.PI / 4; r.position.set(x, 4.1, z); r.scale.set(1, 1, 1.25); r.castShadow = true; scroll.add(r);
  const t = new THREE.Group(); t.position.set(s * 6.6, 0, z - 4); scroll.add(t);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 2.6, 8), mat({ color: '#cfc6b6' })); tr.position.y = 1.3; t.add(tr);
  bush(0, 3.0, 0, 1.1, 7, t, true);
}
clouds([[-40, 34, 60], [25, 48, 75], [70, 26, 55], [-80, 55, 70], [0, 70, 60]], -150).removeFromParent();
{ const cg = clouds([[-40, 34, 60], [25, 48, 75], [70, 26, 55], [-80, 55, 70], [0, 70, 60]], -150); cg.removeFromParent(); street.add(cg); }
// the car: body (seen from outside), dashboard + phone (seen from inside)
const car = new THREE.Group(); car.position.set(1.8, 0, 0); street.add(car);
const paint = mat({ color: '#2d6cc0', roughness: 0.25, metalness: 0.35 });
const carBody = new THREE.Group(); car.add(carBody);
{ const b = new THREE.Mesh(new RoundedBoxGeometry(1.8, 0.75, 3.9, 6, 0.18), paint); b.position.y = 0.62; carBody.add(b);
  const cab = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.6, 2.2, 6, 0.22), mat({ color: '#1b2630', roughness: 0.05, metalness: 0.8 })); cab.position.set(0, 1.22, 0.15); carBody.add(cab);
  for (const [x, z] of [[0.82, -1.25], [0.82, 1.3], [-0.82, -1.25], [-0.82, 1.3]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 24), mat({ color: '#1d1f22' })); w.rotation.z = Math.PI / 2; w.position.set(x, 0.33, z); carBody.add(w); }
  carBody.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
const cabin = new THREE.Group(); car.add(cabin);
{ const dash = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.28, 0.6, 5, 0.1), mat({ color: '#2a2c30', roughness: 0.8 })); dash.position.set(0, 0.95, -0.55); cabin.add(dash);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.08), mat({ color: '#2a2c30', roughness: 0.7 })); p.position.set(s * 0.8, 1.45, -0.95); p.rotation.x = -0.45; cabin.add(p); }
  const roofIn = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.06, 1.4), mat({ color: '#3a3c40', roughness: 0.9 })); roofIn.position.set(0, 1.85, -0.2); cabin.add(roofIn); }
// phone on a mount, with a live map
const mapCanvas = document.createElement('canvas'); mapCanvas.width = 540; mapCanvas.height = 1080;
const base = document.createElement('canvas'); base.width = 1400; base.height = 1400;
{ const c = base.getContext('2d'); c.fillStyle = '#f2efe9'; c.fillRect(0, 0, 1400, 1400);
  c.fillStyle = '#cde8c4'; c.fillRect(820, 180, 300, 260); c.fillStyle = '#a9d3f5'; c.beginPath(); c.ellipse(260, 1080, 260, 160, 0.3, 0, 7); c.fill();
  c.strokeStyle = '#ffffff'; c.lineCap = 'round';
  for (let i = 0; i < 9; i++) { c.lineWidth = i % 3 ? 22 : 34; c.beginPath(); c.moveTo(0, 80 + i * 160); c.lineTo(1400, 80 + i * 160 + (i % 2 ? 30 : -20)); c.stroke(); }
  for (let i = 0; i < 9; i++) { c.lineWidth = i === 4 ? 46 : 22; c.beginPath(); c.moveTo(70 + i * 160, 0); c.lineTo(70 + i * 160 + 40, 1400); c.stroke(); }
  c.strokeStyle = '#ffd36b'; c.lineWidth = 30; c.beginPath(); c.moveTo(730, 0); c.lineTo(770, 1400); c.stroke(); }
const mapTex = new THREE.CanvasTexture(mapCanvas); mapTex.colorSpace = THREE.SRGBColorSpace;
let mapDrift = 0, mapT = 0;
function drawMap() {
  const c = mapCanvas.getContext('2d'), W2 = 540, H2 = 1080;
  const scrollY = (mapT * 40) % 160;
  c.drawImage(base, 750 - W2 / 2 + 20 - 0, 700 - H2 / 2 - 160 + scrollY, W2, H2, 0, 0, W2, H2);
  // route line and the blue dot (drifts off the road when the clocks are wrong)
  c.strokeStyle = 'rgba(40,120,255,0.55)'; c.lineWidth = 26; c.beginPath(); c.moveTo(W2 / 2 + 2, H2); c.lineTo(W2 / 2 - 6, 0); c.stroke();
  const dx = mapDrift * 330, dy = -mapDrift * 260;
  if (mapDrift > 0.01) { c.setLineDash([16, 14]); c.strokeStyle = '#e8412c'; c.lineWidth = 8; c.beginPath(); c.moveTo(W2 / 2, H2 * 0.62); c.lineTo(W2 / 2 + dx, H2 * 0.62 + dy); c.stroke(); c.setLineDash([]); }
  const px = W2 / 2 + dx, py = H2 * 0.62 + dy, pulse = 1 + 0.25 * Math.sin(mapT * 6);
  c.fillStyle = 'rgba(40,120,255,0.18)'; c.beginPath(); c.arc(px, py, 70 * pulse, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(px, py, 30, 0, 7); c.fill(); c.fillStyle = '#2878ff'; c.beginPath(); c.arc(px, py, 22, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.92)'; c.fillRect(0, 0, W2, 120); c.fillStyle = '#20262c'; c.font = '800 46px Montserrat, sans-serif'; c.fillText('↑  200 m  ·  Main Rd', 30, 78);
  mapTex.needsUpdate = true;
}
const phone = new THREE.Group(); phone.position.set(0.12, 1.2, -0.72); phone.rotation.x = -0.15; cabin.add(phone);
{ const b = new THREE.Mesh(new RoundedBoxGeometry(0.085, 0.17, 0.01, 4, 0.008), mat({ color: '#111317', roughness: 0.3, metalness: 0.4 })); phone.add(b);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(0.077, 0.158), new THREE.MeshBasicMaterial({ map: mapTex, toneMapped: false })); s.position.z = 0.0052; phone.add(s);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 10), mat({ color: '#222' })); arm.position.set(0, -0.12, -0.02); phone.add(arm); }

// ======================= SPACE =======================
const ER = 6.371, OR = 26.56;   // Earth radius / GPS orbit radius (thousands of km)
const ll2v = (lat, lon, r) => { const th = (90 - lat) * Math.PI / 180, ph = (lon + 180) * Math.PI / 180; return V(-r * Math.cos(ph) * Math.sin(th), r * Math.cos(th), r * Math.sin(ph) * Math.sin(th)); };
const geo = await (await fetch('/renderer/world/data/ne_110m_land.geojson')).json();
const earthTex = canvasTex(2048, 1024, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2f6fb5'); g.addColorStop(0.5, '#1d5ea8'); g.addColorStop(1, '#2f6fb5'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const P = ([lon, lat]) => [(lon + 180) / 360 * w, (90 - lat) / 180 * h];
  for (const f of geo.features) { const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    for (const poly of polys) { c.beginPath(); for (const ring of poly) ring.forEach((pt, i) => { const [x, y] = P(pt); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath();
      c.fillStyle = '#6a9a4c'; c.fill('evenodd'); c.strokeStyle = 'rgba(30,60,20,0.35)'; c.lineWidth = 2; c.stroke(); } }
  // dry interiors + ice caps
  c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(196,170,110,0.55)'; c.fillRect(0, h * 0.28, w, h * 0.12); c.fillRect(0, h * 0.6, w, h * 0.1);
  c.globalCompositeOperation = 'source-over'; c.fillStyle = '#f4f8fb'; c.fillRect(0, 0, w, h * 0.06); c.fillRect(0, h * 0.89, w, h * 0.11);
});
const earth = new THREE.Mesh(new THREE.SphereGeometry(ER, 96, 64), mat({ map: earthTex, roughness: 0.75, metalness: 0 })); space.add(earth);
const cloudTex = canvasTex(1024, 512, (c, w, h) => { for (let i = 0; i < 700; i++) { const x = rnd() * w, y = h * (0.12 + rnd() * 0.76), r = 4 + rnd() * 14;
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); } });
const cloudSph = new THREE.Mesh(new THREE.SphereGeometry(ER * 1.012, 64, 48), mat({ map: cloudTex, transparent: true, depthWrite: false, roughness: 1 })); space.add(cloudSph);
const atmo = new THREE.Mesh(new THREE.SphereGeometry(ER * 1.08, 64, 48), new THREE.ShaderMaterial({ transparent: true, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec3 n; varying vec3 p; void main(){ n = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); p = mv.xyz; gl_Position = projectionMatrix*mv; }',
  fragmentShader: 'varying vec3 n; varying vec3 p; void main(){ float f = pow(1.0 - abs(dot(normalize(-p), n)), 2.2); gl_FragColor = vec4(0.35,0.65,1.0,1.0)*f*1.4; }' })); space.add(atmo);
// stars
{ const pts = []; for (let i = 0; i < 2500; i++) { const v = V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(400); pts.push(v.x, v.y, v.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  space.add(new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 1.3, sizeAttenuation: false, toneMapped: false }))); }
const spaceSun = new THREE.DirectionalLight('#ffffff', 3.2); spaceSun.position.set(30, 12, 40); space.add(spaceSun); space.add(new THREE.AmbientLight('#8fa6c8', 0.35));
// satellites: 6 planes x 4, inclined 55 degrees
const satM = { bus: mat({ color: '#d9a740', roughness: 0.35, metalness: 0.9 }), panel: mat({ color: '#1d3f7a', roughness: 0.25, metalness: 0.6 }), white: mat({ color: '#e8eaec', roughness: 0.5 }) };
function satModel(s) { const g = new THREE.Group();
  box(0.5, 0.5, 0.6, satM.bus, 0, 0, 0, g); box(0.2, 0.2, 0.12, satM.white, 0, 0, 0.36, g);
  for (const sx of [-1, 1]) { box(1.4, 0.02, 0.5, satM.panel, sx * 1.0, 0, 0, g); box(0.3, 0.03, 0.03, satM.white, sx * 0.35, 0, 0, g); }
  g.scale.setScalar(s); return g; }
const sats = [], orbitLines = [];
for (let p = 0; p < 6; p++) {
  const plane = new THREE.Group(); plane.rotation.y = p * Math.PI / 3; const tilt = new THREE.Group(); tilt.rotation.x = 55 * Math.PI / 180; plane.add(tilt); space.add(plane);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(OR, 0.025, 6, 180), new THREE.MeshBasicMaterial({ color: '#9cc8ff', transparent: true, opacity: 0.35, toneMapped: false })); ring.rotation.x = Math.PI / 2; tilt.add(ring); orbitLines.push(ring);
  for (let k = 0; k < 4; k++) { const holder = new THREE.Group(); tilt.add(holder); const m = satModel(0.55); m.position.set(OR, 0, 0); holder.add(m);
    sats.push({ holder, m, phase: k * Math.PI / 2 + p * 0.5 }); }
}
// the hero satellite (close-ups), placed above the Pacific near Australia
const SYD = ll2v(-33.87, 151.21, ER), SYDdir = SYD.clone().normalize();
const hero = satModel(1); space.add(hero);
const heroPos = ll2v(-10, 175, OR); hero.position.copy(heroPos); hero.lookAt(0, 0, 0);
const clockGlow = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshBasicMaterial({ color: ORANGE, transparent: true, toneMapped: false })); clockGlow.position.set(0, 0.3, 0); hero.add(clockGlow);
// signal rings from the hero satellite
const ringM = new THREE.MeshBasicMaterial({ color: '#8fd0ff', transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
const sigRings = Array.from({ length: 4 }, () => { const r = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 96), ringM.clone()); space.add(r); return r; });
// lines + pulses from four satellites to Sydney, and range spheres
const SAT4 = [ll2v(5, 130, OR), ll2v(-60, 120, OR), ll2v(-15, 195, OR), ll2v(-45, 175, OR)];
const four = SAT4.map(p => { const m = satModel(0.75); m.position.copy(p); m.lookAt(0, 0, 0); space.add(m); return m; });
const lineM = new THREE.LineBasicMaterial({ color: '#ffd36b', transparent: true, toneMapped: false });
const lines4 = SAT4.map(p => { const g = new THREE.BufferGeometry().setFromPoints([p, SYD.clone().multiplyScalar(1.005)]); const l = new THREE.Line(g, lineM.clone()); space.add(l); return l; });
const pulses = SAT4.map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff3c4', toneMapped: false })); space.add(m); return m; });
const rangeCols = ['#ffa51f', '#5ad1ff', '#ff6fb0', '#9dff7a'];
const ranges = SAT4.map((p, i) => { const r = p.distanceTo(SYD);
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 96, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { col: { value: new THREE.Color(rangeCols[i]) }, k: { value: 0 } },
    vertexShader: 'varying vec3 n; varying vec3 p; void main(){ n = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); p = mv.xyz; gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 col; uniform float k; varying vec3 n; varying vec3 p; void main(){ float f = pow(1.0 - abs(dot(normalize(-p), n)), 3.0); gl_FragColor = vec4(col, (0.05 + 0.6*f)*k); }' }));
  m.position.copy(p); m.visible = false; return m; });
// where each range sphere meets the Earth: a circle on the globe; all four cross at Sydney
const circles = SAT4.map((p, i) => { const ax = p.clone().normalize(), alpha = ax.angleTo(SYDdir);
  const u = V(0, 1, 0).cross(ax).normalize(), w = ax.clone().cross(u);
  const pts = []; for (let k = 0; k <= 200; k++) { const a = k / 200 * Math.PI * 2; pts.push(ax.clone().multiplyScalar(Math.cos(alpha)).add(u.clone().multiplyScalar(Math.sin(alpha) * Math.cos(a))).add(w.clone().multiplyScalar(Math.sin(alpha) * Math.sin(a))).multiplyScalar(ER * 1.02)); }
  const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 300, 0.045, 6, true), new THREE.MeshBasicMaterial({ color: rangeCols[i], transparent: true, toneMapped: false }));
  space.add(tube); return tube; });
const pin = new THREE.Group(); space.add(pin); pin.position.copy(SYD); pin.lookAt(0, 0, 0);
{ const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 14), new THREE.MeshBasicMaterial({ color: '#e8412c', toneMapped: false })); head.position.z = -0.55; pin.add(head);
  const stick = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.45, 12), new THREE.MeshBasicMaterial({ color: '#e8412c', toneMapped: false })); stick.rotation.x = -Math.PI / 2; stick.position.z = -0.22; pin.add(stick); }
// gravity grid: a sheet that dips toward Earth (strong near Earth, nearly flat out at the satellites)
const gridG = new THREE.PlaneGeometry(90, 90, 90, 90); gridG.rotateX(-Math.PI / 2);
{ const a = gridG.attributes.position; for (let i = 0; i < a.count; i++) { const r = Math.hypot(a.getX(i), a.getZ(i)); a.setY(i, -9 - 60 / Math.max(r, 5.2) + 60 / 45); } }
const grid = new THREE.Mesh(gridG, new THREE.MeshBasicMaterial({ color: '#6fb6ff', wireframe: true, transparent: true, opacity: 0, toneMapped: false })); space.add(grid);
const gridSat = satModel(0.9); space.add(gridSat); gridSat.position.set(OR, -9 - 60 / OR + 60 / 45 + 1.2, 0);

// clocks overlay (ground vs satellite)
const clocks = document.createElement('div');
Object.assign(clocks.style, { position: 'absolute', left: '90px', right: '90px', top: '300px', fontFamily: 'Montserrat, sans-serif', opacity: 0 });
clocks.innerHTML = `<div style="background:rgba(22,22,24,0.9);padding:26px 34px;border-radius:6px;box-shadow:0 10px 30px rgba(0,0,0,.4)">
  <div style="color:#9aa3af;font-weight:800;font-size:34px;letter-spacing:2px">GROUND CLOCK</div><div id="cg" style="color:#fff;font-weight:900;font-size:70px;font-variant-numeric:tabular-nums">00:00:00.000000</div>
  <div style="color:#FFA51F;font-weight:800;font-size:34px;letter-spacing:2px;margin-top:18px">SATELLITE CLOCK</div><div id="cs" style="color:#fff;font-weight:900;font-size:70px;font-variant-numeric:tabular-nums">00:00:00.000000</div>
  <div id="c38" style="color:#FFA51F;font-weight:900;font-size:44px;margin-top:14px;opacity:0">+38 millionths of a second / day</div></div>`;
wrap.insertBefore(clocks, document.getElementById('lines'));
const fmt = (sec, extraUs) => { const us = Math.round(sec * 1e6) + extraUs; const h = Math.floor(us / 3.6e9), m = Math.floor(us / 6e7) % 60, s = Math.floor(us / 1e6) % 60, f = us % 1e6;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.<span style="color:${extraUs ? '#FFA51F' : '#fff'}">${String(f).padStart(6, '0')}</span>`; };

label('far', '20,200 km up'); label('atomic', 'Atomic clock'); label('bcast', 'Time + position'); label('light', 'Speed of light'); label('delay', 'Delay = distance');
label('four', '4 satellites'); label('you', 'You are here'); label('weak', 'Weaker gravity');  label('drift', '10+ km off'); label('tune', 'Tuned to 10.22999999543 MHz'); label('road', 'Right road');

// ---------------- timing ----------------
const T = { about: cue('about', 0, 3.0), sats: cue('satellites', 0, 5.6), atomic: cue('atomic', 0, 6.4), bcast: cue('broadcasting', 0, 8.5), phone2: cue('phone', 1, 12.2),
  light: cue('light', 0, 14.8), delay: cue('delay', 0, 15.7), four: cue('four', 0, 19.5), where: cue('where', 1, 21.2), but: cue('but', 0, 23.6), gravity: cue('gravity', 0, 25.7),
  fast: cue('fast', 0, 27.6), n38: cue('38', 0, 28.8), ignore: cue('ignore', 0, 31.3), drift: cue('drift', 0, 32.8), so: cue('so', 2, 35.8), slow: cue('slow', 0, 37.5),
  einstein: cue('einstein', 0, 39.0), end: TL.duration };
const C = 0.012;
const inCar = (y = 0, z = 0) => ({ pos: V(car.position.x - 0.35 + 0.0, 1.35 + y, 0.25 + z), look: V(car.position.x + 0.12, 1.18, -0.72) });
const phoneClose = () => ({ pos: V(car.position.x + 0.12, 1.24, -0.42), look: V(car.position.x + 0.12, 1.2, -0.72) });
const sydView = (d, up = 0) => { const dir = SYDdir.clone().add(V(0, up, 0)).normalize(); return { pos: dir.multiplyScalar(d), look: V(0, 0, 0) }; };
const heroCam = (dx, dy, dz) => ({ pos: heroPos.clone().add(V(dx, dy, dz)), look: heroPos.clone() });
const cam = camPath([
  { t: 0, ...inCar(0.05, 0.25), fov: 40, drift: 0.2 },
  { t: 1.9, ...phoneClose(), fov: 40 },
  { t: 2.7, pos: V(car.position.x + 1.0, 6, 5), look: V(car.position.x, 1, -1), fov: 40 },
  { t: 2.7 + C, ...sydView(14, 0.3), fov: 30 },
  { t: T.sats - 0.6, ...sydView(48, 0.3), fov: 34 },
  { t: T.atomic - 0.7, ...heroCam(-3.0, 1.6, 4.5), fov: 30, drift: 0.12 },
  { t: T.bcast + 0.8, ...heroCam(-6.5, 3.5, 9), fov: 30 },
  { t: T.phone2 - 0.3, ...sydView(70, 0.15), fov: 32, drift: 0.05 },
  { t: T.four - 0.3, ...sydView(80, 0.2), fov: 34 },
  { t: T.where + 0.2, ...sydView(30, 0.05), fov: 32 },
  { t: T.but + 0.2, ...sydView(30, 0.05), fov: 32 },
  { t: T.gravity - 0.2, pos: V(12, 26, 72), look: V(6, -6, 0), fov: 34, drift: 0.08 },
  { t: T.fast + 0.2, pos: V(18, 14, 58), look: V(12, -4, 0), fov: 34 },
  { t: T.ignore - 0.5, pos: V(22, 8, 40), look: V(20, -4, 0), fov: 34 },
  { t: T.ignore - 0.5 + C, ...phoneClose(), fov: 40, drift: 0.05 },
  { t: T.so - 0.4, ...phoneClose(), fov: 40 },
  { t: T.so - 0.4 + C, ...heroCam(-2.6, 1.2, 3.8), fov: 30, drift: 0.1 },
  { t: T.einstein - 0.4, ...heroCam(-3.2, 1.6, 4.6), fov: 30 },
  { t: T.einstein - 0.4 + C, pos: V(car.position.x - 3.5, 4.5, 9.5), look: V(car.position.x, 0.8, -3), fov: 36, drift: 0.12 },
  { t: T.end, pos: V(car.position.x - 2.8, 3.6, 7.5), look: V(car.position.x, 0.8, -3), fov: 36 },
]);
// which set is visible
const spaceTimes = [[2.7 + C / 2, T.ignore - 0.5 + C / 2], [T.so - 0.4 + C / 2, T.einstein - 0.4 + C / 2]];
const cuts = [2.7, T.ignore - 0.5, T.so - 0.4, T.einstein - 0.4];

run((t) => {
  const inSpace = spaceTimes.some(([a, b]) => t >= a && t < b);
  street.visible = !inSpace; space.visible = inSpace; if (skyDome) skyDome.visible = !inSpace;
  scene.background = inSpace ? new THREE.Color('#02040a') : null;
  let fl = 0; for (const c0 of cuts) fl = Math.max(fl, 1 - Math.abs(t - c0) / 0.18); flash.style.opacity = Math.max(0, fl) * 0.85;
  // street: the world scrolls past the car; interior visible only from inside
  const sc = (t * 9) % 14; scroll.position.z = sc; roadM.map.offset.y = -t * 9 / 400 * 60 % 1; dashT.offset.y = -t * 9 / 400 * 60 % 1;
  const camInside = camera.position.distanceTo(V(car.position.x, 1.3, 0)) < 1.3;
  carBody.visible = !camInside;
  mapT = t; mapDrift = smooth(span(t, T.drift - 0.6, T.drift + 1.2)) * (t < T.so ? 1 : 0); drawMap();
  // space
  earth.rotation.y = cloudSph.rotation.y = 0; cloudSph.rotation.y = t * 0.004;
  for (const s of sats) s.holder.rotation.y = s.phase + t * 0.035;
  const orbitK = smooth(span(t, T.sats - 0.8, T.sats)); orbitLines.forEach(o => o.material.opacity = 0.35 * orbitK);
  sats.forEach(s => s.m.visible = orbitK > 0.05);
  clockGlow.material.opacity = smooth(span(t, T.atomic - 0.2, T.atomic + 0.2)) * (0.6 + 0.4 * Math.sin(t * 8)); clockGlow.visible = t < T.phone2 || t > T.so - 0.5;
  sigRings.forEach((r, i) => { const u = ((t - T.bcast) * 0.6 + i / 4) % 1; const on = t > T.bcast - 0.2 && t < T.phone2 - 0.2;
    r.visible = on && u >= 0; r.position.copy(heroPos); r.scale.setScalar(0.5 + u * 9); r.material.opacity = (1 - u) * 0.8; r.quaternion.copy(camera.quaternion); });
  // the four satellites, their signals and range spheres
  const fk = smooth(span(t, T.phone2 - 0.3, T.phone2 + 0.3)) * (1 - smooth(span(t, T.but, T.but + 0.4)));
  four.forEach(m => m.visible = fk > 0.02);
  lines4.forEach(l => { l.material.opacity = 0.9 * fk; l.visible = fk > 0.02; });
  pulses.forEach((p, i) => { const u = ((t - T.phone2) * 0.7 + i * 0.23) % 1; p.visible = fk > 0.2 && t < T.four; p.position.copy(SAT4[i]).lerp(SYD, u); });
  const rk = smooth(span(t, T.four - 0.2, T.four + 0.8)) * (1 - smooth(span(t, T.but, T.but + 0.4)));
  circles.forEach((m, i) => { const k = rk * smooth(span(t, T.four - 0.2 + i * 0.25, T.four + 0.3 + i * 0.25)); m.material.opacity = k; m.visible = k > 0.01; m.geometry.setDrawRange(0, Math.floor(m.geometry.index.count * Math.min(1, k * 1.2) / 6) * 6); });
  const pk = easeOut(span(t, T.where - 0.3, T.where + 0.1)) * (1 - smooth(span(t, T.but, T.but + 0.3))); pin.scale.setScalar(Math.max(0.001, pk)); pin.visible = pk > 0.01;
  // gravity grid beat
  const gk = smooth(span(t, T.gravity - 0.6, T.gravity)) * (1 - smooth(span(t, T.ignore - 1.0, T.ignore - 0.5)));
  grid.material.opacity = 0.55 * gk; grid.visible = gridSat.visible = gk > 0.01;
  earth.position.y = cloudSph.position.y = atmo.position.y = lerp(0, -9 - 60 / 5.2 + 60 / 45 + ER * 0.6, gk);
  gridSat.position.set(Math.cos(t * 0.15) * OR, gridSat.position.y, Math.sin(t * 0.15) * OR * 0.2);
  // clocks overlay
  const ck = smooth(span(t, T.fast - 0.3, T.fast + 0.1)) * (1 - smooth(span(t, T.ignore - 0.8, T.ignore - 0.5)));
  clocks.style.opacity = ck; const day = 86400 * smooth(span(t, T.fast - 0.2, T.n38 + 1.2));
  document.getElementById('c38').style.opacity = smooth(span(t, T.n38 - 0.2, T.n38 + 0.2)); document.getElementById('cg').innerHTML = fmt(day, 0); document.getElementById('cs').innerHTML = fmt(day, Math.round(38 * day / 86400));

  cam(t); camera.updateMatrixWorld();
  const vis = (a, b, fa = 0.25, fb = 0.25) => span(t, a, a + fa) * (1 - span(t, b - fb, b));
  showLabel('far', heroPos, [0, -380], vis(T.about + 0.6, T.atomic - 0.6));
  showLabel('atomic', hero.localToWorld(V(0, 0.3, 0)), [0, -340], vis(T.atomic - 0.1, T.bcast));
  showLabel('bcast', hero.localToWorld(V(0, 0.3, 0)), [0, -380], vis(T.bcast - 0.1, T.phone2 - 0.3));
  showLabel('light', SAT4[0].clone().lerp(SYD, 0.5), [0, -300], vis(T.light - 0.3, T.delay));
  showLabel('delay', SAT4[2].clone().lerp(SYD, 0.5), [0, 280], vis(T.delay - 0.1, T.four - 0.3));
  showLabel('four', SAT4[0], [0, -200], vis(T.four - 0.1, T.where - 0.2));
  showLabel('you', SYD, [0, 300], vis(T.where, T.but));
  showLabel('weak', gridSat.position, [0, -260], vis(T.gravity, T.fast - 0.2));
  showLabel('drift', phone.localToWorld(V(0.02, 0.02, 0)), [0, -500], vis(T.drift, T.so - 0.4));
  showLabel('tune', hero.localToWorld(V(0, 0.3, 0)), [0, -380], vis(T.so + 0.2, T.einstein - 0.4));
  showLabel('road', V(car.position.x, 1.2, -1), [0, -360], vis(T.einstein + 0.3, T.end));
});
