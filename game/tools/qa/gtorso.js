// Whole-torso chest kinds (12-12 18:20, user DM 18:13): the kind worn in the gallery refitted with each MANT_FIT tried, front / side / back.
// usage: node gtorso.js outDir label kind '[[fit...],...]'
const { open } = require('./lib'); const fs = require('fs'); const [, , O, label, kind, fits] = process.argv; fs.mkdirSync(O, { recursive: true }); const F = JSON.parse(fits || '[null]');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: 900, height: 900, page: process.env.PAGE });
  await step(8); await p.click('#tgal'); await step(10); await p.addStyleTag({ content: '#gal{opacity:0!important;pointer-events:none!important}' }); await p.evaluate(() => { __dbg.gal.auto = false; });
  const setTo = async (k, l) => { for (let i = 0; i < 13; i++) { const v = await p.$eval(`#gbody .g-row:has([data-gs="${k}"]) .g-v`, e => e.textContent); if (v === l) return; await p.evaluate(k => document.querySelector(`[data-gs="${k}"][data-d="1"]`).click(), k); await step(1); } throw new Error('no ' + l); };
  await setTo('rar', '희귀'); await setTo('chest', label);
  for (let i = 0; i < F.length; i++) { if (F[i]) await p.evaluate(([k, f]) => __dbg.MANT.place(k, f), [+kind, F[i]]);
    for (const [v, dy] of [['f', 0.5], ['s', 1.6], ['b', Math.PI]]) { await p.evaluate(dy => { const G = __dbg.gal; G.sx = G.sy = 0; G.yaw = G.ry + dy; G.pitch = 0.1; G.dist = 2.9; }, dy); await step(v === 'f' ? 20 : 12);
      await p.screenshot({ path: O + i + v + '.png', clip: { x: 210, y: 60, width: 480, height: 800 } }); } }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close();
  const { execSync } = require('child_process'); execSync(`python -c "import sys;from PIL import Image;O=sys.argv[1];n=int(sys.argv[2]);s=Image.new('RGB',(240*3*n,400));[s.paste(Image.open(O+str(i)+v+'.png').convert('RGB').resize((240,400)),((i*3+j)*240,0)) for i in range(n) for j,v in enumerate('fsb')];s.save(O+'sheet.jpg',quality=86)" ${O} ${F.length}`); })();
