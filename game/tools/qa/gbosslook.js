// Rotating bosses side by side with the plain monster they grew from (12-12): no waves, hero hidden, front and three-quarter view; height of each measured
// from its bounding box. usage: node gbosslook.js outDir
const { open } = require('./lib'); const fs = require('fs'); const [, , O] = process.argv; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: 1100, height: 800 }); await step(6);
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); __dbg.holdWaves(); const P = __dbg.player; P.maxHp = P.hp = 1e9; P.pos.set(0, 0, -14); }); await step(20);
  for (const [k, id] of [['knight', 'boss'], ['warden', 'gwarden'], ['choir', 'gchoir'], ['flagellant', 'gflag']]) {
    const h = await p.evaluate(([k, id]) => { for (const e of __dbg.enemies.splice(0)) e.remove(); const T = __dbg.THREE;
      const a = __dbg.spawnEnemy(k), bb = id === 'boss' ? __dbg.spawnEnemy('boss') : __dbg.spawnEnemy(k, id); a.pos.set(-1.6, 0, 0); bb.pos.set(1.9, 0, 0);
      for (const e of [a, bb]) { e.hp = e.maxHp = 1e9; }
      __dbg.player.root.visible = false; window.__pair = [a, bb]; return [a, bb].map(e => { e.root.updateMatrixWorld(true); const bx = new T.Box3().setFromObject(e.model); return +(bx.max.y - bx.min.y).toFixed(2); }); }, [k, id]);
    await step(150); await p.evaluate(() => { const [a, bb] = __pair; a.pos.set(-1.6, 0, 0); bb.pos.set(1.9, 0, 0); for (const e of __pair) { e.root.rotation.y = 0; e.freeze = 1e9; } }); await step(2);
    const h2 = await p.evaluate(() => __pair.map(e => { e.root.updateMatrixWorld(true); const bx = new __dbg.THREE.Box3().setFromObject(e.model); return +(bx.max.y - bx.min.y).toFixed(2) + ':' + e.st; })); console.log('standing', h2.join(' / '));
    for (const [v, ang] of [['front', 0], ['q', 0.7]]) { await p.evaluate(ang => { const c = __dbg.camera; for (const e of __dbg.enemies) { e.root.rotation.y = 0; e.root.visible = true; } c.position.set(Math.sin(ang) * 9, 2.4, Math.cos(ang) * 9); c.lookAt(0.2, 1.5, 0); c.updateMatrixWorld(); __dbg.composer.render(); }, ang); await p.screenshot({ path: `${O}${id}_${v}.png` }); }
    console.log(k, id, 'height plain / boss', h.join(' / '), (h[1] / h[0]).toFixed(2) + 'x'); }
  console.log('errors', errs.length, errs.slice(0, 2)); await b.close(); })();
