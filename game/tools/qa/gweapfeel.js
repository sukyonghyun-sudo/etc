// W3 hit feel per weapon (12-12): for each weapon kind, each strike lands on a ghoul (flesh) and on a knight (armour) standing in front; logs the hit stop on the
// hero's weapon and in the body, how far the body is thrown in 0.6 s, the reaction tier (0 flinch, 1 stagger, 2 hurled), and how far the hero turns toward a target
// 90 degrees to the side during the first 0.15 s of a wind-up. Also a frame from the game camera just after each first-strike impact. usage: node gweapfeel.js [out dir]
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/feel/'; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed', width: 640, height: 400 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; });
  for (const kind of ['gs', 'mace', 'scythe']) {
    const v = { gs: 0, mace: 6, scythe: 9 }[kind]; await p.evaluate(v => { const u = __dbg.ui; u.give(12); const it = u.INV.find(i => i && i.base === 'weapon'); it.v = v; u.EQ.weapon = it; u.recalc(); }, v); await step(10);
    for (const foe of ['ghoul', 'knight']) for (let s = 0; s < 3; s++) {
      await p.evaluate(([foe]) => { for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const P = __dbg.player; P.set('idle'); P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.aimYaw = 0; P.vel.set(0, 0, 0); P.hp = P.maxHp;
        const e = __dbg.spawnEnemy(foe); e.pos.set(0, 0, 1.7); e.root.rotation.y = Math.PI; e.lift.position.y = 0; e.st = 'idle'; e.cd = 99; e.hp = e.maxHp = 1e7; window.__e = e; }, [foe]); await step(30);
      const r = await p.evaluate(s => { const P = __dbg.player, e = __e; e.pos.set(0, 0, 1.7); P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.combo = s; __dbg.strike(s); let hold = 0, frz = 0, z0 = null, t = 0, tier = -1, shot = false;
        for (let i = 0; i < 90; i++) { window.__step(1); e.cd = 99; hold = Math.max(hold, P.hold || 0); frz = Math.max(frz, e.freeze || 0); if (z0 === null && e.hp < e.maxHp) { z0 = e.pos.clone(); tier = e.react; t = i; } if (z0 !== null && i - t >= 36) break; }
        return { hold: +hold.toFixed(3), freeze: +frz.toFixed(3), thrown: z0 ? +e.pos.distanceTo(z0).toFixed(2) : -1, tier, st: e.st }; }, s);
      console.log(kind.padEnd(7), foe.padEnd(7), 'strike', s + 1, JSON.stringify(r)); }
    // turning into a wind-up: target 90 degrees to the right
    const tr = await p.evaluate(() => { for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const P = __dbg.player; P.set('idle'); P.root.rotation.y = 0; for (let i = 0; i < 20; i++) window.__step(1); P.combo = 0; __dbg.strike(0); P.aimYaw = -Math.PI / 2; const r0 = P.root.rotation.y; for (let i = 0; i < 9; i++) { P.aimYaw = -Math.PI / 2; window.__step(1); } return +((r0 - P.root.rotation.y) * 180 / Math.PI).toFixed(0); });
    console.log(kind.padEnd(7), 'turned', tr, 'deg in 0.15 s of the wind-up (target 90)');
    // impact frame from the game camera, strike 1 on a ghoul
    await p.evaluate(() => { for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const P = __dbg.player; P.set('idle'); P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.aimYaw = 0; const e = __dbg.spawnEnemy('ghoul'); e.pos.set(0, 0, 1.7); e.root.rotation.y = Math.PI; e.lift.position.y = 0; e.st = 'idle'; e.cd = 99; e.hp = e.maxHp = 1e7; window.__e = e; }); await step(30);
    await p.evaluate(() => { __dbg.player.combo = 0; __dbg.strike(0); }); for (let i = 0; i < 40; i++) { await step(1); if (await p.evaluate(() => __e.hp < __e.maxHp)) { await step(3); break; } }
    await p.screenshot({ path: O + kind + '_impact.png' }); }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
