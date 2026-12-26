// R116 (K109, K110): floor cracks are not stamps (each has its own shape), thin out and are gone after 9 s; a portrait leaves the scene's fog and colours as they were. usage: node gcrack.js [query]
const { open } = require('./lib'); const Q = process.argv[2] || '';
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq&nosave' + Q, width: 960, height: 540 }); const bad = [];
  await p.evaluate(() => { const D = __dbg; D.ui.begin(false); D.holdWaves(); D.player.pos.set(0, 0, 1); }); await step(30, 1 / 60);
  const seeds = await p.evaluate(() => { const D = __dbg, V = D.player.pos.constructor, o = []; for (let i = 0; i < 6; i++) { D.cracks(new V(-9 + i * 3.6, 0, -2), 3); const m = D.decals.at(-1).m.material.uniforms.sd?.value; o.push(m ? m.toArray().map(v => v.toFixed(2)).join() : 'none'); } window.CR = D.decals.slice(-6); return o; });
  if (new Set(seeds).size < 6) bad.push('the same shape ' + (7 - new Set(seeds).size) + ' times');
  await step(120, 1 / 60); const v2 = await p.evaluate(() => CR.filter(d => d.m.visible && d.m.material.uniforms.fade.value > 0.9).length); await step(440, 1 / 60); const v9 = await p.evaluate(() => CR.filter(d => d.m.visible && d.m.material.uniforms.fade.value > 0).length);
  if (v2 < 6) bad.push(`only ${v2} of 6 stand after 2 s`); if (v9) bad.push(`${v9} still lie there after 9.3 s`);
  const fog = await p.evaluate(async () => { const D = __dbg, f = D.scene.fog, a = [f.far, f.color.getHexString()]; for (const k of ['inv', 'dlg']) { D.ui.open(k); await new Promise(r => setTimeout(r, 400)); __step(2, 1 / 60); D.ui.close(k); } return a.join() === [f.far, f.color.getHexString()].join() ? '' : a.join() + ' -> ' + [f.far, f.color.getHexString()].join(); });
  if (fog) bad.push('a portrait changed the fog: ' + fog); if (errs.length) bad.push('errors ' + errs[0]);
  console.log('seeds', new Set(seeds).size, 'at 2 s', v2, 'at 9.3 s', v9, 'fog', fog || 'kept'); console.log(bad.length ? 'FAIL ' + bad.join('; ') : 'PASS'); await b.close(); process.exit(bad.length ? 1 : 0); })().catch(e => { console.log('FAIL', String(e).slice(0, 300)); process.exit(1); });
