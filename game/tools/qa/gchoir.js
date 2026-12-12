// 합창하는 살덩이 (fused choir, 12-12): the scream from 5 m (stuns; a roll during the stun is refused), a roll at the peak (no stun), the hero backing out
// past 7.5 m during the breath (no stun), 13 % of its health taken during the breath (the scream is cut), and the clawing grab close in; game-camera shots.
// usage: node gchoir.js [out]
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/choir/'; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: 960, height: 600 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  const reset = () => p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const P = __dbg.player; P.set('idle'); P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.aimYaw = 0; P.vel.set(0, 0, 0); P.kb.set(0, 0, 0); P.hp = P.maxHp; P.stunT = 0; P.rollN = 2; }).then(() => step(10));
  const put = (x, z, o = {}) => p.evaluate(([x, z, o]) => { const e = __dbg.spawnEnemy('choir'); e.pos.set(x, 0, z); e.lift.position.y = 0; e.set('chase'); e.cd = o.cd ?? 99; e.sc = o.sc ?? 0; e.spd = o.spd ?? e.spd; return 0; }, [x, z, o]);
  const st = () => p.evaluate(() => { const e = __dbg.enemies[0], P = __dbg.player; return { st: e.st, ak: e.ak && (e.ak.choir || e.ak.n), t: +(e.stT || 0).toFixed(2), d: +Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z).toFixed(2), pst: P.st, hp: Math.round(P.hp), stun: +(P.stunT || 0).toFixed(2), shells: __dbg.SHELLS.length, daze: __dbg.ui.BUFFS.some(b => b.k === 'daze') }; });
  // 1. the scream from 5 m, to the side so the game camera sees both
  await reset(); await put(-5, 0.5, { spd: 0 }); let seen = {}, L = [], hp0 = await p.evaluate(() => __dbg.player.hp);
  for (let f = 0; f < 200; f++) { await step(1); const s = await st();
    if (s.ak === 'scream' && seen.s === undefined) { seen.s = f; L.push('scream starts at ' + s.d + ' m'); }
    if (seen.s !== undefined && f === seen.s + 22) await p.screenshot({ path: O + '1_breath.png' });
    if (s.shells && seen.p === undefined) { seen.p = f; L.push('burst ' + ((f - seen.s) / 30).toFixed(2) + ' s in'); }
    if (seen.p !== undefined && f === seen.p + 5) await p.screenshot({ path: O + '1_burst.png' });
    if (s.stun > 0 && seen.k === undefined) { seen.k = f; L.push('hero stunned ' + s.stun + ' s, -' + (hp0 - s.hp) + ', icon ' + s.daze); await p.evaluate(() => __dbg.press('dodge')); }
    if (seen.k !== undefined && f === seen.k + 6) { L.push('roll pressed while stunned: hero ' + s.pst); await p.screenshot({ path: O + '1_stunned.png' }); }
    if (seen.k !== undefined && s.pst !== 'hurt' && seen.e === undefined) { seen.e = f; L.push('free after ' + ((f - seen.k) / 30).toFixed(2) + ' s (' + s.pst + ')'); }
    if (seen.e !== undefined && s.st !== 'atk') { L.push('scream over ' + ((f - seen.s) / 30).toFixed(2) + ' s after the start'); break; } }
  console.log('scream', L.join(' | '));
  // 2. a roll at the burst
  await reset(); await put(-5, 0.5, { spd: 0 }); L = []; seen = {};
  for (let f = 0; f < 120; f++) { await step(1); const s = await st(); if (s.ak === 'scream' && s.t >= 1.05 && !seen.r) { seen.r = 1; await p.evaluate(() => __dbg.press('dodge')); }
    if (s.shells && !seen.b) { seen.b = f; } if (seen.b && f === seen.b + 4) { L.push('rolled through: stunned ' + (s.stun > 0) + ', hero ' + s.pst + ', icon ' + s.daze); break; } }
  console.log('roll  ', L.join(' | '));
  // 3. backing out past 7.5 m during the breath
  await reset(); await put(-6.8, 0.5, { spd: 0 }); L = []; seen = {};
  for (let f = 0; f < 120; f++) { await step(1); const s = await st(); if (s.ak === 'scream' && !seen.m) { seen.m = 1; await p.evaluate(() => { __dbg.player.pos.x = 2.2; }); }
    if (s.shells && !seen.b) { seen.b = f; } if (seen.b && f === seen.b + 4) { L.push('at ' + s.d + ' m: stunned ' + (s.stun > 0) + ', hero ' + s.pst); break; } }
  console.log('away  ', L.join(' | '));
  // 4. 13 % of its health during the breath
  await reset(); await put(-3.5, 0.5, { spd: 0 }); L = []; seen = {};
  for (let f = 0; f < 90; f++) { await step(1); const s = await st(); if (s.ak === 'scream' && s.t > 0.5 && !seen.h) { seen.h = 1; await p.evaluate(() => { const e = __dbg.enemies[0]; __dbg.hurtEnemy(e, e.maxHp * 0.13, __dbg.player.pos, { kb: 4 }); }); L.push('hit at ' + s.t + ' s into the breath'); }
    if (seen.h && f > 40) { L.push('choir ' + s.st + ', shells ' + s.shells + ', hero stunned ' + (s.stun > 0)); break; } }
  console.log('cut   ', L.join(' | '));
  // 5. the clawing grab
  await reset(); await put(-2.0, 0.3, { sc: 99, cd: 0.2 }); L = []; seen = {}; hp0 = await p.evaluate(() => __dbg.player.hp);
  for (let f = 0; f < 150; f++) { await step(1); await p.evaluate(() => { __dbg.enemies[0].sc = 99; }); const s = await st();
    if (s.ak === 'Attack' && seen.a === undefined) { seen.a = f; L.push('grab starts at ' + s.d + ' m'); }
    if (seen.a !== undefined && f === seen.a + 18) await p.screenshot({ path: O + '5_grab.png' });
    if (seen.a !== undefined && s.hp < hp0 && seen.h === undefined) { seen.h = f; L.push('hit ' + ((f - seen.a) / 30).toFixed(2) + ' s in, -' + (hp0 - s.hp)); }
    if (seen.h !== undefined && f === seen.h + 12) { L.push('hero shoved to ' + s.d + ' m'); break; } }
  console.log('grab  ', L.join(' | '));
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
