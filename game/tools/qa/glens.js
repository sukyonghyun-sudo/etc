// A fireball started behind the camera must not fly past the lens (it used to fill the view). usage: node glens.js outPrefix
const { open } = require('./lib');
const out = process.argv[2];
(async () => { const { b, p, errs, step, shot } = await open({ query: '?fixed&hq' });
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); const P = __dbg.player; P.maxHp = P.hp = 1e7; P.pos.set(2, 0, 4); }); await step(40);
  const info = await p.evaluate(() => { const T = __dbg.THREE, P = __dbg.player.pos, c = __dbg.camera.position; const f = __dbg.fx.spawnFireball(new T.Vector3(P.x + 0.5, 11, P.z + 16), new T.Vector3(P.x - 1, 0, P.z - 0.5), { t: 1.3 }); return { cam: [c.x, c.y, c.z], pl: [P.x, P.y, P.z], from: [f.a.x, f.a.y, f.a.z] }; });
  console.log(JSON.stringify(info));
  await step(9); for (let i = 0; i < 6; i++) { await step(2); await shot(out + '_' + i + '.png'); }
  await step(16); await shot(out + '_land.png'); console.log('errors', errs.length); await b.close(); })();
