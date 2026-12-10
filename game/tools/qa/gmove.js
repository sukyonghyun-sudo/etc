// Hero movement in play, frame by frame: guard idle, run, braking stop, roll out of a run, a light hit and a heavy stagger. Optional every-frame capture for a video.
// usage: node gmove.js outDir [video=0] [query]
const { open } = require('./lib'); const fs = require('fs'); const [, , out, VID = '0', Q = '?fixed&hq&closeup&nostart'] = process.argv; fs.mkdirSync(out, { recursive: true });
(async () => { const { b, p, errs, step, shot } = await open({ query: Q }); const clip = { x: 240, y: 20, width: 800, height: 680 }; let k = 0; const vid = VID === '1';
  const S = async (tag, n, every) => { for (let i = 0; i < n; i++) { await step(every); await shot(`${out}/${vid ? 'v' : tag}${String(vid ? k++ : i).padStart(4, '0')}.png`, vid ? undefined : clip); } };
  await p.evaluate(() => { const P = __dbg.player; __dbg.holdWaves(); P.maxHp = P.hp = 1e7; P.pos.set(2, 0, 4); P.vel.set(0, 0, 0); P.root.rotation.y = Math.PI / 2; for (const e of __dbg.enemies.splice(0)) e.remove(); }); await step(30);
  const e = vid ? 1 : 3; await S('idle', vid ? 30 : 4, vid ? 1 : 8);
  await p.keyboard.down('d'); await S('run', vid ? 45 : 8, vid ? 1 : 3); await p.keyboard.up('d'); await S('stop', vid ? 30 : 8, vid ? 1 : 2);
  await p.keyboard.down('a'); await step(vid ? 0 : 20); if (vid) await S('x', 20, 1); await p.evaluate(() => __dbg.press('dodge')); await S('roll', vid ? 24 : 10, vid ? 1 : 2); await p.keyboard.up('a'); await S('x', vid ? 20 : 0, 1); await step(20);
  await p.evaluate(() => { const P = __dbg.player; __dbg.hurt(30, P.pos.clone().add(P.fwd().multiplyScalar(2))); }); await S('hit', vid ? 24 : 6, vid ? 1 : 2); await step(20);
  await p.evaluate(() => { const P = __dbg.player; __dbg.hurt(150, P.pos.clone().add(new __dbg.THREE.Vector3(2, 0, 0))); }); await S('stag', vid ? 30 : 8, vid ? 1 : 2);
  console.log('errors', errs.length, errs.slice(0, 3).join(' / ')); await b.close(); })();
