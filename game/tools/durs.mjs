import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder } from 'meshoptimizer';
await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(process.argv[2]); for (const a of doc.getRoot().listAnimations()) { let d = 0; for (const c of a.listChannels()) { const t = c.getSampler().getInput(); d = Math.max(d, t.getMax([])[0]); } console.log(a.getName(), d.toFixed(2)); }
