// "Toy figure" characters: chunky, rounded, big faceted heads, sculpted face features with
// expressive eyebrows, short sleeves, mitten hands. Same joint layout/API as characters.js,
// so the animation system drives them unchanged.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PRESETS, addHat } from './characters.js';
import { hair } from './toy_hair.js';
import { cloth } from './toy_cloth.js';
import { face, makeSetExpr } from './toy_face.js';
import { loft, smooth, dome, surfaceZ, conform, slab, UV_M } from './toy_body.js';

const SKIN = { light: '#f2c9a5', tan: '#d9a074', brown: '#a8693f', dark: '#6b3f22', pale: '#f3d6bf', robot: '#b8c2cc' };
// extra defaults per preset for the toy style (trousers, sleeves, hair)
const TOY = {
  person: { pants: '#2f56b0', sleeves: 'short' }, salaryman: { pants: '#26304f', sleeves: 'long' }, boss: { pants: '#3b3f46', sleeves: 'long' },
  conductor: { pants: '#23283a', sleeves: 'long' }, postman: { pants: '#2a3550', sleeves: 'short' }, soldier: { pants: '#5d7cb8', sleeves: 'long' },
  scientist: { pants: '#4a5568', sleeves: 'long' }, doctor: { pants: '#5f9e8f', sleeves: 'long' }, worker: { pants: '#3d4a63', sleeves: 'short' },
  kid: { pants: '#3a7bd5', sleeves: 'short' }, woman: { pants: '#2f4858', sleeves: 'short' }, bride: { pants: '#ffffff', sleeves: 'short' },
  groom: { pants: '#1d1d22', sleeves: 'long' }, athlete: { pants: '#222222', sleeves: 'short', shorts: true }, pitcrew: { pants: '#d61f26', sleeves: 'long' },
  king: { pants: '#4b1d57', sleeves: 'long' }, caveman: { pants: '#7a5230', sleeves: 'none' }, chef: { pants: '#333333', sleeves: 'long' },
  astronaut: { pants: '#e6e6e6', sleeves: 'long' }, detective: { pants: '#5c4a36', sleeves: 'long' }, old_man: { pants: '#6b6f5e', sleeves: 'long' },
  robot: { pants: '#8e99a8', sleeves: 'long' },
};

const cache = new Map();
const mat = (c, o = {}) => { const k = c + JSON.stringify(o); if (!cache.has(k)) cache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, ...o })); return cache.get(k); };
function m(geo, material, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, material); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; }
const cap = (r, len, seg = 10) => new THREE.CapsuleGeometry(r, len, 4, seg);


// trousers fabric per preset (jeans for casual characters, twill for uniforms, wool for suits)
const DENIM = new Set(['person', 'kid', 'woman', 'worker', 'caveman']);
const shade = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
const tube = (keys, { bot = 0, top = 0, seg = 16, sub = 2, wob = null, steps = 3 } = {}) => {
  let r = sub > 1 ? smooth(keys, sub) : keys.slice();
  const f = r[0], l = r[r.length - 1];
  if (bot) r = [...dome(f.y, f.w, f.d, bot, -1, steps, { x: f.x || 0, z: f.z || 0, n: f.n || 2 }).reverse(), ...r.slice(1)];
  if (top) r = [...r.slice(0, -1), ...dome(l.y, l.w, l.d, top, 1, steps, { x: l.x || 0, z: l.z || 0, n: l.n || 2 })];
  return loft(r, { seg, wob });
};
const C = (y, r, x = 0, z = 0) => ({ y, w: r, d: r, x, z });            // round ring
// ribbed knit band (crew neck / cuffs): torus with rib bumps
function ribTorus(R, t, ribs, sx = 1, sz = 1) {
  const g = new THREE.TorusGeometry(R, t, 6, Math.max(24, ribs * 2)); g.rotateX(Math.PI / 2);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ph = Math.atan2(z, x), cx = Math.cos(ph) * R, cz = Math.sin(ph) * R;
    const k = ribs ? 1 + 0.16 * Math.cos(ph * ribs) : 1;
    p.setXYZ(i, (cx + (x - cx) * k) * sx, y * k, (cz + (z - cz) * k) * sz);
    uv.setXY(i, uv.getX(i) * 2 * Math.PI * R / UV_M, uv.getY(i) * 2 * Math.PI * t / UV_M);
  }
  g.computeVertexNormals(); return g;
}

export function makeCharacter(spec = {}) {
  const base = { ...(PRESETS[spec.type] || PRESETS.person), ...(TOY[spec.type] || TOY.person) };
  const P = { ...base, ...(spec.colors || {}) };
  const skin = SKIN[P.skin] || P.skin || SKIN.light;
  const formal = !!P.shirt && !P.dress;                       // tailored jacket over a collared shirt
  const shirt = cloth(P.body, P.shirtFabric || (formal ? 'wool' : 'cotton'));
  const pants = cloth(P.pants || '#2f56b0', P.pantsFabric || (formal ? 'wool' : DENIM.has(spec.type || 'person') ? 'denim' : 'twill'));
  const skinM = mat(skin);
  const shoes = cloth(P.shoe || (formal ? '#2c2b30' : '#5c6068'), formal ? 'leather' : 'rubber'), sole = cloth(formal ? '#1b1a1d' : '#3e4148', 'rubber');
  const root = new THREE.Group(); const parts = { root };
  const ph = (spec.id || spec.type || 'x').length;           // deterministic per-character fold phase

  // ---------- legs: one tapered trouser tube per leg, rounded top tucked into the pelvis, flared hem on a chunky shoe
  parts.legs = []; const trouserMeshes = [];
  const legWob = (th, y) => {
    const ank = Math.max(0, Math.min(1, (-0.5 - y) / 0.15));
    const knee = Math.max(0, 1 - Math.abs(y + 0.36) / 0.07) * Math.max(0, -Math.cos(th));
    return 0.035 * ank * Math.sin(y * 80 + Math.sin(th * 2 + ph) * 1.5) + 0.03 * knee * Math.sin(y * 110) + 0.012 * Math.sin(th * 3 + ph) * ank;
  };
  // each leg = hip group (thigh) -> knee group (shin) -> ankle group (shoe). Thigh and shin end in domes of the same
  // radius at the knee pivot, so bent knees stay smooth (same trick as the elbows).
  const KNEE = -0.38, ANKLE = -0.33;
  const shift = (g, dy) => { g.translate(0, dy, 0); return g; };
  parts.knees = []; parts.ankles = [];
  for (const s of [1, -1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.12, 0.8, 0);
    const knee = new THREE.Group(); knee.position.y = KNEE; hip.add(knee);
    const ankle = new THREE.Group(); ankle.position.y = ANKLE; knee.add(ankle);
    let tr;
    if (P.shorts) {
      tr = m(tube([C(-0.27, 0.1), C(-0.12, 0.104), C(-0.02, 0.106)], { top: 0.1, seg: 18 }), pants);
      hip.add(tr); hip.add(m(tube([C(-0.27, 0.078), C(-0.285, 0.104)], { sub: 1, seg: 18 }), pants));
      hip.add(m(tube([C(-0.38, 0.062), C(-0.3, 0.064), C(-0.22, 0.066)], { bot: 0.062, seg: 14 }), skinM));
      knee.add(m(shift(tube([C(-0.71, 0.05), C(-0.55, 0.056), C(-0.38, 0.062)], { top: 0.062, seg: 14 }), -KNEE), skinM));
    } else {
      tr = m(tube([C(KNEE, 0.096), C(-0.24, 0.1), C(-0.12, 0.103), C(-0.02, 0.105)], { bot: 0.096, top: 0.1, seg: 16, wob: legWob }), pants);
      hip.add(tr);
      const k = smooth([C(-0.706, 0.099), C(-0.6, 0.093), C(-0.48, 0.094), C(KNEE, 0.096)], 3);
      const rings = [C(-0.685, 0.08), ...k, ...dome(KNEE, 0.096, 0.096, 0.096, 1, 3).slice(1)];
      const shin = m(shift(loft(rings, { seg: 16, wob: legWob }), -KNEE), pants);
      knee.add(shin); trouserMeshes.push(shin);
    }
    trouserMeshes.push(tr);
    // shoe: lofted from heel to toe (rings along +z), slightly upturned toe, darker sole
    const sk = [{ y: -0.085, w: 0.074, d: 0.054, z: 0, n: 2.6 }, { y: -0.04, w: 0.08, d: 0.057, z: 0, n: 2.7 }, { y: 0.04, w: 0.083, d: 0.052, z: 0.005, n: 2.7 },
      { y: 0.11, w: 0.08, d: 0.043, z: 0.013, n: 2.6 }, { y: 0.155, w: 0.072, d: 0.035, z: 0.019, n: 2.4 }];
    const upperR = [...dome(-0.085, 0.074, 0.054, 0.035, -1, 3, { z: 0, n: 2.6 }).reverse(), ...sk.slice(1), ...dome(0.155, 0.072, 0.035, 0.045, 1, 3, { z: 0.019, n: 2.4 }).slice(1)];
    const sg = loft(upperR, { seg: 14 }); sg.rotateX(Math.PI / 2);
    const solR = upperR.map(r => ({ y: r.y, w: r.w * 1.05 + 0.003, d: Math.min(r.d, 0.014), z: r.z + r.d - 0.008, n: 3 }));
    const so = loft(solR.filter((r, i) => i % 2 === 0 || i === solR.length - 1), { seg: 12 }); so.rotateX(Math.PI / 2);
    const shoe = new THREE.Group(); shoe.position.set(0, -0.746 - KNEE - ANKLE, 0.035); shoe.add(m(sg, shoes)); shoe.add(m(so, sole)); ankle.add(shoe);
    root.add(hip); parts.legs.push(hip); parts.knees.push(knee); parts.ankles.push(ankle);
  }

  // ---------- upper body pivots at the hips
  const upper = new THREE.Group(); upper.position.y = 0.8; root.add(upper); parts.upper = upper;
  // pelvis / seat of the trousers + waistband (mostly under the shirt hem)
  upper.add(m(tube([{ y: -0.02, w: 0.205, d: 0.13, n: 2.4 }, { y: 0.04, w: 0.212, d: 0.14, n: 2.4 }, { y: 0.12, w: 0.205, d: 0.135, n: 2.4 }], { bot: 0.055, seg: 22 }), pants));
  const band = (y0, y1, w, d, mtl) => m(loft([{ y: y0 + 0.006, w: w - 0.006, d: d - 0.006, n: 2.4 }, { y: y0, w, d, n: 2.4 }, { y: y1, w, d, n: 2.4 }, { y: y1 + 0.004, w: w - 0.01, d: d - 0.01, n: 2.4 }], { seg: 24 }), mtl);
  if (P.belt) {
    upper.add(band(-0.02, 0.04, 0.224, 0.153, cloth(P.belt, 'leather')));
    const bk = m(new RoundedBoxGeometry(0.06, 0.05, 0.016, 1, 0.006), mat('#c9b26a', { metalness: 0.5, roughness: 0.45 }), 0, 0.01, 0.152); upper.add(bk);
  } else if (!P.dress) upper.add(band(-0.015, 0.07, 0.219, 0.148, pants));

  if (P.dress) {
    const dk = [{ y: -0.75, w: 0.42, d: 0.38 }, { y: -0.5, w: 0.355, d: 0.31 }, { y: -0.22, w: 0.27, d: 0.21 }, { y: 0.04, w: 0.226, d: 0.15, n: 2.4 }, { y: 0.16, w: 0.222, d: 0.146, n: 2.4 }];
    const dr = [{ y: -0.72, w: 0.37, d: 0.33 }, ...smooth(dk, 3)];
    const dw = (th, y) => 0.06 * Math.max(0, (0.0 - y) / 0.75) * Math.sin(th * 9 + ph);
    upper.add(m(loft(dr, { seg: 36, wob: dw }), cloth(P.body, P.shirtFabric || 'satin')));
    trouserMeshes.forEach(t => t.visible = false);
  }

  // ---------- torso: one sculpted, slightly tapered form; rounded shoulders; hem stands proud over the waistband
  const hemY = formal ? -0.035 : 0.03;
  const tk = [
    { y: hemY + 0.008, w: formal ? 0.245 : 0.238, d: formal ? 0.162 : 0.156, n: 2.5 }, { y: 0.13, w: 0.228, d: 0.149, n: 2.5 },
    { y: 0.28, w: 0.236, d: 0.152, n: 2.5 }, { y: 0.42, w: 0.252, d: 0.158, n: 2.6 }, { y: 0.5, w: 0.256, d: 0.152, n: 2.6 },
    { y: 0.56, w: 0.224, d: 0.13, n: 2.4 }, { y: 0.598, w: 0.14, d: 0.098, n: 2.2 }, { y: 0.614, w: 0.068, d: 0.06, n: 2 }];
  const prof = smooth(tk, 3);
  const torsoRings = [{ y: hemY + 0.035, w: 0.205, d: 0.128, n: 2.5 }, { y: hemY, w: tk[0].w, d: tk[0].d, n: 2.5 }, ...prof, { y: 0.62, w: 0, d: 0 }];
  const torsoWob = (th, y) => {
    const hem = Math.max(0, 1 - (y - hemY) / 0.16), side = Math.pow(Math.abs(Math.sin(th)), 4);
    const waist = Math.max(0, 1 - Math.abs(y - 0.15) / 0.09);
    const pit = Math.max(0, 1 - Math.abs(y - 0.44) / 0.08) * Math.pow(Math.abs(Math.sin(th)), 6);
    const drape = Math.max(0, Math.min(1, (0.36 - y) / 0.2, (y - 0.12) / 0.06)) * (formal ? 0.3 : 1);
    return 0.04 * hem * (0.6 + 0.4 * Math.sin(th * 5 + ph)) * (formal ? 0.3 : 1) + 0.03 * side * waist * Math.sin(y * 85 + th) - 0.025 * pit * (0.5 + 0.5 * Math.sin(y * 70 + th * 2))
      + 0.014 * drape * Math.sin(th * 3 + ph * 0.7) * Math.cos(th * 2);
  };
  const torso = m(loft(torsoRings, { seg: 26, wob: torsoWob }), shirt); upper.add(torso);
  const sz = surfaceZ(prof);
  const deco = (geo, material, off) => upper.add(m(conform(geo, sz, off), material));
  // neckline
  upper.add(m(new THREE.CylinderGeometry(0.062, 0.066, 0.12, 14), skinM, 0, 0.63));
  if (formal) {
    const sm = cloth(P.shirt, 'cotton');
    deco(slab([[-0.08, 0.612], [0.08, 0.612], [0.0, 0.375]], 0.002, 0.015), sm, 0.002);
    upper.add(m(ribTorus(0.074, 0.02, 0, 1.08, 1.0), sm, 0, 0.607));           // shirt collar band (no ribs)
    for (const s of [1, -1]) {
      // jacket lapel with notch
      deco(slab([[s * 0.07, 0.614], [s * 0.118, 0.592], [s * 0.138, 0.525], [s * 0.11, 0.51], [s * 0.128, 0.49], [s * 0.012, 0.352], [s * 0.004, 0.37]], 0.009, 0.015), shirt, 0.004);
    }
    deco(slab([[-0.004, 0.36], [0.004, 0.36], [0.004, hemY + 0.01], [-0.004, hemY + 0.01]], 0.003, 0.03), cloth(shade(P.body, 0.6), 'wool'), 0.001);
    for (const s of [1, -1]) deco(slab([[s * 0.075, 0.12], [s * 0.175, 0.12], [s * 0.172, 0.148], [s * 0.078, 0.148]], 0.007, 0.02), shirt, 0.002);
  } else {
    upper.add(m(ribTorus(0.078, 0.017, 26, 1.1, 0.98), shirt, 0, 0.603));     // ribbed crew neck
  }
  if (P.tie) {
    const tm = cloth(P.tie, 'satin');
    deco(slab([[-0.018, 0.598], [0.018, 0.598], [0.013, 0.57], [-0.013, 0.57]], 0.012, 0.01), tm, 0.006);
    deco(slab([[-0.012, 0.572], [0.012, 0.572], [0.03, 0.39], [0, 0.355], [-0.03, 0.39]], 0.006, 0.015), tm, formal ? 0.016 : 0.004);
  }
  if (P.buttons) for (let i = 0; i < 3; i++) { const y = (formal ? 0.3 : 0.47) - i * 0.1, b = m(new THREE.CylinderGeometry(0.014, 0.014, 0.008, 10), mat(P.buttons, { roughness: 0.5 }), 0, y, sz(0, y) + (formal ? 0.01 : 0.004)); b.rotation.x = Math.PI / 2; upper.add(b); }
  if (P.strap) { const st = m(new RoundedBoxGeometry(0.05, 0.62, 0.34, 2, 0.01), cloth(P.strap, 'leather'), 0, 0.3); st.rotation.z = 0.62; upper.add(st); }
  if (P.number) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.font = 'bold 100px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(P.number, 64, 70);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const pg = new THREE.PlaneGeometry(0.2, 0.2, 6, 6); pg.translate(0, 0.33, 0);
    upper.add(m(conform(pg, sz, 0.003), new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, roughness: 0.8 })));
  }

  // ---------- head (unchanged)
  const headPivot = new THREE.Group(); headPivot.position.y = 0.64; upper.add(headPivot); parts.head = headPivot;
  const head = new THREE.Group(); head.position.y = 0.3; head.scale.setScalar(1.16); headPivot.add(head);
  const skull = m(new THREE.SphereGeometry(0.26, 20, 14), mat(skin, { flatShading: true, roughness: 0.75 })); skull.scale.set(1, 1.05, 0.95); head.add(skull);
  hair(head, P);
  if (P.hat) { const h = new THREE.Group(); h.scale.setScalar(1.12); h.position.y = 0.01; head.add(h); addHat(h, P.hat, P.hatColor || '#333'); }
  const F = face(head, P, skin);

  // ---------- arms: one continuous tapered limb. Shoulder cap (sleeve dome) is centred on the pivot so it never
  // opens a gap; upper arm and forearm end in domes of the same radius at the elbow pivot, so bends stay smooth.
  parts.arms = [];
  const elbowWob = (th, y) => 0.05 * Math.max(0, 1 - Math.abs(y + 0.27) / 0.07) * Math.sin(y * 140) * Math.max(0, Math.cos(th) * 0.5 + 0.5);
  for (const s of [1, -1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.29, 0.5, 0); sh.rotation.order = 'ZXY';
    const el = new THREE.Group(); el.position.y = -0.29; sh.add(el);
    const hand = new THREE.Group(); hand.position.y = -0.27; el.add(hand);
    const long = P.sleeves === 'long';
    if (long) {
      const sr = 0.069;
      sh.add(m(tube([C(-0.29, sr), C(-0.16, 0.071), C(-0.05, 0.075), C(0, 0.077)], { bot: sr, top: 0.068, seg: 16, steps: 3, wob: elbowWob }), shirt));
      el.add(m(tube([C(-0.175, 0.062), C(-0.12, 0.065), C(-0.05, 0.067), C(0, sr)], { top: sr, seg: 16, steps: 3 }), shirt));
      el.add(m(loft([C(-0.17, 0.048), C(-0.192, 0.067), C(-0.175, 0.063)], { seg: 18 }), shirt));   // turned hem
      if (formal) el.add(m(tube([C(-0.205, 0.05), C(-0.17, 0.052)], { sub: 1, seg: 14 }), cloth(P.shirt, 'cotton')));   // shirt cuff
      el.add(m(tube([C(-0.235, 0.044), C(-0.15, 0.047)], { sub: 1, seg: 12 }), skinM));                         // wrist
    } else {
      const bare = P.sleeves === 'none';
      sh.add(m(tube([C(-0.29, 0.054), C(-0.16, 0.059), C(-0.04, 0.064)], { bot: 0.054, top: bare ? 0.075 : 0.05, seg: 14, steps: 3 }), skinM));
      el.add(m(tube([C(-0.215, 0.045), C(-0.1, 0.05), C(0, 0.054)], { bot: 0.03, top: 0.054, seg: 14, steps: 3 }), skinM));
      if (!bare) {   // short sleeve: rounded cap blending into the shoulder, flared hem that stands proud of the arm
        const sw = (th, y) => 0.045 * Math.max(0, 1 - (y + 0.155) / 0.08) * Math.sin(th * 4 + ph + s);
        const k = smooth([{ y: -0.165, w: 0.09, d: 0.086, x: s * 0.01 }, { y: -0.1, w: 0.09, d: 0.087, x: s * 0.005 }, { y: -0.03, w: 0.092, d: 0.088, x: -s * 0.004 }, { y: 0, w: 0.09, d: 0.086, x: -s * 0.008 }], 2);
        const r = [{ y: -0.148, w: 0.068, d: 0.066, x: s * 0.008 }, ...k, ...dome(0, 0.09, 0.086, 0.07, 1, 4, { x: -s * 0.008 }).slice(1)];
        sh.add(m(loft(r, { seg: 20, wob: sw }), shirt));
      }
    }
    // chunky hand: soft palm, four snug finger lumps curling toward the palm side, a thumb
    const hg = new THREE.Group(); hg.scale.setScalar(1.22); hg.position.y = 0.012; hand.add(hg);
    hg.add(m(tube([{ y: -0.03, w: 0.031, d: 0.046, n: 3 }, { y: 0.02, w: 0.033, d: 0.046, n: 3 }, { y: 0.05, w: 0.028, d: 0.038, n: 2.6 }, { y: 0.066, w: 0.025, d: 0.032 }], { bot: 0.01, top: 0.01, seg: 12, sub: 2 }), skinM));
    for (let f = 0; f < 4; f++) {
      const z = -0.029 + f * 0.0195, L = f === 0 ? 0.024 : 0.032 - Math.abs(f - 1.7) * 0.003;
      hg.add(m(tube([C(-0.03 - L, 0.0135, -s * 0.009, z), C(-0.03 - L * 0.5, 0.0145, -s * 0.002, z), C(-0.02, 0.015, 0, z)], { bot: 0.013, seg: 6, sub: 1, steps: 2 }), skinM));
    }
    const th = m(new THREE.CapsuleGeometry(0.017, 0.03, 2, 8), skinM, -s * 0.012, -0.002, 0.043); th.rotation.set(0.5, 0, -s * 0.3); hg.add(th);
    upper.add(sh); parts.arms.push({ sh, el, hand });
  }
  parts.setExpr = makeSetExpr(F);
  parts.setExpr('neutral');
  root.scale.setScalar((P.scale || 1) * (spec.scale || 1) * 0.95);
  root.userData.parts = parts;
  return root;
}
