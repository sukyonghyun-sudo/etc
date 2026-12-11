// Phone memory around a boss wave (12-12, user: iPhone 14 Pro reloads the page, seemingly at the boss). Phone profile (844x390, touch, DPR 2), the autopilot
// plays from wave START (default 2: the boss comes on wave 3) at a fixed 30 fps with frames drawn; every 2 game-s it logs the JS heap, live textures and their
// estimated GPU bytes (uploads are tracked by wrapping renderer.properties), unique geometries and their bytes in the scene, shader programs, draw calls,
// and what changed since the last sample. usage: SECS=120 START=2 node gbossmem.js [query]
const { open } = require('./lib'); const { execSync } = require('child_process');
// ENGINE=webkit also samples the memory of the WebKit processes (tasklist: working set), closer to what iOS counts against a Safari tab
const procMB = () => { if (process.env.ENGINE !== 'webkit') return ''; try { const o = execSync('tasklist /FO CSV /NH', { encoding: 'utf8' }); const r = o.split(/\r?\n/).filter(l => /WebKit|Playwright/i.test(l)).map(l => { const c = l.split('","'); return c[0].replace(/^"/, '').replace(/\.exe$/i, '') + ' ' + Math.round(+c[4].replace(/[^0-9]/g, '') / 1024); }); return ' | proc MB ' + r.join(', '); } catch (e) { return ''; } }; const SECS = +(process.env.SECS || 120), START = +(process.env.START || 2), Q = process.argv[2] || '?fixed&auto&touch';
(async () => { const { b, p, errs } = await open({ query: Q, width: 844, height: 390, ctxOpts: { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } });
  await p.evaluate(() => { const R = __dbg.renderer, P = R.properties, live = window.__texLive = new Map(); const g0 = P.get.bind(P), r0 = P.remove.bind(P);
    P.get = o => { if (o && o.isTexture && !live.has(o)) live.set(o, 1); return g0(o); }; P.remove = o => { if (o && o.isTexture) live.delete(o); return r0(o); };
    const bpp = t => { if (t.isCompressedTexture || (t.mipmaps && t.mipmaps.length && t.mipmaps[0].data && !t.image.width)) return 1; const ty = t.type; return ty === 1016 || ty === 1015 ? (ty === 1016 ? 8 : 16) : 4; };
    window.__texKind = t => { const im = t.image || {}; const src = (im.src || im.currentSrc || '').split('/').pop().split('?')[0]; return (t.name || src || t.constructor.name); };
    window.__sample = () => { let tb = 0; const byK = {}; for (const [t] of __texLive) { const im = t.image || {}; const w = im.width || (t.mipmaps && t.mipmaps[0] && t.mipmaps[0].width) || 0, h = im.height || (t.mipmaps && t.mipmaps[0] && t.mipmaps[0].height) || 0; const n = w * h * bpp(t) * (t.generateMipmaps === false ? 1 : 1.33); tb += n; const k = __texKind(t); byK[k] = (byK[k] || 0) + n; }
      const geos = new Set(); let gb = 0, meshes = 0, skinned = 0; __dbg.scene.traverse(o => { if (!o.geometry) return; meshes++; if (o.isSkinnedMesh) skinned++; if (geos.has(o.geometry)) return; geos.add(o.geometry); for (const k in o.geometry.attributes) gb += o.geometry.attributes[k].array.byteLength; if (o.geometry.index) gb += o.geometry.index.array.byteLength; });
      const R = __dbg.renderer, m = performance.memory; return { heap: m ? Math.round(m.usedJSHeapSize / 1048576) : -1, tex: __texLive.size, texMB: Math.round(tb / 1048576), byK, infoGeo: R.info.memory.geometries, geoScene: geos.size, geoMB: Math.round(gb / 1048576), meshes, skinned, progs: R.info.programs ? R.info.programs.length : -1, calls: R.info.render.calls, wave: __dbg.wave, boss: !!__dbg.boss, foes: __dbg.enemies.length }; }; });
  await p.evaluate(s => __dbg.setWave(s), START); let prev = null, peak = { texMB: 0, geoMB: 0, heap: 0 };
  for (let s = 0; s <= SECS; s += 2) {
    if (s) await p.evaluate(() => { for (let i = 0; i < 60; i++) window.__step(1); });
    const r = await p.evaluate(() => __sample()); for (const k in peak) peak[k] = Math.max(peak[k], r[k]);
    const dk = prev ? Object.entries(r.byK).map(([k, n]) => [k, Math.round((n - (prev.byK[k] || 0)) / 1024)]).filter(x => Math.abs(x[1]) >= 256).sort((a, c) => c[1] - a[1]).slice(0, 4) : [];
    if (!prev || s % 10 === 0 || r.boss !== prev.boss || r.wave !== prev.wave || r.progs !== prev.progs || Math.abs(r.texMB - prev.texMB) >= 2 || Math.abs(r.geoMB - prev.geoMB) >= 2 || Math.abs(r.heap - prev.heap) >= 15)
      console.log(`${String(s).padStart(4)}s w${r.wave}${r.boss ? ' BOSS' : ''} foes ${r.foes} | heap ${r.heap}MB tex ${r.tex} ~${r.texMB}MB geo ${r.geoScene}/${r.infoGeo} ${r.geoMB}MB meshes ${r.meshes} skinned ${r.skinned} progs ${r.progs} calls ${r.calls}` + (dk.length ? ' | tex change KB: ' + dk.map(x => x[0] + ' ' + x[1]).join(', ') : '') + procMB());
    prev = r; }
  console.log('peak', JSON.stringify(peak)); const fin = await p.evaluate(() => Object.entries(__sample().byK).sort((a, c) => c[1] - a[1]).slice(0, 15).map(([k, n]) => k + ' ' + (n / 1048576).toFixed(1) + 'MB'));
  console.log('biggest textures now:\n  ' + fin.join('\n  ')); console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
