import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
for (const f of process.argv.slice(2)) {
  const doc = await io.read(f); const r = doc.getRoot();
  let tris = 0; for (const m of r.listMeshes()) for (const p of m.listPrimitives()) { const i = p.getIndices(); tris += (i ? i.getCount() : p.getAttribute('POSITION').getCount()) / 3; }
  console.log('==', f, 'meshes', r.listMeshes().length, 'tris', Math.round(tris), 'mats', r.listMaterials().length, 'tex', r.listTextures().map(t => (t.getImage()?.byteLength/1024|0)+'k'+(t.getSize()||[]).join('x')).join(' '));
  console.log(' anims:', r.listAnimations().map(a => a.getName()).join(' | '));
  const sk = r.listSkins()[0]; if (sk) console.log(' joints', sk.listJoints().length, sk.listJoints().slice(0, 60).map(j => j.getName()).join(','));
}
