// Side pictures of one shield monster in play (12-12 user DM 22:38): one enemy walks in and fights the hero; every 14 frames a picture from his left side
// at hip height (other actors hidden for the shot), tiled by the caller. usage: node gwshot.js outDir kind [extra query]
const { open } = require('./lib'); const fs = require('fs'); const [, , O, K, XQ] = process.argv; fs.mkdirSync(O, { recursive: true });
const src = fs.readFileSync(__dirname + '/gpose.js', 'utf8'); const MEASURE = src.slice(src.indexOf('const MEASURE = ') + 16, src.indexOf('\n(async'));   // leg bones as the audit picks them, projected into each picture (pts)
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' + (XQ || ''), width: 700, height: 700 }); await step(6); await p.evaluate('(' + MEASURE.replace(/;\s*$/, '') + ')()');
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); __dbg.holdWaves(); const P = __dbg.player; P.maxHp = P.hp = 1e7; P.pos.set(0, 0, 0); for (const e of __dbg.enemies.splice(0)) e.remove(); }); await step(30);
  await p.evaluate(K => { const e = __dbg.spawnEnemy(K); e.pos.set(0, 0, 8); e.hp = e.maxHp = 1e6; }, K); await step(4);
  for (let i = 0; i < 24; i++) { if (i % 4 === 2) await p.evaluate(() => __dbg.strike(0)); await step(14);
    const info = await p.evaluate(([K, side]) => { const e = __dbg.enemies.find(e => e.nm === K); const ry = e.root.rotation.y + side; const c = __dbg.camera, pl = __dbg.player.root;
      c.position.set(e.pos.x + Math.sin(ry) * 5.5, 1.1, e.pos.z + Math.cos(ry) * 5.5); c.lookAt(e.pos.x, 1.0, e.pos.z); c.updateMatrixWorld(); const v = pl.visible; pl.visible = false; __dbg.composer.render(); pl.visible = v; const M = __poseM(e, e.root.rotation.y); const W = innerWidth, H = innerHeight;
      const pts = e.model._legs.map(l => [l.s, ...['H', 'K', 'A', 'T'].map(k => { const q = new __dbg.THREE.Vector3().setFromMatrixPosition(l[k].matrixWorld).project(c); return [Math.round((q.x + 1) / 2 * W), Math.round((1 - q.y) / 2 * H)]; }), l.H.name, l.K.name]);
      return e.curName + ' ' + e.st + ' ' + JSON.stringify({ M: M.map(m => [m.s, m.th, m.kd]), pts }); }, [K, i % 2 ? -Math.PI / 2 : Math.PI / 2]);
    await p.screenshot({ path: `${O}${K}_${String(i).padStart(2, '0')}.png` }); console.log(i, info); }
  console.log('errors', errs.length); await b.close(); })();
