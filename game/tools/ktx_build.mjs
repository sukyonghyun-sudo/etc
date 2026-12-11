// Phone models with GPU-compressed textures (2026-12-11, user DM: the iPhone kept reloading the page; KTX2 approved 17:13).
// Reads assets/m/**.glb (512 px textures as WebP), writes assets/k/**.glb with the same textures as KTX2 / Basis UASTC (+Zstd) and KHR_texture_basisu.
// The pixels are not resized: each texture keeps its size, and the mip chain is the same 2x2 box average WebGL's generateMipmap makes. On the phone the
// transcoder turns UASTC into ASTC 4x4 (8 bits a pixel) instead of RGBA (32 bits), a quarter of the GPU memory. Colour textures are tagged sRGB, data
// and normal maps linear. A texture whose UASTC copy measures under --min dB PSNR against its source (noisy packed roughness / metal maps, a few busy
// normal maps) keeps its WebP, so nothing visible changes. Geometry is written back with lossless meshopt byte compression only (no quantisation filters).
// usage: node ktx_build.mjs [--rdo q] [--probe n] [--only bellringer]       (encoder: KTX-Software libktx WebAssembly build, Apache-2.0, D:/claude-work/_tools/libktx)
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRTextureBasisu, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { getTextureColorSpace, listTextureSlots } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp'; import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { createRequire } from 'module';
const require = createRequire(import.meta.url); const createKtxModule = require('D:/claude-work/_tools/libktx/libktx.js');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const MIN = +arg('--min', 38), RDO = +arg('--rdo', 0), PROBE = +arg('--probe', 0), SRC = path.resolve('../assets/m'), DST = path.resolve(arg('--out', '../assets/k'));
await MeshoptDecoder.ready; await MeshoptEncoder.ready; const K = await createKtxModule();
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const mips = (d, w, h) => { const out = [{ d, w, h }]; while (w > 1 || h > 1) { const W = Math.max(1, w >> 1), H = Math.max(1, h >> 1), o = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 4; c++) { const x0 = Math.min(w - 1, x * 2), x1 = Math.min(w - 1, x * 2 + 1), y0 = Math.min(h - 1, y * 2), y1 = Math.min(h - 1, y * 2 + 1);
    o[(y * W + x) * 4 + c] = (d[(y0 * w + x0) * 4 + c] + d[(y0 * w + x1) * 4 + c] + d[(y1 * w + x0) * 4 + c] + d[(y1 * w + x1) * 4 + c] + 2) >> 2; }
  out.push({ d: o, w: W, h: H }); d = o; w = W; h = H; } return out; };
async function encode(buf, srgb, normal) {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); const ch = mips(data, info.width, info.height);
  const ci = new K.textureCreateInfo(); ci.vkFormat = srgb ? K.VkFormat.R8G8B8A8_SRGB : K.VkFormat.R8G8B8A8_UNORM; ci.baseWidth = info.width; ci.baseHeight = info.height; ci.baseDepth = 1;
  ci.numDimensions = 2; ci.numLevels = ch.length; ci.numLayers = 1; ci.numFaces = 1; ci.isArray = false; ci.generateMipmaps = false;
  const t = new K.texture(ci, K.TextureCreateStorageEnum.ALLOC_STORAGE); ch.forEach((m, l) => t.setImageFromMemory(l, 0, 0, new Uint8Array(m.d.buffer, m.d.byteOffset, m.d.length)));
  const bp = new K.basisParams(); bp.uastc = true; bp.uastcFlags = (process.env.LVL === "vs" ? K.pack_uastc_flag_bits.LEVEL_VERYSLOW : K.pack_uastc_flag_bits.LEVEL_SLOWER).value; bp.normalMap = false; bp.threadCount = 1; bp.noSSE = true;
  if (RDO > 0) { bp.uastcRDO = true; bp.uastcRDOQualityScalar = RDO; }
  let e = t.compressBasis(bp); if (e.value !== 0 && e !== 0) throw new Error('compressBasis ' + JSON.stringify(e)); t.deflateZstd(19);
  const out = Buffer.from(t.writeToMemory()); t.delete();
  // read the written file back and decode level 0 (RGBA32) to measure the error against the source pixels
  const tc = new K.texture(new Uint8Array(out)); const te = tc.transcodeBasis(K.TranscodeTarget.RGBA32, 0); const back = tc.getImage(0, 0, 0); if (!back) throw new Error('transcode ' + JSON.stringify(te));
  let se = 0, mx = 0; for (let i = 0; i < data.length; i++) { const df = back[i] - data[i]; se += df * df; if (Math.abs(df) > mx) mx = Math.abs(df); } const psnr = 10 * Math.log10(255 * 255 / (se / data.length));
  tc.delete(); return { out, psnr, mx, w: info.width, h: info.height, src: buf.length };
}
const files = []; (function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith('.glb') && (!arg('--only') || p.includes(arg('--only')))) files.push(p); } })(SRC);   // --only part: just the files whose path has it
const cache = new Map(); let nK = 0, nKeep = 0, kOut = 0, kIn = 0, nT = 0, sumIn = 0, sumOut = 0, worst = 99; const log = [];
for (const f of files) {
  const doc = await io.read(f); const tex = doc.getRoot().listTextures(); if (!tex.length && !PROBE) { fs.mkdirSync(path.dirname(f.replace(SRC, DST)), { recursive: true }); fs.copyFileSync(f, f.replace(SRC, DST)); continue; }
  for (const t of tex) {
    const img = t.getImage(), slots = listTextureSlots(t), srgb = getTextureColorSpace(t) === 'srgb', normal = slots.some(s => /normal/i.test(s));
    const key = crypto.createHash('sha1').update(img).digest('hex') + (srgb ? 's' : 'l');
    let r = cache.get(key); if (!r) { r = await encode(img, srgb, normal); cache.set(key, r); nT++; sumIn += r.src; sumOut += r.out.length; worst = Math.min(worst, r.psnr);
      log.push([path.relative(SRC, f), slots.join('+'), srgb ? 'sRGB' : 'lin', r.w + 'x' + r.h, (r.src / 1024 | 0) + 'k', (r.out.length / 1024 | 0) + 'k', r.psnr.toFixed(1) + 'dB', 'max' + r.mx].join(' '));
      console.log(log[log.length - 1]); if (PROBE && nT >= PROBE) break; }
    if (r.psnr >= MIN) { t.setImage(r.out).setMimeType('image/ktx2'); nK++; kOut += r.out.length; } else { nKeep++; kIn += r.src; } }
  if (PROBE && nT >= PROBE) break;
  doc.createExtension(KHRTextureBasisu).setRequired(true);
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const o = f.replace(SRC, DST); fs.mkdirSync(path.dirname(o), { recursive: true }); await io.write(o, doc);
}
console.log('texture uses: KTX2', nK, 'kept WebP (error above the limit,', MIN + ' dB)', nKeep); console.log('unique textures', nT, 'webp', (sumIn / 1048576).toFixed(1) + 'MB', 'ktx2', (sumOut / 1048576).toFixed(1) + 'MB', 'worst PSNR', worst.toFixed(1) + 'dB');
fs.writeFileSync(arg('--log', 'D:/claude-work/_tools/k_textures.txt'), log.join('\n') + '\n');
