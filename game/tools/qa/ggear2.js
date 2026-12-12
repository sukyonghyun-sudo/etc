// Close-ups of the forearms / shins per glove / boot kind through the title gallery (12-12 user DM 17:50). usage: node ggear2.js [outDir] [page]
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/gear3/'; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: 800, height: 800, page: process.argv[3] || 'game/index.html' });
  await step(8); await p.click('#tgal'); await step(10); await p.addStyleTag({ content: '#gal{opacity:0!important;pointer-events:none!important}' });
  const FITS = process.env.FITS ? JSON.parse(process.env.FITS) : {}, refit = () => p.evaluate(F => { for (const n in F) { const g = n[0], k = +n[1]; if (__dbg.LIMB[g].m[k]) for (const s of [0, 1]) if (__dbg.LIMB[g].m[k][s]) __dbg.LIMB.place(g, k, s, F[n]); } }, FITS);
  const setTo = async (k, label) => { for (let i = 0; i < 13; i++) { const v = await p.$eval(`#gbody .g-row:has([data-gs="${k}"]) .g-v`, e => e.textContent); if (v === label) return; await p.evaluate(k => document.querySelector(`[data-gs="${k}"][data-d="1"]`).click(), k); await step(1); } throw new Error('no ' + label); };
  await setTo('rar', '희귀'); await refit(); await setTo('chest', '판금 흉갑'); await p.evaluate(() => { __dbg.gal.auto = false; });
  const shots = async (n, sy, views) => { for (const [v, dy] of views) { await p.evaluate(([dy, sy]) => { const G = __dbg.gal; G.yaw = G.ry + dy; G.pitch = 0.12; G.dist = 1.7; G.sx = 0; G.sy = sy; }, [dy, sy]); await step(v === views[0][0] ? 30 : 14); await p.screenshot({ path: O + n + '_' + v + '.png' }); } };
  for (const [n, l] of [['g0', '건틀릿'], ['g1', '강철 손아귀'], ['g2', '뼈 주먹']]) { await setTo('gloves', l); await shots(n, 0.02, [['f', 0.5], ['s', 1.3], ['o', -1.0]]); }
  await setTo('gloves', '건틀릿');
  for (const [n, l] of [['b0', '사바톤'], ['b1', '무덤 장화'], ['b2', '강철 각반']]) { await setTo('boots', l); await shots(n, 0.42, [['f', 0.5], ['s', 1.6], ['b', Math.PI]]); }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
