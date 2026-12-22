// 12-23 dual blades: the five-strike chain at real speed from the game camera (60 frames a second, mp4) against standing foes, attack held down; logs every blade
// contact (which hand, when against the impact, what it hit) and the damage dealt.  usage: [AV_PAGE=..] [WIDE=1] node gdualvid.js outDir [frames=300] [kind=ghoul] [n=3] [query]
const { open } = require('./lib'); const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const out = process.argv[2], NF = +(process.argv[3] || 300), K = process.argv[4] || 'ghoul', NE = +(process.argv[5] || 3), XQ = process.argv[6] || '', CL = process.env.WIDE ? { x: 0, y: 0, width: 1280, height: 720 } : { x: 400, y: 150, width: 480, height: 480 };
(async () => { fs.mkdirSync(out, { recursive: true }); const { b, p, errs, step } = await open({ query: '?fixed&hq&nostart' + XQ, width: 1280, height: 720 });
  await p.evaluate(([K, NE]) => { const P = __dbg.player, u = __dbg.ui; __dbg.holdWaves(); for (const e of __dbg.enemies.splice(0)) e.remove();
    for (let i = 0; i < 40 && !u.INV.find(i => i && i.base === 'weapon'); i++) u.give(4); const it = u.INV.find(i => i && i.base === 'weapon'); it.v = 12; u.EQ.weapon = it; u.recalc();
    P.maxHp = P.hp = 1e7; P.pos.set(0, 0, 0); P.vel.set(0, 0, 0); P.root.rotation.y = Math.PI / 2; P.aimYaw = Math.PI / 2; P.st = 'idle'; window.__E = [];
    for (let i = 0; i < NE; i++) { const e = __dbg.spawnEnemy(K), a = (i - (NE - 1) / 2) * 0.7; e.pos.set(2.0 * Math.cos(a), 0, 2.0 * Math.sin(a)); e.maxHp = e.hp = 1e9; e.cd = 99; e.root.rotation.y = -Math.PI / 2 - a; __E.push(e); } }, [K, NE]);
  await step(200); await p.evaluate(() => { for (const e of __E) { e.cd = 99; e.hp = e.maxHp; } __dbg.SWP.log = []; window.__dmg0 = __E.map(e => e.hp); });
  let n = 0; for (let i = 0; i < NF; i++) { await p.evaluate(([i, NF]) => { const P = __dbg.player; P.hp = 1e7; for (const e of __E) e.cd = 99; if (i < NF - 90 && i % 6 === 0) __dbg.press("atk"); }, [i, NF]); await step(1, 1 / 60); await p.screenshot({ path: path.join(out, `f${String(n++).padStart(3, '0')}.png`), clip: CL }); }
  const log = await p.evaluate(() => ({ hits: __dbg.SWP.log, dmg: __E.map((e, i) => Math.round(__dmg0[i] - e.hp)) }));
  await b.close(); const base = out.replace(/[\\/]$/, '');
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', '60', '-i', path.join(out, 'f%03d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', base + '.mp4']);
  console.log(JSON.stringify(log.hits.map(h => `${h.hand || 'R'}${h.d >= 0 ? '+' : ''}${h.d}@${h.at}:${h.kind}${h.i}`))); console.log('damage', log.dmg.join(' '), 'frames', n, 'errors', errs.length, errs.slice(0, 2)); })();
