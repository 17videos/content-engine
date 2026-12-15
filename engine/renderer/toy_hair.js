// Hair for the toy-figure characters: chunky, faceted, sculpted hair masses in the
// "Bob figures it out" visual language (volume that sits proud of the skull, side partings,
// swept fringes, clumped locks with facets and slight tone variation between clumps).
//
// hair(head, P): head is the head Group (skull = sphere r 0.26 scaled (1,1.05,0.95), centred at 0,0,0;
// face looks toward +z; eyes at y 0.015, brows ~y 0.095, ears at x +-0.25). P is the character spec:
// P.hair (style name), P.hairColor, P.hat (if set, a hat is added after hair -> hair is kept flat on top),
// P.hairSide (optional +1/-1: which side the parting / sweep goes), P.type.
//
// Everything is deterministic (seeded PRNG keyed on style + colour).
import * as THREE from 'three';

const cache = new Map();
const mat = (c, o = {}) => { const k = c + JSON.stringify(o); if (!cache.has(k)) cache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, ...o })); return cache.get(k); };
const hairMat = (c) => mat(c, { flatShading: true, vertexColors: true, roughness: 0.78, side: THREE.DoubleSide });
function m(geo, material, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, material); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; }

export const HAIR_STYLES = ['bald', 'short', 'messy', 'long', 'bun', 'curly', 'buzz', 'ponytail', 'bob', 'quiff', 'spiky', 'horseshoe', 'wavy'];

// ---------- small helpers ----------
const PI = Math.PI, HALF = PI / 2;
const RX = 0.26, RY = 0.273, RZ = 0.247;                 // skull ellipsoid radii (head-local)
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const sm = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const wrap = (a) => { while (a > PI) a -= 2 * PI; while (a <= -PI) a += 2 * PI; return a; };
const gauss = (x, w) => Math.exp(-(x / w) * (x / w));
// piecewise-linear table lookup; tbl = [[x, y], ...] sorted by x
function tab(tbl, x) {
  if (x <= tbl[0][0]) return tbl[0][1];
  for (let i = 1; i < tbl.length; i++) if (x <= tbl[i][0]) { const [x0, y0] = tbl[i - 1], [x1, y1] = tbl[i]; return lerp(y0, y1, (x - x0) / (x1 - x0)); }
  return tbl[tbl.length - 1][1];
}
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function prng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// direction for polar angle t (0 = crown) and azimuth a (0 = front/+z, +PI/2 = +x)
const dirOf = (t, a) => new THREE.Vector3(Math.sin(t) * Math.sin(a), Math.cos(t), Math.sin(t) * Math.cos(a));
const skullPt = (t, a) => { const d = dirOf(t, a); return new THREE.Vector3(d.x * RX, d.y * RY, d.z * RZ); };

// Collects triangles with a per-triangle tone (flat colour) into one non-indexed BufferGeometry.
class Tris {
  constructor() { this.p = []; this.c = []; }
  tri(a, b, c, tone) { this.p.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); for (let i = 0; i < 3; i++) this.c.push(tone, tone, tone); }
  quad(a, b, c, d, tone) { this.tri(a, b, c, tone); this.tri(a, c, d, tone); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals(); return g; }
  addGeo(geo, matrix, tone) {   // bake a three geometry (e.g. icosahedron) with a transform and flat tone
    const g = geo.index ? geo.toNonIndexed() : geo; const pos = g.attributes.position; const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(matrix); this.p.push(v.x, v.y, v.z); this.c.push(tone, tone, tone); }
  }
}

// ---------- the hair shell ----------
// A closed, thick, faceted shell over the skull built on a (column = azimuth) x (row = down the head) grid.
// S.cover(a)    -> null (no hair in this column) or { t0, t1 } polar range covered (t1 > PI/2 with S.hang = hanging curtain)
// S.thick(a,t,u)-> how far the hair surface stands off the skull (u = 0..1 along the column)
// S.sweep(a,u)  -> azimuth twist (fringe sweeping sideways)
// S.wave(a,t,u) -> extra outward offset (waves)
// S.clumpW      -> columns per clump (grooves between clumps), S.ridge -> groove depth, S.jag -> lock-tip length
function shell(T, S, rnd) {
  const N = S.cols || 44, R = S.rows || 12, W = S.clumpW || 3;
  const nClumps = Math.ceil(N / W) + 1;
  const cl = Array.from({ length: nClumps }, () => ({ tone: 0.84 + rnd() * 0.26, th: 1 + (rnd() - 0.5) * (S.thVar ?? 0.3), len: rnd(), tw: (rnd() - 0.5) }));
  const off = Math.floor(rnd() * W);
  const cols = [];
  for (let i = 0; i < N; i++) {
    const a = wrap(i / N * 2 * PI);
    const k = i + off, ci = Math.floor(k / W) % nClumps, f = (k % W) / W;
    const ridge = f === 0 ? 0 : Math.sin(PI * f);            // 0 at clump boundaries (grooves)
    const cov = S.cover(a);
    if (!cov) { cols.push(null); continue; }
    // lock tips: the clump centre hangs a little longer than its edges
    const C = cl[ci], hangCol = S.hang && cov.t1 > HALF;
    const jag = (S.jag || 0) * (hangCol ? 2.2 : 1) * (0.4 + 0.6 * ridge) * (0.6 + 0.8 * C.len) * (hangCol ? 1 : 1 - 0.85 * gauss(a, 0.9));   // no long tips over the brows
    const t0 = cov.t0, t1 = cov.t1 + jag;
    const outer = [], inner = [];
    for (let r = 0; r <= R; r++) {
      const u = r / R;
      // rows bunch a little toward the end so the tips get the detail
      const t = lerp(t0, t1, u);
      const ae = a + (S.sweep ? S.sweep(a, u, t) : 0) + C.tw * (S.twist || 0) * u;
      let th = S.thick(a, t, u) * C.th * (1 - (S.ridge ?? 0.35) * (1 - ridge));
      th *= lerp(1, S.tipTh ?? 0.45, sm(0.8, 1, u));          // taper toward the tip edge
      if (t0 > 0.05) th *= sm(0, 0.18, u);                      // horseshoe-type inner edge blends into the skull
      if (S.hatFlat) { const y = Math.cos(t); if (y > 0.4) th = Math.min(th, 0.008 + 0.02 * sm(0.75, 0.4, y)); }
      const w = S.wave ? S.wave(a, t, u) : 0;
      let o, b;
      if (hangCol && t > HALF) {
        const d = (t - HALF) * RY;                          // drop below the widest point
        const hd = new THREE.Vector3(Math.sin(ae), 0, Math.cos(ae));
        const baseR = Math.hypot(RX * Math.sin(ae), RZ * Math.cos(ae)) + (S.flare || 0) * d - (S.tuck || 0) * sm(0.7, 1, u) * d;
        b = hd.clone().multiplyScalar(baseR).setY(-d);
        b.z += (S.backDrift || 0) * d;                       // curtains drift slightly backwards (behind the shoulders)
        o = b.clone().addScaledVector(hd, th + w);
        b.addScaledVector(hd, th * 0.12);
      } else {
        const sp = skullPt(t, ae), dn = dirOf(t, ae);
        o = sp.clone().addScaledVector(dn, th + w);
        b = sp.multiplyScalar(0.965);
      }
      outer.push(o); inner.push(b);
    }
    cols.push({ outer, inner, tone: C.tone, ci });
  }
  for (let i = 0; i < N; i++) {
    const A = cols[i], B = cols[(i + 1) % N];
    if (!A || !B) continue;
    const tone = A.tone;
    for (let r = 0; r < R; r++) {
      T.quad(A.outer[r], A.outer[r + 1], B.outer[r + 1], B.outer[r], tone);     // outer surface
      T.quad(A.inner[r], B.inner[r], B.inner[r + 1], A.inner[r + 1], tone * 0.7); // inner surface
    }
    T.quad(A.outer[R], A.inner[R], B.inner[R], B.outer[R], tone * 0.85);         // the visible end/edge of the locks
  }
  // close the side ends of partial (horseshoe) shells
  for (let i = 0; i < N; i++) {
    const A = cols[i], B = cols[(i + 1) % N];
    if (A && !B) for (let r = 0; r < R; r++) T.quad(A.outer[r], A.inner[r], A.inner[r + 1], A.outer[r + 1], A.tone * 0.85);
    if (!A && B) for (let r = 0; r < R; r++) T.quad(B.outer[r], B.outer[r + 1], B.inner[r + 1], B.inner[r], B.tone * 0.85);
  }
}

// A tapered, slightly flattened lock (tube) along a smooth curve through pts.
function lock(T, pts, r0, r1, tone, { sides = 5, segs = 8, flat = 0.7, roll = 0 } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts);
  const frames = curve.computeFrenetFrames(segs, false);
  const rings = [];
  for (let s = 0; s <= segs; s++) {
    const u = s / segs, c = curve.getPointAt(u), N = frames.normals[s], B = frames.binormals[s];
    const r = lerp(r0, r1, Math.pow(u, 0.8)) * (s === 0 ? 0.9 : 1);
    const ring = [];
    for (let k = 0; k < sides; k++) {
      const q = k / sides * 2 * PI + roll;
      ring.push(c.clone().addScaledVector(N, Math.cos(q) * r).addScaledVector(B, Math.sin(q) * r * flat));
    }
    rings.push(ring);
  }
  for (let s = 0; s < segs; s++) for (let k = 0; k < sides; k++) {
    const k1 = (k + 1) % sides; const tn = tone * (0.92 + 0.12 * ((k % 2)));
    T.quad(rings[s][k], rings[s + 1][k], rings[s + 1][k1], rings[s][k1], tn);
  }
  const tip = curve.getPointAt(1), st = curve.getPointAt(0);
  for (let k = 0; k < sides; k++) { const k1 = (k + 1) % sides; T.tri(rings[segs][k], tip, rings[segs][k1], tone * 0.85); T.tri(rings[0][k1], st, rings[0][k], tone); }
}

const mtx = (x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

// ---------- hairlines (shared) ----------
// t = polar angle from the crown. y = 0.273*cos(t). Brows are at y ~0.095-0.14 (t ~1.0 at the front centre).
// signed azimuth a: 0 front, +-PI/2 sides (ears at ~+-1.57), PI back.
const shortLine = (a) => tab([[0, 0.8], [0.45, 0.84], [0.8, 0.98], [1.05, 1.25], [1.22, 1.62], [1.36, 1.4], [1.75, 1.38], [2.0, 1.72], [2.5, 2.05], [PI, 2.15]], Math.abs(a));
const longFront = (a, side) => {          // swept fringe: low on the sweep side, high at the parting
  const s = a * side;                    // s > 0 = parting side
  return tab([[-1.0, 1.3], [-0.8, 1.17], [-0.5, 0.98], [-0.15, 0.9], [0.1, 0.85], [0.3, 0.76], [0.5, 0.8], [0.75, 1.12], [1.0, 1.35]], s);
};

// ---------- styles ----------
const STYLES = {
  // side-parted, textured, volume on top, tapered short back & sides
  short: (P, side) => ({
    cols: 44, rows: 11, clumpW: 3, ridge: 0.45, jag: 0.05, thVar: 0.35, twist: 0.12,
    cover: (a) => ({ t0: 0, t1: shortLine(a) }),
    thick: (a, t, u) => {
      let th = lerp(0.052, 0.016, sm(0.55, 1.55, t));
      th += 0.022 * gauss(wrap(a + side * 0.55), 0.7) * sm(1.0, 0.35, t);           // swept volume at the front
      th *= 1 - 0.75 * gauss(wrap(a - side * 0.45), 0.09) * sm(1.0, 0.6, t);         // the parting groove
      return th;
    },
    sweep: (a, u, t) => -side * 0.38 * gauss(a, 0.9) * sm(0.2, 1, u),
  }),
  // tousled: thick irregular clumps, long jagged lock tips, a few loose locks sticking up/out
  messy: (P, side) => ({
    cols: 40, rows: 10, clumpW: 3, ridge: 0.55, jag: 0.14, thVar: 0.9, twist: 0.9,
    cover: (a) => ({ t0: 0, t1: shortLine(a) + 0.05 }),
    thick: (a, t) => lerp(0.06, 0.024, sm(0.6, 1.6, t)),
    sweep: (a, u) => -side * 0.25 * gauss(a, 0.9) * u,
    extra: (T, rnd, hat) => {
      if (hat) return;
      for (let i = 0; i < 8; i++) {   // loose tufts flicking out of the mass, mostly swept back / sideways
        const a = -2.7 + i * 0.75 + (rnd() - 0.5) * 0.3, t = 0.3 + rnd() * 0.6;
        const d = dirOf(t, a), p0 = skullPt(t, a).addScaledVector(d, 0.035);
        const tang = dirOf(t + 0.6, a).sub(dirOf(t, a)).normalize();          // down-the-head direction
        const p2 = p0.clone().addScaledVector(d, 0.05 + rnd() * 0.03).addScaledVector(tang, 0.08 + rnd() * 0.04);
        p2.x += (rnd() - 0.5) * 0.05;
        const p1 = p0.clone().lerp(p2, 0.5).addScaledVector(d, 0.02);
        if (p2.z > 0.2 && p2.y < 0.17) continue;                                   // never over the face
        lock(T, [p0, p1, p2], 0.045, 0.008, 0.85 + rnd() * 0.25, { sides: 5, segs: 5, flat: 0.55, roll: rnd() * 6 });
      }
    },
  }),
  // long, layered, past the shoulders; side parting with a fringe swept across, framing the face
  long: (P, side) => ({
    cols: 48, rows: 14, clumpW: 3, ridge: 0.4, jag: 0.09, thVar: 0.35, twist: 0.25, hang: true, flare: 0.16, backDrift: -0.05, tipTh: 0.5,
    cover: (a) => {
      const fa = Math.abs(a);
      if (fa < 0.9) return { t0: 0, t1: fa < 0.82 ? longFront(a, side) : lerp(longFront(a, side), 2.6, sm(0.82, 0.9, fa)) };
      return { t0: 0, t1: tab([[0.9, 2.6], [1.4, 2.85], [2.2, 3.05], [PI, 3.15]], fa) };
    },
    thick: (a, t, u) => {
      let th = 0.058 + 0.012 * sm(0.3, 1.4, t);
      th += 0.025 * gauss(wrap(a + side * 0.5), 0.8) * sm(1.1, 0.3, t);             // lift on the fringe side
      th *= 1 - 0.8 * gauss(wrap(a - side * 0.32), 0.08) * sm(0.85, 0.5, t);        // parting
      return th;
    },
    sweep: (a, u, t) => -side * 0.55 * gauss(a, 0.85) * sm(0.15, 1, u) * (t < HALF ? 1 : 0.4),
    wave: (a, t, u) => (t > HALF ? 0.012 * Math.sin((t - HALF) * 7 + a * 2) : 0),
  }),
  // wavy, fuller long hair (like long but with waves)
  wavy: (P, side) => ({
    ...STYLES.long(P, side), jag: 0.1, flare: 0.22,
    wave: (a, t, u) => (t > 1.2 ? 0.024 * Math.sin((t - 1.2) * 9 + a * 3) * sm(1.2, 1.7, t) : 0),
  }),
  // chin length bob, soft waves, side parting (great in grey for older women)
  bob: (P, side) => ({
    cols: 48, rows: 13, clumpW: 3, ridge: 0.42, jag: 0.06, thVar: 0.3, twist: 0.3, hang: true, flare: 0.25, tuck: 0.5, tipTh: 0.55,
    cover: (a) => {
      const fa = Math.abs(a);
      if (fa < 0.9) return { t0: 0, t1: fa < 0.82 ? longFront(a, side) - 0.04 : lerp(longFront(a, side), 2.1, sm(0.82, 0.9, fa)) };
      return { t0: 0, t1: tab([[0.9, 2.1], [1.5, 2.25], [2.4, 2.35], [PI, 2.4]], fa) };
    },
    thick: (a, t, u) => {
      let th = 0.055 + 0.015 * sm(0.4, 1.4, t);
      th += 0.015 * gauss(wrap(a + side * 0.5), 0.8) * sm(1.1, 0.3, t);
      th *= 1 - 0.8 * gauss(wrap(a - side * 0.32), 0.08) * sm(0.85, 0.5, t);
      return th;
    },
    sweep: (a, u, t) => -side * 0.5 * gauss(a, 0.85) * sm(0.15, 1, u) * (t < HALF ? 1 : 0.3),
    wave: (a, t) => 0.009 * Math.sin(t * 5 + a * 4) * sm(0.6, 1.2, t),
  }),
  // hair pulled back tight with a bun on the back of the crown
  bun: (P, side) => ({
    ...tight(side),
    extra: (T, rnd, hat) => {
      const y = hat ? 0.07 : 0.2, z = hat ? -0.3 : -0.22;
      T.addGeo(new THREE.IcosahedronGeometry(0.105, 1), mtx(0, y, z, 1, 0.9, 0.85, 0.5, 0.3, 0), 0.98);
      for (let i = 0; i < 5; i++) {   // wrapped strands around the bun
        const q = i / 5 * 2 * PI;
        lock(T, [new THREE.Vector3(Math.cos(q) * 0.07, y + Math.sin(q) * 0.065, z + 0.03), new THREE.Vector3(Math.cos(q + 0.9) * 0.085, y + Math.sin(q + 0.9) * 0.075, z - 0.04), new THREE.Vector3(Math.cos(q + 1.7) * 0.045, y + Math.sin(q + 1.7) * 0.045, z - 0.085)], 0.04, 0.02, 0.88 + rnd() * 0.15, { segs: 5 });
      }
    },
  }),
  // pulled back into a tied tail at the back
  ponytail: (P, side) => ({
    ...tight(side),
    extra: (T, rnd, hat) => {
      const y = hat ? 0.02 : 0.12, z = -0.27;
      T.addGeo(new THREE.TorusGeometry(0.04, 0.018, 5, 8), mtx(0, y, z - 0.01, 1, 1, 1, 0.5, 0, 0), 0.55);
      const L = [[0, 0.065, 0.016, 1.0], [-0.025, 0.04, 0.01, 0.88], [0.028, 0.04, 0.01, 0.94]];
      L.forEach(([sx, r0, r1, tn], i) => lock(T, [new THREE.Vector3(sx * 0.4, y, z - 0.02), new THREE.Vector3(sx * 0.7, y - 0.01, z - 0.1), new THREE.Vector3(sx, y - 0.11, z - 0.15), new THREE.Vector3(sx * 1.3, y - 0.25 - i * 0.02, z - 0.15), new THREE.Vector3(sx * 1.5, y - 0.38 + i * 0.03, z - 0.13)], r0, r1, tn, { sides: 6, segs: 10, flat: 0.8, roll: i }));
    },
  }),
  // tight curls: a dense mass of faceted curl clumps over a short base
  curly: (P, side) => ({
    cols: 36, rows: 9, clumpW: 3, ridge: 0.3, jag: 0.03,
    cover: (a) => ({ t0: 0, t1: shortLine(a) + 0.03 }),
    thick: (a, t) => lerp(0.04, 0.02, sm(0.6, 1.6, t)),
    extra: (T, rnd, hat) => {
      const n = 70;
      for (let i = 0; i < n; i++) {       // fibonacci-sphere placement, kept inside the hairline
        const yv = 1 - (i + 0.5) / n * 2, t = Math.acos(yv), a = wrap(i * 2.39996);
        if (t > shortLine(a) - 0.08) continue;
        if (hat && Math.cos(t) > 0.45) continue;
        const d = dirOf(t, a), r = 0.05 + rnd() * 0.02;
        const p = skullPt(t, a).addScaledVector(d, (hat ? 0.0 : 0.045) + rnd() * 0.01);
        const sc = hat ? 0.6 : 1;
        T.addGeo(new THREE.IcosahedronGeometry(r * sc, 0), mtx(p.x, p.y, p.z, 1, 0.85, 1, rnd() * 6, rnd() * 6, rnd() * 6), 0.8 + rnd() * 0.3);
      }
    },
  }),
  // very short, close to the skull, crisp hairline
  buzz: (P, side) => ({
    cols: 36, rows: 9, clumpW: 2, ridge: 0.25, jag: 0.0, thVar: 0.15, tipTh: 0.6,
    cover: (a) => ({ t0: 0, t1: shortLine(a) - 0.02 }),
    thick: (a, t) => lerp(0.014, 0.008, sm(0.8, 1.6, t)),
  }),
  // swept-up quiff: short sides, a big sculpted wave rising off the forehead and swept back
  quiff: (P, side) => ({
    cols: 44, rows: 12, clumpW: 3, ridge: 0.45, jag: 0.04, thVar: 0.25, twist: 0.1,
    cover: (a) => ({ t0: 0, t1: shortLine(a) - 0.02 }),
    thick: (a, t, u) => {
      let th = lerp(0.04, 0.012, sm(0.6, 1.5, t));
      th += 0.09 * gauss(a + side * 0.15, 0.75) * sm(0.2, 0.55, t) * sm(1.0, 0.62, t);  // the quiff
      return th;
    },
    sweep: (a, u, t) => -side * 0.3 * gauss(a, 0.8) * sm(0.3, 1, u),
  }),
  // short spiky: short base with faceted pyramid spikes on top
  spiky: (P, side) => ({
    cols: 40, rows: 10, clumpW: 2, ridge: 0.5, jag: 0.06, thVar: 0.3,
    cover: (a) => ({ t0: 0, t1: shortLine(a) }),
    thick: (a, t) => lerp(0.04, 0.016, sm(0.6, 1.5, t)),
    extra: (T, rnd, hat) => {
      if (hat) return;
      const spots = [];
      for (let ring = 0; ring < 3; ring++) { const t = 0.15 + ring * 0.32, n = [3, 7, 9][ring]; for (let k = 0; k < n; k++) spots.push([t, wrap(k / n * 2 * PI + ring * 0.4)]); }
      for (const [t0, a] of spots) {
        if (t0 > shortLine(a) - 0.3) continue;
        const t = t0 + (rnd() - 0.5) * 0.12, d = dirOf(t, a);
        const p = skullPt(t, a).addScaledVector(d, 0.03);
        const dirUp = d.clone().add(new THREE.Vector3(0, 0.55, Math.abs(a) < 0.7 ? 0.25 : -0.1)).normalize();
        const tip = p.clone().addScaledVector(dirUp, 0.1 + rnd() * 0.05);
        lock(T, [p, p.clone().lerp(tip, 0.5), tip], 0.05, 0.004, 0.85 + rnd() * 0.25, { sides: 4, segs: 3, flat: 0.8, roll: rnd() });
      }
    },
  }),
  // bald on top, a thick fringe around the sides and back (older men)
  horseshoe: (P, side) => ({
    cols: 44, rows: 7, clumpW: 3, ridge: 0.45, jag: 0.05, thVar: 0.4, twist: 0.2,
    cover: (a) => { const fa = Math.abs(a); if (fa < 1.15) return null; return { t0: tab([[1.15, 1.2], [1.5, 1.08], [2.2, 0.98], [PI, 0.95]], fa), t1: tab([[1.15, 1.45], [1.35, 1.6], [1.45, 1.42], [1.75, 1.42], [2.0, 1.75], [PI, 2.05]], fa) }; },
    thick: (a, t, u) => 0.035 * sm(1.15, 1.35, Math.abs(a)),
  }),
};
// hair scraped back tight (base for bun / ponytail): low volume, fine combed grooves running back
function tight(side) {
  return {
    cols: 44, rows: 11, clumpW: 2, ridge: 0.35, jag: 0.02, thVar: 0.15, tipTh: 0.6,
    cover: (a) => ({ t0: 0, t1: tab([[0, 0.82], [0.5, 0.86], [0.85, 1.05], [1.1, 1.35], [1.3, 1.5], [1.45, 1.32], [1.75, 1.32], [2.1, 1.8], [PI, 2.15]], Math.abs(a)) }),
    thick: (a, t) => lerp(0.03, 0.016, sm(0.6, 1.5, t)) * (1 - 0.7 * gauss(wrap(a - side * 0.35), 0.08) * sm(0.85, 0.55, t)),
    sweep: (a, u) => 0,
  };
}

export function hair(head, P) {
  const style = P.hair;
  if (!style || style === 'bald' || !STYLES[style]) return;
  const color = P.hairColor || '#2a1d14';
  const side = P.hairSide === -1 || P.hairSide === 1 ? P.hairSide : 1;
  const rnd = prng(hashStr(style + '|' + color + '|' + (P.type || '')));
  const S = STYLES[style](P, side);
  if (P.hat) S.hatFlat = true;
  const T = new Tris();
  shell(T, S, rnd);
  if (S.extra) S.extra(T, rnd, !!P.hat);
  const mesh = m(T.geo(), hairMat(color));
  mesh.name = 'hair';
  head.add(mesh);
  return mesh;
}
