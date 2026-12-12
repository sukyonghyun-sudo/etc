// Knock-back look (12-13): the greatsword combo 1-2-3 on one enemy, a post where it stood before strike 3, a game-camera shot when it has stopped.
// usage: node gkbshot.js outDir [query]   writes kb_<kind>.png
const { open } = require('./lib'); const [, , OUT, XQ] = process.argv; const fs = require('fs'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed' + (XQ || ''), width: 900, height: 600 }); await step(6);
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); __dbg.holdWaves(); const P = __dbg.player; P.maxHp = P.hp = 1e7; for (const e of __dbg.enemies.splice(0)) e.remove(); }); await step(30);
  for (const K of ['ghoul', 'eater', 'templar', 'knight']) {
    await p.evaluate(K => { const P = __dbg.player; for (const e of __dbg.enemies.splice(0)) e.remove(); P.pos.set(0, 0, 0); P.vel.set(0, 0, 0); P.kb.set(0, 0, 0); P.root.rotation.y = P.aimYaw = 0; P.st = 'idle'; P.combo = 0;
      const e = __dbg.spawnEnemy(K); e.pos.set(0, 0, 1.6); e.hp = e.maxHp = 1e7; e.cd = 99; if (window._kbPost) window._kbPost.parent.remove(window._kbPost); }, K); await step(75);   // (let it rise from the ground: cut short, its dissolve never ends and it stays invisible)
    await p.evaluate(() => { const P = __dbg.player, e = __dbg.enemies[0]; P.pos.set(0, 0, 0); P.root.rotation.y = P.aimYaw = 0; e.pos.set(0, 0, 1.6); e.st = 'idle'; e.stT = 9; e.cd = 99; }); await step(4);
    for (const c of [0, 1]) { await p.evaluate(c => { const e = __dbg.enemies[0]; e.st = 'idle'; e.stT = 9; e.cd = 99; __dbg.strike(c); }, c); await step(17); }
    const d0 = await p.evaluate(() => { const T = __dbg.THREE, e = __dbg.enemies[0], m = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 2.2, 8), new T.MeshBasicMaterial({ color: 0xd8c08a })); m.position.set(e.pos.x, 1.1, e.pos.z); e.root.parent.add(m); window._kbPost = m; window._kb0 = e.pos.clone(); e.st = 'idle'; e.stT = 9; __dbg.strike(2); return 0; });
    let mx = 0; for (let i = 0; i < 15; i++) { await step(2); const q = await p.evaluate(() => { const e = __dbg.enemies[0]; return [e.pos.distanceTo(window._kb0), e.st]; }); mx = Math.max(mx, q[0]); }
    await p.evaluate(() => { const T = __dbg.THREE, k = window._kb0, c = new T.PerspectiveCamera(36, 900 / 600, 0.1, 80); c.position.set(k.x - 5.2, 2.2, k.z + 0.8); c.lookAt(k.x, 0.7, k.z + 0.8); __dbg.renderer.render(__dbg.scene, c); });
    await p.screenshot({ path: OUT + '/kb_' + K + '.png' }); console.log(K, 'strike 3 shove', mx.toFixed(2)); }
  console.log('errors', errs.length, errs.slice(0, 2)); await b.close(); })();
