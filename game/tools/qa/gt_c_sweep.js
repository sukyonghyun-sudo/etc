// sweep a few shield parameters and count blade/body intersections per clip (no screenshots)
const base = JSON.parse(fs.readFileSync('D:/claude-work/ashen-vale/_qa/agent_templar/cmd/params.json', 'utf8')).shield; const vars = JSON.parse(fs.readFileSync('D:/claude-work/ashen-vale/_qa/agent_templar/cmd/sweep.json', 'utf8')); const rows = [];
for (const v of vars) { const P = Object.assign({}, base, v); const r = await p.evaluate(P => { const G = __gt, e = window.__e; const r = G.solveShield(e, P), s = G.scan(e); return { c: r.center, h: r.hand, fx: r.flexDeg, s: Object.entries(s).filter(([k]) => k !== 'Run').map(([k, x]) => k + ' ' + x.bladeHits + (x.where ? ' [' + x.where.split(' ').slice(0, 2).join(' ') + ']' : '') + ' ' + JSON.stringify(x.body)).join(' | ') }; }, P);
  rows.push(JSON.stringify(v) + ' center ' + r.c + ' hand ' + r.h + ' flex ' + r.fx + '\n    ' + r.s); }
return rows.join('\n');
