// R185 (K182): the spear's sweep flashes behind its point and does not lay a glowing hoop round the hero. node ghoop.js [&spearold]   (&spearold must FAIL)
// the trail drawn alone from straight above: how many degrees round the hero hold a bright pixel, the widest frame of the spinning skill
const { open } = require('./lib'); const q = process.argv[2] || '';
(async () => { const { b, p, errs } = await open({ query: '?fixed&hq&nosave&nostart' + q, width: 640, height: 480 });
  const r = await p.evaluate(() => { const D = __dbg, T = D.THREE, P = D.player; let s0 = 7; Math.random = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647; if (D.ui.title) D.ui.begin(false); D.holdWaves(1e9); for (const e of D.enemies.splice(0)) e.remove();
    P.maxHp = P.hp = 1e7; P.pos.set(1, 0, 14); D.ui.EQ.weapon = { base: 'weapon', v: 23, rar: 2, name: 'x', aff: [], ilvl: 5 }; D.ui.recalc(); __step(60, 1 / 60); D.composer.render(0);
    let S = P.root; while (S.parent) S = S.parent; const N = 256, rt = new T.WebGLRenderTarget(N, N, { type: T.FloatType }), buf = new Float32Array(N * N * 4), one = new T.Scene(), R = D.renderer, H = 4.5, cam = new T.OrthographicCamera(-H, H, H, -H, 0.1, 60), L = [];
    S.traverse(o => { if (o.isMesh && o.material.uniforms && o.material.uniforms.bl) L.push(o); }); let wide = 0, seen = 0, nan = 0; P.mp = P.mana = 1e6; D.press('s2');
    for (let i = 0; i < 70; i++) { P.hp = 1e7; __step(1, 1 / 60); if (i % 2) continue; cam.position.set(P.pos.x, 30, P.pos.z); cam.up.set(0, 0, -1); cam.lookAt(P.pos.x, 0, P.pos.z); cam.updateMatrixWorld(); const hot = new Set(), any = new Set();
      for (const o of L) { if (!o.visible) continue; const m = new T.Mesh(o.geometry, o.material); m.frustumCulled = false; one.add(m); const t = R.getRenderTarget(); R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(one, cam); R.readRenderTargetPixels(rt, 0, 0, N, N, buf); R.setRenderTarget(t); one.remove(m);
        for (let k = 0; k < N * N; k++) { const v = buf[k * 4]; if (v !== v) { nan++; continue; } if (v < 0.03) continue; const a = Math.floor((Math.atan2((k / N | 0) - N / 2, k % N - N / 2) + Math.PI) / Math.PI * 36); any.add(a); if (v > 0.6) hot.add(a); } }
      wide = Math.max(wide, hot.size * 5); seen = Math.max(seen, any.size * 5); }
    return { bright: wide, seen, nan }; });
  const ok = !r.nan && r.seen > 90 && r.bright > 15 && r.bright < 90 && !errs.length;
  console.log(JSON.stringify(r), 'errors', errs.length, errs.slice(0, 2), ok ? 'PASS' : 'FAIL'); await b.close(); process.exit(ok ? 0 : 1); })();
