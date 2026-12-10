// Enemy fall and rise clips: head height over clip time (for the knock-down: when the body is on the ground, how long a clip lasts).
// usage: node gdeathclip.js
const { open } = require('./lib');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&nostart' });
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies.splice(0)) e.remove(); });
  for (const [kind, clips] of [['templar', ['Death']], ['knight', ['Death']]]) {
    await p.evaluate(k => { __dbg.spawnEnemy(k, new __dbg.THREE.Vector3(0, 0, 4)); }, kind); await step(80);
    for (const n of clips) { const r = await p.evaluate(n => { const e = __dbg.enemies[__dbg.enemies.length - 1]; e.st = 'qa'; e.lift.position.y = 0; e.play(n, false, 0, 0); const c = e.cur, d = c.getClip().duration, out = [];
        for (let t = 0; t <= d + 1e-6; t += 0.1) { c.time = t; e.mx.update(0); e.root.updateMatrixWorld(true); out.push(t.toFixed(1) + ':' + e.rig.head.matrixWorld.elements[13].toFixed(2) + '/' + new __dbg.THREE.Box3().setFromObject(e.model, true).max.y.toFixed(2)); } return { d, out }; }, n);
      console.log(`${kind} ${n} dur ${r.d.toFixed(2)}  head y  ${r.out.join(' ')}`); }
    await p.evaluate(() => { for (const e of __dbg.enemies.splice(0)) e.remove(); }); }
  console.log('errors', errs.length, errs.slice(0, 2)); await b.close(); })();
