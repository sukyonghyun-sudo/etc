// Bone backplate (12-13, user DM 03:51 "the bone armour is only in front, the back is bare"): the hero in 납골당 갑옷 standing, front / side / back /
// three-quarter back, and in the middle of each greatsword swing (side, back), close; prints the fit. usage: node gboneback.js outDir [query]
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2]; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' + (process.argv[3] || ''), width: 900, height: 900 });
  await step(8); await p.click('#tgal'); await step(10); await p.addStyleTag({ content: '#gal{opacity:0!important;pointer-events:none!important}' });
  await p.evaluate(() => { const G = __dbg.gal; G.auto = false; G.sx = G.sy = 0; });
  const setTo = async (k, label) => { for (let i = 0; i < 13; i++) { const v = await p.$eval(`#gbody .g-row:has([data-gs="${k}"]) .g-v`, e => e.textContent); if (v === label) return; await p.evaluate(k => document.querySelector(`[data-gs="${k}"][data-d="1"]`).click(), k); await step(1); } throw new Error('no ' + label); };
  await setTo('rar', '희귀'); await setTo('chest', '납골당 갑옷'); await step(10);
  console.log('fit', JSON.stringify(await p.evaluate(() => __dbg.MANT.fitInfo && __dbg.MANT.fitInfo.back))); console.log('tight', JSON.stringify(await p.evaluate(() => __dbg.MANT.fitInfo && __dbg.MANT.fitInfo.tight)));
  for (const [v, dy] of [['f', 0.5], ['s', 1.6], ['b', Math.PI], ['q', 2.4]]) { await p.evaluate(dy => { const G = __dbg.gal; G.sx = G.sy = 0; G.yaw = G.ry + dy; G.pitch = 0.1; G.dist = 2.9; }, dy); await step(v === 'f' ? 30 : 14);
    await p.screenshot({ path: O + '/stand_' + v + '.png', clip: { x: 210, y: 60, width: 480, height: 800 } }); }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
