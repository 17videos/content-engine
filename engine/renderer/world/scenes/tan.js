// SCRIPT 12: How sunlight makes your skin tan (v2: detailed rebuild; framed as a damage response, Cancer Council: no safe tan).
// Beach: rippled sand, moving surf, red-and-yellow flags, a sunbather built from swept limbs; UV drawn as glowing violet wave packets.
// Skin: layered keratinocytes (basal -> spinous -> granular -> flaking corneum) over a painted dermis; a branching melanocyte.
// DNA: beaded double helix; UV fuses two neighbouring thymines (a kink), the p53 guard protein (ribbon model) docks and raises the alarm.
// Back in the skin: signal molecules reach the melanocyte, melanosomes mature and travel up its arms into the cells and cap each nucleus.
// Days later (calendar) the shoulder is darker; the leaky cap still lets UV through; ending in the shade with hat + SPF 50+.
import * as THREE from 'three';
import { TL, scene, camera, sun, canvasTex, rnd, mat, label, showLabel, run, cue, span, ease, easeOut, smooth, lerp, usePost, setFocus, setVignette, post, aimShadow, speckle } from '../base.js';
import { V, cyl, rbox, clouds, camPath } from '../kit.js';
import { sweep, blobGeo, skinBump, skinTone, phys, fbm3, noise3 } from '../anat.js';
usePost({ ao: true, aoRadius: 0.1, bloom: 0.45, bloomThreshold: 1.6, dof: true });

// =============================== BEACH ===============================
clouds([[-60, 20, 60], [20, 28, 70], [80, 16, 55], [-120, 24, 50]], -150);
const sandT = canvasTex(1024, 1024, (c, w, h) => { c.fillStyle = '#d9bd86'; c.fillRect(0, 0, w, h); speckle(c, w, h, 40000, ['#c9ab72', '#e8d3a4', '#bb9b62', '#f0e0bc', '#a88a58'], 2);
  for (let i = 0; i < 14; i++) { c.fillStyle = 'rgba(150,120,70,0.12)'; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 14, 24, rnd() * 3, 0, 7); c.fill(); } }, [14, 14]);
const sandB = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#808080'; c.fillRect(0, 0, w, h); speckle(c, w, h, 30000, ['#606060', '#a0a0a0', '#505050', '#b8b8b8'], 2); }, [30, 30], false);
{ const g = new THREE.PlaneGeometry(30, 30, 220, 220); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const d = Math.hypot(x, z); const calm = Math.min(1, Math.max(0, (d - 1.6) / 1.5));
    p.setY(i, calm * (0.012 * Math.sin(x * 6 + 2 * fbm3(x * 0.6, z * 0.6, 0)) + 0.05 * fbm3(x * 0.25, z * 0.25, 3)) - (z < -9 ? (-(z + 9)) * 0.03 : 0)); }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, phys({ map: sandT, bumpMap: sandB, bumpScale: 1.2, roughness: 0.95 })); m.receiveShadow = true; scene.add(m); }
const farSand = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), mat({ map: sandT, roughness: 1 })); farSand.rotation.x = -Math.PI / 2; farSand.position.y = -0.04; farSand.receiveShadow = true; scene.add(farSand);
const wet = new THREE.Mesh(new THREE.PlaneGeometry(400, 4), phys({ color: '#b89a68', roughness: 0.25, clearcoat: 0.6, transparent: true, opacity: 0.7 })); wet.rotation.x = -Math.PI / 2; wet.position.set(0, -0.005, -10.5); scene.add(wet);
const SHORE = -11.5;
const seaG = new THREE.PlaneGeometry(120, 50, 180, 90); seaG.rotateX(-Math.PI / 2); seaG.translate(0, 0, SHORE - 25);
{ const p = seaG.attributes.position; const col = []; const a = new THREE.Color('#5fd6d6'), b = new THREE.Color('#1a6fae'), c2 = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.max(0, (SHORE - p.getZ(i)) / 18)); c2.copy(a).lerp(b, Math.pow(k, 0.6)); col.push(c2.r, c2.g, c2.b); } seaG.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); }
const seaBase = Float32Array.from(seaG.attributes.position.array);
const sea = new THREE.Mesh(seaG, phys({ vertexColors: true, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, metalness: 0.05 })); sea.receiveShadow = true; scene.add(sea);
const farSea = new THREE.Mesh(new THREE.PlaneGeometry(600, 300), phys({ color: '#1a64a2', roughness: 0.1, clearcoat: 1 })); farSea.rotation.x = -Math.PI / 2; farSea.position.set(0, 0.0, SHORE - 200); scene.add(farSea);
const foamT = canvasTex(1024, 64, (c, w, h) => { c.clearRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const x = rnd() * w, y = h * (0.3 + rnd() * 0.5); c.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.6})`; c.beginPath(); c.ellipse(x, y, 4 + rnd() * 16, 2 + rnd() * 5, 0, 0, 7); c.fill(); } }, [6, 1]);
const foams = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(120, 0.9), new THREE.MeshStandardMaterial({ map: foamT, transparent: true, depthWrite: false, roughness: 0.6 })); m.rotation.x = -Math.PI / 2; scene.add(m); return m; });
{ const hl = new THREE.Mesh(blobGeo(1, 3, 0.25, 1.4, 5, [60, 14, 30]), mat({ color: '#6d7a45', roughness: 1, flatShading: true })); hl.position.set(-95, -4, -150); scene.add(hl);
  const rk = new THREE.Mesh(blobGeo(1, 2, 0.3, 2, 9, [16, 8, 10]), mat({ color: '#8a7a68', roughness: 1, flatShading: true })); rk.position.set(-52, -2, -128); scene.add(rk); }
const flagT = canvasTex(64, 64, (c, w, h) => { c.fillStyle = '#e02b20'; c.fillRect(0, 0, w, h / 2); c.fillStyle = '#ffd21f'; c.fillRect(0, h / 2, w, h / 2); });
const flags = [[-4.5, -9.2], [5.5, -9.6]].map(([x, z]) => { cyl(0.025, 0.03, 2.4, mat({ color: '#f0f0f0' }), x, 1.2, z); const g = new THREE.PlaneGeometry(0.7, 0.5, 12, 6); g.translate(0.35, 0, 0);
  const m = new THREE.Mesh(g, mat({ map: flagT, side: THREE.DoubleSide, roughness: 0.8 })); m.position.set(x, 2.15, z); m.castShadow = true; scene.add(m); m.userData.base = Float32Array.from(g.attributes.position.array); return m; });
{ const shM = phys({ color: '#f4e2d0', roughness: 0.4, clearcoat: 0.5 }); for (let i = 0; i < 9; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), shM); s.scale.set(1, 0.4, 1.2); s.position.set(-2 + rnd() * 4.5, 0.0, 1.2 + rnd() * 1.5); s.rotation.y = rnd() * 3; scene.add(s); }
  const thM = phys({ color: '#ff5a7a', roughness: 0.5 }); for (const [x, z, r] of [[0.95, 0.75, 0.3], [1.1, 0.68, 0.1]]) { const s = new THREE.Shape(); s.absellipse(0, 0, 0.045, 0.12, 0, Math.PI * 2);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.015, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004 }), thM); m.rotation.set(-Math.PI / 2, 0, r); m.position.set(x, 0.01, z); m.castShadow = true; scene.add(m);
    const st = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.006, 6, 16, Math.PI), mat({ color: '#ffffff' })); st.position.set(x, 0.03, z); st.rotation.set(0, r + Math.PI / 2, 0); scene.add(st); }
  const wb = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.035, 0], [0.036, 0.17], [0.02, 0.2], [0.015, 0.22], [0, 0.22]].map(([a, b]) => new THREE.Vector2(a, b)), 24), phys({ color: '#9fd8ff', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.7 }));
  wb.rotation.z = Math.PI / 2; wb.position.set(0.85, 0.04, -0.55); wb.castShadow = true; scene.add(wb); }
const towelT = canvasTex(512, 256, (c, w, h) => { for (let i = 0; i < 9; i++) { c.fillStyle = ['#e6533c', '#f4f1ea', '#1f8fae'][i % 3]; c.fillRect(i * w / 9, 0, w / 9, h); } speckle(c, w, h, 6000, ['rgba(0,0,0,0.25)', 'rgba(255,255,255,0.4)'], 2); });
{ const g = new THREE.PlaneGeometry(1.95, 0.95, 60, 30); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0.018 + 0.006 * fbm3(p.getX(i) * 2, p.getZ(i) * 2, 1)); g.computeVertexNormals();
  const tw = new THREE.Mesh(g, phys({ map: towelT, roughness: 0.95, sheen: 1, sheenColor: new THREE.Color('#ffffff') })); tw.position.x = 0.25; tw.receiveShadow = true; scene.add(tw);
  for (const s of [-1, 1]) for (let k = 0; k < 40; k++) { const f = cyl(0.003, 0.003, 0.04, mat({ color: '#f4f1ea' }), 0.25 + s * 0.985, 0.019, -0.46 + k * 0.0236, scene, 4); f.rotation.z = Math.PI / 2 + (rnd() - 0.5) * 0.4; f.castShadow = false; } }
const skinCol = new THREE.Color('#e4ad88'), tanCol = new THREE.Color('#b8754a');
const skinM = phys({ color: skinCol.clone(), map: skinTone(), bumpMap: skinBump(), bumpScale: 0.4, roughness: 0.48, sheen: 0.5, sheenColor: new THREE.Color('#ffd8c4'), clearcoat: 0.15, clearcoatRoughness: 0.4 });
const shortsT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#1f6fa8'; c.fillRect(0, 0, w, h); for (let i = 0; i < 18; i++) { c.fillStyle = 'rgba(255,255,255,0.85)'; const x = rnd() * w, y = rnd() * h; c.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; c.ellipse(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 5, 3, a, 0, 7); } c.fill(); c.fillStyle = '#ffd21f'; c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); } }, [3, 2]);
const shortsM = phys({ map: shortsT, roughness: 0.7, sheen: 0.6 });
const hairT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#4a2c1a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 1600; i++) { c.strokeStyle = ['#2e1a0f', '#6b4428', '#3a2213', '#80563a'][(rnd() * 4) | 0]; c.globalAlpha = 0.6; c.lineWidth = 1; c.beginPath(); const x = rnd() * w; c.moveTo(x, 0); c.bezierCurveTo(x + 6, h * 0.3, x - 6, h * 0.6, x + (rnd() - 0.5) * 10, h); c.stroke(); } c.globalAlpha = 1; }, [2, 1]);
const hairM = phys({ map: hairT, bumpMap: hairT, bumpScale: 1.5, roughness: 0.45, sheen: 1, sheenColor: new THREE.Color('#a0704a') });
const P = new THREE.Group(); scene.add(P);
const Y0 = 0.13;
const torsoR = (u) => { const pts = [[0, 0.165], [0.18, 0.15], [0.36, 0.135], [0.55, 0.17], [0.75, 0.195], [0.86, 0.18], [0.93, 0.08], [1, 0.055]]; for (let i = 1; i < pts.length; i++) if (u <= pts[i][0]) { const [a, ra] = pts[i - 1], [b, rb] = pts[i]; const k = (u - a) / (b - a); return lerp(ra, rb, k * k * (3 - 2 * k)); } return 0.055; };
const spine = [V(0.36, Y0, 0), V(0.2, Y0 + 0.005, 0), V(0.0, Y0 + 0.01, 0), V(-0.2, Y0 + 0.015, 0), V(-0.36, Y0 + 0.01, 0), V(-0.44, Y0 + 0.0, 0), V(-0.5, Y0 - 0.01, 0)];
P.add(new THREE.Mesh(sweep(spine, torsoR, { up: V(0, 1, 0), ell: [0.6, 1.0], seg: 120, sides: 36, capStart: 0.08, wob: 0.03, wobF: 6 }), skinM));
{ const su = 0.66; const sp2 = [spine[3].clone().add(V(0.03, 0, 0)), spine[3].clone().add(V(-0.03, 0, 0))]; P.add(new THREE.Mesh(sweep(sp2, () => torsoR(su) + 0.004, { up: V(0, 1, 0), ell: [0.62, 1.01], seg: 4, sides: 40 }), shortsM)); }
P.add(new THREE.Mesh(sweep(spine.slice(0, 3), (u) => torsoR(u * 0.33) * 1.06 + 0.004, { up: V(0, 1, 0), ell: [0.64, 1.02], seg: 30, sides: 36, wob: 0.05, wobF: 10 }), shortsM));
const head = new THREE.Mesh(blobGeo(1, 4, 0.04, 1.5, 2), skinM); head.scale.set(0.1, 0.095, 0.085); head.position.set(-0.62, Y0 + 0.02, 0.0); P.add(head);
const hair = new THREE.Mesh(blobGeo(1, 4, 0.06, 3, 4), hairM); hair.scale.set(0.108, 0.1, 0.092); hair.position.set(-0.635, Y0 + 0.032, -0.012); P.add(hair);
const bun = new THREE.Mesh(blobGeo(1, 3, 0.15, 4, 6), hairM); bun.scale.setScalar(0.045); bun.position.set(-0.68, Y0 + 0.12, -0.02); P.add(bun);
{ const ear = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.008, 8, 16), skinM); ear.position.set(-0.6, Y0 + 0.03, 0.084); ear.scale.set(1, 1.3, 0.6); P.add(ear); }
const limb = (pts, rr, ell = [0.85, 1]) => { const m = new THREE.Mesh(sweep(pts, rr, { up: V(0, 1, 0), ell, seg: 70, sides: 22, capEnd: 0.06, capStart: 0.04 }), skinM); P.add(m); return m; };
for (const s of [-1, 1]) {
  limb([V(-0.37, Y0 + 0.02, s * 0.19), V(-0.25, Y0 - 0.02, s * 0.245), V(-0.08, Y0 - 0.05, s * 0.255), V(0.06, Y0 - 0.07, s * 0.255), V(0.2, Y0 - 0.085, s * 0.25), V(0.3, Y0 - 0.095, s * 0.245)],
    (u) => 0.05 * (1 - 0.45 * u) * (1 + 0.12 * Math.exp(-(((u - 0.18) / 0.1) ** 2))) * (1 + 0.08 * Math.exp(-(((u - 0.55) / 0.08) ** 2))));
  const hd = new THREE.Mesh(blobGeo(1, 3, 0.05, 2, s + 3), skinM); hd.scale.set(0.055, 0.016, 0.035); hd.position.set(0.355, Y0 - 0.105, s * 0.24); P.add(hd);
  limb([V(0.3, Y0 - 0.005, s * 0.08), V(0.5, Y0 - 0.03, s * 0.095), V(0.72, Y0 - 0.06, s * 0.1), V(0.92, Y0 - 0.07, s * 0.105), V(1.1, Y0 - 0.08, s * 0.11), V(1.15, Y0 - 0.075, s * 0.11)],
    (u) => 0.088 * (1 - 0.62 * u) * (1 + 0.1 * Math.exp(-(((u - 0.62) / 0.08) ** 2))) * (1 + 0.08 * Math.exp(-(((u - 0.45) / 0.05) ** 2))), [0.8, 1]);
  P.add(new THREE.Mesh(sweep([V(0.3, Y0 - 0.005, s * 0.08), V(0.42, Y0 - 0.02, s * 0.09), V(0.5, Y0 - 0.03, s * 0.095)], (u) => 0.09 * (1 - 0.1 * u) + 0.006, { up: V(0, 1, 0), ell: [0.82, 1.02], seg: 16, sides: 22, wob: 0.06, wobF: 8 }), shortsM));
  limb([V(1.12, Y0 - 0.08, s * 0.11), V(1.17, Y0 - 0.05, s * 0.115), V(1.2, Y0 - 0.0, s * 0.12), V(1.205, Y0 + 0.035, s * 0.12)], (u) => 0.034 * (1 + 0.3 * u), [0.6, 1.1]);
}
P.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
const SHOULDER = V(-0.3, Y0 + 0.115, 0.1);
const umbG = new THREE.Group(); scene.add(umbG);
{ const sd = sun.position.clone().normalize(); umbG.position.set(-0.2 + sd.x / sd.y * 1.9, 0, sd.z / sd.y * 1.9); }
{ cyl(0.018, 0.018, 2.15, phys({ color: '#f2f2f2', roughness: 0.3, clearcoat: 1 }), 0, 1.07, 0, umbG);
  const ut = canvasTex(1024, 128, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f6f3ec' : '#1f8fae'; c.fillRect(i * w / 8, 0, w / 8, h); } });
  const cg = new THREE.ConeGeometry(1.25, 0.45, 64, 4, true); const p = cg.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(z, x); const r = Math.hypot(x, z); const sc = 1 - 0.06 * Math.pow(Math.abs(Math.sin(a * 4)), 0.5) * (r / 1.25); p.setXYZ(i, x * sc, y + 0.04 * Math.sin(Math.PI * r / 1.25), z * sc); }
  cg.computeVertexNormals(); const canopy = new THREE.Mesh(cg, phys({ map: ut, side: THREE.DoubleSide, roughness: 0.75, sheen: 0.6 })); canopy.position.y = 2.08; umbG.add(canopy);
  cyl(0.03, 0.03, 0.05, mat({ color: '#ddd' }), 0, 2.33, 0, umbG);
  umbG.traverse(o => { if (o.isMesh) o.castShadow = true; }); umbG.rotation.z = 0.06; }
const hat = new THREE.Group(); scene.add(hat);
{ const strawT = canvasTex(256, 256, (c) => { for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { c.fillStyle = (i + j) % 2 ? '#d4ae62' : '#efd290'; c.fillRect(i * 8, j * 8, 8, 8); } }, [8, 2]);
  const sm = phys({ map: strawT, bumpMap: strawT, bumpScale: 1, roughness: 0.85, side: THREE.DoubleSide });
  hat.add(new THREE.Mesh(new THREE.LatheGeometry([[0.085, 0.0], [0.14, -0.012], [0.19, -0.022], [0.215, -0.02]].map(([a, b]) => new THREE.Vector2(a, b)), 48), sm));
  hat.add(new THREE.Mesh(new THREE.LatheGeometry([[0.0, 0.085], [0.06, 0.082], [0.085, 0.06], [0.09, 0.0]].map(([a, b]) => new THREE.Vector2(a, b)), 48), sm));
  cyl(0.091, 0.091, 0.022, phys({ color: '#1d1d1f', roughness: 0.5 }), 0, 0.012, 0, hat); hat.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
const bottle = new THREE.Group(); bottle.position.set(-0.45, 0.02, 0.55); scene.add(bottle);
{ const bg = new THREE.LatheGeometry([[0, 0], [0.032, 0], [0.036, 0.01], [0.036, 0.15], [0.03, 0.17], [0.016, 0.18], [0, 0.18]].map(([a, b]) => new THREE.Vector2(a, b)), 40); bg.scale(1.3, 1, 0.7);
  bottle.add(new THREE.Mesh(bg, phys({ color: '#ffd23f', roughness: 0.25, clearcoat: 1 })));
  cyl(0.017, 0.017, 0.035, phys({ color: '#e6533c', roughness: 0.3, clearcoat: 1 }), 0, 0.195, 0, bottle);
  const lt = canvasTex(256, 256, (c) => { c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(20, 40, 216, 176, 20); c.fill(); c.fillStyle = '#e6533c'; c.font = '900 64px Montserrat, sans-serif'; c.textAlign = 'center'; c.fillText('SPF', 128, 112); c.fillStyle = '#161618'; c.font = '900 76px Montserrat, sans-serif'; c.fillText('50+', 128, 192); });
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.06), new THREE.MeshStandardMaterial({ map: lt, transparent: true, roughness: 0.4 })); lab.position.set(0, 0.085, 0.0255); bottle.add(lab); bottle.rotation.set(0, 0.6, 0); bottle.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
const uvGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 0.22, 2.6), toneMapped: false });
function uvPacket(len, amp, waves, r) { const pts = []; for (let i = 0; i <= 60; i++) { const u = i / 60; const env = Math.sin(Math.PI * u); pts.push(V(amp * env * Math.sin(u * waves * Math.PI * 2), -u * len, 0)); }
  const g = new THREE.Group(); const m = new THREE.Mesh(sweep(pts, (u) => r * (0.5 + 0.5 * Math.sin(Math.PI * u)), { seg: 120, sides: 6, up: V(0, 0, 1) }), uvGlow); g.add(m);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(r * 2.2, 12, 8), uvGlow); hd.position.y = -len; g.add(hd); return g; }
const UVD = V(0.45, 0.85, 0.3).normalize();
const beachUV = Array.from({ length: 7 }, (_, i) => { const a = uvPacket(0.3, 0.03, 2.5, 0.0085); a.userData.o = i / 7; a.userData.dx = (i - 3) * 0.075; a.userData.dz = ((i * 37) % 5 - 2) * 0.03; scene.add(a); return a; });

// =============================== SKIN WORLD ===============================
const S0 = V(0, 40, 0);
const SG = new THREE.Group(); SG.position.copy(S0); scene.add(SG);
const backdrop = (col1, col2) => new THREE.Mesh(new THREE.SphereGeometry(16, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: { a: { value: new THREE.Color(col1) }, b: { value: new THREE.Color(col2) } },
  vertexShader: 'varying vec3 vd; void main(){ vd = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 a, b; varying vec3 vd; void main(){ gl_FragColor = vec4(mix(b, a, smoothstep(-0.6, 0.9, vd.y) * (0.55 + 0.45 * vd.z)), 1.0); }' }));
SG.add(backdrop('#3a2440', '#0c0710'));
{ const key = new THREE.PointLight('#fff1e4', 32, 24); key.position.set(2.2, 3.2, 6.5); SG.add(key); const rim = new THREE.PointLight('#c8b0ff', 20, 14); rim.position.set(-2.5, 3.0, -1.2); SG.add(rim);
  SG.add(new THREE.HemisphereLight('#ffffff', '#4a3050', 0.9)); }
const EJ = (x) => -1.5 - 0.07 * Math.sin(x * 4.5 + 0.4) - 0.025 * Math.sin(x * 11);
const XA = -3.2, XB = 3.2, YA = -3.2, YB = 0.05, TW = 2048, TH = 1024; const pu = TW / (XB - XA), py = (y) => (YB - y) / (YB - YA) * TH;
const faceT = canvasTex(TW, TH, (c) => {
  let g = c.createLinearGradient(0, py(-1.5), 0, py(-3.2)); g.addColorStop(0, '#f2b4a6'); g.addColorStop(1, '#d88a80'); c.fillStyle = g; c.fillRect(0, 0, TW, TH);
  for (let i = 0; i < 2400; i++) { const x = rnd() * TW, y = py(-1.6 - rnd() * 1.6), L = 20 + rnd() * 70, a = (rnd() - 0.5) * 0.7; c.strokeStyle = rnd() > 0.5 ? `rgba(255,222,214,${0.25 + rnd() * 0.35})` : `rgba(190,100,96,${0.15 + rnd() * 0.25})`;
    c.lineWidth = 1.5 + rnd() * 4; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + L * 0.33, y + Math.sin(a) * L * 0.3 + 6, x + L * 0.66, y + Math.sin(a) * L * 0.6 - 6, x + L, y + Math.sin(a) * L); c.stroke(); }
  for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(110,60,120,${0.45 + rnd() * 0.3})`; c.beginPath(); c.ellipse(rnd() * TW, py(-1.7 - rnd() * 1.5), 4 + rnd() * 4, 1.8, (rnd() - 0.5) * 0.6, 0, 7); c.fill(); }
  c.fillStyle = '#f0d2bf'; c.beginPath(); c.moveTo(0, 0); for (let X = 0; X <= TW; X += 6) c.lineTo(X, py(EJ(X / pu + XA))); c.lineTo(TW, 0); c.fill();
  c.strokeStyle = '#c9867a'; c.lineWidth = 5; c.beginPath(); for (let X = 0; X <= TW; X += 6) c[X ? 'lineTo' : 'moveTo'](X, py(EJ(X / pu + XA))); c.stroke();
  for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(220,170,150,${0.2 + rnd() * 0.2})`; c.fillRect(rnd() * TW, rnd() * py(-1.45), 2, 2); }
}, [1, 1]);
faceT.wrapS = faceT.wrapT = THREE.ClampToEdgeWrapping; faceT.repeat.set(1 / (XB - XA), 1 / (YB - YA)); faceT.offset.set(-XA / (XB - XA), -YA / (YB - YA));
{ const sh = new THREE.Shape([new THREE.Vector2(XA, YA), new THREE.Vector2(XB, YA), new THREE.Vector2(XB, 0), new THREE.Vector2(XA, 0)]); const g = new THREE.ExtrudeGeometry(sh, { depth: 2.4, bevelEnabled: false }); g.translate(0, 0, -2.6);
  const blk = new THREE.Mesh(g, [phys({ map: faceT, bumpMap: faceT, bumpScale: 1.5, roughness: 0.55, clearcoat: 0.3 }), phys({ color: '#e8b9a2', roughness: 0.6 })]); blk.receiveShadow = true; SG.add(blk); }
{ const cA = phys({ color: '#d2303c', roughness: 0.3, clearcoat: 0.8 }), cV = phys({ color: '#8e4a8e', roughness: 0.3, clearcoat: 0.8 });
  for (let x = -3.0; x < 3.05; x += 0.7) { const top = EJ(x) - 0.06; SG.add(new THREE.Mesh(sweep([V(x - 0.07, -2.4, -0.15), V(x - 0.09, (top - 2.4) / 2, -0.15), V(x - 0.04, top, -0.15), V(x + 0.04, top, -0.15), V(x + 0.09, (top - 2.4) / 2, -0.15), V(x + 0.07, -2.4, -0.15)], () => 0.025, { seg: 50, sides: 8 }), cA)); }
  const art = []; for (let x = -3.3; x <= 3.3; x += 0.3) art.push(V(x, -2.42 + 0.03 * Math.sin(x * 2), -0.15)); SG.add(new THREE.Mesh(sweep(art, () => 0.06, { seg: 80, sides: 10 }), cA));
  const vn = []; for (let x = -3.3; x <= 3.3; x += 0.3) vn.push(V(x, -2.65 + 0.03 * Math.sin(x * 2 + 1), -0.15)); SG.add(new THREE.Mesh(sweep(vn, () => 0.055, { seg: 80, sides: 10 }), cV)); }
const kerM = phys({ color: '#eeaa8c', roughness: 0.36, clearcoat: 0.6, clearcoatRoughness: 0.25, sheen: 0.25, sheenColor: new THREE.Color('#ffd8c8') });
const kerM2 = phys({ color: '#d99a80', roughness: 0.45, clearcoat: 0.3 });
const gran = phys({ color: '#5a3a6a', roughness: 0.4 });
const cellGeos = [0, 1, 2, 3].map(k => blobGeo(1, 3, 0.07, 1.8, k * 2.3));
const nucGeo = blobGeo(1, 3, 0.05, 2, 11);
const CELLS = [];
const ROWS = [{ y: -1.28, w: 0.3, h: 0.36, tall: true }, { y: -0.95, w: 0.4, h: 0.3 }, { y: -0.64, w: 0.42, h: 0.28 }, { y: -0.36, w: 0.48, h: 0.2, granular: true }];
ROWS.forEach((R, r) => { for (const zl of [0, 1]) for (let x = -3.1 + ((r + zl) % 2) * R.w * 0.5; x < 3.15; x += R.w + 0.02) {
  if (r === 0 && Math.abs(x) < 0.2 && zl === 0) continue;
  const y = r === 0 ? EJ(x) + R.h * 0.55 : R.y + 0.02 * noise3(x * 3, r, zl); const z = zl ? -0.5 : 0.0;
  const m = new THREE.Mesh(cellGeos[(CELLS.length) % 4], zl ? kerM2 : kerM); m.scale.set(R.w * 0.52, R.h * 0.52, 0.2); m.position.set(x, y, z); m.rotation.z = (noise3(x, r, 7)) * 0.15; m.castShadow = m.receiveShadow = true; SG.add(m);
  const nm = phys({ color: '#7a4f9a', roughness: 0.3, clearcoat: 0.8, emissive: '#ff2040', emissiveIntensity: 0 });
  const n = new THREE.Mesh(nucGeo, nm); n.scale.set(R.w * 0.2, R.h * (R.granular ? 0.12 : 0.18), 0.07); n.position.set(x, y - (R.tall ? 0.03 : 0), z + 0.15); SG.add(n);
  if (R.granular && !zl) for (let k = 0; k < 6; k++) { const gm = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 5), gran); gm.position.set(x + (rnd() - 0.5) * R.w * 0.6, y + (rnd() - 0.5) * R.h * 0.4, z + 0.18); SG.add(gm); }
  CELLS.push({ m, n, nm, x, y, z, r, zl, R }); } });
const corM = phys({ color: '#f0d0b8', roughness: 0.6, clearcoat: 0.2, side: THREE.DoubleSide });
for (let l = 0; l < 4; l++) for (let x = -3.2 + (l % 2) * 0.25; x < 3.2; x += 0.52) { const f = rbox(0.5, 0.035, 1.0 + rnd() * 0.4, 0.015, corM, x, -0.2 + l * 0.05, -0.35, SG); f.rotation.set((rnd() - 0.5) * 0.05, rnd() * 0.1, (rnd() - 0.5) * 0.08 + (l === 3 ? (rnd() - 0.5) * 0.2 : 0)); }
const MEL = V(0, EJ(0) + 0.2, 0.05);
const melM = phys({ color: '#c79a72', roughness: 0.25, clearcoat: 0.8, sheen: 0.5, sheenColor: new THREE.Color('#ffe0c0'), transparent: true, opacity: 0.72, emissive: '#ff8a30', emissiveIntensity: 0, depthWrite: false });
const melBody = new THREE.Mesh(blobGeo(1, 4, 0.12, 2.2, 3), melM); melBody.scale.set(0.24, 0.16, 0.2); melBody.position.copy(MEL); melBody.renderOrder = 3; SG.add(melBody);
const DEND = [[-0.62, -0.62], [-0.35, -0.95], [0.02, -0.5], [0.4, -0.92], [0.7, -0.6], [-0.95, -0.98], [0.98, -0.95]].map(([x, y], i) => {
  const tip = V(x, y, 0.16); const st = MEL.clone().add(V(x * 0.15, 0.06, 0.06)); const pts = [st]; for (let k = 1; k <= 4; k++) { const f = k / 4; pts.push(st.clone().lerp(tip, f).add(V(0.07 * Math.sin(k * 2.3 + i) * (1 - f * 0.5), 0.05 * Math.cos(k * 1.7 + i), 0.08 * Math.sin(Math.PI * f)))); }
  const mid = pts[2];
  const m = new THREE.Mesh(sweep(pts, (u) => 0.042 * (1 - 0.7 * u) * (1 + 0.25 * Math.exp(-(((u - 0.5) / 0.08) ** 2))), { seg: 60, sides: 10, capEnd: 0.06, wob: 0.18, wobF: 7, seed: i }), melM); m.renderOrder = 3; SG.add(m);
  const sg = Math.sign(x || 1); const br = new THREE.Mesh(sweep([mid, mid.clone().lerp(tip, 0.4).add(V(0.12 * sg, 0.08, 0.02)), mid.clone().lerp(tip, 0.6).add(V(0.2 * sg, 0.16, 0.02))], (u) => 0.025 * (1 - 0.7 * u), { seg: 20, sides: 8, capEnd: 0.1 }), melM); br.renderOrder = 3; SG.add(br);
  return { curve: m.geometry.userData.curve, tip }; });
const msM = phys({ color: '#ffffff', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15 });
const msGeo = new THREE.SphereGeometry(1, 12, 8);
const NBODY = 64; const bodyMS = new THREE.InstancedMesh(msGeo, msM, NBODY); bodyMS.renderOrder = 2; SG.add(bodyMS);
const BM = Array.from({ length: NBODY }, () => ({ p: V((rnd() - 0.5) * 0.38, (rnd() - 0.5) * 0.2, (rnd() - 0.5) * 0.16 + 0.06), o: rnd(), r: rnd() * 6 }));
const capTargets = CELLS.filter(c => !c.zl && c.r >= 1 && c.r <= 3 && Math.abs(c.x) < 1.25);
const NCAP = 16; const capMS = new THREE.InstancedMesh(msGeo, msM, capTargets.length * NCAP); SG.add(capMS);
const NTR = 42; const trMS = new THREE.InstancedMesh(msGeo, msM, NTR); SG.add(trMS);
const pale = new THREE.Color('#d9b48a'), dark = new THREE.Color('#3a1c0c'), tmpC = new THREE.Color();
for (let i = 0; i < capTargets.length * NCAP; i++) capMS.setColorAt(i, dark); for (let i = 0; i < NTR; i++) trMS.setColorAt(i, dark); for (let i = 0; i < NBODY; i++) bodyMS.setColorAt(i, pale);
const skinUV = Array.from({ length: 9 }, (_, i) => { const a = uvPacket(1.0, 0.07, 3, 0.014); a.userData.o = i / 9; a.userData.x = -1.4 + i * 0.35; SG.add(a); return a; });
const sigM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.2, 0.3), toneMapped: false });
const sigs = Array.from({ length: 12 }, (_, i) => { const g = new THREE.Group(); for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), sigM); b.position.set((k - 1) * 0.026, 0.01 * Math.sin(k * 2), 0); g.add(b); } g.userData.o = i / 12; SG.add(g); return g; });
const ALARM_CELL = CELLS.find(c => !c.zl && c.r === 2 && Math.abs(c.x - 0.45) < 0.3) || CELLS[20];
const capCell = capTargets.find(c => c.r === 2 && Math.abs(c.x) < 0.3) || capTargets[0];

// =============================== DNA WORLD ===============================
const N0 = V(40, 40, 0);
const NG = new THREE.Group(); NG.position.copy(N0); scene.add(NG);
NG.add(backdrop('#2e2150', '#080612'));
{ const l = new THREE.PointLight('#ffffff', 30, 20); l.position.set(2, 3, 6); NG.add(l); const rim = new THREE.PointLight('#8ab8ff', 18, 14); rim.position.set(-3, 2, -2); NG.add(rim); NG.add(new THREE.HemisphereLight('#ffffff', '#332244', 0.9)); }
{ const cm = phys({ color: '#3b2a5e', roughness: 0.6 }); for (let k = 0; k < 7; k++) { const pts = []; for (let i = 0; i <= 30; i++) { const u = i / 30; pts.push(V(-7 + u * 14, 2.5 * fbm3(u * 3, k, 1) + (k - 3) * 0.8, -5 - k * 0.7 + 1.5 * fbm3(k, u * 3, 2))); }
  NG.add(new THREE.Mesh(sweep(pts, () => 0.12 + 0.04 * (k % 3), { seg: 120, sides: 10, wob: 0.3, wobF: 18, seed: k }), cm)); } }
const HEL = { len: 5.2, r: 0.46, turns: 1.45, n: 26 };
const strand = (ph, u) => { const a = u * HEL.turns * Math.PI * 2 + ph; return V(-HEL.len / 2 + u * HEL.len, Math.cos(a) * HEL.r, Math.sin(a) * HEL.r); };
const bbM = phys({ color: '#6fb8ff', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 }), phM = phys({ color: '#ffffff', roughness: 0.25, clearcoat: 1 });
for (const ph of [0, Math.PI]) { const pts = []; for (let i = 0; i <= 120; i++) pts.push(strand(ph, i / 120)); NG.add(new THREE.Mesh(sweep(pts, () => 0.045, { seg: 300, sides: 10 }), bbM));
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), phM, HEL.n * 2); const o = new THREE.Object3D();
  for (let i = 0; i < HEL.n * 2; i++) { o.position.copy(strand(ph, (i + 0.25) / (HEL.n * 2))); o.scale.setScalar(i % 2 ? 0.07 : 0.085); o.updateMatrix(); beads.setMatrixAt(i, o.matrix); beads.setColorAt(i, new THREE.Color(i % 2 ? '#ffc24a' : '#8fd0ff')); }
  NG.add(beads); }
const BASE = { A: '#ff5a5a', T: '#ffd23f', G: '#4ade80', C: '#4aa8ff' }, COMP = { A: 'T', T: 'A', G: 'C', C: 'G' };
const seq = 'GATCCGTAGCTTAGCAATTGCGATCG'.split(''); const DI = 12; seq[DI] = 'T'; seq[DI + 1] = 'T';
const capGeo = new THREE.CapsuleGeometry(0.05, 1, 6, 14);
const RUNGS = seq.map((b, i) => { const u = (i + 0.5) / HEL.n; const p1 = strand(0, u), p2 = strand(Math.PI, u); const mid = p1.clone().lerp(p2, 0.5);
  const mk = (from, base) => { const m = new THREE.Mesh(capGeo, phys({ color: BASE[base], roughness: 0.25, clearcoat: 1, emissive: '#ff2020', emissiveIntensity: 0 })); NG.add(m); return { m, from }; };
  return { u, p1, p2, mid, a: mk(p1, b), b: mk(p2, COMP[b]) }; });
function placeRung(h, to) { const d = to.clone().sub(h.from); const L0 = d.length(); const L = L0 - 0.03; h.m.position.copy(h.from).addScaledVector(d, 0.5 * (L / L0)); h.m.scale.set(1, Math.max(0.01, L - 0.1), 1); h.m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }
RUNGS.forEach(r => { placeRung(r.a, r.mid); placeRung(r.b, r.mid); });
const DMG = RUNGS[DI].mid.clone().lerp(RUNGS[DI + 1].mid, 0.5);
const flashM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.6, 0.6), transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
const flash = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 14), flashM); flash.position.copy(DMG); NG.add(flash);
const dnaUV = uvPacket(2.4, 0.16, 3.5, 0.03); NG.add(dnaUV);
const p53 = new THREE.Group(); NG.add(p53);
{ const pM = phys({ color: '#ff9a2e', roughness: 0.28, clearcoat: 1, emissive: '#ff6a00', emissiveIntensity: 0.18 }), pM2 = phys({ color: '#ffc46a', roughness: 0.3, clearcoat: 1, emissive: '#ff8a00', emissiveIntensity: 0.12 });
  for (let s = 0; s < 4; s++) { const pts = []; let P0 = V(0, 0, 0); for (let h = 0; h < 5; h++) { const dir = V(noise3(h, s, 1), noise3(s, h, 2), noise3(1, s, h)).normalize(); const ax = V(0, 0, 0).crossVectors(dir, V(0.3, 1, 0.2)).normalize(), ay = V(0, 0, 0).crossVectors(dir, ax);
      for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI * 2 * 3; pts.push(P0.clone().addScaledVector(dir, i / 18 * 0.22).addScaledVector(ax, Math.cos(a) * 0.035).addScaledVector(ay, Math.sin(a) * 0.035)); }
      P0 = P0.clone().addScaledVector(dir, 0.22).add(V(noise3(h * 2, s, 5) * 0.1, noise3(s, h * 2, 6) * 0.1, 0.05)); pts.push(P0.clone()); }
    const g = new THREE.Group(); g.add(new THREE.Mesh(sweep(pts, () => 0.018, { seg: 500, sides: 6 }), s % 2 ? pM2 : pM)); g.position.set((s % 2 - 0.5) * 0.28, (Math.floor(s / 2) - 0.5) * 0.26, (s % 3) * 0.05); g.rotation.set(s, s * 2, s * 0.7); p53.add(g); } }
const ringM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.3, 0.3), transparent: true, opacity: 0, toneMapped: false, side: THREE.DoubleSide, depthWrite: false });
const rings = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.54, 64), ringM.clone()); NG.add(r); return r; });
const dnaSigs = Array.from({ length: 8 }, (_, i) => { const g = new THREE.Group(); for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), sigM); b.position.set((k - 1) * 0.045, 0, 0); g.add(b); } g.userData.o = i / 8; g.userData.d = V(noise3(i, 1, 2), Math.abs(noise3(2, i, 1)) + 0.4, noise3(1, 2, i) * 0.6).normalize(); NG.add(g); return g; });

// calendar (DOM, flips pages)
const calEl = document.createElement('div'); calEl.style.cssText = 'position:absolute;left:50%;top:230px;width:300px;height:300px;margin-left:-150px;opacity:0;perspective:900px;font-family:Montserrat,sans-serif;font-weight:900';
calEl.innerHTML = '<div style="position:absolute;inset:0;background:#fff;border-radius:28px;box-shadow:0 14px 40px rgba(0,0,0,.35);overflow:hidden"><div style="height:86px;background:#e6533c;color:#fff;font-size:46px;letter-spacing:3px;display:flex;align-items:center;justify-content:center">DAY</div><div id="cd" style="font-size:150px;color:#161618;text-align:center;line-height:200px">1</div></div><div id="cf" style="position:absolute;left:0;right:0;top:86px;bottom:0;background:#f3f0ea;border-radius:0 0 28px 28px;transform-origin:top;font-size:150px;color:#161618;text-align:center;line-height:200px;backface-visibility:hidden">1</div>';
document.getElementById('wrap').appendChild(calEl); const cd = calEl.querySelector('#cd'), cf = calEl.querySelector('#cf');

label('uv', 'UV'); label('dna', 'DNA damage'); label('p53', 'p53'); label('alarm', 'Alarm'); label('mel', 'Melanocyte'); label('melanin', 'Melanin');
label('umb', 'Umbrella'); label('weak', 'Weak shield'); label('nosafe', 'No safe tan'); label('nuc', 'DNA inside');

// =============================== TIMING ===============================
const T = { sun: cue('sunlight', 0, 5.5), ultra: cue('ultraviolet', 0, 6.4), uv: cue('uv', 0, 7.3), gets: cue('gets', 0, 8.3), damages: cue('damages', 0, 9.6), dna: cue('dna', 0, 10.5),
  guard: cue('guard', 0, 11.8), p53: cue('p53', 0, 12.6), spots: cue('spots', 0, 13.5), alarm: cue('alarm', 0, 16.1), deeper: cue('deeper', 0, 16.9), melanocytes: cue('melanocytes', 0, 18.7), alarm2: cue('alarm', 1, 20.1),
  making: cue('making', 0, 20.9), pass: cue('pass', 0, 24.1), above: cue('above', 0, 26.4), inside: cue('inside', 0, 27.2), gathers: cue('gathers', 0, 28.8), umb: cue('umbrella', 0, 30.7),
  takes: cue('takes', 0, 33.3), days: cue('days', 0, 35.2), but: cue('but', 0, 37.9), leaky: cue('leaky', 0, 38.7), so: cue('so', 0, 41.1), report: cue('report', 0, 43.2), cancer: cue('cancer', 0, 44.5), safe: cue('safe', 0, 46.8), end: TL.duration };
const where = (t) => t < T.gets - 0.2 ? 'beach' : t < T.damages - 0.2 ? 'skin' : t < T.deeper - 0.2 ? 'dna' : t < T.takes - 0.4 ? 'skin' : t < T.but - 0.2 ? 'beach' : t < T.so - 0.2 ? 'skin' : 'beach';
const Sp = (x, y, z) => S0.clone().add(V(x, y, z)), Np = (x, y, z) => N0.clone().add(V(x, y, z));
const C = 0.012;
const cam = camPath([
  { t: 0, pos: V(2.3, 1.7, 2.7), look: V(0.0, 0.15, 0), fov: 36, drift: 0.05 },
  { t: T.sun - 0.4, pos: V(1.2, 1.1, 1.6), look: SHOULDER.clone(), fov: 34 },
  { t: T.gets - 0.2, pos: SHOULDER.clone().add(V(0.4, 0.45, 0.55)), look: SHOULDER.clone(), fov: 34 },
  { t: T.gets - 0.2 + C, pos: Sp(0.3, -0.1, 7.2), look: Sp(0, -0.9, 0), fov: 34, drift: 0.05 },
  { t: T.damages - 0.2, pos: Sp(0.5, -0.4, 3.6), look: Sp(0.4, -0.7, 0) },
  { t: T.damages - 0.2 + C, pos: Np(0.4, 0.5, 6.8), look: Np(0, 0, 0), fov: 34, drift: 0.05 },
  { t: T.dna + 0.2, pos: Np(DMG.x + 0.6, 0.6, 3.4), look: Np(DMG.x, 0.0, 0) },
  { t: T.guard - 0.1, pos: Np(DMG.x + 0.5, 0.5, 3.6), look: Np(DMG.x, 0.0, 0) },
  { t: T.spots + 0.3, pos: Np(DMG.x - 0.4, 0.2, 2.8), look: Np(DMG.x - 0.1, -0.2, 0), drift: 0.04 },
  { t: T.alarm - 0.4, pos: Np(DMG.x - 0.35, 0.25, 3.0), look: Np(DMG.x, -0.1, 0) },
  { t: T.deeper - 0.2, pos: Np(DMG.x, 0.4, 6.2), look: Np(DMG.x, 0.2, 0) },
  { t: T.deeper - 0.2 + C, pos: Sp(0.3, -0.6, 5.2), look: Sp(0.15, -0.95, 0), fov: 34, drift: 0.05 },
  { t: T.melanocytes + 0.2, pos: Sp(0.15, -1.05, 1.9), look: Sp(0.0, -1.2, 0) },
  { t: T.pass - 0.3, pos: Sp(0.2, -1.0, 2.0), look: Sp(0.0, -1.15, 0) },
  { t: T.above, pos: Sp(-0.1, -0.7, 4.0), look: Sp(0.0, -0.85, 0) },
  { t: T.gathers - 0.3, pos: Sp(capCell.x + 0.12, capCell.y + 0.1, 1.5), look: Sp(capCell.x, capCell.y, 0.15), drift: 0.03 },
  { t: T.takes - 0.4, pos: Sp(capCell.x + 0.06, capCell.y + 0.06, 1.35), look: Sp(capCell.x, capCell.y, 0.15) },
  { t: T.takes - 0.4 + C, pos: SHOULDER.clone().add(V(0.9, 0.7, 1.1)), look: SHOULDER.clone().add(V(0.1, -0.05, 0)), fov: 34, drift: 0.04 },
  { t: T.but - 0.2, pos: SHOULDER.clone().add(V(0.5, 0.45, 0.7)), look: SHOULDER.clone() },
  { t: T.but - 0.2 + C, pos: Sp(capCell.x + 0.25, capCell.y + 0.35, 2.6), look: Sp(capCell.x, capCell.y + 0.1, 0.15), fov: 34, drift: 0.04 },
  { t: T.so - 0.2, pos: Sp(capCell.x + 0.15, capCell.y + 0.25, 2.2), look: Sp(capCell.x, capCell.y + 0.1, 0.15) },
  { t: T.so - 0.2 + C, pos: V(1.8, 1.35, 2.1), look: V(-0.3, 0.35, -0.1), fov: 36, drift: 0.05 },
  { t: T.end, pos: V(2.2, 1.6, 2.5), look: V(-0.3, 0.45, -0.1), fov: 36 },
]);
const o3 = new THREE.Object3D(), tv = V(0, 0, 0);

const update = (t) => {
  const W = where(t); SG.visible = W === 'skin'; NG.visible = W === 'dna';
  // ---------------- beach ----------------
  if (W === 'beach') {
    const p = seaG.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = seaBase[i * 3], z = seaBase[i * 3 + 2]; const d = SHORE - z; const sh = Math.min(1, Math.max(0, d) / 6);
      p.setY(i, (0.07 * Math.sin(d * 0.9 - t * 1.6 + 0.4 * Math.sin(x * 0.15)) + 0.035 * Math.sin(x * 0.5 + z * 0.3 + t * 1.1) + 0.02 * Math.sin(x * 1.3 - z * 0.7 - t * 2.3)) * sh - 0.03 * (1 - sh)); }
    p.needsUpdate = true; seaG.computeVertexNormals();
    foams.forEach((f, i) => { const k = ((t * 0.18 + i / 3) % 1); f.position.set(0, 0.02 + 0.02 * (1 - k), SHORE + 0.6 - k * 4.5 + 1.0 * Math.sin(t * 0.8 + i)); f.material.opacity = Math.sin(Math.PI * k) * 0.9; });
    flags.forEach((f, j) => { const p2 = f.geometry.attributes.position, b = f.userData.base; for (let i = 0; i < p2.count; i++) { const x = b[i * 3]; p2.setZ(i, 0.06 * x / 0.7 * Math.sin(x * 9 - t * 7 + j)); } p2.needsUpdate = true; f.geometry.computeVertexNormals(); });
  }
  const tanK = smooth(span(t, T.takes, T.days + 0.8)); skinM.color.copy(skinCol).lerp(tanCol, tanK);
  const shade = t > T.so - 0.2; umbG.visible = shade; hat.visible = shade; bottle.visible = shade;
  hat.position.set(-0.64, Y0 + 0.105, -0.01); hat.rotation.set(0.15, 0, 0.3);
  const uvOn = (W === 'beach' && t < T.gets) ? smooth(span(t, T.sun - 0.4, T.ultra)) : 0;
  beachUV.forEach(a => { const u = (t * 0.9 + a.userData.o) % 1; a.visible = uvOn > 0.01;
    a.position.copy(SHOULDER).add(V(a.userData.dx, 0, a.userData.dz)).addScaledVector(UVD, 0.3 + 0.7 * (1 - u)); a.quaternion.setFromUnitVectors(V(0, -1, 0), UVD.clone().negate()); a.scale.setScalar(Math.max(0.001, uvOn * Math.min(1, (1 - u) * 6))); });
  // ---------------- skin ----------------
  if (W === 'skin') {
    const leak = t > T.but - 0.2; const first = t < T.damages;
    skinUV.forEach((a, i) => { const u = (t * 0.7 + a.userData.o) % 1; a.visible = first || leak;
      const through = leak && i % 3 === 1; const stopY = leak ? (through ? capCell.y - 0.2 : capCell.y + 0.32) : -0.75; const y = lerp(1.6, stopY, u);
      a.position.set(leak ? capCell.x + (i - 4) * 0.06 : a.userData.x, y, 0.32); a.scale.setScalar(Math.max(0.001, Math.min(1, (1 - u) * 5))); a.rotation.set(0, 0, 0.1); });
    CELLS.forEach(cc => { let e = 0; if (first) e = cc.r >= 2 ? Math.max(0, Math.sin(t * 6 + cc.x * 3)) * 0.6 : 0;
      if (cc === ALARM_CELL && t > T.deeper - 0.2 && t < T.making) e = 0.5 + 0.4 * Math.sin(t * 9);
      if (leak && Math.abs(cc.x - capCell.x) < 0.5 && cc.r >= 1 && !cc.zl) e = Math.max(0, Math.sin(t * 7 + cc.x * 5)) * 0.7; cc.nm.emissiveIntensity = e; });
    const sk = t < T.making + 0.4 ? smooth(span(t, T.deeper - 0.2, T.deeper + 0.4)) * (1 - smooth(span(t, T.making, T.making + 0.4))) : 0;
    sigs.forEach((g, i) => { const u = ((t - T.deeper) * 0.45 + g.userData.o) % 1; g.visible = sk > 0.01; g.scale.setScalar(Math.max(0.001, sk));
      g.position.copy(V(ALARM_CELL.x, ALARM_CELL.y, 0.3).lerp(MEL.clone().add(V(0.05 * Math.sin(i * 2), 0.12, 0.2)), ease(u))); g.position.x += 0.06 * Math.sin(u * 8 + i * 2); g.rotation.set(t * 2 + i, t * 1.5, 0); });
    melM.emissiveIntensity = (t > T.alarm2 - 0.4 && t < T.making + 0.8) ? 0.25 + 0.2 * Math.sin(t * 9) : 0;
    BM.forEach((b, i) => { const app = smooth(span(t, T.making - 0.4 + b.o * 1.6, T.making + 0.1 + b.o * 1.6)); const mat2 = smooth(span(t, T.making + 0.2 + b.o * 1.6, T.making + 1.6 + b.o * 1.6));
      o3.position.copy(MEL).add(b.p).add(V(0.008 * Math.sin(t * 2 + i), 0.006 * Math.cos(t * 1.7 + i), 0)); o3.rotation.set(b.r, b.r * 2, 0); const s = 0.024 * app; o3.scale.set(s * 1.5, s, s); o3.updateMatrix(); bodyMS.setMatrixAt(i, o3.matrix);
      bodyMS.setColorAt(i, tmpC.copy(pale).lerp(dark, mat2)); });
    bodyMS.instanceMatrix.needsUpdate = true; bodyMS.instanceColor.needsUpdate = true; bodyMS.visible = t > T.making - 0.5;
    for (let i = 0; i < NTR; i++) { const d = DEND[i % DEND.length]; const s0 = T.pass - 0.3 + (i / NTR) * 2.6; const k = span(t, s0, s0 + 1.1); const tg = capTargets[i % capTargets.length];
      if (k <= 0 || t > T.gathers + 0.6) o3.scale.setScalar(0); else { if (k < 1) d.curve.getPointAt(ease(k), tv); else tv.copy(d.tip).lerp(V(tg.x, tg.y + 0.08, tg.z + 0.2), smooth(span(t, s0 + 1.1, s0 + 1.7)));
        o3.position.copy(tv).add(V(0, 0, 0.03)); o3.scale.set(0.024, 0.016, 0.016); o3.rotation.set(0, 0, i); }
      o3.updateMatrix(); trMS.setMatrixAt(i, o3.matrix); }
    trMS.instanceMatrix.needsUpdate = true; trMS.visible = t > T.pass - 0.4 && t < T.gathers + 0.7;
    const capK = smooth(span(t, T.inside - 0.2, T.gathers + 0.6)); let n = 0;
    capTargets.forEach((tg, j) => { for (let k = 0; k < NCAP; k++) { const a = Math.PI * (0.08 + 0.84 * (k % 8) / 7), row = Math.floor(k / 8); const kk = smooth(span(capK * 1.3 - j * 0.015 - k * 0.012, 0, 0.3));
      const hole = leak && (k === 3 || k === 12); const rx = tg.R.w * 0.22 + 0.025, ry = tg.R.h * (tg.R.granular ? 0.15 : 0.21) + 0.02;
      o3.position.set(tg.x + Math.cos(a) * rx * (1 - row * 0.25), tg.y + Math.sin(a) * ry * (1 - row * 0.2) + 0.015, tg.z + 0.2 + row * 0.03); o3.rotation.set(0, 0, a); const s = hole ? 0 : 0.017 * kk; o3.scale.set(s * 1.4, s, s); o3.updateMatrix(); capMS.setMatrixAt(n++, o3.matrix); } });
    capMS.instanceMatrix.needsUpdate = true; capMS.visible = capK > 0.01;
  }
  // ---------------- DNA ----------------
  if (W === 'dna') {
    const snap = smooth(span(t, T.dna - 0.12, T.dna + 0.25));
    const A0 = RUNGS[DI], A1 = RUNGS[DI + 1]; const mid = A0.mid.clone().lerp(A1.mid, 0.5);
    placeRung(A0.a, A0.mid.clone().lerp(mid, 0.55 * snap)); placeRung(A1.a, A1.mid.clone().lerp(mid, 0.55 * snap));
    placeRung(A0.b, A0.mid.clone().lerp(A0.p2, 0.3 * snap)); placeRung(A1.b, A1.mid.clone().lerp(A1.p2, 0.3 * snap));
    const glow = snap * (0.5 + 0.3 * Math.sin(t * 8)); A0.a.m.material.emissiveIntensity = glow; A1.a.m.material.emissiveIntensity = glow;
    flashM.opacity = Math.max(0, 1 - Math.abs(t - T.dna) / 0.35) * 0.85; flash.visible = flashM.opacity > 0.01; flash.scale.setScalar(0.6 + 1.2 * span(t, T.dna - 0.2, T.dna + 0.35));
    const du = span(t, T.damages - 0.15, T.dna); dnaUV.visible = du > 0 && du < 1; dnaUV.position.copy(DMG).add(V(0.15, lerp(3.4, 0.2, du) + 2.4, 0.3)); dnaUV.rotation.z = 0.08;
    const pk = ease(span(t, T.guard - 0.2, T.spots)); p53.visible = t > T.guard - 0.4; p53.position.copy(V(-3.2, -1.8, 0.6).lerp(DMG.clone().add(V(-0.05, -0.38, 0.35)), pk)); p53.rotation.set(t * 0.5 * (1 - pk) + 0.3, t * 0.4 * (1 - pk) + 0.5, 0.2);
    p53.scale.setScalar(1 + 0.05 * Math.sin(t * 6) * span(t, T.spots, T.spots + 0.3));
    const rk = smooth(span(t, T.alarm - 0.9, T.alarm - 0.3));
    rings.forEach((r, i) => { const u = (t * 0.8 + i / 3) % 1; r.visible = rk > 0.01; r.position.copy(DMG).add(V(0, -0.2, 0.4)); r.scale.setScalar(0.5 + u * 3.5); r.material.opacity = rk * 0.7 * (1 - u); });
    dnaSigs.forEach((g, i) => { const u = ((t - T.alarm + 0.6) * 0.5 + g.userData.o) % 1; g.visible = rk > 0.01; g.position.copy(DMG).add(V(0, -0.2, 0.4)).addScaledVector(g.userData.d, u * 3.5); g.rotation.set(t * 2 + i, t, 0); g.scale.setScalar(Math.max(0.001, rk)); });
  }
  // ---------------- calendar ----------------
  const ck = W === 'beach' && t > T.takes - 0.4 && t < T.but ? smooth(span(t, T.takes - 0.2, T.takes + 0.15)) * (1 - smooth(span(t, T.but - 0.5, T.but - 0.2))) : 0;
  calEl.style.opacity = ck; if (ck > 0) { const f = span(t, T.takes + 0.1, T.days + 0.5) * 2; const d = Math.min(2, Math.floor(f)); const ph = f - Math.floor(f); cd.textContent = String(d + 1); cf.style.opacity = 0;
    cd.style.transform = `scale(${d < 2 || ph < 1 ? 0.75 + 0.25 * easeOut(Math.min(1, ph * 4)) : 1})`; }
  // ---------------- camera / post ----------------
  const cs = cam(t); camera.updateMatrixWorld();
  if (W === 'beach') aimShadow([0, 0, 0], 2.6); else if (W === 'skin') aimShadow([S0.x, S0.y - 0.8, 0], 3); else aimShadow([N0.x, N0.y, 0], 3.2);
  const inW = W !== 'beach'; setFocus(cs.dist, inW ? 0.0012 : 0.0008); setVignette(inW ? 0.5 : 0.18); if (post.bloom) post.bloom.enabled = true;
  const vis = (a, b, f = 0.25) => span(t, a, a + f) * (1 - span(t, b - f, b));
  showLabel('uv', SHOULDER.clone().add(V(0.12, 0.75, 0.0)), [240, -220], vis(T.ultra, T.gets - 0.2));
  showLabel('nuc', S0.clone().add(V(ALARM_CELL.x, ALARM_CELL.y, 0.2)), [200, -380], vis(T.gets, T.damages - 0.25));
  showLabel('dna', N0.clone().add(DMG).add(V(0, 0.1, 0)), [220, -360], vis(T.dna, T.guard - 0.1));
  showLabel('p53', p53.position.clone().add(N0), [-200, 320], vis(T.p53 - 0.2, T.alarm - 0.4));
  showLabel('alarm', N0.clone().add(DMG).add(V(0, 0.4, 0.4)), [180, -380], vis(T.alarm - 0.2, T.deeper - 0.2));
  showLabel('mel', S0.clone().add(MEL), [-200, 330], vis(T.melanocytes - 0.2, T.making - 0.1));
  showLabel('melanin', S0.clone().add(MEL).add(V(0.08, 0.02, 0.1)), [220, 330], vis(T.making + 0.4, T.pass + 1.2));
  showLabel('umb', S0.clone().add(V(capCell.x, capCell.y + 0.12, 0.24)), [0, -360], vis(T.umb - 0.2, T.takes - 0.4));
  showLabel('weak', S0.clone().add(V(capCell.x, capCell.y + 0.12, 0.24)), [0, -360], vis(T.leaky - 0.2, T.so - 0.2));
  showLabel('nosafe', hat.position.clone().add(V(0, 0.12, 0)), [60, -330], vis(T.cancer - 0.2, T.end + 1));
};
run(update);
