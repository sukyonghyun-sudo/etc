import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder } from 'meshoptimizer';
await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(process.argv[2]); const r = doc.getRoot(); const par = new Map(); for (const n of r.listNodes()) for (const c of n.listChildren()) par.set(c, n);
for (const nm of process.argv.slice(3)) { const n = r.listNodes().find(x => x.getName() === nm); let p = n, s = []; while (p) { s.push(p.getName()); p = par.get(p); } console.log(s.join(' < ')); }
