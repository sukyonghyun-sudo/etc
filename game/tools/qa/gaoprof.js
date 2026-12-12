// CPU profile of the game while the AO pass runs (12-12): self time by function over N stepped frames, and the same with the AO pass's
// normal draw alone. usage: node gaoprof.js [query-extra] [frames=200]
const { open } = require('./lib'); const QX = process.argv[2] || '', N = +(process.argv[3] || 200);
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' + QX });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(30);
  await p.evaluate(() => { for (const k of ['ghoul', 'ghoul', 'ghoul', 'bloat', 'flagellant', 'digger']) try { __dbg.spawnEnemy(k); } catch (e) {} }); await step(60);
  const kinds = await p.evaluate(() => { const c = {}; __dbg.scene.traverseVisible(o => { if (!o.isMesh) return; const k = (o.isSkinnedMesh ? 'skinned' : o.isInstancedMesh ? 'instanced' : 'plain'); c[k] = (c[k] || 0) + 1; }); return c; });
  console.log('visible meshes by kind', JSON.stringify(kinds));
  const cdp = await p.context().newCDPSession(p); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 100 }); await cdp.send('Profiler.start');
  await step(N); const { profile } = await cdp.send('Profiler.stop');
  const byId = new Map(profile.nodes.map(n => [n.id, n])), self = new Map(), dt = profile.timeDeltas; const cnt = new Map();
  profile.samples.forEach((id, i) => cnt.set(id, (cnt.get(id) || 0) + (dt[i] || 0)));
  for (const [id, us] of cnt) { const n = byId.get(id), f = n.callFrame, k = (f.functionName || '(anon)') + ' ' + (f.url.split('/').pop() || '') + ':' + f.lineNumber; self.set(k, (self.get(k) || 0) + us); }
  // inclusive time under GTAOPass.render
  const parent = new Map(); for (const n of profile.nodes) for (const c of n.children || []) parent.set(c, n.id);
  let aoIncl = 0, total = 0; for (const [id, us] of cnt) { total += us; let x = id; while (x) { const n = byId.get(x); if (n.callFrame.functionName === 'render' && n.callFrame.url.includes('GTAOPass')) { aoIncl += us; break; } x = parent.get(x); } }
  console.log('profiled', (total / 1000).toFixed(0), 'ms over', N, 'frames; GTAOPass.render inclusive', (aoIncl / 1000 / N).toFixed(2), 'ms/frame');
  console.log([...self].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => (v / 1000 / N).toFixed(3) + ' ' + k).join('\n'));
  const stacks = new Map(); for (const [id, us] of cnt) { const n = byId.get(id); if (!/getProgramInfoLog|^getProgram$|getParameters/.test(n.callFrame.functionName)) continue; const st = []; let x = parent.get(id); while (x && st.length < 9) { const q = byId.get(x).callFrame; st.push((q.functionName || 'anon') + ':' + q.lineNumber); x = parent.get(x); } const k = n.callFrame.functionName + ' <- ' + st.join(' < '); stacks.set(k, (stacks.get(k) || 0) + us); }
  console.log('--- stacks'); console.log([...stacks].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => (v / 1000 / N).toFixed(3) + ' ' + k).join('\n'));
  console.log('errors', errs.length); await b.close(); })();
