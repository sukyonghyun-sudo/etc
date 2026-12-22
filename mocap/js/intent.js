// Works out what the person is doing (walking, running, standing, bowing, hands together, jumping, striking a pose)
// and uses what is known about each of those actions to correct the captured motion. Plain rules, no extra model.
import * as THREE from 'three';
import { fk, fkBuffers } from './rig.js';

const V = THREE.Vector3, Q = THREE.Quaternion, { min, max, abs, hypot, round } = Math;
const clamp = (x, a, b) => min(b, max(a, x)), sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const median = a => a.length ? [...a].sort((x, y) => x - y)[a.length >> 1] : 0, DEG = 180 / Math.PI;
export const INTENTS = {
  walk: ['걷기', '여러 걸음과 양쪽 다리를 비교해 고르게 맞춤'], run: ['달리기', '여러 걸음과 양쪽 다리를 비교해 고르게 맞춤'], jump: ['점프', '중력에 맞는 포물선으로 뜨고 내려옴'],
  stand: ['서 있기', '발을 바닥에 고정하고 허리 기울기를 바로잡음'], bow: ['허리 숙이기', '발을 고정하고 허리 기울기를 바로잡음'], squat: ['몸 낮추기', '두 발을 바닥에 고정'],
  clasp: ['손 모으기', '떨어져 있던 두 손을 맞붙임'], accent: ['뻗고 멈추기', '멈춘 순간 팔을 딱 고정'],
};
const smooth = (a, s) => { const n = a.length, R = Math.ceil(s * 3); return a.map((_, i) => { let t = 0, w = 0; for (let k = -R; k <= R; k++) { const j = i + k; if (j < 0 || j >= n) continue; const g = Math.exp(-.5 * (k / s) ** 2); t += g * a[j]; w += g; } return t / w; }); };
const runs = (n, f, least) => { const o = []; for (let i = 0; i < n;) { if (!f(i)) { i++; continue; } let j = i; while (j < n && f(j)) j++; if (j - i >= least) o.push([i, j - 1]); i = j; } return o; };
const ramp = (i, a, b, r) => i < a ? sstep(a - r, a, i) : i > b ? 1 - sstep(b, b + r, i) : 1;

function world(clip) {
  const { n, rig, q, root } = clip, ix = rig.index, b = fkBuffers(rig), names = ['Hips', 'Neck', ...['Left', 'Right'].flatMap(s => ['Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot'].map(k => s + k))], out = [];
  for (let i = 0; i < n; i++) { fk(rig, q, root, i, ...b); const p = {}; for (const k of names) p[k] = b[0][ix[k]].clone(); out.push(p); }
  return out;
}

export function recognise(raw, vis, clip, upperOnly) {
  const { n, fps } = raw, S = clip.rig.hipH / .9, P = world(clip), out = []; if (n < fps * .4) return out;
  const im = (i, k) => [raw.image[(i * 33 + k) * 2] * raw.w, raw.image[(i * 33 + k) * 2 + 1] * raw.h], d2 = (a, b) => hypot(a[0] - b[0], a[1] - b[1]), md = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const ok = Array.from({ length: n }, (_, i) => i).filter(i => raw.ok[i]); if (ok.length < 5) return out;
  const size = median(ok.map(i => d2(md(im(i, 11), im(i, 12)), md(im(i, 23), im(i, 24))))) || 1, shW = median(ok.map(i => d2(im(i, 11), im(i, 12))).concat(size * .45));
  const lean = P.map(p => { const x = p.LeftUpLeg.clone().sub(p.RightUpLeg), l = hypot(x.x, x.z) || 1, d = p.Neck.clone().sub(p.Hips); return Math.atan2((-x.z * d.x + x.x * d.z) / l, d.y) * DEG; });
  const knee = (p, s) => p[s + 'Leg'].clone().sub(p[s + 'UpLeg']).angleTo(p[s + 'Foot'].clone().sub(p[s + 'Leg'])) * DEG;
  const busy = new Uint8Array(n);

  if (!upperOnly) {
    // Walking and running: the feet swing past each other again and again.
    const gap = smooth(P.map(p => { const x = p.LeftUpLeg.clone().sub(p.RightUpLeg), l = hypot(x.x, x.z) || 1, d = p.LeftFoot.clone().sub(p.RightFoot); return (-x.z * d.x + x.x * d.z) / l / S; }), max(.6, fps * .035));
    let pk = []; let from = 0; // strongest point of every swing between two crossings
    for (let i = 1; i <= n; i++) if (i === n || gap[i] * gap[i - 1] < 0) { let b = from; for (let k = from; k < i; k++) if (abs(gap[k]) > abs(gap[b])) b = k; if (abs(gap[b]) > .16) pk.push({ i: b, s: gap[b] > 0 ? 1 : -1, v: abs(gap[b]), end: b < 2 || b > n - 3 }); else pk.push(null); from = i; }
    // a feeble swing inside a strong rhythm is a tracking slip: skip it and join its neighbours
    const amp = median(pk.filter(Boolean).map(p => p.v)), kept = [];
    for (const p of pk) { if (p && p.v < amp * .45) continue; const l = kept.at(-1); if (p && l && l.s === p.s && p.i - l.i < fps * .4) { if (p.v > l.v) kept[kept.length - 1] = p; } else if (p || l) kept.push(p); }
    pk = kept.filter((p, i) => p || !(kept[i - 1] && kept[i + 1] && kept[i + 1].i - kept[i - 1].i < fps * .95 && kept[i - 1].s !== kept[i + 1].s));
    for (let a = 0; a < pk.length;) {
      if (!pk[a]) { a++; continue; } let b = a;
      while (pk[b + 1] && pk[b + 1].s !== pk[b].s && pk[b + 1].i - pk[b].i > fps * .17 && pk[b + 1].i - pk[b].i < fps * .95) b++;
      const g = pk.slice(a, b + 1), core = g.filter(p => !p.end), use = core.length >= 2 ? core : g, half = use.slice(1).map((p, k) => p.i - use[k].i), h = median(half);
      if (g.length >= 3 && half.every(x => x < h * 1.6 && x > h * .6)) {
        const A = max(0, round(g[0].i - h * .6)), B = min(n - 1, round(g.at(-1).i + h * .6)), kn = []; for (let i = A; i <= B; i++) kn.push(max(knee(P[i], 'Left'), knee(P[i], 'Right'))); kn.sort((x, y) => x - y);
        const quick = h / fps < .43 && kn[Math.floor(kn.length * .85)] > 74;
        out.push({ type: quick ? 'run' : 'walk', a: A, b: B, peaks: use.map(p => ({ i: p.i, ph: p.s > 0 ? 0 : .5 })), half: h }); busy.fill(1, A, B + 1);
      }
      a = b + 1;
    }
    // Feet that do not move on screen: standing, bowing or sitting down.
    const D = max(1, round(fps * .1)), sp = k => smooth(P.map((_, i) => { const a = max(0, i - D), b = min(n - 1, i + D); return d2(im(a, k), im(b, k)) / size * fps / max(1, b - a); }), fps * .06), sl = sp(27), sr = sp(28), hx = P.map((p, i) => i);
    for (const [a, b] of runs(n, i => !busy[i] && sl[i] < .4 && sr[i] < .4, fps * .4)) {
      const seg = []; for (let i = a; i <= b; i++) seg.push(i);
      const low = [...seg.map(i => lean[i])].sort((x, y) => x - y), base = low[Math.floor(low.length * .3)];
      const bows = runs(n, i => i >= a && i <= b && lean[i] - base > 11 && knee(P[i], 'Left') < 60, fps * .12).filter(([x, y]) => x > a + 1 && max(...lean.slice(x, y + 1)) - base > 16).map(([x, y]) => [max(a, x - round(fps * .25)), min(b, y + round(fps * .25))]);
      const sits = runs(n, i => i >= a && i <= b && min(knee(P[i], 'Left'), knee(P[i], 'Right')) > 62, fps * .15), cut = [...bows.map(r => ['bow', ...r]), ...sits.map(r => ['squat', ...r])].sort((x, y) => x[1] - y[1]);
      let c = a; for (const [t, x, y] of cut) { if (x < c) continue; if (x - c > fps * .25) out.push({ type: 'stand', a: c, b: x - 1, still: true }); out.push({ type: t, a: x, b: y, still: true }); c = y + 1; }
      if (b - c > fps * .25) out.push({ type: 'stand', a: c, b, still: true });
    }
  }
  // Hands held together: they overlap on screen for a while and are already close in depth.
  const hc = (i, a, b) => md(im(i, a), im(i, b)), near = smooth(P.map((p, i) => d2(hc(i, 17, 19), hc(i, 18, 20)) / shW), max(.6, fps * .05));
  for (const [a, b] of runs(n, i => !busy[i] && near[i] < .4 && P[i].LeftHand.distanceTo(P[i].RightHand) < .27 * S && P[i].LeftHand.y > P[i].Hips.y - .05 * S && min(vis[i * 33 + 15], vis[i * 33 + 16]) > .4, fps * .3)) out.push({ type: 'clasp', a, b });
  // A fast reach that stops dead: the pose at the end is the point of the move.
  for (const s of ['Left', 'Right']) {
    const rel = P.map(p => p[s + 'Hand'].clone().sub(p[s + 'Arm'])), v = smooth(rel.map((_, i) => rel[min(n - 1, i + 1)].distanceTo(rel[max(0, i - 1)]) * fps / max(1, min(n - 1, i + 1) - max(0, i - 1)) / S), max(.6, fps * .02));
    for (let i = 1; i < n - 1; i++) if (!busy[i] && v[i] > 1.9 && v[i] >= v[i - 1] && v[i] > v[i + 1]) {
      let e = i; while (e < n && v[e] > max(.45, v[i] * .2) && e - i < fps * .35) e++; if (e >= n || v[e] > max(.45, v[i] * .2)) continue;
      let z = e; while (z + 1 < n && v[z + 1] < .5 && rel[z + 1].distanceTo(rel[e]) < .07 * S) z++;
      if (z - e >= fps * .12) { out.push({ type: 'accent', a: e, b: z, side: s, from: i }); i = z; }
    }
  }
  return out.sort((x, y) => x.a - y.a);
}

const ARMS = ['Arm', 'ForeArm', 'Hand'], LEGS = ['UpLeg', 'Leg', 'Foot'], MID = ['Spine', 'Spine1', 'Spine2', 'Neck', 'Head'];
const get = (q, B, i, b, o) => o.fromArray(q, (i * B + b) * 4), put = (q, B, i, b, o) => o.toArray(q, (i * B + b) * 4);

// Before the floor pass: joint rotations only.
export function shape(raw, clip, segs, k, upperOnly) {
  const { n, fps, rig, q } = clip, ix = rig.index, B = rig.bones.length, on = segs.filter(s => !s.off);
  if (!upperOnly) level(clip, on, k); for (const s of on) if (s.type === 'walk' || s.type === 'run') gait(clip, s, k);
  const a = new Q(), m = new Q();
  for (const s of on) if (s.type === 'accent') for (const j of ARMS) {
    const b = ix[s.side + j], r0 = max(1, round(fps * .05)); let ref = get(q, B, s.a, b, new Q()).clone(), sum = [0, 0, 0, 0];
    for (let i = s.a; i <= s.b; i++) { get(q, B, i, b, a); const g = a.dot(ref) < 0 ? -1 : 1; sum[0] += g * a.x; sum[1] += g * a.y; sum[2] += g * a.z; sum[3] += g * a.w; } m.set(...sum).normalize();
    for (let i = max(0, s.a - r0); i <= min(n - 1, s.b + r0 * 2); i++) put(q, B, i, b, get(q, B, i, b, a).slerp(m, .9 * k * (i > s.b ? ramp(i, s.a, s.b, r0 * 2) : ramp(i, s.a, s.b, r0))));
  }
  for (const s of on) if (s.type === 'clasp') clasp(clip, s, k);
}

// Tracked bodies come out tipped forward or back by a constant amount. Upright actions show how much.
function level(clip, segs, k) {
  const { n, rig, q, root } = clip, ix = rig.index, B = rig.bones.length, [wp, wq] = fkBuffers(rig), e = [], ax = [];
  const want = { walk: 3, run: 9, stand: 1 }, at = i => { fk(rig, q, root, i, wp, wq); const x = wp[ix.LeftUpLeg].clone().sub(wp[ix.RightUpLeg]); x.y = 0; x.normalize(); const d = wp[ix.Neck].clone().sub(wp[0]); ax[i] = x; return Math.atan2(-x.z * d.x + x.x * d.z, d.y) * DEG; };
  for (const s of segs) if (want[s.type] !== undefined) for (let i = s.a; i <= s.b; i++) e.push(at(i) - want[s.type]);
  if (e.length < clip.fps * .4) return; const bias = clamp(median(e), -14, 14) * k; if (abs(bias) < 1) return; clip.info.lean = bias;
  const r = new Q(), h = new Q(), g = new Q();
  for (let i = 0; i < n; i++) { // turn the trunk about the hip axis; thighs keep their direction
    at(i); r.setFromAxisAngle(ax[i], -bias / DEG); const H = wq[0].clone(), up = new V(0, 1, 0).applyQuaternion(H).y; if (up < .5) continue;
    h.copy(r).multiply(H); put(q, B, i, 0, h); for (const s of ['Left', 'Right']) put(q, B, i, ix[s + 'UpLeg'], g.copy(h).invert().multiply(wq[ix[s + 'UpLeg']]));
  }
}

// Every step is another look at the same movement, and the left side repeats the right half a cycle later.
function gait(clip, s, k) {
  const { rig, q } = clip, ix = rig.index, B = rig.bones.length, { a, b, peaks } = s, m = b - a + 1, ph = new Float32Array(m);
  let c = peaks[0].ph; const pp = peaks.map((p, j) => ({ i: p.i, c: j ? c += .5 : c }));
  for (let i = a; i <= b; i++) { let j = 0; while (j < pp.length - 2 && i > pp[j + 1].i) j++; const u = pp[j], w = pp[j + 1], out = i < pp[0].i || i > pp.at(-1).i; ph[i - a] = u.c + (out ? (i < pp[0].i ? (i - u.i) / s.half / 2 : (w.c - u.c) + (i - w.i) / s.half / 2) : (i - u.i) / (w.i - u.i) * .5); }
  const cycles = ph[m - 1] - ph[0], sig = s.type === 'run' ? .022 : .026;
  // body heading, so turning while walking is kept
  const yaw = new Float32Array(m), x = new V(), t = new Q(), hd = new Q(), Y = new V(0, 1, 0); let last = 0;
  for (let i = 0; i < m; i++) { x.set(0, 0, 1).applyQuaternion(get(q, B, a + i, 0, t)); let y = Math.atan2(x.x, x.z); while (y - last > Math.PI) y -= 2 * Math.PI; while (y - last < -Math.PI) y += 2 * Math.PI; yaw[i] = last = y; }
  const ys = smooth(Array.from(yaw), s.half * .8);
  const src = new Map(), load = bi => { if (src.has(bi)) return src.get(bi); const o = new Float32Array(m * 4); for (let i = 0; i < m; i++) { get(q, B, a + i, bi, t); if (!bi) t.premultiply(hd.setFromAxisAngle(Y, -ys[i])); t.toArray(o, i * 4); } src.set(bi, o); return o; };
  const kern = off => Array.from({ length: m }, (_, i) => { const o = []; for (let j = 0; j < m; j++) { let d = ph[j] - ph[i] - off; d -= round(d); const w = Math.exp(-.5 * (d / sig) ** 2); if (w > .02) o.push(j, w); } return o; }), own = kern(0), opp = kern(.5);
  const mean = (S, K, i, ref, flip) => { const r = [0, 0, 0, 0], L = K[i]; let W = 0; for (let z = 0; z < L.length; z += 2) { const j = L[z] * 4, f = flip ? -1 : 1, X = S[j], Yy = f * S[j + 1], Z = f * S[j + 2], Ww = S[j + 3], g = (X * ref[0] + Yy * ref[1] + Z * ref[2] + Ww * ref[3] < 0 ? -1 : 1) * L[z + 1]; r[0] += g * X; r[1] += g * Yy; r[2] += g * Z; r[3] += g * Ww; W += L[z + 1]; } return [r, W]; };
  const jobs = [[0, 0, .8], ...MID.map(b => [ix[b], ix[b], .8])]; for (const [u, v] of [['Left', 'Right'], ['Right', 'Left']]) for (const j of [...ARMS, ...LEGS]) jobs.push([ix[u + j], ix[v + j], j === 'Hand' ? .5 : .9]);
  const res = [], A = new Q(), M = new Q();
  for (const [bi, bo, amt] of jobs) {
    const S = load(bi), O = load(bo), as = [], ms = [], df = [];
    for (let i = 0; i < m; i++) { const ref = [S[i * 4], S[i * 4 + 1], S[i * 4 + 2], S[i * 4 + 3]], [r] = mean(S, own, i, ref, false), [o] = mean(O, opp, i, ref, true); A.set(...r).normalize(); M.set(...o); const has = M.length() > .3; M.normalize(); as.push(A.clone()); ms.push(has ? M.clone() : null); if (has) df.push(A.angleTo(M) * DEG); }
    // a side that really moves differently (carrying something, a limp) is left alone
    const sym = 1 - sstep(32, 60, median(df)), out = new Float32Array(m * 4);
    for (let i = 0; i < m; i++) { const g = as[i]; if (ms[i]) { if (g.dot(ms[i]) < 0) ms[i].set(-ms[i].x, -ms[i].y, -ms[i].z, -ms[i].w); g.slerp(ms[i], .5 * sym); } const looks = max(1, cycles) * (1 + sym); t.fromArray(S, i * 4).slerp(g, amt * k * (1 - .5 / looks) * ramp(i, 3, m - 4, 3)); if (!bi) t.premultiply(hd.setFromAxisAngle(Y, ys[i])); t.toArray(out, i * 4); }
    res.push([bi, out]);
  }
  for (const [bi, o] of res) for (let i = 0; i < m; i++) for (let d = 0; d < 4; d++) q[((a + i) * B + bi) * 4 + d] = o[i * 4 + d];
}

// Did both feet really leave the floor on screen? 1 where they did.
export function lifted(raw) {
  const { n, fps } = raw, y = (i, k) => raw.image[(i * 33 + k) * 2 + 1] * raw.h, out = new Uint8Array(n), R = round(fps * .6), sz = [];
  for (let i = 0; i < n; i++) if (raw.ok[i]) sz.push(abs(y(i, 11) + y(i, 12) - y(i, 23) - y(i, 24)) / 2); const s = median(sz) || raw.h / 5;
  const f = [[27, 29, 31], [28, 30, 32]].map(ks => { const a = smooth(Array.from({ length: n }, (_, i) => max(...ks.map(k => y(i, k)))), .8); return a.map((v, i) => { const w = a.slice(max(0, i - R), i + R + 1).sort((p, q) => q - p); return w[Math.floor(w.length * .2)] - v; }); });
  for (let i = 0; i < n; i++) out[i] = min(f[0][i], f[1][i]) > .07 * s ? 1 : 0; return out;
}

// Bring the palms together with two-bone IK on both arms, keeping the hands' own direction.
function clasp(clip, s, k) {
  const { n, fps, rig, q, root } = clip, ix = rig.index, B = rig.bones.length, S = rig.hipH / .9, [wp, wq] = fkBuffers(rig), r = round(fps * .15);
  for (let i = max(0, s.a - r); i <= min(n - 1, s.b + r); i++) {
    fk(rig, q, root, i, wp, wq); const palm = d => new V(d === 'Left' ? .085 : -.085, 0, 0).multiplyScalar(S).applyQuaternion(wq[ix[d + 'Hand']]).add(wp[ix[d + 'Hand']]);
    const L = palm('Left'), R = palm('Right'), g = R.clone().sub(L), d = g.length(), move = g.multiplyScalar(max(0, d - .05 * S) / (d || 1) * .5 * k * ramp(i, s.a, s.b, r)); if (move.lengthSq() < 1e-8) continue;
    for (const [N, sg] of [['Left', 1], ['Right', -1]]) armTo(rig, q, B, i, N, wp[ix[N + 'Hand']].clone().addScaledVector(move, sg), wp, wq);
  }
}
function armTo(rig, q, B, i, N, target, wp, wq) {
  const ix = rig.index, u = ix[N + 'Arm'], l = ix[N + 'ForeArm'], h = ix[N + 'Hand'], A = wp[u], E = wp[l], H = wp[h], a = E.distanceTo(A), b = H.distanceTo(E), d = target.clone().sub(A), D = clamp(d.length(), abs(a - b) + .01, (a + b) * .999); d.normalize();
  const pole = E.clone().sub(A); pole.addScaledVector(d, -pole.dot(d)); if (pole.lengthSq() < 1e-8) pole.set(0, -1, 0).addScaledVector(d, d.y); pole.normalize();
  const c = (a * a + D * D - b * b) / (2 * a * D), nu = d.clone().multiplyScalar(c).addScaledVector(pole, Math.sqrt(max(0, 1 - c * c))), ne = nu.clone().multiplyScalar(a), nl = d.multiplyScalar(D).sub(ne).normalize();
  const gu = new Q().setFromUnitVectors(E.clone().sub(A).normalize(), nu).multiply(wq[u]), gl = new Q().setFromUnitVectors(H.clone().sub(E).normalize(), nl).multiply(wq[l]), set = (b2, par, g) => put(q, B, i, b2, par.clone().invert().multiply(g));
  set(u, wq[rig.bones[u].parent], gu); set(l, gu, gl); set(h, gl, wq[h]);
}

// Feet that stay put during a standing action are planted, whatever the noisy 3D says.
export function plant(clip, segs) { const p = new Uint8Array(clip.n); for (const s of segs) if (s.still && !s.off) p.fill(1, s.a, s.b + 1); return p; }

// In the air only gravity acts, so the hips follow a parabola.
export function leap(root, a, b, fps, S, k) {
  const m = b - a + 1; if (m < 4) return; let s0 = 0, s1 = 0, s2 = 0, y0 = 0, y1 = 0; const g = 9.81 * S / 2, T = i => (i - a) / fps;
  for (let i = a; i <= b; i++) { const t = T(i), y = root[i * 3 + 1] + g * t * t; s0++; s1 += t; s2 += t * t; y0 += y; y1 += t * y; }
  const d = s0 * s2 - s1 * s1, c1 = (s0 * y1 - s1 * y0) / d, c0 = (y0 - c1 * s1) / s0;
  for (let i = a; i <= b; i++) { const t = T(i), w = k * min(sstep(-1, 3, i - a), sstep(-1, 3, b - i)); root[i * 3 + 1] += (c0 + c1 * t - g * t * t - root[i * 3 + 1]) * w; }
}
