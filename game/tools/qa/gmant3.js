// Chest pieces close up (12-12, user DM 14:59 "armour looks twisted, driven into the body"): for each cuirass kind (0 mail, 1 the knight's own
// plate, 2 bone, 3 templar) the hero from the front, the side and the back, standing and in the middle of a swing, rendered by the game's portrait
// camera; one sheet. usage: node gmant3.js out.jpg [query-extra]
const { open } = require('./lib'); const OUT = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/mant3/sheet.jpg', QX = process.argv[3] || '';
const fs = require('fs'), path = require('path'); fs.mkdirSync(path.dirname(OUT), { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' + QX, width: 1280, height: 720 });
  await p.evaluate(() => localStorage.clear()); await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; });
  const shots = [];
  for (const k of [0, 1, 2, 3]) { await p.evaluate(k => { const u = __dbg.ui; u.give(20); const it = u.INV.find(i => i && i.base === 'chest'); it.v = k; it.rar = 1; u.EQ.chest = it; u.recalc(); const P = __dbg.player; P.root.rotation.y = 0; P.aimYaw = 0; P.pos.set(0, 0, 0); }, k); await step(10);
    for (const pose of ['idle', 'swing']) { if (pose === 'swing') { await p.evaluate(() => __dbg.strike(0)); await step(7); }
      const row = await p.evaluate(() => { const P = __dbg.player, x = P.pos.x, z = P.pos.z, ry = P.root.rotation.y, out = []; for (const a of [0, Math.PI / 2, Math.PI]) { const A = ry + a, d = 2.2; out.push(__dbg.ui.port(x + Math.sin(A) * d, 1.55, z + Math.cos(A) * d, x, 1.2, z)); } return out; });
      shots.push({ k, pose, row }); if (pose === 'swing') await step(20); } }
  const html = '<body style="margin:0;background:#111;color:#ccc;font:13px sans-serif">' + shots.map(s => `<div style="display:flex;align-items:center"><div style="width:90px;padding:4px">kind ${s.k}<br>${s.pose}</div>${s.row.map(u => `<img src="${u}" width="200" height="200">`).join('')}</div>`).join('') + '</body>';
  const p2 = await b.newPage({ viewport: { width: 700, height: 1620 } }); await p2.setContent(html); await p2.waitForTimeout(300); await p2.screenshot({ path: OUT, fullPage: true, type: 'jpeg', quality: 85 });
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
