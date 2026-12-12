// Scythe strike 2 (12-13 user DM 00:00: "at the end of strike 2 the motion snaps, in the gallery; check combat too"): frame by frame, how far the hands,
// head, feet and weapon tip jump (cm per 1/30 s), in the gallery's a1 and in a fight. usage: node gscy2.js [v=9 weapon variant] [moves=a1] [query]
const { open } = require('./lib'); const [, , V0, M0, Q] = process.argv; const V = +(V0 || 9), MOVES = (M0 || 'a1').split(',');
const TRACK = () => { const P = __dbg.player, T = __dbg.THREE; P.model.updateMatrixWorld(true); const out = {}; let G = null; P.model.traverse(o => { if (/^Greatsword_joint/.test(o.name)) G = o; if (o.isBone && /^(palm\.?[LR]|head|foot\.?[LR])_/.test(o.name)) out[o.name] = o.getWorldPosition(new T.Vector3()).sub(P.pos).toArray(); });
   const q = G ? G.getWorldQuaternion(new T.Quaternion()).toArray() : null; return { q, b: out, st: P.st, swK: +(P.swK || 0).toFixed(2) + ' stK ' + (P.stK || 0).toFixed(2) + ' thrK ' + (P.thrK || 0).toFixed(2) + ' fl ' + (P.fl ? P.fl.a.toFixed(3) : '') + ' rollK ' + (P.rollK || 0).toFixed(2) + ' myD ' + (P.myD || 0).toFixed(3) + ' myR ' + (P.myR || 0).toFixed(3), cur: P.curName, combo: P.combo }; };
(async () => { const { b, p, errs, step } = await open({ query: Q || '?fixed', width: 600, height: 600 }); await step(8);
  await p.evaluate(v => { const U = __dbg.ui, w = { ...U.EQ.weapon, v }; U.EQ.weapon = w; U.recalc(); }, V); await step(20); console.log('weapon', await p.evaluate(() => __dbg.WPN.kind));
  const run = async (label, kick, n) => { let last = null; const rows = []; await kick();
    for (let f = 0; f < n; f++) { await step(1); const r = await p.evaluate('(' + TRACK.toString() + ')()'); let mx = 0, who = '';
      if (last) for (const k in r.b) if (last.b[k]) { const d = Math.hypot(...r.b[k].map((x, i) => x - last.b[k][i])) * 100; if (d > mx) { mx = d; who = k; } }
      if (last && r.q && last.q) { const d = Math.abs(r.q.reduce((s, x, i) => s + x * last.q[i], 0)); const ang = 2 * Math.acos(Math.min(1, d)) * 57.3 * 1.5; if (ang > mx) { mx = ang; who = 'weapon(deg x1.5)'; } }
      rows.push([f, mx, who, r.st, r.swK, r.cur, r.combo]); last = r; }
    const med = rows.map(x => x[1]).sort((a, b) => a - b)[rows.length >> 1];
    console.log('==', label, 'median jump', med.toFixed(1), 'cm/frame'); for (const x of rows) if (x[1] > Math.max(6, med * 3)) console.log('  f' + x[0], x[1].toFixed(1) + 'cm', x[2], x[3], 'swK', x[4], x[5], 'combo', x[6]);
    console.log('  states', rows.filter((x, i) => i === 0 || x[3] !== rows[i - 1][3] || x[5] !== rows[i - 1][5]).map(x => 'f' + x[0] + ':' + x[3] + '/' + x[5]).join(' ')); };
  // gallery
  await p.click('#tgal'); await step(10); await p.evaluate(() => { __dbg.gal.auto = false; });
  for (const m of MOVES) await run('gallery ' + m, () => p.evaluate(m => document.querySelector(`[data-gm="${m}"]`).click(), m), 110);
  await p.evaluate(() => document.querySelector('#tgal') && 0); await p.keyboard.press('Escape'); await step(10);
  // fight: strike 1 then strike 2 against a dummy
  await p.evaluate(() => { const U = __dbg.ui; U.close && U.close(); __dbg.gal.on && (__dbg.gal.on = false); });
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); __dbg.holdWaves(); const P = __dbg.player; P.maxHp = P.hp = 1e7; P.pos.set(0, 0, 0); P.st = 'idle'; P.combo = 0; for (const e of __dbg.enemies.splice(0)) e.remove(); const e = __dbg.spawnEnemy('templar'); e.pos.set(0, 0, 1.8); e.hp = e.maxHp = 1e7; e.st = 'idle'; e.stT = 9; }); await step(20);
  await run('fight strike2', async () => { await p.evaluate(() => __dbg.strike(1)); }, 90);
  console.log('errors', errs.length, errs.slice(0, 2)); await b.close(); })();
