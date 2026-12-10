// Close-up review of a hero clip played in place (default: the retargeted text-to-motion clips), as a frame strip from two angles.
// usage: node gmg.js outPrefix clipName [frames=8] [rotY=1.57]
const { open } = require('./lib'); const [, , out, clipN, NF = '8', RY = '1.5708'] = process.argv;
(async () => { const { b, p, errs, step, shot } = await open({ query: '?fixed&hq&closeup&nostart' }); const clip = { x: 290, y: 40, width: 700, height: 640 };
  const names = await p.evaluate(() => __dbg.player.tp.g.animations.map(a => a.name)); console.log('clips', names.join(' | '));
  for (const [tag, ry] of [['side', +RY], ['front', +RY - 1.5708]]) {
    await p.evaluate(({ ry, n }) => { const P = __dbg.player; P.maxHp = P.hp = 1e7; P.pos.set(2, 0, 4); P.vel.set(0, 0, 0); P.root.rotation.y = ry; P.st = 'qa'; P.play(n, true, 0, 0); }, { ry, n: clipN }); await step(4);
    const dur = await p.evaluate(() => __dbg.player.cur.getClip().duration);
    for (let i = 0; i < +NF; i++) { await p.evaluate(t => { const P = __dbg.player; P.cur.time = t; P.st = 'qa'; }, dur * i / +NF); await step(1, 0); await shot(`${out}_${tag}${i}.png`, clip); } }
  console.log('errors', errs.length, errs.slice(0, 3).join(' / ')); await b.close(); })();
