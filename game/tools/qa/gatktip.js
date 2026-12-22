// 12-23: the basic attack's tooltip (hover the attack button) with each weapon kind worn - greatsword v0, mace v5, scythe v9, dual blades v12. Prints the text and
// saves a crop of the tooltip. usage: node gatktip.js outDir
const { open } = require('./lib'); const fs = require('fs'), path = require('path'); const O = process.argv[2] || '_qa/dual/tip/'; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: 1280, height: 720 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; });
  for (const v of [0, 5, 9, 12]) {
    const kind = await p.evaluate(v => { const u = __dbg.ui; for (let i = 0; i < 40 && !u.INV.find(i => i && i.base === 'weapon'); i++) u.give(4); const it = u.INV.find(i => i && i.base === 'weapon') || u.EQ.weapon; it.v = v; u.EQ.weapon = it; u.recalc(); return __dbg.WPN.kind; }, v); await step(6);
    await p.mouse.move(10, 10); await step(2); const r = await p.evaluate(() => { const e = document.querySelector('[data-tip="atk"]'); const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; });
    await p.mouse.move(r[0], r[1]); await step(4);
    const t = await p.evaluate(() => { const t = document.getElementById('tip'); if (!/기본 공격/.test(t.textContent)) return null;   /* #tip is position:fixed, so no offsetParent */ if (!t) return null; const q = t.getBoundingClientRect(); return { txt: t.innerText.replace(/\n+/g, ' | '), box: [q.x, q.y, q.width, q.height] }; });
    console.log(v, kind, t ? t.txt : 'NO TOOLTIP');
    if (t) await p.screenshot({ path: path.join(O, `atk_${kind}.png`), clip: { x: Math.max(0, t.box[0] - 4), y: Math.max(0, t.box[1] - 4), width: t.box[2] + 8, height: t.box[3] + 8 } }); }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
