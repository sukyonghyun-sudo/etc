// Renders one frozen moment of a fight several times, each time with one group of effects hidden, to find which one draws an artefact.
// usage: node gbisect.js outPrefix [steps of 90]
const { open } = require('./lib'); const out = process.argv[2], N = +(process.argv[3] || 4);
(async () => { const { b, p, errs, step, shot } = await open({ query: '?fixed&hq&auto' });
  await p.evaluate(() => { __dbg.ui.begin(false); const P = __dbg.player; P.maxHp = P.hp = 1e7; }); for (let i = 0; i < N; i++) await step(90);
  const groups = await p.evaluate(() => { const G = window.__grp = {}; const add = (k, o) => (G[k] || (G[k] = [])).push(o); let pi = 0;
    __dbg.scene.traverse(o => { if (o.isSprite) add('sprites', o); else if (o.isPoints) add('points' + (pi++), o); else if (o.isLineSegments) add('lines', o); else if (o.isMesh && o.geometry.parameters && o.geometry.parameters.width === 90) add('mist', o);
      else if (o.isMesh && o.geometry.isInstancedBufferGeometry && o.geometry.attributes.sp) add('smoke', o); else if (o.isMesh && o.material && o.material.transparent && o.material.depthWrite === false) add('fxmesh', o); else if (o.isPointLight) add('plights', o); });
    return Object.fromEntries(Object.entries(G).map(([k, v]) => [k, v.length + (v[0].material && v[0].material.uniforms ? ' ' + Object.keys(v[0].material.uniforms).join(',') : '')])); });
  console.log(JSON.stringify(groups)); await p.evaluate(() => __dbg.perf()); await shot(out + '_base.png');
  for (const k of Object.keys(groups)) { await p.evaluate(k => { for (const o of __grp[k]) { o.userData.v0 = o.visible; o.visible = false; } __dbg.perf(); }, k); await shot(out + '_' + k + '.png'); await p.evaluate(k => { for (const o of __grp[k]) o.visible = o.userData.v0; }, k); }
  console.log('errors', errs.length); await b.close(); })();
