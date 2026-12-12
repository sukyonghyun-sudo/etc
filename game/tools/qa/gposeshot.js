// Close shots of one monster clip at chosen moments (12-12 leg audit): the gallery, the monster's clip from its start, at each listed sample (3 frames apart,
// as gpose.js counts), from the side and the front, cropped to the figure. usage: node gposeshot.js outDir kind clipIndex samples(comma) [query]
const { open } = require('./lib'); const fs = require('fs'); const [, , O, K, CI, SS, Q] = process.argv; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: Q || '?fixed&hq', width: 900, height: 800 });
  await step(8); await p.click('#tgal'); await step(10); await p.addStyleTag({ content: '#gal{opacity:0!important;pointer-events:none!important}' }); await p.evaluate(() => { __dbg.gal.auto = false; });
  const mt = (await p.$$eval('[data-gt]', bs => bs.map(b => b.dataset.gt))).find(t => t !== 'hero'); await p.evaluate(t => document.querySelector(`[data-gt="${t}"]`).click(), mt); await step(5);
  await p.evaluate(k => document.querySelector(`[data-gk="${k}"]`).click(), K); await step(5);
  await p.evaluate(ci => document.querySelector(`[data-gc="${ci}"]`).click(), CI); await step(6);
  const S = SS.split(',').map(Number); let at = 0;
  for (const s of S) { while (at <= s) { await step(3); at++; }
    for (const [v, dy] of [['side', Math.PI / 2], ['front', 0.3]]) { await p.evaluate(dy => { const G = __dbg.gal; G.yaw = G.ry + dy; G.pitch = 0.12; const cp = Math.cos(G.pitch), s = G.mon.pos, h = G.h || 2, look = new __dbg.THREE.Vector3(s.x, h * 0.45, s.z), c = __dbg.camera, d = G.dist * 0.75;
        c.position.set(look.x + Math.sin(G.yaw) * cp * d, look.y + Math.sin(G.pitch) * d, look.z + Math.cos(G.yaw) * cp * d); c.lookAt(look); c.updateMatrixWorld(); __dbg.composer.render(); }, dy);
      await p.screenshot({ path: `${O}${K}_${CI}_${String(s).padStart(2, '0')}_${v}.png`, clip: { x: 230, y: 60, width: 440, height: 680 } }); } }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
