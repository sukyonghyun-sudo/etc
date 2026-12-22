// Whole-body action: rolls and flips, spins, being knocked down, lying, getting up, quick dodges.
import * as THREE from 'three';
import { fk, fkBuffers } from './rig.js';

const V = THREE.Vector3, Q = THREE.Quaternion, { min, max, abs, round, hypot, PI } = Math, TAU = PI * 2;
const clamp = (x, a, b) => min(b, max(a, x)), sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ramp = (i, a, b, r) => i < a ? sstep(a - r, a, i) : i > b ? 1 - sstep(b, b + r, i) : 1;
const smooth = (a, s) => { const n = a.length, R = Math.ceil(s * 3); return a.map((_, i) => { let t = 0, w = 0; for (let k = -R; k <= R; k++) { const j = i + k; if (j < 0 || j >= n) continue; const g = Math.exp(-.5 * (k / s) ** 2); t += g * a[j]; w += g; } return t / w; }); };
const side = p => p.LeftUpLeg.clone().sub(p.RightUpLeg).normalize().add(p.LeftArm.clone().sub(p.RightArm).normalize()).normalize(), up = p => p.Neck.clone().sub(p.Hips).normalize();

// Running total of forward tumbling (about the hip line) and of turning on the spot (about the vertical), in radians.
export function turning(P) {
  const n = P.length, U = P.map(up), X = P.map(side), tip = new Array(n).fill(0), yaw = new Array(n).fill(0), t = new V();
  for (let i = 1; i < n; i++) {
    const x = X[i].clone().add(X[i - 1]).normalize(), a = U[i - 1].clone().addScaledVector(x, -U[i - 1].dot(x)), b = U[i].clone().addScaledVector(x, -U[i].dot(x));
    tip[i] = tip[i - 1] + (a.length() > .2 && b.length() > .2 ? Math.atan2(t.crossVectors(a, b).dot(x), a.dot(b)) : 0);
    const h = v => hypot(v.x, v.z), d = Math.atan2(-X[i].z, X[i].x) - Math.atan2(-X[i - 1].z, X[i - 1].x); yaw[i] = yaw[i - 1] + (min(h(X[i]), h(X[i - 1])) > .3 ? ((d + 3 * PI) % TAU) - PI : 0);
  }
  return { tip, yaw, tilt: U.map(u => Math.acos(clamp(u.y, -1, 1))) };
}
// Stretches of at most `span` frames in which the total changes by more than `least`, trimmed to where it really moves.
function sweeps(A, span, least, allow) {
  const n = A.length, out = []; let from = 0;
  while (from < n - 2) {
    let hit = null; for (let i = from; i < n && !hit; i++) for (let j = i + 2; j <= min(n - 1, i + span); j++) if (abs(A[j] - A[i]) > least) { hit = [i, j]; break; } if (!hit) break;
    const s = Math.sign(A[hit[1]] - A[hit[0]]); let [a, b] = hit; while (b + 2 < n && b - a < span * 1.6 && (A[b + 2] - A[b]) * s > .04) b++; const rate = (A[b] - A[a]) * s / (b - a);
    while (a < b && (A[a + 1] - A[a]) * s < rate * .2) a++; while (b > a && (A[b] - A[b - 1]) * s < rate * .2) b--;
    if (b - a > 3 && allow(a, b)) out.push({ a, b, dir: s, sum: abs(A[b] - A[a]) }); from = max(b, hit[0] + 1);
  } return out;
}

export function findActions(raw, P, S, D) {
  const { n, fps } = raw, T = turning(P), spun = new Array(n).fill(0); for (let i = 1; i < n; i++) spun[i] = spun[i - 1] + ((D.lean(i) - D.lean(i - 1) + 3 * PI) % TAU + TAU) % TAU - PI; // the trunk's turning as the picture shows it
  const out = [], tilt = smooth(T.tilt, max(.6, fps * .03)), low = P.map(p => p.Hips.y - min(p.LeftFoot.y, p.RightFoot.y)), used = new Uint8Array(n);
  for (const s of sweeps(T.tip, round(fps * 1.7), 4.2, (a, b) => max(...T.tilt.slice(a, b + 1)) > 2)) { // more than 240 degrees and really upside down
    const air = D.air(s.a, s.b); out.push({ type: air ? 'flip' : 'roll', a: s.a, b: s.b, dir: s.dir }); used.fill(1, max(0, s.a - 2), s.b + 3);
  }
  for (const s of sweeps(spun, round(fps * 1.7), 4.6, (a, b) => max(...T.tilt.slice(a, b + 1)) > 2 && !used.subarray(a, b + 1).some(Boolean))) {
    const f = P[s.a], x = side(f), dir = Math.sign(-x.z * -s.dir) || 1, m = D.air(s.a, s.b); // which way that is, seen from the body
    out.push({ type: m ? 'flip' : 'roll', a: s.a, b: s.b, dir: T.tip[s.b] === T.tip[s.a] ? dir : Math.sign(T.tip[s.b] - T.tip[s.a]) }); used.fill(1, max(0, s.a - 2), s.b + 3);
  }
  // Knocked down: from upright to lying within a moment, then staying down.
  for (let i = 0; i < n;) {
    if (used[i] || tilt[i] < 1.1) { i++; continue; } let j = i; while (j < n && tilt[j] > .95 && !used[j]) j++;
    const flat = [...tilt.slice(i, j)].filter(t => t > 1.25).length, near = max(...low.slice(i, j).map(abs)) , hips = [...low.slice(i, j)].map(abs).sort((x, y) => x - y)[(j - i) >> 1];
    if (flat > fps * .2 && hips < .5 * S) {
      let a = i, b = j - 1; while (a > 0 && tilt[a] > .35 && i - a < fps) a--; while (b < n - 1 && (tilt[b] > .35 || low[b] < .68 * S) && b - j < fps * 2) b++;
      if (i - a > 1 && tilt[a] < .8) out.push({ type: 'fall', a, b: i - 1 }); out.push({ type: 'lie', a: i, b: j - 1 }); if (b - j > 1 && j < n) out.push({ type: 'rise', a: j, b }); used.fill(1, a, b + 1);
    } i = j + 1;
  }
  const busy = used.slice();
  for (const s of sweeps(T.yaw, round(fps * 1.5), 4.4, (a, b) => !used.subarray(a, b + 1).some(Boolean) && max(...tilt.slice(a, b + 1)) < 1)) { out.push({ type: 'spin', a: s.a, b: s.b, dir: s.dir }); used.fill(1, s.a, s.b + 1); }
  // Dodge: the hips dart sideways on screen and stop again.
  const x = smooth(Array.from({ length: n }, (_, i) => D.hip(i)), max(.6, fps * .04)), v = x.map((_, i) => (x[min(n - 1, i + 1)] - x[max(0, i - 1)]) * fps / max(1, min(n - 1, i + 1) - max(0, i - 1)));
  for (let i = 1; i < n - 1; i++) if (abs(v[i]) > 1.2 && abs(v[i]) >= abs(v[i - 1]) && abs(v[i]) > abs(v[i + 1])) {
    let a = i, b = i; const s = Math.sign(v[i]), c = max(.35, abs(v[i]) * .2); while (a > 0 && v[a] * s > c) a--; while (b < n - 1 && v[b] * s > c) b++;
    if (abs(x[b] - x[a]) > .3 && b - a < fps * .8 && a > 0 && b < n - 1 && !used.subarray(max(0, a - round(fps * .4)), b + round(fps * .2)).some(Boolean)) out.push({ type: 'dodge', a, b }); i = b;
  }
  return { list: out, busy };
}

// Never turning back in the middle of a turn: closest rising curve (pool adjacent violators), then smoothed.
function rising(a, s) { const B = []; for (const v of a) { B.push([v, 1]); while (B.length > 1 && B.at(-2)[0] > B.at(-1)[0]) { const [x, m] = B.pop(), [y, k] = B.pop(); B.push([(x * m + y * k) / (m + k), m + k]); } } const o = B.flatMap(([v, k]) => new Array(k).fill(v)), e = smooth(o, s); return o.map((v, i) => { const w = sstep(0, s * 2, min(i, o.length - 1 - i)); return v + (e[i] - v) * w; }); }

export function shapeActions(clip, segs, k, quick) {
  const { n, fps, rig, q, root } = clip, ix = rig.index, B = rig.bones.length, [wp, wq] = fkBuffers(rig), S = rig.hipH / .9, names = ['Hips', 'Neck', 'LeftUpLeg', 'RightUpLeg', 'LeftArm', 'RightArm'];
  const pose = i => { fk(rig, q, root, i, wp, wq); const p = {}; for (const j of names) p[j] = wp[ix[j]].clone(); return p; };
  const turn = (i, ax, a) => new Q().setFromAxisAngle(ax, a).multiply(wq[0].clone()).toArray(q, i * B * 4);
  for (const s of segs) {
    if (s.type === 'roll' || s.type === 'flip' || s.type === 'spin') {
      const P = []; for (let i = s.a; i <= s.b; i++) P.push(pose(i)); const T = turning(P), A = (s.type === 'spin' ? T.yaw : T.tip).map(v => v * s.dir), G = rising(A, max(.8, fps * .05));
      for (let i = s.a; i <= s.b; i++) { const d = (G[i - s.a] - A[i - s.a]) * s.dir * k; if (abs(d) < 1e-4) continue; const p = pose(i); turn(i, s.type === 'spin' ? new V(0, 1, 0) : side(p), d); }
    } else if (s.type === 'lie') { // a body on the floor is level; what is left of its slope is camera tilt
      const r = max(2, round(fps * .3)); let e = 0, c = 0; for (let i = s.a; i <= s.b; i++) { const u = up(pose(i)); if (abs(u.y) < .5) { e += Math.asin(clamp(u.y, -1, 1)); c++; } } if (!c) continue; e = clamp(e / c, -.35, .35);
      for (let i = max(0, s.a - r); i <= min(n - 1, s.b + r); i++) { const u = up(pose(i)), ax = new V().crossVectors(u, new V(0, 1, 0)); if (ax.lengthSq() < .1) continue; const sit = 1 - sstep(.35, .7, abs(u.y)); turn(i, ax.normalize(), -e * k * sit * ramp(i, s.a, s.b, r)); }
    } else if (s.type === 'dodge' && quick) { const r = max(1, round(fps * .08)); for (let i = max(0, s.a - r); i <= min(n - 1, s.b + r); i++) { const w = k * ramp(i, s.a, s.b, r); for (let d = 0; d < 2; d++) root[i * 3 + d] += (quick.root[i * 3 + d] - root[i * 3 + d]) * w; } }
  }
}
