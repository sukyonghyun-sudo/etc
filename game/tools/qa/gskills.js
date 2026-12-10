// skills and fireball in the normal play view. usage: node qa_sk.js outPrefix
const { open } = require('./lib'); const out = process.argv[2];
(async () => { const { b, p, errs, step, shot } = await open({ query: '?fixed&hq' });
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); const P = __dbg.player; P.maxHp = P.hp = 1e7; P.maxMp = P.mp = 1e6; P.pos.set(0, 0, 3); }); await step(40);
  await p.evaluate(() => { const P = __dbg.player.pos; ['templar', 'ghoul', 'knight', 'templar', 'ghoul', 'ghoul'].forEach((n, i) => { const e = __dbg.spawnEnemy(n); const a = i / 6 * 6.283; e.pos.set(P.x + Math.sin(a) * 3.2, 0, P.z + Math.cos(a) * 3.2); e.hp = e.maxHp = 1e6; }); }); await step(50);
  for (const s of ['s1', 's2', 's3']) { await p.evaluate(s => { __dbg.player.mp = 1e6; __dbg.press(s); }, s); for (let i = 0; i < 4; i++) { await step(i === 0 ? 12 : 6); await shot(out + '_' + s + '_' + i + '.png'); } await step(70); }
  await p.evaluate(() => { const T = __dbg.THREE, P = __dbg.player.pos; for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; __dbg.fx.spawnFireball(new T.Vector3(P.x + Math.cos(a) * 16, 9, P.z + Math.sin(a) * 16), new T.Vector3(P.x + Math.cos(a) * 2.2, 0, P.z + Math.sin(a) * 2.2), { t: 1.3 + i * 0.12 }); } });
  await step(30); await shot(out + '_fb_0.png'); await step(6); await shot(out + '_fb_1.png'); await step(4); await shot(out + '_fb_2.png'); await step(5); await shot(out + '_fb_3.png'); await step(8); await shot(out + '_fb_4.png');
  console.log('bloomGuard', await p.evaluate(() => window.__bloomGuard)); console.log('skill errors', errs.length, JSON.stringify(await p.evaluate(() => __dbg.perf()))); await b.close(); })();
