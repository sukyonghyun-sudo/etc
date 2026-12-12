// Rarity frames check (12-12, UI step 3): fill the bag with items of each rarity, then shoot the bag (whole + zoomed grid), the shop, and a tooltip,
// on a PC window and a phone in landscape. usage: node garar.js outDir
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2]; fs.mkdirSync(O, { recursive: true });
const runs = [['pc', { query: '?fixed', width: 1280, height: 720 }], ['ph', { query: '?fixed&mob&touch', width: 844, height: 390, ctxOpts: { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } }]];
(async () => { for (const [tag, o] of runs) { const { b, p, errs, step } = await open(o); await step(6);
    await p.evaluate(() => { const U = __dbg.ui; for (let r = 0; r < 4; r++) U.give(5, r); }); await step(4);
    const rars = await p.evaluate(() => __dbg.ui.INV.filter(Boolean).map(i => i.rar).join(''));
    await p.evaluate(() => __dbg.ui.open('inv')); await step(20); await p.waitForTimeout(400);
    await p.screenshot({ path: `${O}${tag}_inv.png` });
    const g = await p.$('#igrid'); if (g) await g.screenshot({ path: `${O}${tag}_grid.png` });
    const fr = await p.evaluate(() => [...document.querySelectorAll('#igrid .cell')].slice(0, 20).map(c => { const a = getComputedStyle(c, '::after'); return (c.className.match(/r\d/) || ['-'])[0] + ':' + (a.backgroundImage.match(/fr_r\d/) || ['none'])[0]; }).join(' '));
    console.log(tag, 'rarities in bag', rars); console.log(tag, 'cell frames', fr);
    const c3 = await p.$('#igrid .cell.r3'); if (c3) { await c3.hover(); await step(6); await p.waitForTimeout(250); await p.screenshot({ path: `${O}${tag}_tip.png` }); }
    await p.evaluate(() => __dbg.ui.close()); await step(8);
    await p.evaluate(() => __dbg.ui.open('shop')); await step(20); await p.waitForTimeout(400);
    const shopOpen = await p.evaluate(() => { const e = document.getElementById('p-shop'); return !!(e && e.classList.contains('open')); });
    console.log(tag, 'shop open', shopOpen); await p.screenshot({ path: `${O}${tag}_shop.png` });
    console.log(tag, 'errors', errs.length, errs.slice(0, 3)); await b.close(); } })();
