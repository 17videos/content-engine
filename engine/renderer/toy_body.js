// Sculpted body/clothing geometry for the toy figures: lofted (ring-by-ring) soft forms instead of
// boxes and capsules, so the torso, sleeves, limbs and shoes read as one continuous rounded toy body.
// All geometry carries UVs in "metres / UV_M" units so fabric textures have a consistent density.
import * as THREE from 'three';

export const UV_M = 0.5;            // metres per UV unit (same for every clothing part)

// Catmull-Rom densify an array of ring keys (objects with numeric fields).
export function smooth(keys, sub = 3) {
  const out = [], f = Object.keys(keys[0]);
  for (let i = 0; i < keys.length - 1; i++) {
    const p0 = keys[Math.max(0, i - 1)], p1 = keys[i], p2 = keys[i + 1], p3 = keys[Math.min(keys.length - 1, i + 2)];
    for (let s = 0; s < sub; s++) {
      const t = s / sub, o = {};
      for (const k of f) {
        const a = p0[k] ?? p1[k], b = p1[k], c = p2[k] ?? b, d = p3[k] ?? c;
        o[k] = 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
      }
      if (o.w !== undefined) o.w = Math.max(0, o.w); if (o.d !== undefined) o.d = Math.max(0, o.d);
      out.push(o);
    }
  }
  out.push({ ...keys[keys.length - 1] });
  return out;
}

// Rings for a dome (quarter ellipse) from its equator to its pole. dir +1 = pole above, -1 = below.
export function dome(y, w, d, h, dir, steps = 4, extra = {}) {
  const r = [];
  for (let k = 0; k <= steps; k++) {
    const a = (k / steps) * Math.PI / 2, c = Math.cos(a);
    r.push({ ...extra, y: y + dir * h * Math.sin(a), w: w * c, d: d * c });
  }
  return r;
}

// Loft: rings {y, w, d, n?, x?, z?} -> closed tube surface around the y axis. Superellipse cross-sections
// (n=2 ellipse, bigger n = squarer). wob(theta, y, ring) -> fractional radial offset (soft folds).
export function loft(rings, { seg = 20, wob = null } = {}) {
  const R = rings.length, S = seg + 1, pos = [], uv = [], idx = [];
  const vs = [0];
  for (let j = 1; j < R; j++) {
    const a = rings[j - 1], b = rings[j];
    vs.push(vs[j - 1] + Math.hypot(b.y - a.y, (b.w + b.d - a.w - a.d) / 2, (b.z || 0) - (a.z || 0), (b.x || 0) - (a.x || 0)));
  }
  for (let j = 0; j < R; j++) {
    const r = rings[j], n = r.n || 2; let acc = 0, px = 0, pz = 0;
    for (let i = 0; i <= seg; i++) {
      const th = (i / seg) * Math.PI * 2, s = Math.sin(th), c = Math.cos(th);
      let x = Math.sign(s) * Math.pow(Math.abs(s), 2 / n) * r.w, z = -Math.sign(c) * Math.pow(Math.abs(c), 2 / n) * r.d;
      if (wob) { const k = 1 + wob(th, r.y, r); x *= k; z *= k; }
      x += r.x || 0; z += r.z || 0;
      if (i) acc += Math.hypot(x - px, z - pz); px = x; pz = z;
      pos.push(x, r.y, z); uv.push(acc / UV_M, vs[j] / UV_M);
    }
  }
  const flip = rings[R - 1].y < rings[0].y;
  for (let j = 0; j < R - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * S + i, b = a + 1, c = a + S, d = c + 1;
    if (flip) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  // weld normals across the u seam, and point pole normals along the axis
  const N = g.attributes.normal;
  for (let j = 0; j < R; j++) {
    const a = j * S, b = j * S + seg;
    if (rings[j].w < 1e-5 && rings[j].d < 1e-5) {
      const nb = rings[j === 0 ? 1 : j - 1]; const sy = Math.sign(rings[j].y - nb.y) || 1;
      for (let i = 0; i <= seg; i++) N.setXYZ(a + i, 0, sy, 0);
      continue;
    }
    const v = new THREE.Vector3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize();
    N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

// Front-surface sampler for a lofted profile: z of the surface at (x, y) (front side), for conforming
// decorations (lapels, ties, buttons, prints) onto the curved chest.
export function surfaceZ(rings) {
  const P = rings.slice().sort((a, b) => a.y - b.y);
  return (x, y) => {
    let i = 0; while (i < P.length - 2 && P[i + 1].y < y) i++;
    const a = P[i], b = P[i + 1], t = Math.min(1, Math.max(0, (y - a.y) / ((b.y - a.y) || 1)));
    const w = a.w + (b.w - a.w) * t, d = a.d + (b.d - a.d) * t, n = (a.n || 2) + ((b.n || 2) - (a.n || 2)) * t;
    const q = Math.min(0.999, Math.abs(x) / Math.max(w, 1e-4));
    return d * Math.pow(1 - Math.pow(q, n), 1 / n);
  };
}
// Bend a flat (xy-plane, +z out) geometry onto a surface sampler.
export function conform(geo, sz, off = 0.004) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, sz(p.getX(i), p.getY(i)) + p.getZ(i) + off);
  geo.computeVertexNormals();
  return geo;
}
// Shape from a polygon with every edge subdivided (so it bends nicely when conformed).
export function densePoly(pts, step = 0.02) {
  const sh = new THREE.Shape(), out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  sh.moveTo(...out[0]); for (const p of out.slice(1)) sh.lineTo(...p); sh.closePath();
  return sh;
}
// Extruded slab from a polygon (thickness t), with UVs in clothing units.
export function slab(pts, t = 0.01, step = 0.02) {
  const g = new THREE.ExtrudeGeometry(densePoly(pts, step), { depth: t, bevelEnabled: false, curveSegments: 1 });
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / UV_M, p.getY(i) / UV_M);
  return g;
}
