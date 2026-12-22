// 12-23 audit C-6 (the Forgotten Knight from start to end): one real-speed run from the game camera, 30 fps mp4 - entrance cinematic, the fight (the hero
// strikes every 0.4 s), the rage at half health (his hp is set to 52 % at 6 s so the next blows cross it), then he is brought to 1 hp and killed; logs every
// change of his state and clip with the time, the rage moment, his death, the loot and the next wave. usage: node gbossrun.js outDir [query]
const { open } = require('./lib'); const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const out = process.argv[2] || '_qa/boss/run/'; fs.mkdirSync(out, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: process.argv[3] || '?fixed&hq', width: 1280, height: 720 });
  await p.evaluate(() => { __dbg.ui.begin(false); const P = __dbg.player; P.maxHp = P.hp = 1e7; }); await step(20);
  await p.evaluate(() => { __dbg.setWave(2); for (const e of __dbg.enemies) e.hp = 0; });
  let n = 0; for (; n < 60 && !(await p.evaluate(() => !!__dbg.boss)); n++) await step(10); console.log('boss after', n * 10, 'steps');
  const log = []; let f = 0, t = 0; const shot = async () => p.screenshot({ path: path.join(out, `f${String(f++).padStart(4, '0')}.png`) });
  const tick = async (fn) => { const r = await p.evaluate(fn => { const B = window.__B || __dbg.boss, P = __dbg.player; P.hp = P.maxHp; if (fn) (0, eval)(fn)(); if (!B) return { gone: true };
      return { st: B.st, clip: B.curName, inScene: !!B.root.parent, vis: B.vis !== false, hp: Math.round(B.hp / B.maxHp * 100), rage: !!B.enraged, cine: document.body.classList.contains('cine'), dead: B.st === 'dead' }; }, fn ? fn.toString() : null);
    const k = r.gone ? 'gone' : `${r.st}/${r.clip}${r.rage ? ' RAGE' : ''}${r.cine ? ' cine' : ''}${r.inScene === false ? ' REMOVED' : ''}`; if (!log.length || log[log.length - 1][1] !== k) log.push([t.toFixed(2), k, r.hp]); return r; };
  // entrance (up to 9 s)
  for (let i = 0; i < 540; i++) { const r = await tick(); await step(1, 1 / 60); t += 1 / 60; if (i % 2 === 0) await shot(); if (!r.cine && i > 30) break; }
  await p.evaluate(() => { const B = window.__B = __dbg.boss, P = __dbg.player; P.pos.copy(B.pos).add({ x: 2.6, y: 0, z: 2.0 }); });
  const face = `() => { const B = window.__B, P = __dbg.player; if (!B || B.hp <= 0) return; const y = Math.atan2(B.pos.x - P.pos.x, B.pos.z - P.pos.z); P.aimYaw = y; if (P.st !== 'atk') P.root.rotation.y = y; if (P.pos.distanceTo(B.pos) > 3.2) P.pos.lerp(B.pos, 0.02); }`;
  // fight 14 s; hp to 52 % at 6 s, to 1 at 14 s, then up to 9 s more for the death
  let i = 0; for (; i < 60 * 23; i++) { const fn = `() => { (${face})(); const B = window.__B; if (!B) return; ${'' }if (${i} === 360) B.hp = B.maxHp * 0.52; if (${i} === 840) B.hp = 1; if (${i} % 24 === 0 && B.st !== 'dead') __dbg.press('atk'); }`;
    const r = await tick(fn); await step(1, 1 / 60); t += 1 / 60; if (i % 2 === 0) await shot(); if (i > 840 + 60 * 7) break; }
  const end = await p.evaluate(() => ({ boss: !!__dbg.boss, body: !!(__B && __B.root.parent), loot: __dbg.drops ? __dbg.drops.length : null, wave: typeof __dbg.wave === 'function' ? __dbg.wave() : __dbg.wave, banner: (document.getElementById('banner') || {}).textContent || '' }));
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', '30', '-i', path.join(out, 'f%04d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '24', '-vf', 'scale=960:-2', out.replace(/[\\/]$/, '') + '.mp4']);
  for (const l of log) console.log(l.join('  ')); console.log('end', JSON.stringify(end), 'frames', f, 'errors', errs.length, errs.slice(0, 3)); await b.close(); })();
