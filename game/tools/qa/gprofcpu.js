// CPU profile of a stretch of real-time play: top functions by self time. usage: node gprofcpu.js [query] [startSec] [lenSec]
const { open } = require('./lib'); const Q = process.argv[2] || '?auto&hq', T0 = +(process.argv[3] || 0), L = +(process.argv[4] || 3);
(async () => { const { b, p, errs } = await open({ query: Q }); const c = await p.context().newCDPSession(p);
  await p.evaluate(() => { const P = __dbg.player; P.maxHp = P.hp = 1e7; });
  if (T0) await p.waitForTimeout(T0 * 1000); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 500 }); await c.send('Profiler.start'); await p.waitForTimeout(L * 1000);
  const { profile } = await c.send('Profiler.stop'); const self = new Map(), dt = profile.timeDeltas, byId = new Map(profile.nodes.map(n => [n.id, n]));
  profile.samples.forEach((id, i) => { const n = byId.get(id), k = `${n.callFrame.functionName || '(anon)'} L${n.callFrame.lineNumber + 1}:${n.callFrame.columnNumber} ${n.callFrame.url.split('/').pop().slice(0, 24)}`; self.set(k, (self.get(k) || 0) + dt[i] / 1000); });
  console.log([...self].sort((a, b) => b[1] - a[1]).slice(0, 22).map(([k, v]) => v.toFixed(0).padStart(6) + ' ms  ' + k).join('\n')); console.log('errors', errs.length); await b.close(); })();
