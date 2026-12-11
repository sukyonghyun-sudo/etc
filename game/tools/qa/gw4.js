// W4 weapon mechanics (12-12): greatsword momentum (third strike after two that landed vs after a miss), mace sunder (cracks per strike, a fixed 100 blow before
// and after), mace against the warden's shield from the front, scythe reap (how far a ghoul is dragged toward the hero's front by each strike). Game-camera
// frames of each in out dir. usage: node gw4.js [out dir]
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/w4/'; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed', width: 640, height: 400 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  const wpn = v => p.evaluate(v => { const u = __dbg.ui; u.give(12); const it = u.INV.find(i => i && i.base === 'weapon'); it.v = v; u.EQ.weapon = it; u.recalc(); __dbg.holdWaves(); }, v);
  const setup = (kind, x, z) => p.evaluate(([kind, x, z]) => { for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const P = __dbg.player; P.set('idle'); P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.vel.set(0, 0, 0); P.hp = P.maxHp; P.combo = 0;
    const e = __dbg.spawnEnemy(kind); e.pos.set(x, 0, z); e.root.rotation.y = Math.PI; e.lift.position.y = 0; e.st = 'idle'; e.cd = 99; e.hp = e.maxHp = 1e7; window.__e = e; for (let i = 0; i < 30; i++) { e.pos.set(x, 0, z); window.__step(1); } }, [kind, x, z]);
  // one strike: returns damage dealt and where the foe ends; hold = keep the foe in place
  const strike = (s, hold, away) => p.evaluate(([s, hold, away]) => { const P = __dbg.player, e = __e, z = e.pos.clone(); if (away) e.pos.set(0, 0, -9); P.combo = s; __dbg.strike(s); const h0 = e.hp;
    for (let i = 0; i < 40; i++) { if (hold || away) e.pos.copy(away ? new __dbg.THREE.Vector3(0, 0, -9) : z); e.cd = 99; P.pos.set(0, 0, 0); window.__step(1); } if (away) e.pos.copy(z); return { dmg: Math.round(h0 - e.hp), x: +e.pos.x.toFixed(2), z: +e.pos.z.toFixed(2), sund: e.sund || 0, momN: P.momN }; }, [s, hold, away]);
  // greatsword momentum
  await wpn(0); const g = []; for (const miss of [false, true]) { await setup('ghoul', 0, 1.7); const r = []; for (let s = 0; s < 3; s++) r.push(await strike(s, true, miss && s === 1)); g.push(r); }
  console.log('gs all land  ', g[0].map(r => r.dmg).join(' / '), ' momentum count', g[0].map(r => r.momN).join(','));
  console.log('gs 2nd misses', g[1].map(r => r.dmg).join(' / '), ' momentum count', g[1].map(r => r.momN).join(','));
  await setup('ghoul', 0, 1.7); await strike(0, true); await strike(1, true); await p.evaluate(() => { __dbg.player.combo = 2; __dbg.strike(2); }); for (let i = 0; i < 40; i++) { await step(1); if (await p.evaluate(() => __e.hp < __e.maxHp - 2000)) break; } await step(4); await p.screenshot({ path: O + 'gs_momentum.png' });
  // mace sunder
  await wpn(6); await setup('knight', 0, 1.7); const base = await p.evaluate(() => { const e = __e, h = e.hp; __dbg.hurtEnemy(e, 100, __dbg.player.pos.clone(), { fx: 'none' }); return Math.round(h - e.hp); });
  const m = []; for (let s = 0; s < 3; s++) m.push(await strike(s, true)); await step(2); await p.screenshot({ path: O + 'mace_sunder.png' });
  const after = await p.evaluate(() => { const e = __e, h = e.hp; __dbg.hurtEnemy(e, 100, __dbg.player.pos.clone(), { fx: 'none' }); return Math.round(h - e.hp); });
  console.log('mace cracks after each strike', m.map(r => r.sund).join(','), '| a 100 blow before', base, 'after', after);
  const late = await p.evaluate(() => { for (let i = 0; i < 200; i++) { __e.cd = 99; window.__step(1); } const e = __e, h = e.hp; __dbg.hurtEnemy(e, 100, __dbg.player.pos.clone(), { fx: 'none' }); return Math.round(h - e.hp); }); console.log('mace 6.7 s later a 100 blow', late);
  // mace and the warden's shield, from the front
  await setup('warden', 0, 1.8); const w = await strike(0, true); const gb = await p.evaluate(() => __e.gb || 0); console.log('mace strike 1 on the warden (front):', w.dmg, 'damage, shield broken', gb > 0);
  await wpn(0); await setup('warden', 0, 1.8); const w2 = await strike(0, true); const gb2 = await p.evaluate(() => __e.gb || 0); console.log('greatsword strike 1 on the warden (front):', w2.dmg, 'damage, shield broken', gb2 > 0);
  // scythe reap
  await wpn(9); for (const s of [0, 2]) { await setup('ghoul', s === 0 ? -1.6 : 2.6, 2.6); const d0 = await p.evaluate(() => +__e.pos.distanceTo(__dbg.player.pos.clone().add(new __dbg.THREE.Vector3(0, 0, 1.25))).toFixed(2));
    await p.evaluate(s => { __dbg.player.combo = s; __dbg.strike(s); }, s); let shot = false; for (let i = 0; i < 40; i++) { await p.evaluate(() => { __e.cd = 99; __dbg.player.pos.set(0, 0, 0); __dbg.player.root.rotation.y = 0; }); await step(1); if (!shot && await p.evaluate(() => __e.hp < __e.maxHp)) { shot = true; await step(5); await p.screenshot({ path: O + `scythe_reap_s${s + 1}.png` }); } }
    const d1 = await p.evaluate(() => +__e.pos.distanceTo(__dbg.player.pos.clone().add(new __dbg.THREE.Vector3(0, 0, 1.25))).toFixed(2)); console.log(`scythe strike ${s + 1}: ghoul ${d0} m from the hero's front before, ${d1} m after`); }
  await setup('knight', 2.6, 2.6); await p.evaluate(() => { __dbg.player.combo = 2; __dbg.strike(2); }); for (let i = 0; i < 40; i++) { await p.evaluate(() => { __e.cd = 99; __dbg.player.pos.set(0, 0, 0); __dbg.player.root.rotation.y = 0; }); await step(1); } console.log('scythe strike 3 on a knight: moved to', await p.evaluate(() => [+__e.pos.x.toFixed(2), +__e.pos.z.toFixed(2)]), '(stood at 2.6, 2.6)');
  // the weapon tooltip
  await p.evaluate(() => { for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; }); console.log('tooltip line:', await p.evaluate(() => { const u = __dbg.ui; const it = u.EQ.weapon; return u.tip(it).match(/color:#cdb48a">([^<]*)/)?.[1]; }));
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
// the tooltip on screen: inventory open, hovering a weapon of each kind
(async () => { const { b, p, step } = await open({ query: '?fixed', width: 1280, height: 720 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(() => { const u = __dbg.ui; for (let k = 0; k < 6 && u.INV.filter(i => i && i.base === 'weapon').length < 3; k++) u.give(8); u.INV.filter(i => i && i.base === 'weapon').slice(0, 3).forEach((it, n) => { it.v = [2, 7, 10][n]; }); });
  await p.keyboard.press('i'); await p.waitForTimeout(400);
  const idx = await p.evaluate(() => __dbg.ui.INV.map((it, i) => it && it.base === 'weapon' && [2, 7, 10].includes(it.v) ? i : -1).filter(i => i >= 0).slice(0, 3));
  for (const [n, i] of idx.entries()) { await p.hover(`#igrid .cell[data-i="${i}"]`); await p.waitForTimeout(150); await p.screenshot({ path: O + `tip_${n}.png` }); console.log('tip', n, (await p.evaluate(() => document.getElementById('tip').innerText.replace(/\n+/g, ' | '))).slice(0, 160)); }
  await b.close(); })();
