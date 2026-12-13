// R32 (12-13 K13): weapon swap mace->scythe->gs->mace, standing and running (W held); max hand speed relative to the body over 30 frames, game-camera shots f1/8/20. usage: node gswap.js outDir [query, e.g. &swappop]
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2]; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, step, errs } = await open({ query: '?fixed&hq' + (process.argv[3] || ''), width: 640, height: 400 }); await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await step(10);
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const u = __dbg.ui; for (let i = 0; i < 60 && [0, 6, 9].some(v => !u.INV.find(it => it && it.base === 'weapon' && it.v === v)); i++) u.give(4);
    window.__eq = v => { const it = u.INV.find(i => i && i.base === 'weapon' && i.v === v) || u.INV.find(i => i && i.base === 'weapon'); it.v = v; u.EQ.weapon = it; u.recalc(); };
    window.__hp = () => { const P = __dbg.player, T = __dbg.THREE; P.root.updateMatrixWorld(true); const g = n => { let x; P.model.traverse(o => { if (o.isBone && o.name.startsWith(n)) x = o; }); return new T.Vector3().setFromMatrixPosition(x.matrixWorld).sub(P.pos); }; return [g('palmR_'), g('palmL_')].map(v => v.toArray()); }; });
  for (const run of [0, 1]) for (const [from, to, name] of [[6, 9, 'mace_to_scythe'], [9, 0, 'scythe_to_gs'], [0, 6, 'gs_to_mace']]) {
    await p.evaluate(() => { __dbg.player.pos.set(0, 0, 0); }); await p.evaluate(v => __eq(v), from); if (run) await p.keyboard.down('w'); await step(60); let prev = await p.evaluate(() => __hp()); await p.evaluate(v => __eq(v), to); let mx = 0, at = 0;
    for (let f = 1; f <= 30; f++) { await step(1); const h = await p.evaluate(() => __hp()); const sp = Math.max(...[0, 1].map(k => Math.hypot(...h[k].map((x, i) => x - prev[k][i])) * 60)); if (sp > mx) { mx = sp; at = f; } prev = h;
      if ([1, 8, 20].includes(f)) await p.screenshot({ path: `${O}/${run ? 'run' : 'idle'}_${name}_f${f}.png` }); }
    if (run) await p.keyboard.up('w'); console.log(run ? 'run ' : 'idle', name, 'max hand speed (rel. body) m/s', mx.toFixed(1), 'frame', at); }
  console.log('errors', errs.length); await b.close(); })();
