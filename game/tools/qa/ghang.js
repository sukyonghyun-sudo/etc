// 목매단 것 (hanged thing, 12-12): lowered on its rope and out of reach (a blow does nothing), drifting after the hero; the shudder and the drop on a hero who stands
// still (knocked down), a roll during the shudder (missed), the ground lunge, and the haul back up below 40 %; game-camera shots. usage: node ghang.js [out]
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/hang/'; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs } = await open({ query: '?fixed&hq', width: 960, height: 600 });
  const step = async n => { const r = await p.evaluate(n => { try { window.__step(n, 1 / 30); return 0; } catch (e) { return e.stack; } }, n); if (r) throw new Error(r); };
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  const reset = () => p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const P = __dbg.player; __dbg.unburyHero(); P.set('idle'); P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.aimYaw = 0; P.vel.set(0, 0, 0); P.kb.set(0, 0, 0); P.hp = P.maxHp; P.stunT = 0; }).then(() => step(10));
  const put = (x, z, o = {}) => p.evaluate(([x, z, o]) => { const e = __dbg.spawnEnemy('hanged'); e.pos.set(x, 0, z); if (o.hp) e.hp = e.maxHp * o.hp; if (o.ground) { e.set('chase'); e.lift.position.y = 0; e.cd = o.cd ?? 99; } return 0; }, [x, z, o]);
  const st = () => p.evaluate(() => { const e = __dbg.enemies.find(o => o.kind === 'hanged'), P = __dbg.player; return { st: e.st, ph: e.hph || '', ak: e.ak && (e.ak.hang || e.ak.n), y: +e.lift.position.y.toFixed(2), hp: Math.round(e.hp), d: +Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z).toFixed(2), pst: P.st, php: Math.round(P.hp), rope: !!(e.rope && e.rope.visible), stun: +(P.stunT || 0).toFixed(2) }; });
  // 1. lowered, out of reach, drifting; then the drop on a hero who stands still
  await reset(); await put(-5, 0.5); let L = [], seen = {}, s;
  for (let f = 0; f < 60; f++) { await step(1); s = await st(); if (s.st === 'hang' && seen.h === undefined) { seen.h = f; L.push('hanging after ' + (f / 30).toFixed(2) + ' s at y ' + s.y + ', rope ' + s.rope); break; } }
  await step(20); s = await st(); const hp0 = s.hp; await p.evaluate(() => { const e = __dbg.enemies[0]; __dbg.hurtEnemy(e, 50, __dbg.player.pos.clone(), {}); }); s = await st(); L.push('struck while hanging: health ' + hp0 + ' -> ' + s.hp + ', d ' + s.d);
  await p.screenshot({ path: O + '1_hang.png' }); const php0 = s.php;
  for (let f = 0; f < 200; f++) { await step(1); s = await st();
    if (s.ph === 'shudder' && seen.s === undefined) { seen.s = f; L.push('shudders at d ' + s.d); }
    if (seen.s !== undefined && f === seen.s + 12) await p.screenshot({ path: O + '1_shudder.png' });
    if (s.ph === 'fall' && seen.f === undefined) { seen.f = f; L.push('rope snaps ' + ((f - seen.s) / 30).toFixed(2) + ' s later, rope ' + s.rope); }
    if (s.ak === 'land' && seen.l === undefined) { seen.l = f; L.push('lands ' + ((f - seen.f) / 30).toFixed(2) + ' s later: hero ' + s.pst + ' -' + (php0 - s.php) + ', no-roll ' + s.stun); await p.evaluate(() => __dbg.press('dodge')); }
    if (seen.l !== undefined && f === seen.l + 3) { L.push('roll pressed at once: hero ' + s.pst); await p.screenshot({ path: O + '1_land.png' }); }
    if (seen.l !== undefined && s.st === 'chase') { L.push('up and hunting ' + ((f - seen.l) / 30).toFixed(2) + ' s after landing'); break; } }
  console.log('drop  ', L.join(' | '));
  // 2. a roll during the shudder
  await reset(); await put(-1.0, 0.3); L = []; seen = {};
  for (let f = 0; f < 200; f++) { await step(1); s = await st(); if (s.ph === 'shudder' && !seen.s) { seen.s = 1; await step(10); await p.evaluate(() => { const P = __dbg.player; P.root.rotation.y = Math.PI / 2; P.aimYaw = Math.PI / 2; __dbg.press('dodge'); }); }
    if (s.ak === 'land') { L.push('landed: hero ' + s.pst + ' at d ' + s.d + ', health ' + s.php); break; } }
  console.log('roll  ', L.join(' | '));
  // 3. the throttling lunge on the ground
  await reset(); await put(-1.8, 0.3, { ground: true, cd: 0.2 }); L = []; seen = {}; let h0 = (await st()).php;
  for (let f = 0; f < 150; f++) { await step(1); s = await st(); if (s.ak === 'Attack' && seen.a === undefined) { seen.a = f; L.push('lunge starts at ' + s.d + ' m'); }
    if (seen.a !== undefined && f === seen.a + 22) await p.screenshot({ path: O + '3_lunge.png' });
    if (seen.a !== undefined && s.php < h0) { L.push('hit ' + ((f - seen.a) / 30).toFixed(2) + ' s in, -' + (h0 - s.php)); break; } }
  console.log('lunge ', L.join(' | '));
  // 4. hauled back up below 40 %
  await reset(); await put(-3, 0.3, { ground: true, hp: 0.35 }); L = []; seen = {};
  for (let f = 0; f < 120; f++) { await step(1); s = await st(); if (s.ph === 'hoist' && seen.h === undefined) { seen.h = f; L.push('hoist starts'); }
    if (seen.h !== undefined && f === seen.h + 22) await p.screenshot({ path: O + '4_hoist.png' });
    if (seen.h !== undefined && s.ph === 'drift') { L.push('hanging again ' + ((f - seen.h) / 30).toFixed(2) + ' s later at y ' + s.y + ', rope ' + s.rope); break; } }
  console.log('hoist ', L.join(' | '));
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
