// Finds what a long frame coincides with: new textures, programs or geometries. usage: node ghitch.js [query] [seconds]
const { open } = require('./lib'); const Q = process.argv[2] || '?auto&hq', S = +(process.argv[3] || 40);
(async () => { const { b, p, errs } = await open({ query: Q });
  await p.evaluate(() => { const P = __dbg.player; P.maxHp = P.hp = 1e7; window.__h = []; const I = __dbg.renderer.info; let l = performance.now(), m = [I.memory.textures, I.programs.length, I.memory.geometries], t0 = l;
    const f = () => { const n = performance.now(), c = [I.memory.textures, I.programs.length, I.memory.geometries]; if (n - l > 60) __h.push({ t: +((n - t0) / 1000).toFixed(1), ms: Math.round(n - l), tex: c[0] - m[0], prog: c[1] - m[1], geo: c[2] - m[2], foes: __dbg.enemies.length, fb: __dbg.fx.fireballs.length, st: __dbg.player.st }); m = c; l = n; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await p.waitForTimeout(S * 1000); console.log((await p.evaluate(() => __h)).map(x => JSON.stringify(x)).join('\n')); console.log('errors', errs.length); await b.close(); })();
