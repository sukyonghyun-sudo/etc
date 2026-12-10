// Records a short fixed-step clip of combat for review (30 fps PNG frames, then encoded with ffmpeg): four enemies in front, the attack held through the
// combo, then Whirlwind. usage: node gclip.js outDir [scenario=combo|whirl|tap] [query=?fixed&hq&nostart (game camera)]
const { open } = require('./lib'); const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const out = process.argv[2], SC = process.argv[3] || 'combo', Q = process.argv[4] || '?fixed&hq&nostart';
(async () => { fs.mkdirSync(out, { recursive: true }); const { b, p, errs, step } = await open({ query: Q }); const clip = { x: 330, y: 40, width: 620, height: 560 };
  await p.evaluate(() => { const P = __dbg.player; __dbg.holdWaves(); for (const e of __dbg.enemies.splice(0)) e.remove(); P.maxHp = P.hp = 1e7; P.pos.set(2, 0, 4); P.vel.set(0, 0, 0); P.root.rotation.y = Math.PI / 2; P.st = 'idle'; for (const k in P.cds) P.cds[k] = 0; P.mp = 1e4; P.maxMp = 1e4;
    const ks = ['templar', 'ghoul', 'templar', 'ghoul']; ks.forEach((k, i) => { const e = __dbg.spawnEnemy(k); e.pos.set(4.6 + (i % 2) * 0.9, 0, 3.0 + i * 0.7); e.maxHp = e.hp = 1e6; e.cd = 99; }); });
  await step(75, 1 / 30);   // let them rise
  await p.evaluate(() => { for (const e of __dbg.enemies) { e.cd = 99; } });
  let n = 0; const frame = async () => { await p.screenshot({ path: path.join(out, `f${String(n++).padStart(4, '0')}.png`), clip }); };
  const plan = SC === 'whirl' ? [['s2', 1], ['none', 70]] : SC === 'tap' ? [['atk', 1], ['none', 40]] : [['atk', 60], ['none', 20], ['s2', 1], ['none', 70]];
  for (const [act, k] of plan) for (let i = 0; i < k; i++) { if (act !== 'none') await p.evaluate(a => { __dbg.press(a); for (const e of __dbg.enemies) e.cd = 99; }, act); else await p.evaluate(() => { for (const e of __dbg.enemies) e.cd = 99; }); await step(1, 1 / 30); await frame(); }
  await b.close(); const mp4 = out.replace(/[\\/]$/, '') + '.mp4';
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', '30', '-i', path.join(out, 'f%04d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', mp4]);
  console.log('frames', n, '→', mp4, 'errors', errs.length); })();
