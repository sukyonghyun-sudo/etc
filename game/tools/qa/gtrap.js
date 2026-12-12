// Trap spots (12-13, user DM 02:56 photo: stuck between the ossuary altar and a skull pile): the static solids (circles), the hero's radius; a 0.1 m grid
// of places the hero's middle may stand (outside every circle grown by the radius, inside the arena), flooded from the start; standing places the flood never
// reaches are pockets. Also narrow gaps: pairs of solids whose gap is under the hero's width + 0.3 m. Then a walk test: the hero pushed by the game's own
// collide() from each pocket edge toward open ground. usage: node gtrap.js [query]
const { open } = require('./lib');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed' + (process.argv[2] || ''), width: 400, height: 300 }); await step(5);
  const r = await p.evaluate(() => { const S = __dbg.solids.map(s => ({ ...s })), R = __dbg.player.rad, A = 21, H = 0.1, N = Math.ceil(2 * A / H), free = new Uint8Array(N * N), seen = new Uint8Array(N * N);
    const P0 = __dbg.player.pos, ix = x => Math.floor((x + A) / H);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = -A + (i + 0.5) * H, z = -A + (j + 0.5) * H; if (Math.hypot(x, z) > A) continue; let ok = 1; for (const s of S) if (Math.hypot(x - s.x, z - s.z) < s.r + R) { ok = 0; break; } free[j * N + i] = ok; }
    const q = [ix(P0.z) * N + ix(P0.x)]; seen[q[0]] = 1; while (q.length) { const c = q.pop(), i = c % N, j = (c - i) / N; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, bb = j + dj; if (a < 0 || bb < 0 || a >= N || bb >= N) continue; const k = bb * N + a; if (free[k] && !seen[k]) { seen[k] = 1; q.push(k); } } }
    const pockets = []; const done = new Uint8Array(N * N);
    for (let k = 0; k < N * N; k++) if (free[k] && !seen[k] && !done[k]) { const st = [k]; done[k] = 1; let n = 0, sx = 0, sz = 0; while (st.length) { const c = st.pop(), i = c % N, j = (c - i) / N; n++; sx += -A + (i + 0.5) * H; sz += -A + (j + 0.5) * H; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, bb = j + dj; if (a < 0 || bb < 0 || a >= N || bb >= N) continue; const kk = bb * N + a; if (free[kk] && !seen[kk] && !done[kk]) { done[kk] = 1; st.push(kk); } } }
      pockets.push({ x: +(sx / n).toFixed(2), z: +(sz / n).toFixed(2), area: +(n * H * H).toFixed(2) }); }
    const gaps = []; for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) { const g = Math.hypot(S[i].x - S[j].x, S[i].z - S[j].z) - S[i].r - S[j].r; if (g > 0 && g < 2 * R + 0.3) gaps.push({ a: [S[i].x.toFixed(1), S[i].z.toFixed(1), S[i].r], b: [S[j].x.toFixed(1), S[j].z.toFixed(1), S[j].r], gap: +g.toFixed(2) }); }
    return { R, solids: S.length, pockets, gaps }; });
  console.log('hero radius', r.R, 'solids', r.solids); console.log('pockets', r.pockets.length, JSON.stringify(r.pockets)); console.log('narrow gaps', r.gaps.length, JSON.stringify(r.gaps));
  console.log('errors', errs.length, errs.slice(0, 2)); await b.close(); })();
