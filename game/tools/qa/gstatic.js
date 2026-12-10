const { open } = require('./lib');
(async () => { const { b, p } = await open({ query: '?auto&hq' }); await p.evaluate(() => { const P = __dbg.player; P.maxHp = P.hp = 1e7; }); await p.waitForTimeout(2000);
  await p.evaluate(() => { window.__s = new Map(); __dbg.scene.traverse(o => __s.set(o, o.matrixWorld.elements.slice())); }); await p.waitForTimeout(6000);
  const r = await p.evaluate(() => { const out = {}; for (const c of __dbg.scene.children) { let n = 0, ch = 0, nw = 0; c.traverse(o => { n++; const s = __s.get(o); if (!s) nw++; else if (s.some((v, i) => Math.abs(v - o.matrixWorld.elements[i]) > 1e-6)) ch++; });
      const k = (ch || nw ? 'DYN ' : 'static ') + (c.name || c.type) + (c.isSkinnedMesh ? ' sk' : ''); out[k] = out[k] || [0, 0, 0]; out[k][0]++; out[k][1] += n; out[k][2] += ch; } return out; });
  console.log(Object.entries(r).sort((a, b) => b[1][1] - a[1][1]).map(([k, v]) => v.join('\t') + '\t' + k).join('\n')); await b.close(); })();
