// Works out what the person is doing (walking, running, standing, bowing, hands together, jumping, striking a pose)
// and uses what is known about each of those actions to correct the captured motion. Plain rules, no extra model.
import * as THREE from 'three';
import { fk, fkBuffers } from './rig.js';
import { findActions, shapeActions } from './action.js';

const V = THREE.Vector3, Q = THREE.Quaternion, { min, max, abs, hypot, round } = Math;
const clamp = (x, a, b) => min(b, max(a, x)), sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const median = a => a.length ? [...a].sort((x, y) => x - y)[a.length >> 1] : 0, DEG = 180 / Math.PI;
export const INTENTS = {
  walk: ['걷기', '여러 걸음과 양쪽 다리를 비교해 고르게 맞춤'], run: ['달리기', '여러 걸음과 양쪽 다리를 비교해 고르게 맞춤'], jump: ['점프', '중력에 맞는 포물선으로 뜨고 내려옴'],
  stand: ['서 있기', '발을 바닥에 고정하고 허리 기울기를 바로잡음'], bow: ['허리 숙이기', '발을 고정하고 허리 기울기를 바로잡음'], squat: ['몸 낮추기', '두 발을 바닥에 고정'],
  punch: ['지르기', '가장 빠른 순간을 살리고 맞는 순간 팔을 끝까지 폄'], kick: ['발차기', '맞는 순간 다리를 펴고 딛는 발을 고정'], slash: ['베기', '검이 지나는 길을 한 면 위의 매끈한 호로 정리'],
  grip: ['양손으로 쥐기', '두 손 간격을 일정하게 유지'], guard: ['겨눔 자세', '다음 공격 전까지 자세를 안정시킴'],
  roll: ['구르기', '한 방향으로 끝까지 돌고 몸이 바닥에서 뜨지 않음'], flip: ['공중제비', '한 방향으로 끝까지 돎'], spin: ['돌기', '도중에 되돌아가지 않고 한 방향으로 돎'], dodge: ['피하기', '빠르게 출발하고 멈추는 속도를 살림'],
  fall: ['쓰러지기', '몸이 바닥에서 뜨지 않음'], lie: ['누워 있기', '몸을 바닥과 나란하게 붙임'], rise: ['일어나기', '몸이 바닥에서 뜨지 않음'],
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

export function recognise(raw, vis, clip, upperOnly, combat, quick, hilt) {
  const { n, fps } = raw, S = clip.rig.hipH / .9, P = world(clip), out = []; if (n < fps * .4) return out;
  const im = (i, k) => [raw.image[(i * 33 + k) * 2] * raw.w, raw.image[(i * 33 + k) * 2 + 1] * raw.h], d2 = (a, b) => hypot(a[0] - b[0], a[1] - b[1]), md = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const ok = Array.from({ length: n }, (_, i) => i).filter(i => raw.ok[i]); if (ok.length < 5) return out;
  const size = median(ok.map(i => d2(md(im(i, 11), im(i, 12)), md(im(i, 23), im(i, 24))))) || 1, shW = median(ok.map(i => d2(im(i, 11), im(i, 12))).concat(size * .45));
  const lean = P.map(p => { const x = p.LeftUpLeg.clone().sub(p.RightUpLeg), l = hypot(x.x, x.z) || 1, d = p.Neck.clone().sub(p.Hips); return Math.atan2((-x.z * d.x + x.x * d.z) / l, d.y) * DEG; });
  const knee = (p, s) => p[s + 'Leg'].clone().sub(p[s + 'UpLeg']).angleTo(p[s + 'Foot'].clone().sub(p[s + 'Leg'])) * DEG;
  const busy = new Uint8Array(n);
  if (combat && !upperOnly) { // tumbling, falling and turning first: the other rules expect someone on their feet
    const foot = Array.from({ length: n }, (_, i) => max(...[0, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 27, 28, 31, 32].map(k => im(i, k)[1])));
    const A = findActions(raw, P, S, { lean: i => { const a = md(im(i, 11), im(i, 12)), b = md(im(i, 23), im(i, 24)); return Math.atan2(a[0] - b[0], b[1] - a[1]); }, hip: i => md(im(i, 23), im(i, 24))[0] / size * .5, air: (a, b) => { let c = 0; const p = max(0, a - 2), r = min(n - 1, b + 2); const big = max(size, ...[p, r].map(i => d2(md(im(i, 11), im(i, 12)), md(im(i, 23), im(i, 24))))); for (let i = a; i <= b; i++) if (foot[p] + (foot[r] - foot[p]) * (i - p) / (r - p) - foot[i] > big * .65) c++; /* against a floor line from before to after */ return c > (b - a) * .35; } });
    out.push(...A.list); busy.set(A.busy);
  }
  const down = (a, b) => { for (let i = max(0, a); i <= min(n - 1, b); i++) if (busy[i]) return true; return false; };
  const kicks = combat && !upperOnly ? findKicks(quick ? world(quick) : P, n, fps, S, knee) : [];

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
      if (g.length >= 3 && !down(g[0].i, g.at(-1).i) && !kicks.some(z => z.at > g[0].i - 3 && z.at < g.at(-1).i + 3) && half.every(x => x < h * 1.6 && x > h * .6)) {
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
  const striking = new Uint8Array(n);
  if (combat) {
    for (const z of kicks) if (!busy[z.at]) { out.push(z); striking.fill(1, z.a, z.b + 1); }
    fights(raw, vis, P, quick ? world(quick) : P, im, shW, busy, striking, out, S, hilt);
  }
  // Hands held together: they overlap on screen for a while and are already close in depth.
  const hc = (i, a, b) => md(im(i, a), im(i, b)), near = smooth(P.map((p, i) => d2(hc(i, 17, 19), hc(i, 18, 20)) / shW), max(.6, fps * .05));
  for (const [a, b] of runs(n, i => !busy[i] && !out.some(s => ['grip', 'guard', 'kick', 'punch', 'slash'].includes(s.type) && i >= s.a - fps * .4 && i <= s.b + fps * .4) && near[i] < .4 && P[i].LeftHand.distanceTo(P[i].RightHand) < .27 * S && P[i].LeftHand.y > P[i].Hips.y - .05 * S && min(vis[i * 33 + 15], vis[i * 33 + 16]) > .4, fps * .3)) out.push({ type: 'clasp', a, b });
  // A fast reach that stops dead: the pose at the end is the point of the move.
  for (const s of ['Left', 'Right']) {
    const rel = P.map(p => p[s + 'Hand'].clone().sub(p[s + 'Arm'])), v = smooth(rel.map((_, i) => rel[min(n - 1, i + 1)].distanceTo(rel[max(0, i - 1)]) * fps / max(1, min(n - 1, i + 1) - max(0, i - 1)) / S), max(.6, fps * .02));
    for (let i = 1; i < n - 1; i++) if (!busy[i] && v[i] > 1.9 && v[i] >= v[i - 1] && v[i] > v[i + 1]) {
      let e = i; while (e < n && v[e] > max(.45, v[i] * .2) && e - i < fps * .35) e++; if (e >= n || v[e] > max(.45, v[i] * .2)) continue;
      let z = e; while (z + 1 < n && v[z + 1] < .5 && rel[z + 1].distanceTo(rel[e]) < .07 * S) z++;
      if (z - e >= fps * .12 && !striking[i]) { out.push({ type: 'accent', a: e, b: z, side: s, from: i }); i = z; }
    }
  }
  return out.sort((x, y) => x.a - y.a);
}

// A kick: one foot leaves the floor fast, gets well above the other and the leg opens out.
function findKicks(P, n, fps, S, knee) {
  const o = []; for (const s of ['Left', 'Right']) {
    const t = s === 'Left' ? 'Right' : 'Left', up = smooth(P.map(p => (p[s + 'Foot'].y - p[t + 'Foot'].y) / S), .6), out = P.map(p => p[s + 'Foot'].distanceTo(p[s + 'UpLeg']) / (p[s + 'Foot'].distanceTo(p[s + 'Leg']) + p[s + 'Leg'].distanceTo(p[s + 'UpLeg'])));
    for (const [a, b] of runs(n, i => up[i] > .16, max(3, fps * .12))) {
      if (b - a > fps * 1.4) continue; let at = a; for (let i = a; i <= b; i++) if (up[i] * out[i] > up[at] * out[at]) at = i;
      if (!(up[at] > .56 || up[at] > .38 && out[at] > .78)) continue; let v = 0; for (let i = a; i < b; i++) v = max(v, P[i + 1][s + 'Foot'].clone().sub(P[i + 1].Hips).distanceTo(P[i][s + 'Foot'].clone().sub(P[i].Hips)) * fps / S);
      if (v > 2) o.push({ type: 'kick', a: max(0, a - round(fps * .06)), b: min(n - 1, b + round(fps * .06)), at, side: s });
    }
  } return o;
}
// Punches, thrusts, cuts, the two-handed grip and the stance between them.
function fights(raw, vis, P, F, im, shW, busy, striking, out, S, hilt) {
  const seenBy = s => { let t = 0; for (let i = 0; i < raw.n; i++) t += vis[i * 33 + (s === 'Left' ? 15 : 16)] / raw.n; return t; }, sure = { Left: seenBy('Left'), Right: seenBy('Right') };
  const { n, fps } = raw, mid = p => p.LeftArm.clone().add(p.RightArm).multiplyScalar(.5), d2 = (a, b) => hypot(a[0] - b[0], a[1] - b[1]);
  const near = smooth(P.map((p, i) => d2(im(i, 15), im(i, 16)) / shW), max(.6, fps * .05)), apart = smooth(P.map(p => p.LeftHand.distanceTo(p.RightHand) / S), max(.6, fps * .05)), done = [];
  const cuts = [];
  for (const s of ['Left', 'Right']) {
    const N = P[0], len = N[s + 'Arm'].distanceTo(N[s + 'ForeArm']) + N[s + 'ForeArm'].distanceTo(N[s + 'Hand']);
    const r = F.map(p => p[s + 'Hand'].clone().sub(mid(p))), ext = smooth(F.map(p => p[s + 'Hand'].distanceTo(p[s + 'Arm']) / len), .6), v = smooth(r.map((_, i) => { const a = max(0, i - 1), b = min(n - 1, i + 1); return r[b].distanceTo(r[a]) * fps / (b - a || 1) / S; }), max(.5, fps * .017));
    for (let i = 1; i < n - 1; i++) {
      if (busy[i] || v[i] < 1.7 || v[i] < v[i - 1] || v[i] <= v[i + 1]) continue;
      let a = i, b = i; while (a > 0 && v[a - 1] > max(.4, v[i] * .22) && i - a < fps * .4) a--; while (b < n - 1 && v[b + 1] > max(.4, v[i] * .22) && b - i < fps * .4) b++;
      if (done.some(d => d.s === s && d.a <= i && d.b >= i)) continue; done.push({ s, a, b });
      let go = 0; for (let k = a; k < b; k++) go += r[k].distanceTo(r[k + 1]) / S;
      let at = a; for (let k = a; k <= min(n - 1, b + 1); k++) if (ext[k] > ext[at]) at = k; const gain = ext[at] - min(...ext.slice(a, at + 1));
      const c0 = mid(F[a]), A = F[a][s + 'Hand'].clone().sub(c0), Bv = F[b][s + 'Hand'].clone().sub(mid(F[b])), turn = A.angleTo(Bv) * DEG, face = F[at][s + 'Hand'].clone().sub(F[at][s + 'Arm']), level = abs(face.y) / (face.length() || 1);
      // In a spin the hand comes back to where it started, so ask how far the arm swung as seen from the turning body.
      const spin = out.find(x => x.type === 'spin' && i >= x.a - fps * .1 && i <= x.b + fps * .1); let whip = 0;
      if (spin) { const h = []; for (let k = a; k <= b; k++) { const x = F[k].LeftArm.clone().sub(F[k].RightArm), l = hypot(x.x, x.z) || 1, d = F[k][s + 'Hand'].clone().sub(F[k][s + 'Arm']), side = (d.x * x.x + d.z * x.z) / l, front = (d.z * x.x - d.x * x.z) / l; if (hypot(side, front) > .35 * len) h.push(Math.atan2(side, front) * DEG); } for (const p of h) for (const q of h) whip = max(whip, 180 - abs(180 - abs(p - q))); }
      if (spin) { if (whip > 36 && ext[at] > .8 && level < .75 && v[i] > 4) cuts.push({ type: 'slash', a, b, at: i, side: s, v: v[i], go, whip }); }
      else if (gain > .2 && ext[at] > .8 && level < .6 && at - a <= fps * .45 && turn < 75) out.push({ type: 'punch', a, b: max(b, at), at, side: s, v: v[i] });
      else if (go > .45 && turn > 48 && v[i] > 2.1 && !out.some(x => ['roll', 'flip', 'fall', 'lie', 'rise'].includes(x.type) && i >= x.a - fps * .5 && i <= x.b + fps * .7)) cuts.push({ type: 'slash', a, b, at: i, side: s, v: v[i], go });
    }
  }
  // Two hands on one hilt: they stay close while they travel.
  if (hilt === 'two') out.push({ type: 'grip', a: 0, b: n - 1, told: true });
  else if (hilt !== 'none') for (const [a, b] of runs(n, i => !busy[i] && near[i] < 1 && apart[i] < .46, fps * .4)) {
    const c = i => P[i].LeftHand.clone().add(P[i].RightHand).multiplyScalar(.5).sub(mid(P[i])); let go = 0; const w = max(1, round(fps * .1)); for (let i = a; i + w <= b; i += w) go += c(i).distanceTo(c(i + w)) / S;
    if (go > .5 && cuts.some(x => x.a <= b && x.b >= a)) out.push({ type: 'grip', a, b });
  }
  const grips = out.filter(s => s.type === 'grip'), best = sure.Left > sure.Right ? 'Left' : 'Right';
  if (hilt === 'two' && abs(sure.Left - sure.Right) > .08) for (let i = cuts.length; i--;) if (cuts[i].side !== best) cuts.splice(i, 1); // the hidden hand is guesswork
  cuts.sort((x, y) => y.v * sure[y.side] ** 3 - x.v * sure[x.side] ** 3); const kept = [];
  const twin = c => cuts.some(x => x.side !== c.side && min(x.b, c.b) - max(x.a, c.a) > .5 * (c.b - c.a)); // both arms swinging apart: dancing, not cutting
  // strongest first; a much slower move of the same hand right after a cut is only the arm being drawn back
  for (const c of cuts) { if (kept.some(x => x.side === c.side && c.a >= x.at && c.a - x.b < fps * .3 && c.v < x.v * .5)) continue; const g = grips.find(x => c.at >= x.a && c.at <= x.b); if (g) { c.both = true; if (kept.some(x => x.both && x.a <= c.b && x.b >= c.a)) continue; } else if (c.whip) { if (kept.some(x => x.whip && x.a <= c.b && x.b >= c.a)) continue; } else if (c.v < 3 || c.go < .7 || twin(c)) continue; if (out.some(x => x.type === 'punch' && x.side === c.side && x.a <= c.b && x.b >= c.a)) continue; kept.push(c); }
  // lifting the sword is the wind-up, not a cut: a cut ends lower or goes across
  for (const c of kept) { const A = P[c.a][c.side + 'Hand'], Z = P[c.b][c.side + 'Hand'], dy = Z.y - A.y, flat = hypot(Z.x - A.x, Z.z - A.z); const own = P[c.b][c.side + 'UpLeg'], rest = !c.both && Z.y < own.y + .08 * S && hypot(Z.x - own.x, Z.z - own.z) < .3 * S; if (rest || dy > .25 * S && dy > flat * .8) continue; out.push(c); }
  for (const s of out) if (s.type === 'punch' || s.type === 'slash') striking.fill(1, s.a, s.b + 1);
  if (grips.length) for (let i = out.length; i--;) if (out[i].type === 'punch' && grips.some(g => out[i].at >= g.a && out[i].at <= g.b)) { const p = out[i]; p.both = true; if (P[p.at][p.side + 'Hand'].y - P[p.a][p.side + 'Hand'].y > .18 * S || out.some((x, j) => j < i && x.type === 'punch' && x.both && x.a <= p.b && x.b >= p.a)) out.splice(i, 1); }
  // Guard: both hands up in front with bent arms, or a hilt held ready, on feet set apart.
  for (let i = out.length; i--;) if (['punch', 'slash'].includes(out[i].type) && out.some(x => ['roll', 'flip', 'fall', 'lie', 'rise'].includes(x.type) && x.a <= out[i].b && x.b >= out[i].a)) out.splice(i, 1); // flailing on the way down
  const strikes = out.filter(s => ['punch', 'kick', 'slash', 'dodge'].includes(s.type)); if (!strikes.length) return;
  const bent = (p, s) => p[s + 'ForeArm'].clone().sub(p[s + 'Arm']).angleTo(p[s + 'Hand'].clone().sub(p[s + 'ForeArm'])) * DEG;
  for (const [a, b] of runs(n, i => { const p = P[i], w = hypot(p.LeftFoot.x - p.RightFoot.x, p.LeftFoot.z - p.RightFoot.z) / S; return !busy[i] && !strikes.some(s => i >= s.a && i <= s.b) && w > .22 && (grips.some(g => i >= g.a && i <= g.b) || ['Left', 'Right'].every(s => bent(p, s) > 55 && p[s + 'Hand'].y > p.Hips.y + .22 * S)); }, fps * .25)) out.push({ type: 'guard', a, b });
}

const ARMS = ['Arm', 'ForeArm', 'Hand'], LEGS = ['UpLeg', 'Leg', 'Foot'], MID = ['Spine', 'Spine1', 'Spine2', 'Neck', 'Head'];
const get = (q, B, i, b, o) => o.fromArray(q, (i * B + b) * 4), put = (q, B, i, b, o) => o.toArray(q, (i * B + b) * 4);

// Before the floor pass: joint rotations only.
export function shape(raw, clip, segs, k, upperOnly, quick, vis) {
  const { n, fps, rig, q } = clip, ix = rig.index, B = rig.bones.length, on = segs.filter(s => !s.off);
  if (!upperOnly) { level(clip, on, k); shapeActions(clip, on, k, quick); } for (const s of on) if (s.type === 'walk' || s.type === 'run') gait(clip, s, k);
  const a = new Q(), m = new Q();
  if (quick) strikes(clip, on, quick, k, vis);
  for (const s of on) if (s.type === 'accent') for (const j of ARMS) {
    const b = ix[s.side + j], r0 = max(1, round(fps * .05)); let ref = get(q, B, s.a, b, new Q()).clone(), sum = [0, 0, 0, 0];
    for (let i = s.a; i <= s.b; i++) { get(q, B, i, b, a); const g = a.dot(ref) < 0 ? -1 : 1; sum[0] += g * a.x; sum[1] += g * a.y; sum[2] += g * a.z; sum[3] += g * a.w; } m.set(...sum).normalize();
    for (let i = max(0, s.a - r0); i <= min(n - 1, s.b + r0 * 2); i++) put(q, B, i, b, get(q, B, i, b, a).slerp(m, .9 * k * (i > s.b ? ramp(i, s.a, s.b, r0 * 2) : ramp(i, s.a, s.b, r0))));
  }
  for (const s of on) if (s.type === 'clasp') clasp(clip, s, k);
}

// Strikes: give back the speed that smoothing took, open the limb at the moment of impact, clean the path of a cut.
function strikes(clip, segs, quick, k, vis) {
  const { n, fps, rig, q, root } = clip, ix = rig.index, B = rig.bones.length, S = rig.hipH / .9, [wp, wq] = fkBuffers(rig), a = new Q(), b = new Q(), r = max(1, round(fps * .07)), hits = segs.filter(s => ['punch', 'kick', 'slash'].includes(s.type));
  const w = (s, i, x = r) => ramp(i, s.a, s.b, x), each = (s, x, f) => { for (let i = max(0, s.a - x); i <= min(n - 1, s.b + x); i++) f(i, w(s, i, x)); };
  const back = new Map(), add = (j, i, v) => { const m = back.get(j) || back.set(j, new Float32Array(n)).get(j); m[i] = max(m[i], v); };
  for (const s of hits) each(s, r, (i, v) => { const L = s.type === 'kick' ? LEGS.map(j => s.side + j) : (s.both ? ['Left', 'Right'] : [s.side]).flatMap(d => ARMS.map(j => d + j)); for (const j of [...L, 'Hips', 'Spine', 'Spine1', 'Spine2']) add(j, i, v * k * (L.includes(j) ? 1 : .6)); });
  for (const [j, m] of back) for (let i = 0; i < n; i++) if (m[i]) put(q, B, i, ix[j], get(q, B, i, ix[j], a).slerp(get(quick.q, B, i, ix[j], b), m[i]));
  for (const s of hits) if (s.type !== 'slash') { // impact
    const [u, l, e] = s.type === 'kick' ? ['UpLeg', 'Leg', 'Foot'] : ARMS, leg = s.type === 'kick', x = max(1.5, fps * (leg ? .11 : .075));
    for (const d of s.both ? [] : [s.side]) for (let i = max(0, round(s.at - x * 2)); i <= min(n - 1, s.at + x * 2); i++) {
      const g = k * (leg ? .15 : .75) * Math.exp(-.5 * ((i - s.at) / x) ** 2); fk(rig, q, root, i, wp, wq); const A = wp[ix[d + u]], H = wp[ix[d + e]], full = wp[ix[d + l]].distanceTo(A) + H.distanceTo(wp[ix[d + l]]), D = H.distanceTo(A); if (D < full * .72) continue;
      limbTo(rig, q, B, i, [d + u, d + l, d + e], A.clone().addScaledVector(H.clone().sub(A).normalize(), D + (full * .985 - D) * g), wp, wq);
    }
  }
  for (const s of segs) if (s.type === 'grip') grip(clip, s, k, vis);
  for (const s of hits) if (s.type === 'slash') arc(clip, s, k);
}
// A blade travels in one plane around the shoulders: take out what sticks out of it, and even out the path inside it.
function arc(clip, s, k) {
  const { n, fps, rig, q, root } = clip, ix = rig.index, B = rig.bones.length, [wp, wq] = fkBuffers(rig), sides = s.both ? ['Left', 'Right'] : [s.side], a = max(0, s.a), b = s.b, m = b - a + 1; if (m < 4) return;
  const C = [], H = []; for (let i = a; i <= b; i++) { fk(rig, q, root, i, wp, wq); const c = wp[ix.LeftArm].clone().add(wp[ix.RightArm]).multiplyScalar(.5), h = new V(); for (const d of sides) h.add(wp[ix[d + 'Hand']]); C.push(c); H.push(h.multiplyScalar(1 / sides.length).sub(c)); }
  const o = new V(); H.forEach(h => o.add(h)); o.multiplyScalar(1 / m); const nrm = new V(), t = new V(); for (let i = 0; i < m - 1; i++) { t.crossVectors(H[i].clone().sub(o), H[i + 1].clone().sub(o)); if (t.dot(nrm) < 0) t.negate(); nrm.add(t); } // area-weighted normal
  if (nrm.length() < 1e-5) return; nrm.normalize(); const flat = H.map(h => h.clone().addScaledVector(nrm, -h.clone().sub(o).dot(nrm)));
  const sg = max(.6, fps * .025), sm = flat.map((_, i) => { const r = new V(); let W = 0; for (let j = max(0, i - 4); j <= min(m - 1, i + 4); j++) { const e = min(i, m - 1 - i), y = abs(j - i) > e ? 0 : Math.exp(-.5 * ((j - i) / sg) ** 2); r.addScaledVector(flat[j], y); W += y; } return r.multiplyScalar(1 / W); });
  for (let i = 0; i < m; i++) { const mv = sm[i].clone().sub(H[i]).multiplyScalar(.75 * k * min(1, min(i, m - 1 - i) / max(1, m * .15))); if (mv.lengthSq() < 1e-8) continue; fk(rig, q, root, a + i, wp, wq); for (const d of sides) limbTo(rig, q, B, a + i, ARMS.map(j => d + j), wp[ix[d + 'Hand']].clone().add(mv), wp, wq); }
}
// Both hands are on the same handle: same distance apart all the time, the line between them turning smoothly.
function grip(clip, s, k, vis) {
  const { n, fps, rig, q, root } = clip, ix = rig.index, B = rig.bones.length, S = rig.hipH / .9, [wp, wq] = fkBuffers(rig), D = [], T = [], r = max(2, round(fps * .1));
  for (let i = s.a; i <= s.b; i++) { fk(rig, q, root, i, wp, wq); D.push(wp[ix.LeftHand].clone().sub(wp[ix.RightHand])); T.push(wq[ix.Spine2].clone()); }
  const lens = D.map(d => d.length()).filter(x => x < .4 * S), len = lens.length > 4 ? clamp(median(lens), .09 * S, (s.told ? .16 : .24) * S) : .14 * S;
  // a hand that flew off says nothing about the handle: carry the direction, seen from the chest, over from the good frames around it
  const good = D.map((d, i) => d.length() <= .4 * S && d.length() > .02 * S ? i : -1).filter(i => i >= 0), rel = i => D[i].clone().normalize().applyQuaternion(T[i].clone().invert());
  if (good.length) { let g = 0; for (let i = 0; i < D.length; i++) { while (g < good.length && good[g] < i) g++; if (good[g] === i) continue; const a = good[max(0, g - 1)], b = good[min(good.length - 1, g)], u = b > a ? clamp((i - a) / (b - a), 0, 1) : 0; D[i] = rel(a).lerp(rel(b), u).applyQuaternion(T[i]).setLength(len); } }
  // follow the hand the camera sees better
  const tr0 = Array.from({ length: n }, (_, i) => { const l = vis[i * 33 + 15] ** 6, r2 = vis[i * 33 + 16] ** 6; return l / (l + r2 + 1e-9); }), trust = smooth(tr0, max(1, fps * .15));
  const sg = max(.7, fps * .04);
  for (let i = max(0, s.a - r); i <= min(n - 1, s.b + r); i++) {
    const c = clamp(i - s.a, 0, D.length - 1), d = new V(); for (let j = max(0, c - 8); j <= min(D.length - 1, c + 8); j++) d.addScaledVector(D[j], Math.exp(-.5 * ((j - c) / sg) ** 2) / max(.05, D[j].length())); if (d.lengthSq() < 1e-8) continue; d.setLength(len);
    fk(rig, q, root, i, wp, wq); const L = wp[ix.LeftHand], R = wp[ix.RightHand], far = L.distanceTo(R) > .4 * S, u = far ? (trust[i] > .5 ? 1 : 0) : .5 + (trust[i] - .5) * .6, mid = R.clone().addScaledVector(d, .5).lerp(L.clone().addScaledVector(d, -.5), u), c0 = mid, g = min(1, k * (s.told ? 1.25 : 1)) * ramp(i, s.a, s.b, r);
    const hl = c0.clone().addScaledVector(d, .5), hr = c0.addScaledVector(d, -.5), AL = wp[ix.LeftArm], AR = wp[ix.RightArm], reach = (AL.distanceTo(wp[ix.LeftForeArm]) + wp[ix.LeftForeArm].distanceTo(L)) * .985, v = new V();
    for (let z = 0; z < 30; z++) for (const [h, A] of [[hl, AL], [hr, AR]]) { v.copy(h).sub(A); const o = v.length() - reach; if (o > 0) { v.setLength(-o); hl.add(v); hr.add(v); } } // slide the handle to where both arms reach it
    const tl = L.clone().lerp(hl, g), tr = R.clone().lerp(hr, g); limbTo(rig, q, B, i, ARMS.map(j => 'Left' + j), tl, wp, wq); limbTo(rig, q, B, i, ARMS.map(j => 'Right' + j), tr, wp, wq);
  }
}

// Tracked bodies come out tipped forward or back by a constant amount. Upright actions show how much.
function level(clip, segs, k) {
  const { n, rig, q, root } = clip, ix = rig.index, B = rig.bones.length, [wp, wq] = fkBuffers(rig), e = [], ax = [];
  const want = { walk: 3, run: 9, stand: 1 }, at = i => { fk(rig, q, root, i, wp, wq); const x = wp[ix.LeftUpLeg].clone().sub(wp[ix.RightUpLeg]); x.y = 0; x.normalize(); const d = wp[ix.Neck].clone().sub(wp[0]); ax[i] = x; return Math.atan2(-x.z * d.x + x.x * d.z, d.y) * DEG; };
  if (segs.some(s => ['punch', 'kick', 'slash', 'grip'].includes(s.type))) return; // fighters lean on purpose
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
    for (const [N, sg] of [['Left', 1], ['Right', -1]]) limbTo(rig, q, B, i, ARMS.map(j => N + j), wp[ix[N + 'Hand']].clone().addScaledVector(move, sg), wp, wq);
  }
}
export function limbTo(rig, q, B, i, [un, ln, hn], target, wp, wq) {
  const ix = rig.index, u = ix[un], l = ix[ln], h = ix[hn], A = wp[u], E = wp[l], H = wp[h], a = E.distanceTo(A), b = H.distanceTo(E), d = target.clone().sub(A), D = clamp(d.length(), abs(a - b) + .01, (a + b) * .999); d.normalize();
  const pole = E.clone().sub(A); pole.addScaledVector(d, -pole.dot(d)); if (pole.lengthSq() < 1e-8) pole.set(0, -1, 0).addScaledVector(d, d.y); pole.normalize();
  const c = (a * a + D * D - b * b) / (2 * a * D), nu = d.clone().multiplyScalar(c).addScaledVector(pole, Math.sqrt(max(0, 1 - c * c))), ne = nu.clone().multiplyScalar(a), nl = d.multiplyScalar(D).sub(ne).normalize();
  const gu = new Q().setFromUnitVectors(E.clone().sub(A).normalize(), nu).multiply(wq[u]), gl = new Q().setFromUnitVectors(H.clone().sub(E).normalize(), nl).multiply(wq[l]), set = (b2, par, g) => put(q, B, i, b2, par.clone().invert().multiply(g));
  set(u, wq[rig.bones[u].parent], gu); set(l, gu, gl); set(h, gl, wq[h]);
}

// Feet that stay put during a standing action are planted, whatever the noisy 3D says.
export function plant(clip, segs) {
  const o = { Left: new Uint8Array(clip.n), Right: new Uint8Array(clip.n) }; for (const s of segs) if (s.still && !s.off) { o.Left.fill(1, s.a, s.b + 1); o.Right.fill(1, s.a, s.b + 1); }
  for (const s of segs) if (s.type === 'kick' && !s.off) { o[s.side].fill(0, s.a, s.b + 1); o[s.side === 'Left' ? 'Right' : 'Left'].fill(1, s.a, s.b + 1); } return o;
}

// In the air only gravity acts, so the hips follow a parabola.
export function leap(root, a, b, fps, S, k) {
  const m = b - a + 1; if (m < 4) return; let s0 = 0, s1 = 0, s2 = 0, y0 = 0, y1 = 0; const g = 9.81 * S / 2, T = i => (i - a) / fps;
  for (let i = a; i <= b; i++) { const t = T(i), y = root[i * 3 + 1] + g * t * t; s0++; s1 += t; s2 += t * t; y0 += y; y1 += t * y; }
  const d = s0 * s2 - s1 * s1, c1 = (s0 * y1 - s1 * y0) / d, c0 = (y0 - c1 * s1) / s0;
  for (let i = a; i <= b; i++) { const t = T(i), w = k * min(sstep(-1, 3, i - a), sstep(-1, 3, b - i)); root[i * 3 + 1] += (c0 + c1 * t - g * t * t - root[i * 3 + 1]) * w; }
}
