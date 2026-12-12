// Judgement (s1) on a tight crowd (12-12, NEXT_TASKS "pillars merge with many enemies close"): eight ghouls packed in front; frames of the pillars, the damage each
// target takes, and how many pillars stand. usage: node gpillar.js [outPrefix]
const { open } = require('./lib'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/pillar/p'; require('fs').mkdirSync(require('path').dirname(O), { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: 960, height: 600 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  for (const [tag, spots] of [['crowd', [[0, -3.2], [0.7, -3.4], [-0.7, -3.4], [0.35, -4.1], [-0.35, -4.1], [1.0, -4.4], [-1.0, -4.4], [0, -4.9]]], ['spread', [[0, -3], [2.5, -4.5], [-2.5, -4.5], [0, -7]]]]) {
    await p.evaluate(spots => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const P = __dbg.player; P.set('idle'); P.pos.set(0, 0, 0); P.root.rotation.y = Math.PI; P.aimYaw = Math.PI; P.hp = P.maxHp;
      for (const [x, z] of spots) { const e = __dbg.spawnEnemy('ghoul'); e.pos.set(x, 0, z); e.lift.position.y = 0; e.set('idle'); e.hp = e.maxHp = 1e6; e.cd = 99; e.spd = 0; } }, spots);
    await step(10); await p.evaluate(() => { for (const e of __dbg.enemies) { e.set('chase'); e.cd = 99; e.spd = 0; } const P = __dbg.player; P.mana = 1e6; P.cds.s1 = 0; __dbg.press('s1'); });
    const cnt = () => p.evaluate(() => { let n = 0; __dbg.scene.traverse(o => { if (o.isMesh && o.geometry && o.geometry.parameters && o.geometry.parameters.height === 4.6 && o.visible) n++; }); return n; });
    let mx = 0; for (let i = 0; i < 40; i++) { await step(1); mx = Math.max(mx, await cnt()); if ([26, 29, 32, 36].includes(i)) await p.screenshot({ path: O + '_' + tag + '_' + i + '.png' }); }
    const dm = await p.evaluate(() => __dbg.enemies.map(e => Math.round(1e6 - e.hp)));
    console.log(tag, 'pillar meshes at most', mx, '| damage per target', dm.join(' ')); }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
