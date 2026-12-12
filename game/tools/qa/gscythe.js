// Scythe blade direction (12-12, user DM 15:02: "the scythe swings with the blunt side"): for each of its three strikes, frame by frame through the cut, the
// angle between the blade (from the shaft's head to the point) and the head's motion: under 90 degrees the point leads (the edge cuts), over 90 the back of
// the blade leads. Also the weapon in the game camera mid-cut and standing. usage: node gscythe.js [outDir] [page]
const { open } = require('./lib'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/scythe/'; require('fs').mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: 960, height: 600, page: process.argv[3] || 'game/index.html' });
  await p.evaluate(() => localStorage.clear()); await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const u = __dbg.ui; u.give(30); let it = u.INV.find(i => i && i.base === 'weapon'); while (!it) { u.give(20); it = u.INV.find(i => i && i.base === 'weapon'); } it.v = 9; u.EQ.weapon = it; u.recalc(); const P = __dbg.player; P.root.rotation.y = 2.6; P.aimYaw = 2.6; });
  await step(30); console.log('kind', await p.evaluate(() => __dbg.WPN.kind)); await p.screenshot({ path: O + 'idle.png', clip: { x: 330, y: 130, width: 300, height: 300 } });
  const marks = []; for (const c of [0, 1, 2]) { await p.evaluate(c => { const P = __dbg.player; P.root.rotation.y = 2.6; P.aimYaw = 2.6; __dbg.strike(c); }, c); const rows = []; let prev = null, shot = 0;
    for (let f = 0; f < 40; f++) { await step(1); const r = await p.evaluate(() => { const P = __dbg.player, j = P.rig.sword, tip = __dbg.tip, h = P.pos.clone().set(0.007, 1.43, 0.047).applyMatrix4(j.matrixWorld); return { tip: tip.toArray(), h: h.toArray(), st: P.st, t: P.stT }; });
      if (prev) { const v = r.h.map((x, i) => x - prev.h[i]), bl = r.tip.map((x, i) => x - r.h[i]), sp = Math.hypot(...v) * 60, d = v.reduce((a, x, i) => a + x * bl[i], 0) / (Math.hypot(...v) * Math.hypot(...bl) + 1e-9);
        rows.push({ f, sp: +sp.toFixed(1), ang: Math.round(Math.acos(Math.max(-1, Math.min(1, d))) * 180 / Math.PI) });
        if (sp > 5 && shot < 8) { await p.evaluate(() => { const P = __dbg.player, cam = __dbg.camera, t = P.pos.clone(); cam.position.set(t.x - 0.8, 8.5, t.z + 3.0); t.y = 1; cam.lookAt(t); cam.updateMatrixWorld(); __dbg.renderer.render(__dbg.scene, cam); });
          const sc = await p.evaluate(() => { const P = __dbg.player, cam = __dbg.camera, j = P.rig.sword, pr = v => { v.project(cam); return [(v.x + 1) / 2 * innerWidth - 230, (1 - v.y) / 2 * innerHeight - 50]; };
            return { h: pr(P.pos.clone().set(0.007, 1.43, 0.047).applyMatrix4(j.matrixWorld)), tip: pr(__dbg.tip) }; });
          marks.push({ c, i: shot, sp, ang: rows[rows.length - 1].ang, ...sc }); await p.screenshot({ path: O + `cut${c}_${shot}.png`, clip: { x: 230, y: 50, width: 500, height: 500 } }); shot++; } }
      prev = r; }
    const fast = rows.filter(r => r.sp > 5); console.log('strike', c, 'fast frames', fast.length, 'blade-to-motion angle (fast frames):', fast.map(r => r.ang).join(' '), '| mean', Math.round(fast.reduce((a, r) => a + r.ang, 0) / Math.max(1, fast.length))); await step(30); }
  require('fs').writeFileSync(O + 'marks.json', JSON.stringify(marks)); console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
