// The three strikes of the combo as they play in the game, frame by frame at 30 Hz, against one enemy that cannot die. usage: node gatk.js outPrefix [frames=18] [query]
const { open } = require('./lib'); const out = process.argv[2], N = +(process.argv[3] || 18), Q = process.argv[4] || '?fixed&hq&closeup&nostart';
(async () => { const { b, p, errs, step, shot } = await open({ query: Q }); const clip = Q.includes('closeup') ? { x: 190, y: 40, width: 900, height: 640 } : undefined;
  await p.evaluate(() => { __dbg.holdWaves(); const P = __dbg.player; P.maxHp = P.hp = 1e7; P.pos.set(2, 0, 4); P.vel.set(0, 0, 0); P.root.rotation.y = Math.PI / 2; const e = __dbg.spawnEnemy('templar'); e.pos.set(4.0, 0, 4.1); e.maxHp = e.hp = 1e7; window.__e = e; });
  await step(50); await p.evaluate(() => { __e.pos.set(__dbg.player.pos.x + 1.9, 0, __dbg.player.pos.z + 0.1); }); await step(2);
  const log = [];
  for (let k = 0; k < 3; k++) { await p.evaluate(() => __dbg.press('atk')); for (let i = 0; i < N; i++) { await step(1, 1 / 60); await step(1, 1 / 60); await shot(out + '_k' + k + '_' + String(i).padStart(2, '0') + '.png', clip);
      log.push(await p.evaluate(() => { const P = __dbg.player; return [P.st, P.combo, (P.atkT || 0).toFixed(2), P.cur ? P.cur.time.toFixed(2) : '-', (P.hold || 0).toFixed(2), __e.freeze ? (+__e.freeze).toFixed(2) : 0].join(' '); })); if (i === 7) await p.evaluate(() => __dbg.press('atk')); } }
  console.log(log.map((l, i) => (i % N === 0 ? '\n#' + (i / N) + ': ' : '') + l).join(' | ')); console.log('errors', errs.length, errs.slice(0, 3).join(' / ')); await b.close(); })();
