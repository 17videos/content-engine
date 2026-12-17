// Extra props (owned by the props workstream). Merged into PROPS in sets.js.
// Only call imported helpers inside the builder functions (sets.js imports this file: circular import).
// Conventions: a builder is (p) => Object3D with its base at y = 0, front facing +z, in its "resting" pose
// (how it sits on a floor or table). p._held is set when it is built for a hand (some props differ: an umbrella is
// open in a hand but closed in a stand, flowers are a bouquet in a hand but in a vase on a table).
import * as THREE from 'three';
import { box, cyl, mat, textTexture } from './sets.js';

const sph = (r, color, x = 0, y = 0, z = 0, seg = 12, o = {}) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.7))), mat(color, o.mat));
  m.position.set(x, y, z); m.castShadow = o.cast !== false; m.receiveShadow = true; return m;
};
const lathe = (pts, color, o = {}, seg = 18) => {
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), mat(color, { side: THREE.DoubleSide, ...o }));
  m.castShadow = o.cast !== false; m.receiveShadow = true; return m;
};
const torus = (r, t, color, o = {}, arc = Math.PI * 2) => {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 24, arc), mat(color, o)); m.castShadow = true; return m;
};
const cone = (r, h, color, x = 0, y = 0, z = 0, seg = 12, o = {}) => {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat(color, o)); m.position.set(x, y, z); m.castShadow = true; return m;
};
const plane = (w, h, tex, o = {}) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, side: THREE.DoubleSide, ...o }));
  m.receiveShadow = true; return m;
};
const GOLD = { metalness: 0.75, roughness: 0.28 }, BRASS = { metalness: 0.6, roughness: 0.35 }, GLASS = { transparent: true, opacity: 0.35, roughness: 0.1, metalness: 0.1 };
const glow = (color, intensity = 2.2) => ({ emissive: color, emissiveIntensity: intensity });
// soft additive halo for flames and lamps
const halo = (color, size) => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  s.scale.setScalar(size); return s;
};
const flame = (h = 0.07) => {
  const g = new THREE.Group();
  const f = sph(h * 0.42, '#ffe28a', 0, h * 0.4, 0, 10, { mat: glow('#ffb52e', 2.5), cast: false }); f.scale.y = 1.7; g.add(f);
  const core = sph(h * 0.2, '#ffffff', 0, h * 0.3, 0, 8, { mat: glow('#fff2c0', 2), cast: false }); g.add(core);
  const hl = halo('rgba(255,190,80,0.45)', h * 3.2); hl.position.y = h * 0.45; g.add(hl); return g;
};
// canvas with custom drawing -> texture
const canvasTex = (w, h, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
const fitText = (g, text, x, y, maxW, size, weight = 800, family = '"Baloo 2", sans-serif') => {
  do { g.font = `${weight} ${size}px ${family}`; size -= 4; } while (g.measureText(text).width > maxW && size > 12);
  g.fillText(text, x, y);
};
// flat paper lying face up (+y), its text top toward -z; front edge toward the camera
const flatPaper = (w, d, tex, color = '#ffffff') => { const g = new THREE.Group(); const b = box(w, 0.006, d, color, 0, 0.003, 0); g.add(b);
  const pl = plane(w * 0.98, d * 0.98, tex); pl.rotation.x = -Math.PI / 2; pl.position.y = 0.0065; g.add(pl); return g; };

function banknoteBundle(p = {}) {
  const g = new THREE.Group(), green = p.color || '#7cc46a';
  const face = canvasTex(256, 128, (c, w, h) => {
    c.fillStyle = green; c.fillRect(0, 0, w, h); c.strokeStyle = '#3f7d34'; c.lineWidth = 8; c.strokeRect(8, 8, w - 16, h - 16);
    c.fillStyle = '#d9efcf'; c.beginPath(); c.ellipse(w / 2, h / 2, 34, 40, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#2f6a26'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 64px "Baloo 2", sans-serif'; c.fillText(p.symbol || '$', w / 2, h / 2 + 4);
    c.font = '800 30px "Baloo 2"'; c.fillText('100', 40, 30); c.fillText('100', w - 40, h - 26);
  });
  g.add(box(0.17, 0.034, 0.08, '#b8dca8', 0, 0.017, 0, { round: 0.004 }));                // page edges
  const top = plane(0.17, 0.08, face); top.rotation.x = -Math.PI / 2; top.position.y = 0.0345; g.add(top);
  const bot = plane(0.17, 0.08, face); bot.rotation.x = Math.PI / 2; bot.position.y = -0.0005; g.add(bot);
  g.add(box(0.035, 0.037, 0.083, '#f3e3b3', 0, 0.0175, 0));                               // paper band
  return g;
}

export const EXTRA_PROPS = {
  // ---------- money ----------
  cash: (p = {}) => { const n = p._held ? 1 : (p.n || 1), g = new THREE.Group();
    // a pyramid pile: rows of 3, 2, 1... front and back, so it reads as a heap of money, not a row of bricks
    const spots = []; for (let layer = 0; spots.length < n; layer++) for (let r = 0; r < Math.max(1, 3 - layer); r++) for (const z of (layer % 2 ? [0] : [-0.045, 0.045])) spots.push([(r - (Math.max(1, 3 - layer) - 1) / 2) * 0.175, layer * 0.035, z]);
    let mx = 0, mz = 0; for (let i = 0; i < n; i++) { mx += spots[i][0] / n; mz += spots[i][2] / n; }
    for (let i = 0; i < n; i++) { const b = banknoteBundle(p); b.position.set(spots[i][0] - mx, spots[i][1], spots[i][2] - mz); if (n > 1) b.rotation.y = ((i * 0.37) % 0.24) - 0.12; g.add(b); }
    return g; },
  // money: a held one is a single bundle; otherwise a neat pile of bundles (for tables / safes)
  money: (p = {}) => EXTRA_PROPS.cash({ ...p, n: p._held ? 1 : (p.n || 7) }),
  coin_bag: (p = {}) => { const g = new THREE.Group(), c = p.color || '#b48b57';
    const b = sph(0.13, c, 0, 0.12, 0, 14); b.scale.set(1, 0.95, 0.9); g.add(b);
    g.add(cyl(0.035, 0.055, 0.06, c, 0, 0.26, 0, 10)); g.add(cyl(0.04, 0.04, 0.02, '#6b4a2b', 0, 0.245, 0, 10));
    for (let i = 0; i < 5; i++) { const fr = cone(0.022, 0.05, c, Math.cos(i * 1.26) * 0.03, 0.305, Math.sin(i * 1.26) * 0.03, 6); fr.rotation.set(Math.sin(i * 1.26) * 0.5, 0, -Math.cos(i * 1.26) * 0.5); g.add(fr); }
    const coin = cyl(0.055, 0.055, 0.012, '#f2c230', 0, 0.12, 0.118, 20, { mat: GOLD }); coin.rotation.x = Math.PI / 2; g.add(coin);
    const sym = plane(0.075, 0.075, textTexture(p.symbol || '$', { w: 128, h: 128, bg: null, fg: '#9a6f12', font: '900 110px "Baloo 2", sans-serif', pad: 4 }), { transparent: true });
    sym.position.set(0, 0.12, 0.1245); g.add(sym);
    return g; },
  // ---------- food & drink ----------
  wine_glass: (p = {}) => { const g = new THREE.Group();
    g.add(cyl(0.035, 0.038, 0.006, '#e8f2f4', 0, 0.003, 0, 16, { mat: GLASS }));
    g.add(cyl(0.006, 0.006, 0.07, '#e8f2f4', 0, 0.04, 0, 8, { mat: GLASS }));
    g.add(lathe([[0.004, 0.072], [0.03, 0.08], [0.042, 0.105], [0.044, 0.13], [0.04, 0.155]], '#e8f2f4', GLASS));
    g.add(lathe([[0.001, 0.074], [0.028, 0.082], [0.039, 0.104], [0.04, 0.118], [0.001, 0.118]], p.color || '#8a1a33', { roughness: 0.3 }));
    return g; },
  bottle: (p = {}) => { const g = new THREE.Group(), c = p.color || '#2f6b3a';
    g.add(lathe([[0.001, 0], [0.042, 0], [0.044, 0.01], [0.044, 0.17], [0.036, 0.2], [0.016, 0.23], [0.015, 0.29], [0.018, 0.295], [0.001, 0.297]], c, { roughness: 0.2, metalness: 0.1 }));
    g.add(cyl(0.012, 0.012, 0.02, '#c9a36a', 0, 0.302, 0, 8));
    const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.0445, 0.0445, 0.08, 20, 1, true, -Math.PI * 0.45, Math.PI * 0.9),
      new THREE.MeshStandardMaterial({ map: textTexture(p.text || 'XO', { w: 256, h: 128, bg: '#f3e9cf', fg: '#7a1f1f', font: '800 70px "Baloo 2", sans-serif', pad: 10 }), roughness: 0.7 }));
    lab.position.y = 0.1; g.add(lab); return g; },
  bread: (p = {}) => { const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.3, 6, 12), mat('#d89a4e')); b.rotation.z = Math.PI / 2; b.position.y = 0.04; b.scale.set(1, 1, 0.85); b.castShadow = true; g.add(b);
    for (let i = -2; i <= 2; i++) { const s = box(0.012, 0.004, 0.05, '#f0d199', i * 0.06, 0.077, 0); s.rotation.y = 0.6; g.add(s); }
    return g; },
  apple: (p = {}) => { const g = new THREE.Group(); const a = sph(0.05, p.color || '#d8322e', 0, 0.048, 0, 16); a.scale.y = 0.92; g.add(a);
    g.add(cyl(0.004, 0.005, 0.03, '#5a3a1e', 0, 0.1, 0, 5)); const l = sph(0.018, '#4fa83f', 0.015, 0.1, 0, 8); l.scale.set(1.4, 0.35, 0.7); l.rotation.z = 0.4; g.add(l); return g; },
  teacup: (p = {}) => { const g = new THREE.Group(), c = p.color || '#ffffff';
    g.add(cyl(0.07, 0.06, 0.008, c, 0, 0.004, 0, 20)); g.add(lathe([[0.025, 0.008], [0.042, 0.02], [0.05, 0.06], [0.052, 0.07]], c));
    g.add(cyl(0.048, 0.048, 0.004, '#8a5a2b', 0, 0.06, 0, 18));
    const h = torus(0.016, 0.005, c, {}, Math.PI * 1.3); h.position.set(0.056, 0.042, 0); h.rotation.z = -Math.PI * 0.65; g.add(h);
    g.add(box(0.1, 0.003, 0.003, '#3b6fb5', 0, 0.05, 0.0)); // faint stripe hidden inside
    const st = cyl(0.052, 0.049, 0.008, p.trim || '#3b6fb5', 0, 0.066, 0, 18); st.material = mat(p.trim || '#3b6fb5'); g.add(st);
    return g; },
  cake: (p = {}) => { const g = new THREE.Group(); g.add(cyl(0.2, 0.2, 0.012, '#ffffff', 0, 0.006, 0, 24));
    g.add(cyl(0.16, 0.16, 0.12, p.color || '#f6c9d6', 0, 0.072, 0, 24)); g.add(cyl(0.165, 0.165, 0.02, '#ffffff', 0, 0.13, 0, 24));
    for (let i = 0; i < 8; i++) g.add(sph(0.018, '#d8322e', Math.cos(i * 0.785) * 0.12, 0.15, Math.sin(i * 0.785) * 0.12, 8));
    const cd = cyl(0.008, 0.008, 0.07, '#7fb3ff', 0, 0.175, 0, 6); g.add(cd); const f = flame(0.04); f.position.y = 0.21; g.add(f); return g; },
  // ---------- light ----------
  candle: (p = {}) => { const g = new THREE.Group();
    g.add(cyl(0.065, 0.07, 0.012, '#c9a24a', 0, 0.006, 0, 18, { mat: BRASS })); g.add(cyl(0.03, 0.035, 0.03, '#c9a24a', 0, 0.025, 0, 14, { mat: BRASS }));
    const h = torus(0.022, 0.006, '#c9a24a', BRASS); h.position.set(0.075, 0.02, 0); h.rotation.x = Math.PI / 2; g.add(h);
    g.add(cyl(0.022, 0.024, 0.15, p.color || '#f5ecd2', 0, 0.115, 0, 12)); g.add(sph(0.022, p.color || '#f5ecd2', 0, 0.188, 0, 10));
    g.add(cyl(0.003, 0.003, 0.016, '#222', 0, 0.2, 0, 4)); const f = flame(0.06); f.position.y = 0.2; g.add(f); return g; },
  lantern: (p = {}) => { const g = new THREE.Group(), m = p.color || '#3a3a3a';
    g.add(cyl(0.07, 0.075, 0.03, m, 0, 0.015, 0, 8, { mat: { metalness: 0.5, roughness: 0.5 } }));
    g.add(cyl(0.055, 0.055, 0.13, '#ffe7a8', 0, 0.095, 0, 12, { mat: { ...glow('#ffb84d', 1.4), transparent: true, opacity: 0.9 } }));
    for (let i = 0; i < 4; i++) g.add(box(0.012, 0.14, 0.012, m, Math.cos(i * 1.571 + 0.785) * 0.062, 0.095, Math.sin(i * 1.571 + 0.785) * 0.062));
    g.add(cone(0.08, 0.06, m, 0, 0.19, 0, 8, { metalness: 0.5, roughness: 0.5 })); g.add(cyl(0.015, 0.015, 0.02, m, 0, 0.225, 0, 8));
    const r = torus(0.04, 0.006, m, { metalness: 0.5, roughness: 0.5 }); r.position.y = 0.27; g.add(r);
    const hl = halo('rgba(255,190,90,0.5)', 0.5); hl.position.y = 0.1; g.add(hl); return g; },
  torch: (p = {}) => { const g = new THREE.Group(); g.add(cyl(0.02, 0.016, 0.42, '#6b4428', 0, 0.21, 0, 8));
    g.add(cyl(0.032, 0.026, 0.07, '#3a2a1a', 0, 0.43, 0, 8)); const f = flame(0.16); f.position.y = 0.45; g.add(f); return g; },
  // ---------- paper ----------
  newspaper: (p = {}) => { const tex = canvasTex(512, 680, (c, w, h) => {
      c.fillStyle = '#f4f0e4'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1b1b'; c.textAlign = 'center'; c.textBaseline = 'middle';
      fitText(c, p.title || 'THE DAILY NEWS', w / 2, 52, w - 40, 64, 800, 'Georgia, serif');
      c.fillRect(20, 92, w - 40, 5); c.fillRect(20, 102, w - 40, 2);
      const words = String(p.text || 'EXTRA! EXTRA!').toUpperCase().split(/\s+/), lines = []; let cur = '';
      c.font = '900 76px "Baloo 2", sans-serif';
      for (const wd of words) { const t = cur ? cur + ' ' + wd : wd; if (c.measureText(t).width > w - 50 && cur) { lines.push(cur); cur = wd; } else cur = t; }
      lines.push(cur); const sz = Math.min(76, Math.floor(250 / lines.length)); c.font = `900 ${sz}px "Baloo 2", sans-serif`;
      lines.forEach((l, i) => fitText(c, l, w / 2, 150 + i * sz * 1.02, w - 40, sz, 900));
      const y0 = 160 + lines.length * sz * 1.02; c.fillStyle = '#b9b2a0'; c.fillRect(30, y0, 210, 170);
      c.fillStyle = '#8a8474'; for (let y = y0; y < h - 30; y += 18) { c.fillRect(260, y, 222, 7); if (y > y0 + 180) c.fillRect(30, y, 210, 7); }
    });
    return flatPaper(0.3, 0.4, tex, '#e9e4d6'); },
  letter: (p = {}) => { const g = new THREE.Group(); g.add(box(0.22, 0.008, 0.14, '#f1e6cc', 0, 0.004, 0));
    const fl = new THREE.Shape(); fl.moveTo(-0.11, -0.07); fl.lineTo(0.11, -0.07); fl.lineTo(0, 0.01); fl.lineTo(-0.11, -0.07);
    const f = new THREE.Mesh(new THREE.ShapeGeometry(fl), mat('#e2d3b0', { side: THREE.DoubleSide })); f.rotation.x = -Math.PI / 2; f.position.y = 0.0085; g.add(f);
    const s = cyl(0.022, 0.022, 0.006, p.color || '#b3202a', 0, 0.011, -0.005, 14); g.add(s);
    if (p.text) { const t = plane(0.16, 0.04, textTexture(p.text, { w: 512, h: 128, bg: null, fg: '#3a2a1a', font: '700 80px "Baloo 2", sans-serif', pad: 6 }), { transparent: true }); t.rotation.x = -Math.PI / 2; t.position.set(0, 0.009, 0.045); g.add(t); }
    return g; },
  scroll: (p = {}) => { const g = new THREE.Group();
    const tex = canvasTex(512, 640, (c, w, h) => { c.fillStyle = '#f1e2b8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c9ad74'; c.lineWidth = 10; c.strokeRect(24, 20, w - 48, h - 40);
      c.fillStyle = '#5a3418'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const words = String(p.text || 'ROYAL DECREE').split(/\s+/), lines = []; let cur = ''; c.font = '800 80px Georgia, serif';
      for (const wd of words) { const t = cur ? cur + ' ' + wd : wd; if (c.measureText(t).width > w - 90 && cur) { lines.push(cur); cur = wd; } else cur = t; }
      lines.push(cur); const sz = Math.min(80, Math.floor(440 / lines.length / 1.1));
      lines.forEach((l, i) => fitText(c, l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * sz * 1.1, w - 80, sz, 800, 'Georgia, serif')); });
    g.add(flatPaper(0.26, 0.32, tex, '#e8d6a6'));
    for (const z of [-0.17, 0.17]) { const r = cyl(0.022, 0.022, 0.3, '#e3cf9d', 0, 0.022, z, 12); r.rotation.z = Math.PI / 2; g.add(r);
      for (const x of [-0.16, 0.16]) { const k = cyl(0.014, 0.014, 0.03, '#7a4a25', x, 0.022, z, 8); k.rotation.z = Math.PI / 2; g.add(k); } }
    return g; },
  quill: (p = {}) => { const g = new THREE.Group();
    const q = new THREE.Group(); const fe = sph(0.05, p.color || '#efe3c4', 0, 0.2, 0, 10); fe.scale.set(0.55, 3.0, 0.12); q.add(fe);
    const tipc = sph(0.03, '#8a7a5a', 0, 0.33, 0, 8); tipc.scale.set(0.6, 1.4, 0.14); q.add(tipc);
    q.add(cyl(0.003, 0.004, 0.32, '#d8cfb8', 0, 0.16, 0, 5)); q.add(cone(0.004, 0.02, '#222', 0, -0.005, 0, 5)); q.children[3].rotation.x = Math.PI;
    if (p._held) { g.add(q); q.position.y = 0.01; return g; }
    g.add(cyl(0.04, 0.045, 0.05, '#1f2a3a', 0, 0.025, 0, 14, { mat: { roughness: 0.2 } })); g.add(cyl(0.015, 0.015, 0.012, '#1f2a3a', 0, 0.056, 0, 10));
    q.position.set(0, 0.04, 0); q.rotation.z = -0.25; g.add(q); return g; },
  // ---------- clothes & regalia ----------
  top_hat: (p = {}) => { const g = new THREE.Group(), c = p.color || '#1e1e22';
    g.add(cyl(0.17, 0.17, 0.012, c, 0, 0.006, 0, 24)); g.add(cyl(0.1, 0.105, 0.2, c, 0, 0.11, 0, 22)); g.add(cyl(0.106, 0.106, 0.035, p.band || '#7a1f2a', 0, 0.03, 0, 22)); return g; },
  crown: (p = {}) => { const g = new THREE.Group(), c = p.color || '#f2c230';
    g.add(sph(0.095, '#9b1b30', 0, 0.06, 0, 14)); g.children[0].scale.y = 0.8;
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.07, 24, 1, true), mat(c, { ...GOLD, side: THREE.DoubleSide })));
    g.children[1].position.y = 0.035; g.children[1].castShadow = true;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.add(cone(0.022, 0.07, c, Math.cos(a) * 0.105, 0.1, Math.sin(a) * 0.105, 4, GOLD)); g.add(sph(0.012, c, Math.cos(a) * 0.105, 0.14, Math.sin(a) * 0.105, 8, { mat: GOLD }));
      g.add(sph(0.012, i % 2 ? '#2a6fd8' : '#d8323c', Math.cos(a + 0.39) * 0.108, 0.035, Math.sin(a + 0.39) * 0.108, 8, { mat: { roughness: 0.2 } })); }
    g.add(sph(0.02, c, 0, 0.15, 0, 8, { mat: GOLD })); return g; },
  // ---------- tools & curios ----------
  umbrella: (p = {}) => { const g = new THREE.Group(), c = p.color || '#26262c';
    if (p._held) {
      const can = new THREE.Mesh(new THREE.SphereGeometry(0.62, 8, 4, 0, Math.PI * 2, 0, 1.05), mat(c, { side: THREE.DoubleSide, flatShading: true }));
      can.scale.y = 0.7; can.position.y = 1.3; can.castShadow = true; g.add(can);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8, tip = sph(0.012, '#555', Math.cos(a) * 0.54, 1.3 + 0.62 * 0.7 * Math.cos(1.05), Math.sin(a) * 0.54, 5); g.add(tip); }
      g.add(cyl(0.009, 0.009, 1.75, '#555', 0, 0.9, 0, 6)); g.add(cyl(0.012, 0.004, 0.08, '#555', 0, 1.78, 0, 6));
      const h = torus(0.035, 0.009, '#5a3418', {}, Math.PI); h.position.set(0.035, 0.02, 0); h.rotation.z = Math.PI; g.add(h);
      return g; }
    // closed, in a stand
    g.add(cyl(0.11, 0.1, 0.45, '#5a4632', 0, 0.225, 0, 12)); g.add(cyl(0.112, 0.112, 0.02, '#c9a24a', 0, 0.44, 0, 12, { mat: BRASS }));
    const cu = cone(0.05, 0.62, c, 0.02, 0.6, 0, 8); cu.rotation.z = Math.PI; cu.rotation.x = 0.06; g.add(cu);
    g.add(cyl(0.008, 0.008, 0.2, '#555', 0.02, 0.98, 0.0, 6)); const h = torus(0.035, 0.01, '#5a3418', {}, Math.PI); h.position.set(0.055, 1.08, 0); g.add(h); return g; },
  pocket_watch: (p = {}) => { const g = new THREE.Group(), c = p.color || '#e0b23a', w = new THREE.Group();
    const cs = cyl(0.05, 0.05, 0.018, c, 0, 0, 0, 24, { mat: GOLD }); cs.rotation.x = Math.PI / 2; w.add(cs);
    const fc = cyl(0.042, 0.042, 0.004, '#fbf7ec', 0, 0, 0.01, 24); fc.rotation.x = Math.PI / 2; w.add(fc);
    const h1 = box(0.004, 0.028, 0.002, '#222', 0, 0.012, 0.013); const h2 = box(0.004, 0.036, 0.002, '#222', 0.012, -0.006, 0.0135); h2.rotation.z = 2.2; h2.position.set(0.014, -0.008, 0.0135); w.add(h1, h2);
    w.add(cyl(0.008, 0.008, 0.014, c, 0, 0.056, 0, 8, { mat: GOLD })); const r = torus(0.012, 0.003, c, GOLD); r.position.y = 0.072; w.add(r);
    w.position.y = 0.054; g.add(w);
    if (!p._held) { const st = box(0.012, 0.05, 0.04, '#6b4428', 0, 0.025, -0.02); st.rotation.x = 0.3; g.add(st); w.rotation.x = -0.25; w.position.z = 0.0; }
    else for (let i = 1; i <= 4; i++) { const l = torus(0.008, 0.0025, c, GOLD); l.position.y = 0.084 + i * 0.013; l.rotation.y = i % 2 ? Math.PI / 2 : 0; g.add(l); }
    return g; },
  hourglass: (p = {}) => { const g = new THREE.Group(), wd = '#7a4a25';
    for (const y of [0.01, 0.25]) g.add(cyl(0.075, 0.075, 0.02, wd, 0, y, 0, 16));
    for (let i = 0; i < 3; i++) g.add(cyl(0.007, 0.007, 0.24, wd, Math.cos(i * 2.094) * 0.063, 0.13, Math.sin(i * 2.094) * 0.063, 6));
    g.add(lathe([[0.005, 0.02], [0.05, 0.04], [0.052, 0.09], [0.008, 0.13], [0.052, 0.17], [0.05, 0.22], [0.005, 0.24]], '#e8f2f4', GLASS));
    g.add(lathe([[0.001, 0.02], [0.045, 0.035], [0.042, 0.06], [0.001, 0.08]], '#e7c27a'));
    g.add(cone(0.032, 0.03, '#e7c27a', 0, 0.155, 0, 12)); g.children.at(-1).rotation.x = Math.PI; return g; },
  flowers: (p = {}) => { const g = new THREE.Group(), cols = p.colors || ['#e8475f', '#ffd23f', '#f78fb3', '#ffffff', '#e8475f', '#b467d6', '#ff8c42'];
    const heads = new THREE.Group();
    for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? 0.055 : 0, x = Math.cos(a) * r, z = Math.sin(a) * r, y = i ? 0.3 : 0.33;
      heads.add(cyl(0.004, 0.004, y - 0.05, '#3f8a3a', x * 0.5, 0.05 + (y - 0.05) / 2, z * 0.5, 4));
      const fl = sph(0.035, cols[i % cols.length], x, y, z, 10); fl.scale.y = 0.65; heads.add(fl); heads.add(sph(0.014, '#f6c143', x, y + 0.02, z, 6)); }
    for (let i = 0; i < 3; i++) { const l = sph(0.03, '#4fa83f', Math.cos(i * 2.1) * 0.06, 0.24, Math.sin(i * 2.1) * 0.06, 8); l.scale.set(0.5, 1.6, 0.25); l.rotation.z = Math.cos(i * 2.1) * 0.7; heads.add(l); }
    g.add(heads);
    if (p._held) { const w = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.26, 10, 1, true), mat(p.wrap || '#f6d6e0', { side: THREE.DoubleSide })); w.rotation.x = Math.PI; w.position.y = 0.17; w.castShadow = true; g.add(w);
      g.add(cyl(0.025, 0.025, 0.02, '#d8323c', 0, 0.1, 0, 10)); }
    else { g.add(lathe([[0.04, 0], [0.065, 0.06], [0.06, 0.13], [0.035, 0.17], [0.045, 0.2]], p.vase || '#4f7fbf', { roughness: 0.3 })); heads.position.y = 0.02; }
    return g; },
  wreath: (p = {}) => { const g = new THREE.Group(), w = new THREE.Group();
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 8, 20), mat('#2f6b3a')); t.castShadow = true; w.add(t);
    for (let i = 0; i < 18; i++) { const a = i * 0.35; const l = sph(0.05, i % 2 ? '#3f8a3a' : '#2a5e32', Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0.05, 6); l.scale.set(1.3, 0.8, 0.6); l.rotation.z = a; w.add(l);
      if (i % 3 === 0) w.add(sph(0.025, '#c8202e', Math.cos(a + 0.2) * 0.36, Math.sin(a + 0.2) * 0.36, 0.09, 6)); }
    w.add(box(0.14, 0.09, 0.04, '#c8202e', 0, -0.32, 0.1, { round: 0.02 })); for (const s of [-1, 1]) { const tl = box(0.04, 0.18, 0.02, '#c8202e', s * 0.04, -0.42, 0.1); tl.rotation.z = s * 0.25; w.add(tl); }
    w.position.set(0, 1.05, 0.05); g.add(w);
    for (const [x, z, r] of [[-0.3, 0.12, 0.2], [0.3, 0.12, -0.2], [0, -0.25, 0]]) { const l = cyl(0.012, 0.012, 1.3, '#5a3418', x * 0.55, 0.64, z * 0.6, 5); l.rotation.set(z ? -z * 0.6 : 0.28, 0, r); g.add(l); }
    return g; },
  magnifying_glass: (p = {}) => { const g = new THREE.Group();
    g.add(cyl(0.013, 0.016, 0.14, '#5a3418', 0, 0.07, 0, 8)); g.add(cyl(0.017, 0.017, 0.02, '#c9a24a', 0, 0.15, 0, 8, { mat: BRASS }));
    const r = torus(0.065, 0.01, '#c9a24a', BRASS); r.position.y = 0.23; g.add(r);
    const l = cyl(0.062, 0.062, 0.008, '#cfeaff', 0, 0.23, 0, 24, { mat: { ...GLASS, opacity: 0.45 } }); l.rotation.x = Math.PI / 2; g.add(l);
    if (!p._held) { g.rotation.x = -Math.PI / 2; g.position.y = 0.012; const w = new THREE.Group(); w.add(g); return w; }
    return g; },
  key: (p = {}) => { const g = new THREE.Group(), c = p.color || '#d9a93a';
    const r = torus(0.03, 0.009, c, GOLD); r.position.y = 0.03; g.add(r); g.add(cyl(0.007, 0.007, 0.15, c, 0, 0.13, 0, 6, { mat: GOLD }));
    g.add(box(0.03, 0.012, 0.01, c, 0.015, 0.18, 0, { mat: GOLD })); g.add(box(0.022, 0.012, 0.01, c, 0.011, 0.2, 0, { mat: GOLD }));
    if (!p._held) { g.rotation.z = Math.PI / 2; g.position.set(0.1, 0.01, 0); const w = new THREE.Group(); w.add(g); return w; }
    return g; },
  bell: (p = {}) => { const g = new THREE.Group();
    g.add(lathe([[0.075, 0], [0.07, 0.012], [0.05, 0.05], [0.042, 0.1], [0.03, 0.12], [0.001, 0.125]], p.color || '#d9a93a', BRASS));
    g.add(sph(0.016, '#8a6a20', 0, 0.012, 0, 8)); g.add(cyl(0.012, 0.014, 0.12, '#5a3418', 0, 0.18, 0, 8)); g.add(sph(0.02, '#5a3418', 0, 0.245, 0, 8)); return g; },
  gavel: (p = {}) => { const g = new THREE.Group(), w = '#6b3e22', h = new THREE.Group();
    const head = cyl(0.03, 0.03, 0.14, w, 0, 0.2, 0, 12); head.rotation.z = Math.PI / 2; h.add(head);
    for (const x of [-0.06, 0.06]) { const b = cyl(0.032, 0.032, 0.012, '#c9a24a', x, 0.2, 0, 12, { mat: BRASS }); b.rotation.z = Math.PI / 2; h.add(b); }
    h.add(cyl(0.01, 0.012, 0.2, w, 0, 0.09, 0, 8));
    if (p._held) { g.add(h); return g; }
    g.add(cyl(0.07, 0.075, 0.03, w, 0, 0.015, 0, 18)); h.rotation.x = -Math.PI / 2; h.position.set(0, 0.06, 0.09); g.add(h); return g; },
  sword: (p = {}) => { const g = new THREE.Group();
    g.add(cyl(0.014, 0.014, 0.12, '#4a2a18', 0, 0.06, 0, 8)); g.add(sph(0.02, '#c9a24a', 0, 0, 0, 8, { mat: BRASS })); g.add(box(0.16, 0.022, 0.03, '#c9a24a', 0, 0.13, 0, { mat: BRASS }));
    g.add(box(0.045, 0.6, 0.008, '#d6dde3', 0, 0.44, 0, { mat: { metalness: 0.8, roughness: 0.2 } })); const tip = cone(0.032, 0.07, '#d6dde3', 0, 0.775, 0, 4, { metalness: 0.8, roughness: 0.2 }); tip.scale.z = 0.25; g.add(tip);
    if (!p._held) { g.rotation.z = Math.PI / 2; g.position.set(0.4, 0.02, 0); const w = new THREE.Group(); w.add(g); return w; }
    return g; },
  flag: (p = {}) => { const g = new THREE.Group(); g.add(cyl(0.012, 0.012, 1.3, '#7a5230', 0, 0.65, 0, 6)); g.add(sph(0.025, '#c9a24a', 0, 1.31, 0, 8, { mat: BRASS }));
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.36, 8, 1), new THREE.MeshStandardMaterial({ map: textTexture(p.text || '', { w: 512, h: 336, bg: p.color || '#c8202e', fg: '#ffffff', font: '800 120px "Baloo 2", sans-serif' }), side: THREE.DoubleSide, roughness: 0.8 }));
    const pos = fl.geometry.attributes.position; for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin((pos.getX(i) + 0.275) * 9) * 0.03 * (pos.getX(i) + 0.275) / 0.55);
    fl.geometry.computeVertexNormals(); fl.position.set(0.285, 1.1, 0); fl.castShadow = true; g.add(fl); return g; },
  // ---------- furniture & big things (rest on the floor) ----------
  table: (p = {}) => { const g = new THREE.Group(), c = p.color || '#a8743f';
    g.add(cyl(0.38, 0.38, 0.04, c, 0, 0.73, 0, 24)); g.add(cyl(0.385, 0.385, 0.012, '#8a5a30', 0, 0.705, 0, 24));
    g.add(cyl(0.035, 0.045, 0.68, '#8a5a30', 0, 0.37, 0, 10)); g.add(cyl(0.2, 0.22, 0.04, '#8a5a30', 0, 0.02, 0, 18)); return g; },
  pedestal: (p = {}) => { const g = new THREE.Group(), c = p.color || '#e8e2d6';
    g.add(box(0.46, 0.08, 0.46, c, 0, 0.04, 0)); g.add(cyl(0.15, 0.17, 0.82, c, 0, 0.49, 0, 16)); g.add(box(0.44, 0.08, 0.44, c, 0, 0.94, 0));
    if (p.cushion !== false) g.add(box(0.3, 0.05, 0.3, '#9b1b30', 0, 1.005, 0, { round: 0.02 })); return g; },
  barrel: (p = {}) => { const g = new THREE.Group();
    g.add(lathe([[0.001, 0], [0.24, 0], [0.28, 0.2], [0.29, 0.36], [0.28, 0.52], [0.24, 0.72], [0.001, 0.72]], p.color || '#a8743f', { side: THREE.FrontSide }, 16));
    for (const [y, r] of [[0.08, 0.255], [0.26, 0.288], [0.46, 0.288], [0.64, 0.255]]) g.add(cyl(r + 0.006, r + 0.006, 0.035, '#3a3a3a', 0, y, 0, 16, { mat: { metalness: 0.5, roughness: 0.5 } }));
    return g; },
  crate: (p = {}) => { const g = new THREE.Group(), s = p.size || 0.6, c = p.color || '#c89b5e', d = '#9a6f3e';
    g.add(box(s * 0.96, s * 0.96, s * 0.96, c, 0, s / 2, 0));
    for (const z of [-1, 1]) { for (const y of [0.05, 0.95]) g.add(box(s, s * 0.1, 0.03, d, 0, s * y, z * s / 2)); for (const x of [-1, 1]) g.add(box(s * 0.1, s, 0.03, d, x * s * 0.45, s / 2, z * s / 2));
      const di = box(s * 1.2, s * 0.09, 0.03, d, 0, s / 2, z * s / 2); di.rotation.z = Math.PI / 4; di.scale.x = 0.95; g.add(di); }
    if (p.text) { const t = plane(s * 0.6, s * 0.3, textTexture(p.text, { w: 512, h: 256, bg: null, fg: '#5a3418', pad: 10 }), { transparent: true }); t.position.set(0, s * 0.5, s / 2 + 0.02); g.add(t); }
    return g; },
  chest: (p = {}) => { const g = new THREE.Group(), c = p.color || '#8a4f24', band = '#c9a24a';
    g.add(box(0.8, 0.42, 0.5, c, 0, 0.21, 0, { round: 0.02 }));
    for (const x of [-0.3, 0.3]) g.add(box(0.06, 0.43, 0.51, band, x, 0.21, 0, { mat: BRASS }));
    g.add(box(0.1, 0.12, 0.03, band, 0, 0.33, 0.26, { mat: BRASS })); g.add(box(0.04, 0.05, 0.02, '#222', 0, 0.31, 0.28));
    // gold heaped inside, spilling over the rim
    const gold = new THREE.Group();
    for (let i = 0; i < 30; i++) { const x = ((i * 37) % 13 / 13 - 0.5) * 0.66, z = ((i * 17) % 7 / 7 - 0.5) * 0.36, y = 0.42 + 0.06 * Math.cos(x * 4) * Math.cos(z * 6) + (i % 3) * 0.012;
      const coin = cyl(0.045, 0.045, 0.012, '#f2c230', x, y, z, 14, { mat: GOLD }); coin.rotation.set((i % 5) * 0.3, 0, (i % 4) * 0.25); gold.add(coin); }
    gold.add(sph(0.3, '#e8b923', 0, 0.3, 0, 14, { mat: GOLD })); gold.children.at(-1).scale.set(1.15, 0.38, 0.72);
    gold.add(sph(0.04, '#d8323c', -0.15, 0.48, 0.05, 8, { mat: { roughness: 0.15 } })); gold.add(sph(0.035, '#2a9d5c', 0.18, 0.47, -0.03, 8, { mat: { roughness: 0.15 } }));
    g.add(gold);
    // open lid, hinged at the back
    const lid = new THREE.Group(); lid.position.set(0, 0.42, -0.25);
    lid.add(box(0.82, 0.08, 0.52, c, 0, 0.04, 0.25, { round: 0.02 }));
    const dome = cyl(0.25, 0.25, 0.82, c, 0, 0.08, 0.25, 16); dome.rotation.z = Math.PI / 2; dome.scale.set(0.45, 1, 1); lid.add(dome);   // squashed barrel top
    for (const x of [-0.3, 0.3]) { const b = cyl(0.255, 0.255, 0.065, band, x, 0.08, 0.25, 16, { mat: BRASS }); b.rotation.z = Math.PI / 2; b.scale.set(0.46, 1, 1.02); lid.add(b); }
    lid.rotation.x = -1.9; g.add(lid); return g; },
  coffin: (p = {}) => { const g = new THREE.Group(), c = p.color || '#5a3622';
    const sh = new THREE.Shape(); sh.moveTo(-1.0, -0.14); sh.lineTo(-0.45, -0.3); sh.lineTo(1.0, -0.2); sh.lineTo(1.0, 0.2); sh.lineTo(-0.45, 0.3); sh.lineTo(-1.0, 0.14); sh.lineTo(-1.0, -0.14);
    const geo = (h) => { const e = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }); e.rotateX(-Math.PI / 2); return e; };
    const body = new THREE.Mesh(geo(0.4), mat(c)); body.position.y = 0.02; body.castShadow = body.receiveShadow = true; g.add(body);
    const lid = new THREE.Mesh(geo(0.07), mat(p.lid || '#6e4429')); lid.position.y = 0.45; lid.scale.set(1.01, 1, 1.03); lid.castShadow = lid.receiveShadow = true; g.add(lid);
    g.add(box(0.45, 0.012, 0.08, '#d9c27a', -0.2, 0.555, 0, { mat: BRASS })); g.add(box(0.08, 0.012, 0.3, '#d9c27a', -0.33, 0.555, 0, { mat: BRASS }));
    for (const x of [-0.5, 0.1, 0.65]) for (const z of [-1, 1]) g.add(box(0.14, 0.03, 0.03, '#c9a24a', x, 0.24, z * (x < -0.45 ? 0.3 : 0.27) * (x < 0 ? 1 : 0.98), { mat: BRASS }));
    // default: standing upright, lid to the camera (reads as a coffin at phone size; lying flat it looks like a box). p.lying: true lays it down, head end up (the classic cartoon coffin)
    if (!p.lying) { g.rotation.set(Math.PI / 2 - 0.1, -Math.PI / 2, 0); const w = new THREE.Group(); w.add(g); g.updateMatrixWorld(true); g.position.y = -new THREE.Box3().setFromObject(g).min.y; return w; }
    return g; },
  gravestone: (p = {}) => { const g = new THREE.Group(), c = p.color || '#9b9ea3';
    g.add(box(0.7, 0.1, 0.32, '#86898e', 0, 0.05, 0));
    g.add(box(0.56, 0.62, 0.16, c, 0, 0.41, 0)); const top = cyl(0.28, 0.28, 0.16, c, 0, 0.72, 0, 20); top.rotation.x = Math.PI / 2; g.add(top);
    const t = plane(0.46, 0.5, textTexture(p.text || 'R.I.P.', { w: 460, h: 500, bg: null, fg: '#4a4d52', font: '800 120px Georgia, serif', pad: 20 }), { transparent: true });
    t.position.set(0, 0.55, 0.081); g.add(t);
    const mound = sph(0.4, '#5e7d3a', 0, 0, 0.42, 12); mound.scale.set(0.75, 0.16, 0.9); g.add(mound); return g; },
  telescope: (p = {}) => { const g = new THREE.Group(), b = '#c9a24a';
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, l = cyl(0.015, 0.015, 1.25, '#5a3418', Math.cos(a) * 0.2, 0.6, Math.sin(a) * 0.2, 6); l.rotation.set(-Math.sin(a) * 0.33, 0, Math.cos(a) * 0.33); g.add(l); }
    const t = new THREE.Group(); t.position.y = 1.2; t.rotation.z = 0.5;
    const tube = cyl(0.06, 0.045, 0.9, b, 0, 0, 0, 14, { mat: BRASS }); tube.rotation.z = Math.PI / 2; t.add(tube);
    const ey = cyl(0.03, 0.03, 0.18, '#3a3a3a', -0.52, 0, 0, 10); ey.rotation.z = Math.PI / 2; t.add(ey);
    const rim = cyl(0.068, 0.068, 0.05, '#3a3a3a', 0.43, 0, 0, 14); rim.rotation.z = Math.PI / 2; t.add(rim);
    g.add(t); g.add(sph(0.05, '#3a3a3a', 0, 1.2, 0, 8)); return g; },
  camera_old: (p = {}) => { const g = new THREE.Group();
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, l = cyl(0.016, 0.016, 1.28, '#7a4a25', Math.cos(a) * 0.22, 0.6, Math.sin(a) * 0.22, 6); l.rotation.set(-Math.sin(a) * 0.35, 0, Math.cos(a) * 0.35); g.add(l); }
    const c = new THREE.Group(); c.position.y = 1.32;
    c.add(box(0.3, 0.3, 0.12, '#8a5a30', 0, 0, -0.12, { round: 0.01 }));
    for (let i = 0; i < 4; i++) c.add(box(0.26 - i * 0.03, 0.26 - i * 0.03, 0.06, '#1f1f1f', 0, 0, -0.03 + i * 0.055));
    c.add(box(0.16, 0.16, 0.04, '#8a5a30', 0, 0, 0.2)); const lens = cyl(0.05, 0.055, 0.1, '#c9a24a', 0, 0, 0.27, 16, { mat: BRASS }); lens.rotation.x = Math.PI / 2; c.add(lens);
    const gl = cyl(0.04, 0.04, 0.01, '#223344', 0, 0, 0.32, 16, { mat: { roughness: 0.1, metalness: 0.3 } }); gl.rotation.x = Math.PI / 2; c.add(gl);
    g.add(c); g.add(box(0.2, 0.04, 0.2, '#5a3418', 0, 1.16, -0.05)); return g; },
  microphone_old: (p = {}) => { const g = new THREE.Group(), ch = { metalness: 0.8, roughness: 0.25 };
    g.add(cyl(0.16, 0.18, 0.04, '#2a2a2a', 0, 0.02, 0, 20)); g.add(cyl(0.015, 0.015, 1.35, '#bfc4c9', 0, 0.7, 0, 8, { mat: ch }));
    const m = new THREE.Group(); m.position.y = 1.47; m.add(box(0.09, 0.14, 0.05, '#cfd4d8', 0, 0, 0, { round: 0.025, mat: ch }));
    for (let i = -2; i <= 2; i++) m.add(box(0.075, 0.006, 0.054, '#6a6e72', 0, i * 0.022, 0));
    const ring = torus(0.08, 0.008, '#bfc4c9', ch); ring.rotation.y = Math.PI / 2; m.add(ring); g.add(m); return g; },
  globe: (p = {}) => { const g = new THREE.Group();
    const tex = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#3d7fc4'; c.fillRect(0, 0, w, h); c.fillStyle = '#6fb35a';
      for (const [x, y, rx, ry] of [[50, 40, 22, 18], [65, 80, 12, 24], [130, 38, 24, 14], [140, 75, 14, 22], [190, 45, 30, 16], [210, 92, 14, 9], [120, 115, 60, 6]]) { c.beginPath(); c.ellipse(x, y, rx, ry, 0.3, 0, Math.PI * 2); c.fill(); } });
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 16), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 })); s.position.y = 0.3; s.rotation.z = 0.4; s.castShadow = true; g.add(s);
    const r = torus(0.165, 0.008, '#c9a24a', BRASS, Math.PI * 1.4); r.position.y = 0.3; r.rotation.set(0, Math.PI / 2, -Math.PI * 0.2 + 0.4); g.add(r);
    g.add(cyl(0.015, 0.02, 0.13, '#5a3418', 0, 0.08, 0, 8)); g.add(cyl(0.09, 0.1, 0.025, '#5a3418', 0, 0.0125, 0, 16)); return g; },
  podium: (p = {}) => { const g = new THREE.Group(), c = p.color || '#7a4a25';
    g.add(box(0.6, 1.05, 0.45, c, 0, 0.525, 0)); const top = box(0.7, 0.05, 0.52, '#8a5a30', 0, 1.1, -0.02); top.rotation.x = -0.25; g.add(top);
    if (p.text) { const t = plane(0.5, 0.3, textTexture(p.text, { w: 512, h: 300, bg: '#f4f0e4', fg: '#1b1b1b', pad: 10 })); t.position.set(0, 0.7, 0.226); g.add(t); }
    return g; },
  throne: (p = {}) => { const g = new THREE.Group(), c = p.color || '#c9a24a', v = p.velvet || '#9b1b30';
    g.add(box(0.8, 0.45, 0.7, c, 0, 0.225, 0, { mat: GOLD })); g.add(box(0.66, 0.1, 0.6, v, 0, 0.5, 0.02, { round: 0.04 }));
    g.add(box(0.8, 1.3, 0.12, c, 0, 1.05, -0.3, { mat: GOLD })); g.add(box(0.6, 1.05, 0.04, v, 0, 1.0, -0.23, { round: 0.02 }));
    for (const x of [-0.36, 0.36]) { g.add(box(0.1, 0.3, 0.66, c, x, 0.65, 0, { mat: GOLD })); g.add(sph(0.06, c, x, 1.75, -0.3, 10, { mat: GOLD })); }
    g.add(cone(0.08, 0.2, c, 0, 1.8, -0.3, 4, GOLD)); return g; },
};

// ---------------------------------------------------------------------------------------------------------------
// Staging data: what can be held, what is a surface, how each held item sits in the hand.
// Small items that go in a hand (and onto a surface when no hand is free; never onto the floor).
export const HANDHELD = new Set(['note', 'phone', 'cup', 'book', 'flask', 'trophy', 'money', 'cash', 'coin_bag', 'wine_glass', 'bottle', 'candle',
  'newspaper', 'letter', 'scroll', 'quill', 'umbrella', 'pocket_watch', 'flowers', 'bread', 'apple', 'teacup', 'lantern', 'key', 'magnifying_glass',
  'bell', 'gavel', 'sword', 'torch', 'flag']);
// small things that are never held automatically but must stand on something (table, desk, pedestal...)
export const ON_SURFACE = new Set(['top_hat', 'crown', 'hourglass', 'globe', 'computer', 'cake', 'clock_small']);
// handheld things that stand on the floor by themselves when nobody holds them (umbrella in its stand, flag on its pole)
export const FREESTANDING = new Set(['umbrella', 'flag']);
// props whose top is a place to put things, and how high that top is (computed from the bbox; listed here for the type check)
export const SURFACES = new Set(['desk', 'table', 'pedestal', 'barrel', 'crate', 'box', 'podium', 'bar', 'counter']);
// items that the eat clip brings to the mouth (they go in the hand that clip lifts: the LEFT one, arms[0])
export const EAT_ITEMS = new Set(['cup', 'wine_glass', 'teacup', 'bread', 'apple', 'bottle', 'flask', 'cake']);
// actions in which a hand is busy using an object (the actor who does these gets the object)
export const USE_ACTS = new Set(['eat', 'drink', 'phone', 'hold', 'throw', 'pickup', 'carry', 'interact', 'open', 'plant', 'water']);
// what a hand needs for a given action ('eat' items -> left hand, phone -> right hand: the hands those clips raise)
export const handFor = (type, actions) => {
  if (type === 'phone') return 1;
  if (EAT_ITEMS.has(type) && actions.some(a => a.do === 'eat' || a.do === 'drink')) return 0;
  return 1;
};

// How an item sits in the hand. Everything except the phone is kept upright in the world (a glass doesn't tip over when
// the arm swings), facing where the character faces. grip: the point of the object (its own coordinates, base at y=0)
// that sits in the fist. rot: extra rotation (x,y,z) applied to the object in the upright frame. s: scale.
// pose: 'front' bends the elbow so the item is carried in front of the body (glass, book, bouquet...), 'hang' leaves the arm
// down (bag, lantern, bottle by the neck), 'up' raises the forearm higher (torch, magnifying glass, flag, sword).
const R90 = Math.PI / 2;
export const HOLD = {
  phone:      { fixed: true },
  note:       { grip: [0, 0.13, 0], s: 1.2, pose: 'front' },
  book:       { grip: [-0.1, 0.025, 0], rot: [R90 * 0.85, 0, 0], s: 1.0, pose: 'front' },
  cup:        { grip: [0, 0.05, 0], s: 1.4, pose: 'front' },
  flask:      { grip: [0, 0.38, 0], s: 0.7, pose: 'front' },
  trophy:     { grip: [0, 0.2, 0], s: 0.65, pose: 'front' },
  money:      { grip: [-0.055, 0.017, 0], rot: [R90, 0, 0], s: 1.8, pose: 'front' },
  cash:       { grip: [-0.055, 0.017, 0], rot: [R90, 0, 0], s: 1.8, pose: 'front' },
  coin_bag:   { grip: [0, 0.27, 0], s: 1.0, pose: 'hang' },
  wine_glass: { grip: [0, 0.045, 0], s: 1.6, pose: 'front' },
  bottle:     { grip: [0, 0.25, 0], s: 1.15, pose: 'hang' },
  candle:     { grip: [0, 0.03, 0], s: 1.2, pose: 'front' },
  newspaper:  { grip: [0, 0, -0.19], rot: [R90, 0, 0], s: 1.15, pose: 'front', drop: 1 },
  letter:     { grip: [0, 0, -0.06], rot: [R90, 0, 0], s: 1.2, pose: 'front', drop: 1 },
  scroll:     { grip: [0, 0.022, -0.17], rot: [R90, 0, 0], s: 1.2, pose: 'front', drop: 1 },
  quill:      { grip: [0, 0.06, 0], rot: [0, 0, -0.35], s: 1.5, pose: 'front' },
  umbrella:   { grip: [0, 0.3, 0], s: 1.0, pose: 'umbrella', outward: 1 },
  pocket_watch: { grip: [0, 0.14, 0], s: 1.5, pose: 'front' },
  flowers:    { grip: [0, 0.1, 0], rot: [-0.25, 0, 0.2], s: 1.2, pose: 'front' },
  bread:      { grip: [0, 0.04, 0], rot: [0, 0, 1.1], s: 1.1, pose: 'front' },
  apple:      { grip: [0, 0.05, 0], s: 1.4, pose: 'front' },
  teacup:     { grip: [0, 0.008, 0], s: 1.5, pose: 'front' },
  lantern:    { grip: [0, 0.27, 0], s: 1.15, pose: 'hang' },
  key:        { grip: [0, 0.03, 0], s: 1.3, pose: 'front' },
  magnifying_glass: { grip: [0, 0.06, 0], rot: [-0.3, 0, 0], s: 1.3, pose: 'up' },
  bell:       { grip: [0, 0.19, 0], s: 1.3, pose: 'front' },
  gavel:      { grip: [0, 0.03, 0], s: 1.3, pose: 'front' },
  sword:      { grip: [0, 0.06, 0], s: 1.0, pose: 'front' },
  torch:      { grip: [0, 0.12, 0], s: 1.1, pose: 'front' },
  flag:       { grip: [0, 0.35, 0], s: 1.0, pose: 'front', outward: 1 },
};
// arm overrides per pose: [shoulder pitch (negative = forward), shoulder roll outward, elbow bend]
const POSES = { front: [-0.4, 0.15, -1.8], up: [-0.5, 0.2, -2.1], umbrella: [-0.25, 0.4, -1.7], hang: null };
// actions during which the holding arm is free to carry the item (the clip doesn't use that arm for anything else)
const CARRY_OK = new Set(['idle', 'talk', 'walk', 'walk_formal', 'nod', 'shake_head', 'sit', 'sit_talk', 'crouch', 'sneak', 'think', 'sad', 'shocked', 'flinch', 'hit']);

// palm centre in hand coordinates (toy.js hand group; s = +1 for arms[0] (character's left), -1 for arms[1])
const palm = (s) => new THREE.Vector3(-s * 0.012, -0.035, 0.004);
// drinks tip toward the mouth while eating; BITE = height of the drinking/biting point above the fist (upright frame, item scale included)
const DRINKS = new Set(['wine_glass', 'cup', 'teacup', 'bottle', 'flask']);
const BITE = { wine_glass: 0.17, cup: 0.1, teacup: 0.09, bottle: 0.07, flask: 0.05, bread: 0.12, apple: 0.0 };
export function attachHeld(ch, obj, type, hi) {
  const arm = ch.userData.parts.arms[hi], s = hi === 0 ? 1 : -1, H = HOLD[type] || { grip: [0, 0.05, 0], s: 1, pose: 'front' };
  if (H.fixed) { obj.position.set(s * 0.0, -0.08, 0.06); obj.rotation.x = -0.2; arm.hand.add(obj); return; }
  const anchor = new THREE.Group(), inner = new THREE.Group();
  anchor.position.copy(palm(s)); arm.hand.add(anchor); anchor.add(inner);
  inner.rotation.set(...(H.rot || [0, 0, 0])); inner.scale.setScalar(H.s || 1);
  inner.position.set(0, 0, 0.012);                       // slightly to the thumb side, out of the fist
  obj.position.set(H.grip[0] * s, -H.grip[1], -H.grip[2]); inner.add(obj);   // grips are given for the right hand (negative x = toward the body); mirrored for the left
  if (s === 1 && H.rot) inner.rotation.z = -inner.rotation.z;   // mirror tilts for the left hand
  if (H.outward && s === -1) inner.rotation.y += Math.PI;         // flag cloth / umbrella hook on the outside, away from the face
  (ch.userData.held ||= []).push({ anchor, arm, hi, s, type, pose: POSES[H.pose] || null, eat: EAT_ITEMS.has(type) });
}
const _q = new THREE.Quaternion(), _qh = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4();
const _v = new THREE.Vector3(), _S = new THREE.Vector3(), _T = new THREE.Vector3(), _E = new THREE.Vector3(), _P = new THREE.Vector3(), _f = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3();
const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
const seqOf = (spec) => (spec.actions && spec.actions.length) ? spec.actions : [{ at: 0, do: spec.action || 'idle' }];
const curIdx = (seq, lt, dur) => { let cur = 0; for (let i = 0; i < seq.length; i++) if (lt >= (seq[i].at || 0) * dur) cur = i; return cur; };
// weight 0..1 at local time lt of "the current action is in set": eased across action changes
function actWeight(spec, lt, dur, test) {
  const seq = seqOf(spec), cur = curIdx(seq, lt, dur);
  const ok = (i) => test(seq[i].do || 'idle') ? 1 : 0;
  const now = ok(cur); if (cur === 0 || seq[cur].cont) return now;
  const prev = ok(cur - 1), k = ease((lt - (seq[cur].at || 0) * dur) / 0.35);
  return prev + (now - prev) * k;
}
// two-bone arm IK in the upper-body frame: palm to target T, elbow pointing down and out. Returns [shoulder quaternion, elbow bend]
const L1 = 0.29, L2 = 0.305;
function armIK(arm, s, T) {
  _S.copy(arm.sh.position); _v.subVectors(T, _S);
  const d = Math.min(L1 + L2 - 0.01, Math.max(Math.abs(L1 - L2) + 0.05, _v.length())), dir = _v.normalize();
  const ca = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
  _P.set(s * 0.6, -1, -0.2); _P.addScaledVector(dir, -_P.dot(dir)).normalize();
  _E.copy(_S).addScaledVector(dir, L1 * ca).addScaledVector(_P, L1 * sa);
  const u = _y.subVectors(_E, _S).normalize();                                 // upper arm direction (local -y)
  _T.copy(_S).addScaledVector(dir, d);
  _f.subVectors(_T, _E); _f.addScaledVector(u, -_f.dot(u)).normalize();          // forearm bends toward local +z
  const yAx = u.clone().negate(), xAx = _x.crossVectors(yAx, _f).normalize();
  _m.makeBasis(xAx, yAx, _f);
  const ci = (L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2);
  return [new THREE.Quaternion().setFromRotationMatrix(_m), -(Math.PI - Math.acos(Math.max(-1, Math.min(1, ci))))];
}
// per frame, after the rig is applied: bend the carrying arm, bring food/drink to the mouth while eating,
// then turn each held item upright in the world (drinks tip toward the mouth)
export function updateHeld(ch, spec, lt, dur) {
  const H = ch.userData.held; if (!H) return;
  const w = actWeight(spec, lt, dur, a => CARRY_OK.has(a)), we = actWeight(spec, lt, dur, a => a === 'eat');
  const P = ch.userData.parts;
  for (const h of H) {
    if (h.pose && w > 0) {
      const [px, pz, pe] = h.pose;
      _e.set(px * w, 0, h.s * pz * w, 'ZXY'); _q.setFromEuler(_e); h.arm.sh.quaternion.premultiply(_q);
      const el = h.arm.el.rotation.x; h.arm.el.rotation.x = el + (Math.min(el, pe) - el) * w;
    }
    h.tilt = 0;
    if (h.eat && we > 0) {
      // the eat clip lifts this hand toward the face; our big heads put the mouth higher, so finish the motion with IK
      P.upper.updateMatrixWorld(true);
      const hy = h.anchor.getWorldPosition(_v).clone(); P.upper.worldToLocal(hy);
      const k = we * Math.max(0, Math.min(1, (hy.y - 0.1) / 0.3));
      if (k > 0) {
        const M = new THREE.Vector3(0, 0.178, 0.262 + 0.075).applyMatrix4(P.head.matrix);   // just in front of the mouth, in upper-body space
        M.y -= BITE[h.type] ?? 0.08;
        const [q, eb] = armIK(h.arm, h.s, M);
        h.arm.sh.quaternion.slerp(q, k); h.arm.el.rotation.x += (eb - h.arm.el.rotation.x) * k;
        if (DRINKS.has(h.type)) h.tilt = -0.75 * k;
      }
    }
  }
  ch.updateMatrixWorld(true);
  for (const h of H) { h.anchor.parent.getWorldQuaternion(_qh); h.anchor.quaternion.copy(_qh.invert().multiply(ch.quaternion));
    if (h.tilt) { _q.setFromAxisAngle(_x.set(1, 0, 0), h.tilt); h.anchor.quaternion.multiply(_q); } }
}
