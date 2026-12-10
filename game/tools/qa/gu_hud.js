// audit: HUD, hotkeys, shortcut buttons, keyboard state, combat numbers, potion
const { boot } = require('./gu_lib');
(async () => {
  const h = await boot(); const { b, p, errs, step, log, S, open_, shotO, wait } = h;
  log('start', JSON.stringify(await S()));
  log('hud text', await p.evaluate(() => ({ life: ghv.textContent, mana: gmv.textContent, xpt: xpt.textContent, lvl: document.querySelector('#lvl span').textContent, potc: potc.textContent, qt: qt.innerHTML.length, mmDisp: getComputedStyle(mm).display, zw: zw.textContent, bossDisp: getComputedStyle(boss).display, cbox: getComputedStyle(cbox).display, xpRect: JSON.stringify(xp.getBoundingClientRect()), vitRect: JSON.stringify(vit.getBoundingClientRect()), abRect: JSON.stringify(ab.getBoundingClientRect()), ghvRect: JSON.stringify(ghv.getBoundingClientRect()) })));
  // hotkeys
  for (const [k, want] of [['c', 'char'], ['i', 'inv'], ['b', 'inv'], ['k', 'skill'], ['l', 'quest'], ['m', 'map'], ['Tab', 'map'], ['Escape', 'pause']]) {
    await p.keyboard.press(k); await wait(150); const o = await open_(); await p.keyboard.press(k); await wait(150); const o2 = await open_();
    log('key', k, '->', o, 'again ->', o2, o.includes(want) && !o2.includes(want) ? 'OK' : 'CHECK'); if (o2.length) { await p.keyboard.press('Escape'); await wait(100); } }
  // mic buttons
  for (const sel of ['char', 'inv', 'skl', 'qst', 'map', 'menu']) { await p.click('.mb.' + sel); await wait(200); const o = await open_(); await shotO('h_panel_' + sel); await p.click('.mb.' + sel, { force: true, timeout: 2000 }).catch(e => log('  2nd click blocked:', sel)); await wait(150); const o2 = await open_(); log('btn', sel, '->', o, 'again ->', o2); while ((await open_()).length) { await p.keyboard.press('Escape'); await wait(100); } }
  // char + inv side by side
  await p.keyboard.press('c'); await wait(100); await p.keyboard.press('i'); await wait(300); log('c then i', await open_()); await shotO('h_char_inv'); await p.keyboard.press('Escape'); await wait(100); log('esc once', await open_()); await p.keyboard.press('Escape'); await wait(100); log('esc twice', await open_());
  // pause menu buttons
  await p.keyboard.press('Escape'); await wait(200); await shotO('h_pause');
  for (const o of ['char', 'inv', 'skill', 'quest', 'map', 'set']) { await p.click(`#p-pause [data-open="${o}"]`); await wait(150); const a = await open_(); await p.keyboard.press('Escape'); await wait(150); const b2 = await open_(); log('pause ->', o, a, 'esc ->', b2); if (!b2.includes('pause')) { await p.keyboard.press('Escape'); await wait(100); } }
  await p.click('#p-pause [data-act="save"]'); await wait(100); log('save feed', await p.evaluate(() => feed.textContent));
  await p.click('#p-pause [data-act="resume"]'); await wait(100); log('resume', await open_());
  // movement + keys
  const pos0 = (await S()).pos; await p.keyboard.down('w'); await step(30); const pos1 = (await S()).pos; log('W moves', pos0, pos1);
  await p.keyboard.press('i'); await wait(100); await step(20); const pos2 = (await S()).pos; log('paused w/ inv open, pos', pos2, 'paused ok', pos2[1] === pos1[1]);
  await p.keyboard.up('w'); await p.keyboard.press('i'); await wait(50); await step(30); const pos3 = (await S()).pos; await step(30); const pos4 = (await S()).pos; log('released during panel: drift', pos3, pos4);
  await p.keyboard.down('d'); await step(10); await p.evaluate(() => window.dispatchEvent(new Event('blur'))); await step(30); const a1 = (await S()).pos; await step(30); const a2 = (await S()).pos; log('blur clears keys: still moving?', a1, a2); await p.keyboard.up('d');
  // arrows + korean IME style: code KeyW with key 'ㅈ'
  await p.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'ㅈ' }))); await step(20); const k1 = (await S()).pos; await p.evaluate(() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'ㅈ' }))); log('IME key by code moves', a2, k1);
  await p.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyI', key: 'ㅑ' }))); await wait(100); log('IME I opens inv', await open_()); await p.keyboard.press('Escape'); await wait(100);
  // skill tooltips
  for (const k of ['atk', 'dodge', 's1', 's2', 's3', 'pot']) { await p.hover(`[data-tip="${k}"]`); await wait(150); const t = await p.evaluate(() => { const e = document.getElementById('tip'); const r = e.getBoundingClientRect(); return [e.classList.contains('on'), e.innerText.replace(/\n+/g, ' | '), Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; }); log('tip', k, JSON.stringify(t)); if (k === 'atk' || k === 's1') await shotO('h_tip_' + k); }
  await p.mouse.move(640, 200); await wait(100);
  // combat: dummy enemy in front
  await p.evaluate(() => { const P = __dbg.player; P.pos.set(0, 0, 6); P.root.rotation.y = Math.PI; });
  const dmg = async (act, n = 40) => { await p.evaluate(() => { for (const e of [...__dbg.enemies]) { e.alive = false; e.remove(); } __dbg.enemies.length = 0; const P = __dbg.player; P.pos.set(0, 0, 6); P.set('idle'); const e = __dbg.spawnEnemy('knight'); e.pos.set(0, 0, 4.2); e.hp = e.maxHp = 1e6; e.stT = 5; e.set('chase'); e.cd = 99; e.spd = 0; window.__e = e; P.iframe = 999; P.mana = 100; }); await step(2);
    const m0 = await p.evaluate(() => __dbg.player.mana); if (act === 'mouse') await p.mouse.click(640, 200); else if (act.length === 1 || act === 'Space') await p.keyboard.press(act); else await p.evaluate(a => __dbg.press(a), act);
    const hits = []; let last = 1e6; for (let i = 0; i < n; i++) { await step(2); const hp = await p.evaluate(() => window.__e.hp); if (hp < last) { hits.push(Math.round(last - hp)); last = hp; } }
    return { hits, st: (await S()).st, manaUsed: Math.round(m0 - await p.evaluate(() => __dbg.player.mana)), cds: await p.evaluate(() => JSON.stringify(__dbg.player.cds)) }; };
  log('ST', await p.evaluate(() => JSON.stringify({ dmgMul: __dbg.ui.ST.dmgMul, crit: __dbg.ui.ST.crit, critDmg: __dbg.ui.ST.critDmg, power: __dbg.ui.ST.power })));
  log('LMB', JSON.stringify(await dmg('mouse')));
  log('J', JSON.stringify(await dmg('j')));
  log('Q', JSON.stringify(await dmg('q', 50)));
  log('slot dom after Q', await p.evaluate(() => [...document.querySelectorAll('.sk.s1 .ct,.sk.s1 .mc')].map(e => e.textContent).concat(getComputedStyle(document.querySelector('.sk.s1 .cd')).getPropertyValue('--p'))));
  await shotO('h_cooldown');
  log('Q again on cd', JSON.stringify(await dmg('q', 10)));
  log('E', JSON.stringify(await dmg('e', 60)));
  log('R', JSON.stringify(await dmg('r', 40)));
  log('click slot s1 on cd -> deny?', await p.evaluate(() => { document.querySelector('.sk.s1').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return 1; })); await step(3); log('feed', await p.evaluate(() => feed.textContent), 'deny class', await p.evaluate(() => document.querySelector('.sk.s1').className));
  await p.evaluate(() => { __dbg.player.cds.s1 = 0; __dbg.player.mana = 5; __dbg.press('s1'); }); await step(3); log('no mana feed', await p.evaluate(() => feed.textContent), await p.evaluate(() => document.querySelector('.sk.s1').className));
  // dash
  await p.evaluate(() => { for (const e of [...__dbg.enemies]) { e.alive = false; e.remove(); } __dbg.enemies.length = 0; __dbg.player.set('idle'); }); await step(3);
  const d0 = (await S()).pos; await p.keyboard.press('Space'); await step(30); log('dash', d0, (await S()).pos);
  // potion
  await p.evaluate(() => { __dbg.player.hp = 300; }); await step(2); await p.keyboard.press('1'); await step(2); log('potion key', JSON.stringify(await S()), await p.evaluate(() => [...document.querySelectorAll('#buffs .bf')].map(e => e.dataset.buff + ':' + e.innerText)));
  await p.hover('#buffs .bf').catch(() => log('no buff el')); await wait(100); log('buff tip', await p.evaluate(() => document.getElementById('tip').innerText.replace(/\n+/g, ' | '))); await shotO('h_buff');
  await step(160); log('after regen 5s', (await S()).hp);
  await p.evaluate(() => { __dbg.player.hp = 300; }); await step(40); await p.evaluate(() => document.getElementById('pot').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))); await step(2); log('potion click', JSON.stringify(await S()));
  await p.keyboard.press('1'); await step(2); log('potion during cd (hp<max)', (await S()).pot);
  await p.evaluate(() => { __dbg.player.hp = __dbg.player.maxHp; }); await step(40); await p.keyboard.press('1'); await step(2); log('potion at full', (await S()).pot, await p.evaluate(() => feed.textContent));
  await p.evaluate(() => { __dbg.ui.PS.potions = 0; __dbg.player.hp = 100; }); await step(40); await p.keyboard.press('1'); await step(2); log('no potion', await p.evaluate(() => feed.textContent)); await shotO('h_lowlife');
  // close camera V, wheel zoom
  await p.keyboard.press('v'); await step(60); await shotO('h_nearcam'); log('nearcam', await p.evaluate(() => localStorage.getItem('ashenvale.settings.v1'))); await p.keyboard.press('v'); await step(60);
  // FPS toggle really shows (needs real loop; here only check element after toggling setting and waiting)
  console.log('errors', errs.length, errs.slice(0, 5)); await b.close();
})();
