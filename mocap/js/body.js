// A smooth-skinned mannequin generated from the rig, so it always matches the captured proportions.
import * as THREE from 'three';
import { FINGERS } from './rig.js';
const V = THREE.Vector3;

export function mannequinData(rig) {
  const pos = [], nor = [], col = [], sI = [], sW = [], idx = [], ix = rig.index, R = rig.rest, L = rig.L;
  const SKIN = [.74, .72, .69], JOINT = [.2, .2, .21], LEFT = [.13, .4, .74], RIGHT = [.86, .24, .14];
  // rings: {c:center, a:half width, b:half depth, w:[[bone,weight]..], k:colour, p:squareness}; u,v span the ring plane
  function loft(rings, u, v, seg = 20) {
    const base = pos.length / 3, d = new V().crossVectors(u, v), flip = d.dot(rings.at(-1).c.clone().sub(rings[0].c)) < 0;
    rings.forEach((r) => {
      for (let s = 0; s < seg; s++) {
        const t = s / seg * Math.PI * 2, e = r.p || 1, cx = Math.cos(t), sy = Math.sin(t);
        const x = Math.sign(cx) * Math.abs(cx) ** e * r.a, y = Math.sign(sy) * Math.abs(sy) ** e * r.b;
        const p = r.c.clone().addScaledVector(u, x).addScaledVector(v, y);
        pos.push(p.x, p.y, p.z); nor.push(0, 0, 0); col.push(...(r.k || SKIN));
        const w = r.w.slice(0, 4); while (w.length < 4) w.push([w[0][0], 0]);
        sI.push(...w.map(z => ix[z[0]])); sW.push(...w.map(z => z[1]));
      }
    });
    for (let i = 0; i < rings.length - 1; i++) for (let s = 0; s < seg; s++) {
      const a = base + i * seg + s, b = base + i * seg + (s + 1) % seg, c = a + seg, e = b + seg;
      flip ? idx.push(a, c, b, b, c, e) : idx.push(a, b, c, b, e, c);
    }
    for (const [i, f] of [[0, !flip], [rings.length - 1, flip]]) { // caps
      const o = base + i * seg; for (let s = 1; s < seg - 1; s++) f ? idx.push(o, o + s + 1, o + s) : idx.push(o, o + s, o + s + 1);
    }
  }
  const X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1);
  const T = L.torso, sw = L.shW, hw = L.hipW, k = T / .5, P = (y, z = 0) => new V(0, y * T, z * k);
  const r = (y, a, b, w, z = 0, c, p = .9) => ({ c: P(y, z), a, b: b * k, w, k: c, p });
  const wb = (a, b, t) => [[a, 1 - t], [b, t]];
  loft([
    r(-.15, .03, .03, [['Hips', 1]], 0), r(-.13, hw * .75, .07, [['Hips', 1]], -.005), r(-.06, hw * 1.45, .1, [['Hips', 1]], -.01), r(.02, hw * 1.55, .108, [['Hips', 1]], -.01), r(.11, hw * 1.42, .1, wb('Hips', 'Spine', .4)),
    r(.17, hw * 1.32, .092, wb('Hips', 'Spine', .7), .002, JOINT), r(.2, hw * 1.3, .09, [['Spine', 1]], .003, JOINT), r(.32, hw * 1.28, .088, wb('Spine', 'Spine1', .4), .006), r(.44, hw * 1.34, .094, wb('Spine', 'Spine1', .85), .008),
    r(.56, sw * .82, .104, wb('Spine1', 'Spine2', .45), .008), r(.7, sw * .92, .114, wb('Spine1', 'Spine2', .85), .008), r(.82, sw * .96, .112, [['Spine2', 1]], .004), r(.93, sw * .92, .092, [['Spine2', 1]], -.004), r(1.01, sw * .74, .07, [['Spine2', 1]], -.008), r(1.06, sw * .42, .052, [['Spine2', 1]], -.006), r(1.09, .05, .045, [['Spine2', 1]], -.004),
  ], X, Z, 28);
  const n0 = R[ix.Neck], hd = R[ix.Head];
  loft([[-.03, .056], [.0, .052], [.45, .047], [1, .05]].map(([t, a], i) => ({ c: n0.clone().lerp(hd, t).add(new V(0, 0, -.004)), a, b: a * 1.05, w: wb('Neck', 'Head', i / 3 * .7), k: JOINT })), X, Z);
  loft([[-.03, .03, .035, .012], [-.015, .05, .06, .014], [.02, .062, .08, .014], [.06, .071, .09, .01], [.1, .076, .096, .004], [.135, .073, .094, -.002], [.165, .06, .078, -.006], [.185, .036, .048, -.007], [.194, .008, .01, -.007]].map(([y, a, b, z]) => ({ c: hd.clone().add(new V(0, y, z)), a, b, w: [['Head', 1]], k: SKIN })), X, Z, 24);
  loft([[.072, .012, .007], [.09, .019, .01], [.108, .012, .006]].map(([z, a, b]) => ({ c: hd.clone().add(new V(0, .062 - (z - .072) * .3, z)), a, b, w: [['Head', 1]], k: JOINT })), X, Y, 12); // face marker shows where the head looks
  for (const [S, s] of [['Left', 1], ['Right', -1]]) {
    const band = s > 0 ? LEFT : RIGHT;
    const limb = (A, B, C, prof, u, v) => {        // two-segment limb skinned across the middle joint
      const a = R[ix[A]], b = R[ix[B]], c = R[ix[C]], l1 = a.distanceTo(b), l2 = b.distanceTo(c);
      loft(prof.map(([t, ra, rb, kk, off = 0]) => {
        const p = t <= 1 ? a.clone().lerp(b, t) : b.clone().lerp(c, t - 1), dist = t <= 1 ? (t - 1) * l1 : (t - 1) * l2, w = Math.min(1, Math.max(0, .5 + dist / .09));
        return { c: p.addScaledVector(v, off), a: ra, b: rb, w: wb(A, B, w), k: kk };
      }), u, v);
    };
    limb(S + 'Arm', S + 'ForeArm', S + 'Hand', [[-.17, .012, .014], [-.13, .04, .043], [-.02, .056, .056], [.12, .055, .054], [.2, .053, .052, band], [.26, .052, .051, band], [.34, .049, .049], [.6, .045, .044], [.86, .038, .039], [.95, .036, .038, JOINT], [1, .037, .038, JOINT], [1.05, .037, .038, JOINT], [1.16, .042, .04], [1.35, .041, .038], [1.65, .033, .03], [1.9, .026, .023], [1.98, .024, .021, JOINT], [2.04, .02, .018, JOINT]], Y, Z);
    limb(S + 'UpLeg', S + 'Leg', S + 'Foot', [[-.1, .03, .035], [-.04, .068, .078], [.06, .084, .09], [.2, .084, .088], [.3, .08, .084, band], [.35, .078, .082, band], [.5, .07, .074], [.8, .054, .058], [.94, .05, .054, JOINT], [1, .05, .055, JOINT], [1.06, .048, .052, JOINT], [1.18, .05, .056, , -.008], [1.35, .052, .06, , -.014], [1.6, .043, .047, , -.01], [1.85, .031, .035], [1.97, .031, .036, JOINT], [2.05, .028, .034, JOINT]], X, Z);
    const an = R[ix[S + 'Foot']], ah = rig.ankleH, fl = L.foot;
    const ft = (z, a, h, w, c) => ({ c: new V(an.x, an.y - ah + h, an.z + z * fl), a, b: h, w, k: c, p: .75 });
    loft([ft(-.27, .012, ah * .3, [[S + 'Foot', 1]]), ft(-.24, .03, ah * .42, [[S + 'Foot', 1]]), ft(-.1, .036, ah * .6, [[S + 'Foot', 1]]), ft(.06, .037, ah * .62, [[S + 'Foot', 1]]), ft(.24, .041, ah * .46, [[S + 'Foot', 1]]), ft(.42, .046, ah * .34, wb(S + 'Foot', S + 'ToeBase', .3)), ft(.5, .047, ah * .3, wb(S + 'Foot', S + 'ToeBase', .7), JOINT), ft(.62, .044, ah * .25, [[S + 'ToeBase', 1]]), ft(.71, .032, ah * .19, [[S + 'ToeBase', 1]]), ft(.74, .012, ah * .1, [[S + 'ToeBase', 1]])], X, Y, 18);
    const w0 = R[ix[S + 'Hand']], h = L.hand, hr = (x, a, b, z = 0) => ({ c: w0.clone().add(new V(s * x * h, 0, z * h)), a: a * h, b: b * h, w: [[S + 'Hand', 1]], p: .7 });
    loft([hr(-.06, .2, .19), hr(.12, .27, .2), hr(.5, .4, .18, -.01), hr(.86, .46, .15, -.03), hr(1.04, .43, .11, -.03), hr(1.08, .36, .06, -.03)], Z, Y, 16);
    for (const F of FINGERS) {
      const p = [1, 2, 3, 4].map(j => R[ix[`${S}Hand${F}${j}`]]), d = p[1].clone().sub(p[0]).normalize(), u = new V().crossVectors(Y, d).normalize(), v = new V().crossVectors(d, u), th = (F === 'Thumb' ? .125 : F === 'Pinky' ? .085 : .1) * h;
      const rg = []; [0, 1, 2].forEach(j => { const b = `${S}Hand${F}${j + 1}`, pb = j ? `${S}Hand${F}${j}` : S + 'Hand'; rg.push({ c: p[j], a: th * (1 - j * .1), b: th * (1 - j * .1), w: wb(pb, b, .5) }, { c: p[j].clone().lerp(p[j + 1], .5), a: th * (.94 - j * .1), b: th * (.94 - j * .1), w: [[b, 1]] }); });
      const lb = [[`${S}Hand${F}3`, 1]]; rg.push({ c: p[2].clone().lerp(p[3], .88), a: th * .62, b: th * .62, w: lb }, { c: p[3], a: th * .25, b: th * .25, w: lb });
      loft(rg, u, v, 10);
    }
  }
  // smooth normals
  const a = new V(), b = new V(), c = new V();
  for (let i = 0; i < idx.length; i += 3) {
    const [p, q, t] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3];
    a.fromArray(pos, p); b.fromArray(pos, q).sub(a); c.fromArray(pos, t).sub(a); b.cross(c);
    for (const o of [p, q, t]) { nor[o] += b.x; nor[o + 1] += b.y; nor[o + 2] += b.z; }
  }
  for (let i = 0; i < nor.length; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; }
  return { pos, nor, col, sI, sW, idx };
}

export function buildCharacter(rig, prefix = '') {
  const d = mannequinData(rig), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(d.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(d.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(d.col, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(d.sI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(d.sW, 4)); g.setIndex(d.idx);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .04 }), mesh = new THREE.SkinnedMesh(g, mat);
  mesh.name = 'Mannequin'; mesh.frustumCulled = false; mesh.castShadow = true;
  const bones = rig.bones.map(b => { const o = new THREE.Bone(); o.name = prefix + b.name; o.position.copy(b.off); return o; });
  rig.bones.forEach((b, i) => { if (b.parent >= 0) bones[b.parent].add(bones[i]); });
  const group = new THREE.Group(); group.name = 'Character'; group.add(bones[0], mesh); group.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones));
  return { group, mesh, bones };
}

export function pose(char, clip, f) {
  const B = char.bones.length;
  for (let b = 0; b < B; b++) char.bones[b].quaternion.fromArray(clip.q, (f * B + b) * 4);
  char.bones[0].position.fromArray(clip.root, f * 3);
}

export function toAnimationClip(clip, names, name = 'mocap') {
  const { n, fps, rig, q, root } = clip, B = rig.bones.length, t = Float32Array.from({ length: n }, (_, i) => i / fps), tr = [new THREE.VectorKeyframeTrack(names[0] + '.position', t, root.slice())];
  for (let b = 0; b < B; b++) { if (rig.bones[b].end) continue; const v = new Float32Array(n * 4); for (let i = 0; i < n; i++) v.set(q.subarray((i * B + b) * 4, (i * B + b) * 4 + 4), i * 4); tr.push(new THREE.QuaternionKeyframeTrack(names[b] + '.quaternion', t, v)); }
  return new THREE.AnimationClip(name, (n - 1) / fps, tr);
}
