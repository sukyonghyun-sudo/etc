// extra views of the current pose tables (cmd/views.json: { tag, poses, views, clip })
const L = 'D:/claude-work/ashen-vale/game/tools/qa/gt_lib.js'; delete require.cache[require.resolve(L)]; const { grid, OUT } = require(L);
const P = JSON.parse(fs.readFileSync(OUT + 'cmd/views.json', 'utf8')); const files = await grid(p, shot, P.tag, P.poses, P.views, P.clip || undefined); return files.length + ' shots';
