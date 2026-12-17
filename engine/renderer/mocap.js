// Motion-capture style animation for the toy characters, from the Quaternius Universal Animation Library 1+2 (CC0).
// The clips were baked offline (assets/mocap.json) into the toy rig's own joints, so here we only look up frames,
// interpolate, blend and apply. Everything is a pure function of time: safe for parallel frame rendering.
import * as THREE from 'three';
import { pose } from './characters.js';

const DATA = await (await fetch('/renderer/assets/mocap.json')).json();
const CL = DATA.clips;
const dur = (c) => (CL[c].n - 1) / CL[c].fps;

// action -> sequence of [clip, mode] ('once' plays then moves on, 'loop' repeats, 'hold' freezes on the last frame)
const SEQ = {
  idle: [['Idle_Loop', 'loop']], talk: [['Idle_Talking_Loop', 'loop']],
  walk: [['Walk_Loop', 'loop']], walk_formal: [['Walk_Formal_Loop', 'loop']], run: [['Jog_Fwd_Loop', 'loop']], sprint: [['Sprint_Loop', 'loop']],
  sneak: [['Crouch_Fwd_Loop', 'loop']], crouch: [['Crouch_Idle_Loop', 'loop']], dance: [['Dance_Loop', 'loop']],
  fall: [['Death01', 'hold']], knockback: [['Hit_Knockback', 'once'], ['Idle_Loop', 'loop']],
  flinch: [['Hit_Chest', 'once'], ['Idle_Loop', 'loop']], hit: [['Hit_Head', 'once'], ['Idle_Loop', 'loop']],
  interact: [['Interact', 'once'], ['Idle_Loop', 'loop']], pickup: [['PickUp_Table', 'once'], ['Idle_Loop', 'loop']], push: [['Push_Loop', 'loop']],
  sit: [['Sitting_Enter', 'once'], ['Sitting_Idle_Loop', 'loop']], sit_talk: [['Sitting_Enter', 'once'], ['Sitting_Talking_Loop', 'loop']],
  stand_up: [['Sitting_Exit', 'once'], ['Idle_Loop', 'loop']], drive: [['Driving_Loop', 'loop']], kneel: [['Fixing_Kneeling', 'loop']],
  punch: [['Punch_Cross', 'once'], ['Idle_Loop', 'loop']], swim: [['Swim_Fwd_Loop', 'loop']],
  jump: [['Jump_Start', 'once'], ['Jump_Land', 'once'], ['Idle_Loop', 'loop']], roll: [['Roll', 'once'], ['Idle_Loop', 'loop']],
  fold_arms: [['Idle_FoldArms_Loop', 'loop']], shake_head: [['Idle_No_Loop', 'loop']], nod: [['Yes', 'loop']],
  phone: [['Idle_TalkingPhone_Loop', 'loop']], eat: [['Consume', 'loop']], throw: [['OverhandThrow', 'once'], ['Idle_Loop', 'loop']],
  carry: [['Walk_Carry_Loop', 'loop']], open: [['Chest_Open', 'once'], ['Idle_Loop', 'loop']], plant: [['Farm_PlantSeed', 'loop']],
  water: [['Farm_Watering', 'loop']], chop: [['TreeChopping_Loop', 'loop']], climb: [['ClimbUp_1m', 'once'], ['Idle_Loop', 'loop']],
  zombie: [['Zombie_Walk_Fwd_Loop', 'loop']], get_up: [['LayToIdle', 'once'], ['Idle_Loop', 'loop']],
};
export const MOCAP_ACTIONS = Object.keys(SEQ);
export const MOVING = new Set(['walk', 'walk_formal', 'run', 'sprint', 'sneak', 'carry', 'zombie', 'swim']);
export const TALKING = new Set(['talk', 'sit_talk', 'phone']);
// hand-made poses kept for gestures the library doesn't have; their legs/hips come from the idle clip
export const PROCEDURAL = new Set(['shocked', 'cheer', 'sad', 'point', 'wave', 'think', 'shrug', 'bow', 'angry', 'facepalm', 'hold']);

const q4 = (a, i) => new THREE.Quaternion(a[i], a[i + 1], a[i + 2], a[i + 3]);
function unpack(r) {
  return { root: [r[0], r[1], r[2]], upper: q4(r, 3), head: q4(r, 7), sh: [q4(r, 11), q4(r, 16)], el: [r[15], r[20]],
    hip: [q4(r, 21), q4(r, 27)], knee: [r[25], r[31]], ank: [r[26], r[32]] };
}
function frame(clip, t, mode) {
  const C = CL[clip], d = dur(clip);
  let x = mode === 'loop' ? ((t % d) + d) % d : Math.max(0, Math.min(d, t));
  const f = x * C.fps, i = Math.min(C.n - 2, Math.floor(f)), k = f - i;
  const a = C.d[i], b = C.d[i + 1];
  return unpack(a.map((v, j) => v + (b[j] - v) * k));
}
// a pose in rig terms: {root, upper, head, sh[2], el[2], hip[2], knee[2], ank[2]}
export function blend(A, B, k) {
  if (k <= 0) return A; if (k >= 1) return B;
  const L = (x, y) => x + (y - x) * k, S = (x, y) => x.clone().slerp(y, k);
  return { root: A.root.map((v, i) => L(v, B.root[i])), upper: S(A.upper, B.upper), head: S(A.head, B.head),
    sh: [S(A.sh[0], B.sh[0]), S(A.sh[1], B.sh[1])], el: [L(A.el[0], B.el[0]), L(A.el[1], B.el[1])],
    hip: [S(A.hip[0], B.hip[0]), S(A.hip[1], B.hip[1])], knee: [L(A.knee[0], B.knee[0]), L(A.knee[1], B.knee[1])], ank: [L(A.ank[0], B.ank[0]), L(A.ank[1], B.ank[1])] };
}
const E = (x, y, z, o) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, o));
// procedural pose (characters.js) -> rig pose, with legs and hips from the idle clip so the body still breathes and shifts weight
function fromProcedural(p, t) {
  const base = frame('Idle_Loop', t, 'loop');
  return { ...base, root: [base.root[0], base.root[1] + p.bob - p.sitDrop * 0.9, base.root[2]],
    upper: E(p.lean, 0, 0), head: E(p.headX, p.headY, p.headZ), sh: [E(p.Lx, 0, p.Lz, 'ZXY'), E(p.Rx, 0, p.Rz, 'ZXY')], el: [p.Le, p.Re],
    fall: p.fall };
}
// pose for an action t seconds after it started; rate scales clip playback (walk speed matching)
export function actionPose(action, t, phase = 0, rate = 1) {
  const seq = SEQ[action];
  if (!seq) { const p = pose(PROCEDURAL.has(action) ? action : 'idle', t, phase); return { ...fromProcedural(p, t + phase), expr: p.expr }; }
  let tt = t * rate + (seq[0][1] === 'loop' ? phase : 0), prev = null;
  for (let i = 0; i < seq.length; i++) {
    const [c, mode] = seq[i], d = dur(c);
    if (mode !== 'once' || tt < d || i === seq.length - 1) {
      const P = frame(c, tt, mode);
      return prev && tt < 0.15 ? blend(prev, P, tt / 0.15) : P;
    }
    prev = frame(c, d, 'once'); tt -= d;
  }
}
export const clipPose = (clip, t, mode = 'loop') => frame(clip, t, mode);
export const clipDur = dur;
// legs, hips and root from `base`, everything above the waist from `top`
export const combineUpper = (base, top) => ({ ...base, upper: top.upper, head: top.head, sh: top.sh, el: top.el });
// ---- posture-aware sequencing ----
const SIT = new Set(['sit', 'sit_talk', 'drive']);
const UPPER_OK = new Set(['idle', 'talk', 'fold_arms', 'shake_head', 'nod', 'phone', 'eat', 'point', 'wave', 'shrug', 'facepalm', 'think', 'shocked', 'cheer', 'sad', 'angry', 'hold', 'bow', 'flinch', 'hit', 'throw']);
// short gestures: play, then hand back to whatever the character was doing (no frozen poses)
const GESTURE = { shocked: 1.9, cheer: 2.0, point: 1.7, wave: 2.0, shrug: 1.6, facepalm: 2.0, bow: 1.7 };
// held states made by hand: keep a little of the idle motion underneath so they never look frozen
const HELD = new Set(['sad', 'think', 'angry', 'hold']);
const BASE_OK = new Set(['idle', 'talk', 'fold_arms', 'phone', 'eat', 'sad', 'think', 'angry', 'hold', 'sit', 'sit_talk', 'drive', 'crouch', 'nod', 'shake_head']);
export const SITTING = SIT;
export function postureAfter(segs, i) {           // 'stand' | 'sit' | 'ground' after segment i
  let p = 'stand';
  for (let j = 0; j <= i; j++) { const d = segs[j].do; p = SIT.has(d) ? 'sit' : d === 'fall' ? 'ground' : (p === 'sit' && UPPER_OK.has(d)) ? 'sit' : 'stand'; }
  return p;
}
const ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
// full rig pose for segment i at scene time lt. segs: [{do, t0, t1, rate}]
export function segmentPose(segs, i, lt, phase) {
  const g = segs[i], t = lt - g.t0, rate = g.rate || 1;
  const pin = i > 0 ? postureAfter(segs, i - 1) : 'stand';
  // what the character was doing before (for gestures to return to)
  let b = -1; for (let j = i - 1; j >= 0; j--) if (BASE_OK.has(segs[j].do)) { b = j; break; } else if (!GESTURE[segs[j].do]) break;
  const baseAct = b >= 0 ? segs[b].do : 'idle', bt = b >= 0 ? lt - segs[b].t0 : lt;
  const seatLoop = (act, tt) => clipPose(act === 'talk' || act === 'sit_talk' ? 'Sitting_Talking_Loop' : act === 'drive' ? 'Driving_Loop' : 'Sitting_Idle_Loop', tt + phase);
  if (i === 0 && SIT.has(g.do)) return seatLoop(g.do, t);        // scene opens with them already seated
  if (pin === 'sit') {
    if (SIT.has(g.do)) return seatLoop(g.do, t);
    if (UPPER_OK.has(g.do)) {
      const seat = seatLoop(g.do === 'talk' ? 'talk' : baseAct, t);
      let top = actionPose(g.do, t, phase, rate);
      if (GESTURE[g.do]) { const w = ss(t / 0.3) * (1 - ss((t - GESTURE[g.do]) / 0.45)); top = blend(seat, top, w); }
      return combineUpper(seat, top);
    }
    const dx = dur('Sitting_Exit');
    if (t < dx) return clipPose('Sitting_Exit', t, 'once');
    return blend(clipPose('Sitting_Exit', dx, 'once'), actionPose(g.do, t - dx, phase, rate), ss((t - dx) / 0.25));
  }
  if (pin === 'ground' && g.do !== 'fall') {
    const dl = dur('LayToIdle');
    if (t < dl) return clipPose('LayToIdle', t, 'once');
    return blend(clipPose('LayToIdle', dl, 'once'), actionPose(g.do, t - dl, phase, rate), ss((t - dl) / 0.25));
  }
  if (GESTURE[g.do]) {
    const base = actionPose(SIT.has(baseAct) ? 'idle' : baseAct, bt, phase);
    const w = ss(t / 0.3) * (1 - ss((t - GESTURE[g.do]) / 0.45));
    const gp = actionPose(g.do, t, phase, rate);
    return w <= 0 ? base : blend(base, { ...gp, fall: undefined }, w);
  }
  if (HELD.has(g.do)) return blend(actionPose('idle', t, phase), actionPose(g.do, t, phase, rate), 0.88 * ss(t / 0.35));
  return actionPose(g.do, lt - (g.ct0 ?? g.t0), phase, rate);
}
export function applyRig(ch, P) {
  const R = ch.userData.parts;
  R.upper.quaternion.copy(P.upper); R.head.quaternion.copy(P.head);
  for (let i = 0; i < 2; i++) {
    R.arms[i].sh.quaternion.copy(P.sh[i]); R.arms[i].el.rotation.set(P.el[i], 0, 0);
    R.legs[i].quaternion.copy(P.hip[i]); R.knees[i].rotation.set(P.knee[i], 0, 0); R.ankles[i].rotation.set(P.ank[i], 0, 0);
  }
}
