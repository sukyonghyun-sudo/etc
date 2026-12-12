// The King's Blessing survives a reload and a trip to the title (12-12, audit item): buy it through the king's dialog button, play 20 s, reload the
// page (play resumes by itself), then quit to the title through the menu and continue; each time the buff, its time left and the damage multiplier.
// usage: node gbless.js [out]
const { open } = require('./lib'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/bless/'; require('fs').mkdirSync(O, { recursive: true });
const st = p => p.evaluate(() => { const b = __dbg.ui.BUFFS.find(x => x.k === 'bless'); const ic = document.querySelector('#buffs [data-k="bless"], #buffs .bf, #buffs > *'); return { bless: b ? +b.t.toFixed(1) : null, buffIcons: document.querySelectorAll('#buffs > *').length, gold: __dbg.ui.PS.gold, title: __dbg.ui.title }; });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' });
  await p.evaluate(() => localStorage.clear()); await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(() => { __dbg.holdWaves(); __dbg.ui.PS.gold = 500; __dbg.ui.talk(); }); await step(5);
  const bought = await p.evaluate(() => { const o = [...document.querySelectorAll('#dopt > *')].find(x => x.textContent.includes('축복')); if (!o) return 'no option'; o.click(); return 'clicked'; }); await step(5);
  console.log('buy', bought, JSON.stringify(await st(p))); await p.evaluate(() => __dbg.ui.close('dlg')); await step(600);   // 20 s of play
  console.log('after 20 s', JSON.stringify(await st(p))); await p.evaluate(() => document.querySelector('[data-act="save"]') ? null : null);
  await p.evaluate(() => { __dbg.ui.open('pause'); document.querySelector('#p-pause [data-act="save"]').click(); __dbg.ui.close('pause'); });
  await p.reload(); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 }); await p.waitForFunction(() => { const l = document.getElementById('load'); return !l || l.style.opacity === '0'; }, null, { timeout: 30000 }); await step(10);
  console.log('after reload', JSON.stringify(await st(p))); await p.screenshot({ path: O + 'after_reload.png' });
  await p.evaluate(() => { __dbg.ui.open('pause'); document.querySelector('#p-pause [data-act="quit"]').click(); }); await step(3); await p.evaluate(() => document.getElementById('cfy').click()); await step(10);
  console.log('at title', JSON.stringify(await st(p)), 'continue enabled', await p.evaluate(() => !document.getElementById('tcont').disabled));
  await p.evaluate(() => document.getElementById('tcont').click()); await step(20);
  console.log('continued', JSON.stringify(await st(p))); await p.screenshot({ path: O + 'continued.png' });
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const P = __dbg.player; P.maxHp = P.hp = 1e7; }); await step(3200);   // let it run out (the rest of its time)
  console.log('after 2 more minutes', JSON.stringify(await st(p)));
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
