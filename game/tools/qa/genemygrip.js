// Enemy weapon grips (12-12, WEAPON MASTERY W1, user: check enemies the same way): every armed enemy kind stands alone in front of a free camera, idle and
// mid-attack, from the front and its weapon side; the camera aims at its right hand. usage: node genemygrip.js [out dir] [kinds]
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/egrip/'; fs.mkdirSync(O, { recursive: true });
const KINDS = (process.argv[3] || 'templar,apostate,knight,bellringer,warden,boss').split(',');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: 800, height: 800 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const T = __dbg.THREE; window.__gcam = new T.PerspectiveCamera(30, 1, 0.05, 60);
    window.__hand = e => { let h = null; e.model.traverse(o => { if (!h && o.isBone && /(RightHand|R_wrist|handr|HandR)(_\d+)?$/.test(o.name)) h = o; }); return h; };
    window.__shoot = (e, dir, dist) => { e.root.updateMatrixWorld(true); const h = __hand(e), T = __dbg.THREE, m = h ? new T.Vector3().setFromMatrixPosition(h.matrixWorld) : e.pos.clone().add(new T.Vector3(0, 1.2, 0)); const ry = e.root.rotation.y;
      const w = new T.Vector3(Math.cos(ry) * dir[0] + Math.sin(ry) * dir[2], dir[1], -Math.sin(ry) * dir[0] + Math.cos(ry) * dir[2]).normalize(); __gcam.position.copy(m).addScaledVector(w, dist); __gcam.lookAt(m); const pv = __dbg.player.root.visible, ev = e.root.visible; __dbg.player.root.visible = false; e.root.visible = true; e.model.visible = true; __dbg.renderer.setRenderTarget(null); __dbg.renderer.render(__dbg.scene, __gcam); __dbg.player.root.visible = pv; e.root.visible = ev; return h ? h.name : 'no hand bone'; }; });
  const P = await p.evaluate(() => { const P = __dbg.player; P.pos.set(0, 0, -30); return 1; });
  for (const k of KINDS) {
    const hn = await p.evaluate(k => { for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const e = __dbg.spawnEnemy(k); e.pos.set(0, 0, 0); e.root.rotation.y = 0; e.lift.position.y = 0; e.st = 'idle'; e.cd = 99; e.hp = e.maxHp = 1e9; window.__e = e; return __hand(e) ? __hand(e).name : null; }, k);
    await step(40); const shots = [];
    for (const [ph, setup] of [['idle', 0], ['attack', 1]]) {
      if (setup) { await p.evaluate(() => { const P = __dbg.player; P.pos.set(0, 0, 1.6); __e.cd = 0; __e.st = 'chase'; }); for (let i = 0; i < 90; i++) { await step(1); const st = await p.evaluate(() => { __e.pos.set(0, 0, 0); __dbg.player.hp = __dbg.player.maxHp; return __e.st + ' ' + (__e.curName || ''); }); if (/atk|attack|slam|swing|cast/i.test(st) && i > 8) { await step(6); break; } } }
      for (const [vn, d] of [['front', [0, 0.1, 1]], ['side', [-1, 0.15, 0.2]]]) { await p.evaluate(([d, k]) => __shoot(__e, d, k === 'boss' ? 3.2 : 1.6), [d, k]); const f = `${k}_${ph}_${vn}.png`; await p.screenshot({ path: O + f }); shots.push(f); } }
    const st = await p.evaluate(() => __e.st + ' ' + (__e.curName || '')); console.log(k, 'hand bone', hn, '| last state', st);
    await p.evaluate(() => { __dbg.player.pos.set(0, 0, -30); }); }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
