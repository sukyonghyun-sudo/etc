// The hero as a new game starts (12-12 user DM 20:34 "the game starts with him wearing something odd"): new game, starting gear untouched,
// the game camera and a close turn round him. usage: PAGE=game/index.html node gstartlook.js outDir
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2]; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: 960, height: 600, page: process.env.PAGE });
  await step(5); await p.screenshot({ path: O + 'title.png' }); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; });
  console.log(JSON.stringify(await p.evaluate(() => { const E = __dbg.ui.EQ; return Object.fromEntries(Object.entries(E).filter(([, v]) => v).map(([k, v]) => [k, v.name + ' v' + v.v])); })));
  for (const [n, yaw] of [['g', 2.6], ['gb', -0.6]]) { await p.evaluate(y => { const P = __dbg.player; P.root.rotation.y = y; P.aimYaw = y; }, yaw); await step(12); await p.screenshot({ path: O + n + '.png', clip: { x: 330, y: 130, width: 300, height: 300 } }); }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
