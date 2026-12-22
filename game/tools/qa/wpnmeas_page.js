// page-side measuring helpers shared by gwpnform.js and gwpnlook.js (evaluated in the game page): __setup(e), __meas(e, S), __pca, __fist
(() => { __dbg.holdWaves(); const P = __dbg.player; P.maxHp = P.hp = 1e9; for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const T = __dbg.THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
    const bone = (e, re) => { let h = null; e.model.traverse(o => { if (!h && o.isBone && re.test(o.name)) h = o; }); return h; };
    const sub = (h, re) => { let r = null; h.traverse(o => { if (!r && o !== h && o.isBone && re.test(o.name)) r = o; }); return r; };
    // one clip alone at clip time t, full weight (e.play(n, 0) would fade in over 0.12 s from whatever played before, which mx.update(0) never advances)
    window.__clipAt = (e, n, t) => { e.mx.stopAllAction(); e._xf = null; const a = e.mx.clipAction(e.clip(n)); a.reset(); a.setEffectiveWeight(1); a.setEffectiveTimeScale(0); a.play(); a.time = t; e.cur = a; e.curName = n; e.mx.update(0); };
    window.__setup = e => { const S = {}; S.hR = bone(e, /(RightHand|R_wrist|handr)(_\d+)?$/); S.hL = bone(e, /(LeftHand|L_wrist|handl)(_\d+)?$/);
      for (const [k, h] of [['R', S.hR], ['L', S.hL]]) { if (!h) continue; const f = [/Middle1(?!_base)|middle1(?!_base)/i, /Middle2|middle2/i, /Middle3|middle3/i, /Index1(?!_base)|point1|index1(?!_base)/i, /Pinky1(?!_base)|pink1|pinky1(?!_base)/i].map(re => sub(h, re)); S['f' + k] = f.every(x => x) ? f : null; }
      // the weapon's vertices: a separate sword mesh (templar's new sword, the knight's and boss's Greatsword) or the part of the body mesh bound to the right hand alone
      S.parts = []; if (e.tsw) e.tsw.traverse(o => { if (o.isMesh) S.parts.push({ o }); });
      if (!S.parts.length) e.model.traverse(o => { if (o.isMesh && /^Greatsword$/.test(o.name)) S.parts.push({ o }); });
      if (!S.parts.length) e.model.traverse(o => { if (!o.isSkinnedMesh) return; const sk = o.skeleton, si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight, hi = sk.bones.indexOf(S.hR); if (hi < 0) return; const idx = [];
        for (let i = 0; i < si.count; i++) { let w = 0; for (let c = 0; c < 4; c++) if (si.getComponent(i, c) === hi) w += sw.getComponent(i, c); if (w > 0.97) idx.push(i); } if (idx.length) S.parts.push({ o, idx, rigid: 1 }); });
      S.ref = S.parts.length && S.parts[0].rigid ? S.hR : e.tsw || (() => { let j = null; e.model.traverse(o => { if (!j && /^Greatsword_joint/.test(o.name)) j = o; }); return j; })() || S.hR;
      return S; };
    window.__pts = S => { const out = [], v = V(); for (const P of S.parts) { const o = P.o; if (o.isSkinnedMesh) o.skeleton.update(); const n = o.geometry.attributes.position.count, I = P.idx || null, N = I ? I.length : n, st = Math.max(1, Math.floor(N / 700));
        for (let j = 0; j < N; j += st) { const i = I ? I[j] : j; o.getVertexPosition(i, v); out.push(v.clone().applyMatrix4(o.matrixWorld)); } } return out; };
    // principal axes of a point cloud (power iteration on the covariance)
    window.__pca = pts => { const c = V(); pts.forEach(q => c.add(q)); c.multiplyScalar(1 / pts.length); const C = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      for (const q of pts) { const d = [q.x - c.x, q.y - c.y, q.z - c.z]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i * 3 + j] += d[i] * d[j]; }
      const mul = (M, x) => V().set(M[0] * x.x + M[1] * x.y + M[2] * x.z, M[3] * x.x + M[4] * x.y + M[5] * x.z, M[6] * x.x + M[7] * x.y + M[8] * x.z);
      let a = V(1, 0.3, 0.2).normalize(); for (let k = 0; k < 60; k++) a = mul(C, a).normalize(); const l1 = mul(C, a).dot(a); const C2 = C.slice(); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C2[i * 3 + j] -= l1 * [a.x, a.y, a.z][i] * [a.x, a.y, a.z][j];
      let e2 = V(0.2, 1, 0.3); e2.addScaledVector(a, -e2.dot(a)).normalize(); for (let k = 0; k < 60; k++) { e2 = mul(C2, e2); e2.addScaledVector(a, -e2.dot(a)).normalize(); } return { c, a, e2 }; };
    window.__fist = (S, k) => { const f = S['f' + k], h = k === 'R' ? S.hR : S.hL; if (!h) return null; if (!f) return null; const P = f.map(o => V().setFromMatrixPosition(o.matrixWorld));
      return { hole: P[0].clone().add(P[1]).add(P[2]).add(P[3].clone().add(P[4]).multiplyScalar(0.5)).multiplyScalar(0.25), kn: P[3].clone().sub(P[4]).normalize() }; };
    window.__meas = (e, S) => { e.root.updateMatrixWorld(true); const pts = __pts(S); if (pts.length < 8) return null; const { c, a, e2 } = __pca(pts), hR = V().setFromMatrixPosition(S.hR.matrixWorld);
      let lo = 1e9, hi = -1e9; for (const q of pts) { const t = q.clone().sub(c).dot(a); lo = Math.min(lo, t); hi = Math.max(hi, t); }
      const A = a.clone(); let t0 = lo, t1 = hi; S.ref.updateWorldMatrix(true, false); const Rq = new T.Quaternion(); S.ref.matrixWorld.decompose(V(), Rq, V());
      if (!S.refA) { const N = 20, w = new Array(N).fill(0); for (const q of pts) { const d = q.clone().sub(c), t = d.dot(a), i = Math.min(N - 1, Math.max(0, Math.floor((t - lo) / (hi - lo) * N))); w[i] = Math.max(w[i], d.addScaledVector(a, -t).length()); }
        const iw = w.indexOf(Math.max(...w)), wideLo = iw < N / 2, sword = /^(templar|knight|boss)$/.test(e.nm);   // the head: for a sword the end away from the cross (its widest part), for a cleaver, spade, bell or flail the end with the widest part
        S.refA = A.clone().multiplyScalar(sword ? (wideLo ? 1 : -1) : (wideLo ? -1 : 1)).applyQuaternion(Rq.clone().invert()); S.widest = +(Math.max(...w) * 100).toFixed(1); }   // decided once, then kept in the weapon's own frame
      if (A.dot(S.refA.clone().applyQuaternion(Rq)) < 0) { A.negate(); t0 = -hi; t1 = -lo; }   // A points from the end nearest the hand to the head
      const P0 = c.clone().addScaledVector(A, t0), tip = c.clone().addScaledVector(A, t1), L = t1 - t0; const r = { L: +L.toFixed(2), P0: P0.toArray(), tip: tip.toArray(), A: A.toArray(), E: e2.toArray() };
      const line = (q) => { const d = q.clone().sub(P0), t = d.dot(A); return { rad: d.addScaledVector(A, -t).length(), at: t }; };
      const F = __fist(S, 'R'); const hole = F ? F.hole : hR; const l = line(hole); if (F) { r.rad = +(l.rad * 100).toFixed(1); r.at = +(l.at * 100).toFixed(1); }   /* no finger bones (Meshy kinds: weapon fused into the body mesh): the hand origin is the wrist, not the fist - rad/at not measurable */
      if (F) r.kn = +(A.angleTo(F.kn) * 57.3).toFixed(0);
      const el = V().setFromMatrixPosition(S.hR.parent.matrixWorld); r.fa = +(A.angleTo(hR.clone().sub(el)) * 57.3).toFixed(0);
      const FL = __fist(S, 'L'), hL = S.hL ? (FL ? FL.hole : (() => { const w = V().setFromMatrixPosition(S.hL.matrixWorld); return S.hL.parent ? w.clone().add(w.clone().sub(V().setFromMatrixPosition(S.hL.parent.matrixWorld)).multiplyScalar(0.35)) : w; })()) : null   /* 12-22: no finger bones (Meshy kinds): the palm is taken 0.35 of the forearm's length past the wrist, as the game's own holdArm grips; the wrist itself sits 12-13 cm off a held shaft */; if (hL) { const m = line(hL); r.l2 = +(m.rad * 100).toFixed(1); r.l2at = +(m.at * 100).toFixed(1); r.dLR = +(hL.distanceTo(hole) * 100).toFixed(1); }
      const ry = e.root.rotation.y, f = V(Math.sin(ry), 0, Math.cos(ry)), rt = V(-Math.cos(ry), 0, Math.sin(ry)); r.dir = [+A.dot(f).toFixed(2), +A.dot(rt).toFixed(2), +A.y.toFixed(2)];
      const Pl = __dbg.player.pos; let best = 1e9; for (let s = 0; s <= 1.0001; s += 0.05) { const q = P0.clone().lerp(tip, s), y = Math.max(0.3, Math.min(1.7, q.y)); best = Math.min(best, Math.hypot(q.x - Pl.x, q.y - y, q.z - Pl.z)); }
      if (e._sc && e._sc.p2) { const C = e._sc, A0 = V().setFromMatrixPosition(C.a.matrixWorld); for (const [u, w] of [[A0, C.p1], [C.p1, C.p2]]) for (let s = 0; s <= 1.0001; s += 0.05) { const q = u.clone().lerp(w, s), y = Math.max(0.3, Math.min(1.7, q.y)); best = Math.min(best, Math.hypot(q.x - Pl.x, q.y - y, q.z - Pl.z)); } r.chain = 1; }   /* 12-22: the flagellant's scourge strands hang on their own chain (tpl scourge): the blow reaches as far as the strands do */
      r.miss = +best.toFixed(2);
      return r; }; })();
