// Enemy weapon FORM, not only contact (12-22, user DM 00:44: "the monsters' sword grips and attack motions are still weird - can't you detect it?").
// R10/R12/R23 measured one number (palm to the nearest point of the weapon). A sword can touch the palm and still be held wrongly. In real play (the
// enemy attacks the hero, 1/60 s steps, everything the game adds on top of the clip) this measures, every frame of idle, walk and each attack:
//   rad   the fist's hole to the handle's LINE (cm): is the handle running through the fist, not only touching it
//   at    where along the weapon the fist is (cm from the handle end; a sword is held between pommel and cross, not on the blade)
//   kn    angle of the handle to the knuckle line (index root - little-finger root), deg: a real fist closes round the handle along that line (0-40);
//         90 = the handle runs out through the back of the hand / along the fingers, 180 = reverse grip
//   fa    angle of the weapon to the forearm (elbow to wrist), deg: 0 = the sword is a straight extension of the arm, 150-170 = laid back over the
//         shoulder (a cocked wind-up), > 172 = pointing straight back along the arm
//   l2    two-handed weapons: the other fist's hole to the handle line (cm) and whether it is on the handle
//   at the damage frame: miss = the hero's body line to the weapon (m; > 0.6 = the blow lands with the weapon nowhere near him), app = how much
//         nearer the weapon came over the last 4 frames (m; < 0 = it is already going away), tv = the tip's speed towards him (info), blade direction
//   rad/at need finger bones: the Meshy kinds (warden, bellringer, flagellant, digger) have the weapon fused into the body mesh, so they are not measured
//   edge  over the 6 fastest frames of the swing: how much of the head's sideways motion goes along the blade's width (1 = edge leads, 0 = the flat leads)
// FAIL lines say which rule broke. usage: node gwpnform.js [kinds] [query]   env OUT=file.json  SHOTS=dir (a game-camera picture at the damage frame)
const { open } = require('./lib'); const fs = require('fs'), path = require('path'); const [, , KS, XQ] = process.argv;
const KINDS = (KS || 'templar,knight,exec,boss,warden,bellringer,flagellant,digger').split(',');
// which hand carries what: two = the other hand belongs on the handle too; edge = judge edge vs flat (blades only)
const SPEC = { templar: { edge: 1 }, knight: { edge: 1 }, exec: { edge: 1 }, boss: { edge: 1 }, warden: { edge: 1 }, bellringer: {}, flagellant: {}, digger: { two: 1 } };
(async () => { const { b, p, errs, step } = await open({ query: '?fixed' + (XQ || ''), width: 640, height: 480 }); await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(fs.readFileSync(path.join(__dirname, 'wpnmeas_page.js'), 'utf8'));
  if (process.env.NOAMP) await p.evaluate(() => { window.__NOAMP = 1; });   // test only: the attack push (atkAmp) held off
  const ALL = {}; let fails = 0;
  for (const k of KINDS) {
    const info = await p.evaluate(k => { for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const MBK = { exec: 'knight', gwarden: 'warden', gflag: 'flagellant', ghoulking: 'ghoul' }; const e = MBK[k] ? __dbg.spawnEnemy(MBK[k], k) : __dbg.spawnEnemy(k);
      e.pos.set(0, 0, 2.6); e.root.rotation.y = Math.PI; e.hp = e.maxHp = 1e9; e.set('chase'); e.lift.position.y = 0; e.cd = 99; window.__E = e; __dbg.player.pos.set(0, 0, 0.6); return { atks: (e.T.atks || []).map(a => a.n), s: e.sc0 }; }, k);
    for (let i = 0; i < 40; i++) { await step(1, 1 / 60); await p.evaluate(() => { __E.pos.set(0, 0, 2.6); __E.cd = 99; }); }
    await p.evaluate(() => { window.__S = __setup(__E); });
    const R = ALL[k] = {}; const sum = (rows) => { const g = key => rows.map(x => x[key]).filter(x => x !== undefined && x !== null); const mm = key => { const v = g(key); return v.length ? [Math.min(...v), Math.max(...v)] : null; }; return { rad: mm('rad'), at: mm('at'), kn: mm('kn'), fa: mm('fa'), l2: mm('l2'), l2at: mm('l2at'), dLR: mm('dLR'), L: rows[0] && rows[0].L }; };
    // idle and walk: 1 s each
    for (const [ph, setup] of [['idle', () => p.evaluate(() => { __E.pos.set(0, 0, 2.6); __E.cd = 99; __dbg.player.pos.set(0, 0, 0.6); })], ['walk', () => p.evaluate(() => { __E.pos.set(0, 0, 2.6); __E.root.rotation.y = Math.PI; __dbg.player.pos.set(0, 0, -5); })]]) {
      const rows = []; for (let i = 0; i < 60; i++) { await setup(); await step(1, 1 / 60); if (i % 3 === 0) { const m = await p.evaluate(() => __meas(__E, __S)); if (m) rows.push(m); } } R[ph] = { ...sum(rows), clip: await p.evaluate(() => __E.curName) }; }
    for (const a of info.atks) {
      await p.evaluate(a => { const e = __E; e._atks0 = e._atks0 || e.T.atks.slice(); const m = e._atks0.find(x => x.n === a); e.T.atks = e._atks0.map(() => m); if (e.mb && e.mb.heavyP) e.mb = Object.assign({}, e.mb, { heavyP: 0 }); __dbg.player.pos.set(0, 0, 0.6); e.pos.set(0, 0, 2.6); e.set('chase'); e.cd = 0; }, a);
      const rows = []; let hitRow = null, prev = null, started = false;
      for (let i = 0; i < 420; i++) { const hp0 = await p.evaluate(() => { __dbg.player.hp = 1e9; if (window.__NOAMP) { __E.ampW = 0; __E.ampT = -9; } return __dbg.player.hp; }); await step(1, 1 / 60);
        const s = await p.evaluate(a => { const e = __E, A = e.ak; const on = e.st === 'atk' && A && e.curName === a; const m = on ? __meas(e, __S) : null; if (m) { m.ct = +e.cur.time.toFixed(3); m.u = +(e.cur.time / (A.hc || A.hit)).toFixed(3); m.hd = !!e.hd; m.dmg = __dbg.player.hp < 1e9; } return { on, st: e.st, m }; }, a);
        if (process.env.TRACE && !s.on && i % 30 === 0) console.log(k, a, 'waiting', i, await p.evaluate(() => JSON.stringify([__E.st, __E.curName, __E.cd, __E.ak && __E.ak.n, __E.pos.toArray().map(x => +x.toFixed(2)), __dbg.player.pos.toArray().map(x => +x.toFixed(2))]))); if (!started && !s.on && s.st === 'atk') await p.evaluate(() => { const e = __E; e.set('chase'); e.cd = 0; e.pos.set(0, 0, 2.6); __dbg.player.pos.set(0, 0, 0.6); });   /* the boss may roll his whirl instead (random): start again */
        if (s.on) started = true; if (started && !s.on) break; if (!s.m) continue; const m = s.m;
        if (prev) { const v = [0, 1, 2].map(j => (m.tip[j] - prev.tip[j]) * 60), A = m.A, va = v[0] * A[0] + v[1] * A[1] + v[2] * A[2], vp = v.map((x, j) => x - va * A[j]), vpl = Math.hypot(...vp), E = m.E;
          m.v = +Math.hypot(...v).toFixed(2); m.edge = vpl > 1e-3 ? +Math.abs((vp[0] * E[0] + vp[1] * E[1] + vp[2] * E[2]) / vpl).toFixed(2) : null;
          const Pl = await p.evaluate(() => __dbg.player.pos.toArray()), to = [Pl[0] - m.tip[0], 0, Pl[2] - m.tip[2]], tl = Math.hypot(...to) || 1; m.tv = +((v[0] * to[0] + v[2] * to[2]) / tl).toFixed(2); m.vy = +v[1].toFixed(2); }
        rows.push(m); prev = m; if (m.hd && !hitRow) { hitRow = m; const r4 = rows[Math.max(0, rows.length - 5)]; m.app = +(r4.miss - m.miss).toFixed(2); } if (process.env.TRACE) console.log(k, a, 'ct', m.ct, 'u', m.u, 'hd', m.hd, 'dir', m.dir.join(','), 'miss', m.miss, 'v', m.v, 'fa', m.fa, 'gcA', await p.evaluate(() => +(__E.gcA || 0).toFixed(2)), 'l2', m.l2, 'thW', await p.evaluate(() => +(__E.thW || 0).toFixed(2))); }
      if (!hitRow) { console.log(k, a, 'no damage frame seen'); continue; }
      const sw = rows.filter(x => x.v !== undefined && x.u <= 1.05).sort((x, y) => y.v - x.v).slice(0, 6), edge = sw.length ? +(sw.reduce((s, x) => s + (x.edge || 0), 0) / sw.length).toFixed(2) : null, vpk = sw[0];
      const l2w = rows.filter(x => x.u >= 0.5 && x.u <= 1.0 && x.l2 !== undefined).map(x => x.l2); R[a] = { ...sum(rows), l2h: l2w.length ? Math.max(...l2w) : null, edge, peakU: vpk && vpk.u, peakV: vpk && vpk.v, hit: { u: hitRow.u, miss: hitRow.miss, app: hitRow.app, tv: hitRow.tv, vy: hitRow.vy, v: hitRow.v, dir: hitRow.dir, rad: hitRow.rad, kn: hitRow.kn, fa: hitRow.fa, l2: hitRow.l2 } };
      if (process.env.SHOTS) { /* picture is taken in gwpnlook.js */ }
      await p.evaluate(() => { __E.cd = 99; }); for (let i = 0; i < 90; i++) { await step(1, 1 / 60); if (await p.evaluate(() => __E.st) !== 'atk') break; } }
    await p.evaluate(() => { if (__E._atks0) __E.T.atks = __E._atks0; });
    // rules
    const Sx = SPEC[k] || {}, F = [];
    for (const [ph, r] of Object.entries(R)) { if (!r) continue; const H = r.hit || {};
      if (r.rad && r.rad[1] > 3.5) F.push(`${ph}: fist off the handle line ${r.rad[1]} cm`);
      if (r.kn && (r.kn[1] > 50)) F.push(`${ph}: handle across the fist (knuckle angle up to ${r.kn[1]} deg)`);
      if (r.fa && r.fa[1] > 172) F.push(`${ph}: weapon points straight back along the forearm (${r.fa[1]} deg)`);   // a sword laid back over the shoulder in a wind-up reaches 150-170
      if (Sx.two && r.hit && r.l2 && r.l2h > 10) F.push(`${ph}: second hand off the handle in the swing (up to ${r.l2h} cm from the wind-up to the blow)`);   /* idle/walk: the digger trails the spade in one hand (as drawn) */
      if (r.hit) { if (H.miss > 0.6) F.push(`${ph}: damage while the weapon is ${H.miss} m from the hero`); if (H.miss > 0.3 && H.app < -0.05) F.push(`${ph}: damage while the weapon is off the hero (${H.miss} m) and moving away from him (${H.app} m in the last 4 frames)`);   /* tv (tip speed towards him) is info only: a long blade's tip is already past him when the edge reaches him */
        if (Sx.edge && r.edge !== null && r.edge < 0.5) F.push(`${ph}: the flat leads the swing (edge ${r.edge})`); } }
    fails += F.length; console.log('\n==', k, JSON.stringify(R)); for (const f of F) console.log('FAIL', k, f); if (!F.length) console.log('PASS', k); }
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(ALL, null, 1));
  console.log('\nfails', fails, 'errors', errs.length, errs.slice(0, 3).join(' / ')); await b.close(); })();
