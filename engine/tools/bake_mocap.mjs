// Bake Quaternius UAL clips into compact joint data for the toy rig (retargeted by direction + hinge, so proportions don't matter).
// usage: node tools/bake_mocap.mjs UAL1_Standard.glb UAL2_Standard.glb renderer/assets/mocap.json
// (the .glb files are in the free Universal Animation Library 1 and 2 "Standard" zips from quaternius.itch.io)
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import fs from 'fs';
const [f1, f2, out] = process.argv.slice(2);
const WANT = {
  1: ['Idle_Loop', 'Idle_Talking_Loop', 'Walk_Loop', 'Walk_Formal_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop', 'Crouch_Fwd_Loop', 'Crouch_Idle_Loop', 'Dance_Loop', 'Death01',
      'Hit_Chest', 'Hit_Head', 'Interact', 'PickUp_Table', 'Push_Loop', 'Sitting_Enter', 'Sitting_Idle_Loop', 'Sitting_Talking_Loop', 'Sitting_Exit', 'Driving_Loop',
      'Fixing_Kneeling', 'Punch_Cross', 'Swim_Fwd_Loop', 'Jump_Start', 'Jump_Loop', 'Jump_Land', 'Roll'],
  2: ['Idle_FoldArms_Loop', 'Idle_No_Loop', 'Yes', 'Idle_TalkingPhone_Loop', 'Consume', 'OverhandThrow', 'Walk_Carry_Loop', 'Hit_Knockback', 'Chest_Open',
      'Farm_PlantSeed', 'Farm_Watering', 'TreeChopping_Loop', 'ClimbUp_1m', 'Zombie_Walk_Fwd_Loop', 'LayToIdle'],
};
const FPS = 30, HIP_H = 0.8;
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
function load(f) { const b = fs.readFileSync(f); return new Promise((res, rej) => new GLTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', res, rej)); }
const r4 = x => Math.round(x * 10000) / 10000;

async function bakeFile(file, names, clips) {
  const g = await load(file), scene = g.scene;
  const B = {}; scene.traverse(o => { if (o.isBone) B[o.name] = o; });
  scene.updateMatrixWorld(true);
  const wq = n => B[n].getWorldQuaternion(Q()), wp = n => B[n].getWorldPosition(V());
  const rest = {}; for (const n of Object.keys(B)) rest[n] = { q: wq(n), p: wp(n) };
  const S = HIP_H / rest.pelvis.p.y;
  const mixer = new THREE.AnimationMixer(scene);
  const limbs = { L: ['upperarm_l', 'lowerarm_l', 'hand_l'], R: ['upperarm_r', 'lowerarm_r', 'hand_r'] };
  const legs = { L: ['thigh_l', 'calf_l', 'foot_l', 'ball_l'], R: ['thigh_r', 'calf_r', 'foot_r', 'ball_r'] };
  const frames = (name) => {
    const clip = g.animations.find(a => a.name === name); if (!clip) throw new Error('missing ' + name);
    mixer.stopAllAction(); const act = mixer.clipAction(clip); act.reset().play();
    const n = Math.max(2, Math.round(clip.duration * FPS) + 1), out = [];
    for (let i = 0; i < n; i++) { mixer.setTime(Math.min(i / FPS, clip.duration)); scene.updateMatrixWorld(true); out.push(i); }
    return { clip, n };
  };
  // 1) hinge axes in bone-local space, averaged over well-bent frames of every clip
  const hingeAcc = { lowerarm_l: V(), lowerarm_r: V(), calf_l: V(), calf_r: V() };
  for (const name of names) {
    const clip = g.animations.find(a => a.name === name);
    mixer.stopAllAction(); mixer.clipAction(clip).reset().play();
    for (let t = 0; t <= clip.duration; t += 0.1) {
      mixer.setTime(t); scene.updateMatrixWorld(true);
      for (const [a, b, c, knee] of [[...limbs.L, 0], [...limbs.R, 0], [...legs.L.slice(0, 3), 1], [...legs.R.slice(0, 3), 1]]) {
        const u = wp(b).sub(wp(a)).normalize(), f = wp(c).sub(wp(b)).normalize(), Y = u.clone().negate();
        const x = knee ? f.clone().cross(Y) : Y.clone().cross(f);
        if (x.length() < 0.5) continue;
        hingeAcc[b].add(x.normalize().applyQuaternion(wq(b).invert()));
      }
    }
  }
  const hinge = {}; for (const k in hingeAcc) hinge[k] = hingeAcc[k].normalize();
  // 2) per-frame joint data
  const basis = (Y, Xh) => { const X = Xh.clone().addScaledVector(Y, -Xh.dot(Y)).normalize(); const Z = X.clone().cross(Y); return { X, Y, Z, q: Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)) }; };
  const limb = (a, b, c, knee, frameQ) => {                 // frameQ: world rotation of the parent pivot
    const inv = frameQ.clone().invert();
    const u = wp(b).sub(wp(a)).normalize().applyQuaternion(inv), f = wp(c).sub(wp(b)).normalize().applyQuaternion(inv);
    const Xh = hinge[b].clone().applyQuaternion(wq(b)).applyQuaternion(inv);
    const bs = basis(u.clone().negate(), Xh);
    const ang = Math.atan2(-f.dot(bs.Z), -f.dot(bs.Y));
    return { q: bs.q, ang, bs };
  };
  const alpha = v => Math.atan2(v.y, v.z);
  // ankle rest angle (foot vector in the shin frame at rest)
  const restAnkle = {};
  for (const s of ['L', 'R']) {
    const [th, ca, fo, ba] = legs[s];
    const u = rest[ca].p.clone().sub(rest[th].p).normalize(), f = rest[fo].p.clone().sub(rest[ca].p).normalize();
    const bs = basis(u.clone().negate(), hinge[ca].clone().applyQuaternion(rest[ca].q));
    const ang = Math.atan2(-f.dot(bs.Z), -f.dot(bs.Y));
    const shinQ = bs.q.clone().multiply(Q().setFromAxisAngle(new THREE.Vector3(1, 0, 0), ang));
    restAnkle[s] = alpha(rest[ba].p.clone().sub(rest[fo].p).applyQuaternion(shinQ.invert()));
  }
  const torso = (P) => { const Y = P('neck_01').sub(P('pelvis')).normalize(); const Xh = P('upperarm_l').sub(P('upperarm_r')); return basis(Y, Xh).q; };
  const T0inv = torso(n => rest[n].p.clone()).invert();
  const pitchOf = q => { const v = new THREE.Vector3(0, 0, 1).applyQuaternion(q); return Math.atan2(-v.y, v.z); };
  const CAL = { u: Q(), h: Q() };
  { const cl = g.animations.find(a => a.name === 'Idle_Loop') || g.animations.find(a => a.name === 'Idle_FoldArms_Loop'); let pu = 0, ph = 0, k = 0;
    mixer.stopAllAction(); mixer.clipAction(cl).reset().play();
    for (let t = 0; t < cl.duration; t += 0.1) { mixer.setTime(t); scene.updateMatrixWorld(true); pu += pitchOf(torso(wp).multiply(T0inv)); ph += pitchOf(wq('Head').multiply(rest.Head.q.clone().invert())); k++; }
    CAL.u.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -pu / k); CAL.h.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -ph / k);
    process.stderr.write(`calibration: torso ${(pu / k * 57.3).toFixed(1)} deg, head ${(ph / k * 57.3).toFixed(1)} deg\n`); }
  for (const name of names) {
    const clip = g.animations.find(a => a.name === name);
    mixer.stopAllAction(); mixer.clipAction(clip).reset().play();
    const n = Math.max(2, Math.round(clip.duration * FPS) + 1), data = [];
    for (let i = 0; i < n; i++) {
      mixer.setTime(Math.min(i / FPS, clip.duration - 1e-4)); scene.updateMatrixWorld(true);
      const D = nm => wq(nm).multiply(rest[nm].q.clone().invert());
      const Dsp = CAL.u.clone().multiply(torso(wp).multiply(T0inv));
      const Dh = Dsp.clone().invert().multiply(CAL.h.clone().multiply(D('Head')));
      const pel = wp('pelvis').sub(rest.pelvis.p).multiplyScalar(S);
      const row = [pel.x, pel.y, pel.z, ...Dsp.toArray(), ...Dh.toArray()];
      for (const s of ['L', 'R']) { const r = limb(...limbs[s], 0, Dsp); row.push(...r.q.toArray(), r.ang); }
      for (const s of ['L', 'R']) {
        const [th, ca, fo, ba] = legs[s];
        const r = limb(th, ca, fo, 1, Q());
        const shinQ = r.q.clone().multiply(Q().setFromAxisAngle(new THREE.Vector3(1, 0, 0), r.ang));
        const an = restAnkle[s] - alpha(wp(ba).sub(wp(fo)).applyQuaternion(shinQ.invert()));
        row.push(...r.q.toArray(), r.ang, an);
      }
      data.push(row.map(r4));
    }
    clips[name] = { fps: FPS, n, d: data };
    process.stderr.write(`${name} ${n}f  `);
  }
}
const clips = {};
await bakeFile(f1, WANT[1], clips); await bakeFile(f2, WANT[2], clips);
fs.writeFileSync(out, JSON.stringify({ src: 'Quaternius Universal Animation Library 1+2 (CC0)', layout: 'root3 upper4 head4 [shL4 elL1] [shR4 elR1] [hipL4 kneeL1 ankL1] [hipR4 kneeR1 ankR1]', clips }));
console.log('\nwrote', out, (fs.statSync(out).size / 1e6).toFixed(2), 'MB');
