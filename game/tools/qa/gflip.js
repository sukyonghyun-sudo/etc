const { open } = require('./lib');
(async () => { const { b, p } = await open({ query: '?auto&hq' }); await p.waitForTimeout(9000);
  const r = await p.evaluate(() => { const M = new Map(); __dbg.scene.traverse(o => { if (!o.material || !(o.isMesh || o.isPoints)) return; for (const m of [].concat(o.material)) { const g = o.geometry.attributes, sig = [o.receiveShadow ? 'rs' : '', o.isInstancedMesh ? 'inst' + (o.instanceColor ? 'C' : '') : '', o.isSkinnedMesh ? 'sk' : '', g.tangent ? 'tan' : '', g.color ? 'col' + g.color.itemSize : '', o.geometry.morphAttributes.position ? 'morph' : ''].join('/');
        if (!M.has(m)) M.set(m, new Map()); const s = M.get(m); s.set(sig, (s.get(sig) || 0) + 1); } });
    const out = []; for (const [m, s] of M) if (s.size > 1) out.push((m.name || m.type) + ': ' + [...s].map(([k, v]) => k + ' x' + v).join('  |  ')); return out; });
  console.log(r.join('\n') || 'none'); await b.close(); })();
