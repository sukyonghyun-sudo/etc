// Close look at one enemy knocked down by the combo's slam: a camera beside the enemy follows it from the fall to standing up again. Frames every 2/30 s into a sheet and an mp4.
// usage: node gkdview.js outDir [ghoul|templar] [frames=105]
const { open } = require('./lib'); const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const out = process.argv[2], KIND = process.argv[3] || 'ghoul', NF = +(process.argv[4] || 105);
(async () => { fs.mkdirSync(out, { recursive: true }); const { b, p, errs, step } = await open({ query: '?fixed&hq&nostart', width: 900, height: 700 });
  await p.evaluate(K => { const P = __dbg.player; __dbg.holdWaves(); for (const e of __dbg.enemies.splice(0)) e.remove(); P.maxHp = P.hp = 1e7; P.pos.set(0, 0, 0); P.root.rotation.y = 0; P.st = 'idle';
    const e = __dbg.spawnEnemy(K); e.pos.set(0, 0, 2.4); e.maxHp = e.hp = 1e6; e.cd = 99; e.root.rotation.y = Math.PI; }, KIND);
  await step(75); let n = 0, st = '', log = [];
  for (let i = 0; i < NF; i++) { await p.evaluate(i => { if (i < 40) __dbg.press('atk'); for (const e of __dbg.enemies) e.cd = 99; }, i); await step(1, 1 / 30);
    const s = await p.evaluate(() => __dbg.enemies[0].st); if (s !== st) { log.push(`${(i / 30).toFixed(2)} ${s}`); st = s; }
    if (i >= 36 && i % 2 === 0) { await p.evaluate(() => { const T = __dbg.THREE, R = __dbg.renderer, e = __dbg.enemies[0], c = new T.PerspectiveCamera(36, 900 / 700, 0.1, 80); c.position.copy(e.pos).add(new T.Vector3(4.2, 1.8, 0.8)); c.lookAt(e.pos.x, 0.7, e.pos.z); R.render(__dbg.scene, c); });
      await p.screenshot({ path: path.join(out, `f${String(n++).padStart(3, '0')}.png`) }); } }
  console.log(KIND, 'states', log.join(' | ')); await b.close(); const base = out.replace(/[\\/]$/, '');
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', '15', '-i', path.join(out, 'f%03d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '23', base + '.mp4']);
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', path.join(out, 'f%03d.png'), '-vf', 'scale=300:-1,tile=6x' + Math.ceil(n / 6), '-frames:v', '1', base + '_sheet.jpg']);
  console.log('frames', n, 'errors', errs.length, errs.slice(0, 2)); })();
