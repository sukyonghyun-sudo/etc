// Templar clips in the gallery (12-12 user DMs 23:12-23:13: walk / attack / fall looked bad): every clip button, from the side and the front, N moments each.
// usage: node gtmclips.js outDir [query] [kind=templar] [N=6]
const { open } = require('./lib'); const fs = require('fs'); const [, , O, Q, K0, N0] = process.argv; const K = K0 || 'templar', N = +(N0 || 6); fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: Q || '?fixed&hq', width: 600, height: 700 });
  await step(8); await p.click('#tgal'); await step(10); await p.addStyleTag({ content: '#gal{opacity:0!important;pointer-events:none!important}' }); await p.evaluate(() => { __dbg.gal.auto = false; });
  const mt = (await p.$$eval('[data-gt]', bs => bs.map(b => b.dataset.gt))).find(t => t !== 'hero'); await p.evaluate(t => document.querySelector(`[data-gt="${t}"]`).click(), mt); await step(5);
  await p.evaluate(k => document.querySelector(`[data-gk="${k}"]`).click(), K); await step(5);
  const cs = await p.$$eval('[data-gc]', bs => bs.map(b => [b.dataset.gc, b.textContent.trim()])); console.log('clips', JSON.stringify(cs));
  for (const [ci, lab] of cs) for (const view of ['side', 'front']) {
    await p.evaluate(ci => document.querySelector(`[data-gc="${ci}"]`).click(), ci); await step(2);
    const dur = await p.evaluate(() => { const e = __dbg.gal.mon; return e.cur ? e.cur.getClip().duration / (e.cur.timeScale || 1) : 2; });
    for (let i = 0; i < N; i++) { await step(Math.max(1, Math.round(dur * 30 / N)));
      const r = await p.evaluate(v => { const G = __dbg.gal, T = __dbg.THREE; G.yaw = G.ry + (v === 'side' ? Math.PI / 2 : 0.25); G.pitch = 0.1; const cp = Math.cos(G.pitch), s = G.mon.pos, h = G.h || 2, look = new T.Vector3(s.x, h * 0.48, s.z), c = __dbg.camera, d = G.dist * 0.8;
        c.position.set(look.x + Math.sin(G.yaw) * cp * d, look.y + Math.sin(G.pitch) * d, look.z + Math.cos(G.yaw) * cp * d); c.lookAt(look); c.updateMatrixWorld(); __dbg.composer.render();
        const e = G.mon; return { cur: e.curName, t: e.cur ? +e.cur.time.toFixed(2) : null }; }, view);
      await p.screenshot({ path: `${O}${K}_${ci}_${view}_${i}.png` }); console.log(ci, lab, view, i, JSON.stringify(r)); } }
  console.log('errors', errs.length); await b.close(); })();
