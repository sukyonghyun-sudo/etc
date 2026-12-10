// Touch controls on a phone in landscape and portrait, and after turning the phone mid-game: drag the stick (the hero must move that way),
// tap attack, dodge and the first skill (each must start its action). Real touch events through CDP. usage: node gtouch.js outDir
const { open } = require('./lib'); const fs = require('fs'); const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
(async () => { const { b, p, errs, step, shot } = await open({ query: '?fixed&mob&touch&nostart', width: 844, height: 390, ctxOpts: { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } });
  const cdp = await p.context().newCDPSession(p); const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) });
  const ctr = sel => p.evaluate(s => { const q = document.querySelector(s).getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, sel);
  const reset = () => p.evaluate(() => { const P = __dbg.player; __dbg.holdWaves(); for (const e of __dbg.enemies.splice(0)) e.remove(); P.maxHp = P.hp = 1e7; P.pos.set(2, 0, 4); P.vel.set(0, 0, 0); P.st = 'idle'; for (const k in P.cds) P.cds[k] = 0; P.mp = P.maxMp || 100; });
  const test = async tag => { const res = {}; await reset(); await step(10);
    const [sx, sy] = await ctr('#stick'); const p0 = await p.evaluate(() => __dbg.player.pos.toArray());
    await T('touchStart', [[sx, sy]]); for (let i = 1; i <= 6; i++) { await T('touchMove', [[sx + i * 9, sy]]); await step(2); } await step(15); await shot(`${out}/${tag}_move.png`);
    const p1 = await p.evaluate(() => __dbg.player.pos.toArray()); await T('touchEnd', []); res.move = { dx: +(p1[0] - p0[0]).toFixed(2), dz: +(p1[2] - p0[2]).toFixed(2) };
    for (const [nm, sel, ok] of [['atk', '.slots .sk.atk', ['atk']], ['dodge', '.slots .sk.dash', ['dodge']], ['skill1', '.slots .sk.s1', ['s1', 'atk', 'skill', 'whirl', 'cast']]]) { await reset(); await step(8);
      const [x, y] = await ctr(sel); await T('touchStart', [[x, y]]); await step(1); await T('touchEnd', []); await step(3); const st = await p.evaluate(() => __dbg.player.st); res[nm] = st; await step(30); }
    console.log(tag, JSON.stringify(res)); };
  await test('land'); await p.setViewportSize({ width: 390, height: 844 }); await step(10); await shot(`${out}/rot_port.png`); await test('port');
  await p.setViewportSize({ width: 844, height: 390 }); await step(10); await test('back_land');
  console.log('errors', errs.length, errs.slice(0, 3).join(' / ')); await b.close(); })();
