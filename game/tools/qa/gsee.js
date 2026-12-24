// R79 (12-24, K41): the hero is never lost behind a prop. At each spot the frame is drawn twice, with and without him; the pixels that change are what the player can see of him.
// node game/tools/qa/gsee.js [query]   PASS = at least 50 % of what shows on open ground (that count has his shadow in it, which falls on the wall when he stands behind one), at every spot
const { open } = require('./lib');
(async () => { const q = process.argv[2] || '', { b, p, step, errs } = await open({ query: '?fixed&hq&nostart&nohint' + q }); await step(30);
  await p.evaluate(() => { const D = __dbg; for (const e of D.enemies.splice(0)) e.remove(); D.holdWaves(); D.player.hp = D.player.maxHp = 1e7; });
  const S = [[0, 3], [15, -14], [16, -13], [17, -12.5], [-14, 13.5], [-15.5, -13], [-2, 15], [6, 16.5], [8, -8.3], [-8, -8.3], [-13, -15.4], [11, -17.5]], out = [];
  for (const [x, z] of S) { await p.evaluate(([x, z]) => __dbg.player.pos.set(x, 0, z), [x, z]); await step(80);
    out.push(await p.evaluate(() => { const D = __dbg, r = D.player.root, gl = D.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, cw = w >> 2, ch = h >> 1; const grab = () => { D.composer.render(); const a = new Uint8Array(cw * ch * 4); gl.readPixels((w - cw) >> 1, (h - ch) >> 1, cw, ch, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; };
      const A = grab(); r.visible = false; const B = grab(); r.visible = true; let n = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 18) n++; return n; })); }
  let ok = errs.length === 0; S.forEach((s, i) => { const k = out[i] / out[0]; if (k < 0.5) ok = false; console.log(`(${s})`.padEnd(14), String(out[i]).padStart(7), (k * 100).toFixed(0) + ' %' + (k < 0.5 ? '  <<' : '')); });
  console.log(ok ? 'PASS' : 'FAIL', 'errors', errs.length); await b.close(); })();
