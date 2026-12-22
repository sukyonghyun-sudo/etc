// R52 (12-23): an enemy's attacks from a fixed side camera (hero at 0, enemy 2.2 m away at +x, camera on -z looking along +z), 60 frames a second,
// to see what the game camera hides: how high a blow is raised, where it ends relative to the hero, how far the body throws itself. Same set-up as gatkvid.js.
// usage: node gatkside.js outDir kind [frames=240] [query] [dist=5.5]   (dist < 0: camera on the +z side; env PIN=x keeps the enemy at x m, for casters that back off)
const { open } = require('./lib'); const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const out = process.argv[2], K = process.argv[3] || 'warden', NF = +(process.argv[4] || 240), XQ = process.argv[5] || '', DI = +(process.argv[6] || 5.5);
(async () => { fs.mkdirSync(out, { recursive: true }); const { b, p, errs, step } = await open({ query: '?fixed&hq&nostart' + XQ, width: 960, height: 540 });
  await p.evaluate(K => { const P = __dbg.player; __dbg.holdWaves(); for (const e of __dbg.enemies.splice(0)) e.remove(); P.maxHp = P.hp = 1e7; P.pos.set(0, 0, 0); P.vel.set(0, 0, 0); P.root.rotation.y = Math.PI / 2; P.st = 'idle';
    const MB = { gwarden: 'warden', gflag: 'flagellant', gchoir: 'choir', exec: 'knight', ghoulking: 'ghoul', abbot: 'apostate' }; const e = MB[K] ? __dbg.spawnEnemy(MB[K], K) : __dbg.spawnEnemy(K); e.pos.set(2.4, 0, 0); e.maxHp = e.hp = 1e9; e.cd = 99; e.root.rotation.y = -Math.PI / 2; if (e.lift) e.lift.position.y = 0; window.__E = e;
    window.__side = D => { const T = __dbg.THREE, R = __dbg.renderer, c = window.__sc || (window.__sc = new T.PerspectiveCamera(32, 16 / 9, 0.05, 120)); const m = new T.Vector3(__E.pos.x * 0.5, 1.0 * (__E.sc0 || 1) * (__E.mb ? 1.5 : 1), 0);
      c.position.set(m.x, m.y + 0.35, -D); c.lookAt(m); R.setRenderTarget(null); R.setScissorTest(false); R.render(__dbg.scene, c); }; }, K);
  if (process.env.PIN) await p.evaluate(x => { window.__PIN = x; }, +process.env.PIN); await step(240); await p.evaluate(() => { __E.pos.set(window.__PIN || 2.2, 0, 0); __E.cd = 0; __E.set('chase'); });
  let n = 0; for (let i = 0; i < NF; i++) { await p.evaluate(() => { __dbg.player.hp = 1e7; __dbg.player.pos.set(0, 0, 0); if (window.__PIN) __E.pos.set(__PIN, __E.pos.y, 0); }); await step(1, 1 / 60); await p.evaluate(D => __side(D), DI); await p.screenshot({ path: path.join(out, `f${String(n++).padStart(3, '0')}.png`) }); }
  await b.close(); const base = out.replace(/[\\/]$/, '');
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', '60', '-i', path.join(out, 'f%03d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', base + '.mp4']);
  console.log(K, 'frames', n, 'errors', errs.length, errs.slice(0, 2)); })();
