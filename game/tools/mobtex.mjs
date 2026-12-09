// Mobile asset set: same models, every texture downscaled to at most N px (keeps format and mesh compression).
// usage: node mobtex.mjs in.glb out.glb [maxSize]
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { textureCompress } from '@gltf-transform/functions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'; import sharp from 'sharp';
const [, , inp, out, max = '512'] = process.argv; await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(inp);
await doc.transform(textureCompress({ encoder: sharp, resize: [+max, +max], quality: 82 }));
await io.write(out, doc);
