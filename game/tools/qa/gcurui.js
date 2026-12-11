// The UI as it is (12-12, UI style proposals baseline): the play screen with the HUD, then each panel button pressed (hero, inventory, skills, quests, map,
// menu/options) at 1280x720, saved for the proposals page. usage: node gcurui.js [out]
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/ui_now/'; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: 1280, height: 720 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(60);
  await p.evaluate(() => { const u = __dbg.ui; for (let i = 0; i < 6; i++) u.give(8 + i); }); await step(10); await p.screenshot({ path: O + 'hud.png' });
  for (const k of ['char', 'inv', 'skill', 'quest', 'map', 'pause']) { const el = await p.$(`[data-p="${k}"]`); if (!el) { console.log('no button', k); continue; } await el.click(); await step(12); await p.screenshot({ path: O + k + '.png' }); await p.keyboard.press('Escape'); await step(8); await p.evaluate(() => { document.querySelectorAll('.panel.open,.pnl.on').forEach(e => e.classList.remove('open', 'on')); }); }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
