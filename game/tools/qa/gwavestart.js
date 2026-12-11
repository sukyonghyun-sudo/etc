// Real-time frame intervals around a wave start, with what changed in each frame (wave number, enemies added, first time a kind appears), no profiler attached
// (attaching one hid the long frame). Repeats the wave call several times. usage: [PHONE=1] node gwavestart.js [query=?auto&hq] [runs=4]
const { open } = require('./lib'); const Q = process.argv[2] || '?auto&hq', RUNS = +(process.argv[3] || 4);
(async () => { const { b, p, errs } = await open({ query: Q + (process.env.PHONE ? '&phone' : '') });
  await p.evaluate(() => { const P = __dbg.player; P.maxHp = P.hp = 1e7; }); await p.waitForTimeout(3000);
  for (let r = 0; r < RUNS; r++) {
    await p.evaluate(() => { for (const e of __dbg.enemies.splice(0)) e.remove(); __dbg.holdWaves(1e9); }); await p.waitForTimeout(1500);
    const res = await p.evaluate(async (wv) => { const log = []; let last = performance.now(), w0 = __dbg.wave, n0 = __dbg.enemies.length, kinds = new Set(), stop = false;
      const tick = () => { const t = performance.now(), dt = t - last; last = t; const w = __dbg.wave, n = __dbg.enemies.length, ev = [];
        if (w !== w0) ev.push('wave ' + w); if (n > n0) { ev.push('+' + (n - n0) + ' enemies'); for (const e of __dbg.enemies.slice(n0)) if (!kinds.has(e.kind)) { kinds.add(e.kind); ev.push('first ' + e.kind); } }
        w0 = w; n0 = n; log.push([+t.toFixed(0), +dt.toFixed(1), ev.join(', ')]); if (!stop) requestAnimationFrame(tick); };
      requestAnimationFrame(tick); const t0 = performance.now(); __dbg.setWave(wv); __dbg.holdWaves(0.2);
      await new Promise(r => setTimeout(r, 3500)); stop = true; return log.map(([t, dt, ev]) => [t - t0, dt, ev]); }, +(process.env.W || 3) + r % 2);
    const long = res.filter(f => f[1] > 40); const evs = res.filter(f => f[2]);
    console.log(`run ${r}: frames ${res.length}, over 40 ms: ` + (long.map(f => `+${f[0].toFixed(0)}:${f[1].toFixed(0)}ms`).join(' ') || 'none'));
    console.log('   events: ' + evs.map(f => `+${f[0].toFixed(0)}(${f[1].toFixed(0)}ms) ${f[2]}`).join(' | ')); }
  console.log('errors', errs.length); await b.close(); })();
