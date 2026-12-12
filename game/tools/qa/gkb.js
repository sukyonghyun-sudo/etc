// (12-13: counts only while the body is hit/down/idle: once it chases or attacks again its own walking is not the shove)
// Knock-back distance (12-12 user DM 22:23 "monsters hit fly back a lot"): for each weapon kind and each strike of the combo, one enemy 1.6 m in front,
// the strike, then how far he slid (metres) in the next 1.5 s, and the damage tier. usage: node gkb.js [kind=templar] [extra query]
const { open } = require('./lib'); const [, , K0, XQ] = process.argv; const K = K0 || 'templar';
(async () => { const { b, p, errs, step } = await open({ query: '?fixed' + (XQ || ''), width: 800, height: 600 }); await step(6);
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); __dbg.holdWaves(); const P = __dbg.player; P.maxHp = P.hp = 1e7; for (const e of __dbg.enemies.splice(0)) e.remove(); }); await step(30);
  const out = [];
  for (const [wk, v] of [['gs', 0], ['mace', 5], ['scythe', 9]]) {
    await p.evaluate(v => { const U = __dbg.ui, w = { ...U.EQ.weapon, v }; U.EQ.weapon = w; U.recalc(); }, v); await step(20);
    for (const c of [0, 1, 2]) { for (let r = 0; r < 3; r++) {
      await p.evaluate(K => { const P = __dbg.player; for (const e of __dbg.enemies.splice(0)) e.remove(); P.pos.set(0, 0, 0); P.vel.set(0, 0, 0); P.kb.set(0, 0, 0); P.root.rotation.y = P.aimYaw = 0; P.st = 'idle'; P.combo = 0;
        const e = __dbg.spawnEnemy(K); e.pos.set(0, 0, 1.6); e.hp = e.maxHp = 1e7; e.st = 'idle'; e.stT = 9; }, K); await step(+(process.env.SETTLE || 8));
      const s = await p.evaluate(() => { const e = __dbg.enemies[0]; return [e.pos.x, e.pos.z, __dbg.WPN.kind]; });
      await p.evaluate(c => __dbg.strike(c), c); let mx = 0, tier = -1;
      for (let i = 0; i < 45; i++) { await step(2); const q = await p.evaluate(() => { const e = __dbg.enemies[0]; return [e.pos.x, e.pos.z, e.react ?? -1, e.st]; }); if (q[2] >= 0 && (q[3] === 'chase' || q[3] === 'atk')) break; mx = Math.max(mx, Math.hypot(q[0] - s[0], q[1] - s[1])); tier = Math.max(tier, q[2]); }
      out.push({ wk: s[2], c, r, slid: +mx.toFixed(2), tier }); } } }
  const g = {}; for (const o of out) { const k = o.wk + ' 타' + (o.c + 1); (g[k] = g[k] || []).push(o.slid + '(t' + o.tier + ')'); }
  for (const k in g) console.log(K, k, g[k].join(' ')); console.log('errors', errs.length, errs.slice(0, 2)); await b.close(); })();
