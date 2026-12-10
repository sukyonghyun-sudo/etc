const L = 'D:/claude-work/ashen-vale/game/tools/qa/gs_lib.js'; delete require.cache[require.resolve(L)]; const { grid, sheet, OUT } = require(L);
await p.evaluate(fs.readFileSync('D:/claude-work/ashen-vale/game/tools/qa/gs_page.js', 'utf8'));
const cfg = JSON.parse(fs.readFileSync(OUT + 'cmd/try.json', 'utf8'));
await p.evaluate(c => { const G = __gt, e = window.__e; G.hud(false); G.place(e, 2.2, 6.2, 0); G.studio(e); G.labFix(e); G.labFix2(e); if (c.h) G.grip2.h = c.h; if (c.s) G.grip2.s = c.s; G.takeSeat(e, 'Walk', 0.3); }, cfg);
let out = '';
for (const mode of cfg.modes) { await p.evaluate(m => { __gt.grip2.on = m === 'after'; __gt.rig2.on = m === 'rigid'; }, mode); const files = await grid(p, shot, cfg.tag + '_' + mode, cfg.poses, cfg.views); out += sheet(cfg.tag + '_' + mode + '.png', cfg.cols || cfg.views.length * 2, cfg.sc || 0.6, files); }
return out;
