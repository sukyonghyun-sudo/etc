// 12-22 user DM 17:49 '왜 손이 분리되서 붙어잇어' + 17:51 '대기자세에서는 아예 한쪽팔이 안보이네': are both arms and both hands seen, and is each hand on its forearm?
// Per pose (idle, run, each greatsword strike at wind-up top / hit / end of carry-through) and view (f front, s right side, b back, s2 left side, g the game's own camera):
//  - an ID render: each upper+lower arm and each hand (palm and fingers, gloves included) painted its own flat colour from the skin weights, everything else black;
//    visible share = its pixels with the body in place / its pixels drawn alone. An arm under 30 % of itself in both the front and the game view, or at 30 % in fewer than 2 of the 5 views = HIDDEN (from behind, arms holding a sword in front are hidden by the body, as they should be).
//  - wrist: the hand's turn off its forearm (deg; a wrist bends ~70-80) and the gap from the forearm's end to the palm (cm); elbow: the forearm's roll about its
//    length against the upper arm (deg; a forearm turns ~ +-90 from the elbow).
//  - photos of the whole figure from each view (sheet).  usage: node game/tools/qa/garms.js outDir tag "<query>" [def|setA|setB] [noshot]
const { open } = require('./lib'); const fs = require('fs');
const [, , O, TAG = 'cur', XQ = '', GN = 'def', NOSHOT = '', ONLY = ''] = process.argv; fs.mkdirSync(O, { recursive: true });
const GEAR = { def: { chest: 0 }, setA: { helm: 4, chest: 4, gloves: 3, boots: 3 }, setB: { helm: 5, chest: 5, gloves: 4, boots: 4 } };
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq&sets' + XQ, width: 1280, height: 720 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const P = __dbg.player; P.maxHp = P.hp = 1e7; }); await p.addStyleTag({ content: 'body > *:not(canvas){opacity:0 !important}' });
  await p.evaluate(g => { const u = __dbg.ui, E = u.EQ, base = JSON.parse(JSON.stringify(E.chest)); for (const k of ['helm', 'chest', 'gloves', 'boots']) { if (g[k] === undefined) { E[k] = null; continue; } E[k] = Object.assign(JSON.parse(JSON.stringify(base)), { base: k, v: g[k], rar: 2 }); } u.recalc(); }, GEAR[GN]);
  await step(10);
  const measure = () => p.evaluate(() => { const D = __dbg, T = D.THREE, P = D.player, tk = P.rig.tk, R = D.renderer, S = D.scene, cam = D.camera; P.root.updateMatrixWorld(true);
    const cls = {}; const add = (root, c, stopAt) => root.traverse(o => { if (o.isBone && !(o.uuid in cls)) cls[o.uuid] = c; });
    add(tk.palmR, 2); add(tk.palmL, 4); for (const [bn, c] of [[tk.upperarmR, 1], [tk.armR, 1], [tk.upperarmL, 3], [tk.armL, 3]]) { cls[bn.uuid] = c; for (const ch of bn.children) if (ch.isBone && !(ch.uuid in cls) && ch !== tk.armR && ch !== tk.armL) cls[ch.uuid] = c; }
    const COL = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 0, 1], [0, 1, 1]];
    const meshes = []; P.model.traverse(o => { if (o.isMesh && o.visible) meshes.push(o); }); if (P.rig.sword) P.rig.sword.traverse(o => { if (o.isMesh && o.visible && !meshes.includes(o)) meshes.push(o); });
    const saved = meshes.map(m => [m, m.material]), mats = new Map();
    for (const m of meshes) { const g = m.geometry; let mat; if (m.isSkinnedMesh && g.attributes.skinIndex) { const key = '__armcol_' + m.skeleton.uuid; if (!g.userData[key]) { const si = g.attributes.skinIndex, sw = g.attributes.skinWeight, n = si.count, col = new Float32Array(n * 3), bones = m.skeleton.bones;
          const cl = new Uint8Array(n); for (let i = 0; i < n; i++) { const acc = [0, 0, 0, 0, 0]; for (let j = 0; j < 4; j++) { const w = sw.getComponent(i, j); if (w <= 0) continue; const bn = bones[si.getComponent(i, j)]; acc[bn && bn.uuid in cls ? cls[bn.uuid] : 0] += w; } let best = 0; for (let c = 1; c < 5; c++) if (acc[c] > acc[best]) best = c; if (acc[best] < 0.5) best = 0; cl[i] = best; }
          g.userData[key] = [0, 1, 2, 3, 4].map(c => { const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { a.set(COL[cl[i]], i * 4); a[i * 4 + 3] = c === 0 || cl[i] === c ? 1 : 0; } return new T.BufferAttribute(a, 4); }); } m.userData.__ac = g.userData[key]; g.setAttribute('color', g.userData[key][0]); mat = new T.MeshBasicMaterial({ vertexColors: true, transparent: false, alphaTest: 0.5, side: T.DoubleSide }); } else mat = new T.MeshBasicMaterial({ color: 0x000000, side: T.DoubleSide });
      mats.set(m, mat); m.material = mat; }
    const hidden = []; S.traverse(o => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.visible && !meshes.includes(o)) { hidden.push(o); o.visible = false; } });
    const bg = S.background, fog = S.fog; S.background = new T.Color(0, 0, 0); S.fog = null; const rt = new T.WebGLRenderTarget(640, 360), buf = new Uint8Array(640 * 360 * 4), oldTM = R.toneMapping; R.toneMapping = T.NoToneMapping;
    const count = () => { R.setRenderTarget(rt); R.setClearColor(0x000000, 1); R.clear(); R.render(S, cam); R.readRenderTargetPixels(rt, 0, 0, 640, 360, buf); R.setRenderTarget(null); const c = [0, 0, 0, 0, 0];
      for (let i = 0; i < buf.length; i += 4) { const r = buf[i] > 128, g = buf[i + 1] > 128, bb = buf[i + 2] > 128; const k = r && !g && !bb ? 1 : r && g && !bb ? 2 : !r && !g && bb ? 3 : !r && g && bb ? 4 : 0; c[k]++; } return c; };
    const views = {}, ch = P.rig.chest.getWorldPosition(new T.Vector3()), camP = cam.position.clone(), camQ = cam.quaternion.clone(), asp = cam.aspect;
    cam.aspect = 640 / 360; cam.updateProjectionMatrix();
    for (const [n, a, up, d] of [['g', null], ['f', 0, 0.15, 2.6], ['s', 1.5708, 0.15, 2.6], ['b', Math.PI, 0.15, 2.6], ['s2', -1.5708, 0.15, 2.6]]) {
      if (a === null) { cam.position.copy(camP); cam.quaternion.copy(camQ); } else { const A = P.root.rotation.y + a; cam.position.set(ch.x + Math.sin(A) * d, ch.y + up, ch.z + Math.cos(A) * d); cam.lookAt(ch.x, ch.y - 0.12, ch.z); }
      cam.updateMatrixWorld(); const full = count(); const solo = [0, 0, 0, 0, 0];
      for (let c = 1; c < 5; c++) { for (const m of meshes) { if (m.userData.__ac) m.geometry.setAttribute('color', m.userData.__ac[c]); else m.visible = false; }   /* the part alone: every other fragment dropped (alpha 0 under alphaTest) */
        const cc = count(); solo[c] = cc[c]; for (const m of meshes) { if (m.userData.__ac) m.geometry.setAttribute('color', m.userData.__ac[0]); m.visible = true; } }
      views[n] = [1, 2, 3, 4].map(c => [full[c], solo[c]]); }
    cam.position.copy(camP); cam.quaternion.copy(camQ); cam.aspect = asp; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    R.toneMapping = oldTM; S.background = bg; S.fog = fog; for (const o of hidden) o.visible = true; for (const [m, mt] of saved) m.material = mt; for (const mt of mats.values()) mt.dispose(); rt.dispose();
    for (const m of meshes) if (m.userData.__ac) { if (!(saved.find(x => x[0] === m)[1].vertexColors)) m.geometry.deleteAttribute('color'); delete m.userData.__ac; }
    // wrist and elbow, against the visible arms' own bind
    const am = D.LOOK.arms.meshes.find(o => o.isSkinnedMesh), sk = am.skeleton, dq = bn => { const k = sk.bones.indexOf(bn), M = new T.Matrix4().multiplyMatrices(bn.matrixWorld, sk.boneInverses[k]), q = new T.Quaternion(); M.decompose(new T.Vector3(), q, new T.Vector3()); return q; };
    const tw = (qa, qb, ax) => { const r = qa.clone().multiply(qb.clone().invert()), pj = r.x * ax.x + r.y * ax.y + r.z * ax.z; let t = 2 * Math.atan2(pj, r.w) * 180 / Math.PI; if (t > 180) t -= 360; if (t < -180) t += 360; return t; };
    const arm = s => { const ua = tk['upperarm' + s], fa = tk['arm' + s], pa = tk['palm' + s], e = fa.children.find(c => c.isBone), qf = dq(fa), qp = dq(pa), qu = dq(ua);
      const turn = 2 * Math.acos(Math.min(1, Math.abs(qf.clone().invert().multiply(qp).w))) * 180 / Math.PI, ax = new T.Vector3().setFromMatrixPosition(e.matrixWorld).sub(new T.Vector3().setFromMatrixPosition(fa.matrixWorld)).normalize();
      const gap = new T.Vector3().setFromMatrixPosition(e.matrixWorld).distanceTo(new T.Vector3().setFromMatrixPosition(pa.matrixWorld)) * 100; return { turn: +turn.toFixed(0), gap: +gap.toFixed(1), roll: +tw(qf, qu, ax).toFixed(0) }; };
    return { views, R: arm('R'), L: arm('L') }; });
  const shoot = async name => { if (NOSHOT) return; await p.screenshot({ path: `${O}/${name}_g.png` });
    for (const [n, a] of [['f', 0], ['s', 1.5708], ['b', Math.PI], ['s2', -1.5708]]) { const at = await p.evaluate(a => { const P = __dbg.player, c = __dbg.camera, T = __dbg.THREE, ch = P.rig.chest.getWorldPosition(new T.Vector3()), A = P.root.rotation.y + a;
        c.position.set(ch.x + Math.sin(A) * 2.6, ch.y + 0.15, ch.z + Math.cos(A) * 2.6); const t = ch.clone(); t.y -= 0.35; c.lookAt(t); c.updateMatrixWorld(); __dbg.composer.render(); const s = t.clone().project(c); return [(s.x + 1) / 2 * innerWidth, (1 - s.y) / 2 * innerHeight]; }, a);
      const W = 560, H = 700, x = Math.max(0, Math.min(1280 - W, at[0] - W / 2)), y = Math.max(0, Math.min(720 - H, at[1] - H / 2)); await p.screenshot({ path: `${O}/${name}_${n}.png`, clip: { x, y, width: W, height: H } }); } };
  const M = {}; const atk = await p.evaluate(() => __dbg.ATK.map(a => ({ hit: a.hit, tB: a.sw.tB, tC: a.sw.tC })));
  const one = async lab => { M[lab] = await measure(); await shoot(`${TAG}_${GN}_${lab}`); };
  await p.evaluate(() => { const P = __dbg.player; P.root.rotation.y = P.aimYaw = 0.6; }); await step(90, 1 / 60); await one('idle');
  if (!ONLY) { await p.keyboard.down('w'); await step(50, 1 / 60); await one('run'); await p.keyboard.up('w'); await step(70, 1 / 60);
  for (const k of [0, 1, 2]) { await p.evaluate(() => { const P = __dbg.player; P.root.rotation.y = P.aimYaw = 0.6; }); await step(40, 1 / 60); await p.evaluate(k => { __dbg.player.combo = k; __dbg.strike(k); }, k); let at = 0;
    for (const [lab, t] of [['top', atk[k].hit - atk[k].tB], ['hit', atk[k].hit], ['thru', atk[k].hit + atk[k].tC]]) { const f = Math.round(t * 60); await step(f - at, 1 / 60); at = f; await one('s' + k + lab); }
    await step(70, 1 / 60); } }
  fs.writeFileSync(`${O}/${TAG}_${GN}_arms.json`, JSON.stringify(M)); let bad = 0; const NM = ['armR', 'handR', 'armL', 'handL'];
  for (const [k, v] of Object.entries(M)) { const vs = Object.entries(v.views).map(([n, a]) => n + ' ' + a.map(([f, s]) => s > 20 ? Math.round(100 * f / s) : '-').join('/')).join('  ');
    const flags = []; const sh = (n, i) => { const [f, s] = v.views[n][i]; return s > 40 ? f / s : null; }; for (const i of [0, 2]) { const fv = sh('f', i), gv = sh('g', i), nv = ['f', 's', 'b', 's2', 'g'].filter(n => sh(n, i) !== null && sh(n, i) >= 0.3).length; if ((fv === null || fv < 0.3) && (gv === null || gv < 0.3)) flags.push(NM[i] + ' hidden front+game'); else if (nv < 2) flags.push(NM[i] + ' seen in ' + nv + ' view'); }
    for (const i of [1, 3]) { if (!['f', 'b', 'g'].some(n => { const [f, s] = v.views[n][i]; return s > 20 && f / s >= 0.2; })) flags.push(NM[i] + ' hidden f/b/g'); }
    for (const s of ['R', 'L']) { if (v[s].turn > 90) flags.push('wrist' + s + ' ' + v[s].turn); if (v[s].gap > 1.5) flags.push('gap' + s + ' ' + v[s].gap); if (Math.abs(v[s].roll) > 120) flags.push('roll' + s + ' ' + v[s].roll); }
    bad += flags.length; console.log(k.padEnd(7), 'seen% armR/handR/armL/handL', vs, '| wrist R', v.R.turn, 'L', v.L.turn, 'gap', v.R.gap, v.L.gap, 'roll', v.R.roll, v.L.roll, flags.length ? ' <<< ' + flags.join(', ') : ''); }
  console.log(TAG, GN, 'flags', bad, 'errors', errs.length, errs.slice(0, 2)); await b.close(); })();
