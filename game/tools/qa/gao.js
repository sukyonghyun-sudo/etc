// Cost of the ambient-occlusion normal pass (12-12): CPU time of GTAOPass's normal draw per frame, how often the draws switch between
// skinned / instanced / plain meshes, and a screenshot of the AO buffer. usage: node gao.js [out] [frames=180]
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/ao/', N = +(process.argv[3] || 180); fs.mkdirSync(O, { recursive: true });
(async () => { const Q = process.argv[4] || ''; const { b, p, errs, step } = await open({ query: '?fixed&hq' + Q });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(30);
  await p.evaluate(() => { const D = __dbg; for (const k of ['ghoul', 'ghoul', 'ghoul', 'bloat', 'flagellant', 'digger']) try { D.spawnEnemy(k); } catch (e) {} });
  await step(60);
  const r = await p.evaluate(async N => { const ao = __dbg.composer.passes.find(x => x.normalMaterial); if (!ao) return 'no AO pass';
    const R = __dbg.renderer, o0 = ao._renderOverride; let t = 0, n = 0, sw = 0, draws = 0, last = '';
    const ro = R.renderBufferDirect; R.renderBufferDirect = function (cam, sc, g, m, obj, gr) { if (ao.__in) { draws++; const k = (obj.isSkinnedMesh ? 's' : '') + (obj.isInstancedMesh ? 'i' + (obj.instanceColor ? 'c' : '') : '') + (obj.isBatchedMesh ? 'b' : '') + (g.morphAttributes.position ? 'm' + g.morphAttributes.position.length : ''); if (k !== last) { sw++; last = k; } } return ro.apply(this, arguments); };
    const C = __dbg.composer, cr = C.render; let tc = 0; C.render = function () { const a = performance.now(); cr.apply(this, arguments); tc += performance.now() - a; }; const rn = ao.render; ao.render = function () { ao.__in = true; last = ''; const a = performance.now(); rn.apply(this, arguments); t += performance.now() - a; n++; ao.__in = false; };
    window.__aoUndo = () => { delete ao.render; C.render = cr; R.renderBufferDirect = ro; return { frames: n, msPerFrame: +(t / n).toFixed(3), wholeFrameMs: +(tc / n).toFixed(3), progs: R.info.programs.length, drawsPerFrame: Math.round(draws / n), typeSwitchesPerFrame: Math.round(sw / n) }; }; return 'ok'; }, N);
  if (r !== 'ok') { console.log(r); process.exit(1); } await step(N); const m = await p.evaluate(() => __aoUndo());
  console.log('normal pass', JSON.stringify(m));
  await p.screenshot({ path: O + 'frame.png' }); console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
