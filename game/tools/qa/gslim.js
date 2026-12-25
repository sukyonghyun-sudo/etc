// R98 (12-25 K74): the big card ("quest done", "area cleared") turns into the slim line as soon as a wave or a boss comes near while it is up.
// node game/tools/qa/gslim.js [query] [picture folder]     "&slimold" is as it was (FAIL)
const { open } = require('./lib'); const fs = require('fs'); const Q = process.argv[2] || '', O = process.argv[3] || ''; if (O) fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&nostart&nohint' + Q, width: 1280, height: 720 }); await step(30);
  await p.evaluate(() => { const D = __dbg; for (const e of D.enemies.splice(0)) e.remove(); D.holdWaves(1e9); D.player.hp = D.player.maxHp = 1e7; }); await step(10);
  const see = () => p.evaluate(() => { const d = document.querySelector('#toast .ts'); if (!d) return null; const r = d.getBoundingClientRect(); return { cp: d.classList.contains('cp'), h: Math.round(r.height), top: Math.round(r.top) }; });
  await p.evaluate(() => { (__dbg.UI || __dbg.UIDBG || __dbg.ui).toast('퀘스트 완료', '골짜기의 이단자들', '경험치 +420 · 골드 +220'); }); await p.waitForTimeout(500); const a = await see(); if (O) await p.screenshot({ path: O + '/a.jpg', type: 'jpeg', quality: 85 });
  await p.evaluate(() => { const D = __dbg, P = D.player, e = D.spawnEnemy('templar'); e.pos.set(P.pos.x, 0, P.pos.z - 6); }); await step(4); await p.waitForTimeout(700); const c = await see(); if (O) await p.screenshot({ path: O + '/b.jpg', type: 'jpeg', quality: 85 });
  console.log('alone', JSON.stringify(a), '| with a foe', JSON.stringify(c));
  console.log(a && !a.cp && c && c.cp && c.h < a.h * 0.6 && !errs.length ? 'PASS' : 'FAIL', 'errors', errs.length, errs.slice(0, 2)); await b.close(); })().catch(e => { console.log('FAIL', e); process.exit(1); });
