// Armour close-ups through the title gallery (12-12, user DM 17:50 "armour still looks stuck on, not changed"): one row per worn set, the hero standing,
// front / side / back at close range, the panel hidden. usage: node ggear.js [outDir] [sets JSON]  (a set: {helm,chest,gloves,boots} labels as the gallery shows them)
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/gear/'; fs.mkdirSync(O, { recursive: true });
const SETS = process.argv[3] ? JSON.parse(process.argv[3]) : [
  { n: 'base', helm: '통투구', chest: '판금 흉갑', gloves: '건틀릿', boots: '사바톤' },
  { n: 'mail', chest: '사슬 갑옷' }, { n: 'bone', chest: '납골당 갑옷' }, { n: 'templar', chest: '성전기사 갑주' },
  { n: 'g1', chest: '판금 흉갑', gloves: '강철 손아귀' }, { n: 'g2', gloves: '뼈 주먹' }, { n: 'b1', gloves: '건틀릿', boots: '무덤 장화' }, { n: 'b2', boots: '강철 각반' }];
(async () => { const { b, p, errs, step } = await open({ query: process.env.GQ || '?fixed&hq', width: 900, height: 900 });
  await step(8); await p.click('#tgal'); await step(10); await p.addStyleTag({ content: '#gal{opacity:0!important;pointer-events:none!important}' });
  await p.evaluate(() => { const G = __dbg.gal; G.auto = false; G.sx = G.sy = 0; });
  const setTo = async (k, label) => { for (let i = 0; i < 13; i++) { const v = await p.$eval(`#gbody .g-row:has([data-gs="${k}"]) .g-v`, e => e.textContent); if (v === label) return; await p.evaluate(k => document.querySelector(`[data-gs="${k}"][data-d="1"]`).click(), k); await step(1); } throw new Error('no ' + label); };
  await setTo('rar', '희귀');
  for (const S of SETS) { for (const k of ['helm', 'chest', 'gloves', 'boots']) if (S[k]) await setTo(k, S[k]);
    for (const [v, dy] of [['f', 0.5], ['s', 1.6], ['b', Math.PI]]) { await p.evaluate(dy => { const G = __dbg.gal; G.sx = G.sy = 0; G.yaw = G.ry + dy; G.pitch = 0.1; G.dist = 2.9; }, dy); await step(v === 'f' ? 30 : 14);
      await p.screenshot({ path: O + S.n + '_' + v + '.png', clip: { x: 210, y: 60, width: 480, height: 800 } }); } }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
