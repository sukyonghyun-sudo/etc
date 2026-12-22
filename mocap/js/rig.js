// Humanoid rig: T-pose, facing +Z, left = +X, every bone's rest world rotation is identity.
import * as THREE from 'three';

export const FINGERS = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];
const v = (x, y, z) => new THREE.Vector3(x, y, z);

// Default body proportions in metres (about 1.70 m tall).
export const DEFAULT_LEN = { hipW: .1, torso: .5, shW: .17, upArm: .28, foreArm: .25, hand: .09, thigh: .42, shin: .41, foot: .24, ear: .2 };

export function heightOf(L) { return .08 + L.shin + L.thigh + L.torso + L.ear + .13; }

export function buildRig(L = DEFAULT_LEN) {
  const bones = [], index = {};
  const add = (name, parent, off, end = false) => {
    index[name] = bones.length;
    bones.push({ name, parent: parent ? index[parent] : -1, off, end });
  };
  const T = L.torso;
  add('Hips', null, v(0, 0, 0));
  add('Spine', 'Hips', v(0, T * .2, 0));
  add('Spine1', 'Spine', v(0, T * .25, 0));
  add('Spine2', 'Spine1', v(0, T * .25, 0));
  add('Neck', 'Spine2', v(0, T * .36, 0));
  add('Head', 'Neck', v(0, Math.max(.05, L.ear - T * .06 - .06), .015));
  add('HeadTop_End', 'Head', v(0, .19, 0), true);
  const ah = L.foot * .32;                         // ankle height
  for (const [S, s] of [['Left', 1], ['Right', -1]]) {
    const cl = L.shW * .28;
    add(S + 'Shoulder', 'Spine2', v(s * cl, T * .3, 0));
    add(S + 'Arm', S + 'Shoulder', v(s * (L.shW - cl), 0, 0));
    add(S + 'ForeArm', S + 'Arm', v(s * L.upArm, 0, 0));
    add(S + 'Hand', S + 'ForeArm', v(s * L.foreArm, 0, 0));
    const h = L.hand;
    const base = { Thumb: [.28, -.1, .32], Index: [1, 0, .3], Middle: [1.03, 0, .06], Ring: [.98, 0, -.17], Pinky: [.88, 0, -.38] };
    const seg = { Thumb: [.44, .36, .3], Index: [.46, .28, .24], Middle: [.5, .32, .25], Ring: [.46, .3, .24], Pinky: [.36, .22, .21] };
    for (const F of FINGERS) {
      const d = F === 'Thumb' ? v(s * .7, -.2, .68).normalize() : v(s, 0, 0);
      add(`${S}Hand${F}1`, S + 'Hand', v(s * base[F][0] * h, base[F][1] * h, base[F][2] * h));
      for (let k = 0; k < 3; k++) add(`${S}Hand${F}${k + 2}`, `${S}Hand${F}${k + 1}`, d.clone().multiplyScalar(seg[F][k] * h), k === 2);
    }
    add(S + 'UpLeg', 'Hips', v(s * L.hipW, 0, 0));
    add(S + 'Leg', S + 'UpLeg', v(0, -L.thigh, 0));
    add(S + 'Foot', S + 'Leg', v(0, -L.shin, 0));
    add(S + 'ToeBase', S + 'Foot', v(0, -ah * .75, L.foot * .48));
    add(S + 'Toe_End', S + 'ToeBase', v(0, -ah * .1, L.foot * .24), true);
  }
  const rest = [];
  bones.forEach((b, i) => { rest[i] = b.off.clone(); if (b.parent >= 0) rest[i].add(rest[b.parent]); });
  const hipH = L.thigh + L.shin + ah;
  return { bones, index, rest, L, ankleH: ah, hipH };
}

// Forward kinematics for one frame. Writes world quaternions/positions into out arrays.
export function fk(rig, q, root, f, outP, outQ) {
  const B = rig.bones.length;
  for (let b = 0; b < B; b++) {
    const o = (f * B + b) * 4, p = rig.bones[b].parent;
    outQ[b].set(q[o], q[o + 1], q[o + 2], q[o + 3]);
    if (p < 0) outP[b].set(root[f * 3], root[f * 3 + 1], root[f * 3 + 2]);
    else {
      outQ[b].premultiply(outQ[p]);
      outP[b].copy(rig.bones[b].off).applyQuaternion(outQ[p]).add(outP[p]);
    }
  }
}
export const fkBuffers = rig => [rig.bones.map(() => new THREE.Vector3()), rig.bones.map(() => new THREE.Quaternion())];
