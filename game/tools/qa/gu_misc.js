// audit (real-time loop, no ?fixed): focus leaks on hidden panel buttons, FPS counter, enemy bars toggle, hotkeys under a confirm box, touch layout
const { open } = require('./lib'); const path = require('path');
const OUT = path.resolve(__dirname, '../../../_qa/agent_audit');
(async () => {
  const { b, p, errs, shot } = await open({ query: '?hq', page: process.env.AV_PAGE || 'game/index.html' });
  const log = (...a) => console.log(...a); const w = ms => p.waitForTimeout(ms);
  const open_ = () => p.evaluate(() => [...document.querySelectorAll('.panel.open')].map(e => e.id.slice(2)));
  const feedT = () => p.evaluate(() => [...document.querySelectorAll('#feed .fl')].map(e => e.textContent).join(' / '));
  const act = () => p.evaluate(() => { const a = document.activeElement; return a ? a.tagName + '#' + a.id + '.' + a.className + '[' + (a.dataset.act || a.dataset.open || '') + ']' : null; });
  await w(1500);
  // seed a save so "New Vigil" asks for confirmation
  await p.click('#tnew'); await w(1500); await p.evaluate(() => __dbg.holdWaves());
  log('focus after New Vigil click', await act());
  await p.keyboard.press('Space'); await w(400); log('Space right after start ->', await open_());
  await p.keyboard.press('Enter'); await w(400); log('Enter ->', await open_(), await p.evaluate(() => cft.textContent)); if ((await open_()).length) { await p.keyboard.press('Escape'); await w(200); }
  await w(1000); log('focus 2.5s later', await act());
  // pause -> Save Game (mouse) -> Esc -> Space / Enter
  await p.keyboard.press('Escape'); await w(300); await p.click('#p-pause [data-act="save"]'); await w(200); await p.keyboard.press('Escape'); await w(4800);
  log('focus after closing pause', await act(), 'feed', await feedT());
  await p.keyboard.press('Space'); await w(300); log('Space ->', await feedT(), await open_());
  await p.keyboard.press('Enter'); await w(300); log('Enter ->', await feedT(), await open_());
  // pause -> Inventory button -> Esc Esc -> Space
  await p.keyboard.press('Escape'); await w(300); await p.click('#p-pause [data-open="inv"]'); await w(300); await p.keyboard.press('Escape'); await w(300); await p.keyboard.press('Escape'); await w(300);
  log('closed all', await open_(), 'focus', await act()); const p0 = await p.evaluate(() => [__dbg.player.pos.x, __dbg.player.pos.z]);
  await p.keyboard.press('Space'); await w(500); log('Space (dash) ->', await open_(), 'moved', p0, await p.evaluate(() => [__dbg.player.pos.x, __dbg.player.pos.z]));
  while ((await open_()).length) { await p.keyboard.press('Escape'); await w(200); }
  await p.keyboard.press('Enter'); await w(400); log('Enter ->', await open_()); while ((await open_()).length) { await p.keyboard.press('Escape'); await w(200); }
  // pause -> Quit to Title (mouse) -> Cancel -> Esc -> Space
  await p.keyboard.press('Escape'); await w(300); await p.click('#p-pause [data-act="quit"]'); await w(300); await p.click('#cfn'); await w(300); await p.keyboard.press('Escape'); await w(300);
  log('focus', await act()); await p.keyboard.press('Space'); await w(400); log('Space after cancel ->', await open_()); await p.keyboard.press('Enter'); await w(400); log('Enter after cancel ->', await open_()); while ((await open_()).length) { await p.keyboard.press('Escape'); await w(200); }
  // skills: Learn button focus, then Space in play
  await p.evaluate(() => __dbg.ui.gainXP(3000)); await w(300); await p.keyboard.press('k'); await w(300); await p.click('#slearn'); await w(200); const sk0 = await p.evaluate(() => JSON.stringify(__dbg.ui.PS.skills)); await p.keyboard.press('k'); await w(300);
  await p.keyboard.press('Space'); await w(300); await p.keyboard.press('Enter'); await w(300); log('skills changed by Space/Enter in play?', sk0 !== await p.evaluate(() => JSON.stringify(__dbg.ui.PS.skills)), 'focus', await act());
  // hotkey under a confirm box
  await p.keyboard.press('k'); await w(300); await p.click('#sreset'); await w(300); await p.keyboard.press('i'); await w(300); log('I while confirm open ->', await open_()); await shot(OUT + '/m_conf_plus_inv.png'); await p.keyboard.press('Escape'); await w(200); log('esc ->', await open_()); while ((await open_()).length) { await p.keyboard.press('Escape'); await w(200); }
  // FPS counter
  await p.keyboard.press('Escape'); await w(200); await p.click('#p-pause [data-open="set"]'); await w(300);
  const tg = async name => { const rows = await p.$$('#setb .row'); for (const r of rows) if ((await r.innerText()).includes(name)) { await (await r.$('.tg')).click(); return; } };
  await tg('Frame rate'); await w(1200); log('fps on', await p.evaluate(() => { const f = document.getElementById('fps'); return [f.style.display, f.textContent]; })); await shot(OUT + '/m_fps.png');
  await tg('Frame rate'); await w(1200); log('fps off', await p.evaluate(() => document.getElementById('fps').style.display));
  // enemy bars toggle
  await tg('Enemy health'); await p.keyboard.press('Escape'); await w(200); await p.keyboard.press('Escape'); await w(200);
  await p.evaluate(() => { const P = __dbg.player; P.iframe = 999; const e = __dbg.spawnEnemy('knight'); e.pos.set(P.pos.x, 0, P.pos.z - 3); e.spd = 0; e.cd = 99; window.__e = e; }); await w(1800); await p.evaluate(() => { window.__e.hp *= 0.5; }); await w(400);
  log('bars OFF: .eb count', await p.evaluate(() => document.querySelectorAll('#wl .eb').length));
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('ashenvale.settings.v1')); return s.bars; }).then(v => log('bars setting', v));
  await p.keyboard.press('Escape'); await w(200); await p.click('#p-pause [data-open="set"]'); await w(300); await tg('Enemy health'); await p.keyboard.press('Escape'); await w(200); await p.keyboard.press('Escape'); await w(600);
  log('bars ON: .eb count', await p.evaluate(() => document.querySelectorAll('#wl .eb').length));
  // death: Rise again (mouse) then Space
  await p.evaluate(() => { const P = __dbg.player; P.iframe = 0; P.hp = 1; const e = window.__e; e.cd = 0; e.spd = 3; });
  for (let i = 0; i < 60 && !(await open_()).includes('dead'); i++) { await p.evaluate(() => { const P = __dbg.player; if (P.st !== 'dead') { P.iframe = 0; P.hp = Math.min(P.hp, 1); } }); await w(250); }
  log('dead panel', await open_()); await p.click('#drev'); await w(600); log('revived', await open_(), 'focus', await act(), 'wave', await p.evaluate(() => __dbg.wave));
  await p.evaluate(() => { __dbg.setWave(5); const P = __dbg.player; P.iframe = 999; P.pos.set(6, 0, 6); for (let i = 0; i < 3; i++) __dbg.spawnEnemy('templar'); }); await w(500);
  const pre = await p.evaluate(() => ({ wave: __dbg.wave, en: __dbg.enemies.length, pos: [__dbg.player.pos.x, __dbg.player.pos.z] }));
  await p.keyboard.press('Space'); await w(500); const post = await p.evaluate(() => ({ wave: __dbg.wave, en: __dbg.enemies.length, pos: [__dbg.player.pos.x, __dbg.player.pos.z] }));
  log('Space after Rise again:', JSON.stringify(pre), '=>', JSON.stringify(post));
  await p.keyboard.press('Enter'); await w(500); log('Enter after Rise again =>', JSON.stringify(await p.evaluate(() => ({ wave: __dbg.wave, en: __dbg.enemies.length, pos: [__dbg.player.pos.x, __dbg.player.pos.z] }))));
  console.log('errors', errs.length, errs.slice(0, 8)); await b.close();
  // touch layout
  const t = await open({ query: '?fixed&touch&low', page: process.env.AV_PAGE || 'game/index.html', width: 844, height: 390, ctxOpts: { hasTouch: true } });
  await t.step(5); await t.p.waitForTimeout(1000); await t.p.click('#tnew'); await t.step(10); await t.p.evaluate(() => __dbg.holdWaves()); await t.step(30); await t.p.waitForTimeout(900); await t.step(3);
  await t.shot(OUT + '/m_touch_hud.png'); log('touch mic buttons visible', await t.p.evaluate(() => [...document.querySelectorAll('#mic .mb')].filter(e => getComputedStyle(e).display !== 'none').map(e => e.dataset.p)));
  await t.p.click('.mb.menu'); await t.p.waitForTimeout(300); await t.step(2); await t.shot(OUT + '/m_touch_pause.png');
  await t.p.click('#p-pause [data-open="inv"]'); await t.p.waitForTimeout(300); await t.step(2); await t.p.evaluate(() => __dbg.ui.give(6, 1)); await t.step(2); await t.shot(OUT + '/m_touch_inv.png');
  console.log('touch errors', t.errs.length); await t.b.close();
})();
