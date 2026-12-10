// Walk-only arm table (shield seat unchanged): sweep the upper-arm direction, report blade/knee clearance in the Walk clip
const vars = JSON.parse(fs.readFileSync('D:/claude-work/ashen-vale/_qa/agent_templar/cmd/walk.json', 'utf8')); const rows = [];
for (const v of vars) { const r = await p.evaluate(v => { const G = __gt, e = window.__e; G.studio(e); const P = Object.assign({ ref: ['Walk', 0.3], yaw: 8, pitch: 8, roll: 10, sy: 1, sz: 1 }, v); const r = G.solveArmSeatFixed(e, P); const a = e.tp.g.animations.find(a => a.name === 'Walk'), n = 24, bl = [], body = {};
    for (let k = 0; k < n; k++) { G.hold(e, 'Walk', a.duration * k / n); const c = G.check(e); if (c.blade) bl.push(k + '@' + c.blade); for (const s of c.body) { const [nm, d] = s.split(':'); body[nm] = Math.max(body[nm] || 0, +d); } } r.walk = bl.length + '/' + n + ' ' + bl.slice(0, 2).join(' ') + ' ' + JSON.stringify(body); return r; }, v);
  rows.push(JSON.stringify(v) + ' flex ' + r.flexDeg + ' twist ' + r.twistVsHingeDeg + ' elbow ' + r.elbow + ' hand ' + r.hand + ' center ' + r.center + ' normal ' + r.normal + '\n    Walk blade ' + r.walk + '\n    ' + JSON.stringify(r.table)); }
return rows.join('\n');
