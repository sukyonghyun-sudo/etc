// Gallery hero moves frame by frame (12-12 user DM 23:14 phone shot: 피격 shows the knight sitting in the air): pick a move, shoot every 3 frames.
// usage: node ggalhit.js outDir [move=hit] [query]
const { open } = require('./lib'); const fs = require('fs'); const [, , O, M0, Q] = process.argv; const M = M0 || 'hit'; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: Q || '?fixed&hq', width: 700, height: 700 });
  await step(8); await p.click('#tgal'); await step(10); await p.addStyleTag({ content: '#gal{opacity:0!important;pointer-events:none!important}' }); await p.evaluate(() => { __dbg.gal.auto = false; });
  await p.evaluate(m => document.querySelector(`[data-gm="${m}"]`).click(), M); 
  for (let i = 0; i < 16; i++) { await step(3); const r = await p.evaluate(() => { const P = __dbg.player; const a = P.mx._actions.filter(x => x.isRunning() && x.getEffectiveWeight() > 0.01).map(x => x.getClip().name + ':' + x.getEffectiveWeight().toFixed(2) + '@' + x.time.toFixed(2)); return { st: P.st, y: +P.root.position.y.toFixed(2), lift: +P.lift.position.y.toFixed(2), cur: P.curName, a }; });
    await p.screenshot({ path: `${O}${M}_${String(i).padStart(2, '0')}.png` }); console.log(i, JSON.stringify(r)); }
  console.log('errors', errs.length); await b.close(); })();
