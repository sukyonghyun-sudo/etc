// Enemy attack anatomy (12-13 user DMs 23:57 "enemy attacks are limp, no punch" / 00:38): one enemy 1.6 m in front of the hero does each of its attacks;
// every frame every bone's world position. The striking bone = the fastest one at the impact frame. Prints per attack: impact time, peak speed of the striker (m/s)
// and when it peaks against the impact (ms, + = after), wind-up (how high above its impact height the striker rose, m), hold (longest stretch before the strike
// where it moves under a quarter of its peak speed, s), the last 0.15 s travel (m), lunge (body moved, m), reach (striker to hero at impact, m), damage dealt.
// usage: node gatk.js [kinds=all] [query]
const { open } = require('./lib'); const [, , K0, XQ] = process.argv;
const KINDS = K0 && K0 !== 'all' ? K0.split(',') : ['ghoul', 'templar', 'knight', 'bellringer', 'warden', 'eater', 'bloat', 'flagellant', 'choir', 'digger', 'hanged'];
(async () => { const { b, p, errs, step } = await open({ query: '?fixed' + (XQ || ''), width: 400, height: 300 }); await step(6);
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); __dbg.holdWaves(); const P = __dbg.player; P.maxHp = P.hp = 1e7; for (const e of __dbg.enemies.splice(0)) e.remove(); }); await step(30);
  for (const K of KINDS) { const n = await p.evaluate(K => { for (const e of __dbg.enemies.splice(0)) e.remove(); const e = __dbg.spawnEnemy(K); e.pos.set(0, 0, 1.6); e.hp = e.maxHp = 1e7; e.cd = 99; return e.T.atks.length; }, K); await step(75);
    for (let i = 0; i < n; i++) {
      const A = await p.evaluate(([i]) => { const P = __dbg.player, e = __dbg.enemies[0]; P.pos.set(0, 0, 0); P.vel.set(0, 0, 0); P.kb.set(0, 0, 0); P.st = 'idle'; P.iframe = 0; e.pos.set(0, 0, 1.6); e.vel.set(0, 0, 0); e.kb.set(0, 0, 0); e.root.rotation.y = Math.PI; e.cd = 99;
        e.ak = { ...e.T.atks[i] }; e.hd = false; e.lg = false; e.set('atk'); e.play(e.ak.n, false, 0.1, e.ak.sp); window._hp0 = P.hp; return e.ak; }, [i]);
      const N = Math.ceil((A.end / A.sp + 0.2) * 30), fr = [];
      for (let f = 0; f < N; f++) { await step(1); fr.push(await p.evaluate(() => { const e = __dbg.enemies[0], T = __dbg.THREE, v = new T.Vector3(), o = { t: e.stT, st: e.st, root: [e.pos.x, e.pos.z], b: {} }; e.model.updateMatrixWorld(true);
        e.model.traverse(q => { if (q.isBone && !/root|hips|pelvis|spine|chest|neck|head|clav|shoulder|leg|thigh|knee|calf|foot|toe|ankle|upleg|end$|_end_|finger|thumb|index|middle|ring|pinky|point|jaw/i.test(q.name)) { v.setFromMatrixPosition(q.matrixWorld); o.b[q.name] = [v.x, v.y, v.z]; } }); return o; })); if (fr[fr.length - 1].st !== 'atk' && f > 3) break; }
      const dmg = await p.evaluate(() => Math.round(window._hp0 - __dbg.player.hp));
      const th = A.hit / A.sp, h = fr.findIndex(q => q.t >= th); const names = Object.keys(fr[0].b), dt = 1 / 30;
      const spd = nm => fr.map((q, j) => j ? Math.hypot(...q.b[nm].map((x, k) => x - fr[j - 1].b[nm][k])) / dt : 0);
      let best = null, bs = -1; for (const nm of names) { const s = spd(nm); const m = Math.max(...s.slice(Math.max(1, h - 4), h + 2)); if (m > bs) { bs = m; best = nm; } }
      const s = spd(best), pk = s.indexOf(Math.max(...s.slice(Math.max(1, h - 6), h + 3))), y = fr.map(q => q.b[best][1]), yh = y[h];
      let hold = 0, run = 0; for (let j = Math.max(1, pk - 24); j < pk; j++) { if (s[j] < 0.25 * s[pk]) { run++; hold = Math.max(hold, run); } else run = 0; }
      const tr = Math.hypot(...fr[h].b[best].map((x, k) => x - fr[Math.max(0, h - 5)].b[best][k])), L = Math.hypot(fr[h].root[0] - fr[0].root[0], fr[h].root[1] - fr[0].root[1]);
      const reach = Math.hypot(fr[h].b[best][0], fr[h].b[best][2]), pull = Math.max(...fr.slice(0, h + 1).map(q => Math.hypot(...q.b[best].map((x, k) => x - fr[h].b[best][k]))));   // pull: farthest the striker was from its impact point before the impact
      console.log(`${K} ${A.n}${A.heavy ? '(heavy)' : ''}${A.bash ? '(bash)' : ''} | hit ${th.toFixed(2)}s end ${(A.end / A.sp).toFixed(2)}s | striker ${best.replace(/^mixamorig:?/, '').slice(0, 18)} peak ${s[pk].toFixed(1)} m/s at ${Math.round((pk - h) * 33)} ms | windup +${(Math.max(...y.slice(0, h + 1)) - yh).toFixed(2)} m pull ${pull.toFixed(2)} m | hold ${(hold * dt).toFixed(2)} s | last0.15s ${tr.toFixed(2)} m | lunge ${L.toFixed(2)} m | reach ${reach.toFixed(2)} m | dmg ${dmg}`); } }
  console.log('errors', errs.length, errs.slice(0, 2)); await b.close(); })();
