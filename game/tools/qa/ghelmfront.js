// Helmets front on, whole figure, plate cuirass (12-12 user DM 18:59): the four helmets on one page build. usage: node ghelmfront.js outDir prefix [page] [extra query]
const { open } = require('./lib'); const fs = require('fs'); const [, , O, pre, page, xq] = process.argv; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' + (xq || ''), width: 700, height: 900, page: page || undefined });
  await step(8); await p.click('#tgal'); await step(10); await p.addStyleTag({ content: '#gal{opacity:0!important;pointer-events:none!important}' }); await p.evaluate(() => { __dbg.gal.auto = false; });
  const setTo = async (k, l) => { for (let i = 0; i < 13; i++) { const v = await p.$eval(`#gbody .g-row:has([data-gs="${k}"]) .g-v`, e => e.textContent); if (v === l) return; await p.evaluate(k => document.querySelector(`[data-gs="${k}"][data-d="1"]`).click(), k); await step(1); } throw new Error('no ' + l); };
  await setTo('rar', '희귀'); await setTo('chest', '판금 흉갑');
  for (const [n, l] of [['h0', '통투구'], ['h1', '바서닛'], ['h2', '뿔 달린 면갑'], ['h3', '텅 빈 왕관']]) { await setTo('helm', l);
    await p.evaluate(() => { const G = __dbg.gal; G.sx = 0; G.sy = 0; G.yaw = G.ry; G.pitch = 0.06; G.dist = 3.9; }); await step(24);
    await p.screenshot({ path: O + pre + n + '.png', clip: { x: 130, y: 60, width: 440, height: 800 } }); }
  console.log(pre, 'errors', errs.length, errs.slice(0, 3)); await b.close(); })();
