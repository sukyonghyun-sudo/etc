// In-page helpers for the templar pose lab (evaluated inside the game page by gt_repl.js).
(() => { const T = __dbg.THREE, V = (x, y, z) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(); const G = window.__gt = window.__gt || {};
  G.bones = e => { if (!e._gtB) { e._gtB = {}; e.model.traverse(o => { if (o.isBone) e._gtB[o.name] = o; }); } return e._gtB; };
  G.find = (e, re) => { const B = G.bones(e); const k = Object.keys(B).filter(n => re.test(n)); return k.length ? B[k[0]] : null; };
  // bind pose (from the skin's inverse bind matrices): local quaternion of every bone
  G.bind = e => { if (e._gtBind) return e._gtBind; const W = {}; e.model.traverse(o => { if (o.isSkinnedMesh) o.skeleton.bones.forEach((b, i) => { if (!W[b.name]) W[b.name] = o.skeleton.boneInverses[i].clone().invert().premultiply(o.bindMatrix); }); });
    const L = {}; for (const n in W) { const b = G.bones(e)[n]; if (!b) continue; const pw = b.parent && W[b.parent.name]; const m = pw ? pw.clone().invert().multiply(W[n]) : W[n].clone(); const p = V(), q = Q(), s = V(); m.decompose(p, q, s); L[n] = { q, p, w: W[n] }; } return e._gtBind = L; };
  // free camera: place it, render once through the game's own post chain
  G.cam = (pos, look, fov = 30) => { const c = __dbg.camera; c.position.set(pos[0], pos[1], pos[2]); c.up.set(0, 1, 0); c.lookAt(look[0], look[1], look[2]); c.fov = fov; c.updateProjectionMatrix(); c.updateMatrixWorld(true); __dbg.perf(); };
  // camera placed relative to an actor: az = degrees around it (0 = in front of it), el = height offset, looking at height h
  G.camAt = (e, az, dist, h = 1.2, el = 0, fov = 30, side = 0) => { const a = e.root.rotation.y + az * Math.PI / 180, x = e.pos.x, z = e.pos.z, rx = Math.cos(e.root.rotation.y), rz = -Math.sin(e.root.rotation.y);
    G.cam([x + Math.sin(a) * dist + rx * side, h + el, z + Math.cos(a) * dist + rz * side], [x + rx * side, h, z + rz * side], fov); };
  G.wpos = o => { o.updateWorldMatrix(true, false); return V().setFromMatrixPosition(o.matrixWorld); };
  // position in the actor's own frame: x = its left... (+x = actor's left when facing +z), y up, z forward
  G.lpos = (e, o) => { const p = G.wpos(o).sub(e.pos); const a = -e.root.rotation.y; return [+(p.x * Math.cos(a) + p.z * Math.sin(a)).toFixed(3), +p.y.toFixed(3), +(-p.x * Math.sin(a) + p.z * Math.cos(a)).toFixed(3)]; };
  G.r4 = q => [q.x, q.y, q.z, q.w].map(v => +v.toFixed(4));
  // pose table applied every frame on top of the clips, exactly the way the game will do it
  G.tables = G.tables || {};
  if (!G.patched) { G.patched = true; const A = Object.getPrototypeOf(__dbg.player), orig = A.poseApply;
    A.poseApply = function (dt) { orig.call(this, dt); const t = G.tables[this.kind]; if (!t) return; const B = G.bones(this); for (const n in t) { const b = B[n], q = t[n]; if (!b) continue; this._save(b); b.quaternion.set(q[0], q[1], q[2], q[3]); } }; }
})();
(() => { const T = __dbg.THREE, G = window.__gt;
  // hold one clip at one time, with the pose layer applied in the game's own order (poseUndo -> mixer -> poseApply); the game loop is NOT stepped
  G.hold = (e, clip, t) => { e.poseUndo(); e.mx.stopAllAction(); const a = e.mx.clipAction(e.clip(clip)); a.reset(); a.setLoop(T.LoopRepeat, Infinity); a.clampWhenFinished = false; a.timeScale = 1; a.setEffectiveWeight(1); a.play(); a.time = t; e.mx.update(0); e.cur = a; e.curName = clip;
    e.vis = true; e.root.visible = true; e.fl.a = 0; e.fl.v = 0; e.lift.rotation.set(0, 0, 0); e.root.updateMatrixWorld(true); e.poseApply(1 / 30); e.root.updateMatrixWorld(true); };
  G.place = (e, x, z, ry) => { e.pos.set(x, 0, z); e.root.rotation.y = ry; e.root.updateMatrixWorld(true); };
  G.hud = on => { for (const el of document.body.children) if (el.tagName !== 'CANVAS' && el.tagName !== 'SCRIPT') el.style.visibility = on ? '' : 'hidden'; };
})();
(() => { const T = __dbg.THREE, G = window.__gt;
  // clean "studio": hide the level and the hero, flat grey backdrop, two plain lights, so the pose can be judged
  G.studio = e => { const S = __dbg.scene; if (!G._st) { G._st = { h: new T.HemisphereLight(0xffffff, 0x8a8f99, 2.2), d: new T.DirectionalLight(0xffffff, 2.4) }; S.add(G._st.h, G._st.d, G._st.d.target); G._st.fog = S.fog; G._st.bg = S.background; }
    for (const c of S.children) { if (c === G._st.h || c === G._st.d || c === G._st.d.target) continue; if (c.userData._gv === undefined) c.userData._gv = c.visible; c.visible = c === e.root; }
    S.background = new T.Color(0x3d4654); G._st.d.position.set(e.pos.x + 2, 5, e.pos.z + 4); G._st.d.target.position.set(e.pos.x, 1, e.pos.z); G._st.d.target.updateMatrixWorld(); };
  G.unstudio = () => { const S = __dbg.scene; if (!G._st) return; for (const c of S.children) if (c.userData._gv !== undefined) { c.visible = c.userData._gv; delete c.userData._gv; } S.background = G._st.bg; S.remove(G._st.h, G._st.d, G._st.d.target); G._st = null; };
  // direction of a vector given in an object's local frame, expressed in the actor frame (x = actor's left, y up, z forward)
  G.ldir = (e, o, v) => { o.updateWorldMatrix(true, false); const q = new T.Quaternion(), p = new T.Vector3(), s = new T.Vector3(); o.matrixWorld.decompose(p, q, s); const d = new T.Vector3(v[0], v[1], v[2]).applyQuaternion(q); const a = -e.root.rotation.y; return [+(d.x * Math.cos(a) + d.z * Math.sin(a)).toFixed(3), +d.y.toFixed(3), +(-d.x * Math.sin(a) + d.z * Math.cos(a)).toFixed(3)]; };
})();
(() => { const T = __dbg.THREE, G = window.__gt, V = (x, y, z) => new T.Vector3(x, y, z), D = Math.PI / 180; const _p = V(), _s = V();
  const wq = o => { o.updateWorldMatrix(true, false); const q = new T.Quaternion(); o.matrixWorld.decompose(_p, q, _s); return q; };
  const frame = (a, b) => { a = a.clone().normalize(); const c = a.clone().cross(b).normalize(), b2 = c.clone().cross(a).normalize(); return new T.Matrix4().makeBasis(a, b2, c); };
  const rotTo = (a1, b1, a2, b2) => new T.Quaternion().setFromRotationMatrix(frame(a2, b2).multiply(frame(a1, b1).transpose()));   // rotation taking the local pair (a1,b1) onto the world pair (a2,b2)
  G.math = { wq, frame, rotTo };
  // ---- finger curl: every joint turns about the knuckle axis found in the bind pose; angles in degrees per joint
  // spec: { fingers: [mcp, pip, dip], per: { Pinky: [..] }, thumb: [[openToPalm, acrossPalm], [..], [..]] }   names: (side, finger, joint) => bone name
  G.curl = (e, side, spec, nm) => { const B = G.bones(e), bind = G.bind(e), out = {}; const bq = n => { const q = new T.Quaternion(); bind[n].w.decompose(_p, q, _s); return q; }, bp = n => V().setFromMatrixPosition(bind[n].w);
    const hand = nm(side, 'Hand'), I = bp(nm(side, 'Index', 1)).sub(bp(hand)), K = bp(nm(side, 'Pinky', 1) || nm(side, 'Ring', 1)).sub(bp(hand)); const n = I.clone().cross(K).normalize().multiplyScalar(side === 'L' ? -1 : 1);   // palm normal (out of the palm) in bind space
    const k = bp(nm(side, 'Pinky', 1) || nm(side, 'Ring', 1)).sub(bp(nm(side, 'Index', 1))).normalize();
    for (const F of ['Index', 'Middle', 'Ring', 'Pinky']) { const a = (spec.per && spec.per[F]) || spec.fingers; for (let j = 1; j <= 3; j++) { const b = nm(side, F, j), c = nm(side, F, j + 1); if (!b || !B[b]) continue; const d = j < 3 ? bp(c).sub(bp(b)).normalize() : bp(b).sub(bp(nm(side, F, j - 1))).normalize();   /* the tip bones' bind matrices are unreliable: the last joint uses the segment before it */
        const ax = d.clone().cross(n).normalize().applyQuaternion(bq(b).invert()); const sp = j === 1 && spec.spread ? spec.spread[F] || 0 : 0; const q = bind[b].q.clone().multiply(new T.Quaternion().setFromAxisAngle(ax, a[j - 1] * D));
        if (sp) q.multiply(new T.Quaternion().setFromAxisAngle(n.clone().applyQuaternion(bq(b).invert()), sp * D)); out[b] = G.r4(q); } }
    if (spec.thumb) for (let j = 1; j <= 3; j++) { const b = nm(side, 'Thumb', j), c = nm(side, 'Thumb', j + 1); if (!b || !B[b]) continue; const d = j < 3 ? bp(c).sub(bp(b)).normalize() : bp(b).sub(bp(nm(side, 'Thumb', j - 1))).normalize(); const inv = bq(b).invert(), t = spec.thumb[j - 1];
        const fdir = bp(nm(side, 'Middle', 1)).sub(bp(hand)).normalize(); const a1 = d.clone().cross(n).normalize().applyQuaternion(inv), a2 = d.clone().cross(fdir).normalize().applyQuaternion(inv);   /* a1: thumb swings out in front of the palm; a2: thumb folds toward the fingers */ out[b] = G.r4(bind[b].q.clone().multiply(new T.Quaternion().setFromAxisAngle(a1, t[0] * D)).multiply(new T.Quaternion().setFromAxisAngle(a2, t[1] * D))); }
    return out; };
  G.mixName = (side, part, j) => { const S = side === 'L' ? 'Left' : 'Right'; const re = new RegExp('^mixamorig' + S + (part === 'Hand' ? 'Hand' : 'Hand' + part + j) + '_\\d+$'); return Object.keys(G.bones(window.__e)).find(n => re.test(n)); };
  // ---- templar shield arm: solve fixed local quaternions for shoulder/arm/forearm/hand and the seat of the shield node on the forearm
  G.solveShield = (e, P) => { const B = G.bones(e), bind = G.bind(e); const N = { sh: 'mixamorigLeftShoulder_08', arm: 'mixamorigLeftArm_00', fore: 'mixamorigLeftForeArm_09', hand: 'mixamorigLeftHand_010' };
    const sh = B[N.sh], arm = B[N.arm], fore = B[N.fore], hand = B[N.hand]; let o1 = null, mesh = null; e.model.traverse(o => { if (o.name === 'Object001') o1 = o; if (o.name === 'Object001_templar_0') mesh = o; });
    if (!e._gtO1) e._gtO1 = { p: o1.position.clone(), q: o1.quaternion.clone() }; const t = G.tables.templar = G.tables.templar || {}; for (const k in N) delete t[N[k]];
    G.place(e, e.pos.x, e.pos.z, 0); G.hold(e, P.ref ? P.ref[0] : 'Idle', P.ref ? P.ref[1] : 4.0);
    const bq = n => { const q = new T.Quaternion(); bind[n].w.decompose(_p, q, _s); return q; }, bp = n => V().setFromMatrixPosition(bind[n].w);
    const dB = bp(N.hand).sub(bp(N.fore)).normalize(), hB = dB.clone().cross(V(0, 0, 1)).normalize(); const hArmL = hB.clone().applyQuaternion(bq(N.arm).invert()), hForeL = hB.clone().applyQuaternion(bq(N.fore).invert()), Y = V(0, 1, 0);
    // shield frame in the actor frame (actor faces +z, its left is +x)
    const n = V(Math.sin(P.yaw * D) * Math.cos(P.pitch * D), Math.sin(P.pitch * D), Math.cos(P.yaw * D) * Math.cos(P.pitch * D)), l0 = Y.clone().addScaledVector(n, -Y.dot(n)).normalize(), r0 = n.clone().cross(l0).normalize();
    const l = l0.clone().multiplyScalar(Math.cos(P.roll * D)).addScaledVector(r0, Math.sin(P.roll * D)), r = n.clone().cross(l).normalize();
    const f = r0.clone().multiplyScalar(Math.cos(P.alpha * D)).addScaledVector(l0, Math.sin(P.alpha * D)).addScaledVector(n, P.out || 0).normalize(), u = V(P.u[0], P.u[1], P.u[2]).normalize(), hW = u.clone().cross(f).normalize();
    // shoulder: bind value, optionally lifted/brought forward (degrees about the actor's z and y axes, applied in the parent's frame)
    const qc = wq(sh.parent); let qsW = qc.clone().multiply(bind[N.sh].q); if (P.shUp) qsW.premultiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), P.shUp * D)); if (P.shFwd) qsW.premultiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), -P.shFwd * D));
    const qaW = rotTo(Y, hArmL, u, hW), qf0 = rotTo(Y, hForeL, f, hW), qfW = new T.Quaternion().setFromAxisAngle(f, -P.sup * D).multiply(qf0);
    t[N.sh] = G.r4(qc.clone().invert().multiply(qsW)); t[N.arm] = G.r4(qsW.clone().invert().multiply(qaW)); t[N.fore] = G.r4(qaW.clone().invert().multiply(qfW));
    const hq = bind[N.hand].q.clone(); if (P.wrist) { const ax = hB.clone().applyQuaternion(bq(N.hand).invert()); hq.multiply(new T.Quaternion().setFromAxisAngle(ax, P.wrist * D)); } if (P.wristFlex) { const ax = dB.clone().cross(V(0, -1, 0)).normalize().applyQuaternion(bq(N.hand).invert()); hq.multiply(new T.Quaternion().setFromAxisAngle(ax, P.wristFlex * D)); } t[N.hand] = G.r4(hq);
    G.hold(e, P.ref ? P.ref[0] : 'Idle', P.ref ? P.ref[1] : 4.0);
    // seat the shield: forearm point (fraction k along it) sits at shield-local (dr across, -drop along the long axis, dn behind the mid-plane)
    const E = G.wpos(fore), H = G.wpos(hand), L = H.distanceTo(E), C = E.clone().addScaledVector(f, L * P.k).addScaledVector(l, -P.drop).addScaledVector(n, P.dn).addScaledVector(r, P.dr || 0);
    const sy = P.sy, sz = P.sz, Yw = n.clone().multiplyScalar(sy), Zw = l.clone().multiplyScalar(sz), Xw = Yw.clone().cross(Zw); const ws = V(); o1.matrixWorld.decompose(_p, new T.Quaternion(), ws);
    const M = new T.Matrix4().makeBasis(Xw, Yw, Zw); M.scale(ws); M.setPosition(C); const loc = fore.matrixWorld.clone().invert().multiply(M); const lp = V(), lq = new T.Quaternion(), ls = V(); loc.decompose(lp, lq, ls);
    if (P.seat !== false) { o1.position.copy(lp); o1.quaternion.copy(lq); } else { o1.position.copy(e._gtO1.p); o1.quaternion.copy(e._gtO1.q); }
    G.hold(e, P.ref ? P.ref[0] : 'Idle', P.ref ? P.ref[1] : 4.0);
    return { table: Object.fromEntries(Object.values(N).map(k => [k, t[k]])), seat: { node: 'Object001', position: lp.toArray().map(v => +v.toFixed(3)), quaternion: G.r4(lq), scale: ls.toArray().map(v => +v.toFixed(4)) }, flexDeg: +(Math.acos(u.dot(f)) / D).toFixed(1), elbow: G.lpos(e, fore), hand: G.lpos(e, hand), center: G.lpos(e, mesh), f: f.toArray().map(v => +v.toFixed(3)) }; };
  G.camOn = (e, bone, az, dist, fov = 30, el = 0) => { const p = G.wpos(typeof bone === 'string' ? G.bones(e)[bone] : bone), a = e.root.rotation.y + az * D; G.cam([p.x + Math.sin(a) * dist, p.y + el, p.z + Math.cos(a) * dist], [p.x, p.y, p.z], fov); };
})();
(() => { const T = __dbg.THREE, G = window.__gt;
  // sword ends in the actor frame: [end nearer the right hand (pommel), far end (tip)]
  G.sword = e => { let sm = null; e.model.traverse(o => { if (o.isSkinnedMesh && /greatsword/i.test(o.name)) sm = o; }); if (!sm) return null; const i = sm.skeleton.bones.findIndex(b => /Greatsword_joint/i.test(b.name)), j = sm.skeleton.bones[i]; j.updateWorldMatrix(true, false);
    const m = j.matrixWorld.clone().multiply(sm.skeleton.boneInverses[i]).multiply(sm.bindMatrix); sm.geometry.computeBoundingBox(); const bb = sm.geometry.boundingBox; const a = new T.Vector3(0, bb.min.y, 0).applyMatrix4(m), b = new T.Vector3(0, bb.max.y, 0).applyMatrix4(m);
    const h = G.wpos(G.find(e, /RightHand_\d+$/)); const ends = a.distanceTo(h) < b.distanceTo(h) ? [a, b] : [b, a]; const loc = v => { const p = v.clone().sub(e.pos), r = -e.root.rotation.y; return [+(p.x * Math.cos(r) + p.z * Math.sin(r)).toFixed(3), +p.y.toFixed(3), +(-p.x * Math.sin(r) + p.z * Math.cos(r)).toFixed(3)]; };
    return { pommel: loc(ends[0]), tip: loc(ends[1]), hand: G.lpos(e, G.find(e, /RightHand_\d+$/)), handToAxis: +new T.Line3(a, b).closestPointToPoint(h, false, new T.Vector3()).distanceTo(h).toFixed(3) }; };
})();
(() => { const T = __dbg.THREE, G = window.__gt;
  // kite outline: half width (mesh units) at a height z (mesh units, +1 = top edge, -1 = point), measured once from the mesh
  G.kite = mesh => { if (mesh.userData._kw) return mesh.userData._kw; const P = mesh.geometry.attributes.position, w = new Array(21).fill(0); for (let i = 0; i < P.count; i++) { const k = Math.round((P.getZ(i) + 1) * 10); w[k] = Math.max(w[k], Math.abs(P.getX(i))); }
    for (let k = 1; k < 20; k++) if (w[k] < Math.min(w[k - 1], w[k + 1])) w[k] = (w[k - 1] + w[k + 1]) / 2; return mesh.userData._kw = w; };
  // does the blade cross the shield plate? and how deep do body joints sit in front of its back face?  (current pose)
  G.check = e => { let mesh = null, sm = null; e.model.traverse(o => { if (o.name === 'Object001_templar_0') mesh = o; if (o.isSkinnedMesh && /greatsword/i.test(o.name)) sm = o; }); mesh.updateWorldMatrix(true, false); const inv = mesh.matrixWorld.clone().invert(), kw = G.kite(mesh), sc = 0.4667;
    const i = sm.skeleton.bones.findIndex(b => /Greatsword_joint/i.test(b.name)), j = sm.skeleton.bones[i]; j.updateWorldMatrix(true, false); const m = j.matrixWorld.clone().multiply(sm.skeleton.boneInverses[i]).multiply(sm.bindMatrix); sm.geometry.computeBoundingBox(); const bb = sm.geometry.boundingBox;
    const a = new T.Vector3(0, bb.min.y, 0).applyMatrix4(m).applyMatrix4(inv), b = new T.Vector3(0, bb.max.y, 0).applyMatrix4(m).applyMatrix4(inv); const out = { blade: null, body: [] }; const hw = z => { const k = Math.max(0, Math.min(20, (z + 1) * 10)); return kw[Math.round(k)]; };
    if (a.y * b.y < 0) { const s = a.y / (a.y - b.y), x = a.x + (b.x - a.x) * s, z = a.z + (b.z - a.z) * s; if (Math.abs(z) < 1.02 && Math.abs(x) < hw(z) + 0.04) out.blade = [+(x * sc).toFixed(2), +(z * sc).toFixed(2)]; }
    for (const [re, rad] of [[/LeftLeg_/, 0.075], [/RightLeg_/, 0.075], [/LeftUpLeg_/, 0.1], [/RightUpLeg_/, 0.1], [/LeftFoot_/, 0.06], [/RightFoot_/, 0.06], [/Head_0/, 0.1], [/HeadTop/, 0.09], [/Spine2_/, 0.15], [/Spine_0/, 0.14], [/Hips_/, 0.15], [/RightHand_\d+$/, 0.05], [/RightForeArm_/, 0.05], [/Neck_/, 0.08]]) { const bn = G.find(e, re); if (!bn) continue; const p = G.wpos(bn).applyMatrix4(inv), r = rad / sc;
      if (Math.abs(p.z) < 1 && Math.abs(p.x) < hw(p.z) && p.y > -r) out.body.push(bn.name.replace(/mixamorig|_\d+$/g, '') + ':' + ((p.y + r) * sc).toFixed(2)); } return out; };
  G.scan = e => { const out = {}; for (const a of e.tp.g.animations) { if (/Death/.test(a.name)) continue; const n = 24, bl = [], body = {}; for (let k = 0; k < n; k++) { G.hold(e, a.name, a.duration * k / n); const c = G.check(e); if (c.blade) bl.push(k + '@' + c.blade); for (const s of c.body) { const [nm, d] = s.split(':'); body[nm] = Math.max(body[nm] || 0, +d); } } out[a.name] = { bladeHits: bl.length + '/' + n, where: bl.join(' '), body }; } return out; };
})();

(() => { const T = __dbg.THREE, G = window.__gt;
  // how far the sword's axis is from the middle of the right palm (metres), and where the nearest point of the axis lies seen from the hand: along the fingers / toward the thumb side / out of the palm
  G.grip = (e, reHand = /RightHand_\d+$/, reMid = /RightHandMiddle1_/, reIdx = /RightHandIndex1_/, rePky = /RightHandPinky1_/) => { let sm = null; e.model.traverse(o => { if (o.isSkinnedMesh && /greatsword/i.test(o.name)) sm = o; }); const i = sm.skeleton.bones.findIndex(b => /Greatsword_joint/i.test(b.name)), j = sm.skeleton.bones[i]; j.updateWorldMatrix(true, false);
    const m = j.matrixWorld.clone().multiply(sm.skeleton.boneInverses[i]).multiply(sm.bindMatrix); sm.geometry.computeBoundingBox(); const bb = sm.geometry.boundingBox, a = new T.Vector3(0, bb.min.y, 0).applyMatrix4(m), b = new T.Vector3(0, bb.max.y, 0).applyMatrix4(m);
    const H = G.wpos(G.find(e, reHand)), M = G.wpos(G.find(e, reMid)), I = G.wpos(G.find(e, reIdx)), K = G.wpos(G.find(e, rePky)); const fd = M.clone().sub(H).normalize(), n = I.clone().sub(H).cross(K.clone().sub(H)).normalize(), th = I.clone().sub(K).normalize();   // right hand: I x K points out of the palm
    const pc = H.clone().addScaledVector(M.clone().sub(H), 0.85).addScaledVector(n, 0.03); const c = new T.Line3(a, b).closestPointToPoint(pc, true, new T.Vector3()); const d = c.clone().sub(pc); const L = a.distanceTo(b), ta = c.distanceTo(a) / L;
    return { dist: +d.length().toFixed(3), alongFingers: +d.dot(fd).toFixed(3), towardThumb: +d.dot(th).toFixed(3), outOfPalm: +d.dot(n).toFixed(3), atFractionOfSword: +ta.toFixed(2), swordLen: +L.toFixed(3) }; };
})();
(() => { const G = window.__gt;
  G.knightName = e => (side, part, j) => { const p = { Hand: 'wrist', Index: 'point', Middle: 'middle', Ring: 'ring', Thumb: 'thumb' }[part]; if (!p) return undefined; const re = new RegExp('^' + side + '_' + p + (part === 'Hand' ? '' : j) + '_\\d+$'); return Object.keys(G.bones(e)).find(n => re.test(n)); };
  G.bossName = e => (side, part, j) => { const s = side.toLowerCase(); const re = new RegExp('^' + (part === 'Hand' ? 'hand' : part.toLowerCase() + j) + s + '_\\d+$'); return Object.keys(G.bones(e)).find(n => re.test(n)); };
  G.mixNameOf = e => (side, part, j) => { const S = side === 'L' ? 'Left' : 'Right'; const re = new RegExp('^mixamorig' + S + (part === 'Hand' ? 'Hand' : 'Hand' + part + j) + '_\\d+$'); return Object.keys(G.bones(e)).find(n => re.test(n)); };
})();
(() => { const T = __dbg.THREE, G = window.__gt, V = (x, y, z) => new T.Vector3(x, y, z), D = Math.PI / 180; const _p = V(), _s = V(); const { wq, rotTo } = G.math;
  // second arm table for one clip, with the shield seat kept as it is: the shield gets the same world facing as in the idle solve although the chest is turned in that clip
  G.solveArmSeatFixed = (e, P) => { const B = G.bones(e), bind = G.bind(e); const N = { sh: 'mixamorigLeftShoulder_08', arm: 'mixamorigLeftArm_00', fore: 'mixamorigLeftForeArm_09', hand: 'mixamorigLeftHand_010' }; const sh = B[N.sh]; let o1 = null, mesh = null; e.model.traverse(o => { if (o.name === 'Object001') o1 = o; if (o.name === 'Object001_templar_0') mesh = o; });
    G.mode(e, true); const t = G.tables.templar = JSON.parse(JSON.stringify(G.final.templar)); G.place(e, e.pos.x, e.pos.z, 0); G.hold(e, P.ref[0], P.ref[1]);
    const bq = n => { const q = new T.Quaternion(); bind[n].w.decompose(_p, q, _s); return q; }, bp = n => V().setFromMatrixPosition(bind[n].w); const dB = bp(N.hand).sub(bp(N.fore)).normalize(), hB = dB.clone().cross(V(0, 0, 1)).normalize(), hArmL = hB.clone().applyQuaternion(bq(N.arm).invert()), hForeL = hB.clone().applyQuaternion(bq(N.fore).invert()), Y = V(0, 1, 0);
    const n = V(Math.sin(P.yaw * D) * Math.cos(P.pitch * D), Math.sin(P.pitch * D), Math.cos(P.yaw * D) * Math.cos(P.pitch * D)), l0 = Y.clone().addScaledVector(n, -Y.dot(n)).normalize(), r0 = n.clone().cross(l0).normalize(), l = l0.clone().multiplyScalar(Math.cos(P.roll * D)).addScaledVector(r0, Math.sin(P.roll * D));
    const Yw = n.clone().multiplyScalar(P.sy), Zw = l.clone().multiplyScalar(P.sz), Xw = Yw.clone().cross(Zw), qS = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(Xw, Yw, Zw)); const qfW = qS.clone().multiply(o1.quaternion.clone().invert()), f = Y.clone().applyQuaternion(qfW), u = V(P.u[0], P.u[1], P.u[2]).normalize(), hW = u.clone().cross(f).normalize();
    const qsW = wq(sh.parent).multiply(bind[N.sh].q), qaW = rotTo(Y, hArmL, u, hW); t[N.arm] = G.r4(qsW.clone().invert().multiply(qaW)); t[N.fore] = G.r4(qaW.clone().invert().multiply(qfW));
    const hf = hForeL.clone().applyQuaternion(qfW), sup = Math.atan2(hf.clone().cross(hW).dot(f), hf.dot(hW)) / D; G.hold(e, P.ref[0], P.ref[1]);
    return { table: { [N.sh]: t[N.sh], [N.arm]: t[N.arm], [N.fore]: t[N.fore], [N.hand]: t[N.hand] }, flexDeg: +(Math.acos(u.dot(f)) / D).toFixed(1), twistVsHingeDeg: +sup.toFixed(1), elbow: G.lpos(e, B[N.fore]), hand: G.lpos(e, B[N.hand]), center: G.lpos(e, mesh), normal: G.ldir(e, mesh, [0, 1, 0]) }; };
})();
