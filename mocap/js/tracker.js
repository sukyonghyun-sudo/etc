// Video -> per-person landmark tracks. Everything runs in the browser; the video never leaves the device.
import { PoseLandmarker, HandLandmarker } from '../vendor/mediapipe/vision_bundle.mjs';

const REMOTE = 'https://storage.googleapis.com/mediapipe-models/';
const MODELS = {
  lite: ['pose_landmarker_lite', 'pose_landmarker/pose_landmarker_lite'], full: ['pose_landmarker_full', 'pose_landmarker/pose_landmarker_full'],
  heavy: ['pose_landmarker_heavy', 'pose_landmarker/pose_landmarker_heavy'], hand: ['hand_landmarker', 'hand_landmarker/hand_landmarker'],
};
const here = p => new URL('../vendor/' + p, import.meta.url).href;
const cache = {};

async function bytes(url, onBytes) {
  const r = await fetch(url); if (!r.ok) throw new Error(r.status + ' ' + url);
  const total = +r.headers.get('content-length') || 0, rd = r.body.getReader(), parts = []; let got = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onBytes?.(got, total); }
  const out = new Uint8Array(got); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out;
}
async function model(key, onBytes) {
  if (cache[key]) return cache[key];
  const [file, path] = MODELS[key]; let err;
  for (const u of [here(`models/${file}.task`), `${REMOTE}${path}/float16/latest/${file}.task`]) {
    try { const b = await bytes(u, onBytes); if (b.length > 1e6) return cache[key] = b; } catch (e) { err = e; }
  }
  throw new Error('추적 모델을 받지 못했습니다. ' + (err?.message || ''));
}
const fileset = () => ({ wasmLoaderPath: here('mediapipe/vision_wasm_internal.js'), wasmBinaryPath: here('mediapipe/vision_wasm_internal.wasm') });

async function make(Cls, opts) {
  let err; for (const delegate of ['GPU', 'CPU']) {
    try { return [await Cls.createFromOptions(fileset(), { ...opts, baseOptions: { ...opts.baseOptions, delegate } }), delegate]; } catch (e) { err = e; }
  } throw err;
}

export const seek = (v, t) => new Promise((res, rej) => {
  let to; const done = () => { clearTimeout(to); v.removeEventListener('seeked', done); res(); };
  v.addEventListener('seeked', done); to = setTimeout(() => { v.removeEventListener('seeked', done); rej(new Error('영상에서 프레임을 읽지 못했습니다.')); }, 15000); v.currentTime = t;
});

// Estimate the native frame rate by watching presented frames for a moment.
export async function detectFps(v) {
  if (!v.requestVideoFrameCallback) return 30;
  const ts = [], was = v.currentTime; v.muted = true;
  await new Promise(async res => {
    const end = setTimeout(res, 1500), cb = (_, m) => { ts.push([m.mediaTime, m.presentedFrames]); if (ts.length > 24) { clearTimeout(end); res(); } else v.requestVideoFrameCallback(cb); };
    v.requestVideoFrameCallback(cb); try { await v.play(); } catch { clearTimeout(end); res(); }
  });
  v.pause(); await seek(v, was).catch(() => {});
  const d = []; for (let i = 1; i < ts.length; i++) { const k = ts[i][1] - ts[i - 1][1]; if (k > 0 && ts[i][0] > ts[i - 1][0]) d.push((ts[i][0] - ts[i - 1][0]) / k); }
  if (d.length < 4) return 30; d.sort((a, b) => a - b); const f = 1 / d[d.length >> 1];
  return [23.976, 24, 25, 29.97, 30, 48, 50, 59.94, 60].reduce((a, b) => Math.abs(b - f) < Math.abs(a - f) ? b : a);
}

const newTrack = (n, meta) => ({ ...meta, n, world: new Float32Array(n * 99), image: new Float32Array(n * 66), vis: new Float32Array(n * 33), ok: new Uint8Array(n), hands: { L: new Float32Array(n * 63), R: new Float32Array(n * 63) }, handOk: { L: new Uint8Array(n), R: new Uint8Array(n) } });

export async function extract(video, { quality = 'full', people = 1, fingers = true, fps = 30, sharp = false, from = 0, to = video.duration, onProgress = () => {}, onFrame = () => {}, signal = {} }) {
  const mb = k => (g, t) => onProgress({ stage: 'model', text: `${k} ${(g / 1e6).toFixed(1)}${t ? ' / ' + (t / 1e6).toFixed(1) : ''} MB`, p: t ? g / t : 0 });
  const pb = await model(quality, mb('자세 모델')), hb = fingers ? await model('hand', mb('손 모델')) : null;
  if (signal.stop) return null;
  onProgress({ stage: 'model', text: '추적 엔진 준비 중', p: 1 });
  let pose, hands, zoom, delegate;
  try {
    [pose, delegate] = await make(PoseLandmarker, { baseOptions: { modelAssetBuffer: pb.slice() }, runningMode: 'VIDEO', numPoses: people, minPoseDetectionConfidence: .5, minPosePresenceConfidence: .5, minTrackingConfidence: .5 });
    if (hb) [hands] = await make(HandLandmarker, { baseOptions: { modelAssetBuffer: hb.slice() }, runningMode: 'IMAGE', numHands: 1, minHandDetectionConfidence: .35, minHandPresenceConfidence: .4 });
    const W = video.videoWidth, H = video.videoHeight, k = Math.min(1, 1280 / Math.max(W, H)), n = Math.max(1, Math.floor((to - from) * fps + 1e-3));
    const cv = new OffscreenCanvas(Math.round(W * k), Math.round(H * k)), cx = cv.getContext('2d', { willReadFrequently: delegate === 'CPU' });
    const hc = new OffscreenCanvas(256, 256), hx = hc.getContext('2d'), meta = { fps, w: W, h: H, from }, tracks = [], t0 = performance.now();
    const tc = new OffscreenCanvas(96, 96), tx = tc.getContext('2d', { willReadFrequently: true }), dup = new Uint8Array(n); let prev = null, r = null;
    for (let i = 0; i < n; i++) {
      if (signal.stop) return null;
      await seek(video, Math.min(video.duration - 1e-3, from + (i + .5) / fps));
      cx.drawImage(video, 0, 0, cv.width, cv.height);
      // A repeated picture (frame rates that do not match) would freeze the pose for a frame and make it stutter.
      tx.drawImage(cv, 0, 0, 96, 96); const px = new Uint32Array(tx.getImageData(0, 0, 96, 96).data.buffer); dup[i] = prev && r && px.every((v, j) => v === prev[j]) ? 1 : 0; prev = px;
      // The tracker needs a few looks before it settles, so let it warm up on the first picture.
      // It also smooths over time by the clock, which blunts strikes; a stretched clock turns that off and our own clean-up does the job.
      const WARM = 8, ts = f => Math.round((f + 1) * 1000 / fps) * (sharp ? 1000 : 1); if (!i) for (let w = 0; w < WARM; w++) pose.detectForVideo(cv, ts(w));
      if (!dup[i]) r = pose.detectForVideo(cv, ts(i + WARM));
      const dets = r.landmarks.map((lm, j) => ({ lm, wl: r.worldLandmarks[j], c: [(lm[23].x + lm[24].x + lm[11].x + lm[12].x) / 4, (lm[23].y + lm[24].y + lm[11].y + lm[12].y) / 4], s: Math.hypot((lm[11].x + lm[12].x - lm[23].x - lm[24].x) / 2 * W, (lm[11].y + lm[12].y - lm[23].y - lm[24].y) / 2 * H) / H + .02 }));
      // greedy nearest-centre association keeps identities across frames
      const pairs = []; tracks.forEach((t, a) => dets.forEach((d, b) => pairs.push([Math.hypot((t.c[0] - d.c[0]) * W / H, t.c[1] - d.c[1]) / Math.max(t.s, d.s) / (1 + (i - t.last) * .15), a, b]))); pairs.sort((x, y) => x[0] - y[0]);
      const ua = new Set(), ub = new Set(); for (const [d, a, b] of pairs) if (d < 1.6 && !ua.has(a) && !ub.has(b)) { ua.add(a); ub.add(b); dets[b].t = tracks[a]; }
      for (const d of dets) {
        if (!d.t) { if (people === 1 && tracks.length) d.t = tracks[0]; else { d.t = { data: newTrack(n, meta), hits: 0 }; tracks.push(d.t); } }
        const T = d.t; T.c = d.c; T.s = d.s; T.last = i; T.hits++; store(T.data, i, d, video);
      }
      onFrame(i, tracks.map(t => t.data));
      const el = (performance.now() - t0) / 1000; onProgress({ stage: 'track', i: i + 1, n, p: (i + 1) / n, eta: el / (i + 1) * (n - i - 1), delegate });
      if (i % 2 === 0) await new Promise(r => setTimeout(r));
    }
    // Repeated pictures get the pose halfway between the real ones around them.
    for (const { data: o } of tracks) for (let i = 1; i < n;) {
      if (!dup[i]) { i++; continue; } let j = i; while (j < n && dup[j]) j++; const p = i - 1;
      if (j < n && o.ok[p] && o.ok[j]) for (let f = i; f < j; f++) { const w = (f - p) / (j - p), mix = (a, d) => { for (let c = 0; c < d; c++) a[f * d + c] = a[p * d + c] * (1 - w) + a[j * d + c] * w; }; mix(o.world, 99); mix(o.image, 66); mix(o.vis, 33); for (const S of ['L', 'R']) if (o.handOk[S][p] && o.handOk[S][j]) mix(o.hands[S], 63); }
      i = j;
    }
    const best = tracks.filter(t => t.hits > Math.min(n * .08, fps * .5)).sort((a, b) => b.hits * b.s - a.hits * a.s), out = (best.length ? best : tracks).map(t => t.data);
    // Throw away detections whose size jumps against their neighbours: they are misreads, not motion.
    for (const o of out) {
      const size = i => { let a = 1e9, b = -1e9, c = 1e9, e = -1e9; for (let k = 0; k < 33; k++) { const x = o.image[(i * 33 + k) * 2] * W, y = o.image[(i * 33 + k) * 2 + 1] * H; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); e = Math.max(e, y); } return Math.hypot(b - a, e - c); };
      const sz = Array.from({ length: n }, (_, i) => o.ok[i] ? size(i) : 0), runs = [], bad = []; let last = -1; // split where the size jumps
      for (let i = 0; i < n; i++) if (sz[i]) { const r = last < 0 ? 9 : sz[i] / sz[last]; if (r > 1.45 || r < .69) runs.push([]); runs.at(-1).push(i); last = i; }
      const main = runs.reduce((a, b, i) => b.length > runs[a].length ? i : a, 0), fits = (a, b) => { const r = sz[a] / sz[b]; return r > .69 && r < 1.45; };
      for (let g = main, k = main + 1; k < runs.length; k++) fits(runs[k][0], runs[g].at(-1)) ? g = k : bad.push(...runs[k]);
      for (let g = main, k = main - 1; k >= 0; k--) fits(runs[k].at(-1), runs[g][0]) ? g = k : bad.push(...runs[k]);
      for (const i of bad) { o.ok[i] = 0; o.handOk.L[i] = o.handOk.R[i] = 0; }
    }
    // Rolls, falls and flips: the tracker expects an upright person and, once wrong, stays wrong. Look at those frames again turned
    // four ways and keep the readings that agree with each other and join up over time.
    const hopeless = new Set(); if (sharp) for (const o of out) {
      const doubt = suspects(o); if (!doubt.length) continue;
      zoom ||= (await make(PoseLandmarker, { baseOptions: { modelAssetBuffer: pb.slice() }, runningMode: 'IMAGE', numPoses: 1, minPoseDetectionConfidence: .4, minPosePresenceConfidence: .5 }))[0];
      const Q = 512, tn = new OffscreenCanvas(Q, Q), tx = tn.getContext('2d'), R = body(o), picks = new Map(); let c = 0, was = null;
      for (const i of doubt) {
        if (signal.stop) return null; let k = 0; while (!o.ok[i - k] && !o.ok[i + k] && k < n) k++; const ref = o.ok[i - k] ? i - k : i + k, xs = [], ys = [];
        for (const j of [11, 12, 23, 24, 25, 26]) { xs.push(o.image[(ref * 33 + j) * 2] * W); ys.push(o.image[(ref * 33 + j) * 2 + 1] * H); }
        const [mx, my] = was && was.i === i - 1 ? was.c : [mid(xs), mid(ys)], sz = R * 2.1, list = [];
        if (o.ok[i]) list.push({ im: o.image.slice(i * 66, i * 66 + 66), wd: o.world.slice(i * 99, i * 99 + 99), vis: o.vis.slice(i * 33, i * 33 + 33), old: true });
        await seek(video, Math.min(video.duration - 1e-3, from + (i + .5) / fps));
        for (const [co, si] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
          tx.setTransform(1, 0, 0, 1, 0, 0); tx.fillStyle = '#777'; tx.fillRect(0, 0, Q, Q); const g = Q / sz; tx.setTransform(co * g, si * g, -si * g, co * g, Q / 2 - g * (co * mx - si * my), Q / 2 - g * (si * mx + co * my)); tx.drawImage(video, 0, 0);
          const z = zoom.detect(tn); if (!z.landmarks.length) continue; const e = { im: new Float32Array(66), wd: new Float32Array(99), vis: new Float32Array(33) };
          z.landmarks[0].forEach((p, j) => { const x = (p.x - .5) * sz, y = (p.y - .5) * sz, w = z.worldLandmarks[0][j]; e.im.set([(mx + co * x + si * y) / W, (my - si * x + co * y) / H], j * 2); e.wd.set([co * w.x + si * w.y, -si * w.x + co * w.y, w.z], j * 3); e.vis[j] = p.visibility ?? 1; }); list.push(e);
        }
        const seen = list.filter(e => !e.old).map(e => [0, 1].map(d => mid([11, 12, 23, 24, 25, 26].map(j => e.im[j * 2 + d])) * (d ? H : W))); was = seen.length > 1 ? { i, c: [mid(seen.map(p => p[0])), mid(seen.map(p => p[1]))] } : null; // look next where most readings put the body
        picks.set(i, list); onProgress({ stage: 'turn', i: ++c, n: doubt.length, p: c / doubt.length, eta: 0, delegate });
      }
      for (const [i, e] of choose(o, picks, R)) if (!e) { o.ok[i] = 0; o.handOk.L[i] = o.handOk.R[i] = 0; hopeless.add(out.indexOf(o) + '/' + i); } else if (!e.old) store(o, i, { lm: Array.from({ length: 33 }, (_, j) => ({ x: e.im[j * 2], y: e.im[j * 2 + 1], visibility: e.vis[j] })), wl: Array.from({ length: 33 }, (_, j) => ({ x: e.wd[j * 3], y: e.wd[j * 3 + 1], z: e.wd[j * 3 + 2] })), s: R * .3 / H }, video);
      onFrame(n - 1, out);
    }
    // Second pass: where someone was lost, zoom in around the nearest frame that did see them.
    const todo = []; out.forEach(o => { for (const dir of [1, -1]) for (let i = dir > 0 ? 1 : n - 2; i >= 0 && i < n; i += dir) if (!o.ok[i] && (o.ok[i - dir] || todo.some(t => t[0] === o && t[1] === i - dir && t[2] === dir))) todo.push([o, i, dir]); });
    if (todo.length) {
      zoom ||= (await make(PoseLandmarker, { baseOptions: { modelAssetBuffer: pb.slice() }, runningMode: 'IMAGE', numPoses: 1, minPoseDetectionConfidence: .4, minPosePresenceConfidence: .5 }))[0];
      const zc = new OffscreenCanvas(512, 512), zx = zc.getContext('2d'); let c = 0;
      for (const [o, i, dir] of todo) {
        if (signal.stop) return null; c++; if (o.ok[i] || !o.ok[i - dir] || hopeless.has(out.indexOf(o) + '/' + i)) continue;
        const P = k => [o.image[((i - dir) * 33 + k) * 2] * W, o.image[((i - dir) * 33 + k) * 2 + 1] * H], xs = [], ys = []; for (let k = 0; k < 33; k++) { const [x, y] = P(k); xs.push(x); ys.push(y); }
        const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), sz = Math.max(x1 - x0, y1 - y0) * 1.5, px = (x0 + x1) / 2 - sz / 2, py = (y0 + y1) / 2 - sz / 2;
        await seek(video, Math.min(video.duration - 1e-3, from + (i + .5) / fps)); zx.fillStyle = '#777'; zx.fillRect(0, 0, 512, 512); zx.drawImage(video, px, py, sz, sz, 0, 0, 512, 512);
        const r = zoom.detect(zc); if (r.landmarks.length) store(o, i, { lm: r.landmarks[0].map(m => ({ x: (px + m.x * sz) / W, y: (py + m.y * sz) / H, visibility: m.visibility })), wl: r.worldLandmarks[0], s: sz / 1.5 * .3 / H }, video);
        onFrame(i, out); onProgress({ stage: 'fill', i: c, n: todo.length, p: c / todo.length, eta: 0, delegate });
      }
    }
    return out;

    function store(o, i, d, video) {
        o.ok[i] = 1;
        for (let k = 0; k < 33; k++) { const p = d.wl[k], m = d.lm[k]; o.world.set([p.x, p.y, p.z], (i * 33 + k) * 3); o.image.set([m.x, m.y], (i * 33 + k) * 2); o.vis[i * 33 + k] = Math.min(m.visibility ?? 1, m.x < -.02 || m.x > 1.02 || m.y < -.02 || m.y > 1.02 ? .15 : 1); }
        if (hands) for (const [S, wr, el, a, b] of [['L', 15, 13, 17, 19], ['R', 16, 14, 18, 20]]) {
          if (d.lm[wr].visibility < .5) continue;    // crop around each wrist so small hands are still readable
          const X = q => d.lm[q].x * W, Y = q => d.lm[q].y * H, tor = d.s * H, sz = Math.max(tor * .62, Math.hypot(X(wr) - X(el), Y(wr) - Y(el)) * 1.1), px = X(wr) + ((X(a) + X(b)) / 2 - X(wr)) * .9, py = Y(wr) + ((Y(a) + Y(b)) / 2 - Y(wr)) * .9;
          if (sz < 36) continue; hx.fillStyle = '#777'; hx.fillRect(0, 0, 256, 256); hx.drawImage(video, px - sz / 2, py - sz / 2, sz, sz, 0, 0, 256, 256);
          const h = hands.detect(hc); if (!h.landmarks.length) continue; const w0 = h.landmarks[0][0], dist = Math.hypot((w0.x - .5) * sz + px - X(wr), (w0.y - .5) * sz + py - Y(wr));
          if (dist > sz * .28) continue;             // that is the other hand
          h.worldLandmarks[0].forEach((p, k) => o.hands[S].set([p.x, p.y, p.z], (i * 21 + k) * 3)); o.handOk[S][i] = 1;
        }
    }
  } finally { pose?.close(); hands?.close(); zoom?.close(); }
}

const mid = a => [...a].sort((x, y) => x - y)[a.length >> 1], KEY = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
// How big the person is on screen: a generous median of the longest side.
function body(o) {
  const a = []; for (let i = 0; i < o.n; i++) if (o.ok[i]) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const k of KEY) { const x = o.image[(i * 33 + k) * 2] * o.w, y = o.image[(i * 33 + k) * 2 + 1] * o.h; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } a.push(Math.max(x1 - x0, y1 - y0)); }
  a.sort((x, y) => x - y); return a.length ? a[Math.floor(a.length * .9)] : o.h / 2;
}
// Frames where the trunk is far from upright, the person was lost, or the pose leaps; with a margin on both sides.
export function suspects(o) {
  const { n, fps } = o, bad = new Uint8Array(n), pad = Math.round(fps * .15); let last = -1;
  for (let i = 0; i < n; i++) {
    let b = !o.ok[i]; if (!b) { const g = (p, q, d) => (o.world[(i * 33 + p) * 3 + d] + o.world[(i * 33 + q) * 3 + d]) / 2, x = g(11, 12, 0) - g(23, 24, 0), y = g(23, 24, 1) - g(11, 12, 1), z = g(11, 12, 2) - g(23, 24, 2); b = Math.atan2(Math.hypot(x, z), y) > .96; last = i; }
    if (b) bad.fill(1, Math.max(0, i - pad), Math.min(n, i + pad + 1));
  }
  return last < 0 ? [] : Array.from({ length: n }, (_, i) => i).filter(i => bad[i]);
}
// Upside down, left and right are easily confused: offer every reading with the sides exchanged as well.
const PAIR = [0, 4, 5, 6, 1, 2, 3, 8, 7, 10, 9, 12, 11, 14, 13, 16, 15, 18, 17, 20, 19, 22, 21, 24, 23, 26, 25, 28, 27, 30, 29, 32, 31];
function mirror(e) { const r = { im: new Float32Array(66), wd: new Float32Array(99), vis: new Float32Array(33), own: e.own + .01 }; PAIR.forEach((s, k) => { for (let d = 0; d < 2; d++) r.im[k * 2 + d] = e.im[s * 2 + d]; for (let d = 0; d < 3; d++) r.wd[k * 3 + d] = e.wd[s * 3 + d]; r.vis[k] = e.vis[s]; }); return r; }
// Best chain of readings: close to the other readings of the same frame, clearly seen, and moving no more than needed.
const BEND = .8, SKIP = 1.2; // prices for a sudden bend and for giving up on a frame
export function choose(o, picks, R) {
  const gap = (a, b) => { let s = 0; for (const k of KEY) s += Math.min(.5, Math.hypot((a.im[k * 2] - b.im[k * 2]) * o.w, (a.im[k * 2 + 1] - b.im[k * 2 + 1]) * o.h) / R) + .5 * Math.min(.5, Math.hypot(a.wd[k * 3] - b.wd[k * 3], a.wd[k * 3 + 1] - b.wd[k * 3 + 1], a.wd[k * 3 + 2] - b.wd[k * 3 + 2]) / 1.7); return s / KEY.length; };
  const trunk = e => { const w = e.wd, v = [0, 1, 2].map(d => w[33 + d] + w[36 + d] - w[69 + d] - w[72 + d]), l = Math.hypot(...v) || 1; return v.map(x => x / l); }, bend = (a, b) => { const p = a.dir ||= trunk(a), q = b.dir ||= trunk(b); return BEND * (1 - p[0] * q[0] - p[1] * q[1] - p[2] * q[2]); }; // a trunk does not snap round between two pictures
  const held = i => [{ im: o.image.slice(i * 66, i * 66 + 66), wd: o.world.slice(i * 99, i * 99 + 99), vis: o.vis.slice(i * 33, i * 33 + 33), old: true, own: 0 }];
  const out = new Map(), at = [...picks.keys()].filter(i => picks.get(i).length);
  for (let a = 0; a < at.length;) {
    let b = a; while (b + 1 < at.length && at[b + 1] - at[b] < 3) b++;
    const seq = at.slice(a, b + 1).map(i => { const L = picks.get(i); for (const e of L) { e.own = 0; for (const f of L) if (f !== e) e.own += gap(e, f) / Math.max(1, L.length - 1); let v = 0; for (const k of KEY) v += e.vis[k] / KEY.length; e.own += .25 * (1 - v); } return [i, L.concat(L.map(mirror))]; });
    if (at[a] > 0 && o.ok[at[a] - 1] && !picks.has(at[a] - 1)) seq.unshift([at[a] - 1, held(at[a] - 1)]); if (at[b] < o.n - 1 && o.ok[at[b] + 1] && !picks.has(at[b] + 1)) seq.push([at[b] + 1, held(at[b] + 1)]);
    // a frame with nothing believable may be skipped, at a price; it is filled in from its neighbours later
    const T = seq.length, cost = [], back = []; let end = [1e9, 0, 0];
    for (let t = 0; t < T; t++) { const from = []; cost.push(seq[t][1].map((e, j) => { let m = t * SKIP; from[j] = null; for (let u = t - 1; u >= Math.max(0, t - 5); u--) { const w = 1.5 / (seq[t][0] - seq[u][0]), miss = (t - u - 1) * SKIP; seq[u][1].forEach((f, q) => { const c = cost[u][q] + miss + w * gap(e, f) + bend(e, f); if (c < m) { m = c; from[j] = [u, q]; } }); } return m + e.own; })); back.push(from); }
    for (let t = 0; t < T; t++) cost[t].forEach((c, q) => { c += (T - 1 - t) * SKIP; if (c < end[0]) end = [c, t, q]; });
    for (const [i] of seq) if (picks.has(i)) out.set(i, null); for (let at = [end[1], end[2]]; at; at = back[at[0]][at[1]]) { const [i, L] = seq[at[0]]; if (picks.has(i)) out.set(i, L[at[1]]); }
    a = b + 1;
  }
  return out;
}
