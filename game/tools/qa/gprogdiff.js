// Programs that share a material name but differ in their cache keys: shows which parts of the key differ (why a warmed material still compiles anew).
// usage: node gprogdiff.js [query] [name=Material_1] [waitMs=11000]
const { open } = require('./lib'); const Q = process.argv[2] || '?auto&hq', NAME = process.argv[3] || 'Material_1', W = +(process.argv[4] || 11000);
(async () => { const { b, p, errs } = await open({ query: Q });
  await p.evaluate(() => { const P = __dbg.player; P.maxHp = P.hp = 1e7; }); await p.waitForTimeout(3000);
  await p.evaluate(() => { for (const e of __dbg.enemies.splice(0)) e.remove(); __dbg.setWave(2); __dbg.holdWaves(0.2); }); await p.waitForTimeout(W);
  const r = await p.evaluate(NAME => { const ps = __dbg.renderer.info.programs.filter(x => x.name === NAME).map(x => ({ id: x.id, used: x.usedTimes, key: x.cacheKey.split(',') }));
    const kinds = __dbg.enemies.filter(e => e.alive).map(e => { let has = false; e.model.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.name === NAME) has = true; }); return e.kind + (has ? '*' : ''); });
    return { ps, kinds }; }, NAME);
  console.log('alive (* has ' + NAME + '):', r.kinds.join(' ')); const base = r.ps[0];
  for (const q of r.ps) { const d = []; for (let i = 0; i < Math.max(q.key.length, base.key.length); i++) if (q.key[i] !== base.key[i]) d.push(i + ':' + base.key[i] + '→' + q.key[i]); console.log('prog', q.id, 'used', q.used, 'len', q.key.length, d.slice(0, 12).join('  ')); }
  console.log('errors', errs.length); await b.close(); })();
