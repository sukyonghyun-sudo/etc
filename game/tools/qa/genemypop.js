// One-frame pops in every enemy's body (12-13, K8 same-kind audit: master doc 2.2 "no pops" for every animated body, not only the hero). Each kind is set
// 2.5 m from an unkillable hero and left to fight for SEC seconds at a fixed 1/60 s; every frame the right hand, the left hand, the hips and the weapon joint
// (where there is one) are taken in the enemy's own frame (its travel and turning left out). A pop is a frame over 8 m/s and 1.8 times both neighbours.
// usage: node genemypop.js [outJson] [query]   env KINDS=templar,knight SEC=8
const { open } = require('./lib'); const fs = require('fs'); const [, , OUT, XQ] = process.argv;
const ALL = ['templar', 'ghoul', 'apostate', 'knight', 'boss', 'bellringer', 'warden', 'eater', 'bloat', 'flagellant', 'choir', 'digger', 'hanged', 'ghoulking', 'abbot', 'exec'];
const KINDS = process.env.KINDS ? process.env.KINDS.split(',') : ALL, SEC = +(process.env.SEC || 8);
(async () => { const { b, p, errs, step } = await open({ query: '?fixed' + (XQ || ''), width: 400, height: 300 }); await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await step(10);
  await p.evaluate(() => { __dbg.holdWaves(); const P = __dbg.player; P.maxHp = P.hp = 1e9; P.pos.set(0, 0, 0); });
  const res = {};
  for (const k of KINDS) {
    res[k] = await p.evaluate(([k, N]) => { const T = __dbg.THREE, P = __dbg.player; for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; P.pos.set(0, 0, 0); P.hp = P.maxHp;
      let e; try { e = __dbg.spawnEnemy(k); } catch (x) { return { err: String(x) }; } if (!e) return { err: 'no spawn' }; e.pos.set(0, 0, 2.5);
      const pick = re => { let f = null; e.model.traverse(o => { if (!f && o.isBone && re.test(o.name)) f = o; }); return f; };
      const J = { R: pick(/(hand.?r|righthand|r_wrist|wrist.?r)(_\d+)?$/i), L: pick(/(hand.?l|lefthand|l_wrist|wrist.?l)(_\d+)?$/i), H: pick(/^(hips|pelvis|root_?hips|mixamorig.?hips|coreik)/i) };
      { let w = null; e.model.traverse(o => { if (!w && /joint|weapon|sword|blade/i.test(o.name) && !o.isBone) w = o; }); if (!w) e.model.traverse(o => { if (!w && /Greatsword_joint|weapon/i.test(o.name)) w = o; }); J.W = w; }
      const last = {}, rows = [], inv = new T.Matrix4();
      for (let i = 0; i < N; i++) { P.hp = P.maxHp; __step(1, 1 / 60); if (!e.alive) break; e.root.updateMatrixWorld(true); inv.copy(e.root.matrixWorld).invert(); const r = { t: +((i + 1) / 60).toFixed(3), st: e.st, clip: e.curName || (e.cur && e.cur.getClip && e.cur.getClip().name) || '', ct: e.cur ? +e.cur.time.toFixed(3) : null, cd: e.cur && e.cur.getClip ? +e.cur.getClip().duration.toFixed(3) : null, aT: e.aT != null ? +(+e.aT).toFixed(3) : null, ry: +e.root.rotation.y.toFixed(3), mp: e.model.position.toArray().map(x => +x.toFixed(3)), mr: [e.model.rotation.x, e.model.rotation.y, e.model.rotation.z].map(x => +x.toFixed(3)), par: e.model.parent === e.root ? 'root' : (e.model.parent && e.model.parent.type), sc: +e.model.scale.x.toFixed(3), gl: e.gl != null ? +(+e.gl).toFixed(3) : null, glA: e.glA != null ? +(+e.glA).toFixed(3) : null, ly: +e.lift.position.y.toFixed(3), my: e.my != null ? +(+e.my).toFixed(3) : null, myD: e.myD != null ? +(+e.myD).toFixed(3) : null, rig: !!e.rig };
        for (const [n, o] of Object.entries(J)) { if (!o) continue; const v = new T.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv); r[n] = last[n] ? +(v.distanceTo(last[n]) * 60).toFixed(2) : 0; last[n] = v; }
        rows.push(r); }
      const pops = []; for (let i = 2; i < rows.length - 1; i++) for (const n of ['R', 'L', 'H', 'W']) { const a = rows[i - 1][n], c = rows[i][n], d = rows[i + 1][n]; if (c === undefined) continue; if (c > 8 && c > 1.8 * Math.max(a, d)) pops.push(`${n} ${rows[i].t}s ${c} m/s ${rows[i - 1].st}/${rows[i - 1].clip}→${rows[i].st}/${rows[i].clip}`); }
      const max = {}; for (const n of ['R', 'L', 'H', 'W']) if (J[n]) max[n] = Math.max(...rows.map(r => r[n] || 0)); e.remove(); __dbg.enemies.length = 0;
      return { rows: rows.filter((r, i) => pops.some(s => Math.abs(parseFloat(s.split(' ')[1]) - r.t) < 0.04)), joints: Object.fromEntries(Object.entries(J).map(([n, o]) => [n, o ? o.name : null])), frames: rows.length, pops, max, states: [...new Set(rows.map(r => r.st + '/' + r.clip))].slice(0, 12) }; }, [k, SEC * 60]);
    const R = res[k]; console.log(k, R.err || `frames ${R.frames} joints ${JSON.stringify(R.joints)} pops ${R.pops.length}${R.pops.length ? ': ' + R.pops.slice(0, 6).join(' | ') : ''}`);
  }
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
