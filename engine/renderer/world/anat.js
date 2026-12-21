// Organic building blocks for anatomy scenes: variable-radius swept tubes (fingers, vessels, cells),
// smooth 3D noise, noise-displaced blobs, biconcave red blood cells, spiky platelets, a jointed hand,
// and a GLSL noise snippet for procedural tissue shaders. Everything is deterministic (frames render out of order).
import * as THREE from 'three';
import { canvasTex, rnd } from './base.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
export const smoothIco = (r, d) => { const g = new THREE.IcosahedronGeometry(r, d); g.deleteAttribute('normal'); g.deleteAttribute('uv'); return mergeVertices(g); };

export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const phys = (o) => new THREE.MeshPhysicalMaterial(o);

// ---------- smooth value noise (deterministic) ----------
function h3(x, y, z) { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
const sm = (t) => t * t * (3 - 2 * t);
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
  const L = (a, b, k) => a + (b - a) * k;
  const c = (dx, dy, dz) => h3(xi + dx, yi + dy, zi + dz);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), xf), L(c(0, 1, 0), c(1, 1, 0), xf), yf), L(L(c(0, 0, 1), c(1, 0, 1), xf), L(c(0, 1, 1), c(1, 1, 1), xf), yf), zf) * 2 - 1;
}
export function fbm3(x, y, z, oct = 4) { let a = 0.5, s = 0, f = 1; for (let i = 0; i < oct; i++) { s += a * noise3(x * f, y * f, z * f); f *= 2.03; a *= 0.5; } return s; }

// ---------- swept tube with a radius profile ----------
// pts: control points; rad(u) radius along 0..1; opts: up (fixed frame reference, avoids twisting), ell [n,b] cross-section scale,
// seg/sides resolution, capStart/capEnd (rounded ends over a fraction of length), wob (radial noise amplitude)
export const roundK = (u, e) => (u >= e ? 1 : Math.sqrt(Math.max(0, 1 - (1 - u / e) ** 2)));
export function sweep(pts, rad, { up = V3(0, 1, 0), ell = [1, 1], seg = 48, sides = 14, capStart = 0, capEnd = 0, wob = 0, wobF = 8, seed = 0, curve = null } = {}) {
  const cv = curve || new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const pos = [], uv = [], idx = [];
  const T = V3(), N = V3(), B = V3(), P = V3();
  for (let i = 0; i <= seg; i++) {
    const u = i / seg; cv.getPointAt(u, P); cv.getTangentAt(u, T).normalize();
    N.copy(up).addScaledVector(T, -up.dot(T)); if (N.lengthSq() < 1e-6) N.set(1, 0, 0).addScaledVector(T, -T.x); N.normalize(); B.crossVectors(T, N);
    let r = rad(u); if (capStart) r *= roundK(u, capStart); if (capEnd) r *= roundK(1 - u, capEnd);
    for (let j = 0; j <= sides; j++) {
      const a = j / sides * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const w = wob ? 1 + wob * noise3(u * wobF + seed, ca * 1.5 + seed * 3, sa * 1.5) : 1;
      pos.push(P.x + (N.x * ca * ell[0] + B.x * sa * ell[1]) * r * w, P.y + (N.y * ca * ell[0] + B.y * sa * ell[1]) * r * w, P.z + (N.z * ca * ell[0] + B.z * sa * ell[1]) * r * w);
      uv.push(u, j / sides);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) { const a = i * (sides + 1) + j, b = a + sides + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  g.userData.curve = cv; g.userData.ringCount = seg + 1; g.userData.sides = sides; return g;
}
// reveal a sweep from its start: k in 0..1
export function grow(mesh, k) { const g = mesh.geometry; const s = g.userData.sides; const n = Math.floor((g.userData.ringCount - 1) * Math.max(0, Math.min(1, k))); g.setDrawRange(0, n * s * 6); mesh.visible = n > 0; }

// ---------- noise-displaced blob (cells, lobules, crust) ----------
export function blobGeo(r = 1, detail = 4, amp = 0.15, freq = 2, seed = 0, scale = [1, 1, 1]) {
  const g = smoothIco(r, detail); const p = g.attributes.position; const v = V3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize(); const d = 1 + amp * fbm3(n.x * freq + seed, n.y * freq + seed * 1.7, n.z * freq - seed, 3);
    v.multiplyScalar(d); p.setXYZ(i, v.x * scale[0], v.y * scale[1], v.z * scale[2]); }
  g.computeVertexNormals(); return g;
}
// per-frame wobble of a blob (stateless: a function of t); base = Float32Array copy of the rest positions
export function wobble(mesh, base, t, amp, freq = 2.2, speed = 1, pseudo = null) {
  const p = mesh.geometry.attributes.position; const v = V3(), n = V3();
  for (let i = 0; i < p.count; i++) {
    v.set(base[i * 3], base[i * 3 + 1], base[i * 3 + 2]); const L = v.length(); n.copy(v).divideScalar(L || 1);
    let d = 1 + amp * noise3(n.x * freq + t * speed, n.y * freq - t * speed * 0.7, n.z * freq + 5.3);
    if (pseudo) { const k = n.dot(pseudo.dir); if (k > pseudo.cos) d += pseudo.len * Math.pow((k - pseudo.cos) / (1 - pseudo.cos), 1.6); }
    p.setXYZ(i, v.x * d, v.y * d, v.z * d);
  }
  p.needsUpdate = true; mesh.geometry.computeVertexNormals();
}

// ---------- red blood cell: true biconcave disc (Evans-Fung profile), thin axis = y ----------
export function rbcGeo(R = 0.05, seg = 40) {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.6)); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const rr = Math.min(1, Math.hypot(x, z));
    const h = Math.sqrt(Math.max(0, 1 - rr * rr)) * (0.207 + 2.0 * rr * rr - 1.12 * rr ** 4); p.setXYZ(i, x * R, Math.sign(y) * h * 0.5 * R, z * R); }
  g.computeVertexNormals(); return g;
}
// platelet: resting = smooth lens; activated = spiky (morph target 0)
export function plateletGeo(r = 0.028, spikes = 11, seed = 1) {
  const g = smoothIco(1, 3); const p = g.attributes.position; const rest = [], act = []; const v = V3();
  const dirs = Array.from({ length: spikes }, (_, i) => V3(noise3(i * 3.1 + seed, 1, 2), noise3(2, i * 2.7 + seed, 5), noise3(7, 3, i * 1.9 + seed)).normalize());
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize();
    rest.push(v.x * r, v.y * r * 0.4, v.z * r);
    let d = 1 + 0.12 * noise3(v.x * 3 + seed, v.y * 3, v.z * 3); for (const s of dirs) { const k = v.dot(s); if (k > 0.86) d += 1.3 * Math.pow((k - 0.86) / 0.14, 2.2); }
    act.push(v.x * r * 0.85 * d, v.y * r * 0.85 * d, v.z * r * 0.85 * d); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(rest, 3)); g.morphAttributes.position = [new THREE.Float32BufferAttribute(act, 3)];
  g.computeVertexNormals(); return g;
}
// rod bacterium with spinning flagella (returns group; spin with g.userData.fl.rotation.x)
export function bacterium(m, flM, len = 0.07, r = 0.017) {
  const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 14), m); body.rotation.z = Math.PI / 2; g.add(body);
  const fl = new THREE.Group(); fl.position.x = -len / 2 - r * 0.6; g.add(fl);
  for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i <= 24; i++) { const s = i / 24; pts.push(V3(-s * len * 1.7, Math.sin(s * 14 + k * 2.1) * r * 0.7 * s + (k - 1) * r * 0.5 * s, Math.cos(s * 14 + k * 2.1) * r * 0.7 * s)); }
    fl.add(new THREE.Mesh(sweep(pts, () => r * 0.12, { seg: 40, sides: 5 }), flM)); }
  g.userData.fl = fl; return g;
}

// ---------- textures ----------
export const skinBump = () => canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#808080'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { const v = 100 + rnd() * 70 | 0; c.fillStyle = `rgb(${v},${v},${v})`; c.globalAlpha = 0.35; c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); }
  c.globalAlpha = 0.5; for (let i = 0; i < 700; i++) { c.fillStyle = '#4a4a4a'; c.beginPath(); c.arc(rnd() * w, rnd() * h, 0.8 + rnd() * 1.2, 0, 7); c.fill(); }
  c.strokeStyle = 'rgba(70,70,70,0.35)'; c.lineWidth = 1; for (let i = 0; i < 160; i++) { const x = rnd() * w, y = rnd() * h, a = rnd() * 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 30, y + Math.sin(a) * 30); c.stroke(); }
  c.globalAlpha = 1; }, [6, 6], false);
export const skinTone = () => canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 120; i++) { const x = rnd() * w, y = rnd() * h, r = 10 + rnd() * 30; const gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rnd() > 0.5 ? 'rgba(235,170,160,0.16)' : 'rgba(255,240,225,0.2)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); } }, [3, 3]);

// ---------- a jointed human hand (palm down, fingers toward +x, thumb toward +z) ----------
// flex: per finger [mcp, pip, dip] bend in radians (downward); returns { group, tips[], joints[], dorsal(i) }
export function buildHand({ skinM, nailM, flex = [[0.2, 0.3, 0.2], [0.2, 0.3, 0.2], [0.2, 0.3, 0.2], [0.2, 0.3, 0.2]], thumb = [0.4, 0.3], spread = 0.06, forearm = 0.22, sleeveM = null } = {}) {
  const g = new THREE.Group();
  // back of the hand: a superellipsoid (rounded, slightly domed), knuckle bumps, tendons
  { const pg = new THREE.SphereGeometry(1, 48, 32); const p = pg.attributes.position; const sp = (a, e) => Math.sign(a) * Math.pow(Math.abs(a), e);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      let X = sp(x, 0.55) * 0.05, Y = sp(y, 0.8) * (y > 0 ? 0.016 : 0.011), Z = sp(z, 0.6) * 0.043; Y += 0.004 * (1 - Math.min(1, Math.abs(Z) / 0.043)) * (y > 0 ? 1 : 0); Z *= 1 + 0.08 * (X / 0.05);
      if (y > 0) for (const fz of [0.031, 0.011, -0.009, -0.028]) { const dz = Z - fz * 0.95; Y += 0.0042 * Math.exp(-(((X - 0.038) / 0.009) ** 2) - (dz / 0.0075) ** 2) * Math.pow(Math.max(0, y), 0.5);
        Y += 0.0016 * Math.exp(-((dz / 0.0028) ** 2)) * Math.max(0, Math.min(1, (X + 0.035) / 0.03)) * Math.max(0, Math.min(1, (0.036 - X) / 0.01)) * Math.pow(Math.max(0, y), 0.5); }
      p.setXYZ(i, X, Y, Z); }
    pg.computeVertexNormals(); const palm = new THREE.Mesh(pg, skinM); palm.position.set(0, 0.012, 0); g.add(palm); }
  const fingers = [{ z: 0.031, L: [0.046, 0.027, 0.021], r: 0.0094 }, { z: 0.011, L: [0.05, 0.031, 0.022], r: 0.0096 }, { z: -0.009, L: [0.047, 0.029, 0.021], r: 0.0091 }, { z: -0.028, L: [0.037, 0.022, 0.019], r: 0.0081 }];
  const tips = [], joints = [], dirs = [];
  const fM = skinM.clone(); fM.vertexColors = true;
  fingers.forEach((f, i) => {
    const K = V3(0.04, 0.014, f.z); let ang = 0; const sz = (i - 1.2) * spread; const pts = [V3(0.012, 0.013, f.z * 0.92), V3(0.028, 0.014, f.z * 0.96), K.clone()]; const J = [K.clone()]; let P = K.clone();
    const segD = [];
    for (let s = 0; s < 3; s++) { ang += flex[i][s]; const d = V3(Math.cos(ang) * Math.cos(sz), -Math.sin(ang), Math.cos(ang) * Math.sin(sz)); const Q = P.clone().addScaledVector(d, f.L[s]);
      pts.push(P.clone().addScaledVector(d, f.L[s] * 0.22)); pts.push(P.clone().addScaledVector(d, f.L[s] * 0.78)); pts.push(Q.clone()); J.push(Q.clone()); P = Q; dirs[i] = d; segD.push(d); }
    const L0 = K.distanceTo(pts[0]); const Ltot = L0 + f.L[0] + f.L[1] + f.L[2]; const at = [L0 / Ltot, (L0 + f.L[0]) / Ltot, (L0 + f.L[0] + f.L[1]) / Ltot];
    // phalanges taper and narrow slightly between joints; joints are a touch wider
    const rad = (u) => { let r = f.r * (1.1 - 0.22 * u); for (const a of at) r *= 1 + 0.07 * Math.exp(-(((u - a) / 0.03) ** 2)); for (let k = 0; k < 2; k++) { const m = (at[k] + at[k + 1]) / 2; r *= 1 - 0.05 * Math.exp(-(((u - m) / 0.06) ** 2)); } return r; };
    const geo = sweep(pts, rad, { up: V3(0, 0, 1), ell: [1.1, 0.88], seg: 170, sides: 28, capEnd: 0.085 });
    // sculpt: dorsal knuckle domes + wrinkles, palmar creases + fingertip pad, warmer knuckles and tip
    { const S = V3(-Math.sin(sz), 0, Math.cos(sz)).normalize(); const p = geo.attributes.position, uvA = geo.attributes.uv, n = geo.attributes.normal; const cols = new Float32Array(p.count * 3);
      const T = V3(), D = V3(), N = V3(), g2 = (x, w) => Math.exp(-((x / w) ** 2));
      for (let k = 0; k < p.count; k++) { const u = uvA.getX(k); geo.userData.curve.getTangentAt(Math.min(1, Math.max(0, u)), T); D.crossVectors(S, T).normalize(); N.fromBufferAttribute(n, k);
        const dd = N.dot(D), dorsal = Math.max(0, dd), palm = Math.max(0, -dd);
        let disp = 0, red = 0, dark = 0;
        at.forEach((a, j) => { const kn = j === 0 ? 0.1 : 0.065; disp += f.r * kn * g2(u - a, 0.04) * dorsal ** 1.5; disp -= f.r * 0.06 * g2(u - a - 0.005, 0.01) * palm;
          red += 0.55 * g2(u - a, 0.035) * dorsal;
          if (j > 0) for (const o of [-0.016, -0.006, 0.006, 0.016]) dark += 0.45 * g2(u - a - o, 0.0035) * Math.max(0, dd - 0.45) * (1 - Math.abs(o) * 25); });
        disp += f.r * 0.1 * g2(u - (at[2] + 1) / 2 - 0.04, 0.07) * palm; red += 0.7 * g2(u - 0.97, 0.06) + 0.25 * g2(u - (at[2] + 1) / 2, 0.08) * palm;
        p.setXYZ(k, p.getX(k) + N.x * disp, p.getY(k) + N.y * disp, p.getZ(k) + N.z * disp);
        const c = [1 - 0.04 * red - 0.22 * dark, 1 - 0.16 * red - 0.3 * dark, 1 - 0.15 * red - 0.3 * dark]; cols.set(c, k * 3); }
      geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals(); }
    const m = new THREE.Mesh(geo, fM); g.add(m);
    // nail: a curved plate on the dorsal side of the last segment, with a soft cuticle fold behind it
    const d = dirs[i], dors = V3(-d.y * Math.cos(sz), d.x, -d.y * Math.sin(sz)).normalize(); const nl = f.L[2] * 0.6;
    const ng = new THREE.CylinderGeometry(f.r * 0.86, f.r * 0.86, nl, 24, 1, true, -0.9, 1.8);
    const nail = new THREE.Mesh(ng, nailM); const X = V3().crossVectors(d, dors).normalize(); nail.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, d, dors));
    nail.position.copy(P).addScaledVector(d, -nl / 2 - f.r * 0.28).addScaledVector(dors, f.r * 0.06); g.add(nail);
    const cut = new THREE.Mesh(new THREE.TorusGeometry(f.r * 0.82, f.r * 0.09, 6, 20, 1.8), skinM); cut.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, dors, d)); cut.rotateZ(Math.PI / 2 - 0.9);
    cut.position.copy(P).addScaledVector(d, -nl - f.r * 0.28).addScaledVector(dors, -f.r * 0.02); g.add(cut);
    tips.push(P.clone()); joints.push(J); f.dors = dors;
  });
  // thumb: from the palm's +z side, toward +x and down
  { const B0 = V3(-0.02, 0.006, 0.034); const a1 = thumb[0], a2 = thumb[1];
    const d1 = V3(Math.cos(0.7), -Math.sin(a1) * 0.6, Math.sin(0.7)).normalize(); const P1 = B0.clone().addScaledVector(d1, 0.045);
    const d2 = V3(Math.cos(0.4), -Math.sin(a1 + a2) * 0.7, Math.sin(0.4)).normalize(); const P2 = P1.clone().addScaledVector(d2, 0.032); const P3 = P2.clone().addScaledVector(d2, 0.026);
    const geo = sweep([V3(-0.03, 0.008, 0.02), B0, B0.clone().lerp(P1, 0.5), P1, P1.clone().lerp(P2, 0.5), P2, P3], (u) => 0.0118 * (1.25 - 0.4 * u), { up: V3(0, 1, 0), ell: [0.85, 1.1], seg: 70, sides: 20, capEnd: 0.08 });
    g.add(new THREE.Mesh(geo, skinM)); const nl = 0.014; const dors = V3(0, 1, 0).addScaledVector(d2, -d2.y).normalize();
    const nail = new THREE.Mesh(new THREE.CylinderGeometry(0.0108, 0.0108, nl, 20, 1, true, -0.95, 1.9), nailM); const X = V3().crossVectors(d2, dors).normalize();
    nail.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, d2, dors)); nail.position.copy(P3).addScaledVector(d2, -nl / 2 - 0.004).addScaledVector(dors, 0.0004); g.add(nail); }
  // wrist + forearm (+ sleeve)
  { const geo = sweep([V3(0.0, 0.011, 0), V3(-0.05, 0.013, 0), V3(-0.12, 0.02, 0), V3(-forearm, 0.03, 0)], (u) => 0.026 + 0.012 * u, { up: V3(0, 1, 0), ell: [0.62, 1.22], seg: 30, sides: 24 });
    g.add(new THREE.Mesh(geo, skinM));
    if (sleeveM) { const sg = sweep([V3(-0.11, 0.02, 0), V3(-forearm - 0.05, 0.035, 0)], (u) => 0.043 + 0.004 * u, { up: V3(0, 1, 0), ell: [0.75, 1.15], seg: 8, sides: 28, wob: 0.06, wobF: 5 }); g.add(new THREE.Mesh(sg, sleeveM)); } }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { group: g, tips, joints, fingers };
}

// ---------- GLSL: value noise + fbm, for tissue shaders ----------
export const GLSL_NOISE = `
float h31(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h31(i+vec3(0,0,0)),h31(i+vec3(1,0,0)),f.x), mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x), f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x), mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x), f.y), f.z); }
float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++){ s += a * vnoise(p); p *= 2.02; a *= 0.5; } return s; }
`;
// patch a standard/physical material so its colour comes from fn(vLp) (local position); body = GLSL that sets vec3 col
export function tissueShader(m, body, uniforms = {}) {
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLp = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLp;\n' + Object.keys(uniforms).map(k => `uniform ${typeof uniforms[k].value === 'number' ? 'float' : 'vec3'} ${k};`).join('\n') + GLSL_NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ vec3 col = diffuseColor.rgb; ${body} diffuseColor.rgb = col; }`);
  };
  m.customProgramCacheKey = () => body; return m;
}
