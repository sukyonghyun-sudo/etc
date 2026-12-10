// Chrome trace of the start of a wave (real time): top trace events by total duration on the page's main thread and the GPU process,
// inside the longest frame after the wave call. usage: node gwavetrace.js [query=?auto&hq] [wave=1]
const { open } = require('./lib'); const Q = process.argv[2] || '?auto&hq', WV = +(process.argv[3] || 1);
(async () => { const { b, p, errs } = await open({ query: Q }); const c = await p.context().newCDPSession(p);
  await p.evaluate(() => { const P = __dbg.player; P.maxHp = P.hp = 1e7; }); await p.waitForTimeout(3000);
  await p.evaluate(() => { for (const e of __dbg.enemies.splice(0)) e.remove(); __dbg.holdWaves(1e9); }); await p.waitForTimeout(1000);
  const ev = []; c.on('Tracing.dataCollected', d => ev.push(...d.value)); const done = new Promise(r => c.once('Tracing.tracingComplete', r));
  await c.send('Tracing.start', { categories: 'blink.user_timing,devtools.timeline,disabled-by-default-devtools.timeline,v8,v8.execute,blink,gpu,disabled-by-default-v8.gc', transferMode: 'ReportEvents' });
  await p.evaluate(w => { __dbg.setWave(w); __dbg.holdWaves(0.2); performance.mark('wavecall'); }, WV);
  await p.waitForTimeout(1500); await c.send('Tracing.end'); await done;
  const mark = ev.find(e => e.name === 'wavecall'), fa = ev.filter(e => e.name === 'FireAnimationFrame'); const main = fa.length ? fa[0].pid : null;
  const frames = ev.filter(e => e.name === 'AnimationFrameFired' || e.name === 'FireAnimationFrame').filter(e => e.pid === main && e.dur).sort((a, b) => b.dur - a.dur);
  const f = frames[0]; console.log('longest rAF callback:', f ? (f.dur / 1000).toFixed(1) + ' ms at +' + ((f.ts - mark.ts) / 1000).toFixed(0) + ' ms' : 'none');
  const top = (pred, n) => { const m = new Map(); for (const e of ev) if (e.dur && pred(e)) m.set(e.name, (m.get(e.name) || 0) + e.dur / 1000); return [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => v.toFixed(1).padStart(7) + ' ' + k).join('\n'); };
  const lo = f ? f.ts - 5000 : 0, hi = f ? f.ts + f.dur + 60000 : Infinity;
  console.log('main thread events inside it (+60 ms after):'); console.log(top(e => e.pid === main && e.tid === f.tid && e.ts >= lo && e.ts <= hi, 22));
  console.log('rAF callbacks over 30 ms:', frames.filter(e => e.dur > 30000).map(e => '+' + ((e.ts - mark.ts) / 1000).toFixed(0) + ':' + (e.dur / 1000).toFixed(0)).join(' '));
  console.log('GPU process in the same window:'); console.log(top(e => e.pid !== main && e.ts >= lo && e.ts <= hi && !/RunTask|Sleep|ThreadControllerImpl/.test(e.name), 10));
  console.log('errors', errs.length); await b.close(); })();
