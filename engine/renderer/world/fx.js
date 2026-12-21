// Shared effects: soft volumetric-looking smoke/gas (THREE.Points, which the GTAO pass skips, so no dark cards)
// and buzzing flies. All stateless in t.
import * as THREE from 'three';
import { camera, renderer, canvasTex, scene } from './base.js';
import { fbm3 } from './anat.js';

let atlas = null;
function puffAtlas() {
  if (atlas) return atlas;
  atlas = canvasTex(256, 256, (c, w, h) => {
    const img = c.createImageData(w, h);
    for (let q = 0; q < 4; q++) { const ox = (q % 2) * 128, oy = (q >> 1) * 128;
      for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
        const dx = (x - 64) / 62, dy = (y - 64) / 62, r = Math.hypot(dx, dy);
        const n = fbm3(x / 26 + q * 11.3, y / 26 - q * 5.1, q * 3.7, 5);
        let a = Math.max(0, 1 - r); a = a * a * (3 - 2 * a);
        a *= Math.min(1, Math.max(0, (n - 0.12 + 0.6 * (1 - r)) * 1.6));
        const i = ((oy + y) * w + ox + x) * 4; const sh = 200 + 55 * n;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.min(255, sh); img.data[i + 3] = Math.min(255, a * 255);
      } }
    c.putImageData(img, 0, 0);
  }, [1, 1], false);
  atlas.wrapS = atlas.wrapT = THREE.ClampToEdgeWrapping; return atlas;
}

// n puffs. Caller sets per-frame: set(i, pos, size, alpha, rot, colorHex?) then commit().
export function makeSmoke(n, { colors = ['#a8b85a', '#8a9446', '#b9ad6a'], parent, blending = THREE.NormalBlending, light = 1 } = {}) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3), size = new Float32Array(n), alpha = new Float32Array(n), rot = new Float32Array(n), vr = new Float32Array(n), col = new Float32Array(n * 3);
  const cs = colors.map(c => new THREE.Color(c));
  for (let i = 0; i < n; i++) { vr[i] = i % 4; const c = cs[i % cs.length]; col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  g.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1)); g.setAttribute('aRot', new THREE.BufferAttribute(rot, 1));
  g.setAttribute('aVar', new THREE.BufferAttribute(vr, 1)); g.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending,
    uniforms: { uTex: { value: puffAtlas() }, uScale: { value: 800 }, uLight: { value: light }, uOp: { value: 1 } },
    vertexShader: `attribute float aSize, aAlpha, aRot, aVar; attribute vec3 aCol; uniform float uScale;
      varying float vA, vR, vV; varying vec3 vC;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * uScale / max(0.05, -mv.z); vA = aAlpha; vR = aRot; vV = aVar; vC = aCol; }`,
    fragmentShader: `uniform sampler2D uTex; uniform float uLight, uOp; varying float vA, vR, vV; varying vec3 vC;
      void main(){ vec2 p = gl_PointCoord - 0.5; float c = cos(vR), s = sin(vR); p = vec2(c*p.x - s*p.y, s*p.x + c*p.y) + 0.5;
        if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) discard;
        vec2 o = vec2(mod(vV, 2.0), floor(vV / 2.0)) * 0.5; vec4 t = texture2D(uTex, o + p * 0.5);
        float a = t.a * vA * uOp; if (a < 0.004) discard;
        // fake self-shadow: darker toward the bottom-right of each puff
        float sh = mix(0.78, 1.08, clamp(1.0 - (p.y * 0.7 + p.x * 0.3), 0.0, 1.0));
        gl_FragColor = vec4(vC * (0.72 + 0.38 * t.r) * sh * uLight, a); }`,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 4; (parent || scene).add(pts);
  const sz = new THREE.Vector2();
  return { pts, mat: m, n,
    set(i, p, s, a, r = 0) { pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; size[i] = s; alpha[i] = a; rot[i] = r; },
    hide(i) { alpha[i] = 0; size[i] = 0; },
    commit() { renderer.getDrawingBufferSize(sz); m.uniforms.uScale.value = sz.y * 0.5 / Math.tan(camera.fov * Math.PI / 360);
      for (const k of ['position', 'aSize', 'aAlpha', 'aRot']) g.attributes[k].needsUpdate = true; pts.visible = alpha.some(v => v > 0.004); } };
}

// curl-ish drift offset for a puff (deterministic)
export function drift(seed, u, t, amp = 1) {
  return new THREE.Vector3(fbm3(seed * 1.7, u * 2.2, t * 0.25, 3) - 0.5, 0, fbm3(seed * 2.3 + 9, u * 2.2, t * 0.25 + 4, 3) - 0.5).multiplyScalar(2 * amp);
}

// A house fly: dark body, red eyes, glassy wings that flap. Returns group; call flyUpdate(f, t).
export function makeFly(scale = 1) {
  const f = new THREE.Group();
  const bodyM = new THREE.MeshStandardMaterial({ color: '#1d1f22', roughness: 0.35, metalness: 0.2 });
  const thM = new THREE.MeshStandardMaterial({ color: '#3a3d40', roughness: 0.6 });
  const eyeM = new THREE.MeshStandardMaterial({ color: '#8a1c12', roughness: 0.3, emissive: '#3a0804' });
  const wingM = new THREE.MeshStandardMaterial({ color: '#cfd8e0', roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false });
  const ab = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 8), bodyM); ab.scale.set(1.5, 0.85, 1); ab.position.x = -0.012; f.add(ab);
  const th = new THREE.Mesh(new THREE.SphereGeometry(0.009, 12, 8), thM); th.position.x = 0.006; f.add(th);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 10, 8), bodyM); hd.position.x = 0.017; f.add(hd);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 10, 8), eyeM); e.position.set(0.019, 0.002, s * 0.0045); f.add(e); }
  const wg = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(-0.01, 0.006), new THREE.Vector2(-0.03, 0.009), new THREE.Vector2(-0.038, 0.004), new THREE.Vector2(-0.03, -0.002)]));
  wg.rotateX(Math.PI / 2);
  const wings = [-1, 1].map(s => { const w = new THREE.Mesh(wg, wingM); w.position.set(0.004, 0.008, s * 0.003); w.scale.z = s; f.add(w); return w; });
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.0009, 0.0007, 0.016, 4), bodyM); l.position.set(0.006 - k * 0.006, -0.008, s * 0.007); l.rotation.set(s * 0.6, 0, 0.3 - k * 0.3); f.add(l); }
  f.scale.setScalar(scale); f.userData.wings = wings; return f;
}
// buzz around centre c inside radii (rx, ry, rz); seed picks the loop.
export function flyUpdate(f, t, c, rx, ry, rz, seed) {
  const p = (tt) => new THREE.Vector3(c.x + rx * Math.sin(tt * (1.3 + seed * 0.17) + seed * 2.1) + rx * 0.35 * Math.sin(tt * 4.1 + seed),
    c.y + ry * Math.sin(tt * (2.3 + seed * 0.11) + seed) + ry * 0.4 * Math.sin(tt * 6.7 + seed * 3),
    c.z + rz * Math.cos(tt * (1.1 + seed * 0.21) + seed * 1.3) + rz * 0.3 * Math.cos(tt * 5.3 + seed * 2));
  const a = p(t), b = p(t + 0.03); f.position.copy(a); f.lookAt(b); f.rotateY(-Math.PI / 2);
  const fl = Math.sin(t * 190 + seed * 5); f.userData.wings.forEach((w, i) => { w.rotation.x = (i ? -1 : 1) * (0.15 + 0.55 * fl); });
}
