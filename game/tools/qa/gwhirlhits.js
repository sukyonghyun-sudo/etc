// Whirlwind hits: enemies placed round the hero at different angles and distances; every damage event per enemy with its time, and the hero's turn count.
// usage: node gwhirlhits.js
const { open } = require('./lib');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&nostart' });
  await p.evaluate(() => { const P = __dbg.player; __dbg.holdWaves(); for (const e of __dbg.enemies.splice(0)) e.remove(); P.maxHp = P.hp = 1e7; P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.st = 'idle'; P.mp = P.maxMp = 1e4; for (const k in P.cds) P.cds[k] = 0;
    [[0, 1.6], [1.6, 2.4], [3.1, 3.0], [4.4, 2.0], [5.5, 3.6]].forEach(([a, r], i) => { const e = __dbg.spawnEnemy(i % 2 ? 'ghoul' : 'templar'); e.pos.set(Math.sin(a) * r, 0, Math.cos(a) * r); e.maxHp = e.hp = 1e6; e.cd = 99; e.T.spd = 0; }); });
  await step(75); const rows = [];
  await p.evaluate(() => { window.__hp = __dbg.enemies.map(e => e.hp); window.__ry0 = __dbg.player.root.rotation.y; __dbg.press('s2'); });
  for (let i = 0; i < 90; i++) { await step(1, 1 / 30); rows.push(await p.evaluate(i => { const out = []; __dbg.enemies.forEach((e, k) => { e.cd = 99; e.pos.set(...[[0, 1.6], [1.6, 2.4], [3.1, 3.0], [4.4, 2.0], [5.5, 3.6]].map(([a, r]) => [Math.sin(a) * r, 0, Math.cos(a) * r])[k]); if (e.hp < __hp[k]) { out.push([k, Math.round(__hp[k] - e.hp)]); __hp[k] = e.hp; } }); return { t: ((i + 1) / 30).toFixed(2), st: __dbg.player.st, turns: ((__ry0 - __dbg.player.root.rotation.y) / (2 * Math.PI)).toFixed(2), hits: out }; }, i)); }
  const per = {}; for (const r of rows) for (const [k, d] of r.hits) (per[k] = per[k] || []).push(r.t + ':' + d);
  for (const k of Object.keys(per)) console.log('enemy', k, 'hits', per[k].length, per[k].join(' '));
  console.log('turns at end', rows[rows.length - 1].turns, 'state', rows.map(r => r.st).join('').replace(/(s2)+/g, 's2…').replace(/(idle)+/g, 'idle…'));
  console.log('errors', errs.length); await b.close(); })();
