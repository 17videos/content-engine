// FULL VIDEO 3 (v2 look): How your phone's GPS finds you. Two sets: a street (metres) and orbit (1 unit = 1000 km).
// v2: photo-real Earth (NASA imagery) with night lights, detailed GPS satellites, and step-by-step overlays
// (signal timing -> distance, circles 1-2-3-4, the +45/-7 = +38 microsecond breakdown, 38 us x c = 11 km).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TL, scene, camera, canvasTex, rnd, mat, label, showLabel, run, cue, span, ease, easeOut, smooth, lerp, ORANGE, usePost, setFocus, post } from '../base.js';
import { V, box, cyl, rbox, TX, bush, clouds, camPath, hatchback, gumTree } from '../kit.js';
usePost({ ao: false, bloom: 0.4, bloomThreshold: 1.1, dof: false });

const street = new THREE.Group(), space = new THREE.Group(); scene.add(street, space);
const skyDome = scene.children.find(o => o.isMesh && o.geometry?.type === 'SphereGeometry');
const wrap = document.getElementById('wrap');
const flash = document.createElement('div'); Object.assign(flash.style, { position: 'absolute', inset: '0', background: '#fff', opacity: 0, pointerEvents: 'none' }); wrap.insertBefore(flash, document.getElementById('lines'));
const loadTex = (url, srgb = true) => new Promise(res => new THREE.TextureLoader().load(url, t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; res(t); }));

// ======================= STREET =======================
const roadM = mat({ map: TX.asphalt([2, 60]), roughness: 0.95 });
{ const g = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), mat({ map: TX.grass(), roughness: 1 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; street.add(g); }
const road = new THREE.Mesh(new THREE.PlaneGeometry(8, 400), roadM); road.rotation.x = -Math.PI / 2; road.position.y = 0.01; road.receiveShadow = true; street.add(road);
const dashT = canvasTex(64, 512, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(w * 0.35, 0, w * 0.3, h * 0.45); }, [1, 60]);
const dashes = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 400), new THREE.MeshStandardMaterial({ map: dashT, transparent: true, roughness: 0.8 })); dashes.rotation.x = -Math.PI / 2; dashes.position.y = 0.02; street.add(dashes);
const footM = mat({ map: TX.concrete([1, 80], 1), roughness: 0.9 }), kerbM = mat({ color: '#bdb8ae', roughness: 0.8 });
for (const s of [-1, 1]) { box(2, 0.12, 400, footM, s * 5, 0.06, 0, street); box(0.15, 0.16, 400, kerbM, s * 4.05, 0.08, 0, street); }
const scroll = new THREE.Group(); street.add(scroll);   // roadside houses/trees, scrolled past the car
const houseCols = ['#e9e1cf', '#d9e4e6', '#efe3d8', '#e4e8d9'], roofM = mat({ map: TX.tiles([3, 2]), roughness: 0.75 });
const brickM = mat({ map: TX.brick([3, 1.5]), roughness: 0.9 }), frameM = mat({ color: '#f5f5f2', roughness: 0.5 }), winM = mat({ color: '#25343f', roughness: 0.05, metalness: 0.9, envMapIntensity: 1.4 });
const fenceM = mat({ color: '#f0ece2', roughness: 0.7 }), drivewayM = mat({ map: TX.concrete([1, 2], 1), roughness: 0.9 });
for (let i = 0; i < 16; i++) for (const s of [-1, 1]) {
  const z = -i * 14 + (s > 0 ? 7 : 0), x = s * 11.5, h = new THREE.Group(); h.position.set(x, 0, z); scroll.add(h);
  const wallM = (i + (s > 0)) % 3 === 0 ? brickM : mat({ color: houseCols[(i + (s > 0)) % 4], roughness: 0.85 });
  rbox(7, 3, 8, 0.05, wallM, 0, 1.5, 0, h);
  const r = new THREE.Mesh(new THREE.ConeGeometry(6.4, 2.3, 4), roofM); r.rotation.y = Math.PI / 4; r.position.set(0, 4.15, 0); r.scale.set(1, 1, 1.25); r.castShadow = true; h.add(r);
  for (const wz of [-2.2, 2.2]) { rbox(0.1, 1.4, 1.8, 0.03, frameM, -s * 3.52, 1.7, wz, h); box(0.06, 1.2, 1.6, winM, -s * 3.56, 1.7, wz, h); }
  rbox(0.1, 2.1, 1.0, 0.03, mat({ color: ['#7a2e2a', '#2f4f6e', '#3f5d3a'][i % 3], roughness: 0.5 }), -s * 3.52, 1.05, 0, h);
  for (let k = -3; k <= 3; k++) if (Math.abs(k) > 0) box(0.08, 0.9, 1.1, fenceM, -s * 5.2, 0.45, k * 1.2, h);
  box(3, 0.02, 2.6, drivewayM, -s * 5.2, 0.015, 3.0, h);
  gumTree(s * 6.8, z - 4, 0.75 + rnd() * 0.25, scroll);
}
{ const cg = clouds([[-40, 34, 60], [25, 48, 75], [70, 26, 55], [-80, 55, 70], [0, 70, 60]], -150); cg.removeFromParent(); street.add(cg); }
// the car: sculpted hatchback (seen from outside), dashboard + phone (seen from inside)
const car = new THREE.Group(); car.position.set(1.8, 0, 0); street.add(car);
const carB = hatchback('#2d6cc0', { plate: 'GPS·38U' }); const carBody = carB.group; carBody.rotation.y = Math.PI / 2; carBody.position.z = 0.15; car.add(carBody);
const cabin = new THREE.Group(); car.add(cabin);
{ const dashM = mat({ color: '#25272b', roughness: 0.75 });
  const dash = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.3, 0.62, 6, 0.12), dashM); dash.position.set(0, 0.95, -0.55); cabin.add(dash);
  const hood = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.12, 0.3, 4, 0.05), dashM); hood.position.set(-0.4, 1.12, -0.5); cabin.add(hood);
  const sw = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 12, 40), mat({ color: '#18191b', roughness: 0.5 })); sw.position.set(-0.4, 1.12, -0.25); sw.rotation.x = -0.35; cabin.add(sw);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.95, 0.09, 3, 0.03), dashM); p.position.set(s * 0.8, 1.3, -0.78); p.rotation.x = -0.75; cabin.add(p); }
  const roofIn = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.06, 1.4, 3, 0.02), mat({ color: '#4a4c50', roughness: 0.9 })); roofIn.position.set(0, 1.6, -0.2); cabin.add(roofIn);
  const vents = mat({ color: '#111', roughness: 0.6 }); for (const vx of [-0.15, 0.4]) rbox(0.22, 0.05, 0.02, 0.01, vents, vx, 1.02, -0.245, cabin); }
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
const [dayT, nightT, roughT] = await Promise.all([loadTex('/renderer/world/data/earth_day.jpg'), loadTex('/renderer/world/data/earth_night.jpg'), loadTex('/renderer/world/data/earth_rough.png', false)]);
const SUNDIR = ll2v(-12, 112, 1).normalize();   // sun over the Indian Ocean: Sydney in afternoon light, night falling over the Pacific
const earthM = mat({ map: dayT, roughnessMap: roughT, roughness: 1, metalness: 0, emissiveMap: nightT, emissive: '#ffd9a0', emissiveIntensity: 2.2 });
earthM.onBeforeCompile = (sh) => { sh.uniforms.sunView = { value: new THREE.Vector3() }; earthM.userData.sh = sh;
  sh.fragmentShader = 'uniform vec3 sunView;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= smoothstep(0.1, -0.25, dot(normal, sunView));'); };
const earth = new THREE.Mesh(new THREE.SphereGeometry(ER, 128, 96), earthM); space.add(earth);
// clouds: fractal value noise (deterministic), wrapped to the sphere
const cloudTex = canvasTex(1024, 512, (c, w, h) => { const N = 64, grid = Array.from({ length: N * N }, () => rnd());
  const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, s = (k) => k * k * (3 - 2 * k);
    const g = (a, b) => grid[((b % N + N) % N) * N + ((a % N + N) % N)]; const top = lerp(g(xi, yi), g(xi + 1, yi), s(xf)), bot = lerp(g(xi, yi + 1), g(xi + 1, yi + 1), s(xf)); return lerp(top, bot, s(yf)); };
  const img = c.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let f = 0, a = 0.55, fr = 4 / w * 2.5; for (let o = 0; o < 6; o++) { f += a * vn(x * fr * (N / 32) + o * 17.3, y * fr * (N / 32) * 2 + o * 9.1); a *= 0.5; fr *= 2.03; }
    const lat = Math.abs(y / h - 0.5) * 2, k = Math.max(0, Math.min(1, (f - 0.56) * 3.0)) * (1 - Math.pow(lat, 6)); const i = (y * w + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = k * 190; }
  c.putImageData(img, 0, 0); });
cloudTex.wrapS = THREE.RepeatWrapping;
const cloudSph = new THREE.Mesh(new THREE.SphereGeometry(ER * 1.01, 96, 64), mat({ map: cloudTex, transparent: true, depthWrite: false, roughness: 1 })); space.add(cloudSph);
const atmo = new THREE.Mesh(new THREE.SphereGeometry(ER * 1.06, 96, 64), new THREE.ShaderMaterial({ transparent: true, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { sunView: { value: new THREE.Vector3() } },
  vertexShader: 'varying vec3 n; varying vec3 p; void main(){ n = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); p = mv.xyz; gl_Position = projectionMatrix*mv; }',
  fragmentShader: 'uniform vec3 sunView; varying vec3 n; varying vec3 p; void main(){ float f = pow(1.0 - abs(dot(normalize(-p), n)), 2.6); float lit = 0.25 + 0.75 * smoothstep(-0.4, 0.5, dot(-n, sunView)); gl_FragColor = vec4(0.32,0.62,1.0,1.0)*f*1.6*lit; }' })); space.add(atmo);
const atmoIn = new THREE.Mesh(new THREE.SphereGeometry(ER * 1.012, 96, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { sunView: atmo.material.uniforms.sunView },
  vertexShader: 'varying vec3 n; varying vec3 p; void main(){ n = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); p = mv.xyz; gl_Position = projectionMatrix*mv; }',
  fragmentShader: 'uniform vec3 sunView; varying vec3 n; varying vec3 p; void main(){ float f = pow(1.0 - abs(dot(normalize(-p), n)), 3.0); float lit = smoothstep(-0.2, 0.4, dot(n, sunView)); gl_FragColor = vec4(0.45,0.72,1.0,1.0)*f*0.9*lit; }' })); space.add(atmoIn);
// stars (two sizes) + a distant sun
{ for (const [n, sz] of [[2600, 1.2], [260, 2.4]]) { const pts = []; for (let i = 0; i < n; i++) { const v = V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(400); pts.push(v.x, v.y, v.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  space.add(new THREE.Points(g, new THREE.PointsMaterial({ color: '#dfe8ff', size: sz, sizeAttenuation: false, toneMapped: false, transparent: true, opacity: 0.85 }))); } }
const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(256, 256, (c, w, h) => { const g = c.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(0.08, 'rgba(255,245,210,0.9)'); g.addColorStop(0.3, 'rgba(255,210,150,0.18)'); g.addColorStop(1, 'rgba(255,200,140,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }), toneMapped: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
sunGlow.position.copy(SUNDIR).multiplyScalar(380); sunGlow.scale.setScalar(70);
const spaceSun = new THREE.DirectionalLight('#ffffff', 3.4); spaceSun.position.copy(SUNDIR).multiplyScalar(60); space.add(spaceSun); space.add(new THREE.AmbientLight('#8fa6c8', 0.12));
// GPS Block IIF-style satellite: gold-foil bus, nadir antenna panel with helix elements, two long solar wings
const foil = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#c9952c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 140; i++) { c.strokeStyle = rnd() < 0.5 ? 'rgba(255,230,150,0.55)' : 'rgba(110,70,10,0.5)'; c.lineWidth = 1 + rnd() * 3;
  c.beginPath(); const x = rnd() * w, y = rnd() * h; c.moveTo(x, y); c.lineTo(x + (rnd() - 0.5) * 80, y + (rnd() - 0.5) * 80); c.stroke(); } });
const cells = canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#c8ccd2'; c.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) for (let j = 0; j < 6; j++) { const g = c.createLinearGradient(0, j * 42, 0, j * 42 + 40); g.addColorStop(0, '#1b3d86'); g.addColorStop(1, '#0f2457');
  c.fillStyle = g; c.fillRect(i * 32 + 2, j * 42 + 3, 28, 38); } });
const satM = { bus: mat({ map: foil, roughness: 0.3, metalness: 1, envMapIntensity: 1.2 }), panel: mat({ map: cells, roughness: 0.2, metalness: 0.5, emissive: '#0a1a40', emissiveIntensity: 0.3 }), white: mat({ color: '#a9aeb4', roughness: 0.55, metalness: 0.3 }), dark: mat({ color: '#2a2d31', roughness: 0.4, metalness: 0.6 }) };
function satModel(s) { const g = new THREE.Group();
  rbox(0.55, 0.55, 0.65, 0.09, satM.bus, 0, 0, 0, g); rbox(0.5, 0.05, 0.5, 0.02, satM.white, 0, 0, 0.35, g).rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, r = i % 2 ? 0.17 : 0.09; const h = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 8), satM.white); h.rotation.x = Math.PI / 2; h.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.44); g.add(h); }
  const dish = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 8, 0, Math.PI * 2, 0, 1.0), satM.white); dish.position.set(0.2, 0.32, 0.1); g.add(dish);
  for (const sx of [-1, 1]) { const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 8), satM.dark); boom.rotation.z = Math.PI / 2; boom.position.x = sx * 0.52; g.add(boom);
    for (let k = 0; k < 3; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.025, 0.72), satM.panel); p.position.set(sx * (0.82 + k * 0.64), 0, 0); g.add(p); } }
  g.scale.setScalar(s); return g; }
const sats = [], orbitLines = [];
for (let p = 0; p < 6; p++) {
  const plane = new THREE.Group(); plane.rotation.y = p * Math.PI / 3; const tilt = new THREE.Group(); tilt.rotation.x = 55 * Math.PI / 180; plane.add(tilt); space.add(plane);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(OR, 0.03, 6, 240), new THREE.MeshBasicMaterial({ color: '#9cc8ff', transparent: true, opacity: 0.35, toneMapped: false })); ring.rotation.x = Math.PI / 2; tilt.add(ring); orbitLines.push(ring);
  for (let k = 0; k < 4; k++) { const holder = new THREE.Group(); tilt.add(holder); const m = satModel(0.55); m.position.set(OR, 0, 0); m.lookAt(0, 0, 0); holder.add(m);
    sats.push({ holder, m, phase: k * Math.PI / 2 + p * 0.5 }); }
}
// the hero satellite (close-ups), placed above the Pacific near Australia
const SYD = ll2v(-33.87, 151.21, ER), SYDdir = SYD.clone().normalize();
const hero = satModel(1); space.add(hero);
const heroPos = ll2v(-10, 175, OR); hero.position.copy(heroPos); hero.lookAt(0, 0, 0);
const clockGlow = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffc04a', transparent: true, toneMapped: false })); clockGlow.position.set(0, 0.3, 0); hero.add(clockGlow);
// signal rings from the hero satellite
const ringM = new THREE.MeshBasicMaterial({ color: '#8fd0ff', transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
const sigRings = Array.from({ length: 4 }, () => { const r = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 96), ringM.clone()); space.add(r); return r; });
// four satellites, their signal lines + pulses to Sydney
const SAT4 = [ll2v(5, 130, OR), ll2v(-60, 120, OR), ll2v(-15, 195, OR), ll2v(-45, 175, OR)];
const four = SAT4.map(p => { const m = satModel(0.75); m.position.copy(p); m.lookAt(0, 0, 0); space.add(m); return m; });
const lineM = new THREE.LineBasicMaterial({ color: '#ffd36b', transparent: true, toneMapped: false });
const lines4 = SAT4.map(p => { const g = new THREE.BufferGeometry().setFromPoints([p, SYD.clone().multiplyScalar(1.005)]); const l = new THREE.Line(g, lineM.clone()); space.add(l); return l; });
const pulses = SAT4.map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff3c4', toneMapped: false })); space.add(m); return m; });
const rangeCols = ['#ffa51f', '#5ad1ff', '#ff6fb0', '#9dff7a'];
// where each satellite's range meets the Earth: a circle on the globe; all four cross at Sydney
const circles = SAT4.map((p, i) => { const ax = p.clone().normalize(), alpha = ax.angleTo(SYDdir);
  const u = V(0, 1, 0).cross(ax).normalize(), w = ax.clone().cross(u);
  const pts = []; for (let k = 0; k <= 200; k++) { const a = k / 200 * Math.PI * 2; pts.push(ax.clone().multiplyScalar(Math.cos(alpha)).add(u.clone().multiplyScalar(Math.sin(alpha) * Math.cos(a))).add(w.clone().multiplyScalar(Math.sin(alpha) * Math.sin(a))).multiplyScalar(ER * 1.015)); }
  const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 300, 0.05, 6, true), new THREE.MeshBasicMaterial({ color: rangeCols[i], transparent: true, toneMapped: false }));
  space.add(tube); return { tube, pts }; });
// candidate points: where circles 1+2 cross (two points), then circle 3 picks one
const cross12 = (() => { const a = circles[0].pts, b = circles[1].pts; const cands = [];
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) { const d = a[i].distanceTo(b[j]); if (d < 0.35) cands.push([d, a[i].clone().lerp(b[j], 0.5)]); }
  cands.sort((x, y) => x[0] - y[0]); const out = [cands[0][1]]; for (const [, p] of cands) if (p.distanceTo(out[0]) > 2) { out.push(p); break; } return out; })();
const candM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, toneMapped: false });
const cands = cross12.map(p => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), candM.clone()); m.position.copy(p); space.add(m); return m; });
const pin = new THREE.Group(); space.add(pin); pin.position.copy(SYD); pin.lookAt(0, 0, 0);
{ const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 14), new THREE.MeshBasicMaterial({ color: '#e8412c', toneMapped: false })); head.position.z = -0.55; pin.add(head);
  const stick = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.45, 12), new THREE.MeshBasicMaterial({ color: '#e8412c', toneMapped: false })); stick.rotation.x = -Math.PI / 2; stick.position.z = -0.22; pin.add(stick); }
// gravity grid: a sheet that dips toward Earth (strong near Earth, nearly flat out at the satellites)
const gridG = new THREE.PlaneGeometry(90, 90, 90, 90); gridG.rotateX(-Math.PI / 2);
{ const a = gridG.attributes.position; for (let i = 0; i < a.count; i++) { const r = Math.hypot(a.getX(i), a.getZ(i)); a.setY(i, -9 - 60 / Math.max(r, 5.2) + 60 / 45); } }
const grid = new THREE.Mesh(gridG, new THREE.MeshBasicMaterial({ color: '#6fb6ff', wireframe: true, transparent: true, opacity: 0, toneMapped: false })); space.add(grid);
const gridSat = satModel(0.9); space.add(gridSat); gridSat.position.set(OR, -9 - 60 / OR + 60 / 45 + 1.2, 0);

// ---------------- DOM overlays ----------------
const panel = (html, css) => { const d = document.createElement('div'); Object.assign(d.style, { position: 'absolute', fontFamily: 'Montserrat, sans-serif', opacity: 0, ...css });
  d.innerHTML = html; wrap.insertBefore(d, document.getElementById('lines')); return d; };
const BOX = 'background:rgba(16,18,22,0.9);padding:24px 32px;border-radius:8px;box-shadow:0 10px 30px rgba(0,0,0,.45)';
const H = (c, s, t) => `<div style="color:${c};font-weight:800;font-size:${s}px;letter-spacing:2px">${t}</div>`;
const NUM = 'color:#fff;font-weight:900;font-variant-numeric:tabular-nums';
// 1. what the satellite broadcasts
const packet = panel(`<div style="${BOX};border-left:8px solid #FFA51F">${H('#FFA51F', 30, 'SATELLITE 14 SAYS:')}<div style="${NUM};font-size:46px;margin-top:6px">TIME 12:00:00.000000</div><div style="${NUM};font-size:46px">I'M AT 20,200 KM, OVER FIJI</div></div>`, { left: '80px', right: '80px', top: '250px' });
// 2. signal timing -> distance
const timing = panel(`<div style="${BOX}">${H('#9aa3af', 30, 'SENT')}<div style="${NUM};font-size:56px">12:00:00.000000</div>${H('#9aa3af', 30, 'ARRIVED')}<div id="arr" style="${NUM};font-size:56px">12:00:00.000000</div>
  <div id="calc" style="color:#FFA51F;font-weight:900;font-size:40px;margin-top:12px;opacity:0">0.0673 s × 300,000 km/s = 20,200 km</div></div>`, { left: '80px', right: '80px', top: '230px' });
// 3. circles step counter
const steps = panel(`<div style="${BOX};padding:18px 28px" id="stepTxt"></div>`, { left: '50%', top: '240px', transform: 'translateX(-50%)', whiteSpace: 'nowrap' });
const stepTxt = steps.querySelector('#stepTxt');
// 4. clocks (ground vs satellite) + the breakdown
const clocks = panel(`<div style="${BOX}">${H('#9aa3af', 32, 'GROUND CLOCK')}<div id="cg" style="${NUM};font-size:66px">00:00:00.000000</div>
  ${H('#FFA51F', 32, 'SATELLITE CLOCK')}<div id="cs" style="${NUM};font-size:66px">00:00:00.000000</div>
  <div style="border-top:3px solid #333;margin-top:16px;padding-top:12px;font-weight:900;font-size:38px;color:#fff;font-variant-numeric:tabular-nums">
    <div id="b1" style="opacity:0;display:flex;justify-content:space-between"><span>Weaker gravity</span><span style="color:#7dff9a">+45 µs</span></div>
    <div id="b2" style="opacity:0;display:flex;justify-content:space-between"><span>Orbital speed</span><span style="color:#ff7a6b">−7 µs</span></div>
    <div id="b3" style="opacity:0;display:flex;justify-content:space-between;color:#FFA51F"><span>Every day</span><span>+38 µs</span></div></div></div>`, { left: '80px', right: '80px', top: '230px' });
const fmt = (sec, extraUs) => { const us = Math.round(sec * 1e6) + extraUs; const h = Math.floor(us / 3.6e9), m = Math.floor(us / 6e7) % 60, s = Math.floor(us / 1e6) % 60, f = us % 1e6;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.<span style="color:${extraUs ? '#FFA51F' : '#fff'}">${String(f).padStart(6, '0')}</span>`; };

label('far', '20,200 km up'); label('atomic', 'Atomic clock'); label('light', '300,000 km per second');
label('you', 'You are here'); label('weak', 'Weaker gravity'); label('drift', '0.000038 s × light speed ≈ 11 km'); label('tune', 'Tuned to 10.22999999543 MHz'); label('road', 'Right road');
// ---------------- timing ----------------
const T = { about: cue('about', 0, 3.0), sats: cue('satellites', 0, 5.6), atomic: cue('atomic', 0, 6.4), bcast: cue('broadcasting', 0, 8.6), phone2: cue('phone', 1, 12.2),
  light: cue('light', 0, 14.8), delay: cue('delay', 0, 15.7), how: cue('how', 0, 16.5), each: cue('each', 1, 17.2), four: cue('four', 0, 19.5), where: cue('where', 1, 21.2), time3: cue('time', 1, 22.3),
  but: cue('but', 0, 23.6), gravity: cue('gravity', 0, 25.7), fast: cue('fast', 0, 27.6), n38: cue('38', 0, 28.8), ignore: cue('ignore', 0, 31.3), drift: cue('drift', 0, 32.8), ten: cue('ten', 0, 34.0),
  so: cue('so', 2, 35.8), slow: cue('slow', 0, 37.5), einstein: cue('blue', 0, 42.5), road: cue('road', 0, 44.6), end: TL.duration };
const C1 = T.each - 0.2, C2 = C1 + 0.8, C3 = C2 + 0.8, C4 = T.four;   // circle steps
const C = 0.012;
const inCar = (y = 0, z = 0) => ({ pos: V(car.position.x - 0.35, 1.35 + y, 0.25 + z), look: V(car.position.x + 0.12, 1.18, -0.72) });
const phoneClose = () => ({ pos: V(car.position.x + 0.12, 1.24, -0.42), look: V(car.position.x + 0.12, 1.2, -0.72) });
const sydView = (d, up = 0, side = 0) => { const dir = SYDdir.clone().add(V(side, up, 0)).normalize(); return { pos: dir.multiplyScalar(d), look: V(0, 0, 0) }; };
const heroCam = (dx, dy, dz) => ({ pos: heroPos.clone().add(V(dx, dy, dz)), look: heroPos.clone() });
const cam = camPath([
  { t: 0, ...inCar(0.05, 0.25), fov: 40, drift: 0.2 },
  { t: 1.9, ...phoneClose(), fov: 40 },
  { t: 2.7, pos: V(car.position.x + 1.0, 6, 5), look: V(car.position.x, 1, -1), fov: 40 },
  { t: 2.7 + C, ...sydView(14, 0.3), fov: 30 },
  { t: T.sats - 0.6, ...sydView(52, 0.3), fov: 34 },
  { t: T.atomic - 0.7, ...heroCam(-2.4, 1.2, 3.4), fov: 30, drift: 0.12 },
  { t: T.bcast + 0.4, ...heroCam(-5.5, 2.6, 7.5), fov: 30 },
  { t: T.phone2 - 0.3, ...sydView(72, 0.15), fov: 32, drift: 0.05 },
  { t: T.light - 0.2, ...sydView(66, 0.15), fov: 32 },
  { t: C1 - 0.4, ...sydView(34, 0.08, -0.15), fov: 32, drift: 0.05 },
  { t: T.where - 0.2, ...sydView(30, 0.05, -0.1), fov: 32 },
  { t: T.where + 0.6, ...sydView(19, 0.02), fov: 32, drift: 0.06 },
  { t: T.but + 0.2, ...sydView(19, 0.02), fov: 32 },
  { t: T.gravity - 0.2, pos: V(12, 26, 72), look: V(6, -6, 0), fov: 34, drift: 0.08 },
  { t: T.fast + 0.2, pos: V(18, 14, 58), look: V(12, -4, 0), fov: 34 },
  { t: T.ignore - 0.5, pos: V(22, 8, 40), look: V(20, -4, 0), fov: 34 },
  { t: T.ignore - 0.5 + C, ...phoneClose(), fov: 40, drift: 0.05 },
  { t: T.so - 0.4, ...phoneClose(), fov: 40 },
  { t: T.so - 0.4 + C, ...heroCam(-2.0, 0.9, 2.9), fov: 30, drift: 0.1 },
  { t: T.einstein - 0.4, ...heroCam(-2.6, 1.2, 3.6), fov: 30 },
  { t: T.einstein - 0.4 + C, ...phoneClose(), fov: 40, drift: 0.05 },      // the blue dot, back on the road
  { t: T.road - 0.3, ...phoneClose(), fov: 40 },
  { t: T.road - 0.3 + C, pos: V(car.position.x - 3.5, 4.5, 9.5), look: V(car.position.x, 0.8, -3), fov: 36, drift: 0.12 },
  { t: T.end, pos: V(car.position.x - 2.8, 3.6, 7.5), look: V(car.position.x, 0.8, -3), fov: 36 },
]);
const spaceTimes = [[2.7 + C / 2, T.ignore - 0.5 + C / 2], [T.so - 0.4 + C / 2, T.einstein - 0.4 + C / 2]];
const cuts = [2.7, T.ignore - 0.5, T.so - 0.4, T.einstein - 0.4, T.road - 0.3];
const sunV = new THREE.Vector3();
const STEPS = [[C1, '<b style="color:#ffa51f">1</b> satellite: you\'re somewhere on this circle'], [C2, '<b style="color:#5ad1ff">2</b>: one of two points'], [C3, '<b style="color:#ff6fb0">3</b>: one point'], [C4, '<b style="color:#9dff7a">4</b>: fixes the phone\'s clock']];

run((t) => {
  const inSpace = spaceTimes.some(([a, b]) => t >= a && t < b);
  street.visible = !inSpace; space.visible = inSpace; if (skyDome) skyDome.visible = !inSpace;
  scene.background = inSpace ? new THREE.Color('#02040a') : null;
  if (post.bloom) post.bloom.strength = inSpace ? 0.4 : 0.15;
  scene.environmentIntensity = inSpace ? 0.18 : 0.75;
  let fl = 0; for (const c0 of cuts) fl = Math.max(fl, 1 - Math.abs(t - c0) / 0.18); flash.style.opacity = Math.max(0, fl) * 0.85;
  // street: the world scrolls past the car; interior visible only from inside
  const sc = (t * 9) % 14; scroll.position.z = sc; roadM.map.offset.y = -t * 9 / 400 * 60 % 1; dashT.offset.y = -t * 9 / 400 * 60 % 1;
  for (const w of carB.wheels) w.rotation.y = -t * 9 / 0.34;
  mapT = t; mapDrift = smooth(span(t, T.drift - 0.6, T.drift + 1.2)) * (t < T.so ? 1 : 0); drawMap();
  // space
  cloudSph.rotation.y = t * 0.004;
  for (const s of sats) s.holder.rotation.y = s.phase + t * 0.035;
  const orbitK = smooth(span(t, T.sats - 0.8, T.sats)); orbitLines.forEach(o => o.material.opacity = 0.35 * orbitK);
  sats.forEach(s => s.m.visible = orbitK > 0.05);
  clockGlow.material.opacity = smooth(span(t, T.atomic - 0.2, T.atomic + 0.2)) * (0.6 + 0.4 * Math.sin(t * 8)); clockGlow.visible = t < T.phone2 || t > T.so - 0.5;
  sigRings.forEach((r, i) => { const u = ((t - T.bcast) * 0.6 + i / 4) % 1; const on = t > T.bcast - 0.2 && t < T.phone2 - 0.2;
    r.visible = on && u >= 0; r.position.copy(heroPos); r.scale.setScalar(0.5 + u * 9); r.material.opacity = (1 - u) * 0.8; r.quaternion.copy(camera.quaternion); });
  // the four satellites, signal lines + pulses (satellite 1 highlighted during the timing beat)
  const fk = smooth(span(t, T.phone2 - 0.3, T.phone2 + 0.3)) * (1 - smooth(span(t, T.but, T.but + 0.4)));
  four.forEach(m => m.visible = fk > 0.02);
  const timingK = span(t, T.light - 0.2, T.light) * (1 - span(t, C1 - 0.3, C1));
  lines4.forEach((l, i) => { l.material.opacity = fk * (timingK > 0.01 && i > 0 ? 0.25 : 0.9) * (t > C1 - 0.3 ? 0.5 : 1); l.visible = fk > 0.02; });
  pulses.forEach((p, i) => { const tr = (t - T.light) / (T.delay - T.light);
    if (timingK > 0.01) { p.visible = i === 0 && tr >= 0 && tr <= 1.05; p.position.copy(SAT4[0]).lerp(SYD, Math.min(1, tr)); p.scale.setScalar(1.6); return; }
    const u = ((t - T.phone2) * 0.7 + i * 0.23) % 1; p.visible = fk > 0.2 && t < T.light - 0.2; p.position.copy(SAT4[i]).lerp(SYD, u); p.scale.setScalar(1); });
  // circles 1-2-3-4, candidate points, pin
  const endK = 1 - smooth(span(t, T.but, T.but + 0.4));
  circles.forEach(({ tube }, i) => { const st = [C1, C2, C3, C4][i]; const k = smooth(span(t, st - 0.1, st + 0.5)) * endK; tube.material.opacity = k; tube.visible = k > 0.01;
    tube.geometry.setDrawRange(0, Math.floor(tube.geometry.index.count * Math.min(1, k * 1.15) / 6) * 6); });
  cands.forEach((m, i) => { const on = smooth(span(t, C2 + 0.3, C2 + 0.5)) * (i === 0 ? 1 : 1 - smooth(span(t, C3 + 0.2, C3 + 0.5))) * endK * (t < T.where - 0.1 ? 1 : 0);
    m.visible = on > 0.01; m.scale.setScalar(on * (1 + 0.2 * Math.sin(t * 9))); });
  const pk = easeOut(span(t, T.where - 0.3, T.where + 0.1)) * endK; pin.scale.setScalar(Math.max(0.001, pk)); pin.visible = pk > 0.01;
  // gravity grid beat
  const gk = smooth(span(t, T.gravity - 0.6, T.gravity)) * (1 - smooth(span(t, T.ignore - 1.0, T.ignore - 0.5)));
  grid.material.opacity = 0.55 * gk; grid.visible = gridSat.visible = gk > 0.01;
  earth.position.y = cloudSph.position.y = atmo.position.y = atmoIn.position.y = lerp(0, -9 - 60 / 5.2 + 60 / 45 + ER * 0.6, gk);
  gridSat.position.set(Math.cos(t * 0.15) * OR, gridSat.position.y, Math.sin(t * 0.15) * OR * 0.2);
  // overlays
  packet.style.opacity = smooth(span(t, T.bcast + 0.1, T.bcast + 0.4)) * (1 - smooth(span(t, T.phone2 - 0.5, T.phone2 - 0.2)));
  timing.style.opacity = timingK; { const tr = Math.min(1, Math.max(0, (t - T.light) / (T.delay - T.light))); document.getElementById('arr').innerHTML = fmt(43200 + 0.0673 * tr, 0).replace(/<[^>]+>/g, '');
    document.getElementById('calc').style.opacity = smooth(span(t, T.how - 0.3, T.how)); }
  const si = STEPS.reduce((k, [st], i) => t >= st - 0.05 ? i : k, -1);
  steps.style.opacity = (si >= 0 ? 1 : 0) * (1 - smooth(span(t, T.where - 0.3, T.where))); if (si >= 0) stepTxt.innerHTML = `<span style="color:#fff;font-weight:900;font-size:42px">${STEPS[si][1]}</span>`;
  const ck = smooth(span(t, T.fast - 0.3, T.fast + 0.1)) * (1 - smooth(span(t, T.ignore - 0.8, T.ignore - 0.5)));
  clocks.style.opacity = ck; const day = 86400 * smooth(span(t, T.fast - 0.2, T.n38 + 1.2));
  document.getElementById('b1').style.opacity = smooth(span(t, T.fast + 0.1, T.fast + 0.4)); document.getElementById('b2').style.opacity = smooth(span(t, T.fast + 0.6, T.fast + 0.9));
  document.getElementById('b3').style.opacity = smooth(span(t, T.n38 - 0.2, T.n38 + 0.2));
  document.getElementById('cg').innerHTML = fmt(day, 0); document.getElementById('cs').innerHTML = fmt(day, Math.round(38 * day / 86400));

  cam(t); camera.updateMatrixWorld();
  { const near = camera.position.distanceTo(heroPos) < 15; satM.bus.roughness = near ? 0.3 : 0.8; satM.bus.metalness = near ? 1 : 0.3; satM.panel.roughness = near ? 0.2 : 0.85; satM.bus.color.setScalar(near ? 1 : 0.35); satM.panel.color.setScalar(near ? 1 : 0.5); satM.white.color.set(near ? '#a9aeb4' : '#4a4d52'); }
  { const cp = camera.position; carBody.visible = !(Math.abs(cp.x - car.position.x) < 0.98 && cp.y < 1.7 && Math.abs(cp.z - 0.15) < 2.15); cabin.visible = !carBody.visible; }
  sunV.copy(SUNDIR).transformDirection(camera.matrixWorldInverse);
  if (earthM.userData.sh) earthM.userData.sh.uniforms.sunView.value.copy(sunV); atmo.material.uniforms.sunView.value.copy(sunV);
  const vis = (a, b, fa = 0.25, fb = 0.25) => span(t, a, a + fa) * (1 - span(t, b - fb, b));
  showLabel('far', heroPos, [0, -380], vis(T.about + 0.6, T.atomic - 0.6));
  showLabel('atomic', hero.localToWorld(V(0, 0.3, 0)), [0, -340], vis(T.atomic - 0.1, T.bcast));
  showLabel('light', SAT4[0].clone().lerp(SYD, 0.5), [0, 260], vis(T.light - 0.1, C1 - 0.3));
  showLabel('you', SYD, [0, 300], vis(T.where, T.but));
  showLabel('weak', gridSat.position, [0, -260], vis(T.gravity, T.fast - 0.2));
  showLabel('drift', phone.localToWorld(V(0.02, 0.02, 0)), [0, -500], vis(T.ten - 0.3, T.so - 0.4));
  showLabel('tune', hero.localToWorld(V(0, 0.3, 0)), [0, -380], vis(T.so + 0.2, T.einstein - 0.4));
  showLabel('road', V(car.position.x, 1.2, -1), [0, -360], vis(T.road - 0.1, T.end));
});
