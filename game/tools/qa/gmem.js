// Memory over a long run: the autopilot plays in real time; every 15 s the JS heap, GPU-side object counts, scene size and DOM size are logged,
// and at the start an estimate of texture and render-target memory. usage: node gmem.js [seconds] [query]   (env PAGE for another build)
const { open } = require('./lib'); const S = +(process.argv[2] || 240), Q = process.argv[3] || '?auto&touch';
(async () => { const { b, p, errs } = await open({ query: Q, width: 844, height: 390, page: process.env.PAGE || undefined });
  const inv = await p.evaluate(() => { const R = __dbg.renderer, T = __dbg.THREE, seen = new Set(); let tex = 0, n = 0; const big = [];
    const add = t => { if (!t || seen.has(t)) return; seen.add(t); const im = t.image; const w = im && (im.width || im.videoWidth), h = im && (im.height || im.videoHeight); if (!w || !h) return; const d = im.depth || 1;
      const bytes = w * h * d * 4 * (t.generateMipmaps !== false && !t.isDataTexture ? 1.33 : 1); tex += bytes; n++; big.push([Math.round(bytes / 1048576 * 10) / 10, w + 'x' + h + (d > 1 ? 'x' + d : ''), (t.name || (im.src || '').split('/').pop() || t.constructor.name).slice(0, 40)]); };
    __dbg.scene.traverse(o => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) for (const k in m) { const v = m[k]; if (v && v.isTexture) add(v); } for (const m of ms) if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k].value; if (v && v.isTexture) add(v); if (Array.isArray(v)) v.forEach(x => x && x.isTexture && add(x)); } });
    if (__dbg.scene.environment) add(__dbg.scene.environment);
    let geo = 0; const gs = new Set(); __dbg.scene.traverse(o => { const g = o.geometry; if (!g || gs.has(g)) return; gs.add(g); for (const k in g.attributes) geo += g.attributes[k].array.byteLength; if (g.index) geo += g.index.array.byteLength; });
    big.sort((a, c) => c[0] - a[0]);
    const c = R.domElement; return { texMB: Math.round(tex / 1048576), textures: n, geoMB: Math.round(geo / 1048576), geos: gs.size, canvas: c.width + 'x' + c.height, pr: R.getPixelRatio(), top: big.slice(0, 14) }; });
  console.log('inventory', JSON.stringify(inv));
  const t0 = Date.now(); for (let i = 0; i < S / 15; i++) { await p.waitForTimeout(15000);
    const r = await p.evaluate(() => { const R = __dbg.renderer, m = performance.memory; let objs = 0; __dbg.scene.traverse(() => objs++);
      return { heapMB: m ? Math.round(m.usedJSHeapSize / 1048576) : -1, geos: R.info.memory.geometries, texs: R.info.memory.textures, progs: R.info.programs.length, objs, dom: document.getElementsByTagName('*').length, wave: __dbg.wave, foes: __dbg.enemies.length, pr: R.getPixelRatio() }; });
    console.log(Math.round((Date.now() - t0) / 1000) + 's', JSON.stringify(r)); }
  console.log('errors', errs.length, errs.slice(0, 2)); await b.close(); })();
