// Helmet size against the body (12-12 user DM 18:13 "smaller than a man's head"): each helmet, front-side and side, whole figure, for each ?helmk tried.
// usage: node ghelmk.js outDir '[1,1.18,1.3]'
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2]; fs.mkdirSync(O, { recursive: true }); const KS = JSON.parse(process.argv[3] || '[1]');
(async () => { for (const K of KS) { const { b, p, errs, step } = await open({ query: '?fixed&hq&helmk=' + K, width: 700, height: 800 });
  await step(8); await p.click('#tgal'); await step(10); await p.addStyleTag({ content: '#gal{opacity:0!important;pointer-events:none!important}' }); await p.evaluate(() => { __dbg.gal.auto = false; });
  const setTo = async (k, label) => { for (let i = 0; i < 13; i++) { const v = await p.$eval(`#gbody .g-row:has([data-gs="${k}"]) .g-v`, e => e.textContent); if (v === label) return; await p.evaluate(k => document.querySelector(`[data-gs="${k}"][data-d="1"]`).click(), k); await step(1); } };
  await setTo('rar', '희귀'); await setTo('chest', '판금 흉갑');
  for (const [n, l] of [['h0', '통투구'], ['h1', '바서닛'], ['h2', '뿔 달린 면갑'], ['h3', '텅 빈 왕관']]) { await setTo('helm', l);
    for (const [v, dy] of [['f', 0.45], ['s', 1.57]]) { await p.evaluate(dy => { const G = __dbg.gal; G.yaw = G.ry + dy; G.pitch = 0.08; G.dist = 3.3; G.sx = 0; G.sy = -0.04; }, dy); await step(14); await p.screenshot({ path: O + K + '_' + n + v + '.png', clip: { x: 150, y: 40, width: 400, height: 720 } }); } }
  console.log(K, 'errors', errs.length, errs.slice(0, 3)); await b.close(); } })();
