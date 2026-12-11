// W6 weapon skills, armour sound and swap (12-12): for the greatsword, the mace and the scythe the whirl (s2) on four ghouls standing 2.6 m around the hero
// and the leap (s3) onto four ghouls 3 m around its landing; logs each ghoul's distance from the hero after the skill and its armour cracks; then taking up
// a mace while standing: the new weapon's scale over the first frames, with game-camera frames of the swap. usage: node gw6.js [out]
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/w6/'; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed', width: 640, height: 400 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  const wpn = v => p.evaluate(v => { const u = __dbg.ui; let it = u.INV.find(i => i && i.base === 'weapon'); if (!it) { u.give(12); it = u.INV.find(i => i && i.base === 'weapon'); } it.v = v; u.EQ.weapon = it; u.recalc(); __dbg.holdWaves(); }, v);
  const ring = (r, cx, cz) => p.evaluate(([r, cx, cz]) => { for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const P = __dbg.player; P.set('idle'); P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.aimYaw = 0; P.vel.set(0, 0, 0); P.hp = P.maxHp; P.mp = 1e6; for (const k in P.cds) P.cds[k] = 0;
    window.__g = [0, 1, 2, 3].map(i => { const e = __dbg.spawnEnemy('ghoul'), a = i / 4 * 6.283 + 0.4; e.pos.set(cx + Math.sin(a) * r, 0, cz + Math.cos(a) * r); e.lift.position.y = 0; e.st = 'idle'; e.cd = 99; e.hp = e.maxHp = 1e7; return e; }); }, [r, cx, cz]).then(() => step(20));
  const res = () => p.evaluate(() => { const P = __dbg.player; return __g.map(e => e.pos.distanceTo(P.pos).toFixed(2) + (e.sund ? ' c' + e.sund : '')).join(', ') + ' | hp lost ' + __g.map(e => Math.round(1e7 - e.hp)).join('/'); });
  for (const [k, v] of [['gs', 0], ['mace', 6], ['scythe', 9]]) { await wpn(v); await step(10);
    await ring(2.6, 0, 0); await p.evaluate(() => __dbg.press('s2')); const L = []; for (let i = 0; i < 50; i++) { await step(1); await p.evaluate(() => { for (const e of __g) e.cd = 99; }); if (i === 14) await p.screenshot({ path: O + k + '_s2.png' }); if (i === 20 || i === 49) L.push(await res()); }
    console.log(k.padEnd(7), 'whirl  dist at 0.7 s:', L[0], ' at 1.7 s:', L[1]);
    await ring(3.2, 0, 0.3); const L2 = []; await p.evaluate(() => { const P = __dbg.player; P.aimYaw = 0; __dbg.press('s3'); }); for (let i = 0; i < 50; i++) { await step(1); await p.evaluate(() => { for (const e of __g) e.cd = 99; }); const hit = await p.evaluate(() => __g.some(e => e.hp < 1e7)); if (hit && !L2.f) { L2.f = i; await p.screenshot({ path: O + k + '_s3.png' }); } if (L2.f !== undefined && i === L2.f + 10) L2.push(await res()); }
    console.log(k.padEnd(7), 'leap   from 3.2 m, 0.33 s after landing:', L2[0]); }
  // swap: greatsword in hand, standing; take up the mace
  await wpn(0); await ring(9, 0, 30); await step(40);
  await p.evaluate(() => { const u = __dbg.ui; u.give(12); const it = u.INV.filter(i => i && i.base === 'weapon' && i !== u.EQ.weapon)[0]; it.v = 6; u.EQ.weapon = it; u.recalc(); });
  const sc = []; for (let i = 0; i <= 16; i++) { const r = await p.evaluate(() => { const W = __dbg.WPN; const m = W && W.m[W.kind]; return m ? +(m.scale.x / m.userData.s0).toFixed(2) : null; }); sc.push(r); if ([1, 3, 6, 12].includes(i)) await p.screenshot({ path: O + 'swap_' + i + '.png' }); await step(1); }
  console.log('swap   mace scale per frame:', sc.join(' '), '| stance k', await p.evaluate(() => __dbg.player.stK.toFixed(2)));
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
