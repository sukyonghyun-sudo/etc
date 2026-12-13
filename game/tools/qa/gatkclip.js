// Every enemy melee attack clip by itself (no game code): where the striking hand is fastest and where that cut ends, against the attack's hit time.
// A hit time later than the cut end makes the warp push a slowing stretch at full speed (K9, ghoul attack_1 12-13 09:01) -> give the attack an hc.
// usage: node gatkclip.js [kinds]
const { open } = require('./lib'); const [, , K0] = process.argv;
(async () => { const { b, p, step } = await open({ query: '?fixed', width: 300, height: 200 }); await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await step(5);
  const out = await p.evaluate(K0 => { const T3 = __dbg.THREE; __dbg.holdWaves(); const R = []; const kinds = K0 ? K0.split(',') : ['templar', 'ghoul', 'apostate', 'knight', 'bellringer', 'warden', 'eater', 'bloat', 'flagellant', 'choir', 'digger', 'hanged', 'boss'];
    for (const k of kinds) { for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const e = __dbg.spawnEnemy(k); e.pos.set(0, 0, 3);
      const pick = re => { let f = null; e.model.traverse(o => { if (!f && o.isBone && re.test(o.name)) f = o; }); return f; };
      const J = [pick(/(hand.?r|righthand|r_wrist|wrist.?r)(_\d+)?$/i), pick(/(hand.?l|lefthand|l_wrist|wrist.?l)(_\d+)?$/i)].filter(Boolean); const sc = e.model.getWorldScale(new T3.Vector3()).x;
      for (const A of e.T.atks || []) { const c = e.clip(A.n); if (!c) { R.push(`${k} ${A.n} no clip`); continue; } e.mx.stopAllAction(); const a = e.mx.clipAction(c); a.reset(); a.play(); a.setEffectiveWeight(1); a.timeScale = 0;
        const dt = 1 / 240, inv = new T3.Matrix4(); let last = null; const v = [];
        for (let t = 0; t < c.duration; t += dt) { a.time = t; e.mx.update(0); e.model.updateMatrixWorld(true); inv.copy(e.model.matrixWorld).invert(); const P = J.map(j => new T3.Vector3().setFromMatrixPosition(j.matrixWorld).applyMatrix4(inv));
          if (last) v.push([t, Math.max(...P.map((q, i) => q.distanceTo(last[i]) / dt)) * sc]); last = P; }
        const H = A.hc || A.hit, win = v.filter(x => x[0] > H - 0.35 && x[0] < H + 0.1); let pk = win[0]; for (const x of win) if (x[1] > pk[1]) pk = x;
        let end = pk[0]; for (const x of v) if (x[0] > pk[0]) { if (x[1] < pk[1] * 0.5) { end = x[0]; break; } }
        const vh = (v.find(x => x[0] >= H) || [0, 0])[1];
        R.push(`${k.padEnd(10)} ${A.n.padEnd(8)} hit ${A.hit.toFixed(3)}${A.hc ? ' hc ' + A.hc : ''} | peak ${pk[1].toFixed(1)} m/s at ${pk[0].toFixed(3)} | cut ends ${end.toFixed(3)} | speed at hit ${vh.toFixed(1)} (${(vh / pk[1] * 100).toFixed(0)} %) ${H > end + 0.02 ? '<- LATE' : ''}`); } }
    return R; }, K0 || '');
  for (const r of out) console.log(r); await b.close(); })();
