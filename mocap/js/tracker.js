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
    // Second pass: where someone was lost, zoom in around the nearest frame that did see them.
    const todo = []; out.forEach(o => { for (const dir of [1, -1]) for (let i = dir > 0 ? 1 : n - 2; i >= 0 && i < n; i += dir) if (!o.ok[i] && (o.ok[i - dir] || todo.some(t => t[0] === o && t[1] === i - dir && t[2] === dir))) todo.push([o, i, dir]); });
    if (todo.length) {
      [zoom] = await make(PoseLandmarker, { baseOptions: { modelAssetBuffer: pb.slice() }, runningMode: 'IMAGE', numPoses: 1, minPoseDetectionConfidence: .4, minPosePresenceConfidence: .5 });
      const zc = new OffscreenCanvas(512, 512), zx = zc.getContext('2d'); let c = 0;
      for (const [o, i, dir] of todo) {
        if (signal.stop) return null; c++; if (o.ok[i] || !o.ok[i - dir]) continue;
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
