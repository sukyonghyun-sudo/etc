// The level-up effect on its own. usage: node glevel.js outPrefix
const { open } = require('./lib');
const out = process.argv[2];
(async () => { const { b, p, errs, step, shot } = await open({ query: '?fixed&hq' });
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); const P = __dbg.player; P.maxHp = P.hp = 1e7; P.pos.set(2, 0, 4); }); await step(40);
  await p.evaluate(() => __dbg.ui.gainXP(1e5));
  for (let i = 0; i < 5; i++) { await step(i ? 5 : 3); await shot(out + '_' + i + '.png'); }
  console.log('errors', errs.length); await b.close(); })();
