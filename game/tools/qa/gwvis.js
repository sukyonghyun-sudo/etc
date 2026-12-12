// Which weapon meshes are visible after equipping variant v (12-13 probe check). usage: node gwvis.js [v=9]
const { open } = require('./lib'); const [, , V0] = process.argv;
(async () => { const { b, p, errs, step } = await open({ query: '?fixed', width: 400, height: 400 }); await step(8);
  await p.evaluate(v => { const U = __dbg.ui, w = { ...U.EQ.weapon, v }; U.EQ.weapon = w; U.recalc(); }, +(V0 || 9)); await step(10);
  console.log(await p.evaluate(() => { const W = __dbg.WPN, out = { kind: W.kind, m: Object.fromEntries(Object.entries(W.m).map(([k, m]) => [k, m.visible])) }; const gs = []; __dbg.player.model.traverse(o => { if (o.isMesh && o.material && o.material.name === 'Material.001') gs.push(o.name + ':' + o.visible); }); out.gs = gs; return JSON.stringify(out); }));
  await b.close(); })();
