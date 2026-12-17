// Procedural cartoon characters: big pill-shaped heads, simple bodies, stick limbs.
// Everything is built from primitives, so the look is ours and needs no asset licences.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const SKIN = { light: '#f3d9c4', tan: '#d9a77c', brown: '#a8714a', dark: '#6e4429', pale: '#e9e4df' };

// Character presets the script writer can choose from.
export const PRESETS = {
  person:     { body: '#5b7fd1', shirt: null, tie: null, hair: 'short', hairColor: '#2b2118', skin: 'light' },
  salaryman:  { body: '#2c3a63', shirt: '#ffffff', tie: '#c8323a', hair: 'short', hairColor: '#1d1a18', skin: 'light' },
  boss:       { body: '#4a4f57', shirt: '#ffffff', tie: '#7b2d8b', hair: 'bald', skin: 'light', glasses: true, scale: 1.05 },
  conductor:  { body: '#23283a', shirt: '#ffffff', tie: '#23283a', hat: 'cap', hatColor: '#1c2030', skin: 'light', buttons: '#d8b648' },
  soldier:    { body: '#6f8fc9', belt: '#5a3b22', hat: 'helmet', hatColor: '#6f8fc9', skin: 'light', strap: '#c9b38a' },
  scientist:  { body: '#f4f4f2', shirt: '#9fc3e8', tie: '#3a6ea5', hair: 'messy', hairColor: '#9a9a9a', skin: 'pale', glasses: true },
  doctor:     { body: '#f4f4f2', shirt: '#7fcbb5', hair: 'short', hairColor: '#3b2a1e', skin: 'tan', stethoscope: true },
  postman:    { body: '#41577d', shirt: '#dfe6ee', tie: '#2a3550', hat: 'cap', hatColor: '#2a3550', skin: 'light', strap: '#7a4a25', buttons: '#d8b648' },
  worker:     { body: '#e0782f', belt: '#3c3c3c', hat: 'hardhat', hatColor: '#f2c230', skin: 'tan' },
  kid:        { body: '#f05a5a', hair: 'short', hairColor: '#5a3a1e', skin: 'light', scale: 0.72 },
  woman:      { body: '#c95b8e', hair: 'long', hairColor: '#3a2416', skin: 'tan' },
  bride:      { body: '#ffffff', dress: true, hair: 'bun', hairColor: '#6b4423', skin: 'light', veil: true },
  groom:      { body: '#1d1d22', shirt: '#ffffff', tie: '#1d1d22', hair: 'short', hairColor: '#2a1b10', skin: 'light' },
  athlete:    { body: '#d83a3a', hair: 'short', hairColor: '#111111', skin: 'brown', number: '7' },
  pitcrew:    { body: '#d61f26', hat: 'racinghelmet', hatColor: '#d61f26', skin: 'light' },
  king:       { body: '#7b2d8b', belt: '#d8b648', hat: 'crown', hatColor: '#e6c045', hair: 'short', hairColor: '#8a6a3a', skin: 'light', beard: '#8a6a3a' },
  caveman:    { body: '#9a6b3c', hair: 'messy', hairColor: '#3a2614', skin: 'tan', beard: '#3a2614' },
  chef:       { body: '#f6f6f6', hat: 'chef', hatColor: '#ffffff', skin: 'light', buttons: '#333333' },
  astronaut:  { body: '#eeeeee', hat: 'spacehelmet', hatColor: '#eeeeee', skin: 'light', belt: '#ff8a3d' },
  detective:  { body: '#9b7a55', hat: 'fedora', hatColor: '#4a3a2c', skin: 'light', shirt: '#ffffff', tie: '#7a1f1f' },
  old_man:    { body: '#8a8f7a', hair: 'bald', skin: 'pale', glasses: true, beard: '#dddddd', scale: 0.95 },
  robot:      { body: '#a9b4c2', skin: 'robot', hat: 'antenna', hatColor: '#a9b4c2' },
};
export const PRESET_NAMES = Object.keys(PRESETS);

const matCache = new Map();
function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...opts }));
  return matCache.get(key);
}
function mesh(geo, material, { x = 0, y = 0, z = 0, shadow = true } = {}) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = shadow; m.receiveShadow = true;
  return m;
}

// ---------- Faces (drawn onto the head's texture; front of a SphereGeometry is u=0.25) ----------
const faceCache = new Map();
export const EXPRESSIONS = ['neutral', 'happy', 'shocked', 'sad', 'angry', 'smug', 'worried', 'confused', 'blink', 'talk'];

function drawFace(skinHex, expr, glasses, beard, robot) {
  const W = 1024, H = 512, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = skinHex; g.fillRect(0, 0, W, H);
  const cx = W * 0.25, cy = H * 0.5 + 6;
  const ex = 46, ey = cy - 10;           // eye offset / height
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = '#1b1b1b'; g.fillStyle = '#1b1b1b';
  const dot = (x, y, rx, ry) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
  const line = (pts, w = 6) => { g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.stroke(); };
  const arc = (x, y, r, a0, a1, w = 6) => { g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); };
  if (robot) { g.fillStyle = '#2a3340'; g.fillRect(cx - 90, cy - 45, 180, 60); g.fillStyle = '#5ff0ff'; }

  for (const s of [-1, 1]) {
    const x = cx + s * ex;
    switch (expr) {
      case 'happy': arc(x, ey + 6, 13, Math.PI * 1.1, Math.PI * 1.9, 7); break;
      case 'blink': line([[x - 12, ey], [x + 12, ey]], 6); break;
      case 'shocked':
        g.fillStyle = '#ffffff'; dot(x, ey, 19, 23); g.fillStyle = '#1b1b1b'; dot(x, ey, 6, 7);
        g.lineWidth = 6; g.beginPath(); g.ellipse(x, ey, 19, 23, 0, 0, Math.PI * 2); g.stroke(); break;
      case 'smug': dot(x, ey + 3, 8, 6); line([[x - 15, ey - 4], [x + 15, ey - 4]], 6); break;
      default: g.fillStyle = robot ? '#5ff0ff' : '#1b1b1b'; dot(x, ey, 8, 11); g.fillStyle = '#1b1b1b';
    }
    // eyebrows
    const by = ey - 30;
    if (expr === 'angry') line([[x - s * 18, by - 8], [x + s * 14, by + 8]], 7);
    else if (expr === 'sad' || expr === 'worried') line([[x - s * 16, by + 7], [x + s * 14, by - 6]], 6);
    else if (expr === 'shocked') arc(x, by - 4, 18, Math.PI * 1.15, Math.PI * 1.85, 6);
    else if (expr === 'confused') line(s < 0 ? [[x - 14, by - 6], [x + 14, by - 10]] : [[x - 14, by + 4], [x + 14, by + 2]], 6);
    if (glasses) { g.lineWidth = 5; g.beginPath(); g.arc(x, ey, 26, 0, Math.PI * 2); g.stroke(); }
  }
  if (glasses) line([[cx - ex + 26, ey], [cx + ex - 26, ey]], 5);

  const my = cy + 52;
  g.fillStyle = '#5a1f1f';
  switch (expr) {
    case 'happy': g.beginPath(); g.moveTo(cx - 30, my - 6); g.quadraticCurveTo(cx, my + 36, cx + 30, my - 6); g.closePath(); g.fill(); break;
    case 'shocked': dot(cx, my + 6, 15, 20); break;
    case 'talk': dot(cx, my + 2, 16, 11); break;
    case 'sad': case 'worried': arc(cx, my + 24, 24, Math.PI * 1.2, Math.PI * 1.8, 6); break;
    case 'angry': g.fillRect(cx - 24, my - 4, 48, 14); g.fillStyle = '#fff'; g.fillRect(cx - 20, my, 40, 5); break;
    case 'smug': line([[cx - 18, my + 4], [cx + 6, my + 6], [cx + 24, my - 6]], 6); break;
    case 'confused': line([[cx - 20, my + 6], [cx - 6, my], [cx + 8, my + 6], [cx + 22, my]], 6); break;
    default: arc(cx, my - 18, 22, Math.PI * 0.25, Math.PI * 0.75, 6);
  }
  if (beard) {
    g.fillStyle = beard; g.beginPath();
    g.moveTo(cx - 95, cy + 5); g.quadraticCurveTo(cx, cy + 210, cx + 95, cy + 5);
    g.lineTo(cx + 60, cy + 40); g.quadraticCurveTo(cx, cy + 95, cx - 60, cy + 40); g.closePath(); g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}
function faceTexture(skin, expr, glasses, beard, robot) {
  const key = [skin, expr, glasses, beard, robot].join('|');
  if (!faceCache.has(key)) faceCache.set(key, drawFace(skin, expr, glasses, beard, robot));
  return faceCache.get(key);
}

// ---------- Hats & hair ----------
function addHair(head, style, color) {
  const m = mat(color);
  if (style === 'bald' || !style) return;
  const cap = mesh(new THREE.SphereGeometry(0.212, 32, 16, 0, Math.PI * 2, 0, 1.25), m, { y: 0 });
  cap.rotation.x = -0.42; head.add(cap);
  if (style === 'messy') for (let i = 0; i < 5; i++) {
    const tuft = mesh(new THREE.SphereGeometry(0.07, 10, 8), m);
    const a = Math.PI * (0.15 + i * 0.175);
    tuft.position.set(Math.cos(a) * 0.19, 0.06 + Math.sin(a) * 0.05, -0.05 - Math.sin(a) * 0.08);
    head.add(tuft);
  }
  if (style === 'long') {
    const back = mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.42, 20, 1, false, Math.PI * 0.5, Math.PI), m, { y: -0.17, z: -0.02 });
    head.add(back);
  }
  if (style === 'bun') head.add(mesh(new THREE.SphereGeometry(0.08, 16, 12), m, { y: 0.2, z: -0.12 }));
}
export function addHat(head, type, color) {
  const m = mat(color), top = 0.24;
  const grp = new THREE.Group(); head.add(grp);
  switch (type) {
    case 'cap':
      grp.add(mesh(new THREE.CylinderGeometry(0.23, 0.215, 0.12, 24), m, { y: top - 0.02 }));
      grp.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.015, 20, 1, false, -Math.PI / 2, Math.PI), mat('#111111'), { y: top - 0.075, z: 0.12 }));
      grp.add(mesh(new THREE.BoxGeometry(0.08, 0.04, 0.01), mat('#d8b648'), { y: top - 0.01, z: 0.225 }));
      break;
    case 'helmet':
      grp.add(mesh(new THREE.SphereGeometry(0.235, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m, { y: top - 0.12 }));
      grp.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.015, 24), m, { y: top - 0.12 }));
      grp.add(mesh(new THREE.BoxGeometry(0.03, 0.07, 0.36), m, { y: top + 0.11 }));
      break;
    case 'hardhat':
      grp.add(mesh(new THREE.SphereGeometry(0.23, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m, { y: top - 0.1 }));
      grp.add(mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.015, 24), m, { y: top - 0.1, z: 0.02 }));
      break;
    case 'racinghelmet':
      grp.add(mesh(new THREE.SphereGeometry(0.255, 24, 16), m, { y: 0.02 }));
      grp.add(mesh(new THREE.SphereGeometry(0.2, 20, 12, -0.9, 1.8, 1.2, 0.7), mat('#222a33', { roughness: 0.2 }), { y: 0.04, z: 0.07 }));
      break;
    case 'spacehelmet':
      grp.add(mesh(new THREE.SphereGeometry(0.3, 24, 16), mat('#cfe8ff', { transparent: true, opacity: 0.25, roughness: 0.05 }), { y: -0.02 }));
      break;
    case 'crown':
      grp.add(mesh(new THREE.CylinderGeometry(0.16, 0.15, 0.1, 8, 1, true), mat(color, { metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide }), { y: top + 0.04 }));
      for (let i = 0; i < 5; i++) { const s = mesh(new THREE.ConeGeometry(0.03, 0.08, 4), mat(color, { metalness: 0.6, roughness: 0.3 })); const a = i / 5 * Math.PI * 2; s.position.set(Math.cos(a) * 0.15, top + 0.12, Math.sin(a) * 0.15); grp.add(s); }
      break;
    case 'chef':
      grp.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.16, 20), m, { y: top + 0.04 }));
      grp.add(mesh(new THREE.SphereGeometry(0.21, 20, 12), m, { y: top + 0.17 }));
      break;
    case 'fedora':
      grp.add(mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.17, 20), m, { y: top + 0.02 }));
      grp.add(mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.015, 24), m, { y: top - 0.06 }));
      break;
    case 'tophat':
      grp.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.3, 20), m, { y: top + 0.1 }));
      grp.add(mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.015, 24), m, { y: top - 0.05 }));
      break;
    case 'antenna':
      grp.add(mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.16), mat('#555'), { y: top + 0.06 }));
      grp.add(mesh(new THREE.SphereGeometry(0.035), mat('#ff4d4d', { emissive: '#ff2222', emissiveIntensity: 0.6 }), { y: top + 0.15 }));
      break;
  }
}

// ---------- Build a character ----------
export function makeCharacter(spec = {}) {
  const P = { ...(PRESETS[spec.type] || PRESETS.person), ...(spec.colors || {}) };
  const limb = mat(P.limb || '#262626');
  const skinHex = P.skin === 'robot' ? '#a9b4c2' : (SKIN[P.skin] || P.skin || SKIN.light);
  const root = new THREE.Group();
  const parts = { root };

  // legs (pivot at hips)
  parts.legs = [];
  for (const s of [1, -1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.09, 0.78, 0);
    hip.add(mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.74, 10), limb, { y: -0.37 }));
    hip.add(mesh(new RoundedBoxGeometry(0.11, 0.07, 0.2, 2, 0.03), mat(P.shoe || '#1a1a1a'), { y: -0.75, z: 0.04 }));
    root.add(hip); parts.legs.push(hip);
  }
  // upper body (pivot at hips so the character can bow/lean)
  const upper = new THREE.Group(); upper.position.y = 0.78; root.add(upper); parts.upper = upper;
  if (P.dress) {
    upper.add(mesh(new THREE.CylinderGeometry(0.16, 0.36, 0.75, 24), mat(P.body), { y: -0.05 }));
    upper.add(mesh(new RoundedBoxGeometry(0.36, 0.3, 0.24, 3, 0.08), mat(P.body), { y: 0.42 }));
    parts.legs.forEach(l => l.visible = false);
  } else {
    upper.add(mesh(new RoundedBoxGeometry(0.44, 0.58, 0.28, 4, 0.08), mat(P.body), { y: 0.3 }));
  }
  const front = 0.142;
  if (P.shirt) {
    const tri = new THREE.Shape(); tri.moveTo(-0.08, 0); tri.lineTo(0.08, 0); tri.lineTo(0, -0.2); tri.closePath();
    const sh = mesh(new THREE.ShapeGeometry(tri), mat(P.shirt), { y: 0.585, z: front, shadow: false }); upper.add(sh);
  }
  if (P.tie) {
    upper.add(mesh(new THREE.BoxGeometry(0.045, 0.3, 0.012), mat(P.tie), { y: 0.42, z: front + 0.006 }));
    upper.add(mesh(new THREE.BoxGeometry(0.06, 0.04, 0.014), mat(P.tie), { y: 0.565, z: front + 0.006 }));
  }
  if (P.buttons) for (let i = 0; i < 3; i++) upper.add(mesh(new THREE.SphereGeometry(0.016, 8, 6), mat(P.buttons), { y: 0.45 - i * 0.1, z: front + 0.005, shadow: false }));
  if (P.belt) upper.add(mesh(new THREE.BoxGeometry(0.45, 0.05, 0.29), mat(P.belt), { y: 0.08 }));
  if (P.strap) { const st = mesh(new THREE.BoxGeometry(0.05, 0.7, 0.29), mat(P.strap), { y: 0.33 }); st.rotation.z = 0.6; upper.add(st); }
  if (P.number) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.font = 'bold 100px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(P.number, 64, 70);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    upper.add(mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshStandardMaterial({ map: t, transparent: true }), { y: 0.33, z: front + 0.004, shadow: false }));
  }
  if (P.stethoscope) { const t = mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 20, Math.PI), mat('#333'), { y: 0.5, z: front + 0.01 }); t.rotation.z = Math.PI; upper.add(t); }
  if (P.veil) { const v = mesh(new THREE.ConeGeometry(0.3, 0.8, 20, 1, true), mat('#ffffff', { transparent: true, opacity: 0.55, side: THREE.DoubleSide }), { y: 0.62, z: -0.08 }); upper.add(v); }
  // neck + head
  upper.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 10), mat(skinHex), { y: 0.62 }));
  const headPivot = new THREE.Group(); headPivot.position.y = 0.64; upper.add(headPivot); parts.head = headPivot;
  const head = new THREE.Group(); head.position.y = 0.25; head.scale.set(1, 1.28, 1); headPivot.add(head);
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTexture(skinHex, 'neutral', !!P.glasses, P.beard, P.skin === 'robot'), roughness: 0.7 });
  head.add(mesh(new THREE.SphereGeometry(0.2, 48, 32), faceMat));
  parts.faceMat = faceMat;
  parts.setExpr = (e) => { faceMat.map = faceTexture(skinHex, e, !!P.glasses, P.beard, P.skin === 'robot'); };
  // ears
  for (const s of [1, -1]) head.add(mesh(new THREE.SphereGeometry(0.035, 10, 8), mat(skinHex), { x: s * 0.198, y: -0.01 }));
  addHair(head, P.hair, P.hairColor || '#222');
  if (P.hat) { const hatHolder = new THREE.Group(); hatHolder.scale.set(1, 1 / 1.28, 1); head.add(hatHolder); addHat(hatHolder, P.hat, P.hatColor || '#333'); }
  // arms: shoulder -> elbow -> hand
  parts.arms = [];
  for (const s of [1, -1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.255, 0.52, 0); sh.rotation.order = 'ZXY';
    sh.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 8), limb, { y: -0.15 }));
    const el = new THREE.Group(); el.position.y = -0.3; sh.add(el);
    el.add(mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.28, 8), limb, { y: -0.14 }));
    const hand = new THREE.Group(); hand.position.y = -0.3; el.add(hand);
    hand.add(mesh(new THREE.SphereGeometry(0.045, 10, 8), limb));
    upper.add(sh); parts.arms.push({ sh, el, hand });
  }
  const sc = (P.scale || 1) * (spec.scale || 1);
  root.scale.setScalar(sc);
  root.userData.parts = parts;
  return root;
}

// ---------- Procedural animation ----------
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const easeOutBack = (x) => { const c1 = 1.70158, c3 = c1 + 1; x = clamp(x); return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const easeInOut = (x) => { x = clamp(x); return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };

export const ACTIONS = ['idle', 'talk', 'walk', 'run', 'shocked', 'cheer', 'sad', 'point', 'wave', 'think', 'shrug', 'bow', 'fall', 'sit', 'dance', 'angry', 'nod', 'facepalm', 'jump', 'sneak', 'hold',
  // animation-library actions (toy characters; the blocky style shows them as idle)
  'sit_talk', 'stand_up', 'sprint', 'crouch', 'fold_arms', 'shake_head', 'phone', 'eat', 'throw', 'carry', 'push', 'pickup', 'punch', 'drive', 'kneel', 'swim', 'roll', 'knockback', 'flinch', 'hit', 'interact', 'open', 'plant', 'water', 'chop', 'climb', 'zombie', 'get_up'];

// Returns a pose for action at local time t (seconds since the action started).
export function pose(action, t, phase = 0) {
  // L = character's left arm (+x side), R = right arm (-x side)
  const p = { Lz: 0.12, Lx: 0, Le: -0.15, Rz: -0.12, Rx: 0, Re: -0.15, hipL: 0, hipR: 0, lean: 0, headX: 0, headZ: 0, headY: 0, bob: 0, fall: 0, sitDrop: 0, move: 0, expr: null };
  const breathe = Math.sin((t + phase) * 2.2) * 0.02;
  p.lean = breathe; p.Lz += breathe; p.Rz -= breathe;
  const k = easeOutBack(t / 0.35);
  switch (action) {
    case 'talk': {
      const g = Math.sin((t + phase) * 3.2);
      p.Rx = -0.5 - 0.25 * Math.max(0, g); p.Re = -1.0 - 0.3 * g; p.Rz = -0.25;
      p.headX = Math.sin((t + phase) * 4.5) * 0.05; p.headZ = Math.sin((t + phase) * 1.7) * 0.06;
      p.expr = Math.floor((t + phase) * 7) % 2 ? 'talk' : null; break;
    }
    case 'walk': case 'run': case 'sneak': {
      const run = action === 'run', sneak = action === 'sneak';
      const f = run ? 11 : sneak ? 5 : 7.5, a = run ? 0.75 : sneak ? 0.3 : 0.45;
      const s = Math.sin((t + phase) * f);
      p.hipL = s * a; p.hipR = -s * a;
      p.Lx = -s * a * 1.1; p.Rx = s * a * 1.1; p.Le = run ? -1.3 : -0.25; p.Re = p.Le;
      p.bob = Math.abs(Math.cos((t + phase) * f)) * (run ? 0.07 : 0.035);
      p.lean = run ? 0.22 : sneak ? 0.3 : 0.04; p.move = 1;
      if (sneak) { p.Lx = -0.9; p.Rx = -0.9; p.Le = -1.4; p.Re = -1.4; p.sitDrop = 0.1; }
      break;
    }
    case 'shocked':
      p.Lz = 0.2 + 1.9 * k; p.Rz = -0.2 - 1.9 * k; p.Le = -0.6; p.Re = -0.6;
      p.lean = -0.18 * k; p.bob = Math.max(0, Math.sin(clamp(t / 0.3) * Math.PI)) * 0.15;
      p.expr = 'shocked'; break;
    case 'cheer': {
      const b = Math.abs(Math.sin((t + phase) * 6));
      p.Lz = 2.6; p.Rz = -2.6; p.Le = -0.2 - b * 0.4; p.Re = -0.2 - b * 0.4; p.bob = b * 0.18; p.headX = -0.15;
      p.expr = 'happy'; break;
    }
    case 'sad':
      p.lean = 0.25; p.headX = 0.45; p.Lz = 0.05; p.Rz = -0.05; p.bob = -0.02; p.expr = 'sad'; break;
    case 'point':
      p.Rx = -1.2 * k; p.Rz = -0.9 * k; p.Re = 0; p.headY = 0; p.expr = p.expr || null; break;
    case 'wave':
      p.Rz = -2.5; p.Re = -0.4 + Math.sin((t + phase) * 9) * 0.5; p.expr = 'happy'; break;
    case 'think':
      p.Rx = -1.1; p.Re = -2.3; p.Rz = 0.25; p.headZ = 0.15; p.headX = -0.1; p.Lx = -0.5; p.Le = -1.4; p.Lz = -0.3;
      p.expr = 'confused'; break;
    case 'shrug': {
      const s = 0.5 + 0.5 * Math.sin((t + phase) * 3);
      p.Lz = 0.6 + 0.3 * s; p.Rz = -0.6 - 0.3 * s; p.Le = -1.4; p.Re = -1.4; p.Lx = -0.5; p.Rx = -0.5; p.headZ = 0.15 * (s - 0.5);
      p.expr = 'confused'; break;
    }
    case 'bow': {
      const b = easeInOut(t / 0.6) * (t > 2.2 ? easeInOut(1 - (t - 2.2) / 0.6) : 1);
      p.lean = 0.8 * b; p.headX = 0.15 * b; p.Lx = 0.1; p.Rx = 0.1; break;
    }
    case 'fall':
      p.fall = easeInOut(t / 0.55); p.Lz = 0.3 + 1.6 * clamp(t / 0.3); p.Rz = -p.Lz; p.expr = 'shocked'; break;
    case 'sit':
      p.hipL = -1.5; p.hipR = -1.5; p.sitDrop = 0.3; p.Lx = -0.4; p.Rx = -0.4; p.Le = -0.6; p.Re = -0.6; break;
    case 'dance': {
      const s = Math.sin((t + phase) * 7);
      p.Lz = 1.2 + s * 0.8; p.Rz = -1.2 + s * 0.8; p.Le = -1.2; p.Re = -1.2; p.hipL = s * 0.35; p.hipR = -s * 0.2;
      p.bob = Math.abs(s) * 0.08; p.headZ = s * 0.18; p.lean = Math.cos((t + phase) * 7) * 0.08; p.expr = 'happy'; break;
    }
    case 'angry': {
      const s = Math.sin((t + phase) * 22) * 0.12;
      p.Lx = -0.9 + s; p.Rx = -0.9 - s; p.Le = -1.6; p.Re = -1.6; p.Lz = 0.3; p.Rz = -0.3; p.lean = 0.15; p.expr = 'angry'; break;
    }
    case 'nod': p.headX = Math.max(0, Math.sin((t + phase) * 6)) * 0.3; p.expr = 'happy'; break;
    case 'facepalm': p.Rx = -1.85 * k; p.Re = -1.0 * k; p.Rz = -0.65 * k; p.headX = 0.3; p.expr = 'blink'; break;
    case 'jump': { const j = Math.max(0, Math.sin((t + phase) * 4.5)); p.bob = j * 0.45; p.Lz = 0.3 + j * 2; p.Rz = -p.Lz; p.hipL = -j * 0.3; p.hipR = j * 0.3; p.expr = 'happy'; break; }
    case 'hold': p.Rx = -1.1; p.Re = -0.5; p.Rz = 0.05; break;
  }
  return p;
}

export function lerpPose(a, b, w) {
  const o = { ...b };
  for (const k in a) if (typeof a[k] === 'number') o[k] = a[k] + (b[k] - a[k]) * w;
  return o;
}

export function applyPose(ch, p, expr) {
  const P = ch.userData.parts;
  const [L, R] = P.arms;
  L.sh.rotation.set(p.Lx, 0, p.Lz); L.el.rotation.x = p.Le;
  R.sh.rotation.set(p.Rx, 0, p.Rz); R.el.rotation.x = p.Re;
  P.legs[0].rotation.x = p.hipL; P.legs[1].rotation.x = p.hipR;
  P.upper.rotation.x = p.lean;
  P.head.rotation.set(p.headX, p.headY, p.headZ);
  P.setExpr(p.expr || expr || 'neutral');
}
