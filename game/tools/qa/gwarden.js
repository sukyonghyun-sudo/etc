// Shield-warden legs in real play (12-12 user DM 22:38 "the shield soldier's legs still bend the wrong way"): wardens walk in, guard, swing and get hit;
// every 2 frames each leg is measured with gpose.js's MEASURE (knee direction against his facing), the worst frames are shot from his side.
// usage: node gwarden.js outDir [kind, default warden] [extra query]  (the templar carries a kite shield too)
const { open } = require('./lib'); const fs = require('fs'); const [, , O, KIND0, XQ] = process.argv; const KIND = KIND0 || 'warden'; fs.mkdirSync(O, { recursive: true });
const src = fs.readFileSync(__dirname + '/gpose.js', 'utf8'); const MEASURE = src.slice(src.indexOf('const MEASURE = ') + 16, src.indexOf('\n(async'));
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' + (XQ || ''), width: 1000, height: 800 }); await step(6);
  await p.evaluate('(' + MEASURE.replace(/;\s*$/, '') + ')()');
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); __dbg.holdWaves(); const P = __dbg.player; P.maxHp = P.hp = 1e7; P.pos.set(0, 0, 0); for (const e of __dbg.enemies.splice(0)) e.remove(); }); await step(30);
  await p.evaluate(K => { (Q => Q)(location.search.includes('far') ? [[0, 16], [12, 10], [-13, 8]] : [[0, 7], [5, 5], [-6, 3]]).forEach(([x, z]) => { const e = __dbg.spawnEnemy(K); e.pos.set(x, 0, z); e.hp = e.maxHp = 1e6; }); }, KIND); await step(4);
  const rows = []; let worst = [];
  for (let i = 0; i < 260; i++) { if (i % 25 === 12) await p.evaluate(c => __dbg.strike(c), XQ && XQ.includes('combo') ? Math.floor(i / 25) % 3 : 0); await step(2);
    const r = await p.evaluate(K => __dbg.enemies.filter(e => e.nm === K).map((e, j) => ({ j, st: e.st, clip: e.curName, vis: e.vis, ry: +e.root.rotation.y.toFixed(2), d: +e.pos.distanceTo(__dbg.player.pos).toFixed(1), legs: __poseM(e, e.root.rotation.y) })), KIND);
    for (const w of r) for (const l of w.legs) { const bad = l.th >= 25 && l.kd >= 60 ? l.th * l.kd / 90 : 0; rows.push({ i, j: w.j, st: w.st, clip: w.clip, vis: w.vis, ry: w.ry, d: w.d, ...l, bad }); } }
  const bad = rows.filter(r => r.bad > 0).sort((a, b) => b.bad - a.bad);
  const byClip = {}; for (const r of rows) { const k = r.clip + '/' + r.st; const c = byClip[k] || (byClip[k] = { n: 0, bad: 0, maxKd: 0 }); c.n++; if (r.bad) c.bad++; if (r.th >= 25) c.maxKd = Math.max(c.maxKd, r.kd); }
  console.log('samples', rows.length, 'bad (knee >=60 deg off facing, bent >=25)', bad.length); console.log(JSON.stringify(byClip));
  console.log('worst', JSON.stringify(bad.slice(0, 8).map(r => [r.i, r.j, r.clip, r.st, r.s, r.th, r.kd])));
  fs.writeFileSync(O + 'rows.json', JSON.stringify(rows));
  // pictures: replay-free: shoot now from each warden's side and front
  for (const v of ['side', 'front']) { await p.evaluate(([v, K]) => { const e = __dbg.enemies.find(e => e.nm === K); const ry = e.root.rotation.y + (v === 'side' ? Math.PI / 2 : 0.3); const c = __dbg.camera;
      c.position.set(e.pos.x + Math.sin(ry) * 4.5, 1.3, e.pos.z + Math.cos(ry) * 4.5); c.lookAt(e.pos.x, 1.0, e.pos.z); c.updateMatrixWorld(); __dbg.composer.render(); }, [v, KIND]); await p.screenshot({ path: O + 'now_' + v + '.png' }); }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
