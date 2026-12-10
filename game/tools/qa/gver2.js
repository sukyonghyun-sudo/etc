const { open } = require('./lib');
(async () => { const { b, p } = await open({ query: '?auto&hq' }); await p.waitForTimeout(3000);
  const r = await p.evaluate(() => new Promise(res => { let M = null; __dbg.scene.traverse(o => { if (o.material && o.material.name === 'Candles_Fire_MAT') M = o.material; }); let v = M.version; const st = [];
    Object.defineProperty(M, 'version', { get: () => v, set: x => { if (st.length < 2) st.push(new Error().stack.split('\n').slice(1, 7).join(' | ')); v = x; } }); setTimeout(() => res(st), 500); }));
  console.log(r.join('\n\n')); await b.close(); })();
