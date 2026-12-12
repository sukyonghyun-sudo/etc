// Gallery hero strike, frames from..to after pressing it, one picture each (12-13 scythe snap check). usage: node gscyshot.js outDir [move=a0] [from=18] [to=30] [v=9]
const { open } = require('./lib'); const fs = require('fs'); const [, , O, M0, F0, T0, V0] = process.argv; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: 500, height: 600 }); await step(8);
  await p.evaluate(v => { const U = __dbg.ui, w = { ...U.EQ.weapon, v }; U.EQ.weapon = w; U.recalc(); }, +(V0 || 9)); await step(90);
  console.log('weapon', await p.evaluate(() => __dbg.WPN.kind)); await p.click('#tgal'); await step(10); await p.addStyleTag({ content: '#gal{opacity:0!important;pointer-events:none!important}' }); await p.evaluate(() => { __dbg.gal.auto = false; __dbg.gal.yaw = __dbg.gal.ry + 0.9; });
  await p.evaluate(m => document.querySelector(`[data-gm="${m}"]`).click(), M0 || 'a0');
  for (let f = 1; f <= +(T0 || 30); f++) { await step(1); if (f >= +(F0 || 18)) await p.screenshot({ path: `${O}f${String(f).padStart(2, '0')}.png` }); }
  console.log('errors', errs.length); await b.close(); })();
