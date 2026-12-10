// Does a Playwright evaluate call by itself cause a long frame? Records rAF intervals, makes a no-op evaluate every 1.5 s, lists frames over 40 ms.
const { open } = require('./lib');
(async () => { const { b, p, errs } = await open({ query: process.argv[2] || '?auto&hq' });
  await p.evaluate(() => { const P = __dbg.player; P.maxHp = P.hp = 1e7; window.__ft = []; let last = performance.now(); const f = t => { __ft.push([t, t - last]); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await p.waitForTimeout(3000); const marks = [];
  for (let i = 0; i < 5; i++) { marks.push(await p.evaluate(() => performance.now())); await p.waitForTimeout(1500); }
  for (let i = 0; i < 3; i++) { marks.push(await p.evaluate(() => { __dbg.holdWaves(1e9); return performance.now(); })); await p.waitForTimeout(1500); }
  const ft = await p.evaluate(() => __ft); const long = ft.filter(f => f[1] > 40 && f[0] > marks[0] - 1000);
  console.log('evaluate calls at', marks.map(m => m.toFixed(0)).join(' '));
  for (const f of long) { const m = marks.reduce((a, x) => Math.abs(f[0] - x) < Math.abs(f[0] - a) ? x : a, marks[0]); console.log('long frame', f[1].toFixed(0), 'ms, ends', (f[0] - m).toFixed(0), 'ms from nearest evaluate'); }
  console.log('frames', ft.length, 'errors', errs.length); await b.close(); })();
