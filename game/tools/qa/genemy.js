// Each enemy in close-up, alone with the hero: how it stands, holds its gear, walks in and strikes. usage: node genemy.js outPrefix [kinds=templar,knight,ghoul,apostate,boss]
const { open } = require('./lib'); const out = process.argv[2], kinds = (process.argv[3] || 'templar,knight,ghoul,apostate').split(',');
(async () => { const { b, p, errs, step, shot } = await open({ query: '?fixed&hq&closeup' }); const clip = { x: 60, y: 30, width: 860, height: 660 };
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); const P = __dbg.player; P.maxHp = P.hp = 1e7; P.pos.set(2, 0, 4); P.root.rotation.y = -Math.PI / 2; });
  for (const n of kinds) { await p.evaluate(n => { __dbg.setWave(0); const P = __dbg.player; P.pos.set(2, 0, 4); P.root.rotation.y = -Math.PI / 2; const e = __dbg.spawnEnemy(n); e.pos.set(P.pos.x - (n === 'boss' ? 4.2 : 3.0), 0, P.pos.z + 0.5); e.root.rotation.y = Math.PI / 2; }, n);
    await step(34); for (let i = 0; i < 12; i++) { await step(4); await shot(out + '_' + n + i + '.png', clip); }
    await p.evaluate(() => { for (const e of __dbg.enemies.splice(0)) e.remove(); }); await step(4); }
  console.log('errors', errs.length, errs.slice(0, 3).join(' / ')); await b.close(); })();
