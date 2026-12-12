// When each basic strike's blow lands against where the blade is (12-12, audit "second basic strike registers late"): a ghoul 1.6 m ahead (and one 1.6 m to the
// side the swing comes from), the combo pressed through; per strike: time of the damage, time the blade tip passes closest to the target, and the tip's distance then.
// usage: node gstrike.js
const { open } = require('./lib');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: 960, height: 600 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  for (const [tag, ex, ez] of [['ahead', 0, -1.6], ['left', -1.2, -1.1], ['right', 1.2, -1.1]]) {
    await p.evaluate(([ex, ez]) => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const P = __dbg.player; P.set('idle'); P.pos.set(0, 0, 0); P.root.rotation.y = Math.PI; P.aimYaw = Math.PI; P.combo = 0;
      const e = __dbg.spawnEnemy('ghoul'); e.pos.set(ex, 0, ez); e.lift.position.y = 0; e.hp = e.maxHp = 1e6; e.set('chase'); e.cd = 99; e.spd = 0; e.T = { ...e.T, poise: 1e9 }; }, [ex, ez]);
    await step(40); const out = []; let last = null, hp0 = await p.evaluate(() => __dbg.enemies[0].hp), seg = null;
    for (let f = 0; f < 110; f++) { if (f % 9 === 0 && f < 60) await p.evaluate(() => __dbg.press('atk'));   // pressed again inside each strike: the chain buffers it
      await step(1); const r = await p.evaluate(() => { const P = __dbg.player, e = __dbg.enemies[0], t = __dbg.tip, c = e.pos.clone(); return { st: P.st, at: P.atkT, combo: P.combo, hp: e.hp, d: t ? Math.hypot(t.x - c.x, t.z - c.z) : 9, ty: t ? t.y : 0 }; });
      if (r.st === 'atk' && (seg === null || r.at < seg.lastAt)) { if (seg) out.push(seg); seg = { n: out.length + 1, t0: f, hit: null, best: { d: 9, f } }; }
      if (!seg) continue; seg.lastAt = r.at; if (r.st === 'atk' && r.d < seg.best.d && r.ty < 2.2) seg.best = { d: r.d, f }; if (seg.hit === null && r.hp < hp0) seg.hit = f; hp0 = r.hp; }
    if (seg) out.push(seg);
    console.log(tag.padEnd(6), out.map(g => 'strike ' + g.n + ': blow ' + (g.hit === null ? 'missed' : ((g.hit - g.t0) / 30).toFixed(2) + ' s') + ', tip closest ' + ((g.best.f - g.t0) / 30).toFixed(2) + ' s (' + g.best.d.toFixed(2) + ' m)').join(' | ')); }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
