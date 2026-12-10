// Boss: intro cinematic, then the fight seen from the play camera (slam, fire, bombardment). usage: node gbossfx.js outPrefix [query]
const { open } = require('./lib'); const out = process.argv[2];
(async () => { const { b, p, errs, step, shot } = await open({ query: process.argv[3] || '?fixed&hq' });
  await p.evaluate(() => { __dbg.ui.begin(false); const P = __dbg.player; P.maxHp = P.hp = 1e7; }); await step(20);
  await p.evaluate(() => { __dbg.setWave(2); for (const e of __dbg.enemies) e.hp = 0; });
  let n = 0; for (; n < 40 && !(await p.evaluate(() => !!__dbg.boss)); n++) await step(10);
  console.log('boss after', n * 10, 'steps:', await p.evaluate(() => !!__dbg.boss));
  for (let i = 0; i < 4; i++) { await step(12); await shot(out + '_intro' + i + '.png'); }
  for (let i = 0; i < 30; i++) { if (!(await p.evaluate(() => document.body.classList.contains('cine')))) break; await step(10); }
  await p.evaluate(() => { const B = __dbg.boss; __dbg.player.pos.copy(B.pos).add({ x: 2.6, y: 0, z: 2.0 }); });
  for (let i = 0; i < 9; i++) { await step(18); if (i % 2 === 0) await p.evaluate(() => __dbg.press('atk')); await shot(out + '_fight' + i + '.png'); }
  console.log('boss state', JSON.stringify(await p.evaluate(() => ({ hp: __dbg.boss && Math.round(__dbg.boss.hp), st: __dbg.boss && __dbg.boss.st, fireballs: __dbg.fx.fireballs.length, bar: getComputedStyle(document.getElementById('boss')).display, ...__dbg.perf() }))));
  console.log('boss errors', errs.length); await b.close(); })();
