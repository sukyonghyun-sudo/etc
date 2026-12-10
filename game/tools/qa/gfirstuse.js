// Slow first uses around the boss wave: shader programs whose getUniforms takes over 1.5 ms (the driver finishing the link), and around the boss wave: shader programs (first getUniforms) and texture uploads (size, time from the wave call).
// usage: node gfirstuse.js [query=?auto&hq] [waitAfterMs=9000]
const { open } = require('./lib'); const Q = process.argv[2] || '?auto&hq', W = +(process.argv[3] || 9000);
(async () => { const { b, p, errs } = await open({ query: Q });
  await p.evaluate(() => { const P = __dbg.player; P.maxHp = P.hp = 1e7; });
  await p.waitForTimeout(4000);
  await p.evaluate(() => { window.__log = []; const r = __dbg.renderer, gl = r.getContext(); let T0 = 0; window.__T0 = () => T0;
    for (const pr of r.info.programs) { const g = pr.getUniforms; let first = true; pr.getUniforms = function () { const t = performance.now(), r = g.call(this), d = performance.now() - t; if (d > 1.5) __log.push(['prog', +(t - T0).toFixed(0), pr.name, +d.toFixed(1), pr.cacheKey.slice(0, 200)]); return r; }; }
    for (const fn of ['texImage2D', 'texSubImage2D', 'compressedTexImage2D', 'texStorage2D', 'texImage3D', 'texStorage3D']) { const o = gl[fn]; if (!o) continue; gl[fn] = function (...a) { const t = performance.now(); const res = o.apply(this, a); const d = performance.now() - t; const sz = a.find(x => x && x.width) || {}; __log.push(['tex', +(t - T0).toFixed(0), fn, (sz.width || a[3] || '?') + 'x' + (sz.height || a[4] || '?'), +d.toFixed(1)]); return res; }; }
    const cp = gl.compileShader; gl.compileShader = function (s) { __log.push(['compile', +(performance.now() - T0).toFixed(0)]); return cp.call(this, s); };
    for (const e of __dbg.enemies.splice(0)) e.remove(); __dbg.setWave(2); __dbg.holdWaves(0.2); T0 = performance.now(); });
  await p.waitForTimeout(W);
  const L = await p.evaluate(() => __log);
  const owners = await p.evaluate(names => { const out = []; __dbg.scene.traverse(o => { if (!o.isMesh) return; for (const m of [].concat(o.material)) if (names.includes(m.name)) { const ch = []; let q = o; while (q && ch.length < 6) { ch.push(q.name || q.type); q = q.parent; } out.push(m.name + ' ' + m.type + ' skinned=' + !!o.isSkinnedMesh + ' transp=' + m.transparent + ' <- ' + ch.join(' < ')); } }); return [...new Set(out)].slice(0, 20); }, L.filter(x => x[0] === 'prog').map(x => x[2]));
  console.log('owners now in scene:'); for (const o of owners) console.log('  ' + o);
  const progs = L.filter(x => x[0] === 'prog'), tex = L.filter(x => x[0] === 'tex'), comp = L.filter(x => x[0] === 'compile');
  console.log('programs used for the first time:', progs.length); for (const x of progs) console.log('  +' + x[1] + ' ms', x[2], x[3] + ' ms', x[4]);
  console.log('texture uploads:', tex.length, 'total ms', tex.reduce((a, x) => a + x[4], 0).toFixed(0)); for (const x of tex.filter(x => x[4] > 1 || tex.length < 30)) console.log('  +' + x[1] + ' ms', x[2], x[3], x[4] + ' ms');
  console.log('shader compiles:', comp.length, comp.slice(0, 10).map(x => '+' + x[1]).join(' '));
  console.log('errors', errs.length); await b.close(); })();
