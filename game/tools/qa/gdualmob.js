// 12-23 dual blades on a phone: phone build (?mob&touch, 512 px / KTX models), landscape 844x390 then portrait; the dual weapon worn, 3 ghouls, the on-screen
// attack button tapped with real touch events through the whole chain; logs which w_dual file loaded, every blade contact and the damage; screenshots.
// usage: node gdualmob.js outDir
const { open } = require('./lib'); const fs = require('fs'), path = require('path'); const out = process.argv[2] || '_qa/dual/mob/'; fs.mkdirSync(out, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&mob&touch&nostart', width: 844, height: 390, ctxOpts: { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } });
  const got = []; p.on('request', r => { if (/w_dual/.test(r.url())) got.push(new URL(r.url()).pathname); });
  const cdp = await p.context().newCDPSession(p); const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) });
  const ctr = sel => p.evaluate(s => { const q = document.querySelector(s).getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, sel);
  const run = async tag => { await p.evaluate(() => { const P = __dbg.player, u = __dbg.ui; __dbg.holdWaves(); for (const e of __dbg.enemies.splice(0)) e.remove();
      for (let i = 0; i < 40 && !u.INV.find(i => i && i.base === 'weapon'); i++) u.give(4); const it = u.INV.find(i => i && i.base === 'weapon'); it.v = 12; u.EQ.weapon = it; u.recalc();
      P.maxHp = P.hp = 1e7; P.pos.set(0, 0, 0); P.vel.set(0, 0, 0); P.root.rotation.y = Math.PI / 2; P.aimYaw = Math.PI / 2; P.st = 'idle'; window.__E = [];
      for (let i = 0; i < 3; i++) { const e = __dbg.spawnEnemy('ghoul'), a = (i - 1) * 0.7; e.pos.set(2.0 * Math.cos(a), 0, 2.0 * Math.sin(a)); e.maxHp = e.hp = 1e9; e.cd = 99; __E.push(e); } });
    await step(120); await p.evaluate(() => { for (const e of __E) { e.cd = 99; e.hp = e.maxHp; } __dbg.SWP.log = []; window.__dmg0 = __E.map(e => e.hp); });
    const [x, y] = await ctr('.slots .sk.atk'); const combos = []; let k = 0;
    for (let i = 0; i < 200; i++) { if (i % 8 === 0) { await T('touchStart', [[x, y]]); await step(1, 1 / 60); await T('touchEnd', []); } else await step(1, 1 / 60);
      const c = await p.evaluate(() => { for (const e of __E) e.cd = 99; const P = __dbg.player; return P.st === 'atk' ? P.combo : -1; }); if (c !== combos[combos.length - 1]) combos.push(c);
      if ([20, 60, 100, 140, 175].includes(i)) await p.screenshot({ path: path.join(out, `${tag}_${k++}.png`) }); }
    const r = await p.evaluate(() => ({ hits: __dbg.SWP.log.map(h => (h.hand || 'R') + '@' + h.at + ':' + h.i), dmg: __E.map((e, i) => Math.round(__dmg0[i] - e.hp)), kind: __dbg.WPN.kind, vis: ['dual', 'dualL'].map(n => !!(__dbg.WPN.m[n] && __dbg.WPN.m[n].visible)) }));
    console.log(tag, 'weapon', r.kind, 'both blades shown', r.vis.join(','), '| combo states', combos.join(' '), '| hits', r.hits.length, JSON.stringify(r.hits.slice(0, 12)), '| damage', r.dmg.join(' ')); };
  await run('land'); await p.setViewportSize({ width: 390, height: 844 }); await step(10); await run('port');
  console.log('w_dual files', JSON.stringify(await p.evaluate(() => performance.getEntriesByType('resource').map(e => new URL(e.name).pathname).filter(n => /w_dual|w_scythe/.test(n)))));
  console.log('errors', errs.length, errs.slice(0, 3).join(' / ')); await b.close(); })();
