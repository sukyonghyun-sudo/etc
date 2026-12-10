// In-page helpers for the templar sword-grip lab (loaded on top of gt_page.js).
(() => { const T = __dbg.THREE, G = window.__gt, V = (x, y, z) => new T.Vector3(x, y, z);
  // hold a clip at a time in the game's own order: poseUndo -> mixer -> applyFix -> poseApply
  G.hold = (e, clip, t) => { e.poseUndo(); e.mx.stopAllAction(); const a = e.mx.clipAction(e.clip(clip)); a.reset(); a.setLoop(T.LoopRepeat, Infinity); a.clampWhenFinished = false; a.timeScale = 1; a.setEffectiveWeight(1); a.play(); a.time = t; e.mx.update(0); e.cur = a; e.curName = clip;
    e.vis = true; e.root.visible = true; e.fl.a = 0; e.fl.v = 0; e.lift.rotation.set(0, 0, 0); e.walkW = clip === 'Walk' ? 1 : 0; e.root.updateMatrixWorld(true); e.applyFix(1e-6); e.walkW = clip === 'Walk' ? 1 : 0; e.applyFix(1e-6); e.root.updateMatrixWorld(true); e.poseApply(1 / 30); e.root.updateMatrixWorld(true); };
  G.sm = e => { let sm = null; e.model.traverse(o => { if (o.isSkinnedMesh && /greatsword/i.test(o.name)) sm = o; }); return sm; };
  // sword matrix: geometry space -> world
  G.swM = e => { const sm = G.sm(e), i = sm.skeleton.bones.findIndex(b => /Greatsword_joint/i.test(b.name)), j = sm.skeleton.bones[i]; j.updateWorldMatrix(true, false); return j.matrixWorld.clone().multiply(sm.skeleton.boneInverses[i]).multiply(sm.bindMatrix); };
  // palm frame of the right hand: centre of the closed fist, finger direction, thumb-side direction, palm normal
  G.palm = e => { const H = G.wpos(G.find(e, /RightHand_\d+$/)), M = G.wpos(G.find(e, /RightHandMiddle1_/)), I = G.wpos(G.find(e, /RightHandIndex1_/)), K = G.wpos(G.find(e, /RightHandPinky1_/)); const n = I.clone().sub(H).cross(K.clone().sub(H)).normalize();
    return { H, M, I, K, n, fd: M.clone().sub(H).normalize(), th: I.clone().sub(K).normalize(), pc: H.clone().addScaledVector(M.clone().sub(H), 0.85).addScaledVector(n, 0.03) }; };
  // where the fist sits on the sword: metres from the pommel end along the axis, distance off the axis, and the blade direction (pommel->tip) in the hand's frame and in the actor frame
  G.meas = e => { const m = G.swM(e), sm = G.sm(e); sm.geometry.computeBoundingBox(); const bb = sm.geometry.boundingBox; const a = V(0, bb.min.y, 0).applyMatrix4(m), b = V(0, bb.max.y, 0).applyMatrix4(m), P = G.palm(e); const L = a.distanceTo(b), d = b.clone().sub(a).normalize(); const s = P.pc.clone().sub(a).dot(d), off = P.pc.clone().sub(a).addScaledVector(d, -s).length();
    const r = -e.root.rotation.y, loc = v => [+(v.x * Math.cos(r) + v.z * Math.sin(r)).toFixed(2), +v.y.toFixed(2), +(-v.x * Math.sin(r) + v.z * Math.cos(r)).toFixed(2)];
    return { s: +s.toFixed(3), off: +off.toFixed(3), L: +L.toFixed(3), dirHand: [+d.dot(P.fd).toFixed(2), +d.dot(P.th).toFixed(2), +d.dot(P.n).toFixed(2)], dirActor: loc(d), pom: loc(a.clone().sub(e.pos)), tip: loc(b.clone().sub(e.pos)), palm: loc(P.pc.clone().sub(e.pos)) }; };
})();
(() => { const T = __dbg.THREE, G = window.__gt; const _a = new T.Vector3(), _b = new T.Vector3(), _m = new T.Matrix4();
  // lab version of the grip seat: slide the sword (orientation as the clip has it) so its grip point sits at a fixed point of the right hand. G.grip2 = { on, h: [hand-local point], s: [joint-local point] }
  G.grip2 = G.grip2 || { on: false, h: [1.2, 14.3, 2.2], s: [0.03, -97.2, 0.17] };
  G.labFix = e => { if (e._labFix) return; e._labFix = true; const proto = Object.getPrototypeOf(e).applyFix; const sm = G.sm(e), j = sm.skeleton.bones[0], hand = G.find(e, /RightHand_\d+$/);
    e.applyFix = function (dt) { proto.call(this, dt); const g = G.grip2; if (!g.on || this._gameGrip) return; hand.updateWorldMatrix(true, false); j.parent.updateWorldMatrix(true, false); _a.fromArray(g.h).applyMatrix4(hand.matrixWorld).applyMatrix4(_m.copy(j.parent.matrixWorld).invert()); j.position.copy(_a).sub(_b.fromArray(g.s).applyQuaternion(j.quaternion)); }; };
  G.OUT = 'D:/claude-work/ashen-vale/_qa/agent_sword/';
})();
(() => { const T = __dbg.THREE, G = window.__gt; const _m = new T.Matrix4(), _g = new T.Matrix4(), _s = new T.Vector3();
  // rigid seat: G.rig2 = { on, m: [16 numbers: sword joint in the right hand's frame] }
  G.rig2 = G.rig2 || { on: false, m: null };
  G.labFix2 = e => { if (e._labFix2) return; e._labFix2 = true; const prev = e.applyFix; const sm = G.sm(e), j = sm.skeleton.bones[0], hand = G.find(e, /RightHand_\d+$/);
    e.applyFix = function (dt) { prev.call(this, dt); const g = G.rig2; if (!g.on || !g.m) return; hand.updateWorldMatrix(true, false); j.parent.updateWorldMatrix(true, false); _m.copy(j.parent.matrixWorld).invert().multiply(hand.matrixWorld).multiply(_g.fromArray(g.m)).decompose(j.position, j.quaternion, _s); }; };
  // take the seat from a held frame (with the slide seat on, so the grip point is already in the palm)
  G.takeSeat = (e, clip, t) => { const j = G.sm(e).skeleton.bones[0], hand = G.find(e, /RightHand_\d+$/); G.rig2.on = false; G.grip2.on = true; G.hold(e, clip, t); hand.updateWorldMatrix(true, false); j.updateWorldMatrix(true, false); G.rig2.m = hand.matrixWorld.clone().invert().multiply(j.matrixWorld).toArray(); G.grip2.on = false; return G.rig2.m; };
})();
