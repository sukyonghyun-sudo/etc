// (B) the final table running through the REAL game loop (step -> updateEnemy -> tickBase -> poseUndo/mixer/poseApply patch), game lighting, fresh templar
const L = 'D:/claude-work/ashen-vale/game/tools/qa/gt_lib.js'; delete require.cache[require.resolve(L)]; const { OUT } = require(L); const rows = [];
await p.evaluate(() => { const G = __gt; G.unstudio(); for (const e of __dbg.enemies.splice(0)) e.remove(); window.__k = window.__b = null; __dbg.setWave(0); const P = __dbg.player; P.maxHp = P.hp = 1e7; P.pos.set(2, 0, 4); P.root.rotation.y = -Math.PI / 2;
  const e = __dbg.spawnEnemy('templar'); e.pos.set(P.pos.x - 3.4, 0, P.pos.z + 0.3); e.root.rotation.y = Math.PI / 2; window.__e2 = e; G.mode(e, true); G.hud(false); });
await step(34);
for (let i = 0; i < 70; i++) { await step(2); const s = await p.evaluate(() => { const e = window.__e2; return { st: e.st, clip: e.curName, t: +e.cur.time.toFixed(2), d: +e.pos.distanceTo(__dbg.player.pos).toFixed(2), px: e._px.length }; });
  if (i % 2 === 0 || s.st === 'atk') for (const [nm, az] of [['q', 35], ['s', 100]]) { await p.evaluate(az => { const G = __gt, e = window.__e2; G.camAt(e, az, 4.0, 1.0, 0.25, 30); }, az); const f = OUT + 'raw/live_' + String(i).padStart(2, '0') + '_' + s.st + '_' + s.clip + '_' + s.t + '_' + nm + '.png'; await shot(f, { x: 340, y: 0, width: 600, height: 720 }); }
  rows.push(i + ':' + s.st + '/' + s.clip + '@' + s.t + ' d' + s.d + ' saved' + s.px); }
return rows.join('  ');
