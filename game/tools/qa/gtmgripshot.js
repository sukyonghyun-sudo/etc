// One gallery picture of the templar mid-thrust against a light backdrop (12-12: is the dark blade there against the night sky). usage: node gtmgripshot.js out.png [clip=3] [steps=14]
const { open } = require('./lib'); const [, , O, CI0, S0] = process.argv;
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: 600, height: 700 });
  await step(8); await p.click('#tgal'); await step(10); await p.addStyleTag({ content: '#gal{opacity:0!important;pointer-events:none!important}' }); await p.evaluate(() => { __dbg.gal.auto = false; });
  const mt = (await p.$$eval('[data-gt]', bs => bs.map(b => b.dataset.gt))).find(t => t !== 'hero'); await p.evaluate(t => document.querySelector(`[data-gt="${t}"]`).click(), mt); await step(5);
  await p.evaluate(() => document.querySelector('[data-gk="templar"]').click()); await step(5); await p.evaluate(ci => document.querySelector(`[data-gc="${ci}"]`).click(), CI0 || '3'); await step(+(S0 || 14));
  const r = await p.evaluate(() => { const T = __dbg.THREE, G = __dbg.gal, e = G.mon; let sc = e.root; while (sc.parent) sc = sc.parent; sc.background = new T.Color(0.75, 0.75, 0.72); sc.fog = null; sc.environment = sc.environment;
    G.yaw = G.ry + Math.PI / 2; const c = __dbg.camera, s = e.pos; c.position.set(s.x + Math.sin(G.yaw) * 4.5, 1.2, s.z + Math.cos(G.yaw) * 4.5); c.lookAt(s.x, 1.0, s.z); c.updateMatrixWorld(); __dbg.composer.render(); return e.curName + '@' + e.cur.time.toFixed(2); });
  await p.screenshot({ path: O }); console.log(r, 'errors', errs.length); await b.close(); })();
