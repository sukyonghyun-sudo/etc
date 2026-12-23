// 12-23 (DM 09:12 "팔을 쫙뻗어서"): dual-blade elbow angle and shoulder-to-palm reach at each strike's impact (and the max over the strike), both arms.  usage: node gdualelbow.js [query]  e.g. '&dualarmold' for the old pose
const { open } = require('./lib'); const XQ = process.argv[2] || '';
(async () => { const { b, p, step } = await open({ query: '?fixed' + XQ, width: 320, height: 240 }); await step(6);
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); __dbg.holdWaves(); const P = __dbg.player; P.maxHp = P.hp = 1e7; for (const e of __dbg.enemies.splice(0)) e.remove(); const U = __dbg.ui; U.EQ.weapon = { ...U.EQ.weapon, v: 12 }; U.recalc(); }); await step(20);
  for (let c = 0; c < 5; c++) { await p.evaluate(c => { const P = __dbg.player; P.pos.set(0, 0, 0); P.st = 'idle'; P.combo = 0; __dbg.strike(c); }, c);
    const rows = []; for (let i = 0; i < 24; i++) { await step(1); rows.push(await p.evaluate(() => { const P = __dbg.player, T = __dbg.THREE, t = P.rig.tk, A = __dbg.WPN && P.ak ? P.ak : null, g = o => new T.Vector3().setFromMatrixPosition(o.matrixWorld);
      const el = (u, f, h) => { const s = g(u), e = g(f), w = g(h); return Math.round(s.clone().sub(e).angleTo(w.clone().sub(e)) * 57.3); }; const ext = (u, h) => g(u).distanceTo(g(h));
      return { at: +(P.atkT || 0).toFixed(2), hit: A ? A.hit : null, R: el(t.upperarmR, t.armR, t.armR.children[0]), L: el(t.upperarmL, t.armL, t.armL.children[0]), dR: +ext(t.upperarmR, t.palmR).toFixed(2), dL: +ext(t.upperarmL, t.palmL).toFixed(2), h: P.ak && P.ak.hand }; })); }
    const H = await p.evaluate(c => __dbg.ATK[c].hit, c), hr = rows.reduce((x, r) => (Math.abs(r.at - H) < Math.abs(x.at - H) ? r : x), rows[0]);
    console.log('strike', c + 1, 'hand', hr.h, 'at hit', hr.at, 'elbow R', hr.R, 'L', hr.L, 'shoulder-palm R', hr.dR, 'L', hr.dL, '| max elbow R over strike', Math.max(...rows.map(r => r.R)), 'L', Math.max(...rows.map(r => r.L))); }
  await b.close(); })();
