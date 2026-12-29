// R186 (K183): the axe leaves torn steel strands and not a neon hoop, and its ribbon turns over in a twist instead of a notch.   node gaxetrail.js [&axeold | &notchold]   (both must FAIL)
// three basic blows: how many pixels of the trail glow (seen from the game camera's side), and the largest leap of the ribbon's inner edge while the tip hardly moves (first two blows; the third throws the axe)
const { open } = require('./lib'); const q = process.argv[2] || '';
(async () => { const { b, p, errs } = await open({ query: '?fixed&hq&nosave&nostart' + q, width: 640, height: 480 });
  const r = await p.evaluate(() => { const D = __dbg, T = D.THREE, P = D.player; let s0 = 7; Math.random = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647; if (D.ui.title) D.ui.begin(false); D.holdWaves(1e9); for (const e of D.enemies.splice(0)) e.remove();
    P.maxHp = P.hp = 1e7; P.pos.set(1, 0, 14); D.ui.EQ.weapon = { base: 'weapon', v: 21, rar: 2, name: 'x', aff: [], ilvl: 5 }; D.ui.recalc(); __step(60, 1 / 60); D.composer.render(0);
    let S = P.root; while (S.parent) S = S.parent; const N = 256, rt = new T.WebGLRenderTarget(N, N, { type: T.FloatType }), buf = new Float32Array(N * N * 4), one = new T.Scene(), R = D.renderer, H = 4.5, cam = new T.OrthographicCamera(-H, H, H, -H, 0.1, 60), L = [];
    S.traverse(o => { if (o.isMesh && o.material.uniforms && o.material.uniforms.bl) L.push(o); }); let hot = 0, lit = 0, nan = 0, leap = 0;
    for (let i = 0; i < 130; i++) { D.press('atk'); P.hp = 1e7; __step(1, 1 / 60); cam.position.set(P.pos.x, 24, P.pos.z + 14); cam.lookAt(P.pos.x, 1, P.pos.z); cam.updateMatrixWorld();
      for (const o of L) { if (!o.visible) continue; const a = o.geometry.attributes.position.array, al = o.geometry.attributes.al.array, d = (x, y) => Math.hypot(a[x * 3] - a[y * 3], a[x * 3 + 1] - a[y * 3 + 1], a[x * 3 + 2] - a[y * 3 + 2]);
        for (let k = 0; k + 3 < al.length; k += 2) if (P.combo < 2 && al[k] > 0.15 && al[k + 2] > 0.15 && d(k + 1, k + 3) < 0.15) leap = Math.max(leap, d(k, k + 2));
        if (i % 2) continue; const m = new T.Mesh(o.geometry, o.material); m.frustumCulled = false; one.add(m); const t = R.getRenderTarget(); R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(one, cam); R.readRenderTargetPixels(rt, 0, 0, N, N, buf); R.setRenderTarget(t); one.remove(m);
        for (let k = 0; k < N * N; k++) { const v = buf[k * 4]; if (v !== v) { nan++; continue; } if (v < 0.03) continue; lit++; if (v > 0.75) hot++; } } }
    return { hot, lit, glow: +(hot / Math.max(lit, 1) * 100).toFixed(1), leap: +leap.toFixed(2), nan }; });
  const ok = !r.nan && r.lit > 1500 && r.hot > 200 && r.hot < 1400 && r.leap < 0.6 && !errs.length;
  console.log(JSON.stringify(r), 'errors', errs.length, errs.slice(0, 2), ok ? 'PASS' : 'FAIL'); await b.close(); process.exit(ok ? 0 : 1); })();
