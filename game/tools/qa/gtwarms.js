/* R70 two-handed weapons (greatsword, mace, scythe): in every strike the leading arm is straight at the impact, both hands stay in front of the shoulder line and no hand, foot or chest jumps in a frame (the fists on the handle: R67). Also the heavy stagger. (user 12-23 '팔을 쭉 뻗어라', '팔이 뒤쪽으로 감기는액션 없게해')
   V=0,5,9 node game/tools/qa/gtwarms.js [query] */
const { open } = require('./lib');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq&nostart' + (process.argv[2] || ''), width: 360, height: 360 }); let bad = 0;
  await p.evaluate(() => { const u = __dbg.ui; __dbg.holdWaves(); for (let i = 0; i < 40 && !u.INV.find(i => i && i.base === 'weapon'); i++) u.give(4); });
  for (const V of (process.env.V || '0,5,9').split(',').map(Number)) { const r = await p.evaluate(V => { const T = __dbg.THREE, P = __dbg.player, u = __dbg.ui, W = __dbg.WPN, g = b => new T.Vector3().setFromMatrixPosition(b.matrixWorld), S = {};
      for (const e of __dbg.enemies.splice(0)) e.remove(); u.EQ.weapon = { ...u.INV.find(i => i && i.base === 'weapon'), v: V }; u.recalc(); P.maxHp = P.hp = 1e7; P.pos.set(0, 0, 0); P.vel.set(0, 0, 0); P.st = 'idle'; P.combo = 0; P.root.rotation.y = P.aimYaw = 0; __step(90, 1 / 60); const t = P.rig.tk; let pL = null, hist = [];
      const ang = (ua, fa) => { const A = g(ua), E = g(fa), H = g(fa.children[0]); return E.clone().sub(A).negate().angleTo(H.sub(E)) * 57.3; };
      for (let i = 0; i < 300; i++) { if (i < 130 && i % 3 === 0) __dbg.press('atk'); if (i === 225) { P.iframe = 0; __dbg.hurt(5e5, P.pos.clone().add(new T.Vector3(0.4, 0, 1))); } __step(1, 1 / 60); P.root.updateMatrixWorld(true); const c = P.combo, k = P.st === 'atk' ? 's' + (c + 1) : P.st, o = S[k] || (S[k] = { n: 0, behind: 0, hit: null }); o.n++;
        const sL = g(t.upperarmL), sR = g(t.upperarmR), l = sL.clone().sub(sR).setY(0).normalize(), f = l.clone().cross(new T.Vector3(0, 1, 0)); f.y = 0; for (const [s, h] of [[sL, t.palmL], [sR, t.palmR]]) if (g(h).sub(s).dot(f) < -0.03) o.behind++;
        if (P.st === 'atk' && !o.hit && P.atkT >= __dbg.ATK[c].hit) o.hit = [ang(t.upperarmR, t.armR), ang(t.upperarmL, t.armL)];
        const inv = P.root.matrixWorld.clone().invert(), cur = [t.palmR, t.palmL, P.rig.chest, t.footL, t.footR].map(b => g(b).applyMatrix4(inv)); if (pL) hist.push([...cur.map((v, j) => v.distanceTo(pL[j]) * 60), k]); pL = cur; }
      const pops = []; for (let i = 1; i < hist.length - 1; i++) for (const h of [0, 1, 2, 3, 4]) if (hist[i][h] > [10, 10, 7, 14, 14][h] && hist[i][h] > 1.8 * hist[i - 1][h] && hist[i][h] > 1.8 * hist[i + 1][h]) pops.push(['hand R', 'hand L', 'chest', 'foot L', 'foot R'][h] + ' ' + hist[i][h].toFixed(0) + ' ' + hist[i][5]);
      return { kind: W.kind, S, pops }; }, V);
    for (const [k, o] of Object.entries(r.S)) { const f = o.behind > 0 && k !== 'idle' || o.hit && (Math.max(o.hit[0], o.hit[1]) < 160 || o.hit[0] < 140); if (f) bad++; console.log(r.kind.padEnd(7), k.padEnd(5), 'n', String(o.n).padStart(3), ' behind', o.behind, o.hit ? ` elbows at the hit R ${o.hit[0].toFixed(0)} L ${o.hit[1].toFixed(0)}` : '', f ? ' <-- FAIL' : ''); }
    console.log(r.kind, 'one-frame jumps', r.pops.length, r.pops.join(', ')); if (r.pops.length) bad++; }
  console.log(bad || errs.length ? 'FAIL' : 'PASS', 'errors', errs.length); await b.close(); })();
