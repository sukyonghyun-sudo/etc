// Long frames in real-time play and what ran inside each: rAF intervals matched to CPU profile samples (self and game-code inclusive time).
// usage: [PHONE=1] node gspikes.js [query=?auto&hq] [seconds=20] [thresholdMs=60] [setWaveAt2s]
const { open } = require('./lib'); const Q = process.argv[2] || '?auto&hq', SEC = +(process.argv[3] || 20), TH = +(process.argv[4] || 60), SW = process.argv[5];
(async () => { const { b, p, errs } = await open(process.env.PHONE ? { query: Q, width: 844, height: 390, ctxOpts: { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } } : { query: Q });
  const c = await p.context().newCDPSession(p);
  await p.evaluate(() => { const P = __dbg.player; P.maxHp = P.hp = 1e7; window.__ft = []; let last = performance.now(); const f = t => { __ft.push([t, t - last]); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await p.waitForTimeout(2500);
  await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 200 }); await c.send('Profiler.start'); const pnow0 = await p.evaluate(() => performance.now());
  if (SW) { await p.waitForTimeout(2000); await p.evaluate(w => { __dbg.setWave(w); __dbg.holdWaves(0.2); }, +SW); }
  await p.waitForTimeout(SEC * 1000); const { profile } = await c.send('Profiler.stop'); const ft = await p.evaluate(() => __ft);
  const byId = new Map(profile.nodes.map(n => [n.id, n])), parent = new Map(); for (const n of profile.nodes) for (const ch of n.children || []) parent.set(ch, n.id);
  const nm = n => `${n.callFrame.functionName || '(anon)'} L${n.callFrame.lineNumber + 1} ${n.callFrame.url.split('/').pop().split('?')[0].slice(0, 16)}`;
  const ts = []; let t = 0; for (const d of profile.timeDeltas) { t += d; ts.push(pnow0 + t / 1000); }
  const all = ft.filter(f => f[0] > pnow0), long = all.filter(f => f[1] > TH), srt = all.map(f => f[1]).sort((a, b) => a - b);
  console.log('frames', all.length, 'median', srt[srt.length >> 1].toFixed(1), 'p99', srt[Math.floor(srt.length * 0.99)].toFixed(1), 'max', srt[srt.length - 1].toFixed(1), '| over', TH, 'ms:', long.length);
  for (const f of long) { const a = f[0] - f[1], z = f[0]; const self = new Map(), inc = new Map(); let n = 0;
    profile.samples.forEach((id, i) => { if (ts[i] < a || ts[i] > z) return; n++; const dt = profile.timeDeltas[i] / 1000, k = nm(byId.get(id)); self.set(k, (self.get(k) || 0) + dt); const seen = new Set(); let q = id; while (q !== undefined) { const kk = nm(byId.get(q)); if (!seen.has(kk)) { seen.add(kk); inc.set(kk, (inc.get(kk) || 0) + dt); } q = parent.get(q); } });
    const top = (m, flt, k) => [...m].filter(([x]) => flt(x)).sort((x, y) => y[1] - x[1]).slice(0, k).map(([x, v]) => x.split(' ').slice(0, 2).join(' ') + ' ' + v.toFixed(0)).join(' | ');
    console.log(`\nLONG ${f[1].toFixed(0)} ms at +${(a - pnow0).toFixed(0)} ms (${n} samples)`); console.log('  self: ' + top(self, x => !/^\(idle\)/.test(x), 7));
    console.log('  game: ' + top(inc, x => /index\.html|ui_/.test(x) && !/^(loop|frame|\(anon\)) /.test(x), 8)); console.log('  three: ' + top(inc, x => /three\.|Pass|Composer|Loader/.test(x) && !/^(render|WebGLRenderer\.render|renderScene|renderObjects?|composer) /.test(x), 6)); }
  console.log('\nerrors', errs.length); await b.close(); })();
