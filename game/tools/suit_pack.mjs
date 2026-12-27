// Compress a suit (armour worn as one skinned piece, made by _qa/suit): textures to WebP, geometry with lossless meshopt. node suit_pack.mjs in.glb out.glb   (the phone copies: mobtex.mjs, ktx_build.mjs)
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP } from '@gltf-transform/extensions'; import { listTextureSlots, reorder } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'; import sharp from 'sharp'; import fs from 'fs';
await MeshoptDecoder.ready; await MeshoptEncoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(process.argv[2]); await doc.transform(reorder({ encoder: MeshoptEncoder }));
for (const t of doc.getRoot().listTextures()) { const s = listTextureSlots(t).join(), im = await sharp(t.getImage()).webp({ quality: /normal/i.test(s) ? 84 : /metal/i.test(s) ? 70 : 82, effort: 6 }).toBuffer(); t.setImage(im).setMimeType('image/webp'); console.log(s, (im.length / 1024 | 0) + ' KB'); }
doc.createExtension(EXTTextureWebP).setRequired(true); doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write(process.argv[3], doc); console.log(process.argv[3], (fs.statSync(process.argv[3]).size / 1024 | 0) + ' KB', doc.getRoot().listMeshes().map(m => m.getName() + ' ' + m.listPrimitives()[0].getIndices().getCount() / 3 + ' tris').join(', '));
