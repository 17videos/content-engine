// Shared building blocks for "world" explainer scenes: textures, materials, props, plants, clouds, camera paths.
import * as THREE from 'three';
import { scene, camera, aimShadow, canvasTex, speckle, rnd, mat, lerp, ease, clamp01 } from './base.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export function box(w, h, d, m, x, y, z, parent = scene) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; parent.add(b); return b;
}
export function cyl(rt, rb, h, m, x, y, z, parent = scene, seg = 32) {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); c.position.set(x, y, z); c.castShadow = c.receiveShadow = true; parent.add(c); return c;
}
export const shadowAll = (o) => o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });

// ---------- textures ----------
export const TX = {
  grass: () => canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#5f8f3a'; c.fillRect(0, 0, w, h); speckle(c, w, h, 9000, ['#4c7a2c', '#78a84a', '#3e6a26', '#8cbc58'], 3); }, [40, 40]),
  concrete: (rep = [3, 2], grid = 2) => canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#c9c4ba'; c.fillRect(0, 0, w, h); speckle(c, w, h, 7000, ['#b3ada2', '#dcd7cd', '#a39d92'], 2);
    c.strokeStyle = 'rgba(90,85,78,0.5)'; c.lineWidth = 3; for (let i = 0; i <= grid; i++) { c.beginPath(); c.moveTo(0, i * h / grid); c.lineTo(w, i * h / grid); c.stroke(); c.beginPath(); c.moveTo(i * w / grid, 0); c.lineTo(i * w / grid, h); c.stroke(); } }, rep),
  asphalt: (rep = [6, 6]) => canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#4a4c50'; c.fillRect(0, 0, w, h); speckle(c, w, h, 14000, ['#3a3c40', '#5e6166', '#6d7075', '#2f3134'], 2); }, rep),
  boards: (rep = [8, 4.8]) => canvasTex(256, 512, (c, w, h) => { const n = 8, bh = h / n;
    for (let i = 0; i < n; i++) { const g = c.createLinearGradient(0, i * bh, 0, (i + 1) * bh); g.addColorStop(0, '#d8cfbb'); g.addColorStop(0.12, '#f3ecdc'); g.addColorStop(1, '#ebe3d0');
      c.fillStyle = g; c.fillRect(0, i * bh, w, bh); c.fillStyle = 'rgba(60,50,35,0.35)'; c.fillRect(0, (i + 1) * bh - 3, w, 3); }
    speckle(c, w, h, 1500, ['#cfc6b2', '#fffaf0'], 2); }, rep),
  brick: (rep = [6, 6]) => canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#d8d2c8'; c.fillRect(0, 0, w, h); const rows = 8, cols = 4;
    for (let r = 0; r < rows; r++) for (let k = -1; k < cols + 1; k++) { const x = (k + (r % 2) * 0.5) * w / cols, y = r * h / rows;
      c.fillStyle = ['#a4553a', '#b0603f', '#97492f', '#b86a48'][(rnd() * 4) | 0]; c.fillRect(x + 4, y + 4, w / cols - 8, h / rows - 8); }
    speckle(c, w, h, 4000, ['#6e3322', '#c98366'], 2); }, rep),
  tiles: (rep = [10, 4]) => canvasTex(512, 512, (c, w, h) => { const rows = 8, cols = 6; c.fillStyle = '#7a3220'; c.fillRect(0, 0, w, h);
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols + 1; k++) { const x = (k + (r % 2) * 0.5) * w / cols, y = r * h / rows;
      const g = c.createLinearGradient(0, y, 0, y + h / rows); g.addColorStop(0, '#b65a3a'); g.addColorStop(1, '#8a3a24'); c.fillStyle = g;
      c.beginPath(); c.roundRect(x - w / cols / 2 + 3, y + 2, w / cols - 6, h / rows - 2, 10); c.fill(); } speckle(c, w, h, 2500, ['#5e2618', '#c46a48'], 2); }, rep),
  leaf: () => canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#3f6e2a'; c.fillRect(0, 0, w, h); speckle(c, w, h, 3000, ['#2f5a1e', '#5d9440', '#4a7f30', '#76ad52'], 6); }, [2, 2]),
  gumLeaf: () => canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#6f8a5a'; c.fillRect(0, 0, w, h); speckle(c, w, h, 3000, ['#5a7548', '#8aa070', '#4d6640', '#a3b48a'], 6); }, [2, 2]),
  text: (txt, { w = 512, h = 256, bg = null, fg = '#20262c', font = '800 150px Montserrat, sans-serif' } = {}) => canvasTex(w, h, (c) => {
    if (bg) { c.fillStyle = bg; c.fillRect(0, 0, w, h); } c.fillStyle = fg; c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2, h / 2 + 6); }),
};

// ---------- plants, clouds ----------
let leafM = null, gumM = null;
export function bush(x, y, z, r, n, parent = scene, gum = false) {
  if (!leafM) { leafM = mat({ map: TX.leaf(), roughness: 0.9, flatShading: true }); gumM = mat({ map: TX.gumLeaf(), roughness: 0.9, flatShading: true }); }
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r * (0.55 + rnd() * 0.45), 1), gum ? gumM : leafM);
    m.position.set((rnd() - 0.5) * r * 1.6, (rnd() - 0.2) * r * 0.9, (rnd() - 0.5) * r * 1.2); m.castShadow = m.receiveShadow = true; g.add(m); }
  return g;
}
const trunkM = mat({ color: '#6b4a2f', roughness: 0.9 }), gumTrunkM = mat({ color: '#cfc6b6', roughness: 0.8 });
export function tree(x, z, s = 1, gum = false) {
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * s, 0.16 * s, 2.6 * s, 10), gum ? gumTrunkM : trunkM); tr.position.set(x, 1.3 * s, z); tr.castShadow = true; scene.add(tr);
  return bush(x, 3.1 * s, z, 1.0 * s, 9, scene, gum);
}
export function clouds(list = [[-40, 34, 60], [25, 48, 75], [70, 26, 55], [-80, 55, 70], [0, 70, 60]], z = -150, facing = 0) {
  const ct = canvasTex(512, 256, (c, w, h) => { for (let i = 0; i < 26; i++) { const x = w * (0.15 + rnd() * 0.7), y = h * (0.45 + rnd() * 0.25), r = 40 + rnd() * 70;
    const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } });
  const grp = new THREE.Group(); grp.rotation.y = facing; scene.add(grp);
  for (const [x, y, s] of list) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s / 2), new THREE.MeshBasicMaterial({ map: ct, transparent: true, depthWrite: false, fog: false, opacity: 0.95, toneMapped: false }));
    m.position.set(x, y, z); grp.add(m); }
  return grp;
}
export function ground(m) { const g = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), m || mat({ map: TX.grass(), roughness: 1 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g); return g; }

// ---------- camera path ----------
// keys: [{ t, pos: Vector3, look: Vector3, fov? }]. Between keys: eased, distance interpolated on a log scale
// (so big push-ins and pull-backs feel even), direction blended.
export function camPath(keys) {
  return (t) => {
    let i = 0; while (i < keys.length - 1 && t >= keys[i + 1].t) i++;
    const A = keys[i], B = keys[Math.min(i + 1, keys.length - 1)];
    const hold = A.hold ?? 0;   // a key can hold before moving on
    const u = B === A ? 0 : ease(clamp01((t - A.t - hold) / Math.max(0.001, B.t - A.t - hold)));
    const look = A.look.clone().lerp(B.look, u);
    const dA = A.pos.clone().sub(A.look), dB = B.pos.clone().sub(B.look);
    const lA = dA.length(), lB = dB.length(), dist = Math.exp(lerp(Math.log(lA), Math.log(lB), u));
    const dir = dA.normalize().lerp(dB.normalize(), u).normalize();
    const pos = look.clone().add(dir.multiplyScalar(dist));
    const drift = A.drift ?? 0;   // slow push/drift while holding
    if (drift) pos.add(look.clone().sub(pos).multiplyScalar(drift * clamp01((t - A.t) / Math.max(0.001, B.t - A.t)) * (1 - u)));
    camera.position.copy(pos); camera.lookAt(look);
    camera.fov = lerp(A.fov ?? 30, B.fov ?? 30, u); camera.near = Math.max(0.002, dist * 0.02); camera.far = Math.max(600, dist * 2.5); camera.updateProjectionMatrix();
    aimShadow(look.toArray(), Math.min(60, Math.max(0.1, dist * 0.6)));
    return { pos, look, dist };
  };
}
