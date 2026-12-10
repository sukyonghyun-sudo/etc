const { open } = require('./lib');
(async () => { const { b, p } = await open({ query: '?auto&hq' });
  const r = await p.evaluate(() => { const out = {}; for (const c of __dbg.scene.children) { if (!c.isMesh) continue; const k = c.geometry.type + '|' + (c.material.name || c.material.type) + '|' + (c.isInstancedMesh ? 'inst' : '') + '|' + (c.name || '') + '|ro' + c.renderOrder; out[k] = (out[k] || 0) + 1; } return out; });
  console.log(Object.entries(r).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => v + '\t' + k).join('\n')); await b.close(); })();
