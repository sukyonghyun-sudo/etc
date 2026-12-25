// audit: waves, boss, rewards, scaling, death / respawn, quest chain q3 -> q4
const { boot } = require('./gu_lib');
(async () => {
  const h = await boot({ hold: false }); const { b, p, errs, step, log, S, open_, shotO, wait } = h;
  const feedT = () => p.evaluate(() => [...document.querySelectorAll('#feed .fl')].map(e => e.textContent).join(' / '));
  const W = () => p.evaluate(() => ({ wave: __dbg.wave, alive: __dbg.enemies.filter(e => e.alive).length, total: __dbg.enemies.length, boss: !!(window.__lead && __lead()), banner: document.getElementById('banner').textContent, banOp: document.getElementById('banner').style.opacity, zw: zw.textContent, bossBar: getComputedStyle(document.getElementById('boss')).display, bn: bn.textContent, cine: document.body.classList.contains('cine') }));
  // the boss of a boss wave is either the Fallen Knight (__dbg.boss) or one of the bosses that take turns (e.mb.big)
  await p.evaluate(() => { window.__lead = () => { const B = __dbg.boss; return B && B.alive ? B : __dbg.enemies.find(e => e.alive && e.mb && e.mb.big) || null; }; window.__kills = 0; window.__bot = (bossToo = true) => { const P = __dbg.player; P.iframe = 999; const es = __dbg.enemies.filter(e => e.alive && e.st !== 'spawn' && (bossToo || e !== __lead())); if (!bossToo && __lead()) __lead().hp = __lead().maxHp; /* the sweep that clears the adds must not fell the boss */ if (!es.length) return 0; const e = es[0]; for (const o of es) o.hp = Math.min(o.hp, 1); P.pos.set(e.pos.x, 0, e.pos.z + 1.6); P.root.rotation.y = Math.PI; if (P.st === 'idle' || P.st === 'run') __dbg.press('atk'); return es.length; }; });
  const run = async (until, max = 4000, bossToo = true) => { let n = 0; while (n < max) { await p.evaluate(bt => window.__bot(bt), bossToo); await step(3); n += 3; if (await p.evaluate(until)) return n; } return -n; };
  for (let i = 0; i < 220; i++) { await step(5); if ((await W()).wave >= 1) break; }
  log('wave1 start', JSON.stringify(await W())); await wait(200); await shotO('w_wave1');
  const kinds = new Set();
  const clearWave = async (w) => { const t = await run(() => __dbg.enemies.filter(e => e.alive).length === 0 && __dbg.wave > window.__w0, 9000); return t; };
  // waves 1-2
  for (let w = 1; w <= 2; w++) { await p.evaluate(() => window.__w0 = __dbg.wave); const k0 = await p.evaluate(() => __dbg.ui.PS.kills); let seen = 0; const t = await run(() => { for (const e of __dbg.enemies) (window.__kinds = window.__kinds || new Set()).add(e.kind + (e.elite ? '*' : '')); return __dbg.wave > window.__w0; }, 9000); log('wave', w, 'cleared in frames', t, 'kills', (await p.evaluate(() => __dbg.ui.PS.kills)) - k0, 'expected', 12 + w * 6, 'kinds', await p.evaluate(() => [...window.__kinds]), JSON.stringify(await S())); }
  // wave 3: boss
  log('wave3', JSON.stringify(await W()));
  for (let i = 0; i < 40 && !(await W()).boss; i++) await step(3);
  log('boss spawned', JSON.stringify(await W()), 'boss hp', await p.evaluate(() => __lead() && [__lead().hp, __lead().maxHp])); await wait(300); await shotO('w_boss_cine');
  // input during cine: player frozen?
  const pp0 = (await S()).pos; await p.keyboard.down('w'); await step(20); await p.keyboard.up('w'); log('move during cine', pp0, (await S()).pos, 'esc during cine ->'); await p.keyboard.press('Escape'); await wait(100); log('  ', await open_()); await shotO('w_pause_in_cine'); await p.keyboard.press('Escape'); await wait(50);
  for (let i = 0; i < 60 && (await W()).cine; i++) await step(5); log('cine over', JSON.stringify(await W())); await wait(200); await shotO('w_boss_bar');
  // kill adds only; boss stays
  await run(() => __dbg.enemies.filter(e => e.alive && !e.boss).length === 0 && true, 4000, false);
  log('adds dead, boss alive: wave advances?', JSON.stringify(await W()));
  // boss phases
  await p.evaluate(() => { const B = __lead(); B.hp = B.maxHp * 0.49; }); await step(10); log('phase1 banner', (await W()).banner, await feedT());
  await p.evaluate(() => { const B = __lead(); B.hp = B.maxHp * 0.24; }); await step(60); log('phase2', JSON.stringify(await W())); await shotO('w_boss_phase2');
  log('boss bar text', await p.evaluate(() => [bv.textContent, bf.style.width]));
  // ---- die during the boss fight
  await p.evaluate(() => { window.__bot = () => 0; const P = __dbg.player; P.iframe = 0; P.hp = 1; __dbg.ui.PS.gold = 1000; P.pos.copy(__lead().pos).add({ x: 1.5, y: 0, z: 0 }); });
  let dead = false; for (let i = 0; i < 200 && !dead; i++) { await p.evaluate(() => { const P = __dbg.player; if (P.st !== 'dead') { P.iframe = 0; P.hp = Math.min(P.hp, 1); } }); await step(3); dead = (await S()).st === 'dead'; }
  log('dead', dead, JSON.stringify(await S()), 'panel yet', await open_());
  await p.keyboard.press('i'); await wait(100); log('I during death delay ->', await open_()); await step(110); await wait(700); log('after the fall', await open_(), await p.evaluate(() => dtx.innerText)); await shotO('w_dead');
  await p.keyboard.press('Escape'); await p.keyboard.press('i'); await wait(100); log('keys on death panel ->', await open_());
  const before = await W(); await p.click('#drev'); await step(10); await wait(200);
  log('revived', JSON.stringify(await S()), JSON.stringify(await W()), 'was wave', before.wave); await shotO('w_revived');
  await step(120); log('3s after revive', JSON.stringify(await W()));
  // wave 3 again: banner, boss again
  await p.evaluate(() => { window.__bot = (bossToo = true) => { const P = __dbg.player; P.iframe = 999; const es = __dbg.enemies.filter(e => e.alive && e.st !== 'spawn' && (bossToo || e !== __lead())); if (!es.length) return 0; const e = es[0]; for (const o of es) o.hp = Math.min(o.hp, 1); P.pos.set(e.pos.x, 0, e.pos.z + 1.6); P.root.rotation.y = Math.PI; if (P.st === 'idle' || P.st === 'run') __dbg.press('atk'); return es.length; }; });
  for (let i = 0; i < 80 && !(await W()).boss; i++) await step(3); for (let i = 0; i < 60 && (await W()).cine; i++) await step(5);
  log('boss again', JSON.stringify(await W()));
  const g0 = (await S()).gold, q0 = await p.evaluate(() => JSON.stringify(__dbg.ui.PS.q)); await p.evaluate(() => { __dbg.ui.INV.fill(null); });
  await run(() => !__lead(), 3000); const lootNow = await p.evaluate(() => [...document.querySelectorAll('#wl .loot')].map(e => e.className.replace('loot', '').trim() + ':' + e.textContent)); log('boss killed', JSON.stringify(await W()), 'loot', lootNow, 'feed', await feedT());
  await wait(400); await shotO('w_boss_dead'); await wait(1600); log('boss bar hidden', (await W()).bossBar);
  await p.evaluate(() => window.__w0 = __dbg.wave); await run(() => __dbg.wave > window.__w0, 9000);
  await wait(3500); log('after boss -> wave', JSON.stringify(await W()), 'quests', await p.evaluate(() => JSON.stringify(__dbg.ui.PS.q)), 'toast', await p.evaluate(() => toast.innerText.replace(/\n+/g, ' | ')), 'gold +', (await S()).gold - g0, 'inv', await p.evaluate(() => __dbg.ui.INV.filter(Boolean).map(i => i.name + ' r' + i.rar)));
  await p.keyboard.press('l'); await wait(200); await shotO('w_questlog_after_boss'); log('quest log', await p.evaluate(() => [...document.querySelectorAll('#qlist .qi')].map(e => e.innerText.replace(/\n/g, ' ')))); await p.keyboard.press('l'); await wait(50);
  // ---- scaling: waves 4..13
  for (let w = 4; w <= 13; w++) { await p.evaluate(() => { window.__w0 = __dbg.wave; __dbg.ui.INV.fill(null); }); const k0 = await p.evaluate(() => __dbg.ui.PS.kills); let info = null;
    const t = await run(() => { if (__lead() && !window.__bi) window.__bi = [__lead().maxHp, bn.textContent]; return __dbg.wave > window.__w0; }, 20000);
    info = await p.evaluate(() => { const r = window.__bi; window.__bi = null; return r; });
    log('wave', w, 'frames', t, 'kills', (await p.evaluate(() => __dbg.ui.PS.kills)) - k0, 'exp', 12 + w * 6 + (w % 3 === 0 ? '+boss+4' : ''), 'boss', JSON.stringify(info), 'lvl', (await S()).lvl, 'zw', (await W()).zw, 'banner', (await W()).banner); }
  log('q', await p.evaluate(() => JSON.stringify(__dbg.ui.PS.q)), 'best', await p.evaluate(() => __dbg.ui.PS.bestWave));
  log('enemy hp at wave', (await W()).wave, await p.evaluate(() => { const o = {}; for (const k of ['templar', 'ghoul', 'apostate', 'knight']) { const e = __dbg.spawnEnemy(k); o[k] = [Math.round(e.maxHp), e.T.dmg]; e.alive = false; e.remove(); __dbg.enemies.splice(__dbg.enemies.indexOf(e), 1); } return JSON.stringify(o); }));
  await shotO('w_wave14'); log('title info after', await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('ashenvale.save.v1')); return [d.wave, d.PS.level]; }));
  // ---- quit from death panel
  await p.evaluate(() => { window.__bot = () => 0; }); let dd = false; for (let i = 0; i < 400 && !dd; i++) { await p.evaluate(() => { const P = __dbg.player; if (P.st !== 'dead') { P.iframe = 0; P.hp = Math.min(P.hp, 1); } }); await step(3); dd = (await S()).st === 'dead'; }
  await step(110); await wait(700); log('dead again', dd, await open_(), 'deaths', await p.evaluate(() => __dbg.ui.PS.deaths));
  const wv = (await W()).wave; await Promise.all([p.waitForNavigation({ timeout: 300000 }).catch(e => log('nav err')), p.click('#dquit')]); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 }); await step(5); await wait(1000);
  log('title after death-quit (was wave ' + wv + ')', await p.evaluate(() => tcinfo.textContent)); await p.click('#tcont'); await step(40); await wait(500); log('continue ->', JSON.stringify(await S()), JSON.stringify(await W()));
  console.log('errors', errs.length, errs.slice(0, 8)); await b.close();
})();
