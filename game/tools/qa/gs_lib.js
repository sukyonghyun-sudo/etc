const OUT = 'D:/claude-work/ashen-vale/_qa/agent_sword/';
async function grid(p, shot, tag, poses, views, clip = { x: 340, y: 0, width: 600, height: 720 }) { const files = [];
  for (const po of poses) for (const v of views) { await p.evaluate(([po, v]) => { const G = __gt, e = window.__e; G.hold(e, po.clip, po.t);
      if (v.on) { let o = null; const re = new RegExp(v.on); e.model.traverse(x => { if (!o && re.test(x.name)) o = x; }); G.camOn(e, o, v.az, v.dist, v.fov ?? 30, v.el ?? 0); } else G.camAt(e, v.az, v.dist, v.h ?? 1.0, v.el ?? 0, v.fov ?? 30, v.side ?? 0); }, [po, v]);
    const f = OUT + 'raw/' + tag + '_' + po.name + '_' + v.name + '.png'; await shot(f, clip); files.push([tag + ' ' + po.name + ' ' + v.name, f]); } return files; }
const sheet = (name, cols, sc, files) => require('child_process').execFileSync('python', ['D:/claude-work/ashen-vale/game/tools/qa/gt_sheet.py', OUT + name, String(cols), String(sc), ...files.map(([l, f]) => l + '=' + f)], { env: { ...process.env, PYTHONUTF8: '1' } }).toString();
module.exports = { OUT, grid, sheet };
