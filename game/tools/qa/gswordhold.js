// Loose sword joints held in the fist (12-13): for each kind with a Greatsword_joint, the distance from the sword joint to the hand joint at 0/30/50/70 % of
// the idle and of every attack. Held means the same distance at every moment. usage: node gswordhold.js [query]
const { open } = require('./lib');
const KINDS = { boss: /^handr(_\d+)?$/, knight: /R_wrist(_\d+)?$/, templar: /RightHand(_\d+)?$/ };
(async () => { const { b, p, errs, step } = await open({ query: '?fixed' + (process.argv[2] || ''), width: 400, height: 300 }); await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await step(10);
  for (const [k, hre] of Object.entries(KINDS)) console.log(k, await p.evaluate(([k, hs]) => { const hre = new RegExp(hs); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const e = __dbg.spawnEnemy(k); e.pos.set(0, 0, 0); e.st = 'gal'; const T = __dbg.THREE;
    let hd = null, nd = null; e.model.traverse(o => { if (!nd && /^Greatsword_joint/.test(o.name)) nd = o; if (!hd && o.isBone && hre.test(o.name)) hd = o; }); if (!hd || !nd) return 'no joints'; const out = [];
    for (const c of [e.T.idle || 'Idle', ...(e.T.atks || []).map(a => a.n)]) { if (!e.clip(c)) continue; const d = e.clip(c).duration; for (const f of [0, 0.3, 0.5, 0.7]) { e.play(c, 0); if (e.cur) { e.cur.time = f * d; e.cur.paused = true; } e.mx.update(0); e.applyFix && e.applyFix(0.016); e.root.updateMatrixWorld(true);
      out.push(c + '@' + f + ' ' + new T.Vector3().setFromMatrixPosition(hd.matrixWorld).distanceTo(new T.Vector3().setFromMatrixPosition(nd.matrixWorld)).toFixed(2)); } }
    return out.join(' | '); }, [k, hre.source]));
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
