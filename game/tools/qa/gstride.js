// Does the hero's planted foot stay where it lands? Runs the hero at full speed and, for a range of settings, reports the speed at which each foot moves over the ground while it is down
// (0 = planted), and how far the foot travels fore and aft. usage: node gstride.js [outPrefix for close-up frames] ["stride:base,stride:base,..."]
const { open } = require('./lib'); const out = process.argv[2] && process.argv[2] !== '-' ? process.argv[2] : null;
const sets = (process.argv[3] || '0:1.72,0.8:1.4,0.8:1.72,0.8:2.1,0.8:2.6').split(',').map(s => s.split(':').map(Number));
(async () => { const { b, p, errs, step, shot } = await open({ query: '?fixed&low&closeup' });
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); __dbg.holdWaves(); const P = __dbg.player; P.maxHp = P.hp = 1e7; P.pos.set(-8, 0, 6); });
  const feet = () => p.evaluate(() => { const P = __dbg.player, t = P.rig.tk, v = new __dbg.THREE.Vector3(), o = {}; P.root.updateMatrixWorld(true); for (const k of ['footL', 'footR']) { t[k].getWorldPosition(v); o[k] = [v.x, v.y, v.z]; } o.sp = P.vel.length(); o.ts = P.cur.timeScale; o.x = P.pos.x; o.st = P.stride; return o; });
  await p.keyboard.down('d'); await step(40);
  for (const [sg, rb] of sets) { await p.evaluate(({ sg, rb }) => { __dbg.strideGain = sg; __dbg.runBase = rb; __dbg.player.pos.x = -9; }, { sg, rb }); await step(30); const S = []; for (let i = 0; i < 120; i++) { await step(1); S.push(await feet()); }
    const res = ['footL', 'footR'].map(k => { const ym = Math.min(...S.map(f => f[k][1])); let s = 0, n = 0, lo = 1e9, hi = -1e9; for (let i = 1; i < S.length - 1; i++) { const r = S[i][k][0] - S[i].x; lo = Math.min(lo, r); hi = Math.max(hi, r); if (S[i][k][1] < ym + 0.03) { s += (S[i + 1][k][0] - S[i - 1][k][0]) * 15; n++; } } return k + ' drift ' + (s / Math.max(n, 1)).toFixed(2) + ' m/s (' + n + ') travel ' + (hi - lo).toFixed(2) + ' m'; });
    console.log('stride', sg, 'RUN_BASE', rb, '| speed', S[60].sp.toFixed(2), 'clip rate', S[60].ts.toFixed(2), 'stride now', S[60].st.toFixed(2), '|', res.join(' ; ')); }
  if (out) { await p.evaluate(() => { __dbg.player.pos.x = -9; }); await step(30); const clip = { x: 290, y: 40, width: 700, height: 640 }; for (let i = 0; i < 10; i++) { await step(2); await shot(out + '_run' + i + '.png', clip); } }
  await p.keyboard.up('d'); console.log('errors', errs.length, errs.slice(0, 3).join(' / ')); await b.close(); })();
