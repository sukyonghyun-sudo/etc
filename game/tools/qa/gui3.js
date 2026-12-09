const { chromium } = require('playwright');
const [,, out = 'u3', extra = ''] = process.argv;
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  let errs = 0;
  p.on('pageerror', e => { errs++; console.log('ERR:', e.message, e.stack?.split('\n').slice(0, 3).join(' | ')); });
  p.on('console', m => { if (m.type() === 'error') console.log('CERR:', m.text().slice(0, 200)); });
  await p.goto(`http://localhost:8766/game/index.html?fixed&low${extra}`);
  await p.waitForFunction(() => window.__ready, null, { timeout: 600000 });
  const step = (n, dt = 1 / 30) => p.evaluate(([n, dt]) => window.__step(n, dt), [n, dt]);
  const shot = async n => { await step(1); await p.screenshot({ path: `${out}_${n}.png` }); console.log('shot', n); };
  await p.waitForTimeout(1200); await step(3); await shot('title');
  await p.evaluate(() => __dbg.ui.begin(false)); await step(30, 1 / 20); await p.waitForTimeout(900);
  await p.evaluate(() => { const D = __dbg; for (let i = 0; i < 4; i++) D.spawnEnemy(['templar', 'apostate', 'ghoul', 'knight'][i]); __dbg.ui.gainXP(160); });
  for (let i = 0; i < 20; i++) await p.evaluate(() => { __dbg.press('atk'); window.__step(3, 1 / 20); });
  await p.evaluate(() => { __dbg.ui.drop(3); __dbg.ui.give(10); __dbg.ui.give(2, 3); __dbg.ui.give(3, 3); window.__step(6, 1 / 20); }); await shot('hud');
  for (const n of ['inv', 'char', 'skill', 'quest', 'pause', 'set', 'cred']) {
    await p.evaluate(n => __dbg.ui.open(n), n); await step(8); await p.waitForTimeout(500); await shot(n);
    await p.evaluate(n => __dbg.ui.close(n), n); await step(2);
  }
  await p.evaluate(() => { __dbg.player.pos.set(-10.8, 0, -3); __dbg.ui.talk(); }); await step(10); await p.waitForTimeout(1200); await shot('dlg');
  await p.evaluate(() => __dbg.ui.close('dlg')); await step(2);
  // every visible button in every panel must have a handler (onclick, listener-marked data-act, or native form control)
  const audit = await p.evaluate(() => [...document.querySelectorAll('button, .btn, [data-act]')].map(b => ({ t: (b.textContent || '').trim().slice(0, 24), id: b.id, act: b.dataset?.act || '', on: !!b.onclick })));
  console.log('buttons', audit.length, JSON.stringify(audit.filter(a => !a.on && !a.act && !a.id).slice(0, 40)));
  console.log('errors', errs);
  await b.close();
})();
