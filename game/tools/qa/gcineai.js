// boss entrance cutscene: what the boss and the other enemies do while the hero cannot move, and what they do in the first second after it
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2]; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, step } = await open({ query: '?fixed&hq', width: 480, height: 300 }); await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await step(10);
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const P = __dbg.player; P.pos.set(0, 0, 0);
    for (const [k, x, z] of [['ghoul', 3, 3], ['ghoul', -3, 4], ['apostate', 0, 5]]) { const e = __dbg.spawnEnemy(k); e.pos.set(x, 0, z); }
    const B = __dbg.spawnEnemy('boss'); B.pos.set(0, 0, 9); window.__B = B; window.__hp0 = P.hp; });
  const rows = []; let shot = 0;
  for (let i = 0; i < 360; i++) { await step(1, 1 / 60); const r = await p.evaluate(() => { const P = __dbg.player, B = __B; const cine = document.body.classList.contains('cine');
      return { cine, bst: B.st, bd: +B.pos.distanceTo(P.pos).toFixed(1), es: __dbg.enemies.filter(e => e !== B && e.alive).map(e => e.st + ':' + e.pos.distanceTo(P.pos).toFixed(1)).join(' '), hp: Math.round(P.hp), dmg: Math.round(__hp0 - P.hp), ifr: +(P.iframe || 0).toFixed(2) }; });
    rows.push(r); if (i % 15 === 0) console.log((i / 60).toFixed(2) + 's', JSON.stringify(r)); if (i % 60 === 30 && shot < 6) { await p.screenshot({ path: `${O}/c${shot++}.png` }); } }
  const end = rows.findIndex(r => !r.cine && rows[0].cine); console.log('cine frames', rows.filter(r => r.cine).length, 'ended at frame', end, 'boss states during cine', [...new Set(rows.filter(r => r.cine).map(r => r.bst))].join(','), 'player damage during cine', rows.filter(r => r.cine).pop()?.dmg, 'at end+60', rows[Math.min(rows.length - 1, end + 60)]?.dmg);
  await b.close(); })();
