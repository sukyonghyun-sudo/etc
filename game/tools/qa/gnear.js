// The close view: toggled with V in play, then a fight, a run in each direction and a fireball seen from it. usage: node gnear.js outPrefix [query]
const { open } = require('./lib'); const out = process.argv[2], Q = process.argv[3] || '?fixed&hq';
(async () => { const { b, p, errs, step, shot } = await open({ query: Q });
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); __dbg.holdWaves(); const P = __dbg.player; P.maxHp = P.hp = 1e7; P.pos.set(2, 0, 4); }); await step(40);
  await p.evaluate(() => { const P = __dbg.player.pos; ['templar', 'ghoul', 'knight', 'templar', 'ghoul', 'templar'].forEach((n, i) => { const e = __dbg.spawnEnemy(n); const a = -1.2 + i * 0.48; e.pos.set(P.x + Math.sin(a) * 6.5, 0, P.z - Math.cos(a) * 6.5); }); });
  await step(30); await shot(out + '_0far.png'); const s0 = await p.evaluate(() => JSON.parse(localStorage.getItem('av_settings') || localStorage.getItem(Object.keys(localStorage).find(k => /set/i.test(k)) || '') || '{}').nearcam);
  await p.keyboard.press('v'); await step(12); await shot(out + '_1blend.png'); await step(70); await shot(out + '_2near.png');
  const s1 = await p.evaluate(() => ({ cam: __dbg.camera.position.toArray().map(v => +v.toFixed(2)), pl: __dbg.player.pos.toArray().map(v => +v.toFixed(2)), perf: __dbg.perf() })); console.log('nearcam before', s0, 'after V', JSON.stringify(s1));
  await p.evaluate(() => __dbg.press('atk')); await step(13); await shot(out + '_3atk.png'); await p.evaluate(() => __dbg.press('atk')); await step(22); await shot(out + '_4atk2.png');
  for (const k of ['w', 'a', 'd', 's']) { await p.keyboard.down(k); await step(34); await shot(out + '_5run' + k + '.png'); await p.keyboard.up(k); await step(6); }
  await p.evaluate(() => { const T = __dbg.THREE, P = __dbg.player.pos; __dbg.fx.spawnFireball(new T.Vector3(P.x - 16, 7, P.z - 3), new T.Vector3(P.x - 2.2, 0, P.z - 1.5), { t: 1.2 }); __dbg.fx.spawnFireball(new T.Vector3(P.x + 16, 8, P.z - 5), new T.Vector3(P.x + 2.6, 0, P.z - 2.5), { t: 1.5 }); });
  await step(24); await shot(out + '_6fb1.png'); await step(10); await shot(out + '_7fb2.png'); await step(6); await shot(out + '_8fb3.png');
  await p.keyboard.press('v'); await step(80); await shot(out + '_9back.png'); console.log('errors', errs.length, errs.slice(0, 3).join(' / '), JSON.stringify(await p.evaluate(() => __dbg.perf()))); await b.close(); })();
