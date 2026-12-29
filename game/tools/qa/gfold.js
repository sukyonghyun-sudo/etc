// R184 (K181): where a swing doubles back the ribbon keeps opening to the haft's side. node gfold.js [&foldold]   (&foldold must FAIL)
// share of the drawn points whose inner rim lies farther from the hero than the outer one (inside out), seen on the ground plane
const { open } = require('./lib'); const q = process.argv[2] || '';
(async () => { const { b, p, errs } = await open({ query: '?fixed&hq&nosave&nostart' + q, width: 640, height: 480 });
  const r = await p.evaluate(() => { const D = __dbg, P = D.player; let s0 = 7; Math.random = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647; if (D.ui.title) D.ui.begin(false); D.holdWaves(1e9); for (const e of D.enemies.splice(0)) e.remove();
    P.maxHp = P.hp = 1e7; P.pos.set(1, 0, 14); let S = P.root; while (S.parent) S = S.parent; const T = []; S.traverse(o => { if (o.isMesh && o.material.uniforms && o.material.uniforms.bl) T.push(o); }); const out = {};
    for (const [w, v] of [['great', 1], ['mace', 5]]) { D.ui.EQ.weapon = { base: 'weapon', v, rar: 2, name: 'x', aff: [], ilvl: 5 }; D.ui.recalc(); __step(900, 1 / 60); let n = 0, bad = 0; P.mp = P.mana = 1e6; D.press('s2');
      for (let i = 0; i < 40; i++) { P.hp = 1e7; __step(1, 1 / 60); for (const o of T) { if (!o.visible) continue; const g = o.geometry, a = g.attributes.position.array, al = g.attributes.al.array, m = Math.min(al.length, g.drawRange.count === Infinity ? al.length : g.drawRange.count / 3 + 2); for (let k = 0; k + 1 < m; k += 2) { if (al[k] < 0.05 && al[k + 1] < 0.05) continue; const d = j => Math.hypot(a[j * 3] - P.pos.x, a[j * 3 + 2] - P.pos.z), uv = g.attributes.uv.array, inn = uv[k * 2 + 1] < 0.5 ? k : k + 1; n++; if (d(inn) > d(inn === k ? k + 1 : k) + 0.15) bad++; } } } out[w] = { n, bad: +(bad / Math.max(1, n)).toFixed(3) }; }
    return out; });
  const ok = r.great.n > 200 && r.mace.n > 200 && r.great.bad < 0.03 && r.mace.bad < 0.03 && !errs.length;
  console.log(JSON.stringify(r), 'errors', errs.length, errs.slice(0, 2), ok ? 'PASS' : 'FAIL'); await b.close(); process.exit(ok ? 0 : 1); })();
