// The dead god of the title (12-28, K153): node god_lod.mjs in.glb out.glb tris texSize   (weld, simplify, one colour picture, feet at 0, 1 unit high, meshopt)
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { weld, simplify, textureCompress, prune, dedup, reorder, quantize, normals } from '@gltf-transform/functions'; import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'; import sharp from 'sharp';
const [, , a, b, T, S] = process.argv; await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder }), d = await io.read(a), R = d.getRoot();
for (const m of R.listMaterials()) { m.setNormalTexture(null); m.setMetallicRoughnessTexture(null); m.setOcclusionTexture(null); m.setEmissiveTexture(null); }
const tri = () => { let t = 0; for (const m of R.listMeshes()) for (const p of m.listPrimitives()) t += p.getIndices().getCount() / 3; return t; };
await d.transform(weld()); const n0 = tri(); await d.transform(simplify({ simplifier: MeshoptSimplifier, ratio: +T / n0, error: 0.01 }), prune(), dedup(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [+S, +S], quality: 82 }), reorder({ encoder: MeshoptEncoder }), quantize());
d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER }); await io.write(b, d); console.log(n0, '->', tri());
