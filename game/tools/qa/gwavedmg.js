// Enemy damage by wave (12-12, audit item): for waves 1, 5 and 10, a fresh ghoul's damage multiplier and the hits the bombardment lands on a hero
// standing still for 20 s (no other enemies). usage: node gwavedmg.js [query-extra]
const { open } = require('./lib'); const QX = process.argv[2] || '';
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' + QX });
  await p.evaluate(() => localStorage.clear()); await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  let shot = false; for (const w of [1, 5, 10]) {
    const k = await p.evaluate(w => { const D = __dbg; D.holdWaves(); D.setWave(w); for (const e of D.enemies) e.remove(); D.enemies.length = 0; D.spawnEnemy('ghoul'); const g = D.enemies[D.enemies.length - 1]; const k = g.dmgK; g.remove(); D.enemies.length = 0;
      const P = D.player; P.maxHp = P.hp = 1e7; P.pos.set(0, 0, 0); P.vel.set(0, 0, 0); window.__hits = []; window.__hp0 = P.hp; return k; }, w);
    for (let i = 0; i < 600; i++) { await step(1); const d = await p.evaluate(() => { const P = __dbg.player, d = window.__hp0 - P.hp; window.__hp0 = P.hp; if (d > 0.5) window.__hits.push(Math.round(d)); P.vel.set(0, 0, 0); return d > 0.5 ? 1 : 0; }); if (d && w === 10 && !shot) { shot = true; await step(4); await p.screenshot({ path: 'D:/claude-work/ashen-vale/_qa/review/wavedmg_w10.png' }); } }
    const h = await p.evaluate(() => window.__hits); console.log('wave', w, '| ghoul damage x' + k.toFixed(2), '| bombardment hits in 20 s:', h.length, 'max', Math.max(0, ...h), 'all', h.join(' ')); }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
