// Neck lift debug (12-12 20:05): does the head joint have a position track, did the lift run. usage: node gneckdbg.js
const { open } = require('./lib');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&neck=0.5', width: 600, height: 400 }); await step(4);
  const r = await p.evaluate(() => { const pl = __dbg.player, hb = pl.rig && pl.rig.head; const out = { hasHead: !!hb, name: hb && hb.name, parentBone: !!(hb && hb.parent && hb.parent.isBone), parent: hb && hb.parent && hb.parent.name };
    const tr = new Set(); (pl.mx ? pl.mx._actions : []).forEach(a => a.getClip().tracks.forEach(t => { if (/head_025|spine_4/.test(t.name)) tr.add(t.name.replace(/^.*\//, '')); }));
    out.tracks = [...tr]; out.pos = hb && hb.position.toArray().map(x => +x.toFixed(4)); return out; });
  console.log(JSON.stringify(r), 'errors', errs.length); await b.close(); })();
