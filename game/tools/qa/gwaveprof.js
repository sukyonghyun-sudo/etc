// CPU profile of the first half second of a wave (real time), self time per function including GC and native. usage: node gwaveprof.js [query] [setWave=2]
const { open } = require('./lib'); const Q = process.argv[2] || '?auto&hq', WV = +(process.argv[3] || 2);
(async () => { const { b, p, errs } = await open({ query: Q }); const c = await p.context().newCDPSession(p);
  await p.evaluate(() => { const P = __dbg.player; P.maxHp = P.hp = 1e7; }); await p.waitForTimeout(3000);
  await p.evaluate(() => { for (const e of __dbg.enemies.splice(0)) e.remove(); __dbg.holdWaves(1e9); }); await p.waitForTimeout(1000);
  await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 100 }); await c.send('Profiler.start');
  await p.evaluate(w => { __dbg.setWave(w); __dbg.holdWaves(0.25); }, WV); await p.waitForTimeout(700);
  const { profile } = await c.send('Profiler.stop'); const byId = new Map(profile.nodes.map(n => [n.id, n])), parent = new Map(); for (const n of profile.nodes) for (const ch of n.children || []) parent.set(ch, n.id);
  const nm = n => `${n.callFrame.functionName || '(anon)'} L${n.callFrame.lineNumber + 1} ${n.callFrame.url.split('/').pop().split('?')[0].slice(0, 18)}`;
  const self = new Map(), inc = new Map(); profile.samples.forEach((id, i) => { const dt = profile.timeDeltas[i] / 1000; const k = nm(byId.get(id)); self.set(k, (self.get(k) || 0) + dt); const seen = new Set(); let q = id; while (q !== undefined) { const kk = nm(byId.get(q)); if (!seen.has(kk)) { seen.add(kk); inc.set(kk, (inc.get(kk) || 0) + dt); } q = parent.get(q); } });
  console.log('self:'); console.log([...self].filter(([k]) => !/^\(idle\)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => v.toFixed(1).padStart(7) + ' ' + k).join('\n'));
  console.log('inclusive (game code):'); console.log([...inc].filter(([k]) => /index\.html|ui_/.test(k) && !/^(loop|frame) /.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 18).map(([k, v]) => v.toFixed(1).padStart(7) + ' ' + k).join('\n'));
  console.log('errors', errs.length); await b.close(); })();
