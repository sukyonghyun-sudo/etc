// Enemy attack frames (12-13): one enemy does attack i at the hero; side-camera frames at 35 %, 70 % and 90 % of the time to impact, the impact, +0.12 s and +0.35 s.
// usage: node gatkshot.js outDir kind [i=0] [query]   writes <kind>_<i>_<n>.png
const { open } = require('./lib'); const [, , OUT, K, I0, XQ] = process.argv; const fs = require('fs'); fs.mkdirSync(OUT, { recursive: true }); const I = +(I0 || 0);
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' + (XQ || ''), width: 640, height: 640 }); await step(6);
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); __dbg.holdWaves(); const P = __dbg.player; P.maxHp = P.hp = 1e7; for (const e of __dbg.enemies.splice(0)) e.remove(); }); await step(30);
  await p.evaluate(K => { const e = __dbg.spawnEnemy(K); e.pos.set(0, 0, 1.9); e.hp = e.maxHp = 1e7; e.cd = 99; }, K); await step(75);
  const A = await p.evaluate(i => { const P = __dbg.player, e = __dbg.enemies[0]; P.pos.set(0, 0, 0); P.vel.set(0, 0, 0); P.st = 'idle'; e.pos.set(0, 0, 1.9); e.root.rotation.y = Math.PI; e.cd = 99;
    e.ak = { ...e.T.atks[i] }; e.hd = false; e.lg = false; e.set('atk'); e.play(e.ak.n, false, 0.1, e.ak.sp); return e.ak; }, I);
  const th = A.hit / A.sp, marks = process.env.LATE ? [th + 0.02, th + 0.3, th + 0.6, th + 0.9, th + 1.1, th + 1.35] : [0.35 * th, 0.7 * th, 0.9 * th, th + 0.02, th + 0.12, th + 0.35]; let n = 0;   // LATE=1: the recovery instead
  for (let f = 0; f < 120 && n < marks.length; f++) { await step(1); const t = await p.evaluate(() => __dbg.enemies[0].stT);
    if (t >= marks[n]) { await p.evaluate(() => { const T = __dbg.THREE, e = __dbg.enemies[0], c = new T.PerspectiveCamera(34, 1, 0.1, 80); c.position.set(e.pos.x - 5.0, 1.7, e.pos.z - 0.9); c.lookAt(e.pos.x, 1.15, e.pos.z - 0.9); __dbg.renderer.render(__dbg.scene, c); });
      await p.screenshot({ path: `${OUT}/${K}_${I}_${n}.png` }); n++; } }
  console.log(K, I, 'frames', n, 'errors', errs.length, errs.slice(0, 2)); await b.close(); })();
