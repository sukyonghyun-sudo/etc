// 무덤 파는 자 (gravedigger, 12-12): grave dirt flung from 6 m (buries the feet: walking keys do nothing, a roll press only struggles and shortens it), a roll as
// the dirt flies (not buried), the call below 50 % (three pounds, two dead rise beside the hero), and the spade close in; game-camera shots. usage: node gdig.js [out]
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/dig/'; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs } = await open({ query: '?fixed&hq', width: 960, height: 600 }); const step = async n => { const r = await p.evaluate(n => { try { window.__step(n, 1 / 30); return 0; } catch (e) { return e.stack; } }, n); if (r) throw new Error(r); };
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  const reset = () => p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const P = __dbg.player; __dbg.unburyHero(); P.set('idle'); P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.aimYaw = 0; P.vel.set(0, 0, 0); P.kb.set(0, 0, 0); P.hp = P.maxHp; P.rollN = 2; P.rolls = 2; }).then(() => step(10));
  const put = (x, z, o = {}) => p.evaluate(([x, z, o]) => { const e = __dbg.spawnEnemy('digger'); e.pos.set(x, 0, z); e.lift.position.y = 0; e.set('chase'); e.cd = o.cd ?? 99; e.ft = o.ft ?? 0; e.spd = o.spd ?? e.spd; if (o.hp) e.hp = e.maxHp * o.hp; return 0; }, [x, z, o]);
  const st = () => p.evaluate(() => { const e = __dbg.enemies.find(o => o.kind === 'digger'), P = __dbg.player; return { st: e.st, ak: e.ak && (e.ak.dig || e.ak.n), t: +(e.stT || 0).toFixed(2), d: +Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z).toFixed(2), pst: P.st, hp: Math.round(P.hp), root: +(P.rootT || 0).toFixed(2), clods: __dbg.CLODS.length, icon: __dbg.ui.BUFFS.some(b => b.k === 'buried'), px: +P.pos.x.toFixed(2), n: __dbg.enemies.filter(o => o.alive).length, gh: __dbg.enemies.filter(o => o.called && o.kind === 'ghoul').map(o => +Math.hypot(o.pos.x - P.pos.x, o.pos.z - P.pos.z).toFixed(1)) }; });
  // 1. the dirt from 6 m
  await reset(); await put(-6, 0.5, { spd: 0 }); let seen = {}, L = [], hp0 = await p.evaluate(() => __dbg.player.hp);
  for (let f = 0; f < 220; f++) { await step(1); const s = await st();
    if (s.ak === 'fling' && seen.s === undefined) { seen.s = f; L.push('fling starts at ' + s.d + ' m'); }
    if (seen.s !== undefined && f === seen.s + 25) await p.screenshot({ path: O + '1_scoop.png' });
    if (s.clods && seen.c === undefined) { seen.c = f; L.push('dirt leaves ' + ((f - seen.s) / 30).toFixed(2) + ' s in'); }
    if (seen.c !== undefined && f === seen.c + 6) await p.screenshot({ path: O + '1_flying.png' });
    if (s.root > 0 && seen.r === undefined) { seen.r = f; L.push('lands ' + ((f - seen.c) / 30).toFixed(2) + ' s later: buried ' + s.root + ' s, -' + (hp0 - s.hp) + ', icon ' + s.icon + ', hero x ' + s.px); seen.x = s.px; await p.keyboard.down('d'); }
    if (seen.r !== undefined && f === seen.r + 12) { await p.keyboard.up('d'); L.push('walking 0.4 s: moved ' + (s.px - seen.x).toFixed(2) + ' m, hero ' + s.pst); await p.screenshot({ path: O + '1_buried.png' }); await p.evaluate(() => __dbg.press('dodge')); }
    if (seen.r !== undefined && f === seen.r + 14) L.push('roll pressed: hero ' + s.pst + ', left ' + s.root + ' s');
    if (seen.r !== undefined && s.root === 0 && seen.e === undefined) { seen.e = f; L.push('free after ' + ((f - seen.r) / 30).toFixed(2) + ' s, icon ' + s.icon); break; } }
  console.log('dirt  ', L.join(' | '));
  // 2. a roll as the dirt flies
  await reset(); await put(-6, 0.5, { spd: 0 }); L = []; seen = {};
  for (let f = 0; f < 150; f++) { await step(1); const s = await st(); if (s.clods && !seen.r) { seen.r = 1; await p.evaluate(() => { __dbg.player.root.rotation.y = 0; __dbg.press('dodge'); }); }
    if (seen.r && !s.clods && !seen.l) { seen.l = 1; L.push('landed: buried ' + (s.root > 0) + ', hero ' + s.pst); break; } }
  console.log('roll  ', L.join(' | '));
  // 3. the call below 50 %
  await reset(); await put(-4, 0.5, { spd: 0, hp: 0.45, ft: 99 }); L = []; seen = {};
  for (let f = 0; f < 150; f++) { await step(1); const s = await st();
    if (s.ak === 'call' && seen.c === undefined) { seen.c = f; L.push('call starts, enemies ' + s.n); }
    if (seen.c !== undefined && f === seen.c + 30) await p.screenshot({ path: O + '3_pound.png' });
    if (s.gh.length && seen.g === undefined) { seen.g = f; L.push(s.gh.length + ' dead rise ' + ((f - seen.c) / 30).toFixed(2) + ' s in, at ' + s.gh.join(' / ') + ' m from the hero'); }
    if (seen.g !== undefined && f === seen.g + 20) { await p.screenshot({ path: O + '3_rise.png' }); break; } }
  console.log('call  ', L.join(' | '));
  // 4. the spade
  await reset(); await put(-1.9, 0.3, { ft: 99, cd: 0.2 }); L = []; seen = {}; hp0 = await p.evaluate(() => __dbg.player.hp);
  for (let f = 0; f < 150; f++) { await step(1); await p.evaluate(() => { __dbg.enemies[0].ft = 99; }); const s = await st();
    if (s.ak === 'Attack' && seen.a === undefined) { seen.a = f; L.push('spade starts at ' + s.d + ' m'); }
    if (seen.a !== undefined && f === seen.a + 20) await p.screenshot({ path: O + '4_spade.png' });
    if (seen.a !== undefined && s.hp < hp0 && seen.h === undefined) { seen.h = f; L.push('hit ' + ((f - seen.a) / 30).toFixed(2) + ' s in, -' + (hp0 - s.hp)); break; } }
  console.log('spade ', L.join(' | '));
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
