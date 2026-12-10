// try one parameter set (cmd/params.json): solve the shield arm + curls, scan all clips for intersections, render a grid of poses x views into raw/<tag>_*.png
const L = 'D:/claude-work/ashen-vale/game/tools/qa/gt_lib.js'; delete require.cache[require.resolve(L)]; const { grid, OUT } = require(L);
const P = JSON.parse(fs.readFileSync(OUT + 'cmd/params.json', 'utf8'));
const res = await p.evaluate(P => { const G = __gt, e = window.__e; G.hud(false); G.place(e, 2.2, 6.2, 0); G.studio(e); const r = P.shield ? G.solveShield(e, P.shield) : null; const t = G.tables.templar = G.tables.templar || {};
  for (const k of Object.keys(t)) if (/Hand(Thumb|Index|Middle|Ring|Pinky)/.test(k)) delete t[k];
  if (P.curlL) Object.assign(t, G.curl(e, 'L', P.curlL, G.mixName)); if (P.curlR) Object.assign(t, G.curl(e, 'R', P.curlR, G.mixName)); return { r, table: t, scan: P.scan === false ? null : G.scan(e) }; }, P);
fs.writeFileSync(OUT + 'cmd/last_table.json', JSON.stringify(res, null, 1));
const files = P.poses ? await grid(p, shot, P.tag, P.poses, P.views, P.clip || undefined) : [];
return JSON.stringify({ flex: res.r && res.r.flexDeg, elbow: res.r && res.r.elbow, hand: res.r && res.r.hand, center: res.r && res.r.center }) + '\n' + (res.scan ? Object.entries(res.scan).map(([k, v]) => k + ' blade ' + v.bladeHits + ' [' + v.where + '] body ' + JSON.stringify(v.body)).join('\n') : '') + '\n' + files.length + ' shots';
