// Enemy and its weapon, whole body, through one strike (12-13, user DM 02:35: monster swords too small / not held / the spade still stretches).
// Free camera 3.6 m off the right hand, front and side, 6 moments of the attack clip (env TIMES=0.3,0.9,... for set moments). usage: node gwfull.js outDir kinds [dist]
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2]; fs.mkdirSync(O, { recursive: true }); const KINDS = (process.argv[3] || 'templar,digger,knight').split(','), DIST = +(process.argv[4] || 3.6);
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' + (process.env.XQ || ''), width: 600, height: 600 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const T = __dbg.THREE; window.__gcam = new T.PerspectiveCamera(32, 1, 0.05, 60); __dbg.player.pos.set(0, 0, -30);
    window.__look = (e, dir, dist) => { e.root.updateMatrixWorld(true); const T = __dbg.THREE, m = e.pos.clone().add(new T.Vector3(0, 1.1, 0)); const ry = e.root.rotation.y;
      const w = new T.Vector3(Math.cos(ry) * dir[0] + Math.sin(ry) * dir[2], dir[1], -Math.sin(ry) * dir[0] + Math.cos(ry) * dir[2]).normalize(); __gcam.position.copy(m).addScaledVector(w, dist); __gcam.lookAt(m);
      __dbg.player.root.visible = false; __dbg.renderer.render(__dbg.scene, __gcam); __dbg.player.root.visible = true; }; });
  for (const k of KINDS) {
    const info = await p.evaluate(k => { for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const e = __dbg.spawnEnemy(k); e.pos.set(0, 0, 0); e.root.rotation.y = 0; e.st = 'gal'; e.lift.position.y = 0; e.root.visible = e.model.visible = true; e.hp = e.maxHp = 1e9; window.__e = e;
      const A = e.T.atks && e.T.atks[0]; return A ? { n: A.n, d: e.clip(A.n).duration } : null; }, k);
    if (!info) { console.log(k, 'no attack'); continue; } await step(4);
    const TS = process.env.TIMES ? process.env.TIMES.split(',').map(Number) : null; for (let i = 0; i < (TS ? TS.length : 6); i++) { const t = TS ? TS[i] : info.d * (0.1 + i * 0.16);
      for (const [vn, d] of [['front', [0.25, 0.12, 1]], ['side', [-1, 0.12, 0.15]]]) {
        await p.evaluate(([n, t, d, D]) => { const e = __e; e.play(n, 0); if (e.cur) { e.cur.time = t; e.cur.paused = true; } e.mx.update(0); e.lift.position.y = 0; e.root.visible = e.model.visible = true; e.applyFix && e.applyFix(0.016); __look(e, d, D); }, [info.n, t, d, DIST]);
        await p.screenshot({ path: `${O}/${k}_${i}_${vn}.png` }); } }
    console.log(k, JSON.stringify(info)); }
  console.log('errors', errs.length, errs.slice(0, 3).join(' / ')); await b.close(); })();
