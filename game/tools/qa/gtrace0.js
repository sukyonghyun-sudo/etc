// What fills the long frame ~1 s after the game is ready (12-12, NEXT_TASKS "two long frames about 1 s after play starts"): a Chrome trace of the first
// seconds of autoplay; prints every main-thread / GPU slice over 40 ms with its heaviest children. usage: node gtrace0.js [query=?auto&hq] [seconds=2.5]
const { open } = require('./lib'); const fs = require('fs'); const Q = process.argv[2] || '?auto&hq', S = +(process.argv[3] || 2.5);
(async () => { const { b, p, errs } = await open({ query: Q });
  const cats = ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'v8', 'v8.execute', 'gpu', 'disabled-by-default-gpu.service', 'blink', 'cc', 'viz', 'toplevel', 'disabled-by-default-v8.gc', 'loading'];
  const path = require('os').tmpdir() + '/av_trace0.json'; await b.startTracing(p, { path, categories: cats }); const t0 = Date.now();
  await p.evaluate(() => { const P = __dbg.player; P.maxHp = P.hp = 1e7; window.__lf = []; let l = performance.now(); const t0 = l; const f = () => { const t = performance.now(); if (t - l > 60) window.__lf.push([+((t - t0) / 1000).toFixed(2), Math.round(t - l)]); l = t; if (t - t0 < 6000) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await p.waitForTimeout(S * 1000); await b.stopTracing(); console.log('long frames', JSON.stringify(await p.evaluate(() => window.__lf)));
  const T = JSON.parse(fs.readFileSync(path, 'utf8')); const ev = (T.traceEvents || T).filter(e => e.ph === 'X' && e.dur);
  const th = {}; for (const e of (T.traceEvents || T)) if (e.ph === 'M' && e.name === 'thread_name') th[e.pid + ':' + e.tid] = e.args.name;
  const big = ev.filter(e => e.dur > 40000 && !/^(ThreadControllerImpl|RunTask|ThreadPool|MessageLoop|SequenceManager)/.test(e.name)).sort((a, c) => a.ts - c.ts);
  const base = Math.min(...ev.map(e => e.ts));
  for (const e of big) { const kids = ev.filter(k => k.pid === e.pid && k.tid === e.tid && k.ts >= e.ts && k.ts + k.dur <= e.ts + e.dur && k !== e && k.dur > 5000).sort((a, c) => c.dur - a.dur).slice(0, 8);
    console.log(((e.ts - base) / 1e6).toFixed(2) + 's', (e.dur / 1000).toFixed(0) + 'ms', th[e.pid + ':' + e.tid] || e.tid, e.name, JSON.stringify(e.args).slice(0, 120));
    for (const k of kids) console.log('     ', (k.dur / 1000).toFixed(0) + 'ms', k.name, JSON.stringify(k.args).slice(0, 160)); }
  console.log('errors', errs.length); await b.close(); })();
