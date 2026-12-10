// Attack button on a phone: a short tap must give one strike, two taps two strikes, a held button the whole combo. Real touch events through CDP.
// Also logs when each strike lands (real seconds from the press). usage: node gtap.js
const { open } = require('./lib');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&mob&touch&nostart', width: 844, height: 390, ctxOpts: { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } });
  const cdp = await p.context().newCDPSession(p); const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) });
  const [x, y] = await p.evaluate(() => { const q = document.querySelector('.slots .sk.atk').getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; });
  const reset = () => p.evaluate(() => { const P = __dbg.player; __dbg.holdWaves(); for (const e of __dbg.enemies.splice(0)) e.remove(); P.maxHp = P.hp = 1e7; P.pos.set(2, 0, 4); P.vel.set(0, 0, 0); P.st = 'idle'; P.combo = 0; });
  // plan: list of [frame, 'down'|'up']; run 150 frames at 1/60 and log strikes
  const run = async (name, plan) => { await reset(); await step(10); const hits = []; let prev = ''; for (let f = 0; f < 150; f++) { for (const [pf, a] of plan) if (pf === f) await T(a === 'down' ? 'touchStart' : 'touchEnd', a === 'down' ? [[x, y]] : []);
      await step(1, 1 / 60); const s = await p.evaluate(() => { const P = __dbg.player; return P.st === 'atk' ? P.combo + ':' + (P.hitDone ? 1 : 0) : P.st; }); if (s !== prev && s.endsWith(':1')) hits.push(s[0] + '@' + ((f + 1) / 60).toFixed(2) + 's'); prev = s; }
    console.log(name.padEnd(22), 'strikes', hits.length, hits.join(' ')); };
  await run('tap 0.1s', [[0, 'down'], [6, 'up']]); await run('tap 0.25s', [[0, 'down'], [15, 'up']]);
  await run('two taps', [[0, 'down'], [6, 'up'], [24, 'down'], [30, 'up']]); await run('hold 2.4s', [[0, 'down'], [145, 'up']]);
  console.log('errors', errs.length, errs.slice(0, 3).join(' / ')); await b.close(); })();
