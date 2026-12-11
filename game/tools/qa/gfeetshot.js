// Feet against the floor, before / after the ground-contact fix (12-12). The hero (idle, running, each strike at its impact) and the ghoul and the knight in their
// attacks are shot from the side at ankle height, close; OFF=1 switches the fix off (groundFix and toesFollow) for the "before" pictures. Output: _qa/review/feet/
const { open } = require('./lib'); const O = require('path').resolve(__dirname, '../../../_qa/review/feet') + '/'; const OFF = !!process.env.OFF; const tag = OFF ? 'before' : 'after';
(async () => { const { b, p, step } = await open({ query: '?fixed', width: 560, height: 360 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(off => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const T = __dbg.THREE; window.__gcam = new T.PerspectiveCamera(32, 560 / 360, 0.05, 60);
    window.__off = a => { if (off) { a.groundFix = () => {}; a.toesFollow = () => {}; } }; __off(__dbg.player);
    window.__shoot = (a, side, dist, others) => { a.root.updateMatrixWorld(true); const T = __dbg.THREE, ry = a.root.rotation.y, m = a.pos.clone().add(new T.Vector3(0, 0.22, 0)); const w = new T.Vector3(Math.cos(ry) * side, 0.12, -Math.sin(ry) * side).normalize();
      __gcam.position.copy(m).addScaledVector(w, dist); __gcam.lookAt(m); const hid = []; for (const o of others) { hid.push(o.root.visible); o.root.visible = false; } a.root.visible = true; __dbg.renderer.setRenderTarget(null); __dbg.renderer.render(__dbg.scene, __gcam); others.forEach((o, i) => o.root.visible = hid[i]); }; }, OFF);
  const shots = []; const snap = async (name, who, side, dist) => { await p.evaluate(([w, s, d]) => { const P = __dbg.player; const a = w === 'hero' ? P : __e; __shoot(a, s, d, w === 'hero' ? __dbg.enemies : [P]); }, [who, side, dist]); const f = `${tag}_${name}.png`; await p.screenshot({ path: O + f }); shots.push(f); };
  await p.evaluate(() => { const P = __dbg.player; P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.set('idle'); }); await step(40); await snap('hero_idle', 'hero', 1, 2.2);
  for (let i = 0; i < 26; i++) { await p.evaluate(() => { __dbg.player.vel.set(0, 0, 4.8); }); await step(1); } await snap('hero_run', 'hero', 1, 2.4);
  await p.evaluate(() => { const P = __dbg.player; P.vel.set(0, 0, 0); P.set('idle'); }); await step(30);
  for (let k = 0; k < 3; k++) { await p.evaluate(k => { __dbg.player.pos.set(0, 0, 0); __dbg.strike(k); }, k); const hit = await p.evaluate(k => __dbg.ATK[k].hit, k); await step(Math.round(hit * 60 * 0.5) + 1); await snap('hero_strike' + (k + 1), 'hero', 1, 2.4); await step(40); }
  await p.evaluate(() => { __dbg.player.pos.set(0, 0, -30); });
  for (const k of ['ghoul', 'knight']) { await p.evaluate(k => { for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const e = __dbg.spawnEnemy(k); __off(e); e.pos.set(0, 0, 0); e.root.rotation.y = 0; e.lift.position.y = 0; e.st = 'idle'; e.cd = 99; e.hp = e.maxHp = 1e9; window.__e = e; }, k); await step(30);
    await p.evaluate(() => { __dbg.player.pos.set(0, 0, 1.5); __e.cd = 0; __e.st = 'chase'; }); let lo = 9, best = -1;
    for (let i = 0; i < 70; i++) { await step(1); await p.evaluate(() => { __e.pos.set(0, 0, 0); __dbg.player.hp = __dbg.player.maxHp; }); }
    await snap(k + '_attack', 'enemy', 1, 2.6); }
  console.log(shots.join(' ')); await b.close(); })();
