import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(process.argv[2]); const r = doc.getRoot();
const skins = r.listSkins(); const J = new Set(skins.flatMap(s => s.listJoints()));
// which joints carry weights
const used = new Set();
for (const n of r.listNodes()) { const m = n.getMesh(), sk = n.getSkin(); if (!m || !sk) continue; const js = sk.listJoints();
  for (const p of m.listPrimitives()) { const jA = p.getAttribute('JOINTS_0'), wA = p.getAttribute('WEIGHTS_0'); if (!jA) continue; const a = [], w = [];
    for (let i = 0; i < jA.getCount(); i++) { jA.getElement(i, a); wA.getElement(i, w); for (let k = 0; k < 4; k++) if (w[k] > 0.01) used.add(js[a[k]].getName()); } } }
const parent = new Map(); for (const n of r.listNodes()) for (const c of n.listChildren()) parent.set(c, n);
const dump = (n, d) => { const t = n.getTranslation().map(x => x.toFixed(3)); console.log(' '.repeat(d) + n.getName() + (J.has(n) ? (used.has(n.getName()) ? ' [W]' : ' [j]') : '') + (n.getMesh() ? ' <mesh ' + n.getMesh().getName() + (n.getSkin() ? ' skinned' : '') + '>' : '') + ' t=' + t.join(',')); for (const c of n.listChildren()) dump(c, d + 1); };
for (const s of r.listScenes()) for (const n of s.listChildren()) dump(n, 0);
console.log('skins', skins.length, 'weighted joints', used.size);
