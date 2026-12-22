// 12-23 dual blades: the four dual weapons (v 12-15) in the inventory - icon, name and tooltip. usage: node gdualinv.js outDir
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2] || '_qa/dual/inv/'; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: 1280, height: 720 }); await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20); await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; });
  const got = await p.evaluate(() => { const u = __dbg.ui; for (const v of [12, 13, 14, 15]) { let it = null; for (let i = 0; i < 60 && !it; i++) { u.give(4); it = u.INV.find(x => x && x.base === 'weapon' && !x._du); } it.v = v; it._du = 1; it.name = ['상복의 쌍검', '참회자의 송곳니', '무덤지기의 쌍날', '피의 쌍둥이'][v - 12];   /* the name is rolled when an item is made; this item was made as another weapon */ } u.recalc(); return u.INV.map((x, i) => x && x._du ? i + ':' + x.v : null).filter(Boolean); });
  console.log('dual items (slot:v)', JSON.stringify(got));
  await p.keyboard.press('KeyI'); await step(10);
  await p.screenshot({ path: O + 'inv.png' });
  const box = await p.evaluate(() => { const u = __dbg.ui; const idx = u.INV.findIndex(x => x && x._du); const el = document.querySelector(`[data-i="${idx}"]`); if (!el) return null; const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  console.log('hover at', JSON.stringify(box)); if (box) { await p.mouse.move(box[0], box[1]); await step(8); await p.screenshot({ path: O + 'tip.png' }); }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
