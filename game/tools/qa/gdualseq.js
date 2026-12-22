// 12-23 dual blades: each strike as a row of frames, the whole hero from DIST m (front-high three-quarter, or VIEW=side|back|top), for contact sheets.
// usage: [AV_PAGE=...] [Q=&...] [VIEW=f|s|b|g] [DIST=3.4] [N=8] [STRIKES=0,1,2,3,4] [IDLE=1] node gdualseq.js outDir   (frames: outDir/s<k>_<i>.png, then tile with ffmpeg)
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2]; fs.mkdirSync(O, { recursive: true });
const DIST = +(process.env.DIST || 3.4), N = +(process.env.N || 8), V = { f: [0.35, 0.55, 1], s: [1, 0.35, 0.05], b: [-0.3, 0.5, -1], g: [0, 1.6, -0.9] }[process.env.VIEW || 'f'], STR = (process.env.STRIKES || '0,1,2,3,4').split(',').map(Number);
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' + (process.env.Q || ''), width: 420, height: 420 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(v => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; window.__gcam = new __dbg.THREE.PerspectiveCamera(40, 1, 0.05, 80);
    const u = __dbg.ui; for (let i = 0; i < 40 && !u.INV.find(i => i && i.base === 'weapon'); i++) u.give(4); const it = u.INV.find(i => i && i.base === 'weapon'); it.v = v; u.EQ.weapon = it; u.recalc(); const P = __dbg.player; P.pos.set(0, 0, 0); P.root.rotation.y = Math.PI; P.aimYaw = Math.PI; P.st = 'idle'; }, +(process.env.V || 12));
  await step(40);
  const shot = async n => { await p.evaluate(av => { const dir = av.slice(0, 3), D = av[3]; const P = __dbg.player, T = __dbg.THREE; P.root.updateMatrixWorld(true); const c = P.pos.clone().add(new T.Vector3(0, 1.05, 0)), ry = Math.PI;
      const w = new T.Vector3(Math.cos(ry) * dir[0] + Math.sin(ry) * dir[2], dir[1], -Math.sin(ry) * dir[0] + Math.cos(ry) * dir[2]).normalize(); __gcam.position.copy(c).addScaledVector(w, D); __gcam.lookAt(c); __dbg.renderer.render(__dbg.scene, __gcam); }, [V, DIST].flat());
    await p.screenshot({ path: `${O}/${n}.png` }); };
  if (process.env.IDLE) { await shot('idle'); await p.keyboard.down('KeyW'); await step(20); await shot('run'); await p.keyboard.up('KeyW'); await step(30); }
  for (const c of STR) { await p.evaluate(c => { const P = __dbg.player; P.pos.set(0, 0, 0); P.root.rotation.y = Math.PI; P.aimYaw = Math.PI; __dbg.strike(c); }, c); const a = await p.evaluate(() => { const a = __dbg.ATK[__dbg.player.combo]; return [a.hit, a.end]; });
    const T1 = a[0] + 0.25; let tt = 0; for (let i = 0; i < N; i++) { const t = T1 * i / (N - 1), fr = Math.max(0, Math.round((t - tt) * 60)); if (fr) await step(fr, 1 / 60); tt += fr / 60; await p.evaluate(() => { __dbg.player.pos.set(0, 0, 0); }); await shot(`s${c}_${i}`); } await step(50); }
  console.log('errors', errs.length, errs.slice(0, 4).join(' / ')); await b.close(); })();
