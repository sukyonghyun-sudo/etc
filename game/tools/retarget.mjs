// Retarget the existing hero animation set onto a new rigged character (world-space delta retargeting with rest-pose alignment).
// usage: node retarget.mjs config.json
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { Matrix4, Quaternion, Vector3 } from '../game/lib/build/three.core.js';
import fs from 'fs';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const CFG = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const FPS = CFG.fps || 30;
const M4 = a => new Matrix4().fromArray(a);
const nodeLocal = (n) => new Matrix4().compose(new Vector3(...n.getTranslation()), new Quaternion(...n.getRotation()), new Vector3(...n.getScale()));

function rigInfo(doc, skinMeshHint) {
  const r = doc.getRoot(); const parent = new Map(); for (const n of r.listNodes()) for (const c of n.listChildren()) parent.set(c, n);
  const byName = new Map(r.listNodes().map(n => [n.getName(), n]));
  // pick the skin with most joints (body)
  const skins = r.listSkins().slice().sort((a, b) => b.listJoints().length - a.listJoints().length); const skin = skins[0];
  const joints = skin.listJoints(); const ibm = skin.getInverseBindMatrices();
  // the skin space = world of the parent of a skinned mesh node using this skin
  const meshNode = r.listNodes().find(n => n.getSkin() === skin);
  // three.js/glTF skinning: v_world = sum(jointWorld * IBM * v). The root joint is unposed, so X = rootWorld * IBM(root) maps bind space -> scene space.
  // bind = inv(IBM) as three.js uses it (glTF ignores the mesh node transform). Its frame matches the scene rotation-wise; only its scale/offset differ.
  const a = []; const skinSpace = new Matrix4();
  const bind = new Map();
  joints.forEach((j, i) => { ibm.getElement(i, a); bind.set(j.getName(), skinSpace.clone().multiply(M4(a).invert())); });
  return { r, parent, byName, skin, joints, bind, skinSpace, meshNode };
}

// ---------- source sampling
function sampler(ch) { const s = ch.getSampler(); const t = s.getInput().getArray(); const O = s.getOutput(); const n = O.getElementSize();
  // read through getElement so quantized (normalized int) outputs are decoded to floats
  const v = new Float32Array(O.getCount() * n); const e = []; for (let i = 0; i < O.getCount(); i++) { O.getElement(i, e); v.set(e, i * n); } return { path: ch.getTargetPath(), node: ch.getTargetNode(), t, v, n, interp: s.getInterpolation() }; }
function sampleAt(S, time) { const { t, v, n } = S; let i = 0; if (time <= t[0]) { const r = Array.from(v.slice(0, n)); return n === 4 ? new Quaternion(...r).normalize().toArray() : r; } if (time >= t[t.length - 1]) { const r = Array.from(v.slice((t.length - 1) * n, t.length * n)); return n === 4 ? new Quaternion(...r).normalize().toArray() : r; }
  while (i < t.length - 2 && t[i + 1] < time) i++; const k = (time - t[i]) / (t[i + 1] - t[i]);
  const A = v.slice(i * n, i * n + n), B = v.slice((i + 1) * n, (i + 1) * n + n);
  if (n === 4) { const qa = new Quaternion(...A).normalize(), qb = new Quaternion(...B).normalize(); return qa.slerp(qb, S.interp === 'STEP' ? 0 : k).normalize().toArray(); }
  return Array.from(A, (x, j) => S.interp === 'STEP' ? x : x + (B[j] - x) * k); }

const src = await io.read(CFG.source); const S = rigInfo(src);
const tgtDoc = await io.read(CFG.target); const T = rigInfo(tgtDoc);
console.log('source skin joints', S.joints.length, 'target skin joints', T.joints.length);

// world matrix of a node in a posed hierarchy: locals map overrides
function worldOf(info, node, locals, cache) { if (cache.has(node)) return cache.get(node); const p = info.parent.get(node); const L = locals.get(node) || nodeLocal(node);
  const w = p ? worldOf(info, p, locals, cache).clone().multiply(L) : L.clone(); cache.set(node, w); return w; }
const pos = m => new Vector3().setFromMatrixPosition(m); const rot = m => { const p = new Vector3(), q = new Quaternion(), s = new Vector3(); m.decompose(p, q, s); return q.normalize(); };

// ---------- target virtual (anatomical) tree from bind pose
const MAP = CFG.map; // target -> source
const used = new Set(CFG.weighted || []);
if (!CFG.weighted) for (const n of T.r.listNodes()) { const m = n.getMesh(), sk = n.getSkin(); if (!m || !sk) continue; const js = sk.listJoints();
  for (const pr of m.listPrimitives()) { const jA = pr.getAttribute('JOINTS_0'), wA = pr.getAttribute('WEIGHTS_0'); if (!jA) continue; const a = [], w = [];
    for (let i = 0; i < jA.getCount(); i++) { jA.getElement(i, a); wA.getElement(i, w); for (let k = 0; k < 4; k++) if (w[k] > 0.001) used.add(js[a[k]].getName()); } } }
for (const k of Object.keys(MAP)) used.add(k); console.log('weighted target joints', used.size);
const tParentAnat = {}; // anatomical parent per target joint
for (const j of T.joints) { const nm = j.getName(); if (!used.has(nm)) continue; let p = T.parent.get(j); while (p && !(used.has(p.getName()) && T.bind.has(p.getName()))) p = T.parent.get(p); tParentAnat[nm] = CFG.anat?.[nm] ?? (p ? p.getName() : null); }
const order = []; { const seen = new Set(); const visit = nm => { if (seen.has(nm)) return; const p = tParentAnat[nm]; if (p) visit(p); seen.add(nm); order.push(nm); }; Object.keys(tParentAnat).forEach(visit); }
// bind world (scene space) of target joints
const tBind = {}; for (const nm of order) tBind[nm] = T.bind.get(nm).clone();
const sBind = {}; for (const [k, m] of S.bind) sBind[k] = m.clone();
// aligned rest: rotate target bones so their aim directions match the source rest directions
const aligned = {}; for (const nm of order) aligned[nm] = tBind[nm].clone();
const children = {}; for (const nm of order) { const p = tParentAnat[nm]; if (p) (children[p] ||= []).push(nm); }
const relBind = {}; for (const nm of order) { const p = tParentAnat[nm]; relBind[nm] = p ? tBind[p].clone().invert().multiply(tBind[nm]) : null; }
function recompute(nm) { for (const c of children[nm] || []) { aligned[c] = aligned[nm].clone().multiply(relBind[c]); recompute(c); } }
for (const nm of order) { const aim = CFG.aim?.[nm]; if (!aim || CFG.noAlign) continue; const sa = MAP[nm], sb = MAP[aim]; if (!sa || !sb || !sBind[sa] || !sBind[sb]) continue;
  const dT = pos(aligned[aim]).sub(pos(aligned[nm])).normalize(); const dS = pos(sBind[sb]).sub(pos(sBind[sa])).normalize();
  const R = new Quaternion().setFromUnitVectors(dT, dS); const P = pos(aligned[nm]); const Q = R.multiply(rot(aligned[nm])); const sc = new Vector3(); aligned[nm].decompose(new Vector3(), new Quaternion(), sc);
  aligned[nm] = new Matrix4().compose(P, Q, sc); recompute(nm); }
const relAligned = {}; for (const nm of order) { const p = tParentAnat[nm]; relAligned[nm] = p ? aligned[p].clone().invert().multiply(aligned[nm]) : null; }

// heights for hip translation scale
const hipT = CFG.hips, hipS = MAP[hipT];
const [tF, sF] = CFG.feet; const sclOf = m => { const v = new Vector3(); m.decompose(new Vector3(), new Quaternion(), v); return v.x; };
const tHipNode = T.byName.get(hipT), sHipNode = S.byName.get(hipS);
const tSceneK = sclOf(M4(tHipNode.getWorldMatrix())) / sclOf(tBind[hipT]), sSceneK = sclOf(M4(sHipNode.getWorldMatrix())) / sclOf(sBind[hipS]);
const scaleK = ((pos(tBind[hipT]).y - pos(tBind[tF]).y) * tSceneK) / ((pos(sBind[hipS]).y - pos(sBind[sF]).y) * sSceneK);
const sBindScene = {}; // source bind positions in scene units (relative to hips) for hip deltas
const tHipScene = M4(tHipNode.getWorldMatrix()); const tHipSceneP = pos(tHipScene), tHipSceneS = sclOf(tHipScene);
// source hip bind position in scene space: assume source default pose hips ~ bind height; use default world position at rest as reference
const sHipRestScene = pos(M4(sHipNode.getWorldMatrix()));
console.log('hip scale', scaleK.toFixed(4), 'target hip y', pos(tBind[hipT]).y.toFixed(3), 'source hip y', pos(sBind[hipS]).y.toFixed(3));

// ---------- per clip
const out = { fps: FPS, clips: [] };
const srcAnims = new Map(S.r.listAnimations().map(a => [a.getName(), a]));
const tJointByName = new Map(T.joints.map(j => [j.getName(), j]));
// target nodes in actual-hierarchy order (all joints + extra)
const tActualOrder = []; { const seen = new Set(); const visit = n => { if (seen.has(n)) return; const p = T.parent.get(n); if (p) visit(p); seen.add(n); tActualOrder.push(n); }; T.joints.forEach(visit); }
function srcLocalsAt(A, time) { const chans = A.listChannels().map(sampler); const sl = new Map(); const tmp = new Map();
  for (const c of chans) { const o = tmp.get(c.node) || { t: c.node.getTranslation(), r: c.node.getRotation(), s: c.node.getScale() }; const v = sampleAt(c, time); if (c.path === 'translation') o.t = v; else if (c.path === 'rotation') o.r = v; else if (c.path === 'scale') o.s = v; tmp.set(c.node, o); }
  for (const [n, o] of tmp) sl.set(n, new Matrix4().compose(new Vector3(...o.t), new Quaternion(...o.r), new Vector3(...o.s))); return sl; }
let holdW = null, holdSet = new Set(CFG.hold?.bones || []);
if (CFG.hold) { const hl = srcLocalsAt(srcAnims.get(CFG.hold.clip), CFG.hold.t || 0); const hc = new Map(); holdW = nm => worldOf(S, S.byName.get(nm), hl, hc); }
const clipList = CFG.clips.map(c => typeof c === 'string' ? { src: c, name: c } : c);
for (const { src: clipName, name: outName, speed = 1 } of clipList) {
  const A = srcAnims.get(clipName); if (!A) { console.log('missing clip', clipName); continue; }
  const chans = A.listChannels().map(sampler); let dur = 0; for (const c of chans) dur = Math.max(dur, c.t[c.t.length - 1]);
  const nF = Math.max(2, Math.round(dur / speed * FPS) + 1); const tracks = {}; // name -> {t:[], r:[]}
  const sword = CFG.sword ? { t: [], r: [] } : null;
  for (let f = 0; f < nF; f++) { const time = Math.min(dur, f / FPS * speed);
    // source locals at time
    const sl = new Map(); const tmp = new Map();
    for (const c of chans) { const o = tmp.get(c.node) || { t: c.node.getTranslation(), r: c.node.getRotation(), s: c.node.getScale() }; const v = sampleAt(c, time); if (c.path === 'translation') o.t = v; else if (c.path === 'rotation') o.r = v; else if (c.path === 'scale') o.s = v; tmp.set(c.node, o); }
    for (const [n, o] of tmp) sl.set(n, new Matrix4().compose(new Vector3(...o.t), new Quaternion(...o.r), new Vector3(...o.s)));
    const sc = new Map(); const sW = nm => worldOf(S, S.byName.get(nm), sl, sc);
    // desired target worlds (virtual tree)
    const want = {};
    for (const nm of order) { const sn = MAP[nm]; const p = tParentAnat[nm];
      if (sn && S.bind.has(sn)) { const D = (holdSet.has(nm) ? rot(holdW(sn)) : rot(sW(sn))).multiply(rot(sBind[sn]).invert()); const Q = D.multiply(rot(aligned[nm]));
        let P, scl; if (nm === hipT) { const d = pos(sW(sn)).sub(sHipRestScene).multiplyScalar(scaleK); if (CFG.inPlace) { d.x = 0; d.z = 0; } P = tHipSceneP.clone().add(d); scl = new Vector3(tHipSceneS, tHipSceneS, tHipSceneS); }
        else { const pm = want[p].clone().multiply(relAligned[nm]); P = pos(pm); scl = new Vector3(); pm.decompose(new Vector3(), new Quaternion(), scl); }
        want[nm] = new Matrix4().compose(P, Q, scl); }
      else want[nm] = p ? want[p].clone().multiply(relAligned[nm]) : aligned[nm].clone(); }
    // convert to actual locals (scene space -> parent space)
    const tl = new Map(); const tc = new Map();
    for (const n of tActualOrder) { const nm = n.getName(); if (!want[nm]) continue; const par = T.parent.get(n); const pw = par ? worldOf(T, par, tl, tc) : new Matrix4();
      const L = pw.clone().invert().multiply(want[nm]); tl.set(n, L); tc.delete(n); for (const k of [...tc.keys()]) { /* invalidate descendants lazily */ }
      const p = new Vector3(), q = new Quaternion(), s = new Vector3(); L.decompose(p, q, s); const tr = (tracks[nm] ||= { t: [], r: [], s: [] }); tr.t.push(...p.toArray()); tr.r.push(...q.toArray()); tr.s.push(...s.toArray()); }
    if (sword) { const hS = sW(CFG.sword.srcHand), gS = sW(CFG.sword.srcBone); const hT = want[CFG.sword.tgtHand];
      const P = pos(hT).add(pos(gS).sub(pos(hS)).multiplyScalar(scaleK)); const Q = rot(gS); sword.t.push(...P.toArray()); sword.r.push(...Q.toArray()); }
  }
  // fix quaternion sign continuity
  for (const k in tracks) { const r = tracks[k].r; for (let i = 4; i < r.length; i += 4) { const d = r[i] * r[i - 4] + r[i + 1] * r[i - 3] + r[i + 2] * r[i - 2] + r[i + 3] * r[i - 1]; if (d < 0) for (let j = 0; j < 4; j++) r[i + j] *= -1; } }
  if (sword) { const r = sword.r; for (let i = 4; i < r.length; i += 4) { const d = r[i] * r[i - 4] + r[i + 1] * r[i - 3] + r[i + 2] * r[i - 2] + r[i + 3] * r[i - 1]; if (d < 0) for (let j = 0; j < 4; j++) r[i + j] *= -1; } }
  out.clips.push({ name: outName, frames: nF, dur: dur / speed, tracks, sword });
  console.log('clip', clipName, 'frames', nF, 'dur', dur.toFixed(2));
}
out.hipScale = scaleK; out.alignedRest = Object.fromEntries(order.map(nm => [nm, aligned[nm].toArray()]));
fs.writeFileSync(CFG.out, JSON.stringify(out));
console.log('wrote', CFG.out);
