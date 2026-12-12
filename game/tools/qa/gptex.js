// UI step 4 (12-13, user 12-12 22:21 "panels drawn in code"): the bag, character, skills and settings panels with each panel texture (?ptex=), for a side-by-side.
// usage: node gptex.js outDir [kinds=none,iron,leather,slate]   writes <kind>_<panel>.png and prints the panel interior's mean / spread of brightness
const { open } = require('./lib'); const fs = require('fs'); const [, , O, K0] = process.argv; fs.mkdirSync(O, { recursive: true });
(async () => { for (const k of (K0 || 'none,iron,leather,slate').split(',')) { const { b, p, errs, step } = await open({ query: '?fixed' + (k === 'none' ? '' : '&ptex=' + k), width: 1280, height: 720 });
    await p.evaluate(() => { __dbg.ui.begin(false); __dbg.holdWaves(); __dbg.ui.give(10); __dbg.ui.give(2, 3); __dbg.ui.give(3, 3); __dbg.ui.gainXP(160); }); await step(20);
    for (const n of ['inv', 'skill', 'set']) { await p.evaluate(n => __dbg.ui.open(n), n); await step(8); await p.waitForTimeout(500); await p.screenshot({ path: `${O}/${k}_${n}.png` }); await p.evaluate(n => __dbg.ui.close(n), n); await step(3); }
    console.log(k, 'errors', errs.length, errs.slice(0, 2)); await b.close(); } })();
