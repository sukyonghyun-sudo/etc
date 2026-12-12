// Gallery hero: one move, then another (12-12 user DM 23:14: 피격 showed the knight sitting in the air): for each first move, wait for it, press the second,
// and shoot three moments; state, height and clips logged. usage: node ggalseq.js outDir [second=hit] [firsts comma]
const { open } = require('./lib'); const fs = require('fs'); const [, , O, S0, F0] = process.argv; const S = S0 || 'hit'; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: 700, height: 700 });
  await step(8); await p.click('#tgal'); await step(10); await p.addStyleTag({ content: '#gal{opacity:0!important;pointer-events:none!important}' }); await p.evaluate(() => { __dbg.gal.auto = false; });
  for (const f of (F0 || 'death,s3,dodge,stagger,s1,s2,a2,run').split(',')) {
    await p.evaluate(m => document.querySelector(`[data-gm="${m}"]`).click(), f);
    for (const [k, wait] of [['mid', 12], ['end', 60]]) {
      await step(wait); await p.evaluate(m => document.querySelector(`[data-gm="${m}"]`).click(), S);
      for (const t of [6, 14, 30]) { await step(t === 6 ? 6 : t - (t === 14 ? 6 : 14));
        const r = await p.evaluate(() => { const P = __dbg.player; const a = P.mx._actions.filter(x => x.isRunning() && x.getEffectiveWeight() > 0.01).map(x => x.getClip().name + ':' + x.getEffectiveWeight().toFixed(2)); P.model.updateMatrixWorld(true); let hip = null; P.model.traverse(o => { if (o.isBone && /Hips$/.test(o.name)) hip = o; }); const hy = hip ? new __dbg.THREE.Vector3().setFromMatrixPosition(hip.matrixWorld).y : -1;
          return { st: P.st, hipY: +hy.toFixed(2), airY: +(P.airY || 0).toFixed(2), lift: +P.lift.position.y.toFixed(2), a }; });
        await p.screenshot({ path: `${O}${f}_${k}_${t}.png` }); console.log(f, k, t, JSON.stringify(r)); }
      await step(60); await p.evaluate(() => document.querySelector('[data-gm="idle"]').click()); await step(20); await p.evaluate(m => document.querySelector(`[data-gm="${m}"]`).click(), f); } }
  console.log('errors', errs.length); await b.close(); })();
