// R199 (K196): in a boss's entrance his name must not lie over his body, in a wide window, on a phone held sideways and on one held upright; the name must be whole inside the picture and he must be in it from head to waist.
// node game/tools/qa/gcinename.js [query] ("&cinemid" = as before: FAIL)
const { open } = require('./lib'); const Q = process.argv[2] || '';
const IDS = ['fknight', 'gwarden', 'gchoir', 'gflag', 'gbell', 'gbloat', 'ghang', 'gwax', 'gcrow'];
(async () => { let bad = 0;
  for (const [w, h, ph] of [[1280, 720], [844, 390, 1], [390, 844, 1]]) {
    const { b, p, errs, step } = await open({ query: '?fixed&auto&nosave' + Q, width: w, height: h, ctxOpts: ph ? { hasTouch: true, isMobile: true } : {} });
    for (const id of IDS) {
      await p.evaluate(() => { const D = __dbg, P = D.player; for (const e of [...D.enemies]) e.remove(); D.enemies.length = 0; D.setWave(17); D.holdWaves(); P.pos.set(0, 0, 2); P.hp = P.maxHp; P.iframe = 9; });
      await step(60); await p.evaluate(id => { const D = __dbg; D.player.hp = D.player.maxHp; D.cineReset(); window.B = id === 'fknight' ? D.spawnEnemy('boss') : D.spawnEnemy(D.bx.MB[id].kind, id); }, id);
      let worst = 0, off = 0, on = 0;
      for (const n of [44, 14, 14, 24]) { await step(n); const r = await p.evaluate(() => { const D = __dbg; if (!document.body.classList.contains('cine') || document.getElementById('cine').style.opacity === '0') return null;   /* K208: the name is gone, the camera is on its way back to the hero */ D.camera.updateMatrixWorld(true); B.root.updateWorldMatrix(true, true);
        const box = [1e9, 1e9, -1e9, -1e9], v = B.pos.clone(); B.model.traverse(o => { if (!o.isBone) return; v.setFromMatrixPosition(o.matrixWorld).project(D.camera); const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight; box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); });
        const rg = document.createRange(), R = [...document.querySelectorAll('#cine .a, #cine .b')].map(q => { rg.selectNodeContents(q); const c = rg.getBoundingClientRect(); return [c.left, c.top, c.right, c.bottom]; }); let ov = 0, out = 0;
        for (const c of R) { ov = Math.max(ov, Math.max(0, Math.min(c[2], box[2]) - Math.max(c[0], box[0])) * Math.max(0, Math.min(c[3], box[3]) - Math.max(c[1], box[1])) / ((c[2] - c[0]) * (c[3] - c[1]))); if (c[0] < 4 || c[2] > innerWidth - 4) out = 1; }
        const mid = (box[0] + box[2]) / 2; return [ov, out || mid < innerWidth * 0.2 || mid > innerWidth * 0.85 || box[1] < 0 ? 1 : 0]; }); if (!r) continue; on++; worst = Math.max(worst, r[0]); off += r[1]; }
      const ok = on >= 2 && worst < 0.02 && !off; if (!ok) bad++; console.log(ok ? 'OK  ' : 'FAIL', w + 'x' + h, id, 'name over the body', (worst * 100).toFixed(0) + ' %', 'outside', off, 'seen', on); await step(140); }
    if (errs.length) { bad++; console.log('errors', errs.slice(0, 2)); } await b.close(); }
  console.log(bad ? 'FAIL' : 'PASS'); process.exit(bad ? 1 : 0); })().catch(e => { console.log('FAIL', e); process.exit(1); });
