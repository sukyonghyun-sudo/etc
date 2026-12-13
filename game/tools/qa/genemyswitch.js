// One enemy's clip switch outside attacks (12-13 K9: chase walk <-> idle, run -> battle_idle), framed from one side: the frame before the switch and the frames
// after it, so a jump in the body shows on screen and not only in genemypop's numbers. Mid-bosses spawn as their base kind + id, as in genemypop.
// usage: node genemyswitch.js outDir [query]   env KIND=exec FROM=Walk TO=Idle AFTER=4 CAMV=5.2,0.3,0 SKIP=0 (switches to pass over first)
const { open } = require('./lib'); const fs = require('fs'), path = require('path'); const [, , O, XQ] = process.argv; fs.mkdirSync(O, { recursive: true });
const KIND = process.env.KIND || 'exec', FROM = process.env.FROM || 'Walk', TO = process.env.TO || 'Idle', AFTER = +(process.env.AFTER || 4), SKIP = +(process.env.SKIP || 0), CAMV = (process.env.CAMV || '5.2,0.3,0').split(',').map(Number);
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' + (XQ || ''), width: 420, height: 420 }); await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await step(10);
  await p.evaluate(k => { __dbg.holdWaves(); const P = __dbg.player; P.maxHp = P.hp = 1e9; P.pos.set(0, 0, 0); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0;
    const MBK = { ghoulking: 'ghoul', abbot: 'apostate', exec: 'knight' }; const e = MBK[k] ? __dbg.spawnEnemy(MBK[k], k) : __dbg.spawnEnemy(k); e.pos.set(0, 0, 2.5); window.__E = e;
    window.__shot = CV => { const T = __dbg.THREE, R = __dbg.renderer, e = __E, c = new T.PerspectiveCamera(40, 1, 0.1, 60); const h = e.pos.clone().add(new T.Vector3(0, 1.1, 0)), q = new T.Vector3(...CV).applyAxisAngle(new T.Vector3(0, 1, 0), e.root.rotation.y);
      c.position.copy(h).add(q); c.lookAt(h); R.render(__dbg.scene, c); }; }, KIND);
  let prev = null, prevName = '', left = -1, seen = 0, n = 0;
  for (let i = 0; i < 1500; i++) { await step(1, 1 / 60); const s = await p.evaluate(() => { __dbg.player.hp = __dbg.player.maxHp; const e = __E; return { st: e.st, c: e.curName, ac: e.mx._actions.filter(a => a.getEffectiveWeight() > 0.01).map(a => a.getClip().name.split('|').pop() + ':' + a.getEffectiveWeight().toFixed(2)).join(' ') }; });
    await p.evaluate(CV => __shot(CV), CAMV); const buf = await p.screenshot();
    const hit = left < 0 && s.st === 'chase' && prevName.includes(FROM) && s.c.includes(TO) && !s.c.includes(FROM);
    if (hit && seen++ < SKIP) { prevName = s.c; prev = buf; continue; }
    if (hit) { fs.writeFileSync(path.join(O, 's0_before.png'), prev); console.log('before', prevName); left = AFTER; }
    if (left > 0) { fs.writeFileSync(path.join(O, `s${++n}.png`), buf); console.log('frame', n, s.st, s.c, '|', s.ac); if (--left === 0) break; }
    prev = buf; prevName = s.c; }
  console.log(n ? 'done' : 'no switch seen', 'errors', errs.length); await b.close(); })();
