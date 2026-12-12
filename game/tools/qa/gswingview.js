// Review frames of the hero's attack (no enemies, nothing in the way): the combo (attack held) or one tap, stepped at a fixed 1/30 s, each frame drawn from two fixed
// cameras (above-front like the game, and from the side) into one PNG per frame, then a contact sheet and an mp4.
// usage: node gswingview.js outDir [combo|tap|whirl|seq e.g. s1@0,dodge@0.65; also run@t stop@t hurt@t die@t] [frames=60] [every=2]
const { open } = require('./lib'); const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const out = process.argv[2], SC = process.argv[3] || 'combo', NF = +(process.argv[4] || 60), EV = +(process.argv[5] || 2);
(async () => { fs.mkdirSync(out, { recursive: true }); const { b, p, errs, step } = await open({ query: '?fixed&hq&nostart' + (process.env.XQ || ''), width: 1200, height: 600 });
  await p.evaluate(() => { const P = __dbg.player; __dbg.holdWaves(); for (const e of __dbg.enemies.splice(0)) e.remove(); P.maxHp = P.hp = 1e7; P.pos.set(0, 0, 0); P.vel.set(0, 0, 0); P.root.rotation.y = 0; P.st = 'idle'; P.mp = P.maxMp = 1e4; for (const k in P.cds) P.cds[k] = 0; });
  if (process.env.WPN) { await p.evaluate(v => { const u = __dbg.ui; for (let i = 0; i < 40 && !u.INV.find(i => i && i.base === 'weapon'); i++) u.give(4); const it = u.INV.find(i => i && i.base === 'weapon'); it.v = v; u.EQ.weapon = it; u.recalc(); __dbg.player.st = 'idle'; }, +process.env.WPN); await step(30); }   // WPN=6 mace, 9 scythe
  await step(20); await p.evaluate(z => { window.__zoom = z; }, +(process.env.ZOOM || 1));   // ZOOM=2: the game-view camera twice as far (whole arcs in frame)
  const draw = async (file) => p.evaluate(() => { const T = __dbg.THREE, R = __dbg.renderer, P = __dbg.player, S = __dbg.scene, c = new T.PerspectiveCamera(38, 1, 0.1, 80), W = R.domElement.width, H = R.domElement.height;
      const h = P.pos.clone().add(new T.Vector3(0, 0.9, 0.6)); R.setScissorTest(true); R.autoClear = true;
      const Z = window.__zoom || 1, views = [[new T.Vector3(1.9 * Z, 4.2 * Z, 3.9 * Z), 0], [new T.Vector3(4.6, 1.0, 0.6), 1]];
      for (const [off, i] of views) { c.position.copy(h).add(off); c.lookAt(h); c.aspect = (W / 2) / H; c.updateProjectionMatrix(); R.setViewport(i * W / 2, 0, W / 2, H); R.setScissor(i * W / 2, 0, W / 2, H); R.render(S, c); }
      R.setScissorTest(false); R.setViewport(0, 0, W, H); }).then(() => p.screenshot({ path: file, clip: { x: 0, y: 40, width: 1200, height: 500 } }));
  const act = SC === 'whirl' ? 's2' : 'atk', SEQ = SC.includes('@') ? SC.split(',').map(x => { const [k, t] = x.split('@'); return [k, Math.round(+t * 30)]; }) : null; let n = 0;   // seq mode: "s1@0,dodge@0.65" = presses at those times
  for (let i = 0; i < NF; i++) { if (SEQ) { for (const [k, f] of SEQ) if (f === i) { if (k === 'run') await p.keyboard.down('KeyS'); else if (k === 'stop') await p.keyboard.up('KeyS'); else if (k === 'hurt' || k === 'die') await p.evaluate(k => { const P = __dbg.player; if (k === 'die') P.maxHp = P.hp = 10; else P.iframe = 0; __dbg.hurt(k === 'die' ? 9999 : 60, P.pos.clone().add(new __dbg.THREE.Vector3(0, 0, 2))); }, k); else await p.evaluate(a => __dbg.press(a), k); } } else if (SC === 'combo' || i === 0) await p.evaluate(a => __dbg.press(a), act); await step(1, 1 / 30);
    if (i % EV === 0) await draw(path.join(out, `f${String(n++).padStart(4, '0')}.png`)); }
  const st = await p.evaluate(() => [__dbg.player.st, __dbg.player.combo]); console.log('end state', st);
  await b.close(); const base = out.replace(/[\\/]$/, '');
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(30 / EV), '-i', path.join(out, 'f%04d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', base + '.mp4']);
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', path.join(out, 'f%04d.png'), '-vf', 'scale=600:-1,tile=3x' + Math.ceil(n / 3), '-frames:v', '1', base + '_sheet.jpg']);
  console.log('frames', n, '→', base + '.mp4', base + '_sheet.jpg', 'errors', errs.length); })();
