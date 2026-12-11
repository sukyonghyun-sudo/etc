// Texture growth census (12-12, user: the game closes on phones mid-play): every texture the renderer uploads is recorded (renderer.properties.get is
// wrapped) and dropped when disposed (properties.remove). The autopilot plays MIN game-minutes at a fixed 30 fps (frames are rendered), and every 30 game-s
// the live textures are grouped by kind (name / image source / class + size), so a kind that keeps growing shows up. usage: MIN=6 node gtexleak.js [query]
const { open } = require('./lib'); const MIN = +(process.env.MIN || 6), Q = process.argv[2] || '?fixed&auto&touch';
(async () => { const { b, p, errs } = await open({ query: Q, width: 844, height: 390, ctxOpts: { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } });
  await p.evaluate(() => { const R = __dbg.renderer, P = R.properties, live = window.__texLive = new Map(); let born = 0;
    const g0 = P.get.bind(P), r0 = P.remove.bind(P);
    P.get = o => { if (o && o.isTexture && !live.has(o)) live.set(o, { t: performance.now(), n: born++ }); return g0(o); };
    P.remove = o => { if (o && o.isTexture) live.delete(o); return r0(o); };
    window.__texKind = t => { const im = t.image || {}; const w = im.width || im.videoWidth || (t.isRenderTargetTexture ? 'rt' : '?'), h = im.height || im.videoHeight || ''; const src = (im.src || im.currentSrc || '').split('/').pop().split('?')[0];
      return (t.name || src || (im.tagName ? im.tagName.toLowerCase() : '') || t.constructor.name) + ' ' + t.constructor.name.replace('Texture', 'T') + ' ' + w + 'x' + h; }; });
  let prev = {}; const T = MIN * 60;
  for (let s = 0; s <= T; s += 30) {
    if (s) await p.evaluate(() => { for (let i = 0; i < 900; i++) window.__step(1); });
    const r = await p.evaluate(() => { const by = {}; for (const [t] of __texLive) { const k = __texKind(t); by[k] = (by[k] || 0) + 1; }
      const R = __dbg.renderer, m = performance.memory; return { info: R.info.memory.textures, live: __texLive.size, by, heap: m ? Math.round(m.usedJSHeapSize / 1048576) : -1, wave: __dbg.wave, foes: __dbg.enemies.length }; });
    const grow = Object.entries(r.by).map(([k, n]) => [k, n, n - (prev[k] || 0)]).filter(x => x[2]).sort((a, c) => c[2] - a[2]).slice(0, 8);
    console.log(`${s}s info.textures ${r.info} tracked ${r.live} heap ${r.heap}MB wave ${r.wave} enemies ${r.foes}` + (s ? ' | changed: ' + grow.map(x => `${x[0]} ${x[2] > 0 ? '+' : ''}${x[2]} (=${x[1]})`).join(', ') : ''));
    prev = r.by; }
  const fin = await p.evaluate(() => { const by = {}; for (const [t] of __texLive) { const k = __texKind(t); by[k] = (by[k] || 0) + 1; } return Object.entries(by).sort((a, c) => c[1] - a[1]).slice(0, 25); });
  console.log('live at the end (top 25 kinds):'); for (const [k, n] of fin) console.log(String(n).padStart(5), k);
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
