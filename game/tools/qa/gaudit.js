// Real-time audit: the autopilot plays for a while; frame times are recorded and screenshots taken. usage: node gaudit.js outPrefix [query] [seconds]
const { open } = require('./lib'); const out = process.argv[2] || 'aud', Q = process.argv[3] || '?auto&hq', S = +(process.argv[4] || 40);
(async () => { const { b, p, errs, shot } = await open({ query: Q });
  await p.evaluate(() => { const P = __dbg.player; P.maxHp = P.hp = 1e7; window.__ft = []; let l = performance.now(); const f = () => { const n = performance.now(); __ft.push(n - l); l = n; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  for (let i = 0; i < S / 4; i++) { await p.waitForTimeout(4000); await shot(`${out}_${i}.png`);
    const r = await p.evaluate(() => { const a = __ft.splice(0).sort((x, y) => x - y); const q = k => +a[Math.min(a.length - 1, Math.floor(a.length * k))].toFixed(1); return { n: a.length, med: q(.5), p95: q(.95), p99: q(.99), max: q(1), wave: __dbg.wave, foes: __dbg.enemies.filter(e => e.alive).length, perf: __dbg.perf() }; });
    console.log(i * 4 + 4, 's', JSON.stringify(r)); }
  console.log('errors', errs.length); await b.close(); })();
