// 12-23 audit C-4 (hit and hurt): for every weapon kind and every strike of its combo, one enemy 1.6 m in front. Logs where and when the blade first touches him
// (SWP.log, the swept-blade hit), how far that is from the strike's designed impact frame, which way the blade was moving there (hero frame: x = his left, z = ahead)
// and which way the blow shoves the body (e.kb) - the shove should go the way the blade travels. Also how long he is held (hit stop in the body, stagger state).
// (a boss: the first one spawned plays its 3.8 s entrance cinematic, during which the hero cannot strike - its first result is NO CONTACT by design)
// usage: node gcontact.js [outDir for contact photos] [enemy kind=templar] (env Q=extra query, WK=gs,mace,scythe,dual)
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2] && process.argv[2] !== '-' ? process.argv[2] : null, K = process.argv[3] || 'templar';
const PIN = !!process.env.PIN; // PIN=1: hold the enemy at 1.6 m until the first contact (the apostate backs away from the hero, as designed)
const WKS = (process.env.WK || 'gs,mace,scythe,dual').split(','), V = { gs: 0, mace: 5, scythe: 9, dual: 12 };
(async () => { if (O) fs.mkdirSync(O, { recursive: true }); const { b, p, errs, step } = await open({ query: '?fixed' + (process.env.Q || ''), width: 960, height: 720 }); await step(6);
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); __dbg.holdWaves(); const P = __dbg.player; P.maxHp = P.hp = 1e7; for (const e of __dbg.enemies.splice(0)) e.remove(); }); await step(30);
  for (const wk of WKS) {
    await p.evaluate(v => { const U = __dbg.ui, w = { ...U.EQ.weapon, v }; U.EQ.weapon = w; U.recalc(); }, V[wk]); await step(20);
    const n = await p.evaluate(() => __dbg.WPN.kind === 'dual' ? 5 : 3);
    for (let c = 0; c < n; c++) {
      await p.evaluate(K => { const P = __dbg.player; for (const e of __dbg.enemies.splice(0)) e.remove(); P.pos.set(0, 0, 0); P.vel.set(0, 0, 0); P.kb.set(0, 0, 0); P.root.rotation.y = P.aimYaw = 0; P.st = 'idle'; P.combo = 0;
        const e = __dbg.spawnEnemy(K); e.pos.set(0, 0, 1.6); if (e.lift) e.lift.position.y = 0; e.hp = e.maxHp = 1e7; e.st = 'idle'; e.stT = 9; e.cd = 99; window.__E = e; __dbg.SWP.log = []; }, K); await step(8);
      await p.evaluate(c => { __dbg.SWP.log = []; window.__tips = []; __dbg.strike(c); }, c);
      let rec = null, held = 0, st0 = null;
      for (let i = 0; i < 60; i++) { if (PIN) await p.evaluate(() => { if (!__dbg.SWP.log.length) { __E.pos.x = 0; __E.pos.z = 1.6; } }); await step(1);
        const q = await p.evaluate(() => { const S = __dbg.SWP, L = __dbg.SWPL, P = __dbg.player, e = __E, tip = Z => Z && Z.on ? Z.h.clone().addScaledVector(Z.d, Z.pL - 0.3) : null; const t = { R: tip(S), L: tip(L), ry: P.root.rotation.y }; __tips.push(t);
          const lg = S.log.length ? S.log[0] : null; return { lg, st: e.st, fr: e.freeze || 0, kb: [e.kb.x, e.kb.z], n: __tips.length }; });
        if (q.lg && !rec) { rec = await p.evaluate(lg => { const T = __tips, h = lg.hand || 'R', a = T[T.length - 2], c = T[T.length - 1], P = __dbg.player, e = __E;
            const pick = t => t && (t[h] || t.R); const A = pick(a), C = pick(c); if (!A || !C) return { lg, v: null };
            const ry = c.ry, toH = (x, z) => [x * Math.cos(ry) - z * Math.sin(ry), x * Math.sin(ry) + z * Math.cos(ry)], vx = C.x - A.x, vz = C.z - A.z, vh = toH(vx, vz), kh = toH(e.kb.x, e.kb.z);
            const ang = (u, w) => { const l = Math.hypot(...u) * Math.hypot(...w); return l < 1e-6 ? null : Math.round(Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1]) / l))) * 180 / Math.PI); };
            return { lg, v: vh.map(x => +(x * 60).toFixed(1)), kb: kh.map(x => +x.toFixed(2)), ang: ang(vh, kh), ry: +ry.toFixed(2) }; }, q.lg);
          if (O) await p.screenshot({ path: `${O}/${wk}_${c + 1}_contact.png` }); }
        if (rec) { if (q.fr > 0) held++; if (!st0) st0 = q.st; } }
      const r = rec ? `contact ${rec.lg.d >= 0 ? '+' : ''}${rec.lg.d}s from impact, at y ${rec.lg.y} m${rec.lg.hand ? ' hand ' + rec.lg.hand : ''} | blade moving (x,z) ${rec.v ? rec.v.join(',') : '-'} m/s | shove ${rec.kb ? rec.kb.join(',') : '-'} | angle ${rec.ang ?? '-'} deg | body held ${held} frames, state ${st0}` : 'NO CONTACT';
      console.log(K, wk, 'strike', c + 1, r); } }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
