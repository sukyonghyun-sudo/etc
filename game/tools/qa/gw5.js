// W5 contextual heavy strikes (12-12): the attack button on a downed ghoul (execute), right after a perfect dodge (riposte), on a staggered ghoul (punish), against
// the same strike in no special moment; logs which version started, its damage and the hero's hit stop; game-camera frames at each impact. usage: node gw5.js [out]
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/w5/'; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed', width: 640, height: 400 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  const setup = () => p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const P = __dbg.player; P.set('idle'); P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.vel.set(0, 0, 0); P.hp = P.maxHp; P.combo = 0; P.aimYaw = 0;
    const e = __dbg.spawnEnemy('ghoul'); e.pos.set(0, 0, 1.8); e.root.rotation.y = Math.PI; e.lift.position.y = 0; e.st = 'idle'; e.cd = 99; e.hp = e.maxHp = 1e7; window.__e = e; }).then(() => step(30));
  const attack = async name => { const h0 = await p.evaluate(() => { __dbg.press('atk'); return __e.hp; }); let ctx = null, shot = false, hold = 0;
    for (let i = 0; i < 50; i++) { await step(1); const r = await p.evaluate(h0 => { const P = __dbg.player; __e.cd = 99; return { ctx: P.st === 'atk' && P.ctxA ? P.ctxA.ctx : P.st === 'atk' ? 'none' : null, hit: __e.hp < h0, hold: P.hold || 0 }; }, h0); if (r.ctx && !ctx) ctx = r.ctx; hold = Math.max(hold, r.hold);
      if (r.hit && !shot) { shot = true; await step(3); await p.screenshot({ path: O + name + '.png' }); } }
    const d = await p.evaluate(h0 => Math.round(h0 - __e.hp), h0); console.log(name.padEnd(9), 'version', ctx, '| damage', d, '| hit stop', hold.toFixed(3)); };
  await setup(); await attack('plain');
  await setup(); await p.evaluate(() => __dbg.hurtEnemy(__e, 10, __dbg.player.pos.clone(), { force: 6, kb: 2, fx: 'none' })); await step(14); console.log('ghoul state', await p.evaluate(() => __e.st)); await p.evaluate(() => { const P = __dbg.player; P.aimYaw = Math.atan2(__e.pos.x, __e.pos.z); P.root.rotation.y = P.aimYaw; }); await attack('execute');
  await setup(); await p.evaluate(() => { __dbg.press('dodge'); }); await step(2); await p.evaluate(() => __dbg.hurt(5, __e.pos.clone())); await step(16); await p.evaluate(() => { const P = __dbg.player; P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.aimYaw = 0; __e.pos.set(0, 0, 1.8); }); await step(2); await attack('riposte');
  await setup(); await p.evaluate(() => __dbg.hurtEnemy(__e, 10, __dbg.player.pos.clone(), { force: 2.6, kb: 1, fx: 'none' })); await step(3); console.log('ghoul state', await p.evaluate(() => [__e.st, __e.hitDur])); await attack('punish');
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
