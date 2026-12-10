// node-side helpers for the pose lab commands
const OUT = 'D:/claude-work/ashen-vale/_qa/agent_templar/';
// views: [{ name, az, dist, h, el, fov, side }] or [{ name, on: 'bone or mesh name / regex source', az, dist, fov, el }]   poses: [{ name, clip, t }]  -> files OUT + raw/tag_pose_view.png ; returns the list
async function grid(p, shot, tag, poses, views, clip = { x: 340, y: 0, width: 600, height: 720 }) { const files = [];
  for (const po of poses) for (const v of views) { await p.evaluate(([po, v]) => { const G = __gt, e = window.__e; G.hold(e, po.clip, po.t);
      if (v.on) { let o = null; const re = new RegExp(v.on); e.model.traverse(x => { if (!o && re.test(x.name)) o = x; }); G.camOn(e, o, v.az, v.dist, v.fov ?? 30, v.el ?? 0); } else G.camAt(e, v.az, v.dist, v.h ?? 1.0, v.el ?? 0, v.fov ?? 30, v.side ?? 0); }, [po, v]);
    const f = OUT + 'raw/' + tag + '_' + po.name + '_' + v.name + '.png'; await shot(f, clip); files.push(f); } return files; }
module.exports = { OUT, grid };
