// The bone mantle's back (12-12): front / side / back close-ups through the gallery for each MANT_FIT tried. usage: node gbonemant.js outDir '[[fit...],...]'
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2]; fs.mkdirSync(O, { recursive: true }); const FITS = JSON.parse(process.argv[3] || '[null]');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: 800, height: 900 });
  await step(8); await p.click('#tgal'); await step(10); await p.addStyleTag({ content: '#gal{opacity:0!important;pointer-events:none!important}' });
  const setTo = async (k, label) => { for (let i = 0; i < 13; i++) { const v = await p.$eval(`#gbody .g-row:has([data-gs="${k}"]) .g-v`, e => e.textContent); if (v === label) return; await p.evaluate(k => document.querySelector(`[data-gs="${k}"][data-d="1"]`).click(), k); await step(1); } };
  await setTo('rar', '희귀'); await setTo('chest', '납골당 갑옷'); await p.evaluate(() => { __dbg.gal.auto = false; });
  for (let i = 0; i < FITS.length; i++) { const cut = await p.evaluate(f => { if (f) __dbg.MANT.place(2, f); const g = __dbg.MANT.m[2].children.map(c => c.geometry.userData.cut || 0); return g.map(x => x.toFixed(2)).join(','); }, FITS[i]); console.log('fit', i, JSON.stringify(FITS[i]), 'cut', cut);
    for (const [v, dy] of [['f', 0.4], ['s', 1.7], ['b', Math.PI], ['q', 2.5]]) { await p.evaluate(dy => { const G = __dbg.gal; G.yaw = G.ry + dy; G.pitch = 0.2; G.dist = 2.4; G.sx = 0; G.sy = -0.08; }, dy); await step(v === 'f' ? 30 : 14); await p.screenshot({ path: O + i + v + '.png', clip: { x: 160, y: 60, width: 480, height: 560 } }); } }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
