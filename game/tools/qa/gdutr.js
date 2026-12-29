// R175: the dual blades' ribbon in the judgment (s1) and the leap (s3) draws the cut only: no way up from behind the back (it made a hollow lasso), gone soon after the blow.
// usage: node gdutr.js [query]   (&dutrold must FAIL)
const { open } = require('./lib'); const q = process.argv[2] || '';
(async () => { const { b, p, errs } = await open({ query: '?fixed&hq&nosave&nostart' + q, width: 640, height: 480 }); let bad = 0;
  await p.evaluate(() => { const D = __dbg; if (D.ui.title) D.ui.begin(false); D.holdWaves(1e9); for (const e of D.enemies.splice(0)) e.remove(); D.ui.EQ.weapon = { base: 'weapon', v: 12, rar: 2, name: 'x', aff: [], ilvl: 5 }; D.ui.recalc(); const P = D.player; P.maxHp = P.hp = 1e7; P.pos.set(1, 0, 14); __step(40); });
  for (const k of ['s1', 's3']) { const r = await p.evaluate(k => { const D = __dbg, P = D.player; P.mp = 1e6; P.cds && Object.keys(P.cds).forEach(c => P.cds[c] = 0); const e = D.spawnEnemy('knight', 'exec'), E = e && e.root ? e : D.enemies[D.enemies.length - 1]; E.maxHp = E.hp = 1e7; E.pos.set(P.pos.x + 2.4, 0, P.pos.z - 1.6); __step(1); D.press(k);
      const T = [D.trail, D.trailL], o = { up: 0, down: 0, wind: 0, last: 0, hitAt: 0, st: '' }; let t = 0;
      for (let i = 0; i < 90; i++) { __step(1, 1 / 60); t += 1 / 60; if (i === 3) o.st = P.st;
        for (const r of T) { if (!r.mesh.visible) continue; const a = r.mesh.geometry.attributes, A = a.al.array, X = a.position.array; let up = 0, dn = 0, s = 0;
          for (let j = 1; j < A.length / 2; j++) { const w = Math.min(A[j * 2], A[j * 2 - 2]), age = a.uv.array[j * 4]; if (w < .12 || age > .9) continue; s++; const dy = X[(j * 2 - 1) * 3 + 1] - X[(j * 2 + 1) * 3 + 1]; if (dy > 0) up += dy; else dn -= dy; }   // j = 0 is the newest
          if (s) { o.last = t; if (P.st === k && !o.hitAt) o.first ??= t; } o.up = Math.max(o.up, up); o.down = Math.max(o.down, dn); } }
      E.remove(); const i = D.enemies.indexOf(E); if (i >= 0) D.enemies.splice(i, 1); __step(60); return o; }, k);
    const ok = r.st === k && r.up < .35 && r.down > 1.2; if (!ok) bad++; console.log(k, 'drawn going up', r.up.toFixed(2), 'm (< 0.35)  down', r.down.toFixed(2), 'm (> 1.2)  first', (r.first || 0).toFixed(2), 's  gone', r.last.toFixed(2), 's', ok ? 'ok' : 'BAD'); }
  console.log(bad || errs.length ? 'FAIL' : 'PASS', 'errors', errs.length); await b.close(); })();
