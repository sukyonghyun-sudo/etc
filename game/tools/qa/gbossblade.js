// The forgotten knight's blade at and around each strike's hit moment (12-13, after his sword was held in the fist): side view 5 m, the hero 2.4 m in
// front. usage: node gbossblade.js outDir [query]
const { open } = require('./lib'); const fs = require('fs'); const [, , O, XQ] = process.argv; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' + (XQ || ''), width: 640, height: 480 }); await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await step(15);
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; window.__cam = new __dbg.THREE.PerspectiveCamera(40, 640 / 480, 0.05, 80); const P = __dbg.player; P.pos.set(0, 0, 2.4); P.maxHp = P.hp = 1e9; });
  for (const [c, ts] of [['Attack1', [0.3, 0.5, 0.65]], ['Leap', [0.9, 1.09, 1.25]], ['Attack2', [0.9, 1.18, 1.4]]]) for (const t of ts) {
    await p.evaluate(([c, t]) => { if (!window.__b) { const e = __dbg.spawnEnemy('boss'); window.__b = e; } const e = __b; e.pos.set(0, 0, 0); e.root.rotation.y = 0; e.st = 'gal'; e.hp = e.maxHp = 1e9; e.play(c, 0); if (e.cur) { e.cur.time = t; e.cur.paused = true; } e.mx.update(0); e.lift && (e.lift.position.y = 0); e.applyFix && e.applyFix(0.016); e.root.position.set(0, 0, 0); e.root.updateMatrixWorld(true);
      const C = __cam; C.position.set(5.5, 1.8, 1.2); C.lookAt(0, 1.4, 1.2); C.updateMatrixWorld(); __dbg.renderer.render(__dbg.scene, C); }, [c, t]);
    await p.screenshot({ path: `${O}/${c}_${t}.png` }); }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
