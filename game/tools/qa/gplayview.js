// What the player sees: the game's own camera, the hero comboing into enemies standing in front of him, one screenshot per 1/30 s, then a sheet and an mp4.
// usage: [KEY=atk|s1|s2|s3] [FAR=1 enemies beyond the hero] [X=240 Y=60 W=800 H=560 crop] node gplayview.js outDir [kind=ghoul] [frames=60] [n=3] [hp=1e6]
const { open } = require('./lib'); const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const KEY = process.env.KEY || 'atk', FAR = !!process.env.FAR, CL = { x: +(process.env.X || 240), y: +(process.env.Y || 60), width: +(process.env.W || 800), height: +(process.env.H || 560) };
const out = process.argv[2], KIND = process.argv[3] || 'ghoul', NF = +(process.argv[4] || 60), N = +(process.argv[5] || 3), HP = +(process.argv[6] || 1e6);
(async () => { fs.mkdirSync(out, { recursive: true }); const { b, p, errs, step } = await open({ query: '?fixed&hq&nostart', width: 1280, height: 720 });
  await p.evaluate(([K, N, HP, FAR]) => { const sg = FAR ? -1 : 1; const P = __dbg.player; __dbg.holdWaves(); for (const e of __dbg.enemies.splice(0)) e.remove(); P.maxHp = P.hp = 1e7; P.pos.set(0, 0, 0); P.vel.set(0, 0, 0); P.root.rotation.y = FAR ? Math.PI : 0; P.st = 'idle'; P.mp = P.maxMp = 1e4; for (const k in P.cds) P.cds[k] = 0;
    for (let i = 0; i < N; i++) { const e = __dbg.spawnEnemy(K); e.pos.set((i - (N - 1) / 2) * 1.2, 0, sg * (2.5 + (i % 2) * 0.5)); if (HP) e.maxHp = e.hp = HP; e.cd = 99; e.root.rotation.y = FAR ? 0 : Math.PI; } }, [KIND, N, HP, FAR]);
  await step(75); const log = []; let n = 0;
  for (let i = 0; i < NF; i++) { await p.evaluate(([i, K]) => { if (K === 'atk' ? i < 46 : i === 0) __dbg.press(K); for (const e of __dbg.enemies) e.cd = 99; }, [i, KEY]); await step(1, 1 / 30);
    await p.screenshot({ path: path.join(out, `f${String(n++).padStart(3, '0')}.png`), clip: CL }); }
  await b.close(); const base = out.replace(/[\\/]$/, '');
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', '30', '-i', path.join(out, 'f%03d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', base + '.mp4']);
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', path.join(out, 'f%03d.png'), '-vf', 'scale=400:-1,tile=4x' + Math.ceil(n / 4), '-frames:v', '1', '-update', '1', base + '_sheet.jpg']);
  console.log('frames', n, 'errors', errs.length, errs.slice(0, 2)); })();
