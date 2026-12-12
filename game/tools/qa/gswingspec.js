// Greatsword three strikes and the Whirl measured as the spec asks (12-13, master doc 2.2 / roadmap stage 1): every 1/60 s from the strike's start, the
// blade tip's speed (world, and in the hero's own frame), the pelvis height, the forward travel of the root, both hands' reach from the shoulders, and the
// attack clock (atkT). Each strike starts from standing. Writes outDir/spec.json. usage: node gswingspec.js outDir [query]
const { open } = require('./lib'); const fs = require('fs'); const [, , O, XQ] = process.argv; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed' + (XQ || ''), width: 640, height: 400 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const P = __dbg.player; P.maxHp = P.hp = 1e9; P.pos.set(0, 0, 0); });
  const out = { atk: await p.evaluate(() => __dbg.ATK.map(a => ({ hit: a.hit, chain: a.chain, move: a.move, end: a.end, lunge: a.lunge, name: a.clip || a.n }))) };
  const sample = (label, kick, N) => p.evaluate(([kick, N]) => { const P = __dbg.player, T = __dbg.THREE, rows = []; P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.aimYaw = 0; __step(30, 1 / 60);
    let bones = {}; P.model.traverse(o => { if (!o.isBone) return; for (const k of ['coreIK', 'upperarmR', 'upperarmL', 'armR_end', 'armL_end', 'palmR']) if (o.name.startsWith(k + '_') || o.name === k) bones[k] = bones[k] || o; });
    const W = o => new T.Vector3().setFromMatrixPosition(o.matrixWorld); const p0 = P.pos.clone(); let last = null, lastL = null, lastH = null;
    if (kick === 'whirl') __dbg.press('s2'); else __dbg.strike(kick);
    for (let i = 0; i < N; i++) { __step(1, 1 / 60); P.root.updateMatrixWorld(true); const tip = __dbg.tip; const inv = new T.Matrix4().copy(P.root.matrixWorld).invert(); const tl = tip && tip.clone().applyMatrix4(inv);
      const r = { t: +((i + 1) / 60).toFixed(4), atkT: P.atkT != null ? +P.atkT.toFixed(3) : null, st: P.st, v: last && tip ? +(tip.distanceTo(last) * 60).toFixed(2) : 0, vl: lastL && tl ? +(tl.distanceTo(lastL) * 60).toFixed(2) : 0,
        pelvis: bones.coreIK ? +W(bones.coreIK).y.toFixed(3) : null, fwd: +(P.pos.clone().sub(p0).length()).toFixed(3), yaw: +P.root.rotation.y.toFixed(3),
        reachR: bones.upperarmR && bones.armR_end ? +W(bones.upperarmR).distanceTo(W(bones.armR_end)).toFixed(3) : null, reachL: bones.upperarmL && bones.armL_end ? +W(bones.upperarmL).distanceTo(W(bones.armL_end)).toFixed(3) : null,
        tipH: tip ? +tip.y.toFixed(3) : null };
      const hp = bones.palmR ? W(bones.palmR) : null; r.hv = lastH && hp ? +(hp.distanceTo(lastH) * 60).toFixed(2) : 0; lastH = hp; rows.push(r); last = tip && tip.clone(); lastL = tl && tl.clone(); } return rows; }, [kick, N]).then(rows => { out[label] = rows; });
  for (const k of [0, 1, 2]) { await sample('s' + k, k, 80); await step(40); }
  await sample('whirl', 'whirl', 170);
  fs.writeFileSync(O + '/spec.json', JSON.stringify(out)); console.log('atk', JSON.stringify(out.atk));
  for (const k of ['s0', 's1', 's2', 'whirl']) { const R = out[k], pk = R.reduce((a, r) => r.v > a.v ? r : a, R[0]); console.log(k, 'frames', R.length, 'peak tip', pk.v, 'm/s at', pk.t, 's; pelvis', Math.min(...R.map(r => r.pelvis)).toFixed(3), '-', Math.max(...R.map(r => r.pelvis)).toFixed(3), '; fwd', R[R.length - 1].fwd, '; reachR max', Math.max(...R.map(r => r.reachR || 0)).toFixed(3)); }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
