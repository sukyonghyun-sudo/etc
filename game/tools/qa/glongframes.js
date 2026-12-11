// Long frames in real-time autoplay, with what changed in that frame: shader programs, geometries, textures, JS heap (a drop = a garbage collection),
// enemies, wave. No profiler attached. usage: [PHONE=1] node glongframes.js [query=?auto&hq] [seconds=60] [thresholdMs=60]
const { open } = require('./lib'); const Q = process.argv[2] || '?auto&hq', SEC = +(process.argv[3] || 60), TH = +(process.argv[4] || 60);
(async () => { const { b, p, errs } = await open({ query: Q + (process.env.PHONE ? '&phone' : '') });
  await p.evaluate(() => { const P = __dbg.player; P.maxHp = P.hp = 1e7; }); await p.waitForTimeout(3000);
  const res = await p.evaluate(async ([SEC, TH]) => { const R = __dbg.renderer, out = [], all = []; let last = performance.now(), stop = false;
    // every texture upload and buffer upload in a frame: size, time spent in the call, and the game line that caused it
    const gl = R.getContext(), up = []; const where = () => new Error().stack.split('\n').slice(3).filter(l => !/(three|playwright|eval)/i.test(l)).slice(0, 4).map(l => l.trim().replace(/^at /, '').replace(/\(?(https?|file):[^)]*?([\w.-]+):(\d+):\d+\)?/, '$2:$3')).join(' < ');
    for (const fn of ['texImage2D', 'texSubImage2D', 'texImage3D', 'texStorage2D', 'bufferData', 'generateMipmap']) { const o = gl[fn].bind(gl); gl[fn] = (...a) => { const t = performance.now(); const r = o(...a); const d = performance.now() - t; if (fn === 'texSubImage2D' && d < 0.5) return r; const img = fn === 'texStorage2D' ? { width: a[3], height: a[4] } : a.find(x => x && (x.width || x.videoWidth)); up.push(fn + (img ? ' ' + (img.width || img.videoWidth) + 'x' + (img.height || img.videoHeight) : fn === 'bufferData' && a[1] && a[1].byteLength ? ' ' + (a[1].byteLength / 1024).toFixed(0) + 'KB' : '') + ' ' + d.toFixed(1) + 'ms ' + where()); return r; }; }
    const snap = () => ({ pr: R.info.programs.length, geo: R.info.memory.geometries, tex: R.info.memory.textures, heap: performance.memory ? performance.memory.usedJSHeapSize / 1048576 : 0, en: __dbg.enemies.length, w: __dbg.wave, calls: R.info.render.calls });
    let s0 = snap(), lastUp = []; const t0 = performance.now(); const lt = []; new PerformanceObserver(l => { for (const e of l.getEntries()) lt.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: false }); const lf = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) lf.push(e); }).observe({ type: 'long-animation-frame', buffered: false }); } catch (e) {}
    const tick = () => { const t = performance.now(), dt = t - last; last = t; const s = snap(); all.push(dt);
      if (dt > TH) out.push({ t: ((t - t0) / 1000).toFixed(1), dt: dt.toFixed(0), d: { pr: s.pr - s0.pr, geo: s.geo - s0.geo, tex: s.tex - s0.tex, heap: +(s.heap - s0.heap).toFixed(1), en: s.en - s0.en }, w: s.w, calls: s.calls, up: up.filter(u => !/^bufferData 0KB/.test(u)).slice(-16), prevUp: lastUp.filter(u => !/^bufferData 0KB/.test(u)).slice(-16), lt: lt.filter(([a, d]) => a + d > t - dt - 5 && a < t + 5).map(([a, d]) => `${(a - (t - dt)).toFixed(0)}+${d.toFixed(0)}ms`) });
      if (dt > TH) { const o = out[out.length - 1]; o.lf = lf.filter(e => e.startTime + e.duration > t - dt - 5 && e.startTime < t + 5).map(e => `start ${(e.startTime - (t - dt)).toFixed(0)} dur ${e.duration.toFixed(0)} blocking ${e.blockingDuration.toFixed(0)} render@${(e.renderStart - e.startTime).toFixed(0)} style@${(e.styleAndLayoutStart - e.startTime).toFixed(0)} scripts ${e.scripts.map(x => (x.invoker || '').slice(0, 40) + ' ' + x.duration.toFixed(0) + 'ms').join(', ')}`); }
      lastUp = up.splice(0);
      s0 = s; if (!stop) requestAnimationFrame(tick); };
    requestAnimationFrame(tick); await new Promise(r => setTimeout(r, SEC * 1000)); stop = true;
    all.sort((a, b) => a - b); return { out, n: all.length, p50: all[all.length >> 1], p99: all[Math.floor(all.length * 0.99)], max: all[all.length - 1] }; }, [SEC, TH]);
  console.log(`frames ${res.n}  median ${res.p50.toFixed(1)} ms  p99 ${res.p99.toFixed(1)} ms  max ${res.max.toFixed(0)} ms`);
  for (const o of res.out) { console.log(`  t ${o.t}s  ${o.dt} ms  wave ${o.w}  change in frame: programs ${o.d.pr} geometries ${o.d.geo} textures ${o.d.tex} heap ${o.d.heap} MB enemies ${o.d.en}`);
    console.log('    long animation frames: ' + ((o.lf || []).join(' || ') || 'none'));
    console.log('    long tasks overlapping it (start after previous frame + duration): ' + (o.lt.join(' ') || 'none'));
    if (o.prevUp.length) console.log('    uploads in the frame before: ' + o.prevUp.join(' | ')); if (o.up.length) console.log('    uploads in this frame: ' + o.up.join(' | ')); }
  console.log('errors', errs.length); await b.close(); })();
