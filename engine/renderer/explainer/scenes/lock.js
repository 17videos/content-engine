// "How a key opens a lock": a pin tumbler lock in a see-through housing.
import * as THREE from 'three';
import { TL, floor, scene, camera, M, outline, label, showLabel, run, cue, span, ease, easeOut, smooth, lerp, lerpV, ACCENT } from '../base.js';

const R = 0.55, L = 2.6, X0 = -L / 2, X1 = L / 2;          // plug radius / length (lock axis = x)
const CH = [-0.9, -0.48, -0.06, 0.36, 0.78];                 // pin chamber positions
const KEYPIN = [0.42, 0.55, 0.36, 0.60, 0.47];               // key-pin lengths (different for each chamber)
const DRIVER = 0.42, TOP = 1.55, REST = -0.1, PR = 0.085;    // driver length, chamber top, resting key-pin bottom, pin radius
const LIFT = KEYPIN.map(l => R - l);                         // correct key: every key-pin top lands exactly on the shear line (y = R)

floor.visible = false;   // floating object on a clean backdrop: no cast-shadow clutter
const lock = new THREE.Group(); lock.position.y = 1.15; lock.scale.setScalar(0.8); scene.add(lock);
const turn = new THREE.Group(); lock.add(turn);              // plug + key pins + key rotate together

// housing: a sleeve with a tower for the pins, see-through glass with a thin outline
{
  const s = new THREE.Shape(), w = 0.33, cy = Math.sqrt(0.84 * 0.84 - w * w);
  s.moveTo(w, cy); s.lineTo(w, TOP - 0.1); s.quadraticCurveTo(w, TOP, w - 0.1, TOP); s.lineTo(-w + 0.1, TOP); s.quadraticCurveTo(-w, TOP, -w, TOP - 0.1);
  s.lineTo(-w, cy); s.absarc(0, 0, 0.84, Math.atan2(cy, -w), Math.atan2(cy, w) + 2 * Math.PI, false);
  const hole = new THREE.Path(); hole.absarc(0, 0, R + 0.01, 0, Math.PI * 2, true); s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 48 });
  g.rotateY(Math.PI / 2); g.translate(X0, 0, 0);
  const m = new THREE.Mesh(g, M.glass('#d5e0ec', 0.20)); m.renderOrder = 2; lock.add(m); outline(m, '#7f8da0', 0.45);
}
// plug (the part that turns): warm brass glass, with the keyway slot on its face
const plug = new THREE.Mesh(new THREE.CylinderGeometry(R, R, L, 64, 1), M.glass('#e2c27c', 0.30));
plug.rotation.z = Math.PI / 2; plug.renderOrder = 1; turn.add(plug); outline(plug, '#b48a3a', 0.55);
const slot = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.5, 0.12), M.solid('#3a3f48', 0.6, 0));
slot.position.set(X1 + 0.006, -0.13, 0); turn.add(slot);
// chambers: faint tubes the pins slide in
for (const x of CH) {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(PR + 0.02, PR + 0.02, TOP - 0.05, 24, 1, true), M.glass('#9fb0c4', 0.16));
  c.position.set(x, (TOP + 0.05) / 2, 0); lock.add(c);
}

// pins: key pins (brass, pointed, ride on the key) and driver pins (steel), pushed down by springs
const keyPins = [], drivers = [], springs = [], splits = [];
const pinMat = M.solid('#c8973a', 0.35, 0.55), steel = M.solid('#aeb8c4', 0.3, 0.6), springMat = M.solid('#8d98a6', 0.4, 0.5);
const helix = (() => {   // unit-height spring, scaled to the gap above each driver pin
  const pts = []; for (let i = 0; i <= 240; i++) { const a = i / 240 * Math.PI * 2 * 9; pts.push(new THREE.Vector3(Math.cos(a) * 0.065, i / 240, Math.sin(a) * 0.065)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.012, 6, false);
})();
CH.forEach((x, i) => {
  const kp = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(PR, PR, KEYPIN[i] - 0.08, 32), pinMat); body.position.y = 0.08 + (KEYPIN[i] - 0.08) / 2;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(PR, 0.08, 32), pinMat); tip.rotation.x = Math.PI; tip.position.y = 0.04;
  kp.add(body, tip); kp.position.x = x; turn.add(kp); keyPins.push(kp);
  const dp = new THREE.Mesh(new THREE.CylinderGeometry(PR, PR, DRIVER, 32), steel); dp.position.x = x; lock.add(dp); drivers.push(dp);
  const sp = new THREE.Mesh(helix, springMat); sp.position.x = x; lock.add(sp); springs.push(sp);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(PR + 0.035, 0.018, 12, 48), M.glow()); ring.rotation.x = Math.PI / 2; ring.position.x = x; lock.add(ring); splits.push(ring);
});
// the shear line: where plug meets housing; glows when every split sits on it
const shear = new THREE.Mesh(new THREE.BoxGeometry(L + 0.1, 0.012, 0.55), M.glow()); shear.position.y = R; lock.add(shear);

// the key: blade cut so each valley lifts its pin exactly to the shear line, plus a round bow
const BOT = -0.38, TIP = -1.15;
const prof = (() => {   // blade top height along the blade (u = x when fully inserted)
  const P = [[TIP, -0.24], [CH[0] - 0.16, LIFT[0]]];
  CH.forEach((c, i) => { P.push([c, LIFT[i]]); if (i < CH.length - 1) P.push([(c + CH[i + 1]) / 2, Math.max(LIFT[i], LIFT[i + 1]) + 0.12]); });
  P.push([CH[4] + 0.18, LIFT[4] + 0.1], [X1 + 0.05, 0.12]);
  return P;
})();
const bladeTop = (u) => { if (u < prof[0][0] || u > prof[prof.length - 1][0]) return -Infinity;
  for (let i = 1; i < prof.length; i++) if (u <= prof[i][0]) { const [a, ya] = prof[i - 1], [b, yb] = prof[i]; return lerp(ya, yb, (u - a) / (b - a)); } return -Infinity; };
const key = new THREE.Group(); turn.add(key);
{
  const s = new THREE.Shape(); s.moveTo(TIP, BOT); s.lineTo(X1 + 0.3, BOT); s.lineTo(X1 + 0.3, 0.12);
  for (let i = prof.length - 1; i >= 0; i--) s.lineTo(prof[i][0], prof[i][1]);
  s.lineTo(TIP, BOT);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }); g.translate(0, 0, -0.045);
  const nickel = M.solid('#cfd5dc', 0.28, 0.75);
  const blade = new THREE.Mesh(g, nickel); blade.castShadow = true; key.add(blade);
  const bs = new THREE.Shape(); bs.absarc(0, 0, 0.5, 0, Math.PI * 2); const h = new THREE.Path(); h.absarc(0.12, 0, 0.16, 0, Math.PI * 2, true); bs.holes.push(h);
  const bg = new THREE.ExtrudeGeometry(bs, { depth: 0.11, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 48 }); bg.translate(0, 0, -0.055);
  const bow = new THREE.Mesh(bg, nickel); bow.position.set(X1 + 0.72, -0.13, 0); bow.castShadow = true; key.add(bow);
}
lock.traverse(o => { if (o.isMesh && !o.material.transparent) o.castShadow = true; });

label('pins', 'Pin stacks'); label('split', 'Each pin is cut in two'); label('shear', 'The line'); label('turn', 'Cylinder turns');

// ---------- timing (from the narration) ----------
const tPins = cue('pins', 0, 1.85), tCut = cue('cut', 0, 2.93), tKey = cue('key', 0, 4.23), tExact = cue('exact', 0, 5.82),
      tCyl = cue('cylinder', 0, 7.64), tEnd = TL.duration;
const wp = (obj, y) => { const v = new THREE.Vector3(obj.position.x, y, 0); lock.localToWorld(v); return v.toArray(); };

run((t) => {
  // key slides in (from off-screen right), then the plug + key turn a quarter
  const ins = ease(span(t, tKey - 0.75, tExact - 0.15));
  key.position.x = lerp(5.5, 0, ins); key.visible = t > tKey - 0.8;
  turn.rotation.x = -Math.PI / 2 * ease(span(t, tCyl - 0.1, tCyl + 1.0));
  // "cut in two": the splits open a little and glow, then close
  const gap = 0.07 * smooth(span(t, tCut - 0.1, tCut + 0.25)) * (1 - smooth(span(t, tKey - 0.9, tKey - 0.4)));
  CH.forEach((x, i) => {
    const bottom = Math.max(REST, bladeTop(x - key.position.x));
    keyPins[i].position.y = bottom;
    const split = bottom + KEYPIN[i];
    // before the turn the driver rests on the key pin; once turned, it rests on the plug's outside at the shear line
    const dBot = Math.max(split, R) + gap;
    drivers[i].position.y = dBot + DRIVER / 2;
    springs[i].position.y = dBot + DRIVER; springs[i].scale.y = Math.max(0.05, TOP - (dBot + DRIVER));
    splits[i].position.y = split + gap / 2;
    const glowCut = smooth(span(t, tCut - 0.15, tCut + 0.2)) * (1 - smooth(span(t, tKey - 0.8, tKey - 0.4)));
    const glowLine = smooth(span(t, tExact - 0.1, tExact + 0.3)) * (1 - smooth(span(t, tCyl + 0.2, tCyl + 0.8)));
    splits[i].material.opacity = Math.max(glowCut, glowLine);
    splits[i].visible = splits[i].material.opacity > 0.01;
  });
  shear.material.opacity = 0.6 * smooth(span(t, tExact - 0.1, tExact + 0.35)) * (1 - smooth(span(t, tCyl + 0.4, tCyl + 1.1)));
  shear.visible = shear.material.opacity > 0.01;
  // pins pulse on "pins"
  const pulse = Math.exp(-Math.pow((t - tPins - 0.15) / 0.25, 2));
  keyPins.forEach(k => k.scale.setScalar(1 + 0.12 * pulse)); drivers.forEach(d => d.scale.set(1 + 0.12 * pulse, 1, 1 + 0.12 * pulse));

  // camera: slow push in, then swing toward the keyway for the turn
  const a = ease(span(t, 0, tCyl - 0.4)), b = ease(span(t, tCyl - 0.6, tCyl + 0.9));
  const pos = lerpV(lerpV([1.6, 2.4, 13.2], [1.0, 1.8, 12.6], a), [3.4, 2.2, 13.4], b);
  const look = lerpV(lerpV([0.25, 1.15, 0], [0.45, 1.2, 0], a), [0.6, 1.1, 0], b);
  camera.position.set(...pos); camera.lookAt(...look);
  lock.updateMatrixWorld(true); camera.updateMatrixWorld();

  // labels
  showLabel('pins', wp(drivers[1], drivers[1].position.y + 0.1), [-150, -300], span(t, tPins - 0.1, tPins + 0.25) * (1 - span(t, tCut - 0.3, tCut)));
  showLabel('split', wp(splits[3], splits[3].position.y), [10, -330], span(t, tCut - 0.05, tCut + 0.3) * (1 - span(t, tKey - 0.7, tKey - 0.4)));
  showLabel('shear', wp(shear, R).map((v, i) => i === 0 ? v + 1.05 : v), [-330, 300], span(t, tExact, tExact + 0.3) * (1 - span(t, tCyl - 0.5, tCyl - 0.2)));
  showLabel('turn', [lock.position.x + 1.15, lock.position.y + 0.1, 0], [-40, 360], span(t, tCyl + 0.3, tCyl + 0.6) * (1 - span(t, tEnd - 0.3, tEnd)));
});
