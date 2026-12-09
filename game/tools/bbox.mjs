import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder } from 'meshoptimizer';
import { Matrix4, Vector3 } from '../game/lib/build/three.core.js';
await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(process.argv[2]); const r = doc.getRoot();
for (const nm of process.argv.slice(3)) { const n = r.listNodes().find(x => x.getName() === nm); const W = new Matrix4().fromArray(n.getWorldMatrix());
  if (!n.getMesh()) { const p = new Vector3().setFromMatrixPosition(W); console.log(nm, 'pos', p.toArray().map(v => v.toFixed(2)).join(',')); continue; }
  const mn = new Vector3(1e9, 1e9, 1e9), mx = new Vector3(-1e9, -1e9, -1e9); const a = [];
  for (const p of n.getMesh().listPrimitives()) { const P = p.getAttribute('POSITION'); for (let i = 0; i < P.getCount(); i++) { P.getElement(i, a); const v = new Vector3(...a).applyMatrix4(W); mn.min(v); mx.max(v); } }
  console.log(nm, 'min', mn.toArray().map(v => v.toFixed(2)).join(','), 'max', mx.toArray().map(v => v.toFixed(2)).join(',')); }
