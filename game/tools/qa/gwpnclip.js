// The attack clips alone (no game warp, no push), every 1/30 s: where the weapon's head is in the attacker's own frame (forward, right, up, m) and
// how far the weapon is from a hero standing at 0.6 x reach in front (chest line 0.3-1.7 m). The clip's real impact is where that distance is least
// while the head moves down/forward; the game's damage frame shows clip time hc (or hit). usage: node gwpnclip.js [kinds] [query]
const { open } = require('./lib'); const fs = require('fs'), path = require('path'); const [, , KS, XQ] = process.argv;
const KINDS = (KS || 'templar,knight,boss,warden,bellringer,flagellant,digger').split(',');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed' + (XQ || ''), width: 400, height: 300 }); await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await step(10);
  await p.evaluate(fs.readFileSync(path.join(__dirname, 'wpnmeas_page.js'), 'utf8'));
  for (const k of KINDS) { const out = await p.evaluate(k => { for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const e = __dbg.spawnEnemy(k); e.pos.set(0, 0, 0); e.root.rotation.y = 0; e.st = 'gal'; e.lift.position.y = 0; const S = __setup(e), T = __dbg.THREE, rows = [];
      for (const A of e.T.atks || []) { const c = e.clip(A.n); if (!c) continue; const D = Math.min(c.duration, A.end + 0.1), Pz = 0.6 * e.T.reach; let line = `${A.n} hit ${A.hit} hc ${A.hc || '-'} end ${A.end}\n`;
        for (let t = 0; t <= D + 1e-6; t += 1 / 60) { __clipAt(e, A.n, t); e.lift.position.y = 0; e.applyFix && e.applyFix(0.016); if (e.nm === 'warden') e.shieldHold(); e.root.updateMatrixWorld(true);
          __dbg.player.pos.set(0, 0, Pz); const m = __meas(e, S); if (!m) continue; const tip = m.tip; let best = 1e9; const P0 = new T.Vector3(...m.P0), TP = new T.Vector3(...tip); for (let s = 0; s <= 1.0001; s += 0.05) { const q = P0.clone().lerp(TP, s), y = Math.max(0.3, Math.min(1.7, q.y)); best = Math.min(best, Math.hypot(q.x, q.y - y, q.z - Pz)); }
          const mark = Math.abs(t - (A.hc || A.hit)) < 1 / 60 ? ' <= damage' : Math.abs(t - A.hit) < 1 / 60 ? ' <= hit' : ''; line += `  t ${t.toFixed(2)} tip f ${tip[2].toFixed(2)} r ${(-tip[0]).toFixed(2)} u ${tip[1].toFixed(2)} dir ${m.dir.join(',')} miss ${best.toFixed(2)}${mark}\n`; }
        { const R = line.split('\n').slice(1).filter(x => x).map(x => { const m = x.match(/t (\S+) tip f (\S+) r (\S+) u (\S+) dir \S+ miss (\S+)/); return m ? { t: +m[1], f: +m[2], r: +m[3], u: +m[4], miss: +m[5] } : null; }).filter(x => x);
          const W = R.filter(x => x.t >= A.hit - 0.3 && x.t <= A.hit + 0.35), mn = Math.min(...W.map(x => x.miss)), imp = W.find(x => x.miss <= mn + 0.08), at = R.find(x => Math.abs(x.t - (A.hc || A.hit)) < 1 / 50) || {};
          line += `  SUMMARY ${A.n}: damage at clip ${(A.hc || A.hit)} miss ${at.miss} | weapon nearest the hero within hit -0.3..+0.35 s: ${mn.toFixed(2)} m, first reached at clip ${imp ? imp.t.toFixed(2) : '-'} (suggested hc)\n`; }
        rows.push(line); } __dbg.player.pos.set(0, 0, -30); return rows.join(''); }, k); console.log('==', k + '\n' + out); }
  console.log('errors', errs.length); await b.close(); })();
