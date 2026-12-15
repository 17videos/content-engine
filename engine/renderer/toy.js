// "Toy figure" characters: chunky, rounded, big faceted heads, sculpted face features with
// expressive eyebrows, short sleeves, mitten hands. Same joint layout/API as characters.js,
// so the animation system drives them unchanged.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PRESETS, addHat } from './characters.js';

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

function hair(head, style, color, s) {
  if (!style || style === 'bald') return;
  const hm = mat(color, { flatShading: true });
  // low-poly cap over the top/back of the head, tilted back so the forehead and face stay clear
  const top = m(new THREE.SphereGeometry(0.272, 20, 8, 0, Math.PI * 2, 0, 1.2), hm, 0, 0.01, -0.01);
  top.rotation.x = -0.42; top.scale.set(1, 1.06, 0.97); head.add(top);
  if (style === 'long') { const b = m(cap(0.2, 0.3, 12), hm, 0, -0.15, -0.09); b.scale.set(1.15, 1, 0.6); head.add(b); }
  if (style === 'bun') head.add(m(new THREE.IcosahedronGeometry(0.09, 1), hm, 0, 0.27, -0.12));
  if (style === 'messy') for (let i = 0; i < 6; i++) { const t = m(new THREE.IcosahedronGeometry(0.07, 0), hm); const a = Math.PI * (0.1 + i * 0.16); t.position.set(Math.cos(a) * 0.22, 0.14 + Math.sin(a) * 0.06, -0.04); head.add(t); }
  if (style === 'short' || style === 'messy') {   // side-burn pads so it reads as a haircut, not a beanie
    for (const sx of [1, -1]) { const sb = m(new THREE.BoxGeometry(0.05, 0.1, 0.1), hm, sx * 0.235, 0.02, 0.0); head.add(sb); }
  }
}

function face(head, P, skin) {
  const dark = mat('#1d1715'), brow = mat(P.browColor || (P.hair === 'bald' || !P.hair ? '#5a3c2a' : P.hairColor || '#2a1d14'));
  const F = {};
  F.eyes = [-1, 1].map(s => { const e = m(new THREE.SphereGeometry(0.03, 12, 10), dark, s * 0.088, 0.015, 0.232); e.scale.z = 0.5; head.add(e); return e; });
  F.whites = [-1, 1].map(s => { const w = m(new THREE.SphereGeometry(0.05, 14, 10), mat('#ffffff'), s * 0.088, 0.015, 0.222); w.scale.z = 0.4; w.visible = false; head.add(w); return w; });
  F.brows = [-1, 1].map(s => { const b = m(new RoundedBoxGeometry(0.095, 0.026, 0.03, 2, 0.01), brow, s * 0.092, 0.095, 0.226); head.add(b); b.userData.side = s; return b; });
  head.add(m(new THREE.SphereGeometry(0.034, 10, 8), mat(skin), 0, -0.03, 0.25));             // nose
  for (const s of [1, -1]) { const ear = m(new THREE.SphereGeometry(0.05, 10, 8), mat(skin), s * 0.25, 0.0, 0); ear.scale.set(0.5, 1, 0.8); head.add(ear); }
  if (P.glasses) for (const s of [1, -1]) { const g = m(new THREE.TorusGeometry(0.052, 0.008, 6, 20), dark, s * 0.088, 0.015, 0.24); head.add(g); }
  if (P.beard) { const bd = m(new THREE.IcosahedronGeometry(0.2, 1), mat(P.beard, { flatShading: true }), 0, -0.13, 0.08); bd.scale.set(1.05, 0.6, 0.8); head.add(bd); }
  // mouth variants
  const mouthMat = mat('#4a1f1c');
  const mk = (geo, rotZ = 0, sy = 1) => { const o = m(geo, mouthMat, 0, -0.105, 0.228); o.rotation.z = rotZ; o.scale.y = sy; o.visible = false; head.add(o); return o; };
  F.mouth = {
    line: mk(new RoundedBoxGeometry(0.085, 0.016, 0.02, 2, 0.007)),
    smile: mk(new THREE.TorusGeometry(0.05, 0.011, 6, 16, Math.PI), Math.PI),
    frown: mk(new THREE.TorusGeometry(0.045, 0.011, 6, 16, Math.PI), 0),
    open: mk(new THREE.SphereGeometry(0.04, 14, 10), 0, 1.0),
    grin: mk(new THREE.SphereGeometry(0.055, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0, 0.8),
    smirk: mk(new THREE.TorusGeometry(0.045, 0.01, 6, 12, Math.PI * 0.6), Math.PI * 1.15),
  };
  F.mouth.frown.position.y = -0.13; F.mouth.open.scale.z = 0.5; F.mouth.grin.scale.z = 0.5; F.mouth.grin.position.y = -0.095;
  if (P.beard) Object.values(F.mouth).forEach(o => { o.position.z = 0.24; });
  return F;
}

// brow angle (+ = inner end down = angry), brow lift, mouth, eye style
const EXPR = {
  neutral: [0.0, 0, 'line', 'dot'], happy: [-0.15, 0.012, 'grin', 'dot'], shocked: [-0.25, 0.035, 'open', 'wide'],
  sad: [-0.45, 0.0, 'frown', 'dot'], angry: [0.45, -0.012, 'frown', 'dot'], smug: [0.15, 0.0, 'smirk', 'half'],
  worried: [-0.4, 0.015, 'line', 'dot'], confused: ['mixed', 0.01, 'line', 'dot'], blink: [0.0, 0, 'line', 'closed'],
  talk: [-0.05, 0.008, 'open', 'dot'],
};

export function makeCharacter(spec = {}) {
  const base = { ...(PRESETS[spec.type] || PRESETS.person), ...(TOY[spec.type] || TOY.person) };
  const P = { ...base, ...(spec.colors || {}) };
  const skin = SKIN[P.skin] || P.skin || SKIN.light;
  const shirt = mat(P.body), pants = mat(P.pants || '#2f56b0'), skinM = mat(skin), shoes = mat(P.shoe || '#3b3b40');
  const root = new THREE.Group(); const parts = { root };

  // legs
  parts.legs = [];
  for (const s of [1, -1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.12, 0.8, 0);
    if (P.dress) { /* hidden under dress */ }
    if (P.shorts) { hip.add(m(cap(0.085, 0.16), pants, 0, -0.12)); hip.add(m(cap(0.058, 0.4), skinM, 0, -0.47)); }
    else hip.add(m(cap(0.095, 0.54), pants, 0, -0.37));
    const shoe = m(new RoundedBoxGeometry(0.15, 0.1, 0.27, 3, 0.045), shoes, 0, -0.75, 0.045); hip.add(shoe);
    root.add(hip); parts.legs.push(hip);
  }
  // upper body pivots at the hips
  const upper = new THREE.Group(); upper.position.y = 0.8; root.add(upper); parts.upper = upper;
  upper.add(m(new RoundedBoxGeometry(0.4, 0.13, 0.26, 3, 0.06), pants, 0, 0.03));                 // pelvis
  if (P.dress) { const d = m(new THREE.CylinderGeometry(0.2, 0.4, 0.8, 20), shirt, 0, -0.08); upper.add(d); parts.legs.forEach(l => l.children[0].visible = false); }
  const torso = m(new RoundedBoxGeometry(0.5, 0.58, 0.3, 4, 0.13), shirt, 0, 0.31); upper.add(torso);
  const front = 0.151;
  if (P.shirt) { const v = new THREE.Shape(); v.moveTo(-0.07, 0); v.lineTo(0.07, 0); v.lineTo(0, -0.14); v.closePath(); upper.add(m(new THREE.ShapeGeometry(v), mat(P.shirt), 0, 0.585, front)); }
  if (P.tie) upper.add(m(new RoundedBoxGeometry(0.05, 0.24, 0.015, 1, 0.006), mat(P.tie), 0, 0.46, front + 0.005));
  if (P.buttons) for (let i = 0; i < 3; i++) upper.add(m(new THREE.SphereGeometry(0.014, 8, 6), mat(P.buttons), 0, 0.47 - i * 0.1, front + 0.004));
  if (P.belt) upper.add(m(new RoundedBoxGeometry(0.4, 0.05, 0.27, 1, 0.02), mat(P.belt), 0, 0.1));
  if (P.strap) { const st = m(new THREE.BoxGeometry(0.05, 0.66, 0.31), mat(P.strap), 0, 0.33); st.rotation.z = 0.62; upper.add(st); }
  if (P.number) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.font = 'bold 100px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(P.number, 64, 70);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    upper.add(m(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshStandardMaterial({ map: t, transparent: true }), 0, 0.33, front + 0.004));
  }
  upper.add(m(new THREE.CylinderGeometry(0.065, 0.07, 0.1, 12), skinM, 0, 0.62));                // neck
  // head
  const headPivot = new THREE.Group(); headPivot.position.y = 0.64; upper.add(headPivot); parts.head = headPivot;
  const head = new THREE.Group(); head.position.y = 0.3; head.scale.setScalar(1.16); headPivot.add(head);
  const skull = m(new THREE.SphereGeometry(0.26, 20, 14), mat(skin, { flatShading: true, roughness: 0.75 })); skull.scale.set(1, 1.05, 0.95); head.add(skull);
  hair(head, P.hair, P.hairColor || '#2a1d14');
  if (P.hat) { const h = new THREE.Group(); h.scale.setScalar(1.12); h.position.y = 0.01; head.add(h); addHat(h, P.hat, P.hatColor || '#333'); }
  const F = face(head, P, skin);
  // arms: shoulder -> elbow -> hand (mitten + thumb)
  parts.arms = [];
  for (const s of [1, -1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.29, 0.5, 0); sh.rotation.order = 'ZXY';
    const sleeve = P.sleeves === 'long' ? shirt : P.sleeves === 'none' ? skinM : shirt;
    sh.add(m(cap(0.07, 0.1), sleeve, 0, -0.06));
    sh.add(m(cap(0.056, 0.2), P.sleeves === 'long' ? shirt : skinM, 0, -0.17));
    const el = new THREE.Group(); el.position.y = -0.29; sh.add(el);
    el.add(m(cap(0.053, 0.17), P.sleeves === 'long' ? shirt : skinM, 0, -0.11));
    const hand = new THREE.Group(); hand.position.y = -0.27; el.add(hand);
    const mit = m(new THREE.SphereGeometry(0.07, 14, 10), skinM); mit.scale.set(0.75, 1.0, 0.62); hand.add(mit);
    const th = m(cap(0.024, 0.05, 6), skinM, s * -0.045, 0.02, 0.03); th.rotation.z = s * 0.6; hand.add(th);
    upper.add(sh); parts.arms.push({ sh, el, hand });
  }
  let last = null;
  parts.setExpr = (e) => {
    if (e === last) return; last = e;
    const [ang, lift, mouth, eyes] = EXPR[e] || EXPR.neutral;
    F.brows.forEach(b => { const s = b.userData.side; const a = ang === 'mixed' ? (s > 0 ? -0.3 : 0.25) : ang; b.rotation.z = -s * a; b.position.y = 0.095 + lift + (ang === 'mixed' && s > 0 ? 0.02 : 0); });
    Object.entries(F.mouth).forEach(([k, o]) => o.visible = k === mouth);
    F.whites.forEach(w => w.visible = eyes === 'wide');
    F.eyes.forEach(ey => { ey.scale.set(eyes === 'closed' ? 1.2 : eyes === 'wide' ? 0.6 : 1, eyes === 'closed' ? 0.2 : eyes === 'half' ? 0.55 : eyes === 'wide' ? 0.6 : 1.15, 0.5); ey.position.z = eyes === 'wide' ? 0.245 : 0.232; });
  };
  parts.setExpr('neutral');
  root.scale.setScalar((P.scale || 1) * (spec.scale || 1) * 0.95);
  root.userData.parts = parts;
  return root;
}
