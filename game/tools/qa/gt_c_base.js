// baseline look of the current enemy (window.__e) in a few clips, front / 3-4 / side
const L = 'D:/claude-work/ashen-vale/game/tools/qa/gt_lib.js'; delete require.cache[require.resolve(L)]; const { grid, OUT } = require(L);
const tag = fs.readFileSync(OUT + 'cmd/tag.txt', 'utf8').trim();
await p.evaluate(() => { __gt.hud(false); __gt.place(window.__e, 2.2, 6.2, 0); });
const k = await p.evaluate(() => window.__e.kind); const big = k === 'boss' ? 1.9 : 1;
const poses = [{ name: 'idle', clip: 'Idle', t: 1.0 }, { name: 'walk', clip: 'Walk', t: 0.3 }];
const views = [{ name: 'front', az: 0, dist: 4.6 * big, h: 1.0 * big }, { name: 'q', az: 50, dist: 4.6 * big, h: 1.0 * big }, { name: 'side', az: 90, dist: 4.6 * big, h: 1.0 * big }, { name: 'back', az: 200, dist: 4.6 * big, h: 1.0 * big }];
return (await grid(p, shot, tag, poses, views)).join('\n');
