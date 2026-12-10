// Long frames in the first seconds of play, with what changed in the renderer and a CPU profile of that stretch.
const { open } = require('./lib');
(async () => { const { b, p } = await open({ query: process.argv[2] || '?auto&hq' }); const c = await p.context().newCDPSession(p);
  await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 300 }); await c.send('Profiler.start');
  const r = await p.evaluate(() => new Promise(res => { const I = __dbg.renderer.info, out = []; let l = performance.now(), t0 = l, m = [I.memory.textures, I.memory.geometries, I.programs.length];
    const f = () => { const n = performance.now(), c = [I.memory.textures, I.memory.geometries, I.programs.length]; if (n - l > 50) out.push({ t: +((n - t0) / 1000).toFixed(2), ms: Math.round(n - l), dtex: c[0] - m[0], dgeo: c[1] - m[1], dprog: c[2] - m[2] }); m = c; l = n; if (n - t0 < 3000) requestAnimationFrame(f); else res(out); }; requestAnimationFrame(f); }));
  const { profile } = await c.send('Profiler.stop'); console.log(JSON.stringify(r));
  const self = new Map(), byId = new Map(profile.nodes.map(n => [n.id, n])); profile.samples.forEach((id, i) => { const n = byId.get(id), k = `${n.callFrame.functionName || '(anon)'} L${n.callFrame.lineNumber + 1} ${n.callFrame.url.split('/').pop().slice(0, 20)}`; self.set(k, (self.get(k) || 0) + profile.timeDeltas[i] / 1000); });
  console.log([...self].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => v.toFixed(0).padStart(6) + ' ms  ' + k).join('\n')); await b.close(); })();
