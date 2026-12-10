// Finds what draws the pale half-dome on the second strike: the same frames as ganim.js atk, each shot once as is and once with the sword trail hidden.
const { open } = require('./lib'); const out = process.argv[2];
(async () => { const { b, p, errs, step, shot } = await open({ query: '?fixed&hq&closeup&nostart' }); const clip = { x: 290, y: 40, width: 700, height: 640 };
  await p.evaluate(() => { const P = __dbg.player; P.maxHp = P.hp = 1e7; P.pos.set(2, 0, 4); P.vel.set(0, 0, 0); P.root.rotation.y = Math.PI / 2; P.st = 'idle'; }); await step(30);
  for (let k = 0; k < 2; k++) { await p.evaluate(() => __dbg.press('atk')); for (let i = 0; i < 8; i++) { await step(1, 1 / 60); await step(1, 1 / 60);
      if (k === 1 && i >= 4) { const info = await p.evaluate(() => { const t = __dbg.trail; return { vis: t.mesh.visible, on: +t.on.toFixed(2), combo: __dbg.player.combo, at: +__dbg.player.atkT.toFixed(3), sc: p => 0 }; }); console.log(i, JSON.stringify(info));
        await shot(`${out}_${i}_on.png`, clip); await p.evaluate(() => { __dbg.trail.mesh.visible = false; }); await step(1, 1e-7); await shot(`${out}_${i}_off.png`, clip); }
      if (i === 3) await p.evaluate(() => __dbg.press('atk')); } }
  console.log('errors', errs.length); await b.close(); })();
