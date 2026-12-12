// Templar strikes in play: when the hero loses health, which clip and clip time was the templar in (should be the blade coming down / the thrust out). usage: node gtmhit.js [query]
const { open } = require('./lib'); const [, , Q] = process.argv;
(async () => { const { b, p, errs, step } = await open({ query: Q || '?fixed', width: 600, height: 500 }); await step(8);
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); __dbg.holdWaves(); const P = __dbg.player; P.maxHp = P.hp = 1e7; P.pos.set(0, 0, 0); for (const e of __dbg.enemies.splice(0)) e.remove(); }); await step(30);
  await p.evaluate(() => { const e = __dbg.spawnEnemy('templar'); e.pos.set(0, 0, 3); e.hp = e.maxHp = 1e6; window.__tm = e; }); await step(4);
  const hits = []; let hp = await p.evaluate(() => __dbg.player.hp);
  for (let i = 0; i < 600; i++) { await step(1); const r = await p.evaluate(() => { const e = window.__tm, P = __dbg.player; return { hp: P.hp, c: e.curName, t: e.cur ? +e.cur.time.toFixed(2) : null, st: e.st }; });
    if (r.hp < hp) hits.push(`${(i / 30).toFixed(2)}s ${r.c}@${r.t} -${Math.round(hp - r.hp)}`); hp = r.hp; }
  console.log('hits', hits.length, hits.join(' | ')); console.log('errors', errs.length); await b.close(); })();
