// Plays a captured clip on any humanoid model by matching bone names and transferring world-space rotation.
import * as THREE from 'three';
const Q = THREE.Quaternion, V = THREE.Vector3;
const strip = s => s.toLowerCase().replace(/^.*[:|]/, '').replace(/^mixamorig\d*/, '').replace(/^(bip\d*|valvebiped|def|org|cc_base|character\d*|armature|j_bip|j)[\s_.\-]+/, '');

const BODY = [
  ['Hips', /^(hips?|pelvis|c_?hips)$/], ['Spine', /^(spine|spine_?0?1|spine_?0|waist|c_?spine)$/], ['Spine1', /^(spine_?0?1|spine_?0?2|chest|spine1|torso|c_?chest)$/], ['Spine2', /^(spine_?0?2|spine_?0?3|spine2|upper_?chest|c_?upperchest|chest)$/],
  ['Neck', /^(neck|neck_?0?1|c_?neck|necktwist0?1)$/], ['Head', /^(head|c_?head)$/],
];
const SIDE = [
  ['Shoulder', /^(shoulder|clavicle|collar(bone)?)$/], ['Arm', /^(arm|upper_?arm|uparm|arm_?upper)$/], ['ForeArm', /^(fore_?arm|lower_?arm|elbow|arm_?lower)$/], ['Hand', /^(hand|wrist)$/],
  ['UpLeg', /^(up_?leg|thigh|upper_?leg|leg_?upper)$/], ['Leg', /^(leg|calf|shin|lower_?leg|knee|leg_?lower)$/], ['Foot', /^(foot|ankle)$/], ['ToeBase', /^(toe_?base|toes?|ball|toe_?0)$/],
];
function side(n) {
  let m = n.match(/^(left|right|l|r)[\s_.\-]+(.+)$/) || n.match(/^(left|right)(.+)$/); if (m) return [m[1][0] === 'l' ? 'Left' : 'Right', m[2]];
  m = n.match(/^(.+?)[\s_.\-]+(left|right|l|r)$/) || n.match(/^(.+?)(left|right)$/) || n.match(/^(.+?)[_.](l|r)[_.]\d+$/); if (m) return [m[2][0] === 'l' ? 'Left' : 'Right', m[1]];
  return [null, n];
}

export function mapBones(root) {
  const map = {}, all = []; let sk = null; root.traverse(o => { if (o.isSkinnedMesh && !sk) sk = o; });
  const set = new Set(); root.traverse(o => { if (o.isSkinnedMesh) o.skeleton.bones.forEach(b => set.add(b)); if (o.isBone) set.add(o); });
  root.traverse(o => { if (set.has(o)) all.push(o); });
  const used = new Set(), take = (k, o) => { if (!map[k] && !used.has(o)) { map[k] = o; used.add(o); } };
  for (const o of all) {
    const c = strip(o.name).replace(/_\d+$/, m => /spine|neck/.test(o.name.toLowerCase()) ? m : ''), [s, r0] = side(c);
    if (!s) { for (const [k, re] of BODY) if (!map[k] && re.test(c)) { take(k, o); break; } continue; }
    const r = r0.replace(/[\s.\-]+/g, '_'); let hit = false;
    for (const [k, re] of SIDE) if (re.test(r)) { take(s + k, o); hit = true; break; }
    if (hit) continue;
    const f = r.match(/(?:hand_?)?(?:f_)?(thumb|index|middle|ring|pinky|little)[a-z]*_?0?(\d|proximal|intermediate|distal|metacarpal)?/);
    if (f && !/metacarpal/.test(r)) { const nm = f[1] === 'little' ? 'Pinky' : f[1][0].toUpperCase() + f[1].slice(1); for (let j = 1; j <= 3; j++) if (!map[`${s}Hand${nm}${j}`]) { take(`${s}Hand${nm}${j}`, o); break; } }
  }
  return map;
}

export class Retargeter {
  constructor(scene, rig) {
    this.scene = scene; this.rig = rig; this.map = mapBones(scene);
    this.missing = ['Hips', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg'].filter(k => !this.map[k]);
    if (this.missing.length) return;
    scene.updateMatrixWorld(true);
    const wp = k => this.map[k].getWorldPosition(new V()), x = wp('LeftUpLeg').sub(wp('RightUpLeg')).normalize();
    const up = wp('LeftUpLeg').add(wp('RightUpLeg')).multiplyScalar(.5).sub(wp('LeftLeg').add(wp('RightLeg')).multiplyScalar(.5)).normalize();
    const z = new V().crossVectors(x, up).normalize(); up.crossVectors(z, x);
    const face = new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, z));      // which way the model faces; the result always faces +Z like the capture
    const inv = face.invert();
    // Turn an A-pose (or any rest pose) into our T-pose, limb by limb, before copying rotations.
    this.rest = {}; const next = { Arm: 'ForeArm', ForeArm: 'Hand', UpLeg: 'Leg', Leg: 'Foot' };
    for (const k in this.map) {
      const r = inv.clone().multiply(this.map[k].getWorldQuaternion(new Q())), m = k.match(/^(Left|Right)(.+)$/); let al = new Q();
      if (m) {
        const c = m[1] + (next[m[2]] || ''); let from = k, to = next[m[2]] ? c : null; const fg = m[2].match(/^Hand(\w+?)([123])$/);
        if (m[2] === 'Hand' && this.map[m[1] + 'HandMiddle1']) to = m[1] + 'HandMiddle1';
        if (fg && fg[1] !== 'Thumb') { from = `${m[1]}Hand${fg[1]}1`; to = `${m[1]}Hand${fg[1]}2`; }
        if (to && this.map[to] && this.map[from]) al.setFromUnitVectors(wp(to).sub(wp(from)).applyQuaternion(inv).normalize(), new V(...(/Leg/.test(m[2]) ? [0, -1, 0] : [m[1] === 'Left' ? 1 : -1, 0, 0])));
      }
      this.rest[k] = al.multiply(r);
    }
    const h = this.map.Hips; this.hipLocal = h.position.clone();
    const legs = wp('LeftUpLeg').distanceTo(wp('LeftLeg')) + (this.map.LeftFoot ? wp('LeftLeg').distanceTo(wp('LeftFoot')) : wp('LeftUpLeg').distanceTo(wp('LeftLeg')));
    this.scale = legs / (rig.L.thigh + rig.L.shin);
    const box = new THREE.Box3().setFromObject(scene, true), hw = wp('Hips'); this.sole = this.map.LeftFoot ? wp('LeftFoot').y - box.min.y : 0;
    this.hipAbove = hw.clone().sub(wp('LeftUpLeg').add(wp('RightUpLeg')).multiplyScalar(.5)).applyQuaternion(inv);
    this.order = []; scene.traverse(o => { for (const k in this.map) if (this.map[k] === o) this.order.push(k); });
  }
  apply(clip, f, wp, wq) { // wp/wq = FK result of the source clip at this frame
    const { rig } = this, ix = rig.index, q = new Q(), p = new V();
    for (const k of this.order) {
      const o = this.map[k], src = k === 'Hips' || ix[k] !== undefined ? wq[ix[k]] : null; if (!src) continue;
      q.copy(src).multiply(this.rest[k]);
      if (k === 'Hips') {
        p.copy(wp[0]).multiplyScalar(this.scale); p.y += this.sole - rig.ankleH * this.scale;
        p.add(this.hipAbove.clone().applyQuaternion(wq[0]));
        o.parent.worldToLocal(p); o.position.copy(p);
      }
      const pq = o.parent.getWorldQuaternion(new Q()); o.quaternion.copy(pq.invert().multiply(q)); o.updateMatrixWorld(true);
    }
  }
}
export function bakeRetarget(rt, clip, fk, buf, name) {
  const t = Float32Array.from({ length: clip.n }, (_, i) => i / clip.fps), K = rt.order, qs = K.map(() => new Float32Array(clip.n * 4)), ps = new Float32Array(clip.n * 3);
  for (let i = 0; i < clip.n; i++) { fk(clip.rig, clip.q, clip.root, i, ...buf); rt.apply(clip, i, ...buf); K.forEach((k, j) => rt.map[k].quaternion.toArray(qs[j], i * 4)); rt.map.Hips.position.toArray(ps, i * 3); }
  return new THREE.AnimationClip(name, (clip.n - 1) / clip.fps, [new THREE.VectorKeyframeTrack(rt.map.Hips.uuid + '.position', t, ps), ...K.map((k, j) => new THREE.QuaternionKeyframeTrack(rt.map[k].uuid + '.quaternion', t, qs[j]))]);
}
