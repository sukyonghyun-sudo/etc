// 12-22 (K23): the hero's hands close up (camera 0.9 m from the middle of the two palms) at idle, run and each greatsword strike (wind-up top, hit, end), from the front,
// his right and his left, in the game's own render. To look at: is each hand on the end of its cuff, both fists round the hilt. usage: node game/tools/qa/ghandsclose.js outDir tag "<query>" [def|setA|setB]
const { open } = require('./lib'); const fs = require('fs');
const [, , O, TAG = 'cur', XQ = '', GN = 'def'] = process.argv; fs.mkdirSync(O, { recursive: true });
const GEAR = { def: { chest: 0 }, setA: { helm: 4, chest: 4, gloves: 3, boots: 3 }, setB: { helm: 5, chest: 5, gloves: 4, boots: 4 } };
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq&sets' + XQ, width: 1280, height: 720 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const P = __dbg.player; P.maxHp = P.hp = 1e7; }); await p.addStyleTag({ content: 'body > *:not(canvas){opacity:0 !important}' });
  await p.evaluate(g => { const u = __dbg.ui, E = u.EQ, base = JSON.parse(JSON.stringify(E.chest)); for (const k of ['helm', 'chest', 'gloves', 'boots']) { if (g[k] === undefined) { E[k] = null; continue; } E[k] = Object.assign(JSON.parse(JSON.stringify(base)), { base: k, v: g[k], rar: 2 }); } u.recalc(); }, GEAR[GN]);
  await step(10);
  const shoot = async lab => { for (const [n, a] of [['f', 0], ['r', 1.2], ['l', -1.2]]) { const at = await p.evaluate(a => { const P = __dbg.player, c = __dbg.camera, T = __dbg.THREE, tk = P.rig.tk; P.root.updateMatrixWorld(true);
        const m = new T.Vector3().setFromMatrixPosition(tk.palmR.matrixWorld).add(new T.Vector3().setFromMatrixPosition(tk.palmL.matrixWorld)).multiplyScalar(0.5), A = P.root.rotation.y + a;
        c.position.set(m.x + Math.sin(A) * 0.9, m.y + 0.2, m.z + Math.cos(A) * 0.9); c.lookAt(m); c.updateMatrixWorld(); __dbg.composer.render(); const s = m.clone().project(c); return [(s.x + 1) / 2 * innerWidth, (1 - s.y) / 2 * innerHeight]; }, a);
      const W = 480, H = 480, x = Math.max(0, Math.min(1280 - W, at[0] - W / 2)), y = Math.max(0, Math.min(720 - H, at[1] - H / 2)); await p.screenshot({ path: `${O}/${TAG}_${lab}_${n}.png`, clip: { x, y, width: W, height: H } }); } };
  const atk = await p.evaluate(() => __dbg.ATK.map(a => ({ hit: a.hit, tB: a.sw.tB, tC: a.sw.tC })));
  await p.evaluate(() => { const P = __dbg.player; P.root.rotation.y = P.aimYaw = 0.6; }); await step(90, 1 / 60); await shoot('idle');
  await p.keyboard.down('w'); await step(50, 1 / 60); await shoot('run'); await p.keyboard.up('w'); await step(70, 1 / 60);
  for (const k of [0, 1, 2]) { await p.evaluate(() => { const P = __dbg.player; P.root.rotation.y = P.aimYaw = 0.6; }); await step(40, 1 / 60); await p.evaluate(k => { __dbg.player.combo = k; __dbg.strike(k); }, k); let at = 0;
    for (const [lab, t] of [['top', atk[k].hit - atk[k].tB], ['hit', atk[k].hit], ['thru', atk[k].hit + atk[k].tC]]) { const f = Math.round(t * 60); await step(f - at, 1 / 60); at = f; await shoot('s' + k + lab); } await step(70, 1 / 60); }
  console.log(TAG, GN, 'errors', errs.length, errs.slice(0, 2)); await b.close(); })();
