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

// ---------- detailed props (v2 look) ----------
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
export function rbox(w, h, d, r, m, x, y, z, parent = scene) {
  const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2, h / 2, d / 2) * 0.999), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; parent.add(b); return b;
}
// a cut surface: flat colour with an engineering hatch drawn in screen space (used as a BackSide "cap" for cut-away solids)
export function hatchMat(color = '#d9dee4', clip = []) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, clippingPlanes: clip });
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>',
    '#include <dithering_fragment>\n if (mod(gl_FragCoord.x + gl_FragCoord.y, 11.0) < 1.6) gl_FragColor.rgb *= 0.78;'); };
  return m;
}
// a coil spring along +y, from y=0 to y=len
export function springGeo(r, len, turns, wire) {
  const pts = []; for (let i = 0; i <= turns * 24; i++) { const a = i / 24 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r, i / (turns * 24) * len, Math.sin(a) * r)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 24, wire, 8);
}
// a modern hatchback, ~4 m long, built from an extruded, heavily bevelled side profile. Front faces +x.
// returns { group, mats } — mats can be faded for an x-ray look.
export function hatchback(color = '#c8322b', { plate = 'XPL·04N' } = {}) {
  const g = new THREE.Group(), mats = [];
  const M = (o) => { const m = mat({ ...o, transparent: true }); mats.push(m); return m; };
  const paint = (() => { const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.08, transparent: true }); mats.push(m); return m; })();
  const glass = M({ color: '#0f1820', roughness: 0.04, metalness: 0.9, envMapIntensity: 1.6 });
  const trim = M({ color: '#17191c', roughness: 0.55 }), chrome = M({ color: '#d7dce1', metalness: 1, roughness: 0.18 });
  const tyreM = M({ color: '#1b1c1e', roughness: 0.85 }), rimM = M({ color: '#b9c0c7', metalness: 1, roughness: 0.28 });
  const hl = M({ color: '#f4f7fb', emissive: '#ffffff', emissiveIntensity: 0.25, roughness: 0.1, metalness: 0.5 });
  const tl = M({ color: '#7d0e0e', emissive: '#ff2414', emissiveIntensity: 0.6, roughness: 0.15 });
  const W2 = 0.86;   // half width of the flat side
  // side profile (x along the car, y up), wheel arches cut in
  const s = new THREE.Shape();
  s.moveTo(-1.92, 0.36); s.lineTo(-1.98, 0.62); s.quadraticCurveTo(-2.0, 0.98, -1.93, 1.06);
  s.lineTo(-1.74, 1.42); s.quadraticCurveTo(-1.66, 1.53, -1.45, 1.54); s.lineTo(0.15, 1.54);
  s.quadraticCurveTo(0.35, 1.53, 0.5, 1.4); s.lineTo(1.02, 1.0); s.quadraticCurveTo(1.12, 0.94, 1.3, 0.93);
  s.lineTo(1.82, 0.88); s.quadraticCurveTo(2.0, 0.85, 2.02, 0.68); s.lineTo(2.0, 0.42); s.quadraticCurveTo(1.98, 0.34, 1.86, 0.33);
  s.lineTo(1.74, 0.33); s.absarc(1.3, 0.34, 0.44, 0, Math.PI, false); s.lineTo(-0.81, 0.33); s.absarc(-1.25, 0.34, 0.44, 0, Math.PI, false);
  s.lineTo(-1.8, 0.33); s.quadraticCurveTo(-1.9, 0.33, -1.92, 0.36);
  const bg = new THREE.ExtrudeGeometry(s, { depth: W2 * 2, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.12, bevelSegments: 8, curveSegments: 32 });
  bg.translate(0, 0, -W2); bg.deleteAttribute('uv'); const bgS = mergeVertices(bg, 1e-4); bgS.computeVertexNormals(); const body = new THREE.Mesh(bgS, paint); g.add(body);
  // glasshouse: side windows, windscreen, rear glass (slightly proud of the paint)
  const win = new THREE.Shape(); win.moveTo(-1.66, 1.1); win.lineTo(-1.56, 1.38); win.quadraticCurveTo(-1.5, 1.45, -1.38, 1.45); win.lineTo(0.12, 1.45);
  win.quadraticCurveTo(0.28, 1.44, 0.4, 1.36); win.lineTo(0.86, 1.06); win.lineTo(-1.66, 1.06);
  for (const side of [1, -1]) { const wg = new THREE.ShapeGeometry(win, 12); const w = new THREE.Mesh(wg, glass); w.position.z = side * (W2 + 0.122); if (side < 0) w.rotation.y = Math.PI, w.scale.x = -1; g.add(w);
    // B and C pillars
    for (const px of [-0.6, -1.5]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.42), trim); p.position.set(px + (px < -1 ? 0.02 : 0), 1.25, side * (W2 + 0.124)); if (side < 0) p.rotation.y = Math.PI; g.add(p); }
    // door seams, handles, sill trim
    for (const sx of [-0.62, 0.62]) { const sm = new THREE.Mesh(new THREE.PlaneGeometry(0.008, 0.62), trim); sm.position.set(sx, 0.72, side * (W2 + 0.123)); if (side < 0) sm.rotation.y = Math.PI; g.add(sm); }
    for (const hx of [-0.35, 0.35]) { const h = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.035, 0.03, 2, 0.012), chrome); h.position.set(hx, 0.98, side * (W2 + 0.125)); g.add(h); }
    const sill = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.08, 0.05, 2, 0.02), trim); sill.position.set(0.02, 0.4, side * (W2 + 0.1)); g.add(sill);
    // mirror
    const mir = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.1, 0.16, 3, 0.04), paint); mir.position.set(0.78, 1.12, side * (W2 + 0.2)); g.add(mir);
  }
  // windscreen + rear glass: quads laid on the (bevel-offset) profile lines
  const glassQuad = (x0, y0, x1, y1, w) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = dy / l, ny = -dx / l, o = 0.1;
    const pts = [[x0 + nx * o, y0 + ny * o, -w], [x1 + nx * o, y1 + ny * o, -w], [x1 + nx * o, y1 + ny * o, w], [x0 + nx * o, y0 + ny * o, w]];
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap(i => pts[i]), 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, glass); m.material.side = THREE.DoubleSide; g.add(m); return m; };
  glassQuad(1.0, 1.02, 0.52, 1.38, W2 - 0.04); glassQuad(-1.75, 1.4, -1.92, 1.08, W2 - 0.06);
  // lights, grille, bumpers, plate
  for (const z of [0.62, -0.62]) { const h = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.12, 0.38, 3, 0.03), hl); h.position.set(1.98, 0.78, z); g.add(h);
    const t = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.14, 0.34, 3, 0.03), tl); t.position.set(-1.98, 0.98, z); g.add(t); }
  const gr = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.16, 0.9, 3, 0.03), trim); gr.position.set(2.03, 0.55, 0); g.add(gr);
  for (const x of [2.0, -1.95]) { const b = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.14, W2 * 2 + 0.2, 3, 0.05), trim); b.position.set(x, 0.38, 0); g.add(b); }
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.13), M({ map: TX.text(plate, { w: 512, h: 150, bg: '#f2f2ee', fg: '#111', font: '800 96px Montserrat, sans-serif' }), roughness: 0.4 }));
  pl.position.set(-2.035, 0.62, 0); pl.rotation.y = -Math.PI / 2; g.add(pl);
  // wheels: tyre (lathe of a rounded section) + 5-spoke alloy
  const tp = []; for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + i / 16 * Math.PI; tp.push(new THREE.Vector2(0.24 + Math.cos(a) * 0.1, Math.sin(a) * 0.11)); }
  const tyreG = new THREE.LatheGeometry([new THREE.Vector2(0.235, -0.11), ...tp, new THREE.Vector2(0.235, 0.11)], 48);
  const wheels = [];
  for (const [x, z] of [[-1.25, 1], [1.3, 1], [-1.25, -1], [1.3, -1]]) {
    const wg = new THREE.Group(); wg.position.set(x, 0.34, z * (W2 + 0.02)); wg.rotation.x = Math.PI / 2; g.add(wg); wheels.push(wg);
    wg.add(new THREE.Mesh(tyreG, tyreM));
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.16, 40, 1, true), rimM); wg.add(rim);
    const face = new THREE.Group(); face.position.y = z * 0.075; wg.add(face);
    face.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 24), rimM));
    for (let k = 0; k < 5; k++) { const sp = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.03, 0.05, 2, 0.012), rimM); const a = k / 5 * Math.PI * 2; sp.position.set(Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12); sp.rotation.y = -a; face.add(sp); }
    const dark = new THREE.Mesh(new THREE.CircleGeometry(0.23, 40), trim); dark.rotation.x = -Math.PI / 2 * z; dark.position.y = z * 0.01; wg.add(dark);
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { group: g, mats, paint, wheels, W2: W2 + 0.12 };
}
// eucalyptus: a pale, kinked trunk with branches and several loose, drooping canopy clumps
export function gumTree(x, z, s = 1, parent = scene) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  const barkM = mat({ color: '#d9d0c0', roughness: 0.75 });
  const pts = [V(0, 0, 0), V(0.08, 1.2, 0.03), V(-0.05, 2.3, 0.08), V(0.1, 3.3, -0.04)];
  const tr = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.16, 10), barkM); g.add(tr);
  const tops = [];
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + rnd(), h = 2.2 + i * 0.35; const end = V(Math.cos(a) * (1.0 + rnd() * 0.5), h + 0.9 + rnd() * 0.5, Math.sin(a) * (1.0 + rnd() * 0.5));
    const br = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0.02, h, 0), V(end.x * 0.5, h + 0.6, end.z * 0.5), end]), 8, 0.06, 6), barkM); g.add(br); tops.push(end); }
  tops.push(V(0.1, 3.9, 0));
  for (const p of tops) bush(p.x, p.y + 0.2, p.z, 0.75, 7, g, true);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
