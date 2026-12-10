// Bombardment check: fireballs should come in from the left and right of the view. usage: node gfbside.js outPrefix
const { open } = require('./lib'); const out = process.argv[2] || 'fbs';
(async () => { const { b, p, errs, step, shot } = await open({ query: '?fixed&hq' });
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(1); __dbg.holdWaves(); const P = __dbg.player; P.maxHp = P.hp = 1e7; P.pos.set(0, 0, 4); }); await step(40, 1 / 20);
  await p.evaluate(() => { for (const e of __dbg.enemies) e.pos.set(60, 0, 60); });
  let n = 0;
  for (let volley = 0; volley < 2; volley++) { let g = 0; while (g++ < 400 && !(await p.evaluate(() => __dbg.fx.fireballs.length))) await step(2);
    const info = await p.evaluate(() => { const c = __dbg.camera, r = new __dbg.THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 0); return __dbg.fx.fireballs.map(f => ({ side: +(f.a.clone().sub(f.b).dot(r)).toFixed(1), y: +f.a.y.toFixed(1) })); });
    console.log('volley', volley, JSON.stringify(info));
    await step(18); for (let i = 0; i < 6; i++) { await step(4); await shot(`${out}_${n++}.png`); }
    g = 0; while (g++ < 200 && (await p.evaluate(() => __dbg.fx.fireballs.length))) await step(2); }
  console.log('errors', errs.length); await b.close(); })();
