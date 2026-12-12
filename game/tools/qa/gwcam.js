// Shield monsters through the game's own camera (12-12 user DM 22:38): two templars and two wardens walk in from the far edge of the view and fight;
// every 5 frames a full-size picture and each one's screen box (projected from his feet and head). usage: node gwcam.js outDir [extra query]
const { open } = require('./lib'); const fs = require('fs'); const [, , O, XQ] = process.argv; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' + (XQ || ''), width: 1600, height: 900 }); await step(6);
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); __dbg.holdWaves(); const P = __dbg.player; P.maxHp = P.hp = 1e7; P.pos.set(0, 0, 0); for (const e of __dbg.enemies.splice(0)) e.remove(); }); await step(30);
  await p.evaluate(() => { const c = __dbg.camera, P = __dbg.player.pos; const f = new __dbg.THREE.Vector3(); c.getWorldDirection(f); f.y = 0; f.normalize(); const s = new __dbg.THREE.Vector3(-f.z, 0, f.x);
    [['templar', 9, -2.5], ['warden', 9.5, 2.5], ['templar', 7, 5.5], ['warden', 7, -5.5]].forEach(([k, d, x]) => { const e = __dbg.spawnEnemy(k); e.pos.set(P.x + f.x * d + s.x * x, 0, P.z + f.z * d + s.z * x); e.hp = e.maxHp = 1e6; }); }); await step(2);
  const log = [];
  for (let i = 0; i < 40; i++) { if (i % 8 === 5) await p.evaluate(c => __dbg.strike(c), (i >> 3) % 3); await step(5);
    const boxes = await p.evaluate(() => { const c = __dbg.camera, W = innerWidth, H = innerHeight, V = __dbg.THREE.Vector3;
      return __dbg.enemies.map(e => { const a = new V(e.pos.x, 0, e.pos.z).project(c), t = new V(e.pos.x, 2.3, e.pos.z).project(c); return { k: e.nm, clip: e.curName, st: e.st, vis: e.vis, x: Math.round((a.x + 1) / 2 * W), y0: Math.round((1 - t.y) / 2 * H), y1: Math.round((1 - a.y) / 2 * H) }; }); });
    await p.screenshot({ path: `${O}f${String(i).padStart(2, '0')}.png` }); log.push({ i, boxes }); }
  fs.writeFileSync(O + 'boxes.json', JSON.stringify(log)); console.log('errors', errs.length); await b.close(); })();
