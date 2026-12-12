// The templar's walk in the gallery from the side with the audit's leg bones projected (12-12 user DM 23:12 phone shot: rear knee bent backwards):
// does the measured skeleton match the drawn legs. usage: node gtpgal.js outDir [kind=templar] [clip=1] [query]
const { open } = require('./lib'); const fs = require('fs'); const [, , O, K0, C0, Q] = process.argv; const K = K0 || 'templar', CI = C0 || '1'; fs.mkdirSync(O, { recursive: true });
const src = fs.readFileSync(__dirname + '/gpose.js', 'utf8'); const MEASURE = src.slice(src.indexOf('const MEASURE = ') + 16, src.indexOf('\n(async'));
(async () => { const PH = (Q || '').includes('mob'); const { b, p, errs, step } = await open(PH ? { query: Q, width: 390, height: 844, ctxOpts: { hasTouch: true, isMobile: true, deviceScaleFactor: 3 } } : { query: Q || '?fixed&hq', width: 900, height: 800 });   // a query with mob: an iPhone-sized phone
  await step(8); await p.click('#tgal'); await step(10); await p.addStyleTag({ content: '#gal{opacity:0!important;pointer-events:none!important}' }); await p.evaluate(() => { __dbg.gal.auto = false; });
  await p.evaluate('(' + MEASURE.replace(/;\s*$/, '') + ')()');
  const mt = (await p.$$eval('[data-gt]', bs => bs.map(b => b.dataset.gt))).find(t => t !== 'hero'); await p.evaluate(t => document.querySelector(`[data-gt="${t}"]`).click(), mt); await step(5);
  await p.evaluate(k => document.querySelector(`[data-gk="${k}"]`).click(), K); await step(5);
  await p.evaluate(ci => document.querySelector(`[data-gc="${ci}"]`).click(), CI); await step(6);
  for (let i = 0; i < 8; i++) { await step(6);
    const r = await p.evaluate(() => { const G = __dbg.gal, T = __dbg.THREE; G.yaw = G.ry + Math.PI / 2; G.pitch = 0.12; const cp = Math.cos(G.pitch), s = G.mon.pos, h = G.h || 2, look = new T.Vector3(s.x, h * 0.45, s.z), c = __dbg.camera, d = G.dist * 0.75;
      c.position.set(look.x + Math.sin(G.yaw) * cp * d, look.y + Math.sin(G.pitch) * d, look.z + Math.cos(G.yaw) * cp * d); c.lookAt(look); c.updateMatrixWorld(); __dbg.composer.render();
      const e = G.mon, M = __poseM(e, e.root.rotation.y), W = innerWidth, H = innerHeight;
      const pts = e.model._legs.map(l => [l.s, ...['H', 'K', 'A', 'T'].map(k => { const q = new T.Vector3().setFromMatrixPosition(l[k].matrixWorld).project(c); return [Math.round((q.x + 1) / 2 * W), Math.round((1 - q.y) / 2 * H)]; })]);
      const fw = new T.Vector3(Math.sin(e.root.rotation.y), 0, Math.cos(e.root.rotation.y)).add(e.pos).project(c), o = e.pos.clone().project(c);
      const sk = []; e.model.traverse(o => { if (o.isSkinnedMesh) sk.push(o.name + ':' + o.skeleton.bones.length + ':' + (o.skeleton.bones.includes(e.model._legs[0].K) ? 'same' : 'OTHER')); });
      return { M: M.map(m => [m.s, m.th, m.kd]), pts, ry: e.root.rotation.y, fwdScreenDx: Math.round((fw.x - o.x) / 2 * W), sk, cur: e.curName }; });
    await p.screenshot({ path: `${O}${K}_${i}.png` }); console.log(i, JSON.stringify(r)); }
  console.log('errors', errs.length); await b.close(); })();
