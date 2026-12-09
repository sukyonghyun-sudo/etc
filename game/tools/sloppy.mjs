// Aggressive simplification for scanned or auto-UV props whose UV seams block normal simplification.
// usage: node sloppy.mjs in.glb out.glb ratio
// The model is welded by position, simplified with meshoptimizer simplify (permissive), and falls back to simplifySloppy if needed.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, prune, dedup } from '@gltf-transform/functions'; import { MeshoptSimplifier, MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
const [, , inp, out, ratio = '0.03'] = process.argv; await MeshoptSimplifier.ready; await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(inp); let before = 0, after = 0;
for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
  const pos = prim.getAttribute('POSITION'); const idxA = prim.getIndices(); if (!pos) continue;
  const n = pos.getCount(); const P = new Float32Array(n * 3); const v = []; for (let i = 0; i < n; i++) { pos.getElement(i, v); P.set(v, i * 3); }
  let I; if (idxA) { I = new Uint32Array(idxA.getCount()); for (let i = 0; i < I.length; i++) I[i] = idxA.getScalar(i); } else { I = Uint32Array.from({ length: n }, (_, i) => i); }
  before += I.length / 3; const target = Math.max(36, Math.floor(I.length * +ratio / 3) * 3);
  let [R, err] = MeshoptSimplifier.simplify(I, P, 3, target, 0.02, ['Permissive']);
  if (process.env.SLOPPY && R.length > target * 1.6) { [R, err] = MeshoptSimplifier.simplifySloppy(I, P, 3, null, target, 0.02); }
  after += R.length / 3; const acc = doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(R)).setBuffer(doc.getRoot().listBuffers()[0]); prim.setIndices(acc);
}
await doc.transform(prune(), dedup()); await io.write(out, doc); console.log(inp, 'tris', before, '->', after);
