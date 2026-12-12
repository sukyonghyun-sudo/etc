// Every armour piece worn, front view, whole figure (12-12 user DM 18:45): the gallery hero standing, one piece changed at a time from the knight's own set.
// usage: node gfront.js outDir
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2]; fs.mkdirSync(O, { recursive: true });
const BASE = { helm: '통투구', chest: '판금 흉갑', gloves: '건틀릿', boots: '사바톤' };
const SETS = [['h0', {}], ['h1', { helm: '바서닛' }], ['h2', { helm: '뿔 달린 면갑' }], ['h3', { helm: '텅 빈 왕관' }],
  ['c0', {}], ['c1', { chest: '사슬 갑옷' }], ['c2', { chest: '납골당 갑옷' }], ['c3', { chest: '성전기사 갑주' }],
  ['g1', { gloves: '강철 손아귀' }], ['g2', { gloves: '뼈 주먹' }], ['b1', { boots: '무덤 장화' }], ['b2', { boots: '강철 각반' }]];
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: 700, height: 900 });
  await step(8); await p.click('#tgal'); await step(10); await p.addStyleTag({ content: '#gal{opacity:0!important;pointer-events:none!important}' }); await p.evaluate(() => { __dbg.gal.auto = false; });
  const setTo = async (k, l) => { for (let i = 0; i < 13; i++) { const v = await p.$eval(`#gbody .g-row:has([data-gs="${k}"]) .g-v`, e => e.textContent); if (v === l) return; await p.evaluate(k => document.querySelector(`[data-gs="${k}"][data-d="1"]`).click(), k); await step(1); } throw new Error('no ' + l); };
  await setTo('rar', '희귀');
  for (const [n, S] of SETS) { for (const k in BASE) await setTo(k, S[k] || BASE[k]);
    await p.evaluate(() => { const G = __dbg.gal; G.sx = 0; G.sy = 0; G.yaw = G.ry; G.pitch = 0.06; G.dist = 3.9; }); await step(24);
    await p.screenshot({ path: O + n + '.png', clip: { x: 130, y: 60, width: 440, height: 800 } }); }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
