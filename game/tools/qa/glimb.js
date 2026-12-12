// Gloves and boots shapes (12-12): the hero wearing each glove kind (0 the knight's own 건틀릿, 1 강철 손아귀, 2 뼈 주먹) with the same boots kind
// (0 사바톤, 1 무덤 장화, 2 강철 각반), close-up from the front-side, the side and behind, then in the game camera turned three ways.
// usage: node glimb.js [out]   (env FITS='{"g1":[len,girth,rollR,rollL,shift],...}' tries other fits)
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/limb/'; fs.mkdirSync(O, { recursive: true });
const FITS = process.env.FITS ? JSON.parse(process.env.FITS) : {};
const wear = (p, k, f) => p.evaluate(([k, f]) => { const u = __dbg.ui; for (const base of ['gloves', 'boots']) { let it = u.INV.find(i => i && i.base === base); for (let n = 0; !it && n < 20; n++) { u.give(12 + n * 3); it = u.INV.find(i => i && i.base === base); }
    if (!it) return 'no ' + base; it.v = k; it.rar = 2; u.EQ[base] = it; } u.recalc();
  for (const g of ['g', 'b']) { const ff = f[g + k]; if (ff && __dbg.LIMB[g].m[k]) for (const s of [0, 1]) if (__dbg.LIMB[g].m[k][s]) __dbg.LIMB.place(g, k, s, ff); } return __dbg.LIMB.g.kind + '/' + __dbg.LIMB.b.kind; }, [k, f]);
(async () => { { const { b, p, errs, step, shot } = await open({ query: '?fixed&hq&closeup' + (process.env.XQ || ''), width: 960, height: 640 });
    await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); __dbg.holdWaves(); const P = __dbg.player; P.maxHp = P.hp = 1e7; P.pos.set(2, 0, 4); });
    console.log('limbs', await p.evaluate(() => JSON.stringify({ g: Object.keys(__dbg.LIMB.g.m).map(k => k + ':' + __dbg.LIMB.g.m[k].filter(Boolean).length), b: Object.keys(__dbg.LIMB.b.m).map(k => k + ':' + __dbg.LIMB.b.m[k].filter(Boolean).length) })));
    for (const k of [0, 1, 2]) { console.log('wear', k, await wear(p, k, FITS));
      for (const [n, ry] of [['f', 0.35], ['s', 1.57], ['d', Math.PI]]) { await p.evaluate(ry => { const P = __dbg.player; P.root.rotation.y = ry; P.aimYaw = ry; }, ry); await step(k === 0 && n === 'f' ? 40 : 8); await shot(O + 'k' + k + n + '.png', { x: 300, y: 20, width: 480, height: 600 }); } }
    console.log('errors close', errs.length, errs.slice(0, 3)); await b.close(); }
  { const { b, p, errs, step } = await open({ query: '?fixed&hq' + (process.env.XQ || ''), width: 960, height: 600 });
    await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
    await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; });
    for (const k of [0, 1, 2]) { await wear(p, k, FITS); for (const [n, ry] of [['t', 2.6], ['s', 1.2], ['a', 0]]) { await p.evaluate(ry => { const P = __dbg.player; P.root.rotation.y = ry; P.aimYaw = ry; }, ry); await step(10);
      await p.screenshot({ path: O + 'g' + k + n + '.png', clip: { x: 330, y: 150, width: 300, height: 260 } }); } }
    console.log('errors game', errs.length, errs.slice(0, 3)); await b.close(); } })();
