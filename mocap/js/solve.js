// Landmarks (MediaPipe 33-point world + image) -> clean joint rotations on the rig.
import * as THREE from 'three';
import { recognise, shape, plant, leap, lifted, limbTo } from './intent.js';
import { buildRig, heightOf, fk, fkBuffers, FINGERS } from './rig.js';

export const DEFAULTS = {
  intent: 80, intentOff: [], combat: true, hilt: 'auto', smooth: 50, snap: 50, depthFix: 80, footLock: 100, contactSens: 50, floor: true, height: 170, fov: 55, pitch: 0,
  root: 'full', mirror: false, upperOnly: false, loop: 0, headPitch: 0, armSpread: 0, fingers: true,
};
const V = THREE.Vector3, Q = THREE.Quaternion;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---- filters ---------------------------------------------------------------
// Weighted local-quadratic regression: zero phase, keeps peaks, bridges gaps by confidence.
export function smoothSeries(src, dim, n, sigma, weight) {
  const out = new Float32Array(src.length);
  const s = Math.max(sigma, .01), R0 = Math.max(1, Math.ceil(s * 3));
  const step = n > 40 ? Math.max(1, Math.floor(s / 3)) : 1;           // wide windows change slowly: compute some, join the rest
  for (let i = 0; i < n; i = i === n - 1 ? n : Math.min(n - 1, i + step)) {
    let R = R0, S0, S1, S2, S3, S4;
    for (;;) {                                      // widen the window across dropouts
      S0 = S1 = S2 = S3 = S4 = 0;
      for (let k = -R; k <= R; k++) {
        const j = i + k; if (j < 0 || j >= n) continue;
        const u = k / (R / 3), w = Math.exp(-.5 * u * u) * (weight ? weight[j] : 1), x = k / R;
        S0 += w; S1 += w * x; S2 += w * x * x; S3 += w * x * x * x; S4 += w * x * x * x * x;
      }
      if (S0 > .25 || R > n) break;
      R = R * 2;
    }
    const det = S0 * (S2 * S4 - S3 * S3) - S1 * (S1 * S4 - S3 * S2) + S2 * (S1 * S3 - S2 * S2);
    const edge = i < R0 || i >= n - R0 || R !== R0;
    let c0, c1, c2;
    if (!edge && Math.abs(det) > 1e-6 * S0 * S0 * S0) {
      c0 = (S2 * S4 - S3 * S3) / det; c1 = -(S1 * S4 - S2 * S3) / det; c2 = (S1 * S3 - S2 * S2) / det;
    } else {                                        // linear near the ends and across gaps
      const d = S0 * S2 - S1 * S1;
      if (d > 1e-6 * S0 * S0) { c0 = S2 / d; c1 = -S1 / d; } else { c0 = 1 / S0; c1 = 0; }
      c2 = 0;
    }
    for (let d = 0; d < dim; d++) {
      let acc = 0;
      for (let k = -R; k <= R; k++) {
        const j = i + k; if (j < 0 || j >= n) continue;
        const u = k / (R / 3), x = k / R;
        acc += Math.exp(-.5 * u * u) * (weight ? weight[j] : 1) * (c0 + c1 * x + c2 * x * x) * src[j * dim + d];
      }
      out[i * dim + d] = acc;
    }
  }
  if (step > 1) for (let i = 0; i < n - 1; i += step) { const j = Math.min(n - 1, i + step); for (let f = i + 1; f < j; f++) { const w = (f - i) / (j - i); for (let d = 0; d < dim; d++) out[f * dim + d] = out[i * dim + d] * (1 - w) + out[j * dim + d] * w; } }
  return out;
}
// Adaptive smoothing: every moment gets the widest window that still agrees with the narrower ones within the
// expected tracking noise. Holds are averaged over a long time and stop trembling; fast moves keep their timing and peaks.
// prior = typical noise of this kind of signal, k = strength (1 = normal), boost = extra tolerance per frame.
export function adapt(src, dim, n, fps, prior, k, weight, boost) {
  if (n < 4 || k <= 0) return src.slice();
  const w = new Float32Array(n), dev = new Float32Array(n), dif = [];
  for (let i = 0; i < n; i++) w[i] = weight ? weight[i] : 1;
  // noise level from second differences, kept near the prior so real motion is not mistaken for noise
  for (let i = 1; i < n - 1; i++) if (w[i - 1] > .1 && w[i] > .1 && w[i + 1] > .1) { let s = 0; for (let d = 0; d < dim; d++) s += (src[(i - 1) * dim + d] - 2 * src[i * dim + d] + src[(i + 1) * dim + d]) ** 2; dif.push(Math.sqrt(s / dim / 6)); }
  const noise = clamp(median(dif) * 1.2, prior * .6, prior * 2.2) * k;
  // single-frame misreads jump out and straight back while the frames around them are calm; a real strike is fast before and after its peak
  const gap = (a, b) => { let e = 0; for (let d = 0; d < dim; d++) e += (src[a * dim + d] - src[b * dim + d]) ** 2; return Math.sqrt(e / dim); };
  for (let i = 1; i < n - 1; i++) {
    let e = 0; for (let d = 0; d < dim; d++) e += (src[i * dim + d] - (src[(i - 1) * dim + d] + src[(i + 1) * dim + d]) / 2) ** 2; e = Math.sqrt(e / dim);
    const t = 3.5 * noise + .9 * gap(i - 1, i + 1) + .9 * Math.max(i > 1 ? gap(i - 2, i - 1) : 0, i < n - 2 ? gap(i + 1, i + 2) : 0); if (e > t) dev[i] = Math.max(.02, (t / e) ** 4);
  }
  for (let i = 0; i < n; i++) if (dev[i]) w[i] *= dev[i];
  const lv = [.45, .03 * fps, .05 * fps, .085 * fps, .14 * fps, .24 * fps, .4 * fps].filter((s, i, a) => !i || (s > a[i - 1] && s < n / 2));
  const est = lv.map(s => smoothSeries(src, dim, n, s, w)), sd = lv.map(s => noise * Math.min(1, Math.sqrt(1.1 / s))), pick = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let j = 1; for (; j < lv.length; j++) { let bad = false; for (let l = 0; l < j && !bad; l++) { let s = 0; for (let d = 0; d < dim; d++) s += (est[j][i * dim + d] - est[l][i * dim + d]) ** 2; bad = Math.sqrt(s / dim) > 1.9 * sd[l] * (boost ? boost[i] : 1); } if (bad) break; }
    pick[i] = j - 1;
  }
  const lo = pick.map((v, i) => median([pick[Math.max(0, i - 2)], pick[Math.max(0, i - 1)], v, pick[Math.min(n - 1, i + 1)], pick[Math.min(n - 1, i + 2)]])), sm = gauss(lo, 1, n, Math.max(1, fps * .07));
  const out = new Float32Array(src.length);
  for (let i = 0; i < n; i++) { const p = clamp(sm[i], 0, lv.length - 1), a = Math.floor(p), b = Math.min(lv.length - 1, a + 1), t = p - a; for (let d = 0; d < dim; d++) out[i * dim + d] = est[a][i * dim + d] * (1 - t) + est[b][i * dim + d] * t; }
  return out;
}
// Long dropouts: glide between the poses on either side, and hold the pose at the ends of the clip.
function fillGaps(a, dim, n, ok, min) {
  for (let i = 0; i < n;) {
    if (ok[i]) { i++; continue; } let j = i; while (j < n && !ok[j]) j++; const p = i - 1, q = j < n ? j : -1;
    if (j - i > min || p < 0 || q < 0) for (let k = i; k < j; k++) { const w = p < 0 ? 1 : q < 0 ? 0 : sstep(p, q, k); for (let d = 0; d < dim; d++) a[k * dim + d] = (p < 0 ? 0 : a[p * dim + d] * (1 - w)) + (q < 0 ? 0 : a[q * dim + d] * w); } i = j;
  }
}
export function gauss(src, dim, n, sigma) {
  const out = new Float32Array(src.length), R = Math.ceil(sigma * 3);
  for (let i = 0; i < n; i++) {
    let W = 0; const a = new Array(dim).fill(0);
    for (let k = -R; k <= R; k++) {
      // odd reflection at the ends keeps straight-line travel straight
      let j = i + k, e = -1; if (j < 0) { e = 0; j = Math.min(n - 1, -j); } else if (j >= n) { e = n - 1; j = Math.max(0, 2 * (n - 1) - j); }
      const w = Math.exp(-.5 * (k / sigma) ** 2); W += w;
      for (let d = 0; d < dim; d++) a[d] += w * (e < 0 ? src[j * dim + d] : 2 * src[e * dim + d] - src[j * dim + d]);
    }
    for (let d = 0; d < dim; d++) out[i * dim + d] = a[d] / W;
  }
  return out;
}
const median = a => { if (!a.length) return 0; a.sort((x, y) => x - y); return a[a.length >> 1]; };

// Rotation taking the orthonormal rest pair (d0,n0) onto (d,n); n is re-orthogonalised against d.
const _m0 = new THREE.Matrix4(), _m1 = new THREE.Matrix4(), _q = new Q();
function basis(m, d, n) {
  const x = d.clone().normalize(), y = n.clone().addScaledVector(x, -n.dot(x));
  if (y.lengthSq() < 1e-10) y.set(Math.abs(x.y) < .9 ? 0 : 1, Math.abs(x.y) < .9 ? 1 : 0, 0).addScaledVector(x, -(Math.abs(x.y) < .9 ? x.y : x.x));
  y.normalize();
  return m.makeBasis(x, y, new V().crossVectors(x, y));
}
export function aim(d0, n0, d, n) {
  basis(_m0, d0, n0); basis(_m1, d, n);
  return new Q().setFromRotationMatrix(_m1.multiply(_m0.transpose()));
}

// ---- pre-processing --------------------------------------------------------
const PAIRS = [[1, 4], [2, 5], [3, 6], [7, 8], [9, 10], [11, 12], [13, 14], [15, 16], [17, 18], [19, 20], [21, 22], [23, 24], [25, 26], [27, 28], [29, 30], [31, 32]];
const LIMBS = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];

function prepare(raw) {
  const { n } = raw, w = raw.world.slice(), im = raw.image.slice(), vis = raw.vis.slice(), ok = raw.ok;
  let flips = 0;
  // The detector sometimes swaps left and right for a few frames. Follow each limb's motion and undo it.
  const swap = (i, ps) => {
    for (const [l, r] of ps) {
      const a = i * 33 + l, b = i * 33 + r;
      for (let d = 0; d < 3; d++) [w[a * 3 + d], w[b * 3 + d]] = [w[b * 3 + d], w[a * 3 + d]];
      for (let d = 0; d < 2; d++) [im[a * 2 + d], im[b * 2 + d]] = [im[b * 2 + d], im[a * 2 + d]];
      [vis[a], vis[b]] = [vis[b], vis[a]];
    }
  };
  const asp = raw.w / raw.h;
  for (const [lo, hi, key] of [[13, 22, [13, 15]], [25, 32, [25, 27]]]) {
    const ps = PAIRS.filter(p => p[0] >= lo && p[1] <= hi), done = [], P = (i, k) => { const o = i * 33 + k; return [w[o * 3] + im[o * 2] * asp * .5, w[o * 3 + 1] + im[o * 2 + 1] * .5, w[o * 3 + 2] * .5]; };
    let p1 = -1, p2 = -1;
    for (let i = 0; i < n; i++) {
      if (!ok[i]) continue;
      if (p1 >= 0 && i - p1 <= Math.max(2, raw.fps * .15)) {
        let a = 0, b = 0; const v = p2 >= 0 && p1 - p2 === 1 ? (i - p1) * .7 : 0;
        for (const l of key) {
          const pl = P(p1, l), pr = P(p1, l + 1); if (v) { const ql = P(p2, l), qr = P(p2, l + 1); for (let d = 0; d < 3; d++) { pl[d] += (pl[d] - ql[d]) * v; pr[d] += (pr[d] - qr[d]) * v; } }
          const L = P(i, l), R = P(i, l + 1); for (let d = 0; d < 3; d++) { a += (L[d] - pl[d]) ** 2 + (R[d] - pr[d]) ** 2; b += (R[d] - pl[d]) ** 2 + (L[d] - pr[d]) ** 2; }
        }
        if (b < a * .35 && a > .02) { swap(i, ps); done.push(i); }
      }
      p2 = p1; p1 = i;
    }
    // Real glitches are brief and heal themselves; a longer run is more likely two limbs crossing.
    for (let a = 0; a < done.length;) {
      let b = a; while (b + 1 < done.length && done[b + 1] === done[b] + 1) b++;
      if (b - a + 1 > raw.fps * .15 || done[b] >= n - 2) for (let c = a; c <= b; c++) swap(done[c], ps); else flips += b - a + 1; a = b + 1;
    }
  }
  return { w, im, vis, flips };
}

// Single-camera depth is exaggerated: limbs that are flat to the camera come out bent toward it.
// A bone cannot be longer than it ever looks on screen, so cap each bone's depth by its best on-screen length.
const UP = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];
const CHAIN = [
  [[23, 24], [11, 12], UP], [[11], [13], [13, 15, 17, 19, 21]], [[12], [14], [14, 16, 18, 20, 22]], [[13], [15], [15, 17, 19, 21]], [[14], [16], [16, 18, 20, 22]],
  [[23], [25], [25, 27, 29, 31]], [[24], [26], [26, 28, 30, 32]], [[25], [27], [27, 29, 31]], [[26], [28], [28, 30, 32]],
];
function limitDepth(X, vis, ok, n, k) {
  const at = (i, ks, d) => ks.reduce((s, j) => s + X[(i * 33 + j) * 3 + d], 0) / ks.length;
  const best = CHAIN.map(([a, b]) => {
    const flat = [], full = [];
    for (let i = 0; i < n; i++) {
      if (!ok[i] || [...a, ...b].some(j => vis[i * 33 + j] < .5)) continue;
      const x = at(i, b, 0) - at(i, a, 0), y = at(i, b, 1) - at(i, a, 1), z = at(i, b, 2) - at(i, a, 2); flat.push(Math.hypot(x, y)); full.push(Math.hypot(x, y, z));
    }
    if (flat.length < 5) return 0; flat.sort((p, q) => p - q); return Math.max(flat[Math.floor(flat.length * .95)], median(full) * .84);
  });
  for (const [p, q] of [[1, 2], [3, 4], [5, 6], [7, 8]]) best[p] = best[q] = Math.max(best[p], best[q]); // left and right match
  CHAIN.forEach(([a, b, move], c) => {
    const L = best[c]; if (!L) return;
    for (let i = 0; i < n; i++) {
      const x = at(i, b, 0) - at(i, a, 0), y = at(i, b, 1) - at(i, a, 1), z = at(i, b, 2) - at(i, a, 2), cap = Math.sqrt(Math.max(0, L * L - x * x - y * y)), over = Math.abs(z) - cap;
      if (over > 0) { const dz = -Math.sign(z) * over * k; for (const j of move) X[(i * 33 + j) * 3 + 2] += dz; }
    }
  });
}

export function legsVisible(raw) {
  const a = []; for (let i = 0; i < raw.n; i++) if (raw.ok[i]) a.push(Math.min(raw.vis[i * 33 + 25], raw.vis[i * 33 + 26]) + Math.max(raw.vis[i * 33 + 27], raw.vis[i * 33 + 28]));
  return a.length ? median(a) / 2 : 0;
}

// ---- main ------------------------------------------------------------------
export function solve(raw, params = {}, contactEdit = null) {
  const P = { ...DEFAULTS, ...params }, { n, fps } = raw;
  const pre = prepare(raw), amt = P.smooth / 50, sigma = Math.max(.01, P.smooth * .7 / 100) ** 1.4 * .16 * fps + .3;

  // 1. Confidence-weighted smoothing of every landmark.
  const X = new Float32Array(n * 99), I = new Float32Array(n * 66);
  // What the picture says: how fast each point really moves on screen, in body sizes per second.
  const size = median(Array.from({ length: n }, (_, i) => i).filter(i => raw.ok[i]).map(i => { const g = (a, b, d) => pre.im[(i * 33 + a) * 2 + d] + pre.im[(i * 33 + b) * 2 + d], y = (g(11, 12, 1) - g(23, 24, 1)) / 2 * raw.h; return Math.hypot((g(11, 12, 0) - g(23, 24, 0)) / 2 * raw.w, y); })) || raw.h / 4;
  for (let k = 0; k < 33; k++) {
    const w = new Float32Array(n), a = new Float32Array(n * 3), b = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      w[i] = raw.ok[i] ? .03 + pre.vis[i * 33 + k] ** 2 : 1e-7;
      for (let d = 0; d < 3; d++) a[i * 3 + d] = pre.w[(i * 33 + k) * 3 + d];
      for (let d = 0; d < 2; d++) b[i * 2 + d] = pre.im[(i * 33 + k) * 2 + d];
    }
    // depth is much noisier than the picture plane, so it is judged on its own
    const xy = new Float32Array(n * 2), z = new Float32Array(n); for (let i = 0; i < n; i++) { xy[i * 2] = a[i * 3]; xy[i * 2 + 1] = a[i * 3 + 1]; z[i] = a[i * 3 + 2]; }
    const pic = smoothSeries(b, 2, n, .05 * fps, w), sp = new Float32Array(n), D = Math.max(1, Math.round(fps * .07)), by = new Float32Array(n), bz = new Float32Array(n);
    for (let i = 0; i < n; i++) { const p = Math.max(0, i - D), r = Math.min(n - 1, i + D); sp[i] = Math.hypot((pic[r * 2] - pic[p * 2]) * raw.w, (pic[r * 2 + 1] - pic[p * 2 + 1]) * raw.h) / size * fps / Math.max(1, r - p); }
    const vs = gauss(Float32Array.from({ length: n }, (_, i) => pre.vis[i * 33 + k]), 1, n, fps * .1), ss = gauss(sp, 1, n, fps * .1); // still on screen: doubt sudden depth changes; fast on screen: smooth less
    for (let i = 0; i < n; i++) { const still = P.light ? 0 : 1 - sstep(.15, .7, ss[i]), fast = sstep(.8, 2.2, ss[i]), hid = 1 - sstep(.45, .9, vs[i]); by[i] = 1 + .6 * still - .7 * fast + 1.2 * hid; bz[i] = 1 + (k < 13 || k === 23 || k === 24 ? .2 : 3) * still - .7 * fast + 1.6 * hid; } // hidden points are guesses; a bow is mostly depth, so the trunk is trusted more
    const sa = adapt(xy, 2, n, fps, .006, amt, w, by), sz = adapt(z, 1, n, fps, .014, amt, w, bz), sb = adapt(b, 2, n, fps, .0025, amt, w, by);
    for (let i = 0; i < n; i++) {
      X[(i * 33 + k) * 3] = sa[i * 2]; X[(i * 33 + k) * 3 + 1] = sa[i * 2 + 1]; X[(i * 33 + k) * 3 + 2] = sz[i];
      for (let d = 0; d < 2; d++) I[(i * 33 + k) * 2 + d] = sb[i * 2 + d];
    }
  }

  fillGaps(X, 99, n, raw.ok, fps * .2); fillGaps(I, 66, n, raw.ok, fps * .2);
  if (P.depthFix) limitDepth(X, pre.vis, raw.ok, n, P.depthFix / 100);

  // 2. Camera-space translation: least squares so the 3D pose reprojects on the image.
  const f = .5 * Math.max(raw.w, raw.h) / Math.tan(P.fov * Math.PI / 360);
  const trans = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    let a00 = 0, a02 = 0, a12 = 0, a22 = 0, b0 = 0, b1 = 0, b2 = 0;
    for (let k = 0; k < 33; k++) {
      if (k > 0 && k < 11 && k !== 7 && k !== 8) continue;
      const w = (.02 + pre.vis[i * 33 + k] ** 2) * (LIMBS.includes(k) ? 1 : .4), o = (i * 33 + k);
      const u = (I[o * 2] - .5) * raw.w / f, v = (I[o * 2 + 1] - .5) * raw.h / f, x = X[o * 3], y = X[o * 3 + 1], z = X[o * 3 + 2];
      const r = u * z - x, s = v * z - y;           // tx - u*tz = r ; ty - v*tz = s
      a00 += w; a02 -= w * u; a12 -= w * v; a22 += w * (u * u + v * v); b0 += w * r; b1 += w * s; b2 -= w * (u * r + v * s);
    }
    const tz = (b2 - a02 * b0 / a00 - a12 * b1 / a00) / Math.max(1e-6, a22 - a02 * a02 / a00 - a12 * a12 / a00);
    trans[i * 3 + 2] = tz;
    trans[i * 3] = (b0 - a02 * tz) / a00; trans[i * 3 + 1] = (b1 - a12 * tz) / a00;
  }
  { // depth is the noisiest axis: filter it harder, then refit x/y on the same viewing ray
    const z = new Float32Array(n); for (let i = 0; i < n; i++) z[i] = trans[i * 3 + 2];
    const zs = gauss(z, 1, n, Math.max(sigma * 2, fps * .12));
    for (let i = 0; i < n; i++) { const r = zs[i] / (z[i] || 1); trans[i * 3] *= r; trans[i * 3 + 1] *= r; trans[i * 3 + 2] = zs[i]; }
  }

  // To Y-up, facing camera = +Z, optional camera pitch correction, optional mirroring.
  const cp = Math.cos(P.pitch * Math.PI / 180), sp = Math.sin(P.pitch * Math.PI / 180), mx = P.mirror ? -1 : 1;
  const conv = (x, y, z, o) => { const Y = -y, Z = -z; return o.set(mx * x, Y * cp - Z * sp, Y * sp + Z * cp); };
  const pair = new Int32Array(33).map((_, k) => k);
  if (P.mirror) for (const [l, r] of PAIRS) { pair[l] = r; pair[r] = l; }
  const at = (i, k, o = new V()) => { const p = (i * 33 + pair[k]) * 3; return conv(X[p], X[p + 1], X[p + 2], o); };

  // 3. Body proportions: medians over confident frames, symmetric.
  const seg = (a, b, a2, b2) => {
    const r = [];
    for (let i = 0; i < n; i++) if (raw.ok[i]) for (const [p, q] of [[a, b], [a2, b2]]) if (Math.min(pre.vis[i * 33 + p], pre.vis[i * 33 + q]) > .4) r.push(at(i, p).distanceTo(at(i, q)));
    if (r.length < 3) for (let i = 0; i < n; i++) r.push(at(i, a).distanceTo(at(i, b)));
    return Math.max(.02, median(r));
  };
  const mid = (i, a, b) => at(i, a).add(at(i, b)).multiplyScalar(.5);
  const mids = (a, b, c, d) => { const r = []; for (let i = 0; i < n; i++) if (raw.ok[i]) r.push(mid(i, a, b).distanceTo(mid(i, c, d))); return median(r); };
  const L = {
    hipW: seg(23, 24, 23, 24) / 2, torso: mids(11, 12, 23, 24), shW: seg(11, 12, 11, 12) / 2, upArm: seg(11, 13, 12, 14), foreArm: seg(13, 15, 14, 16),
    thigh: seg(23, 25, 24, 26), shin: seg(25, 27, 26, 28), foot: seg(29, 31, 30, 32), ear: clamp(mids(7, 8, 11, 12), .14, .3),
  };
  L.torso = clamp(L.torso, .3, .75); L.hipW = clamp(L.hipW, .07, .16); L.shW = clamp(L.shW, .11, .24); L.foot = clamp(L.foot, .16, .32); L.hand = L.foreArm * .36;
  if (P.upperOnly) { L.thigh = L.torso * .86; L.shin = L.torso * .82; L.foot = .24; }
  const scale = P.height / 100 / heightOf(L);
  for (const k in L) L[k] *= scale;
  if (P.lengths) Object.assign(L, P.lengths);                    // live preview keeps one body size
  const rig = buildRig(L), B = rig.bones.length, ix = rig.index;

  // 4. Orientation per frame. "Poles" are bend normals, filtered in time so straight limbs don't spin.
  const mk = () => Array.from({ length: n }, () => null);
  const gq = Array.from({ length: n }, () => ({})), poles = {}, dirs = {};
  const AX = new V(1, 0, 0), AY = new V(0, 1, 0), AZ = new V(0, 0, 1);
  const hq = new Q().setFromAxisAngle(AX, P.headPitch * Math.PI / 180);
  for (let i = 0; i < n; i++) {
    const g = gq[i], hx = at(i, 23).sub(at(i, 24)), sx = at(i, 11).sub(at(i, 12));
    const up = mid(i, 11, 12).sub(mid(i, 23, 24)).normalize();
    let hup = up;
    if (!P.upperOnly) {
      const th = mid(i, 23, 24).sub(mid(i, 25, 26)).normalize(), k = .2 * sstep(.2, .8, th.dot(up));
      hup = up.clone().lerp(th, k).normalize();
    }
    g.hips = aim(AY, AX, hup, hx); g.chest = aim(AY, AX, up, sx);
    if (P.upperOnly) { const fw = AZ.clone().applyQuaternion(g.hips); fw.y = 0; g.hips = aim(AY, AZ, AY, fw); }
    const em = mid(i, 7, 8), fwd = at(i, 0).lerp(mid(i, 2, 5), .5).sub(em), ex = at(i, 7).sub(at(i, 8));
    g.head = aim(AX, AZ, ex, fwd).multiply(hq);
  }
  const NEUT = { arm: s => [new V(s, 0, 0), new V(0, -s, 0)], leg: () => [new V(0, -1, 0), new V(1, 0, 0)] };
  const spread = P.armSpread * Math.PI / 180;
  for (const [S, s, a, b, c, kind] of [['Left', 1, 11, 13, 15, 'arm'], ['Right', -1, 12, 14, 16, 'arm'], ['Left', 1, 23, 25, 27, 'leg'], ['Right', -1, 24, 26, 28, 'leg']]) {
    const [d0, n0] = NEUT[kind](s), pole = new Float32Array(n * 3), U = [], F = [];
    for (let i = 0; i < n; i++) {
      const u = at(i, b).sub(at(i, a)).normalize(), l = at(i, c).sub(at(i, b)).normalize();
      if (kind === 'arm' && spread) { const q = new Q().setFromAxisAngle(new V(0, 0, s).applyQuaternion(gq[i].chest), spread); u.applyQuaternion(q); l.applyQuaternion(q); }
      U.push(u); F.push(l);
      const nn = new V().crossVectors(u, l), sn = nn.length(), w = sstep(.12, .45, sn);
      nn.divideScalar(sn || 1);
      let def;
      if (kind === 'arm') {
        const pd = d0.clone().applyQuaternion(gq[i].chest);
        def = n0.clone().applyQuaternion(gq[i].chest).applyQuaternion(_q.setFromUnitVectors(pd, u));
      } else {
        // the shin and foot always stand at an angle, whatever the thigh does (a tucked thigh can point the same way as the foot)
        const foot = at(i, s > 0 ? 31 : 32).sub(at(i, s > 0 ? 29 : 30)).normalize();
        def = new V().crossVectors(l, foot.negate()).normalize().multiplyScalar(.5).add(AX.clone().applyQuaternion(gq[i].hips).multiplyScalar(.5));
        if (nn.dot(def) < 0) nn.multiplyScalar(-.2);        // knees never bend backwards
      }
      nn.multiplyScalar(w).addScaledVector(def, .12 + .3 * (1 - w));
      pole.set([nn.x, nn.y, nn.z], i * 3);
    }
    const ps = gauss(pole, 3, n, Math.max(1, fps * .06 + sigma * .5));
    dirs[S + kind] = [U, F]; poles[S + kind] = ps;
    for (let i = 0; i < n; i++) {
      const nrm = new V(ps[i * 3], ps[i * 3 + 1], ps[i * 3 + 2]);
      gq[i][S + kind + 'U'] = aim(d0, n0, U[i], nrm); gq[i][S + kind + 'L'] = aim(d0, n0, F[i], nrm);
    }
  }

  // Hands: use finger tracking where it exists, otherwise the coarse hand points of the body model.
  const hand = {};
  for (const [S, s, wr, pk, id] of [['Left', 1, 15, 17, 19], ['Right', -1, 16, 18, 20]]) {
    const src = P.mirror ? (S === 'Left' ? 'R' : 'L') : S[0], H = raw.hands?.[src], hv = raw.handOk?.[src];
    const cover = hv ? hv.reduce((a, b) => a + b, 0) / n : 0, use = P.fingers && cover > .12;
    let hs = null;
    if (use) { const w = new Float32Array(n); for (let i = 0; i < n; i++) w[i] = hv[i] ? 1 : 1e-6; hs = smoothSeries(H, 63, n, sigma * 1.1 + .4, w); fillGaps(hs, 63, n, hv, fps * .2); }
    const hp = (i, k) => { const o = (i * 21 + k) * 3; return conv(hs[o], hs[o + 1], hs[o + 2], new V()); };
    const near = new Float32Array(n);                // how close the nearest real detection is
    if (use) { for (let i = 0; i < n; i++) near[i] = hv[i]; for (let i = 0; i < n; i++) { let d = 1e9; for (let k = 0; k < fps * .6; k++) if (hv[i - k] || hv[i + k]) { d = k; break; } near[i] = 1 - sstep(fps * .2, fps * .6, d); } }
    const d0 = new V(s, 0, 0);
    hand[S] = { hp, near, use };
    for (let i = 0; i < n; i++) {
      const g = gq[i];
      const pd = at(i, id).lerp(at(i, pk), .5).sub(at(i, wr)), pa = at(i, id).sub(at(i, pk));
      // The body model's hand points are rough: pull them toward the forearm line.
      const fore = dirs[S + 'arm'][1][i];
      let q = aim(d0, AZ, pd.normalize().lerp(fore, .35), pa);
      if (use && near[i] > 0) q.slerp(aim(d0, AZ, hp(i, 9).sub(hp(i, 0)), hp(i, 5).sub(hp(i, 17))), near[i]);
      // clamp wrist to a plausible range around the forearm
      const rel = g[S + 'armL'].clone().invert().multiply(q), sw = new V(s, 0, 0).applyQuaternion(rel);
      const swing = new Q().setFromUnitVectors(d0, sw), tw = swing.clone().invert().multiply(rel);
      let ta = 2 * Math.atan2(tw.x, tw.w); if (ta > Math.PI) ta -= 2 * Math.PI; if (ta < -Math.PI) ta += 2 * Math.PI;
      ta = clamp(ta, -1.9, 1.9);
      const sa = 2 * Math.acos(clamp(swing.w, -1, 1)); if (sa > 1.25) swing.slerp(new Q(), 1 - 1.25 / sa);
      g[S + 'tw'] = ta; g[S + 'sw'] = swing;
    }
    const t = new Float32Array(n); for (let i = 0; i < n; i++) t[i] = gq[i][S + 'tw'];
    const ts = gauss(t, 1, n, Math.max(1, sigma));
    for (let i = 0; i < n; i++) {                    // share the roll between forearm and wrist
      const g = gq[i], half = new Q().setFromAxisAngle(AX, ts[i] * .5);
      const full = g[S + 'armL'].clone();
      g[S + 'hand'] = full.clone().multiply(g[S + 'sw']).multiply(half).multiply(half);
      g[S + 'armL'] = full.multiply(half);
    }
  }

  // 5. Compose local rotations.
  const q = new Float32Array(n * B * 4), G = rig.bones.map(() => new Q()), tmp = new Q();
  const relaxed = { Thumb: [.1, .15, .1], Index: [.18, .25, .15], Middle: [.24, .32, .2], Ring: [.3, .36, .2], Pinky: [.34, .36, .2] };
  const LMF = { Thumb: [1, 2, 3, 4], Index: [5, 6, 7, 8], Middle: [9, 10, 11, 12], Ring: [13, 14, 15, 16], Pinky: [17, 18, 19, 20] };
  for (let i = 0; i < n; i++) {
    const g = gq[i], set = (name, qq) => { G[ix[name]].copy(qq); };
    set('Hips', g.hips);
    set('Spine', g.hips.clone().slerp(g.chest, .33)); set('Spine1', g.hips.clone().slerp(g.chest, .7)); set('Spine2', g.chest);
    const rel = g.chest.clone().invert().multiply(g.head), ang = 2 * Math.acos(clamp(Math.abs(rel.w), 0, 1));
    const head = ang > 1.4 ? g.chest.clone().slerp(g.head, 1.4 / ang) : g.head;
    set('Neck', g.chest.clone().slerp(head, .45)); set('Head', head); set('HeadTop_End', head);
    for (const [S, s] of [['Left', 1], ['Right', -1]]) {
      set(S + 'Shoulder', g.chest); set(S + 'Arm', g[S + 'armU']); set(S + 'ForeArm', g[S + 'armL']); set(S + 'Hand', g[S + 'hand']);
      const h = hand[S];
      for (const F of FINGERS) for (let k = 1; k <= 4; k++) {
        const b = ix[`${S}Hand${F}${k}`], par = G[rig.bones[b].parent];
        G[b].copy(par); if (k === 4) continue;
        const ax = F === 'Thumb' ? new V(0, -s * .8, -s * .2).normalize() : new V(0, 0, -s);
        const rq = par.clone().multiply(tmp.setFromAxisAngle(ax, relaxed[F][k - 1]));
        if (h.use && h.near[i] > 0) {
          const rd = rig.bones[ix[`${S}Hand${F}${k + 1}`]].off.clone().normalize();
          const dir = h.hp(i, LMF[F][k]).sub(h.hp(i, LMF[F][k - 1])).normalize();
          const ld = dir.applyQuaternion(par.clone().invert()), sw = new Q().setFromUnitVectors(rd, ld), a = 2 * Math.acos(clamp(sw.w, -1, 1));
          if (a > 1.75) sw.slerp(new Q(), 1 - 1.75 / a);
          rq.slerp(par.clone().multiply(sw), h.near[i]);
        }
        G[b].copy(rq);
      }
      if (P.upperOnly) for (const b of ['UpLeg', 'Leg', 'Foot', 'ToeBase', 'Toe_End']) set(S + b, g.hips);
      else {
        set(S + 'UpLeg', g[S + 'legU']); set(S + 'Leg', g[S + 'legL']);
        const hl = s > 0 ? 29 : 30, fd = at(i, hl + 2).sub(at(i, hl)).normalize(), nx = AX.clone().applyQuaternion(g[S + 'legL']);
        const fq = aim(AZ, AX, fd, nx); g[S + 'foot'] = fq;
        set(S + 'Foot', fq); set(S + 'ToeBase', fq); set(S + 'Toe_End', fq);
      }
    }
    for (let b = 0; b < B; b++) {
      const p = rig.bones[b].parent; tmp.copy(G[b]); if (p >= 0) tmp.premultiply(G[p].clone().invert());
      q.set([tmp.x, tmp.y, tmp.z, tmp.w], (i * B + b) * 4);
    }
  }
  const root = new Float32Array(n * 3), o = new V();
  for (let i = 0; i < n; i++) {
    const m = at(i, 23).add(at(i, 24)).multiplyScalar(.5);
    conv(trans[i * 3], trans[i * 3 + 1], trans[i * 3 + 2], o).add(m).multiplyScalar(scale); root.set([o.x, o.y, o.z], i * 3);
  }
  const clip = { n, fps, rig, q, root, intents: [], contacts: { L: new Uint8Array(n), R: new Uint8Array(n) }, info: { flips: pre.flips, scale } };
  if (P.upperOnly) { for (let i = 0; i < n; i++) root.set([0, rig.hipH, 0], i * 3); }
  const quick = P.intent > 0 && P.combat ? solve(raw, { ...P, intent: 0, snap: 0, smooth: P.smooth * .35, lengths: L, light: true }) : null; // barely smoothed copy, for strikes
  steady(clip, P);
  if (P.intent > 0) { // understand the action, then correct it with what is known about that action
    clip.intents = recognise(raw, pre.vis, clip, P.upperOnly, P.combat, quick, P.hilt); for (const s of clip.intents) s.off = P.intentOff.includes(s.type);
    clip.lift = lifted(raw);
    shape(raw, clip, clip.intents, P.intent / 100, P.upperOnly, quick, pre.vis); fixSigns(clip);
  }
  if (!P.upperOnly && !P.light) ground(clip, P, contactEdit);
  delete clip.lift; fixSigns(clip);
  return clip;
}

// Second pass on the joint rotations: calm what is left of the tremble, then let real holds stand still.
const CORE = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', ...['Left', 'Right'].flatMap(s => ['Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot'].map(b => s + b))];
function steady(clip, P) {
  const { n, fps, rig, q } = clip, B = rig.bones.length; if (n < 6) return; fixSigns(clip);
  for (const name of CORE) {
    const b = rig.index[name], a = new Float32Array(n * 4); for (let i = 0; i < n; i++) for (let d = 0; d < 4; d++) a[i * 4 + d] = q[(i * B + b) * 4 + d];
    let s = adapt(a, 4, n, fps, /Hand|Foot|Head/.test(name) ? .009 : .005, P.smooth / 50); const norm = () => { for (let i = 0; i < n; i++) { const l = Math.hypot(s[i * 4], s[i * 4 + 1], s[i * 4 + 2], s[i * 4 + 3]) || 1; for (let d = 0; d < 4; d++) s[i * 4 + d] /= l; } }; norm();
    if (P.snap > 0) { s = hold(s, 4, n, fps, .06, .045, P.snap / 100); norm(); }
    for (let i = 0; i < n; i++) for (let d = 0; d < 4; d++) q[(i * B + b) * 4 + d] = s[i * 4 + d];
  }
}
// Stretches that barely move (speed below v per second, staying within r) settle onto one pose.
function hold(s, dim, n, fps, v, r, k) {
  const out = s.slice(), acc = new Float32Array(s.length), W = new Float32Array(n), D = Math.max(1, Math.round(fps * .1)), bl = Math.max(2, Math.round(fps * .13));
  const dist = (i, j) => { let e = 0; for (let d = 0; d < dim; d++) e += (s[i * dim + d] - s[j * dim + d]) ** 2; return Math.sqrt(e); };
  const calm = i => { const a = Math.max(0, i - D), b = Math.min(n - 1, i + D); return dist(a, b) * fps / (b - a) < v; };
  for (let i = 0; i < n;) {
    if (!calm(i)) { i++; continue; } let j = i + 1; while (j < n && calm(j) && dist(i, j) < r) j++;
    if (j - i >= fps * .2) {
      const m = new Float32Array(dim); for (let t = i; t < j; t++) for (let d = 0; d < dim; d++) m[d] += s[t * dim + d] / (j - i);
      for (let t = Math.max(0, i - bl); t < Math.min(n, j + bl); t++) { const w = t < i ? sstep(0, 1, (t - i + bl) / bl) : t >= j ? sstep(0, 1, (j + bl - 1 - t) / bl) : 1, e = t < i ? i : t >= j ? j - 1 : t; W[t] += w; for (let d = 0; d < dim; d++) acc[t * dim + d] += w * (m[d] - s[e * dim + d]); }
    }
    i = j;
  }
  for (let i = 0; i < n; i++) for (let d = 0; d < dim; d++) out[i * dim + d] += k * acc[i * dim + d] / Math.max(1, W[i]);
  return out;
}

// ---- floor, foot contacts, foot lock ---------------------------------------
function ground(clip, P, edit) {
  const { n, fps, rig, q, root } = clip, ix = rig.index, B = rig.bones.length, [wp, wq] = fkBuffers(rig);
  const S = rig.hipH / .9, FT = {};
  const heelOff = new V(0, -rig.ankleH, -rig.L.foot * .24), ballOff = new V(0, -rig.ankleH, rig.L.foot * .5);
  for (const s of ['Left', 'Right']) FT[s] = { heel: new Float32Array(n * 3), ball: new Float32Array(n * 3) };
  if (P.floor) levelFeet(clip);
  const low = new Float32Array(n), rest = clip.intents.filter(s => s.type === 'lie' && !s.off), rl = fps * .25, lying = i => rest.reduce((m, s) => Math.max(m, Math.min(sstep(-rl, 0, i - s.a), sstep(-rl, 0, s.b - i))), 0);
  const body = [['Hips', .1], ['LeftLeg', .05], ['RightLeg', .05], ['LeftHand', .02], ['RightHand', .02], ['LeftForeArm', .04], ['RightForeArm', .04], ['Spine2', .11], ['Head', .06]];
  for (let i = 0; i < n; i++) {
    fk(rig, q, root, i, wp, wq); let m = 1e9;
    for (const s of ['Left', 'Right']) for (const [k, off] of [['heel', heelOff], ['ball', ballOff]]) {
      const p = off.clone().applyQuaternion(wq[ix[s + 'Foot']]).add(wp[ix[s + 'Foot']]); FT[s][k].set([p.x, p.y, p.z], i * 3); m = Math.min(m, p.y);
    }
    for (const [b, r] of body) m = Math.min(m, wp[ix[b]].y - r * S);
    // Lying down, the trunk rests on the floor; a leg or hand that pokes through it is an error and is lifted below.
    const w = lying(i); low[i] = w > 0 ? m + (Math.min(wp[ix.Hips].y - .1 * S, wp[ix.Spine2].y - .11 * S) - m) * w : m;
  }
  // Floor = smoothed lower envelope; the window is longer than a normal jump, so jumps survive.
  const env = new Float32Array(n), R = Math.round(fps * .5);
  for (let i = 0; i < n; i++) { let m = 1e9; for (let k = Math.max(0, i - R); k <= Math.min(n - 1, i + R); k++) m = Math.min(m, low[k]); env[i] = m; }
  let fl = gauss(env, 1, n, fps * .25); const leaps = [], still = plant(clip, clip.intents);
  if (P.floor) { // off the ground only counts as a jump if height and air time agree (h = g*T^2/8); otherwise it is drift
    const thr = .025 * S, air = low.map((v, i) => v - fl[i]), keep = new Float32Array(n);
    for (let i = 0; i < n;) {
      if (air[i] <= thr) { i++; continue; } let j = i, top = 0; while (j < n && air[j] > thr) top = Math.max(top, air[j++]);
      const T = (j - i) / fps, h = 9.81 * T * T / 8; if (T < 1 && top > .05 * S && top > h * .3 && (i > 0 && j < n || T < .4)) { const run = clip.intents.some(s => (s.type === 'walk' || s.type === 'run') && s.a < j && s.b > i), held = clip.intents.some(s => !s.off && (['roll', 'fall', 'lie', 'rise'].includes(s.type) || s.type === 'spin' && top < .22 * S) && s.a < j && s.b >= i), seen = !clip.lift || clip.lift.subarray(i, j).some(Boolean); if (!held && (run || seen)) keep.fill(1, i, j); if (T > .2 && !run && !held && seen) leaps.push([i, j - 1]); } i = j;
    }
    const ks = gauss(keep, 1, n, fps * .05), raw = gauss(low, 1, n, fps * .04); fl = fl.map((v, i) => v + (raw[i] - v) * (1 - clamp(ks[i] * 1.6, 0, 1)));
  }
  if (!P.floor) { const m = median(Array.from(env)); fl = fl.map(() => m); }
  for (let i = 0; i < n; i++) {
    root[i * 3 + 1] -= fl[i];
    for (const s of ['Left', 'Right']) for (const k of ['heel', 'ball']) FT[s][k][i * 3 + 1] -= fl[i];
  }

  // Contacts: near the floor and slow. Depth speed counts less because it is noisier.
  const k = P.contactSens / 50, hT = .055 * S * (.5 + .5 * k), vT = .55 * S * k;
  const speed = (a, i) => { const p = Math.max(0, i - 1), r = Math.min(n - 1, i + 1), dt = (r - p) / fps || 1; return Math.hypot(a[r * 3] - a[p * 3], a[r * 3 + 1] - a[p * 3 + 1], .6 * (a[r * 3 + 2] - a[p * 3 + 2])) / dt; };
  const slow = gauss(root, 3, n, fps * .2);
  for (const s of ['Left', 'Right']) {
    const c = clip.contacts[s[0]], { heel, ball } = FT[s]; let on = 0;
    for (let i = 0; i < n; i++) {
      const h = Math.min(heel[i * 3 + 1], ball[i * 3 + 1]), sp = Math.min(speed(heel, i), speed(ball, i)), g = on ? 1.4 : 1;
      on = c[i] = h < hT * g && sp < Math.max(vT, .5 * k * speed(slow, i)) * g ? 1 : 0; // a planted foot is slow compared with the body
    }
    const min = Math.max(2, Math.round(fps * .08));
    for (const val of [0, 1]) for (let i = 0; i < n;) { let j = i; while (j < n && c[j] === c[i]) j++; if (c[i] === val && j - i < min && i > 0 && j < n) c.fill(1 - val, i, j); i = j; }
    for (let i = 0; i < n; i++) if (still[s][i] && Math.min(heel[i * 3 + 1], ball[i * 3 + 1]) < hT * 2) c[i] = 1;
    if (edit) for (let i = 0; i < n; i++) if (edit[s[0]][i] >= 0) c[i] = edit[s[0]][i];
  }

  // Root travel: slow part from the camera estimate, fast part from planted feet.
  const lock = P.footLock / 100;
  if (n > 4) {
    const integ = new Float32Array(n * 2);
    for (let i = 1; i < n; i++) for (const [d, a] of [[0, 0], [1, 2]]) {
      let v = 0, w = 0;
      for (const s of ['Left', 'Right']) if (clip.contacts[s[0]][i] && clip.contacts[s[0]][i - 1]) {
        const c = FT[s].heel[i * 3 + 1] < FT[s].ball[i * 3 + 1] - .01 ? FT[s].heel : FT[s].ball;
        v -= (c[i * 3 + a] - root[i * 3 + a]) - (c[i * 3 - 3 + a] - root[i * 3 - 3 + a]); w++;
      }
      const cam = root[i * 3 + a] - root[i * 3 - 3 + a];
      integ[i * 2 + d] = integ[i * 2 - 2 + d] + (w ? cam + (v / w - cam) * lock : cam);
    }
    const cam2 = new Float32Array(n * 2); for (let i = 0; i < n; i++) { cam2[i * 2] = root[i * 3]; cam2[i * 2 + 1] = root[i * 3 + 2]; }
    // sideways travel is well observed by the camera, depth is not: trust the feet for longer there
    const lp = src => { const p = gauss(src, 2, n, Math.min(fps, n / 5)), r = gauss(src, 2, n, Math.min(fps * 3, n / 3)); for (let i = 0; i < n; i++) p[i * 2 + 1] = r[i * 2 + 1]; return p; }, a = lp(cam2), b = lp(integ);
    const x0 = a[0] + integ[0] - b[0], z0 = a[1] + integ[1] - b[1];
    for (let i = 0; i < n; i++) { root[i * 3] = a[i * 2] + integ[i * 2] - b[i * 2] - x0; root[i * 3 + 2] = a[i * 2 + 1] + integ[i * 2 + 1] - b[i * 2 + 1] - z0; }
  }

  { const r = adapt(root, 3, n, fps, .004 * S, P.smooth / 50); root.set(P.snap > 0 ? hold(r, 3, n, fps, .05 * S, .03 * S, P.snap / 100) : r); }

  if (P.intent > 0) for (const [a, b] of leaps) { const off = P.intentOff.includes('jump'); clip.intents.push({ type: 'jump', a, b, off }); if (!off) leap(root, a, b, fps, S, P.intent / 100); }

  // Lock planted feet with two-bone IK and keep every foot above the floor.
  const blend = Math.max(2, Math.round(fps * .14)), D = {};
  const F = { Left: [], Right: [] };
  for (let i = 0; i < n; i++) { fk(rig, q, root, i, wp, wq); for (const s of ['Left', 'Right']) { const o = wp[ix[s + 'Foot']], r = wq[ix[s + 'Foot']]; F[s].push({ heel: heelOff.clone().applyQuaternion(r).add(o), ball: ballOff.clone().applyQuaternion(r).add(o) }); } }
  for (const s of ['Left', 'Right']) {
    const c = clip.contacts[s[0]], d = new Float32Array(n * 3), w = new Float32Array(n), acc = new Float32Array(n * 3);
    for (let i = 0; i < n;) {
      if (!c[i]) { i++; continue; }
      let j = i; while (j < n && c[j]) j++;
      // the anchor may drift slowly on long stances instead of snapping
      const xs = [], zs = []; for (let t = i; t < j; t++) { const o = F[s][t].ball; xs.push(o.x); zs.push(o.z); }
      const ax = median(xs), az = median(zs);
      for (let t = Math.max(0, i - blend); t < Math.min(n, j + blend); t++) {
        const e = t < i ? i : t >= j ? j - 1 : t, k = t < i ? sstep(0, 1, (t - i + blend) / blend) : t >= j ? sstep(0, 1, (j + blend - 1 - t) / blend) : 1, o = F[s][e];
        acc[t * 3] += k * (ax - o.ball.x); acc[t * 3 + 2] += k * (az - o.ball.z); acc[t * 3 + 1] += -k * Math.min(o.heel.y, o.ball.y); w[t] += k;
      }
      i = j;
    }
    for (let i = 0; i < n; i++) {
      const k = lock / Math.max(1, w[i]); for (let a = 0; a < 3; a++) d[i * 3 + a] = acc[i * 3 + a] * k;
      const m = Math.min(F[s][i].heel.y, F[s][i].ball.y) + d[i * 3 + 1]; if (P.floor && m < 0) d[i * 3 + 1] -= m;
    }
    D[s] = d;
  }
  // If a planted foot is out of reach, lower the hips a little rather than breaking the lock.
  const drop = new Float32Array(n);
  const reach = (rig.L.thigh + rig.L.shin) * .998;
  for (let i = 0; i < n; i++) {
    fk(rig, q, root, i, wp, wq);
    for (const s of ['Left', 'Right']) if (clip.contacts[s[0]][i]) {
      const t = wp[ix[s + 'Foot']].clone(), h = wp[ix[s + 'UpLeg']]; t.x += D[s][i * 3]; t.y += D[s][i * 3 + 1]; t.z += D[s][i * 3 + 2];
      const hz = Math.hypot(t.x - h.x, t.z - h.z); if (hz < reach) drop[i] = Math.max(drop[i], h.y - t.y - Math.sqrt(reach * reach - hz * hz));
    }
    drop[i] = Math.min(drop[i], .12 * S) * lock;
  }
  const ds = gauss(drop, 1, n, fps * .07);
  for (let i = 0; i < n; i++) {
    root[i * 3 + 1] -= ds[i]; fk(rig, q, root, i, wp, wq);
    for (const s of ['Left', 'Right']) {
      const t = wp[ix[s + 'Foot']].clone(); t.x += D[s][i * 3]; t.y += D[s][i * 3 + 1] + ds[i]; t.z += D[s][i * 3 + 2];
      legIK(clip, i, s, t, wp, wq);
    }
    if (lying(i) > 0 && P.floor) { fk(rig, q, root, i, wp, wq); for (const s of ['Left', 'Right']) { const h = wp[ix[s + 'Hand']]; if (h.y < .03 * S) limbTo(rig, q, B, i, ['Arm', 'ForeArm', 'Hand'].map(j => s + j), h.clone().setY(.03 * S), wp, wq); } }
  }
}

// A camera above foot level makes standing feet look tipped forward. Measure that tilt while feet are still and remove it.
function levelFeet(clip) {
  const { n, fps, rig, q, root } = clip, ix = rig.index, B = rig.bones.length, [wp, wq] = fkBuffers(rig), rows = [], pos = { Left: [], Right: [] }, fw = new V();
  for (let i = 0; i < n; i++) { fk(rig, q, root, i, wp, wq); for (const s of ['Left', 'Right']) pos[s].push([wp[ix[s + 'Foot']].clone(), Math.asin(clamp(fw.set(0, 0, 1).applyQuaternion(wq[ix[s + 'Foot']]).y, -1, 1))]); }
  const lowest = pos.Left.map((l, i) => Math.min(l[0].y, pos.Right[i][0].y));
  for (const s of ['Left', 'Right']) for (let i = 1; i < n - 1; i++) { const [p, a] = pos[s][i], v = Math.hypot(pos[s][i + 1][0].x - pos[s][i - 1][0].x, pos[s][i + 1][0].y - pos[s][i - 1][0].y) * fps / 2; if (v < .35 && p.y - lowest[i] < .05 && Math.abs(a) < 1) rows.push(a); }
  const bias = rows.length > 4 ? median(rows) : 0;
  for (let i = 0; i < n; i++) {
    fk(rig, q, root, i, wp, wq);
    for (const s of ['Left', 'Right']) {
      const f = ix[s + 'Foot'], g = wq[f], a = pos[s][i][1] - bias, still = i > 0 && i < n - 1 ? 1 - sstep(.15, .6, pos[s][i + 1][0].distanceTo(pos[s][i - 1][0]) * fps / 2) : 1;
      const near = 1 - sstep(.03, .1, pos[s][i][0].y - lowest[i]), flat = still * near * (1 - sstep(.3, .6, Math.abs(a))); // resting feet settle flat
      const fwd = new V(0, 0, 1).applyQuaternion(g), ax = new V().crossVectors(fwd, new V(0, 1, 0)); if (ax.lengthSq() < .05) continue; ax.normalize();
      const turn = new Q().setFromAxisAngle(ax, -bias - a * flat).multiply(g); // rotating about this axis raises the toes
      const up = new V(0, 1, 0).applyQuaternion(turn), f2 = new V(0, 0, 1).applyQuaternion(turn), lv = up.lerp(new V(0, 1, 0), .8 * still * near); basis(_m1, f2, lv); basis(_m0, new V(0, 0, 1), new V(0, 1, 0));
      const g2 = new Q().setFromRotationMatrix(_m1.multiply(_m0.transpose())), l = wq[ix[s + 'Leg']].clone().invert().multiply(g2); q.set([l.x, l.y, l.z, l.w], (i * B + f) * 4);
    }
  }
}

export function legIK(clip, i, s, target, wp, wq) {
  const { rig, q } = clip, ix = rig.index, B = rig.bones.length, a = rig.L.thigh, b = rig.L.shin;
  const u = ix[s + 'UpLeg'], l = ix[s + 'Leg'], ft = ix[s + 'Foot'], H = wp[u], n = new V(1, 0, 0).applyQuaternion(wq[u]);
  const d = target.clone().sub(H), D = clamp(d.length(), Math.abs(a - b) + .02, (a + b) * .9995); d.normalize();
  n.addScaledVector(d, -n.dot(d)).normalize();
  const A = Math.acos(clamp((a * a + D * D - b * b) / (2 * a * D), -1, 1));
  const ud = d.clone().applyAxisAngle(n, -A), knee = ud.clone().multiplyScalar(a), ld = d.multiplyScalar(D).sub(knee).normalize();
  const D0 = new V(0, -1, 0), N0 = new V(1, 0, 0), g1 = aim(D0, N0, ud, n), g2 = aim(D0, N0, ld, n), foot = wq[ft].clone();
  const put = (bi, par, g) => { const r = par.clone().invert().multiply(g); q.set([r.x, r.y, r.z, r.w], (i * B + bi) * 4); };
  put(u, wq[rig.bones[u].parent], g1); put(l, g1, g2); put(ft, g2, foot);
}

export function fixSigns({ n, q, rig }) {
  const B = rig.bones.length;
  for (let i = 1; i < n; i++) for (let b = 0; b < B; b++) {
    const o = (i * B + b) * 4, p = o - B * 4;
    if (q[o] * q[p] + q[o + 1] * q[p + 1] + q[o + 2] * q[p + 2] + q[o + 3] * q[p + 3] < 0) for (let k = 0; k < 4; k++) q[o + k] *= -1;
  }
}

// ---- post: manual pose edits, trim, loop, in-place, resample ----------------
// edit = {bone, frame, radius (frames, 0 = whole clip), q:[x,y,z,w], p?:[x,y,z]}
export function editWeight(e, f) { if (!e.radius) return 1; const d = Math.abs(f - e.frame) / e.radius; return d >= 1 ? 0 : 1 - sstep(0, 1, d); }

export function finish(src, params, edits = [], trim = null, fpsOut = 0) {
  const P = { ...DEFAULTS, ...params }, B = src.rig.bones.length, a = trim ? trim[0] : 0, b = trim ? trim[1] : src.n - 1, m = b - a + 1;
  let q = src.q.slice(a * B * 4, (b + 1) * B * 4), root = src.root.slice(a * 3, (b + 1) * 3);
  const x = new Q(), y = new Q(), id = new Q();
  for (const e of edits) {
    const bi = src.rig.index[e.bone]; if (bi === undefined) continue;
    for (let i = 0; i < m; i++) {
      const w = editWeight(e, i + a); if (!w) continue; const o = (i * B + bi) * 4;
      x.fromArray(q, o).multiply(y.fromArray(e.q).slerp(id, 1 - w)).toArray(q, o);
      if (e.p && bi === 0) for (let d = 0; d < 3; d++) root[i * 3 + d] += e.p[d] * w;
    }
  }
  if (P.root === 'inplace' && m > 2) { const c = gauss(root, 3, m, Math.min(src.fps * .5, m / 4)); for (let i = 0; i < m; i++) { root[i * 3] -= c[i * 3]; root[i * 3 + 2] -= c[i * 3 + 2]; } }
  if (P.loop > 0 && m > 4) {                          // spread the end->start difference over the last frames
    const N = Math.min(m - 1, Math.max(2, Math.round(P.loop * src.fps)));
    const dy = root[1] - root[(m - 1) * 3 + 1];
    for (let bi = 0; bi < B; bi++) {
      const d = new Q().fromArray(q, ((m - 1) * B + bi) * 4).invert().multiply(x.fromArray(q, bi * 4)); if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w);
      for (let i = m - N; i < m; i++) { const o = (i * B + bi) * 4; y.fromArray(q, o).multiply(id.clone().slerp(d, sstep(m - 1 - N, m - 1, i))).toArray(q, o); }
    }
    for (let i = m - N; i < m; i++) { const w = sstep(m - 1 - N, m - 1, i); root[i * 3 + 1] += dy * w; if (P.root === 'inplace') for (const d of [0, 2]) root[i * 3 + d] += (root[d] - root[(m - 1) * 3 + d]) * w; }
  }
  let out = { n: m, fps: src.fps, rig: src.rig, q, root, contacts: { L: src.contacts.L.slice(a, b + 1), R: src.contacts.R.slice(a, b + 1) } };
  if (fpsOut && Math.abs(fpsOut - src.fps) > .01) out = resample(out, fpsOut);
  fixSigns(out);
  return out;
}
function resample(c, fps) {
  const B = c.rig.bones.length, n = Math.max(1, Math.round((c.n - 1) / c.fps * fps) + 1), q = new Float32Array(n * B * 4), root = new Float32Array(n * 3), x = new Q(), y = new Q();
  const contacts = { L: new Uint8Array(n), R: new Uint8Array(n) };
  for (let i = 0; i < n; i++) {
    const t = Math.min(c.n - 1, i / fps * c.fps), a = Math.floor(t), b = Math.min(c.n - 1, a + 1), w = t - a;
    for (let k = 0; k < B; k++) x.fromArray(c.q, (a * B + k) * 4).slerp(y.fromArray(c.q, (b * B + k) * 4), w).toArray(q, (i * B + k) * 4);
    for (let d = 0; d < 3; d++) root[i * 3 + d] = c.root[a * 3 + d] * (1 - w) + c.root[b * 3 + d] * w;
    contacts.L[i] = c.contacts.L[Math.round(t)]; contacts.R[i] = c.contacts.R[Math.round(t)];
  }
  return { n, fps, rig: c.rig, q, root, contacts };
}
