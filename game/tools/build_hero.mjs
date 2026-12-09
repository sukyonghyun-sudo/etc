// Build the new hero GLB: target model + retargeted clips + skinned greatsword fitted to the source sword's grip frame.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { Matrix4, Quaternion, Vector3 } from '../game/lib/build/three.core.js';
import fs from 'fs';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const CFG = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
// one or more retarget outputs (CFG.outs) merged into one clip list
const R = JSON.parse(fs.readFileSync((CFG.outs || [CFG.out])[0], 'utf8')); for (const f of (CFG.outs || []).slice(1)) R.clips.push(...JSON.parse(fs.readFileSync(f, 'utf8')).clips);
const KEEP = new Set(CFG.keepAnims || []);
const M4 = a => new Matrix4().fromArray(a);
const doc = await io.read(CFG.target); const root = doc.getRoot(); const buf = root.listBuffers()[0];
const byName = new Map(root.listNodes().map(n => [n.getName(), n]));
const skin = root.listSkins().slice().sort((a, b) => b.listJoints().length - a.listJoints().length)[0];
const meshNode = root.listNodes().find(n => n.getSkin() === skin); const parentOf = new Map(); for (const n of root.listNodes()) for (const c of n.listChildren()) parentOf.set(c, n);
const skinParent = parentOf.get(meshNode); const SW = M4(skinParent.getWorldMatrix()); const SWi = SW.clone().invert();
const acc = (type, arr) => doc.createAccessor().setType(type).setArray(arr).setBuffer(buf);

// ---------- remove unwanted nodes (props, display bases, unskinned decoration), re-parent loose meshes to bones
for (const nm of CFG.remove || []) { const n = byName.get(nm); if (!n) { console.log('remove: missing', nm); continue; } const kill = []; n.traverse(x => kill.push(x)); kill.reverse().forEach(x => { const m = x.getMesh(); x.dispose(); if (m && !m.listParents().some(p => p.propertyType === 'Node')) m.dispose(); }); }
for (const { node: nm, bone } of CFG.attach || []) { const n = byName.get(nm), b = byName.get(bone); if (!n || !b) { console.log('attach: missing', nm, bone); continue; }
  const W = M4(n.getWorldMatrix()), BW = M4(b.getWorldMatrix()); const L = BW.clone().invert().multiply(W); const p = new Vector3(), q = new Quaternion(), s = new Vector3(); L.decompose(p, q, s);
  parentOf.get(n)?.removeChild(n); b.addChild(n); n.setTranslation(p.toArray()).setRotation(q.toArray()).setScale(s.toArray()); parentOf.set(n, b); }
// ---------- sword: fit target sword geometry into the source greatsword's bone frame
let swordJoint = null;
if (CFG.sword && R.clips[0].sword) {
  const src = await io.read(CFG.source); const sroot = src.getRoot();
  const sNode = sroot.listNodes().find(n => n.getMesh() && /greatsword/i.test(n.getMesh().getName()) && n.getSkin());
  const sSkin = sNode.getSkin(); const sj = sSkin.listJoints(); const bi = sj.findIndex(j => j.getName() === CFG.sword.srcBone); const ibm = []; sSkin.getInverseBindMatrices().getElement(bi, ibm);
  const sBoneW = M4(sj[bi].getWorldMatrix()); const sScale = new Vector3(); sBoneW.decompose(new Vector3(), new Quaternion(), sScale);
  // source sword vertices in bone-local space, scaled to target scene units
  const k = R.hipScale ?? CFG.swordScale ?? 1; const sv = [];
  for (const p of sNode.getMesh().listPrimitives()) { const P = p.getAttribute('POSITION'); const a = [];
    for (let i = 0; i < P.getCount(); i++) { P.getElement(i, a); sv.push(new Vector3(...a).applyMatrix4(M4(ibm)).multiplyScalar(sScale.x * k)); } }
  // target sword vertices in its world
  const tNode = byName.get(CFG.sword.tgtMeshNode); const tv = []; const TW = M4(tNode.getWorldMatrix());
  const meshes = []; tNode.traverse(n => { if (n.getMesh()) meshes.push(n); });
  for (const mn of meshes) { const W = M4(mn.getWorldMatrix()); for (const p of mn.getMesh().listPrimitives()) { const P = p.getAttribute('POSITION'); const a = []; for (let i = 0; i < P.getCount(); i++) { P.getElement(i, a); tv.push(new Vector3(...a).applyMatrix4(W)); } } }
  const frame = (V) => { // principal axes: long axis u (from pommel to tip), flat axis f, normal n; returns origin at pommel end
    const c = V.reduce((a, p) => a.add(p), new Vector3()).multiplyScalar(1 / V.length);
    let far = V[0]; for (const p of V) if (p.distanceTo(c) > far.distanceTo(c)) far = p; let far2 = V[0]; for (const p of V) if (p.distanceTo(far) > far2.distanceTo(far)) far2 = p;
    const u = far2.clone().sub(far).normalize(); let mn = Infinity, mx = -Infinity; for (const p of V) { const d = p.clone().sub(c).dot(u); mn = Math.min(mn, d); mx = Math.max(mx, d); }
    // width profile along u to find the crossguard (widest slice)
    const NB = 40, wid = new Array(NB).fill(0); const tmpv = new Vector3();
    for (const p of V) { const d = p.clone().sub(c).dot(u); const b = Math.min(NB - 1, Math.floor((d - mn) / (mx - mn) * NB)); const perp = tmpv.copy(p).sub(c).addScaledVector(u, -p.clone().sub(c).dot(u)).length(); wid[b] = Math.max(wid[b], perp); }
    let gb = 0; for (let b = 0; b < NB; b++) if (wid[b] > wid[gb]) gb = b; const hiltAtMin = gb < NB / 2; if (!hiltAtMin) u.negate();
    const lo = hiltAtMin ? mn : -mx; const pommel = c.clone().addScaledVector(u, lo); const len = mx - mn;
    // flat axis: direction of max spread perpendicular to u in the blade part (beyond the guard)
    let best = null, bv = -1; for (let a = 0; a < 90; a++) { const t = a / 90 * Math.PI; const ref = Math.abs(u.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0); const e1 = ref.clone().cross(u).normalize(), e2 = u.clone().cross(e1).normalize(); const dir = e1.clone().multiplyScalar(Math.cos(t)).addScaledVector(e2, Math.sin(t));
      let s = 0; for (const p of V) { const d = p.clone().sub(pommel).dot(u); if (d < len * 0.35) continue; s = Math.max(s, Math.abs(p.clone().sub(c).dot(dir))); } if (s > bv) { bv = s; best = dir; } }
    const f = best.normalize(), n = u.clone().cross(f).normalize(); return { u, f, n, pommel, len, guard: (gb + 0.5) / NB };
  };
  const FS = frame(sv), FT = frame(tv); console.log('src sword len', FS.len.toFixed(3), 'guard', FS.guard.toFixed(2), '| tgt sword len', FT.len.toFixed(3), 'guard', FT.guard.toFixed(2));
  const kk = (FS.len / FT.len) * (CFG.sword.lenMul || 1);
  const Bs = new Matrix4().makeBasis(FS.u, FS.f, FS.n), Bt = new Matrix4().makeBasis(FT.u, FT.f, FT.n);
  const Rm = Bs.clone().multiply(Bt.clone().transpose()); // maps target axes -> source axes
  // joint node + skinned mesh
  swordJoint = doc.createNode('Greatsword_joint'); skinParent.addChild(swordJoint);
  // constant scale part of joint local = scale of inv(SW)
  const sws = new Vector3(); SWi.decompose(new Vector3(), new Quaternion(), sws); swordJoint.setScale(sws.toArray());
  const S0 = new Matrix4().makeScale(sws.x, sws.y, sws.z);
  for (const mn of meshes) { const W = M4(mn.getWorldMatrix());
    for (const p of mn.getMesh().listPrimitives()) { const P = p.getAttribute('POSITION'); const N = p.getAttribute('NORMAL'); const T4 = p.getAttribute('TANGENT'); const cnt = P.getCount(); const np = new Float32Array(cnt * 3), nn = N ? new Float32Array(cnt * 3) : null, nt = T4 ? new Float32Array(cnt * 4) : null; const a = [];
      const nmW = new Matrix4().extractRotation(W); 
      for (let i = 0; i < cnt; i++) { P.getElement(i, a); const v = new Vector3(...a).applyMatrix4(W).sub(FT.pommel).applyMatrix4(Rm).multiplyScalar(kk).add(FS.pommel).applyMatrix4(S0); np.set(v.toArray(), i * 3);
        if (N) { N.getElement(i, a); const w = new Vector3(...a).applyMatrix4(nmW).applyMatrix4(Rm).normalize(); nn.set(w.toArray(), i * 3); }
        if (T4) { T4.getElement(i, a); const w = new Vector3(a[0], a[1], a[2]).applyMatrix4(nmW).applyMatrix4(Rm).normalize(); nt.set([...w.toArray(), a[3]], i * 4); } }
      p.setAttribute('POSITION', acc('VEC3', np)); if (N) p.setAttribute('NORMAL', acc('VEC3', nn)); if (T4) p.setAttribute('TANGENT', acc('VEC4', nt));
      const J = new Uint16Array(cnt * 4), Wt = new Float32Array(cnt * 4); for (let i = 0; i < cnt; i++) Wt[i * 4] = 1; // joint index set below
      p.setAttribute('JOINTS_0', acc('VEC4', J)); p.setAttribute('WEIGHTS_0', acc('VEC4', Wt)); }
    mn.getMesh().setName('Greatsword'); const holder = doc.createNode('Greatsword').setMesh(mn.getMesh()); skinParent.addChild(holder);
    const sSk = doc.createSkin('GreatswordSkin').addJoint(swordJoint).setSkeleton(swordJoint); sSk.setInverseBindMatrices(acc('MAT4', new Float32Array(S0.clone().invert().toArray()))); holder.setSkin(sSk); }
  tNode.dispose(); meshes.forEach(m => { if (!m.isDisposed()) m.dispose(); });
}

// ---------- animations
for (const a of root.listAnimations()) if (!KEEP.has(a.getName())) a.dispose();
for (const C of R.clips) {
  const A = doc.createAnimation(C.name); const times = new Float32Array(C.frames); for (let i = 0; i < C.frames; i++) times[i] = Math.min(C.dur, i / R.fps); const tin = acc('SCALAR', times);
  for (const nm in C.tracks) { const node = byName.get(nm); if (!node) continue; const tr = C.tracks[nm];
    const T = new Float32Array(tr.t), Q = new Float32Array(tr.r); let tVar = 0; const t0 = node.getTranslation(); for (let i = 0; i < T.length; i += 3) tVar = Math.max(tVar, Math.abs(T[i] - t0[0]) + Math.abs(T[i + 1] - t0[1]) + Math.abs(T[i + 2] - t0[2]));
    const s0 = node.getScale(); let sVar = 0; for (let i = 0; i < tr.s.length; i += 3) sVar = Math.max(sVar, Math.abs(tr.s[i] - s0[0]) + Math.abs(tr.s[i + 1] - s0[1]) + Math.abs(tr.s[i + 2] - s0[2]));
    let sTrack = false; if (sVar > 1e-3) { let c = 0; for (let i = 0; i < tr.s.length; i += 3) c = Math.max(c, Math.abs(tr.s[i] - tr.s[0]) + Math.abs(tr.s[i + 1] - tr.s[1]) + Math.abs(tr.s[i + 2] - tr.s[2]));
      if (c < 1e-3) { if (C === R.clips[0]) node.setScale(tr.s.slice(0, 3)); } else { sTrack = true; console.log('scale track', C.name, nm, c.toFixed(4)); } }
    if (sTrack) { const sS = doc.createAnimationSampler().setInput(tin).setOutput(acc('VEC3', new Float32Array(tr.s))).setInterpolation('LINEAR'); A.addSampler(sS); A.addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath('scale').setSampler(sS)); }
    const sQ = doc.createAnimationSampler().setInput(tin).setOutput(acc('VEC4', Q)).setInterpolation('LINEAR'); A.addSampler(sQ); A.addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath('rotation').setSampler(sQ));
    if (tVar > 1e-4 * (CFG.posTol || 1)) { const sT = doc.createAnimationSampler().setInput(tin).setOutput(acc('VEC3', T)).setInterpolation('LINEAR'); A.addSampler(sT); A.addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath('translation').setSampler(sT)); } }
  if (swordJoint && C.sword) { const T = new Float32Array(C.sword.t.length), Q = new Float32Array(C.sword.r.length);
    for (let i = 0; i < C.frames; i++) { const Wm = new Matrix4().compose(new Vector3(...C.sword.t.slice(i * 3, i * 3 + 3)), new Quaternion(...C.sword.r.slice(i * 4, i * 4 + 4)), new Vector3(1, 1, 1)); const L = SWi.clone().multiply(Wm); const p = new Vector3(), q = new Quaternion(), s = new Vector3(); L.decompose(p, q, s); T.set(p.toArray(), i * 3); Q.set(q.toArray(), i * 4); }
    for (let i = 4; i < Q.length; i += 4) { const d = Q[i] * Q[i - 4] + Q[i + 1] * Q[i - 3] + Q[i + 2] * Q[i - 2] + Q[i + 3] * Q[i - 1]; if (d < 0) for (let j = 0; j < 4; j++) Q[i + j] *= -1; }
    const sT = doc.createAnimationSampler().setInput(tin).setOutput(acc('VEC3', T)).setInterpolation('LINEAR'), sQ = doc.createAnimationSampler().setInput(tin).setOutput(acc('VEC4', Q)).setInterpolation('LINEAR');
    A.addSampler(sT).addSampler(sQ); A.addChannel(doc.createAnimationChannel().setTargetNode(swordJoint).setTargetPath('translation').setSampler(sT)); A.addChannel(doc.createAnimationChannel().setTargetNode(swordJoint).setTargetPath('rotation').setSampler(sQ)); }
}
// rest pose = first frame of idle for nodes animated on that path in every clip (static views, bounding boxes, portraits)
{ const anims = root.listAnimations(); const idle = anims.find(a => (CFG.restClip ? a.getName() === CFG.restClip : /Idle/.test(a.getName()))) || anims[0]; const cnt = new Map();
  for (const a of anims) for (const ch of a.listChannels()) { const k = ch.getTargetNode().getName() + '|' + ch.getTargetPath(); cnt.set(k, (cnt.get(k) || 0) + 1); }
  for (const ch of idle.listChannels()) { const n = ch.getTargetNode(), path = ch.getTargetPath(); if (cnt.get(n.getName() + '|' + path) !== anims.length) continue; const o = ch.getSampler().getOutput(); const v = []; o.getElement(0, v);
    if (path === 'rotation') n.setRotation(v); else if (path === 'translation') n.setTranslation(v); else if (path === 'scale') n.setScale(v); } }
await io.write(CFG.build, doc); console.log('wrote', CFG.build);
