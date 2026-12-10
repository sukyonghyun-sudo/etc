const { open } = require('./lib'); const Q = process.argv[2] || '?auto&hq', S = +(process.argv[3] || 40);
(async () => { const { b, p, errs } = await open({ query: Q });
  await p.evaluate(() => { const P = __dbg.player; P.maxHp = P.hp = 1e7; window.__h = []; const I = __dbg.renderer.info; const seen = new Map(I.programs.map(x => [x.cacheKey, x])); const t0 = performance.now();
    const f = () => { for (const x of I.programs) if (!seen.has(x.cacheKey)) { let best = null, bd = 1e9; const ka = x.cacheKey.split(',');
          for (const y of seen.values()) { if (y.name !== x.name) continue; const kb = y.cacheKey.split(','); if (kb.length !== ka.length) continue; let d = 0; for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) d++; if (d < bd) { bd = d; best = kb; } }
          const diff = best ? ka.map((v, i) => v !== best[i] ? i + ':' + String(best[i]).slice(0, 30) + '>' + String(v).slice(0, 30) : null).filter(Boolean) : ['no peer', ka.length];
          __h.push({ t: +((performance.now() - t0) / 1000).toFixed(1), name: x.name, st: __dbg.player.st, fb: __dbg.fx.fireballs.length, diff }); seen.set(x.cacheKey, x); }
      requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await p.waitForTimeout(S * 1000); console.log((await p.evaluate(() => __h)).map(x => JSON.stringify(x)).join('\n')); console.log('errors', errs.length); await b.close(); })();
