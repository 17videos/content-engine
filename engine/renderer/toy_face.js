// Faces and expressions for the toy-figure characters.
// face(head, P, skin) builds the face on the head Group (skull sphere r 0.26 scaled (1,1.05,0.95) at origin, face toward +z)
// and returns a handle F. makeSetExpr(F) returns setExpr(name[, fx]) which the animation system calls every frame.
//
// Everything is parametric: an expression is a vector of numbers (brow shape, lids, pupils, mouth outline, extras),
// so expressions can be blended (smooth transitions), and talking / blinking / looking are layered on top.
// fx (optional, from stage.js): { from, k, talk, vowel, blink, look, lookY, t, et }
//   from/k   : previous expression name and blend factor 0..1 (1 = fully the new one)
//   talk     : mouth openness 0..1 for lip flap, vowel: 0 = wide ("ee"), 1 = round ("oo")
//   blink    : 0..1 lid closure, look/lookY: -1..1 gaze offset, t: scene time, et: time since expression started
// All deterministic: no randomness, no wall clock.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const cache = new Map();
const mat = (c, o = {}) => { const k = c + JSON.stringify(o); if (!cache.has(k)) cache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, ...o })); return cache.get(k); };
function m(geo, material, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, material); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; }
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// head surface (ellipsoid matching the skull) so features hug the head
const AX = 0.26, AY = 0.273, AZ = 0.247;
const surfZ = (x, y) => AZ * Math.sqrt(Math.max(0.0004, 1 - (x / AX) ** 2 - (y / AY) ** 2));
const normalAt = (x, y) => new THREE.Vector3(x / (AX * AX), y / (AY * AY), surfZ(x, y) / (AZ * AZ)).normalize();
const Z_AXIS = new THREE.Vector3(0, 0, 1);

// ---------------- parameter vector ----------------
const EK = ['u', 'ut', 'l', 'lt', 'px', 'py', 's', 'w', 'pp'];          // eye: upper lid, tilt, lower lid, tilt, pupil x/y, size, whites, pupil size
const MK = ['w', 'y', 'c', 'a', 'wv', 't', 'up', 'lo', 'pw', 'th', 'tl', 'tg', 'sx'];
const KEYS = ['bAi', 'bAm', 'bAo', 'bAt', 'bBi', 'bBm', 'bBo', 'bBt',
  ...EK.map(k => 'eA' + k), ...EK.map(k => 'eB' + k), ...MK.map(k => 'm' + k), 'blush', 'sweat', 'tear', 'vein'];
const I = Object.fromEntries(KEYS.map((k, i) => [k, i]));
const DEF = {
  bAi: 0, bAm: 0.002, bAo: 0, bAt: 1, bBi: 0, bBm: 0.002, bBo: 0, bBt: 1,
  eAu: 1.3, eAut: 0, eAl: -1.3, eAlt: 0, eApx: 0, eApy: 0, eAs: 1, eAw: 0, eApp: 1,
  eBu: 1.3, eBut: 0, eBl: -1.3, eBlt: 0, eBpx: 0, eBpy: 0, eBs: 1, eBw: 0, eBpp: 1,
  // mouth: half width, centre y, corner curve (+ = smile), asym lift of +x corner, wave, line thickness,
  // upper / lower opening, opening profile power, upper teeth, lower teeth, tongue, sideways shift
  mw: 0.036, my: -0.105, mc: 0, ma: 0, mwv: 0, mt: 0.012, mup: 0, mlo: 0, mpw: 0.5, mth: 0, mtl: 0, mtg: 0, msx: 0,
  blush: 0, sweat: 0, tear: 0, vein: 0,
};

// Expression builder. Side A = character's +x side (screen right when facing camera), B = -x side.
// brow: [inner, middle, outer] height offsets (+ = up), 4th = thickness. Lids: u = upper lid edge (1.3 open .. -1 closed),
// l = lower lid edge (-1.3 open .. +1 closed), ut/lt = tilt (+ = inner end lower / angry for upper lid).
function X(d) {
  const v = KEYS.map(k => DEF[k]);
  const set = (k, val) => { if (val !== undefined) v[I[k]] = val; };
  for (const [S, br] of [['A', d.brA || d.brow], ['B', d.brB || d.brow]]) if (br) { set('b' + S + 'i', br[0]); set('b' + S + 'm', br[1]); set('b' + S + 'o', br[2]); set('b' + S + 't', br[3]); }
  for (const [S, e] of [['A', { ...d.eye, ...d.eyeA }], ['B', { ...d.eye, ...d.eyeB }]]) for (const k of EK) set('e' + S + k, e[k]);
  for (const k of MK) set('m' + k, (d.mouth || {})[k]);
  for (const k of ['blush', 'sweat', 'tear', 'vein']) set(k, d[k]);
  return { v, anim: d.anim, noBlink: !!d.noBlink };
}
const both = (v, k, f) => { v[I['eA' + k]] = f(v[I['eA' + k]], 1); v[I['eB' + k]] = f(v[I['eB' + k]], -1); };

export const EXPR = {
  neutral: X({}),
  talk: X({ brow: [0.004, 0.006, 0.002], mouth: { w: 0.032, up: 0.006, lo: 0.02, tg: 0.006 } }),
  blink: X({ eye: { u: -1.0 }, noBlink: true }),
  happy: X({ brow: [0.016, 0.024, 0.008], eye: { s: 1.05 }, mouth: { w: 0.046, c: 0.018, lo: 0.026, pw: 0.6, th: 0.009, tg: 0.008 } }),
  laugh: X({ brow: [0.026, 0.034, 0.012, 1.05], eye: { l: 1.05, lt: -0.05 }, noBlink: true,
    mouth: { w: 0.056, c: 0.02, up: 0.004, lo: 0.062, pw: 0.42, th: 0.011, tg: 0.022, y: -0.1 },
    anim: (v, t) => { const b = Math.abs(Math.sin(t * 9.5)); v[I.mlo] *= 0.72 + 0.28 * b; v[I.mtg] *= 0.8 + 0.2 * b; v[I.bAm] += 0.004 * b; v[I.bBm] += 0.004 * b; } }),
  excited: X({ brow: [0.034, 0.044, 0.026], eye: { s: 1.28, pp: 1.05 }, mouth: { w: 0.052, c: 0.024, up: 0.003, lo: 0.044, pw: 0.5, th: 0.011, tg: 0.014 },
    anim: (v, t) => { const b = Math.abs(Math.sin(t * 7)); for (const k of ['bAi', 'bAm', 'bAo', 'bBi', 'bBm', 'bBo']) v[I[k]] += 0.006 * b; } }),
  proud: X({ brow: [0.006, 0.02, 0.016], eye: { u: -0.15, ut: -0.05, l: -0.9 }, mouth: { w: 0.044, c: 0.022, t: 0.013 } }),
  smug: X({ brA: [0.014, 0.036, 0.03], brB: [-0.012, -0.006, 0.0], eye: { u: 0.1, ut: 0.08, l: -0.85 }, eyeA: { u: 0.3 },
    mouth: { w: 0.034, c: 0.004, a: 0.02, sx: 0.008, t: 0.012 } }),
  shocked: X({ brow: [0.04, 0.05, 0.034], eye: { s: 1.32, w: 1, pp: 0.9 }, mouth: { w: 0.026, up: 0.024, lo: 0.04, pw: 0.5, y: -0.112 } }),
  scared: X({ brow: [0.044, 0.03, -0.004, 1.05], eye: { s: 1.22, w: 1, pp: 0.78 }, sweat: 1,
    mouth: { w: 0.046, c: -0.006, wv: 0.0045, up: 0.008, lo: 0.014, pw: 0.35, th: 0.008, tl: 0.008 },
    anim: (v, t) => { both(v, 'px', p => p + 0.09 * Math.sin(t * 41)); both(v, 'py', p => p + 0.07 * Math.sin(t * 33)); } }),
  sad: X({ brow: [0.03, 0.014, -0.014], eye: { u: 0.45, ut: -0.4, py: -0.35 }, mouth: { w: 0.034, c: -0.02, y: -0.108 } }),
  crying: X({ brow: [0.036, 0.016, -0.016, 1.05], eye: { u: 0.05, ut: -0.45, l: -0.35, lt: 0.15, py: -0.2 }, tear: 1, noBlink: true,
    mouth: { w: 0.04, c: -0.02, wv: 0.004, up: 0.004, lo: 0.02, pw: 0.45, tl: 0.006 },
    anim: (v, t) => { v[I.mwv] = 0.004 * Math.sin(t * 11); v[I.tear] = 0.85 + 0.15 * Math.sin(t * 3); v[I.mlo] *= 0.8 + 0.2 * Math.abs(Math.sin(t * 4)); } }),
  angry: X({ brow: [-0.032, -0.012, 0.01, 1.1], eye: { u: 0.45, ut: 0.5 }, mouth: { w: 0.032, c: -0.014, t: 0.013 } }),
  furious: X({ brow: [-0.044, -0.018, 0.014, 1.28], eye: { u: 0.15, ut: 0.7, l: -0.55, lt: 0.25, pp: 0.85 }, vein: 1,
    mouth: { w: 0.05, c: -0.012, up: 0.011, lo: 0.013, pw: 0.25, th: 0.011, tl: 0.011, y: -0.108 },
    anim: (v, t) => { const s = 0.0018 * Math.sin(t * 47); for (const k of ['bAi', 'bBi']) v[I[k]] += s; v[I.vein] = 1 + 0.18 * Math.max(0, Math.sin(t * 9)); } }),
  annoyed: X({ brA: [-0.016, -0.006, 0.004, 1.05], brB: [-0.006, -0.002, 0.004], eye: { u: 0.0, ut: 0.12, l: -0.9, px: 0.85 },
    mouth: { w: 0.03, c: -0.006, a: -0.008, t: 0.012, sx: -0.004 } }),
  suspicious: X({ brA: [-0.026, -0.016, -0.006, 1.1], brB: [-0.012, -0.004, 0.006], eye: { u: -0.05, ut: 0.22, l: -0.3, lt: -0.15 }, eyeB: { u: 0.25 },
    mouth: { w: 0.024, a: 0.004, t: 0.012, sx: 0.006 },
    anim: (v, t) => { const p = 0.8 * Math.tanh(3 * Math.sin(t * 1.6)); both(v, 'px', () => p); } }),
  eyeroll: X({ brA: [0.016, 0.022, 0.012], brB: [0.006, 0.012, 0.01], eye: { w: 1, s: 1.12, u: 0.4, px: 0.3, py: 0.88, pp: 0.85 },
    mouth: { w: 0.032, c: -0.005, a: -0.006, t: 0.012 },
    anim: (v, t, et) => { const p = smooth(et / 0.75), th = Math.PI - p * Math.PI * 0.6; both(v, 'px', () => Math.cos(th) * 0.92); both(v, 'py', () => Math.sin(th) * 0.92); both(v, 'u', u => 1.1 - (1.1 - u) * smooth(et / 0.5)); } }),
  embarrassed: X({ brow: [0.024, 0.012, -0.006], eye: { u: 0.35, ut: -0.2, l: -0.45, px: -0.55, py: -0.4 }, blush: 1, sweat: 0.7,
    mouth: { w: 0.03, c: 0.006, wv: 0.004, t: 0.011 } }),
  nervous: X({ brow: [0.034, 0.02, -0.006], eye: { s: 1.08 }, sweat: 1,
    mouth: { w: 0.046, c: 0.006, wv: 0.002, up: 0.008, lo: 0.01, pw: 0.3, th: 0.009, tl: 0.009 },
    anim: (v, t) => { const i = Math.floor(t * 1.7); const p = (hash(i) - 0.5) * 1.3; both(v, 'px', () => p); v[I.sweat] = 1; } }),
  disgusted: X({ brA: [-0.024, -0.008, 0.008, 1.1], brB: [-0.01, 0.0, 0.01], eye: { u: 0.25, ut: 0.2, l: -0.35, lt: -0.2 }, eyeA: { u: 0.0 },
    mouth: { w: 0.042, c: -0.016, a: 0.014, wv: 0.0035, up: 0.006, lo: 0.007, pw: 0.3, th: 0.006, tl: 0.006, sx: 0.004 } }),
  sleepy: X({ brow: [0.006, 0.006, -0.008], eye: { u: -0.35, ut: -0.12, l: -0.7, py: -0.3 },
    mouth: { w: 0.018, up: 0.004, lo: 0.01, t: 0.01, y: -0.11 },
    anim: (v, t) => { const d = 0.28 * Math.sin(t * 1.4); both(v, 'u', u => u + d); } }),
  determined: X({ brow: [-0.024, -0.01, 0.006, 1.15], eye: { u: 0.5, ut: 0.32, l: -0.65, lt: -0.15 }, mouth: { w: 0.034, c: 0.002, a: 0.007, t: 0.014 } }),
  deadpan: X({ brow: [-0.004, -0.004, -0.004], eye: { u: 0.05, ut: 0 }, mouth: { w: 0.03, t: 0.011 } }),
  worried: X({ brow: [0.03, 0.014, -0.008], eye: { py: -0.1 }, mouth: { w: 0.032, c: -0.004, wv: 0.004, t: 0.011 } }),
  confused: X({ brA: [0.022, 0.038, 0.024], brB: [-0.016, -0.008, 0.0], eyeA: { s: 1.12 }, eyeB: { u: 0.35, ut: 0.15 },
    mouth: { w: 0.03, c: -0.006, a: -0.012, t: 0.012, sx: -0.008 } }),
};
// older names / synonyms
const SYN = { delighted: 'excited', mad: 'angry', rage: 'furious', surprised: 'shocked', afraid: 'scared', terrified: 'scared', tired: 'sleepy',
  bored: 'deadpan', unimpressed: 'deadpan', sideeye: 'annoyed', 'side-eye': 'annoyed', squint: 'suspicious', shy: 'embarrassed', cry: 'crying',
  grossed: 'disgusted', smirk: 'smug', proud_smile: 'proud', anxious: 'nervous', thinking: 'confused' };
for (const [k, v] of Object.entries(SYN)) EXPR[k] = EXPR[v];
export const EXPRESSIONS = Object.keys(EXPR);
// SIMPLE = the owner's chosen look: plain dot eyes (they only blink), no nose, no extras (tears, blush, sweat),
// no teeth/tongue; the acting is done by the eyebrows and a small simple mouth.
export const SIMPLE = true;
// expressions offered to the script writer in simple mode (the rest still work as synonyms)
export const SIMPLE_EXPRESSIONS = ['neutral', 'happy', 'laugh', 'smug', 'shocked', 'sad', 'angry', 'furious', 'annoyed', 'suspicious', 'worried', 'nervous', 'confused', 'deadpan', 'embarrassed', 'determined'];
function simplify(v, close) {
  for (const S of ['A', 'B']) {
    const e = (k, val) => { v[I['e' + S + k]] = val; };
    e('ut', 0); e('l', -1.3); e('lt', 0); e('px', 0); e('py', 0); e('s', 1); e('w', 0); e('pp', 1);
    e('u', 1.3 + (-1.0 - 1.3) * close);
  }
  v[I.blush] = 0; v[I.sweat] = 0; v[I.tear] = 0; v[I.vein] = 0;
  v[I.mth] = 0; v[I.mtl] = 0; v[I.mtg] = 0; v[I.mwv] = 0;
  v[I.mup] = Math.min(v[I.mup], 0.012); v[I.mlo] = Math.min(v[I.mlo], 0.032);
}
// mapping of the new names onto the six-ish faces the older flat "blocky" style can draw
export const ALIAS = { laugh: 'happy', excited: 'happy', proud: 'happy', delighted: 'happy', furious: 'angry', annoyed: 'angry', determined: 'angry', disgusted: 'angry',
  suspicious: 'smug', eyeroll: 'smug', deadpan: 'neutral', sleepy: 'blink', embarrassed: 'worried', nervous: 'worried', scared: 'shocked', crying: 'sad' };

// ---------------- geometry helpers ----------------
function stripGeo(nu, nv) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((nu + 1) * (nv + 1) * 3), 3));
  const idx = [];
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = i * (nv + 1) + j, b = (i + 1) * (nv + 1) + j, c = a + 1, d = b + 1;
    idx.push(a, c, b, b, c, d);
  }
  g.setIndex(idx); g.userData = { nu, nv };
  return g;
}
// fill a strip: f(u) -> [x, yTop, yBot] for u in [-1,1]; zf(x,y) surface height
function fillStrip(g, f, zf, zOff) {
  const { nu, nv } = g.userData, p = g.attributes.position.array;
  for (let i = 0; i <= nu; i++) {
    const [x, yt, yb] = f(-1 + 2 * i / nu);
    for (let j = 0; j <= nv; j++) { const y = yt + (yb - yt) * j / nv, k = (i * (nv + 1) + j) * 3; p[k] = x; p[k + 1] = y; p[k + 2] = zf(x, y) + zOff; }
  }
  g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
}
function orient(o, x, y, lift = 0) {
  const n = normalAt(x, y); o.position.set(x, y, surfZ(x, y)).addScaledVector(n, lift);
  o.quaternion.setFromUnitVectors(Z_AXIS, n);
}

const EYE_BASE = 0.0375, LID_R = 1, LID_RL = 1.035;

export function face(head, P, skin) {
  const dark = mat('#1d1715'), brow = mat(P.browColor || (P.hair === 'bald' || !P.hair ? '#5a3c2a' : P.hairColor || '#2a1d14'));
  const skinC = new THREE.Color(skin);
  const lidM = mat(skin);
  const F = { brows: [], eyes: [], cur: null };
  const beard = !!P.beard;
  const beardZ = (x, y) => { const q = 1 - (x / 0.215) ** 2 - ((y + 0.13) / 0.125) ** 2; return q > 0 ? 0.08 + 0.165 * Math.sqrt(q) : 0; };
  F.zf = beard ? (x, y) => Math.max(surfZ(x, y), beardZ(x, y)) : surfZ;

  // ---- eyes: group on the surface, squashed in depth; dot pupil (+ shine), optional white, upper & lower lids with lash lines
  const lidGeo = new THREE.SphereGeometry(LID_R, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const lidGeoL = new THREE.SphereGeometry(LID_RL, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const lashGeo = new THREE.TorusGeometry(LID_R, 0.14, 5, 18, Math.PI).rotateX(Math.PI / 2);
  const lashGeoL = new THREE.TorusGeometry(LID_RL, 0.14, 5, 18, Math.PI).rotateX(Math.PI / 2);
  const unit = new THREE.SphereGeometry(1, 16, 12);
  const shineM = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  for (const s of [1, -1]) {
    const g = new THREE.Group(); orient(g, s * 0.088, 0.015); g.position.z -= 0.002; head.add(g);
    const S = new THREE.Group(); g.add(S);
    const white = m(unit, mat('#fbfaf6', { roughness: 0.4 })); white.visible = false; S.add(white);
    const pupil = m(unit, mat('#16110f', { roughness: 0.35 })); S.add(pupil);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), shineM); shine.position.set(-0.3, 0.36, 0.78); pupil.add(shine);
    const up = m(lidGeo, lidM); up.rotation.order = 'ZYX'; S.add(up);
    const upLash = m(lashGeo, dark); upLash.rotation.order = 'ZYX'; S.add(upLash);
    const lo = m(lidGeoL, lidM); lo.rotation.order = 'ZYX'; S.add(lo);
    const loLash = m(lashGeoL, dark); loLash.rotation.order = 'ZYX'; S.add(loLash);
    for (const o of [white, pupil, up, upLash, lo, loLash]) o.castShadow = false;
    F.eyes.push({ s, g, S, white, pupil, up, upLash, lo, loLash });
  }
  // ---- brows: bendable bars that hug the forehead (vertex-deformed sphere)
  for (const s of [1, -1]) {
    const geo = new THREE.SphereGeometry(1, 14, 9).rotateZ(-Math.PI / 2);
    const p = geo.attributes.position.array, base = new Float32Array(p.length);
    for (let k = 0; k < p.length; k += 3) { const u = p[k], y = p[k + 1], z = p[k + 2], r = Math.hypot(y, z) || 1; base[k] = u; base[k + 1] = r > 1e-4 ? y / r : 0; base[k + 2] = r > 1e-4 ? z / r : 0; }
    const b = m(geo, brow); b.castShadow = false; b.userData.side = s; head.add(b);
    F.brows.push({ s, geo, base, mesh: b });
  }
  if (!SIMPLE) head.add(m(new THREE.SphereGeometry(0.034, 10, 8), mat(skin), 0, -0.03, 0.25));             // nose
  for (const s of [1, -1]) { const ear = m(new THREE.SphereGeometry(0.05, 10, 8), mat(skin), s * 0.25, 0.0, 0); ear.scale.set(0.5, 1, 0.8); head.add(ear); }
  if (P.glasses) {
    for (const s of [1, -1]) { const gl = m(new THREE.TorusGeometry(0.055, 0.0062, 6, 24), dark); orient(gl, s * 0.09, 0.015, 0.026); gl.castShadow = false; head.add(gl); }
    const br = m(new THREE.CylinderGeometry(0.005, 0.005, 0.07, 6), dark, 0, 0.03, surfZ(0, 0.03) + 0.03); br.rotation.z = Math.PI / 2; head.add(br);
  }
  if (beard) { const bd = m(new THREE.IcosahedronGeometry(0.2, 1), mat(P.beard, { flatShading: true }), 0, -0.13, 0.08); bd.scale.set(1.05, 0.6, 0.8); head.add(bd); }

  // ---- mouth: dark opening + teeth + tongue, all strips projected onto the face
  F.mouth = { hole: m(stripGeo(22, 3), mat('#3d1614', { roughness: 0.9 })), teethU: m(stripGeo(18, 1), mat('#f6f2e8', { roughness: 0.5, emissive: '#ffffff', emissiveIntensity: 0.12 })),
    teethL: m(stripGeo(18, 1), mat('#f6f2e8', { roughness: 0.5, emissive: '#ffffff', emissiveIntensity: 0.12 })), tongue: m(stripGeo(12, 3), mat('#d65a64', { roughness: 0.6 })) };
  for (const o of Object.values(F.mouth)) { o.castShadow = false; head.add(o); }

  // ---- extras: cheek blush, sweat drop, tears, anger mark
  F.blushM = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.85 });
  F.skinC = skinC; F.blushC = new THREE.Color('#ef7f86');
  F.blush = [1, -1].map(s => {
    const g = stripGeo(10, 6), cx = s * 0.142, cy = -0.052;
    fillStrip(g, u => { const h = 0.021 * Math.sqrt(Math.max(0, 1 - u * u)); return [cx + u * 0.036, cy + h, cy - h]; }, surfZ, 0.0035);
    const o = m(g, F.blushM); o.castShadow = false; o.visible = false; head.add(o); return o;
  });
  const waterM = mat('#8fd0ff', { roughness: 0.12, metalness: 0.0, emissive: '#2a5f86', emissiveIntensity: 0.35 });
  {
    const pts = []; for (let i = 0; i <= 9; i++) { const a = i / 9 * Math.PI * 0.62; pts.push(new THREE.Vector2(Math.max(0.0001, Math.sin(a)), -Math.cos(a))); } pts.push(new THREE.Vector2(0.0001, 1.75));
    const drop = new THREE.Mesh(new THREE.LatheGeometry(pts, 12), waterM); drop.scale.set(0.02, 0.02, 0.012);
    const sw = new THREE.Group(); sw.add(drop); orient(sw, 0.185, 0.13, 0.008); sw.visible = false; head.add(sw); F.sweat = sw; F.sweatDrop = drop;
  }
  F.tears = [1, -1].map(s => { const o = m(stripGeo(4, 8), waterM); o.castShadow = false; o.visible = false; o.userData.s = s; head.add(o); return o; });
  {
    const vm = mat('#d8322c', { roughness: 0.6 }), vg = new THREE.Group();
    for (const [sx, sy] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
      const a = m(new THREE.TorusGeometry(0.02, 0.0075, 6, 10, Math.PI / 2), vm, sx * 0.029, sy * 0.029, 0);
      a.rotation.z = Math.atan2(-sy, -sx) - Math.PI / 4; vg.add(a);
    }
    const vw = new THREE.Group(); vw.add(vg); orient(vw, -0.15, 0.15, 0.004); vw.visible = false; head.add(vw); F.vein = vw; F.veinInner = vg;
  }
  F.prevB = new Float64Array(8).fill(NaN); F.prevM = new Float64Array(MK.length).fill(NaN);
  return F;
}

// ---------------- applying a parameter vector ----------------
function applyBrow(b, inn, mid, out, thick) {
  const p = b.geo.attributes.position.array, base = b.base, s = b.s;
  for (let k = 0; k < p.length; k += 3) {
    const u = base[k], cy = base[k + 1], cz = base[k + 2];
    const prof = Math.sqrt(Math.max(0, 1 - u ** 4));
    const X = s * (0.093 + u * 0.05);
    const yc = 0.1 + mid + (out - inn) / 2 * u + ((inn + out) / 2 - mid) * u * u + 0.005 * (1 - u * u);
    const th = 0.0128 * thick * (1.12 - 0.2 * (u + 1) / 2);
    p[k] = X; p[k + 1] = yc + cy * th * prof; p[k + 2] = surfZ(X, yc) + 0.008 + cz * s * 0.0105 * prof;
  }
  b.geo.attributes.position.needsUpdate = true; b.geo.computeVertexNormals(); b.geo.computeBoundingSphere();
}

function applyEye(E, u, ut, l, lt, px, py, size, w, pp) {
  const s = E.s;
  E.S.scale.set(EYE_BASE * size, EYE_BASE * size * 1.1, EYE_BASE * size * 0.3);
  w = clamp(w);
  E.white.visible = w > 0.04; E.white.scale.setScalar(Math.max(0.01, w));
  const pr = (0.8 - 0.34 * w) * pp;
  // dot mode: slide within the lid; whites mode: sit on the white's surface
  const dx = clamp(px, -1, 1), dy = clamp(py, -1, 1);
  // dot eyes: the whole eye (dot + lids) shifts for gaze; with whites the pupil rolls over the white
  E.S.position.set(dx * 0.012 * (1 - w) * size, dy * 0.009 * (1 - w) * size, 0);
  const dl = Math.hypot(dx * 0.6, dy * 0.6, 1);
  const wx = dx * 0.6 / dl * 0.7, wy = dy * 0.6 / dl * 0.7, wz = 1 / dl * 0.7;
  E.pupil.position.set(wx * w, wy * w, wz * w);
  E.pupil.scale.setScalar(pr);
  const Er = 0.8 + 0.2 * w, LR = 0.96 + 0.24 * w;    // eye radius, lid radius (lids hug the eye)
  E.up.scale.setScalar(LR); E.lo.scale.setScalar(LR);
  const closed = l > u - 0.1 || u <= -0.95 || l >= 0.95;
  E.up.visible = u < 1.15 && !closed;
  E.up.rotation.set(Math.asin(clamp(-u * Er / LR, -1, 1)), 0, s * ut);
  E.lo.visible = l > -1.15 && !closed;
  E.lo.rotation.set(Math.asin(clamp(l * Er / (LR * LID_RL), -1, 1)), 0, Math.PI + s * lt);
  E.upLash.rotation.copy(E.up.rotation); E.upLash.scale.copy(E.up.scale);
  E.loLash.rotation.copy(E.lo.rotation); E.loLash.scale.copy(E.lo.scale);
  E.pupil.visible = !closed; E.white.visible = E.white.visible && !closed;
  const amU = 1.2 - u, amL = l + 1.2;
  if (closed) { E.upLash.visible = amU >= amL; E.loLash.visible = amL > amU; }
  else { E.upLash.visible = E.up.visible && amU > 0.3; E.loLash.visible = E.lo.visible && l > -0.2; }
}

function applyMouth(F, v) {
  const w = v[I.mw], y0 = v[I.my], c = v[I.mc], a = v[I.ma], wv = v[I.mwv], t = v[I.mt], up = v[I.mup], lo = v[I.mlo], pw = v[I.mpw], sx = v[I.msx];
  const mid = (u) => y0 + c * u * u + a * (0.5 * u + 0.5 * u * u) + wv * Math.sin(u * Math.PI * 3);
  const end = (u) => Math.sqrt(Math.max(0, 1 - u ** 8));
  const op = (u) => Math.pow(Math.max(0, 1 - u * u), pw);
  const top = (u) => mid(u) + t / 2 * end(u) + up * op(u), bot = (u) => mid(u) - t / 2 * end(u) - lo * op(u);
  const zf = F.zf, M = F.mouth;
  fillStrip(M.hole.geometry, u => [sx + u * w, top(u), bot(u)], zf, 0.0035);
  const open = up + lo > 0.004;
  const th = v[I.mth], tl = v[I.mtl], tg = v[I.mtg];
  M.teethU.visible = open && th > 0.001;
  if (M.teethU.visible) fillStrip(M.teethU.geometry, q => { const u = q * 0.9, yt = top(u) - 0.0022, o = Math.sqrt(op(u)); return [sx + u * w, yt, Math.max(yt - th * o, bot(u) + 0.0012)]; }, zf, 0.0048);
  M.teethL.visible = open && tl > 0.001;
  if (M.teethL.visible) fillStrip(M.teethL.geometry, q => { const u = q * 0.88, yb = bot(u) + 0.0022, o = Math.sqrt(op(u)); return [sx + u * w, Math.min(yb + tl * o, top(u) - 0.0012), yb]; }, zf, 0.0048);
  M.tongue.visible = open && tg > 0.001 && lo > 0.008;
  if (M.tongue.visible) fillStrip(M.tongue.geometry, q => { const u = q * 0.6, yb = bot(u) + 0.0015; const lim = top(u) - 0.003 - (M.teethU.visible ? th : 0); return [sx + u * w, Math.max(yb, Math.min(yb + tg * Math.pow(1 - q * q, 0.5), lim)), yb]; }, zf, 0.0058);
}

function applyExtras(F, v, et) {
  const bl = v[I.blush];
  F.blush.forEach(o => { o.visible = bl > 0.04; });
  if (bl > 0.04) F.blushM.color.copy(F.skinC).lerp(F.blushC, clamp(bl));
  const sw = v[I.sweat];
  F.sweat.visible = sw > 0.05;
  if (F.sweat.visible) { F.sweat.scale.setScalar(clamp(sw)); F.sweatDrop.position.y = -0.03 * ((et * 0.6) % 1); }
  const tr = v[I.tear];
  F.tears.forEach(o => {
    o.visible = tr > 0.05; if (!o.visible) return;
    const s = o.userData.s, x0 = s * 0.098, y0 = -0.012, len = 0.1 * clamp(tr, 0, 1.2);
    const p = o.geometry.attributes.position.array, nv = 8;
    for (let i = 0; i <= 4; i++) for (let j = 0; j <= nv; j++) {
      const k = (i * (nv + 1) + j) * 3, along = i / 4, across = j / nv - 0.5;
      const yy = y0 - len * along, wdt = 0.009 * (0.7 + 0.6 * along);
      const xx = x0 + s * 0.014 * along - across * wdt;
      p[k] = xx; p[k + 1] = yy; p[k + 2] = F.zf(xx, yy) + 0.005;
    }
    o.geometry.attributes.position.needsUpdate = true; o.geometry.computeVertexNormals(); o.geometry.computeBoundingSphere();
  });
  const vn = v[I.vein];
  F.vein.visible = vn > 0.05;
  if (F.vein.visible) F.veinInner.scale.setScalar(vn);
}

function apply(F, v, et) {
  // brows (rebuild geometry only when changed)
  for (const b of F.brows) {
    const o = b.s > 0 ? 0 : 4, pv = F.prevB;
    const vals = [v[I.bAi + o], v[I.bAm + o], v[I.bAo + o], v[I.bAt + o]];
    if (vals.some((x, i) => x !== pv[o + i])) { applyBrow(b, ...vals); vals.forEach((x, i) => pv[o + i] = x); }
  }
  for (const E of F.eyes) {
    const o = E.s > 0 ? I.eAu : I.eBu;
    applyEye(E, ...EK.map((_, i) => v[o + i]));
  }
  const mo = I.mw;
  let ch = false; for (let i = 0; i < MK.length; i++) if (v[mo + i] !== F.prevM[i]) { ch = true; F.prevM[i] = v[mo + i]; }
  if (ch) applyMouth(F, v);
  applyExtras(F, v, et);
}

function vecOf(name, t, et) {
  const ex = EXPR[name] || EXPR.neutral;
  const v = ex.v.slice();
  if (ex.anim) ex.anim(v, t, et);
  return v;
}

export function makeSetExpr(F) {
  let lastName = null, lastKey = null;
  const q = (x) => x === undefined ? '' : Math.round(x * 500);
  return (name, fx) => {
    if (fx === undefined) { if (name === lastName) return; fx = {}; }
    const ex = EXPR[name] || EXPR.neutral, from = fx.from && fx.from !== name && (fx.k ?? 1) < 1 ? fx.from : null;
    const animated = ex.anim || (from && EXPR[from] && EXPR[from].anim);
    const t = fx.t || 0, et = fx.et || 0;
    const key = `${name}|${from || ''}|${q(from ? fx.k : 1)}|${q(fx.talk)}|${q(fx.vowel)}|${q(fx.blink)}|${q(fx.look)}|${q(fx.lookY)}|${animated || ex.v[I.sweat] > 0 ? q(t) : ''}`;
    lastName = name;
    if (key === lastKey) return;
    lastKey = key;
    let v = vecOf(name, t, et);
    if (from) { const fv = vecOf(from, t, et + 10), k = smooth(fx.k); for (let i = 0; i < v.length; i++) v[i] = fv[i] + (v[i] - fv[i]) * k; }
    // lip flap layered on the emotion
    const o = clamp(fx.talk || 0);
    if (o > 0) {
      const vw = clamp(fx.vowel ?? 0.5);
      const lo = v[I.mlo];
      v[I.mlo] = lo + o * 0.032 * (1 - 0.6 * clamp(lo / 0.06)); v[I.mup] += o * 0.006;
      v[I.mw] *= 1 - 0.32 * o * vw; v[I.mpw] = Math.min(v[I.mpw], 0.55);
      v[I.mth] = Math.max(v[I.mth], 0.007 * o * (1 - vw)); v[I.mtg] = Math.max(v[I.mtg], 0.01 * o);
      for (const k of ['bAi', 'bAm', 'bBi', 'bBm']) v[I[k]] += 0.004 * o;
    }
    // gaze
    if (fx.look) both(v, 'px', p => clamp(p + fx.look * 0.9, -1, 1));
    if (fx.lookY) both(v, 'py', p => clamp(p + fx.lookY * 0.9, -1, 1));
    // blink (skip when the eyes are already shut / squeezed by the lower lid)
    const b = clamp(fx.blink || 0);
    if (b > 0 && !ex.noBlink && v[I.eAl] < 0.2 && v[I.eBl] < 0.2) both(v, 'u', u => u + (Math.min(u, -1.0) - u) * b);
    if (SIMPLE) simplify(v, name === 'blink' ? 1 : b);
    apply(F, v, et);
  };
}
