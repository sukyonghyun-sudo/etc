// Boss arrival hitch, real time: frame intervals (rAF), long tasks, shader program count and a CPU profile around the boss wave.
// The longest busy run in the profile (no idle samples) is broken down by inclusive time per function.
// usage: [PHONE=1] node gbossspike.js [query=?auto&hq] [outJson]
const { open } = require('./lib'); const fs = require('fs'); const Q = process.argv[2] || '?auto&hq', OUT = process.argv[3];
(async () => { const { b, p, errs } = await open(process.env.PHONE ? { query: Q, width: 844, height: 390, ctxOpts: { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } } : { query: Q }); const c = await p.context().newCDPSession(p);
  await p.evaluate(() => { const P = __dbg.player; P.maxHp = P.hp = 1e7; window.__ft = []; window.__lt = []; window.__ev = [];
    let last = performance.now(); const f = t => { const bo = !!__dbg.boss; __ft.push([+(t).toFixed(1), +(t - last).toFixed(1), bo ? 1 : 0, __dbg.renderer.info.programs.length]); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f);
    new PerformanceObserver(l => { for (const e of l.getEntries()) __lt.push([+e.startTime.toFixed(1), +e.duration.toFixed(1)]); }).observe({ entryTypes: ['longtask'] }); });
  await p.waitForTimeout(4000);
  await p.evaluate(() => { for (const e of __dbg.enemies.splice(0)) e.remove(); __dbg.holdWaves(1e9); }); await p.waitForTimeout(1000);   // clearing the field is the test's doing: kept a second away from what is measured
  if (process.env.HIDE) await p.evaluate(h => { if (h.includes('banner')) document.getElementById('banner').style.display = 'none'; if (h.includes('audio') && __dbg.audio.AC) __dbg.audio.AC.suspend(); }, process.env.HIDE);   // A/B: what the wave-start hitch depends on
  await p.evaluate(() => { __dbg.setWave(2); __dbg.holdWaves(0.2); __ev.push(['wave3', +performance.now().toFixed(1)]); });
  await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 250 }); await c.send('Profiler.start');
  await p.waitForTimeout(9000);
  const { profile } = await c.send('Profiler.stop');
  const R = await p.evaluate(() => ({ ft: __ft, lt: __lt, ev: __ev, boss: !!__dbg.boss }));
  // frames from the wave call on
  const t0 = R.ev[0][1], fr = R.ft.filter(f => f[0] >= t0 - 500), bossAt = (fr.find(f => f[2]) || [])[0];
  const worst = [...fr].sort((a, b) => b[1] - a[1]).slice(0, 8);
  console.log('boss present:', R.boss, 'boss first seen at +' + (bossAt - t0).toFixed(0) + ' ms');
  console.log('worst frames (t from wave call ms, frame ms, boss, programs):'); for (const f of worst) console.log('  +' + (f[0] - t0).toFixed(0), f[1], f[2], f[3]);
  const pre = R.ft.filter(f => f[0] < t0 - 500).map(f => f[1]).sort((a, b) => a - b), post = fr.map(f => f[1]).sort((a, b) => a - b), pct = (a, q) => a[Math.min(a.length - 1, Math.floor(a.length * q))];
  console.log('before: median', pct(pre, 0.5), 'p95', pct(pre, 0.95), 'max', pre[pre.length - 1], '| boss window: median', pct(post, 0.5), 'p95', pct(post, 0.95), 'max', post[post.length - 1], 'frames >50ms', post.filter(x => x > 50).length);
  console.log('long tasks after wave call:', R.lt.filter(l => l[0] >= t0 - 500).map(l => '+' + (l[0] - t0).toFixed(0) + ':' + l[1]).join(' '));
  console.log('programs before/after:', (R.ft.find(f => f[0] >= t0) || [])[3], R.ft[R.ft.length - 1][3]);
  // longest busy run in the profile
  const byId = new Map(profile.nodes.map(n => [n.id, n])), parent = new Map(); for (const n of profile.nodes) for (const ch of n.children || []) parent.set(ch, n.id);
  const name = n => `${n.callFrame.functionName || '(anon)'} L${n.callFrame.lineNumber + 1} ${n.callFrame.url.split('/').pop().split('?')[0].slice(0, 20)}`;
  let best = [0, 0, 0], cur = 0, start = 0; const S = profile.samples, D = profile.timeDeltas;
  for (let i = 0; i < S.length; i++) { const n = byId.get(S[i]); const idle = n.callFrame.functionName === '(idle)'; if (idle) { if (cur > best[0]) best = [cur, start, i]; cur = 0; start = i + 1; } else cur += D[i] / 1000; }
  if (cur > best[0]) best = [cur, start, S.length];
  const incl = new Map(), self = new Map();
  for (let i = best[1]; i < best[2]; i++) { let id = S[i]; const dt = D[i] / 1000, seen = new Set(); self.set(name(byId.get(id)), (self.get(name(byId.get(id))) || 0) + dt);
    while (id !== undefined) { const k = name(byId.get(id)); if (!seen.has(k)) { seen.add(k); incl.set(k, (incl.get(k) || 0) + dt); } id = parent.get(id); } }
  console.log('longest busy run in profile:', best[0].toFixed(0), 'ms');
  console.log('inclusive:'); console.log([...incl].filter(([k]) => !/^\(root\)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, v]) => v.toFixed(1).padStart(7) + ' ' + k).join('\n'));
  console.log('self:'); console.log([...self].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => v.toFixed(1).padStart(7) + ' ' + k).join('\n'));
  // every busy run over 40 ms, with what dominates it (generic render frames left out)
  const GEN = /^(loop|frame|render|composer\.render|WebGLRenderer\.render|renderScene|renderObjects?|renderBufferDirect|WebGLRenderer\.renderBufferDirect|\(program\)|\(anon\)) /;
  let st = 0, acc = 0; const P0 = profile.startTime; let tt = P0; const runs = [];
  for (let i = 0; i <= S.length; i++) { const n = i < S.length ? byId.get(S[i]) : null; if (i < S.length) tt += D[i]; const idle = !n || n.callFrame.functionName === '(idle)';
    if (idle) { if (acc > 40) runs.push([acc, st, i, tt]); acc = 0; st = i + 1; } else acc += D[i] / 1000; }
  for (const [ms, a0, a1, tEnd] of runs) { const inc = new Map(); for (let i = a0; i < a1; i++) { let id = S[i]; const dt = D[i] / 1000, seen = new Set(); while (id !== undefined) { const k = name(byId.get(id)); if (!seen.has(k)) { seen.add(k); inc.set(k, (inc.get(k) || 0) + dt); } id = parent.get(id); } }
    console.log('RUN ' + ms.toFixed(0) + ' ms at profile +' + ((tEnd - P0) / 1000).toFixed(0) + ' ms: ' + [...inc].filter(([k]) => !GEN.test(k) && !/^\(root\)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 9).map(([k, v]) => k.split(' ').slice(0, 2).join(' ') + ' ' + v.toFixed(0)).join(' | ')); }
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ t0, ft: R.ft, lt: R.lt }));
  console.log('errors', errs.length); await b.close(); })();
