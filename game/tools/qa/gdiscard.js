// Discarding items (12-12, audit item): real mouse drags out of the bag. A common item drops at once; a rare one asks first (cancel keeps it,
// confirm drops it on the ground, where it can be picked up again). usage: node gdiscard.js [out]
const { open } = require('./lib'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/discard/'; require('fs').mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' });
  await p.evaluate(() => localStorage.clear()); await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(() => { __dbg.holdWaves(); const u = __dbg.ui; u.INV.fill(null); u.give(1, 0); u.INV[0].rar = 0; u.give(1, 2); u.INV[1].rar = 2; u.INV[1].leg = undefined; });
  await (await p.$('[data-p="inv"]')).click(); await step(8);
  const st = () => p.evaluate(() => ({ inv0: __dbg.ui.INV[0] && __dbg.ui.INV[0].rar, inv1: __dbg.ui.INV[1] && __dbg.ui.INV[1].rar, conf: !!document.getElementById('cfy').closest('.panel')?.classList.contains('open') }));
  const loot = () => p.evaluate(() => __dbg.ui.groundItems ? __dbg.ui.groundItems() : null);
  const drag = async i => { const r = await p.evaluate(i => { const c = document.querySelector(`#p-inv .cell[data-i="${i}"]`).getBoundingClientRect(); return [c.left + c.width / 2, c.top + c.height / 2]; }, i);
    await p.mouse.move(r[0], r[1]); await p.mouse.down(); const dx = (r[0] - (await p.evaluate(() => document.getElementById('p-inv').getBoundingClientRect().left)) + 80) / 12; for (let k = 1; k <= 12; k++) { await p.mouse.move(r[0] - k * dx, r[1] - k * 6); }  const out = await p.evaluate(([x, y]) => !document.elementFromPoint(x, y)?.closest('.panel'), [r[0] - 12 * dx, r[1] - 72]); await p.mouse.up(); await step(4); return out; };   // 12-12 22:40: dropped past the (now wider) bag's left edge
  console.log('start', JSON.stringify(await st()));
  console.log('drag common out (released outside the panel:', await drag(0), ')', JSON.stringify(await st()));
  console.log('drag rare out (outside:', await drag(1), ')', JSON.stringify(await st())); await p.waitForTimeout(700); await p.screenshot({ path: O + 'confirm.png' });
  await p.evaluate(() => document.getElementById('cfn').click()); await step(4); console.log('cancel', JSON.stringify(await st()));
  await drag(1); await p.evaluate(() => document.getElementById('cfy').click()); await step(4); console.log('confirm', JSON.stringify(await st()));
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
