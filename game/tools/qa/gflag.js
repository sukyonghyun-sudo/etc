// 사슬 고행자 (chain flagellant, 12-12): the hooked chain thrown from 6.9 m (to the side, so the game camera sees both) (hits, drags the hero in, the flail follows), the same with a roll as it flies (miss)
// and a roll while hooked (snaps), and the self-whipping frenzy; game-camera screenshots of each. usage: node gflag.js [out]
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/flag/'; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: 960, height: 600 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  const reset = () => p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const P = __dbg.player; P.set('idle'); P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.aimYaw = 0; P.vel.set(0, 0, 0); P.kb.set(0, 0, 0); P.hp = P.maxHp; P.hookBy = null; P.rollN = 2; }).then(() => step(10));
  const put = (x, z, o = {}) => p.evaluate(([x, z, o]) => { const e = __dbg.spawnEnemy('flagellant'); e.pos.set(x, 0, z); e.lift.position.y = 0; e.set('chase'); e.cd = 0.3; e.ht = o.ht ?? 0; if (o.hp) e.hp = e.maxHp * o.hp; return 0; }, [x, z, o]);
  const st = () => p.evaluate(() => { const e = __dbg.enemies[0], P = __dbg.player; return { st: e.st, ak: e.ak && (e.ak.flag || e.ak.n), ch: e.ch && e.ch.st, d: +e.pos.distanceTo(P.pos).toFixed(2), pst: P.st, hp: Math.round(P.hp), hook: !!P.hookBy, links: e.chm ? e.chm.m.count : 0, frz: +(e.frzT || 0).toFixed(1), spd: +e.spd.toFixed(2), ehp: Math.round(e.hp / e.maxHp * 100) }; });
  // 1. thrown from 6.9 m (to the side, so the game camera sees both): hooked and dragged
  await reset(); await put(-6.8, 1); let seen = {}, L = [], hp0 = await p.evaluate(() => __dbg.player.hp);
  for (let f = 0; f < 200; f++) { await step(1); const s = await st();
    if (s.ak === 'throw' && seen.t === undefined) { seen.t = f; L.push('throw starts f' + f + ' at ' + s.d + ' m'); }
    if (seen.t !== undefined && f === seen.t + 12) await p.screenshot({ path: O + '1_windup.png' });
    if (s.ch === 'fly' && seen.fl === undefined) { seen.fl = f; L.push('chain leaves the hand ' + ((f - seen.t) / 30).toFixed(2) + ' s in'); }
    if (s.ch === 'fly' && seen.fl !== undefined && f === seen.fl + 3) await p.screenshot({ path: O + '1_flying.png' });
    if (s.hook && seen.h === undefined) { seen.h = f; L.push('hooked ' + ((f - seen.fl) / 30).toFixed(2) + ' s after the cast, -' + (hp0 - s.hp) + ', ' + s.links + ' links'); }
    if (seen.h !== undefined && f === seen.h + 6) await p.screenshot({ path: O + '1_hooked.png' });
    if (seen.h !== undefined && seen.dr === undefined && s.d < 6) { seen.dr = f; await step(4); await p.screenshot({ path: O + '1_drag.png' }); }
    if (seen.h !== undefined && !s.hook && seen.e === undefined) { seen.e = f; L.push('drag done ' + ((f - seen.h) / 30).toFixed(2) + ' s after the hook, hero at ' + s.d + ' m, links ' + s.links); hp0 = s.hp; }
    if (seen.e !== undefined && s.hp < hp0 && seen.f === undefined) { seen.f = f; L.push('flail follows ' + ((f - seen.e) / 30).toFixed(2) + ' s later -' + (hp0 - s.hp)); await p.screenshot({ path: O + '1_flail.png' }); break; } }
  console.log('hook  ', L.join(' | '));
  // 2. a roll as it flies
  await reset(); await put(-6.8, 1); L = []; seen = {};
  for (let f = 0; f < 120; f++) { await step(1); const s = await st(); if (s.ch === 'fly' && !seen.r) { seen.r = 1; await p.evaluate(() => __dbg.press('dodge')); }
    if (seen.r && s.ch && s.ch !== 'fly' && !seen.c) { seen.c = 1; L.push('chain ' + s.ch + ', hooked ' + s.hook + ', hero ' + s.pst); }
    if (seen.c && s.st !== 'atk') { L.push('after the throw: links ' + s.links); break; } }
  console.log('roll  ', L.join(' | '));
  // 3. a roll while hooked
  await reset(); await put(-6.8, 1); L = []; seen = {};
  for (let f = 0; f < 120; f++) { await step(1); const s = await st(); if (s.hook && !seen.h) { seen.h = f; } if (seen.h && f === seen.h + 8) { await p.evaluate(() => __dbg.press('dodge')); }
    if (seen.h && f > seen.h + 8 && s.ch === 'snap' && !seen.s) { seen.s = 1; L.push('snapped, hooked ' + s.hook + ', hero ' + s.pst + ' at ' + s.d + ' m'); await p.screenshot({ path: O + '3_snap.png' }); }
    if (seen.s && s.st !== 'atk') { L.push('hero still at ' + s.d + ' m, links ' + s.links); break; } }
  console.log('free  ', L.join(' | '));
  // 4. the frenzy
  await reset(); await put(-4.6, 0.5, { ht: 99, hp: 0.5 }); L = []; seen = {};
  for (let f = 0; f < 140; f++) { await step(1); await p.evaluate(() => { __dbg.enemies[0].ht = 99; }); const s = await st();
    if (s.ak === 'whip' && seen.w === undefined) { seen.w = f; L.push('whips himself at ' + s.ehp + ' %'); } if (seen.w !== undefined && f === seen.w + 30) await p.screenshot({ path: O + '4_whip.png' });
    if (s.frz > 0 && !seen.z) { seen.z = 1; L.push('frenzy after ' + ((f - seen.w) / 30).toFixed(2) + ' s, health ' + s.ehp + ' %, speed ' + s.spd); break; } }
  console.log('frenzy', L.join(' | '));
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
