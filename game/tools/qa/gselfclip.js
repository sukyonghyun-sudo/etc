// 12-23 audit C-7 (clipping): does an armed enemy's weapon pass through its OWN body (legs, hips, belly, chest, head) while it attacks, walks or stands?
// Body: one capsule per leg/spine/neck/head bone, from the bone to its next body bone (or, at a chain's end, past the middle of its own vertices); its radius is
// the median distance of the skin vertices that bone mostly moves (taken once, in the idle pose, then carried with the bone). Arms are left out (a fist is
// meant to touch its weapon). Weapon: wpnmeas_page.js's line (handle end P0 -> head), sampled from 12 cm past the right fist to the head (the blade/shaft
// the hand does not cover). Each frame (1/60 s, real play, the hero 2 m in front): the deepest any sample sinks into any capsule (cm) and which bone.
// usage: node gselfclip.js [kinds] [query]   env SHOTS=dir (a side picture at each clip's deepest frame; VIEWS=1 adds back, left and top), DEPTH=3 (cm counted as clipping)
const { open } = require('./lib'); // env INSIDE=1: on frames deeper than 3 cm, how many of 9 weapon points are inside the body mesh (6 rays, >= 4 cross it an odd number of times)
 const fs = require('fs'), path = require('path'); const [, , KS, XQ] = process.argv;
const KINDS = (KS || 'templar,knight,exec,boss,warden,bellringer,flagellant,digger').split(','), SH = process.env.SHOTS, DEPTH = +(process.env.DEPTH || 3); if (SH) fs.mkdirSync(SH, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed' + (XQ || ''), width: 640, height: 480 }); await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(fs.readFileSync(path.join(__dirname, 'wpnmeas_page.js'), 'utf8')); if (process.env.INSIDE) await p.evaluate(() => { window.__INSIDE = 1; }); if (process.env.FOCUS) await p.evaluate(() => { window.__FOCUS = 1; });   // FOCUS=1: the VIEWS look at the deepest weapon point from 1.2 m
  await p.evaluate(() => { const T = __dbg.THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
    const BODY = /(hips|pelvis|spine|chest|torso|abdomen|belly|neck|head|upleg|thigh|leg|calf|shin|knee|foot)/i, NOT = /(arm|hand|wrist|finger|thumb|index|middle|ring|pinky|shoulder|clav|collar|end$|_end|ik|ctrl|pole|eye|jaw|tongue|hair|cape|cloth|toe|weapon|sword|twist|helper|nub)/i;
    window.__body = e => { e.root.updateMatrixWorld(true); const bones = []; e.model.traverse(o => { if (o.isBone && BODY.test(o.name) && !NOT.test(o.name.replace(/_\d+$/, '').replace(/hips_ctrl/i, 'hips'))) bones.push(o); });
      const set = new Set(bones), verts = new Map(); bones.forEach(bn => verts.set(bn, []));
      e.model.traverse(o => { if (!o.isSkinnedMesh || !o.visible) return; o.skeleton.update(); const si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight, n = o.geometry.attributes.position.count, step = Math.max(1, Math.floor(n / 20000));
        for (let i = 0; i < n; i += step) { let bi = -1, bw = 0; for (let c = 0; c < 4; c++) { const w = sw.getComponent(i, c); if (w > bw) { bw = w; bi = si.getComponent(i, c); } } const bn = o.skeleton.bones[bi]; if (bw < 0.5 || !set.has(bn)) continue; verts.get(bn).push(o.getVertexPosition(i, V()).applyMatrix4(o.matrixWorld)); } });
      const caps = []; for (const bn of bones) { const vs = verts.get(bn); if (vs.length < 12) continue; const a = V().setFromMatrixPosition(bn.matrixWorld); let ch = null; bn.traverse(o => { if (!ch && o !== bn && set.has(o)) ch = o; });
        let bpt; if (ch) bpt = V().setFromMatrixPosition(ch.matrixWorld); else { const c = V(); vs.forEach(v => c.add(v)); c.multiplyScalar(1 / vs.length); bpt = c.clone().add(c.clone().sub(a).multiplyScalar(0.6)); }
        const seg = (q) => { const ab = bpt.clone().sub(a), t = Math.max(0, Math.min(1, q.clone().sub(a).dot(ab) / (ab.lengthSq() || 1e-9))); return q.distanceTo(a.clone().addScaledVector(ab, t)); };
        const ds = vs.map(seg).sort((x, y) => x - y), r = ds[Math.floor(ds.length * 0.5)]; if (!(r > 0.01)) continue;
        caps.push({ bn, la: bn.worldToLocal(a.clone()), lb: bn.worldToLocal(bpt.clone()), r, name: bn.name }); }
      return caps; };
    window.__clipDepth = (e, S, C) => { const m = __meas(e, S); if (!m) return null; const P0 = V(...m.P0), A = V(...m.A), tip = V(...m.tip), L = m.L; const F = S.fR ? S.fR.map(x => V().setFromMatrixPosition(x.matrixWorld)) : null;
      const hR = V().setFromMatrixPosition(S.hR.matrixWorld), fist = F ? F[0].clone().add(F[1]).add(F[2]).add(F[3]).multiplyScalar(0.25) : hR; const t0 = Math.min(L, Math.max(0, fist.clone().sub(P0).dot(A) + 0.12));
      let best = { d: -1e9, name: '' }; const W = C.map(c => ({ a: c.bn.localToWorld(c.la.clone()), b: c.bn.localToWorld(c.lb.clone()), r: c.r, name: c.name }));
      for (let i = 0; i <= 16; i++) { const q = P0.clone().addScaledVector(A, t0 + (L - t0) * i / 16); for (const c of W) { const ab = c.b.clone().sub(c.a), t = Math.max(0, Math.min(1, q.clone().sub(c.a).dot(ab) / (ab.lengthSq() || 1e-9))), d = c.r - q.distanceTo(c.a.clone().addScaledVector(ab, t)); if (d > best.d) best = { d, name: c.name, at: +((t0 + (L - t0) * i / 16) / L).toFixed(2) }; } }
      const out = { d: +(best.d * 100).toFixed(1), bone: best.name, at: best.at }; window.__deep = P0.clone().addScaledVector(A, L * best.at);
      if (window.__INSIDE && best.d > 0.03) { const rc = new T.Raycaster(), D = [V(1, 0, 0), V(-1, 0, 0), V(0, 1, 0), V(0, -1, 0), V(0, 0, 1), V(0, 0, -1)], body = []; e.model.traverse(o => { if (o.isSkinnedMesh && o.visible && !S.parts.some(pp => pp.o === o && !pp.idx)) body.push(o); });
        let ins = 0, tot = 0; for (let i = 0; i <= 16; i += 2) { const q = P0.clone().addScaledVector(A, t0 + (L - t0) * i / 16); let odd = 0; for (const d of D) { rc.set(q, d); rc.far = 3; const hs = rc.intersectObjects(body, false).filter(h => !S.parts.some(pp => pp.idx && pp.o === h.object && pp.set && h.face && pp.set.has(h.face.a))); if (hs.length % 2) odd++; } tot++; if (odd >= 4) ins++; }
        out.inside = `${ins}/${tot}`; }
      return out; }; });
  const ALL = {}; let n3 = 0;
  for (const k of KINDS) {
    const info = await p.evaluate(k => { for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const MBK = { exec: 'knight', gwarden: 'warden', gflag: 'flagellant' }; const e = MBK[k] ? __dbg.spawnEnemy(MBK[k], k) : __dbg.spawnEnemy(k);
      e.pos.set(0, 0, 2.6); e.root.rotation.y = Math.PI; e.hp = e.maxHp = 1e9; e.set('chase'); e.lift.position.y = 0; e.cd = 99; window.__E = e; __dbg.player.pos.set(0, 0, 0.6); return { atks: (e.T.atks || []).map(a => a.n) }; }, k);
    for (let i = 0; i < 40; i++) { await step(1, 1 / 60); await p.evaluate(() => { __E.pos.set(0, 0, 2.6); __E.cd = 99; }); }
    const nc = await p.evaluate(() => { window.__S = __setup(__E); window.__C = __body(__E); return __C.map(c => `${c.name}:${(c.r * 100).toFixed(0)}`).join(' '); });
    console.log(k, 'capsules', nc); const R = ALL[k] = {};
    const sumUp = rows => { const w = rows.reduce((x, y) => (y.d > x.d ? y : x), { d: -1e9 }); return { max: w.d, bone: w.bone, at: w.at, ct: w.ct, inside: w.inside, over: rows.filter(r => r.d > DEPTH).length, n: rows.length }; };
    for (const [ph, setup] of [['idle', () => p.evaluate(() => { __E.pos.set(0, 0, 2.6); __E.cd = 99; __dbg.player.pos.set(0, 0, 0.6); })], ['walk', () => p.evaluate(() => { __E.pos.set(0, 0, 2.6); __E.root.rotation.y = Math.PI; __dbg.player.pos.set(0, 0, -5); })]]) {
      const rows = []; for (let i = 0; i < 90; i++) { await setup(); await step(1, 1 / 60); const m = await p.evaluate(() => { const r = __clipDepth(__E, __S, __C); if (r) r.ct = +__E.cur.time.toFixed(3); return r; }); if (m) rows.push(m); } R[ph] = sumUp(rows); }
    for (const a of info.atks) {
      await p.evaluate(a => { const e = __E; e._atks0 = e._atks0 || e.T.atks.slice(); const m = e._atks0.find(x => x.n === a); e.T.atks = e._atks0.map(() => m); if (e.mb && e.mb.heavyP) e.mb = Object.assign({}, e.mb, { heavyP: 0 }); __dbg.player.pos.set(0, 0, 0.6); e.pos.set(0, 0, 2.6); e.set('chase'); e.cd = 0; }, a);
      const rows = []; let started = false, best = null;
      for (let i = 0; i < 420; i++) { await p.evaluate(() => { __dbg.player.hp = 1e9; }); await step(1, 1 / 60);
        const s = await p.evaluate(a => { const e = __E, on = e.st === 'atk' && e.ak && e.curName === a; const m = on ? __clipDepth(e, __S, __C) : null; if (m) m.ct = +e.cur.time.toFixed(3); return { on, st: e.st, m }; }, a);
        if (!started && !s.on && s.st === 'atk') await p.evaluate(() => { const e = __E; e.set('chase'); e.cd = 0; e.pos.set(0, 0, 2.6); __dbg.player.pos.set(0, 0, 0.6); });
        if (s.on) started = true; if (started && !s.on) break; if (!s.m) continue; rows.push(s.m); if (process.env.TRACE) console.log('  ', a, s.m.ct, s.m.d, s.m.bone, s.m.at, await p.evaluate(() => (__E.bcA || 0).toFixed(3)));
        const AT = process.env.AT ? +process.env.AT : null; if (SH && (AT !== null ? !best && s.m.ct >= AT : !best || s.m.d > best.d)) { best = s.m;   /* AT=clip time: the pictures at that moment instead of the deepest (to compare runs) */
          await p.evaluate(() => { const T = __dbg.THREE, e = __E, c = __dbg.camera, f = new T.Vector3(0, 0, 1).applyQuaternion(e.root.quaternion), sd = new T.Vector3(1, 0, 0).applyQuaternion(e.root.quaternion), h = e.pos.clone().add(new T.Vector3(0, 1.0 * (e.sc0 || 1), 0)); c.position.copy(h).addScaledVector(sd, 3.0).addScaledVector(f, 0.8).add(new T.Vector3(0, 0.4, 0)); c.lookAt(h); c.updateMatrixWorld(); __dbg.composer.render(); });
          await p.screenshot({ path: path.join(SH, `${k}_${a}_worst.png`) });
          if (process.env.VIEWS) for (const [vn, sx, fz, up] of [['back', 0.3, -2.6, 0.6], ['left', -2.6, 0.3, 0.3], ['top', 0.2, 0.6, 2.6]]) { await p.evaluate(([sx, fz, up]) => { const T = __dbg.THREE, e = __E, c = __dbg.camera, f = new T.Vector3(0, 0, 1).applyQuaternion(e.root.quaternion), sd = new T.Vector3(1, 0, 0).applyQuaternion(e.root.quaternion), h = window.__FOCUS && window.__deep ? window.__deep.clone() : e.pos.clone().add(new T.Vector3(0, 1.1 * (e.sc0 || 1), 0)), k = window.__FOCUS ? 0.45 : 1; c.position.copy(h).addScaledVector(sd, sx * k).addScaledVector(f, fz * k).add(new T.Vector3(0, up * k, 0)); c.lookAt(h); c.updateMatrixWorld(); __dbg.composer.render(); }, [sx, fz, up]);
            await p.screenshot({ path: path.join(SH, `${k}_${a}_worst_${vn}.png`) }); } } }
      R[a] = sumUp(rows); }
    for (const [ph, r] of Object.entries(R)) { const bad = r.max > DEPTH; if (bad) n3++; console.log(`${bad ? 'CLIP' : 'ok  '} ${k} ${ph}: deepest ${r.max} cm into ${r.bone} (at ${r.at} of the weapon, clip ${r.ct}s), ${r.over}/${r.n} frames over ${DEPTH} cm${r.inside ? ', weapon points inside the mesh there ' + r.inside : ''}`); }
  }
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(ALL, null, 1)); console.log('clipping lines', n3, 'errors', errs.length, errs.slice(0, 3)); await b.close(); })();
