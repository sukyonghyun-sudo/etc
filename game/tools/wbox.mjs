// world-space bbox of a glb (all mesh nodes), prints size and min/max
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder } from 'meshoptimizer';
import { Matrix4, Vector3, Box3 } from '../game/lib/build/three.core.js';
await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
for (const f of process.argv.slice(2)) { const doc = await io.read(f); const B = new Box3(); const v = [];
  for (const n of doc.getRoot().listNodes()) { const m = n.getMesh(); if (!m) continue; const W = new Matrix4().fromArray(n.getWorldMatrix());
    for (const p of m.listPrimitives()) { const a = p.getAttribute('POSITION'); for (let i = 0; i < a.getCount(); i += 7) { a.getElement(i, v); B.expandByPoint(new Vector3(...v).applyMatrix4(W)); } } }
  const s = B.getSize(new Vector3()); console.log(f.split('/').pop().padEnd(16), 'size', s.toArray().map(x => x.toFixed(2)).join(' '), 'min', B.min.toArray().map(x => x.toFixed(2)).join(' ')); }
