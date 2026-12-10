// final pass: desktop autoplay (frame cost + shots), real-time loop with the FPS readout, phone-sized touch layout. usage: node qa_fin.js outPrefix
const { open } = require('./lib'); const out = process.argv[2];
const run = async (tag, opts, frames) => { const { b, p, errs, shot } = await open(opts);
  await p.evaluate(() => { __dbg.ui.begin && __dbg.ui.begin(false); const P = __dbg.player; P.maxHp = P.hp = 1e7; });
  for (let i = 0; i < frames; i++) { const ms = await p.evaluate(async () => { const t0 = performance.now(); __step(90, 1 / 30); const gl = document.querySelector('canvas').getContext('webgl2'); const px = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - t0) / 90; });
    const st = await p.evaluate(() => ({ wave: __dbg.wave, alive: __dbg.enemies.filter(e => e.alive).length, fb: __dbg.fx.fireballs.length, kills: __dbg.player.kills, ...__dbg.perf() }));
    console.log(tag, 't=' + ((i + 1) * 3) + 's', ms.toFixed(1) + ' ms/frame', 'wave ' + st.wave, 'alive ' + st.alive, 'fireballs ' + st.fb, 'kills ' + st.kills, 'calls ' + st.calls, 'tris ' + Math.round(st.tris / 1000) + 'k'); await shot(out + '_' + tag + i + '.png'); }
  console.log(tag, 'errors', errs.length); await b.close(); };
(async () => {
  await run('pc', { query: '?fixed&hq&auto' }, 8);
  await run('ph', { query: '?fixed&mob&touch&auto', width: 844, height: 390, ctxOpts: { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } }, 5);
  { const { b, p, errs, shot } = await open({ query: '?hq&auto&fps' });   // the real frame loop
    await p.evaluate(() => { __dbg.ui.begin && __dbg.ui.begin(false); const P = __dbg.player; P.maxHp = P.hp = 1e7; }); await p.waitForTimeout(9000);
    console.log('rt fps readout:', JSON.stringify(await p.evaluate(() => { const e = document.getElementById('fps'); const r = e.getBoundingClientRect(); return { text: e.textContent, shown: getComputedStyle(e).display, x: Math.round(r.x), y: Math.round(r.y), pr: __dbg.pr }; }))); await shot(out + '_rt.png'); console.log('rt errors', errs.length); await b.close(); }
})();
