// R50 (12-22 audit D-003): boss whirl at the game camera, 60 frames a second, for a candidate spin speed. usage: node whvid.js outDir sp
const { open } = require('./lib'); const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const out = process.argv[2], SP = process.argv[3] || '1', CL = { x: 240, y: 40, width: 800, height: 600 };
(async () => { fs.mkdirSync(out, { recursive: true }); const { b, p, errs, step } = await open({ query: '?fixed&hq&nostart&whirlsp=' + SP, width: 1280, height: 720 });
  await p.evaluate(() => { const P = __dbg.player; __dbg.holdWaves(); for (const e of __dbg.enemies.splice(0)) e.remove(); P.maxHp = P.hp = 1e7; P.pos.set(0, 0, 0); P.vel.set(0, 0, 0); P.root.rotation.y = 0; P.st = 'idle';
    const e = __dbg.spawnEnemy('boss'); e.pos.set(0, 0, 4.5); e.maxHp = e.hp = 1e9; e.cd = 99; e.root.rotation.y = Math.PI; if (e.lift) e.lift.position.y = 0; window.__B = e; });
  await step(420); await p.evaluate(() => { __B.pos.set(0, 0, 4.0); __B.cd = 99; __dbg.whirlGo(__B); }); const has = await p.evaluate(() => !!__dbg.whirlGo);
  let n = 0; for (let i = 0; i < 180; i++) { if (i === 0 && !has) await p.evaluate(() => { __B.T.atks = []; }); await p.evaluate(() => { __dbg.player.hp = 1e7; }); await step(1, 1 / 60); await p.screenshot({ path: path.join(out, `f${String(n++).padStart(3, '0')}.png`), clip: CL }); }
  const st = await p.evaluate(() => [__B.st, __B.curName]); await b.close(); const base = out.replace(/[\\/]$/, '');
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', '60', '-i', path.join(out, 'f%03d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', base + '.mp4']);
  console.log('sp', SP, 'whirlGo', has, 'frames', n, 'end state', st, 'errors', errs.length, errs.slice(0, 2)); })();
