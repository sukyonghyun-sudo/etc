// Leap Slam landing, frame by frame (no enemies), to see the landing flash. usage: [EN=enemies] node gleap.js outPrefix [firstFrame=36] [n=10] [gap=3] [query]
const { open } = require('./lib'); const out = process.argv[2], f0 = +(process.argv[3] || 36), n = +(process.argv[4] || 10), gap = +(process.argv[5] || 3);
(async () => { const { b, p, errs, step, shot } = await open({ query: process.argv[6] || '?fixed&hq&closeup&nostart' }); const clip = { x: 240, y: 20, width: 800, height: 680 };
  await p.evaluate(() => { const P = __dbg.player; __dbg.holdWaves(); for (const e of __dbg.enemies.splice(0)) e.remove(); P.maxHp = P.hp = 1e7; P.pos.set(2, 0, 4); P.vel.set(0, 0, 0); P.root.rotation.y = Math.PI / 2; P.st = 'idle'; for (const k in P.cds) P.cds[k] = 0; P.mp = 1e4; P.maxMp = 1e4; });
  const EN = +(process.env.EN || 0); if (EN) await p.evaluate(EN => { for (let i = 0; i < EN; i++) { const e = __dbg.spawnEnemy(i % 2 ? 'templar' : 'ghoul'); const a = i / EN * 6.283; e.pos.set(7.2 + Math.cos(a) * 1.4, 0, 4 + Math.sin(a) * 1.4); e.maxHp = e.hp = 1e6; } }, EN); if (EN) await step(80);
  await step(20); await p.evaluate(() => __dbg.press('s3')); await step(f0, 1 / 60);
  for (let i = 0; i < n; i++) { await shot(`${out}_${String(i).padStart(2, '0')}.png`, clip); await step(gap, 1 / 60); }
  console.log('errors', errs.length, errs.slice(0, 3).join(' / ')); await b.close(); })();
