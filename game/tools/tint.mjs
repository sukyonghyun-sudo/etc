// Offline albedo grade for world consistency: node tint.mjs in.glb out.glb sat bright [hue] [r,g,b]
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
const [,, inp, out, sat = '1', bri = '1', hue = '0', tint = ''] = process.argv;
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(inp);
const done = new Set();
for (const m of doc.getRoot().listMaterials()) { const t = m.getBaseColorTexture(); if (!t || done.has(t)) continue; done.add(t);
  const img = Buffer.from(t.getImage()); const meta = await sharp(img).metadata(); let s = sharp(img).modulate({ saturation: +sat, brightness: +bri, hue: +hue });
  if (tint && meta.channels >= 3) { const [r, g, b] = tint.split(',').map(Number); s = meta.channels === 4 ? s.linear([r, g, b, 1], [0, 0, 0, 0]) : s.linear([r, g, b], [0, 0, 0]); }
  t.setImage(new Uint8Array(await s.webp({ quality: 88 }).toBuffer())).setMimeType('image/webp');
  console.log('graded', m.getName(), t.getName()); }
await io.write(out, doc);
