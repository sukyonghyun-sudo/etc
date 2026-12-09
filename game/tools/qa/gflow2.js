const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  const p = await ctx.newPage(); let errs = 0;
  p.on('pageerror', e => { errs++; console.log('ERR:', e.message, e.stack?.split('\n').slice(0, 3).join(' | ')); });
  const url = `http://localhost:8766/game/index.html?fixed&low`;
  await p.goto(url); await p.waitForFunction(() => window.__ready, null, { timeout: 600000 });
  const step = (n, dt = 1 / 20) => p.evaluate(([n, dt]) => window.__step(n, dt), [n, dt]);
  await p.evaluate(() => localStorage.removeItem('ashenvale.save.v1'));
  await p.evaluate(() => __dbg.ui.begin(false)); await step(20);
  // level up
  await p.evaluate(() => __dbg.ui.gainXP(800)); await step(6); await p.waitForTimeout(500);
  console.log('level', await p.evaluate(() => __dbg.ui.PS.level), 'pts', await p.evaluate(() => __dbg.ui.PS.pts));
  await p.screenshot({ path: 'f2_level.png', timeout: 120000 });
  // learn a talent via UI
  await p.keyboard.press('k'); await step(3); await p.waitForTimeout(300);
  const nodes = await p.$$('#tree .node'); console.log('nodes', nodes.length);
  if (nodes.length) { await nodes[0].click(); await p.waitForTimeout(150); const lb = await p.$('#sdet .btn'); if (lb) await lb.click(); }
  console.log('after learn pts', await p.evaluate(() => __dbg.ui.PS.pts), JSON.stringify(await p.evaluate(() => __dbg.ui.PS.skills)));
  await p.screenshot({ path: 'f2_skill.png', timeout: 120000 }); await p.keyboard.press('Escape'); await step(2);
  // boss wave
  await p.evaluate(() => { __dbg.player.iframe = 999; __dbg.setWave(2); for (const e of __dbg.enemies) e.hp = 0; }); 
  for (let i = 0; i < 30 && !(await p.evaluate(() => !!__dbg.boss)); i++) await step(10);
  await step(14); await p.screenshot({ path: 'f2_cine.png', timeout: 180000 }); console.log('cine', await p.evaluate(() => document.body.className));
  console.log('wave', await p.evaluate(() => __dbg.wave), 'boss', await p.evaluate(() => !!__dbg.boss));
  await step(40); await p.waitForTimeout(400); await p.screenshot({ path: 'f2_boss.png', timeout: 120000 });
  const bossBar = await p.evaluate(() => { const b = document.getElementById('boss'); return [getComputedStyle(b).display, document.getElementById('bn')?.textContent, document.getElementById('bf')?.style.width]; });
  console.log('bossbar', bossBar);
  // phase: drop boss to 20% hp
  await p.evaluate(() => { const B = __dbg.boss; if (B) B.hp = B.maxHp * 0.2; }); await step(20); await p.waitForTimeout(300); await p.screenshot({ path: 'f2_boss2.png', timeout: 120000 });
  console.log('enemies after phase', await p.evaluate(() => __dbg.enemies.length));
  // kill boss
  await p.evaluate(() => { const B = __dbg.boss; if (B) B.hp = 1; }); for (let i = 0; i < 20 && await p.evaluate(() => !!__dbg.boss); i++) { await p.evaluate(() => { const B = __dbg.boss; if (B) { __dbg.player.pos.copy(B.pos).add({x:1.4,y:0,z:0}); __dbg.press('atk'); } }); await step(6); }
  await step(30); await p.waitForTimeout(500); await p.screenshot({ path: 'f2_bosskill.png', timeout: 120000 });
  console.log('boss dead', await p.evaluate(() => !__dbg.boss), 'bosses', await p.evaluate(() => __dbg.ui.PS.bosses), 'q', JSON.stringify(await p.evaluate(() => __dbg.ui.PS.q)));
  // save + continue
  const before = await p.evaluate(() => { __dbg.ui.open('pause'); return { lv: __dbg.ui.PS.level, gold: __dbg.ui.PS.gold, inv: __dbg.ui.INV.filter(Boolean).length }; });
  await p.click('[data-act="save"]'); await p.waitForTimeout(200);
  console.log('saved', before, (await p.evaluate(() => localStorage.getItem('ashenvale.save.v1')))?.length);
  await p.reload(); await p.waitForFunction(() => window.__ready, null, { timeout: 600000 }); await step(3); await p.waitForTimeout(1200);
  const cont = await p.evaluate(() => [getComputedStyle(document.getElementById('tcont')).display, document.getElementById('tcont').disabled, document.getElementById('tcinfo')?.textContent]);
  console.log('continue btn', cont);
  await p.click('#tcont'); await step(20); await p.waitForTimeout(600);
  const after = await p.evaluate(() => ({ lv: __dbg.ui.PS.level, gold: __dbg.ui.PS.gold, inv: __dbg.ui.INV.filter(Boolean).length }));
  console.log('loaded', after); await p.screenshot({ path: 'f2_cont.png', timeout: 120000 });
  console.log('errors', errs); await b.close();
})();
