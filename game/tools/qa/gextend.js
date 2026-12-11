// How straight the arms are through each strike: elbow angle (180 = straight) and shoulder-to-wrist distance as a share of the arm's length, per frame around each
// impact, plus where the blade is (angle in the cut plane). usage: node gextend.js [mode=combo|tap|whirl]
const { open } = require('./lib'); const MODE = process.argv[2] || 'combo';
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&nostart' });
  await p.evaluate(() => { const P = __dbg.player; __dbg.holdWaves(); for (const e of __dbg.enemies.splice(0)) e.remove(); P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.st = 'idle'; });
  await step(20); const rows = []; let prevC = -1, hitT = null;
  for (let i = 0; i < (MODE === 'whirl' ? 160 : 100); i++) { if (MODE === 'combo' || i === 0) await p.evaluate(m => __dbg.press(m === 'whirl' ? 's2' : 'atk'), MODE); await step(1, 1 / 60);
    const r = await p.evaluate(() => { const P = __dbg.player, T = __dbg.THREE, k = P.rig.tk, w = o => new T.Vector3().setFromMatrixPosition(o.matrixWorld);
      const arm = s => { const sh = w(k['upperarm' + s]), el = w(k['arm' + s]), wr = w(k['palm' + s]), a = sh.clone().sub(el), c = wr.clone().sub(el);
        return { ang: Math.acos(Math.max(-1, Math.min(1, a.dot(c) / (a.length() * c.length())))) * 57.3, frac: sh.distanceTo(wr) / (a.length() + c.length()) }; };
      const L = arm('L'), R = arm('R'); return { st: P.st, c: P.combo, at: P.atkT || 0, hit: P.st === 'atk' ? [0.30, 0.28, 0.46][P.combo] : 0, swK: P.swK, L, R, hd: P.hitDone }; });
    rows.push({ i, ...r }); }
  for (let c = 0; c < 3; c++) { const rs = rows.filter(r => r.st === 'atk' && r.c === c); if (!rs.length) continue; const h = rs[0].hit;
    console.log(`\nstrike ${c + 1} (contact at ${h}s): t-contact  elbowL/R°  reachL/R%`);
    for (const r of rs) { const d = r.at - h; if (d < -0.2 || d > 0.2) continue; if (Math.round(d * 60) % 2) continue;
      console.log(`  ${(d >= 0 ? '+' : '') + d.toFixed(2)}  ${r.L.ang.toFixed(0)}/${r.R.ang.toFixed(0)}  ${(r.L.frac * 100).toFixed(0)}/${(r.R.frac * 100).toFixed(0)}${Math.abs(d) < 0.009 ? '  ← contact' : ''}`); } }
  if (MODE === 'whirl') { console.log('whirl: t  elbowL/R°  reachL/R%'); for (const r of rows.filter(r => r.st === 's2' && r.i % 9 === 0)) console.log(`  ${(r.i / 60).toFixed(2)}  ${r.L.ang.toFixed(0)}/${r.R.ang.toFixed(0)}  ${(r.L.frac * 100).toFixed(0)}/${(r.R.frac * 100).toFixed(0)}`); }
  console.log('errors', errs.length); await b.close(); })();
