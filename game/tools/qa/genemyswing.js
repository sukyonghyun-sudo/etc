// One enemy attack from the side, every frame from late wind-up to after the hit-stop (K9: judge pops on screen, not only by numbers).
// usage: node genemyswing.js outDir [query]   env KIND=knight ATK=Attack1 HU0=0.72 HU1=1.3 EVERY=1 MAX=16
const { open } = require('./lib'); const fs = require('fs'), path = require('path'); const [, , O, XQ] = process.argv; fs.mkdirSync(O, { recursive: true });
const KIND = process.env.KIND || 'knight', ATK = process.env.ATK || '', HU0 = +(process.env.HU0 || 0.72), HU1 = +(process.env.HU1 || 1.3), EV = +(process.env.EVERY || 1), MAX = +(process.env.MAX || 16), CAMV = (process.env.CAMV || "5.2,0.3,0").split(",").map(Number);   // CAMV: camera offset from the chest (default: side)
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' + (XQ || ''), width: 600, height: 600 }); await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await step(10);
  await p.evaluate(([k, a]) => { __dbg.holdWaves(); const P = __dbg.player; P.maxHp = P.hp = 1e9; P.pos.set(0, 0, 0); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const e = __dbg.spawnEnemy(k); e.pos.set(0, 0, 2.4); if (a) e.T.atks = e.T.atks.filter(x => x.n === a); window.__E = e; }, [KIND, ATK]);
  let n = 0, k = 0; for (let i = 0; i < 900 && n < MAX; i++) { await step(1, 1 / 60); const s = await p.evaluate(() => { const e = __E, A = e.ak; return { st: e.st, hu: A && A.hit ? e.stT / (A.hit / A.sp) : -1, ct: e.cur ? e.cur.time : 0, n: A && A.n }; });
    if (s.st === 'atk' && s.hu >= HU0 && s.hu <= HU1) { if (k++ % EV) continue; await p.evaluate(CV => { const T = __dbg.THREE, R = __dbg.renderer, e = __E, c = new T.PerspectiveCamera(40, 1, 0.1, 60); const h = e.pos.clone().add(new T.Vector3(0, 1.3, 0.4)); c.position.copy(h).add(new T.Vector3(...CV)); c.lookAt(h); R.render(__dbg.scene, c); }, CAMV);
      await p.screenshot({ path: path.join(O, `f${String(n++).padStart(2, '0')}.png`) }); console.log('frame', n, s.n, 'hu', s.hu.toFixed(3), 'ct', s.ct.toFixed(3)); }
    if (n && s.st !== 'atk') break; }
  console.log('errors', errs.length); await b.close(); })();
