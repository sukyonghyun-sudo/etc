// Greatsword three strikes and the Whirl measured as the spec asks (12-13, master doc 2.2 / roadmap stage 1): every 1/60 s from the strike's start, the
// blade tip's speed (world, and in the hero's own frame), the pelvis height, the forward travel of the root, both hands' reach from the shoulders, and the
// attack clock (atkT). Each strike starts from standing. Writes outDir/spec.json. usage: node gswingspec.js outDir [query]
const { open } = require('./lib'); const fs = require('fs'); const [, , O, XQ] = process.argv; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed' + (XQ || ''), width: 640, height: 400 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const P = __dbg.player; P.maxHp = P.hp = 1e9; P.pos.set(0, 0, 0); });
  if (process.env.WPN) await p.evaluate(v => { const u = __dbg.ui; for (let i = 0; i < 40 && !u.INV.find(i => i && i.base === 'weapon'); i++) u.give(4); const it = u.INV.find(i => i && i.base === 'weapon'); it.v = v; u.EQ.weapon = it; u.recalc(); __dbg.player.st = 'idle'; }, +process.env.WPN).then(() => step(30));   // WPN=6 mace, 9 scythe (as gherogrip)
  const out = { atk: await p.evaluate(() => __dbg.ATK.map(a => ({ hit: a.hit, chain: a.chain, move: a.move, end: a.end, lunge: a.lunge, name: a.clip || a.n }))) };
  const sample = (label, kick, N) => p.evaluate(([kick, N]) => { const P = __dbg.player, T = __dbg.THREE, rows = []; P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.aimYaw = 0; __step(30, 1 / 60);
    let bones = {}; P.model.traverse(o => { if (!o.isBone) return; for (const k of ['coreIK', 'upperarmR', 'upperarmL', 'armR_end', 'armL_end', 'palmR']) if (o.name.startsWith(k + '_') || o.name === k) bones[k] = bones[k] || o; });
    const W = o => new T.Vector3().setFromMatrixPosition(o.matrixWorld); const p0 = P.pos.clone(); let last = null, lastL = null, lastH = null;
    const taps = Array.isArray(kick) ? kick : null; P.mp = P.maxMp = 1e4; for (const k in P.cds) P.cds[k] = 0; if (kick === 'whirl') __dbg.press('s2'); else if (typeof kick === 'string' && kick.startsWith('p:')) __dbg.press(kick.slice(2)); else if (!taps) __dbg.strike(kick);
    for (let i = 0; i < N; i++) { if (taps) for (const tt of taps) if (Math.round(tt * 60) === i) __dbg.press('atk'); __step(1, 1 / 60); P.root.updateMatrixWorld(true); const tip = __dbg.tip; const inv = new T.Matrix4().copy(P.root.matrixWorld).invert(); const tl = tip && tip.clone().applyMatrix4(inv);
      const r = { t: +((i + 1) / 60).toFixed(4), combo: P.combo, atkT: P.atkT != null ? +P.atkT.toFixed(3) : null, st: P.st, v: last && tip ? +(tip.distanceTo(last) * 60).toFixed(2) : 0, vl: lastL && tl ? +(tl.distanceTo(lastL) * 60).toFixed(2) : 0,
        pelvis: bones.coreIK ? +W(bones.coreIK).y.toFixed(3) : null, fwd: +(P.pos.clone().sub(p0).length()).toFixed(3), yaw: +P.root.rotation.y.toFixed(3),
        reachR: bones.upperarmR && bones.armR_end ? +W(bones.upperarmR).distanceTo(W(bones.armR_end)).toFixed(3) : null, reachL: bones.upperarmL && bones.armL_end ? +W(bones.upperarmL).distanceTo(W(bones.armL_end)).toFixed(3) : null,
        tipH: tip ? +tip.y.toFixed(3) : null };
      const hp = bones.palmR ? W(bones.palmR) : null; r.hv = lastH && hp ? +(hp.distanceTo(lastH) * 60).toFixed(2) : 0; r.swK = +(P.swK || 0).toFixed(3); r.stK = +(P.stK || 0).toFixed(3); r.clip = P.curName; r.myR = +(P.model.rotation.y).toFixed(3); r.myY = +(P.model.position.y).toFixed(3); r.hl = hp ? hp.clone().applyMatrix4(inv).toArray().map(x => +x.toFixed(3)) : null; lastH = hp; rows.push(r); last = tip && tip.clone(); lastL = tl && tl.clone(); } return rows; }, [kick, N]).then(rows => { out[label] = rows; });
  for (const k of [0, 1, 2]) { await sample('s' + k, k, 80); await step(40); }
  await sample('whirl', 'whirl', 170);
  await step(60); await sample('single', [0], 100); await step(60); await sample('combo', [0, 0.36, 0.86], 170);
  if (process.env.SKILLS) { await step(60); await sample('judge', 'p:s1', 110); await step(60); await sample('leap', 'p:s3', 110); }   // SKILLS=1: the posed parts of Judge (s1) and Leap (s3)
  fs.writeFileSync(O + '/spec.json', JSON.stringify(out)); console.log('atk', JSON.stringify(out.atk));
  for (const k of ['s0', 's1', 's2', 'whirl', 'single', 'combo']) { const R = out[k], pk = R.reduce((a, r) => r.v > a.v ? r : a, R[0]); console.log(k, 'frames', R.length, 'peak tip', pk.v, 'm/s at', pk.t, 's; pelvis', Math.min(...R.map(r => r.pelvis)).toFixed(3), '-', Math.max(...R.map(r => r.pelvis)).toFixed(3), '; fwd', R[R.length - 1].fwd, '; reachR max', Math.max(...R.map(r => r.reachR || 0)).toFixed(3)); }
  // pops (12-13 K8): a frame whose hand speed is over 8 m/s and 1.8 times both neighbours, and the largest one-frame pelvis step. Pass: no pops, step <= 4 cm.
  for (const k of Object.keys(out).filter(k => k !== 'atk')) { const R = out[k], sp = []; let pj = 0; for (let i = 2; i < R.length - 1; i++) { const h = R[i].hv; if (h > 8 && h > 1.8 * Math.max(R[i - 1].hv, R[i + 1].hv)) sp.push(R[i].t.toFixed(3) + 's ' + h + ' m/s'); pj = Math.max(pj, Math.abs(R[i].pelvis - R[i - 1].pelvis)); }
    console.log('pops', k, sp.length ? sp.join(', ') : 'none', '; pelvis step max', (pj * 100).toFixed(1), 'cm'); }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
