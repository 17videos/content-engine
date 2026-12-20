// Physics / clipping check for world scenes (used by quality control: `node render.mjs <tl> <out.json> --physics`).
// Each solid mesh is treated as its own box (its geometry's bounding box, in the mesh's local space, so rotation is respected).
// We sample vertices of "mover" groups and report any that sit inside a solid of another group, or below the ground,
// plus frames where the camera is inside a solid.
import * as THREE from 'three';

const big = (m) => { m.geometry.computeBoundingSphere(); const s = new THREE.Vector3().setFromMatrixScale(m.matrixWorld); return m.geometry.boundingSphere.radius * Math.max(s.x, s.y, s.z) > 60; };   // sky dome, ground planes
const meshesOf = (objs) => { const out = []; for (const o of objs) o.traverse(m => { if (m.isMesh && !m.userData.noPhysics && !big(m)) out.push(m); }); return out; };
const shown = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
const ghost = (m) => m.material && m.material.transparent && m.material.opacity < 0.5;

export function installPhysicsCheck({ update, duration, camera, scene, groups, pairs, ground = [], tol = 0.02, camSolids = null }) {
  // groups: { name: [Object3D...] }   pairs: [[moverGroup, solidGroup], ...]   ground: [groupNames that must stay above y=0]
  window.physicsCheck = (rate = 10) => {
    const G = {}; for (const [k, v] of Object.entries(groups)) G[k] = meshesOf(typeof v === 'function' ? v() : v);
    const boxCache = new Map();
    const lbox = (m) => { if (!boxCache.has(m)) { m.geometry.computeBoundingBox(); boxCache.set(m, m.geometry.boundingBox.clone()); } return boxCache.get(m); };
    const inv = new THREE.Matrix4(), p = new THREE.Vector3();
    const depthIn = (m, wp) => {   // >0 = how far inside the mesh's box (world-ish units, ignores scale skew)
      inv.copy(m.matrixWorld).invert(); p.copy(wp).applyMatrix4(inv); const b = lbox(m);
      const s = new THREE.Vector3().setFromMatrixScale(m.matrixWorld);
      const d = Math.min((p.x - b.min.x) * s.x, (b.max.x - p.x) * s.x, (p.y - b.min.y) * s.y, (b.max.y - p.y) * s.y, (p.z - b.min.z) * s.z, (b.max.z - p.z) * s.z);
      return d; };
    const samples = (m) => { const a = m.geometry.attributes.position, n = a.count, step = Math.max(1, Math.floor(n / 120)), out = [];
      for (let i = 0; i < n; i += step) out.push(new THREE.Vector3(a.getX(i), a.getY(i), a.getZ(i)).applyMatrix4(m.matrixWorld));
      return out; };
    const raw = [];
    for (let t = 0; t < duration; t += 1 / rate) {
      update(t); scene.updateMatrixWorld(true);
      const vis = {}; for (const [k, ms] of Object.entries(G)) vis[k] = ms.filter(m => shown(m));
      const pts = new Map(); const ptsOf = (m) => { if (!pts.has(m)) pts.set(m, samples(m)); return pts.get(m); };
      for (const [a, b] of pairs) {
        for (const ma of vis[a]) { let best = 0, hit = null;
          for (const mb of vis[b]) { if (ma === mb || ghost(mb)) continue;
            for (const q of ptsOf(ma)) { const d = depthIn(mb, q); if (d > tol && d > best) { best = d; hit = mb; } } }
          if (hit) raw.push({ t: +t.toFixed(2), kind: `${a} inside ${b}`, who: ma.name || ma.parent?.name || ma.geometry.type, into: hit.name || hit.parent?.name || hit.geometry.type, depth: +best.toFixed(3), at: hit.getWorldPosition(new THREE.Vector3()).toArray().map(v => +v.toFixed(2)) }); } }
      for (const g of ground) for (const m of vis[g]) { let low = 0; for (const q of ptsOf(m)) low = Math.min(low, q.y); if (low < -tol) raw.push({ t: +t.toFixed(2), kind: `${g} below ground`, who: m.name || m.geometry.type, depth: +(-low).toFixed(3) }); }
      camera.updateMatrixWorld();
      for (const g of (camSolids || Object.keys(G))) for (const m of vis[g] || []) { if (ghost(m)) continue; const d = depthIn(m, camera.position); if (d > -0.03) raw.push({ t: +t.toFixed(2), kind: `camera inside/too close to ${g}`, who: m.name || m.geometry.type, depth: +d.toFixed(3), cam: camera.position.toArray().map(v => +v.toFixed(2)), at: m.getWorldPosition(new THREE.Vector3()).toArray().map(v => +v.toFixed(2)) }); }
    }
    // merge consecutive samples of the same problem into time ranges
    const merged = []; const key = r => r.kind + '|' + r.who + '|' + (r.into || '');
    for (const r of raw) { const last = merged.findLast(m => key(m) === key(r));
      if (last && r.t - last.t1 <= 1.5 / rate) { last.t1 = r.t; last.depth = Math.max(last.depth, r.depth); } else merged.push({ ...r, t0: r.t, t1: r.t }); }
    return merged.map(({ t, ...m }) => m).sort((a, b) => a.t0 - b.t0);
  };
}
