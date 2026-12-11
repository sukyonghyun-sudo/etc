// 부푼 망자 (bloated dead, 12-12): walks in and slams (hero damage and shove), swells beside the hero and bursts (hero and a ghoul inside 3 m hurt, bile
// debuff, pool), killed it bursts 0.55 s later; the pool's ticks and slow; game-camera screenshots of each. usage: node gbloat.js [out]
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/bloat/'; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: 960, height: 600 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  const reset = () => p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const P = __dbg.player; P.set('idle'); P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.aimYaw = 0; P.vel.set(0, 0, 0); P.kb.set(0, 0, 0); P.hp = P.maxHp; for (const b of __dbg.BILE) b.t = b.life; }).then(() => step(10));
  const put = (k, x, z) => p.evaluate(([k, x, z]) => { const e = __dbg.spawnEnemy(k); e.pos.set(x, 0, z); e.lift.position.y = 0; e.set('chase'); e.cd = 0.3; return __dbg.enemies.length - 1; }, [k, x, z]);
  const st = i => p.evaluate(i => { const e = __dbg.enemies[i], P = __dbg.player; return { st: e.st, ak: e.ak && (e.ak.bloat || e.ak.n), d: +e.pos.distanceTo(P.pos).toFixed(2), hp: Math.round(P.hp), bs: +(e.bs || 0).toFixed(2), sx: +e.lift.scale.x.toFixed(2), alive: e.alive }; }, i);
  // 1. walks in and slams
  await reset(); const i0 = await put('bloat', 0, 5); let hp0 = await p.evaluate(() => __dbg.player.hp), seen = {}, L = [];
  await p.evaluate(() => { __dbg.enemies[0].sw = 99; });
  for (let f = 0; f < 300; f++) { await step(1); const s = await st(0); if (s.st === 'atk' && !seen.a) { seen.a = f; L.push('attack starts f' + f + ' at ' + s.d + ' m'); }
    if (seen.a && f === seen.a + 10) await p.screenshot({ path: O + '1_windup.png' }); if (s.hp < hp0 && !seen.h) { seen.h = f; L.push('hero hit f' + f + ' (' + ((f - seen.a) / 30).toFixed(2) + ' s after the start) -' + (hp0 - s.hp)); await p.screenshot({ path: O + '1_slam.png' }); }
    if (seen.h && f > seen.h + 12) { L.push('hero shoved to ' + s.d + ' m'); break; } }
  console.log('slam  ', L.join(' | '));
  // 2. swells beside the hero, bursts; a ghoul 1.5 m off
  await reset(); await put('bloat', 0, 2.2); await put('ghoul', 1.6, 1.2); hp0 = await p.evaluate(() => { const e = __dbg.enemies[0]; e.hp = e.maxHp * 0.5; e.sw = 0; const g = __dbg.enemies[1]; g.cd = 99; g.hp = g.maxHp = 400; return __dbg.player.hp; });
  seen = {}; L = []; for (let f = 0; f < 120; f++) { await step(1); await p.evaluate(() => { __dbg.enemies[1].cd = 99; }); const s = await st(0);
    if (s.ak === 'swell' && seen.s === undefined) { seen.s = f; L.push('swell starts f' + f); } if (seen.s !== undefined && f === seen.s + 24) { await p.screenshot({ path: O + '2_swell.png' }); L.push('mid swell scale ' + s.sx); }
    if (!s.alive && seen.dead === undefined) { seen.dead = f; L.push('burst after ' + ((f - seen.s) / 30).toFixed(2) + ' s'); }
    if (seen.dead !== undefined && f === seen.dead + 2) await p.screenshot({ path: O + '2_burst.png' });
    if (seen.dead !== undefined && f === seen.dead + 20) { const r = await p.evaluate(() => ({ hp: Math.round(__dbg.player.hp), g: Math.round(400 - __dbg.enemies[1].hp), bile: __dbg.ui.BUFFS ? __dbg.ui.BUFFS.map(b => b.k).join(',') : '?', pools: __dbg.BILE.length })); L.push('hero -' + (hp0 - r.hp) + ', ghoul -' + r.g + ', buffs ' + r.bile + ', pools ' + r.pools); await p.screenshot({ path: O + '2_pool.png' }); break; } }
  console.log('swell ', L.join(' | '));
  // 3. killed: falls, bursts 0.55 s later; the hero stands in the pool for 3 s
  await reset(); await put('bloat', 0, 2.0); await p.evaluate(() => { const e = __dbg.enemies[0]; e.sw = 99; e.cd = 99; }); await step(30);
  await p.evaluate(() => { const e = __dbg.enemies[0]; __dbg.hurtEnemy(e, 1e5, __dbg.player.pos, {}); }); seen = {}; L = [];
  for (let f = 0; f < 40; f++) { await step(1); const n = await p.evaluate(() => __dbg.BILE.length); if (n > 0) { L.push('burst ' + (f / 30).toFixed(2) + ' s after the kill'); break; } if (f === 8) await p.screenshot({ path: O + '3_heave.png' }); }
  await p.evaluate(() => { const P = __dbg.player; P.hp = P.maxHp; P.pos.set(0, 0, 2.0); P.kb.set(0, 0, 0); window.__h0 = P.hp; }); await step(90);
  const r3 = await p.evaluate(() => ({ lost: Math.round(__h0 - __dbg.player.hp), max: Math.round(__dbg.player.maxHp), buffs: __dbg.ui.BUFFS ? __dbg.ui.BUFFS.map(b => b.k).join(',') : '?' })); L.push('3 s in the pool: -' + r3.lost + ' of ' + r3.max + ', buffs ' + r3.buffs);
  await p.screenshot({ path: O + '3_inpool.png' });
  // walking speed in and out of the pool
  const walk = () => p.evaluate(() => { const P = __dbg.player; P.set('idle'); const z0 = P.pos.z; return z0; });
  console.log('kill  ', L.join(' | '));
  await step(150); console.log('pools after 5 s', await p.evaluate(() => __dbg.BILE.length));
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
