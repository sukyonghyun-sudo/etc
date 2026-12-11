// Phone copies of the standalone ground and impact textures (12-12, user: the game keeps closing on the phone). Same encoder and rule as ktx_build.mjs:
// KTX2 / Basis UASTC + Zstd, the same mip chain, the copy kept only if it measures at least --min dB PSNR against the WebP (else the WebP stays).
// On an iPhone each 1024 px texture goes from 5.3 MB (RGBA + mips) to 1.3 MB (ASTC 4x4). Writes assets/tex/k/<name>.ktx2. usage: node ktx_tex.mjs
import sharp from 'sharp'; import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const require = createRequire(import.meta.url); const createKtxModule = require('D:/claude-work/_tools/libktx/libktx.js');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const MIN = +arg('--min', 38), RDO = 0; const K = await createKtxModule();
const T = path.resolve('../assets/tex'), OUT = path.join(T, 'k'); fs.mkdirSync(OUT, { recursive: true });
const LIST = [['burned_ground_01_1k_ch', 1], ['burned_ground_01_1k_nra', 0], ['brown_mud_rocks_01_1k_ch', 1], ['brown_mud_rocks_01_1k_nra', 0], ['monastery_stone_floor_1k_ch', 1], ['monastery_stone_floor_1k_nra', 0], ['fx_crack', 0], ['fx_rocks', 0]];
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
for (const [n, srgb] of LIST) { const buf = await sharp(fs.readFileSync(path.join(T, n + '.webp'))).flip().png().toBuffer();   /* KTX2 is drawn without the flipY a WebP gets: stored upside down so both land the same way */ const r = await encode(buf, !!srgb, false); const ok = r.psnr >= MIN; const o = path.join(OUT, n + '.ktx2');
  if (ok) fs.writeFileSync(o, r.out); else if (fs.existsSync(o)) fs.unlinkSync(o);
  console.log(n, r.w + 'x' + r.h, srgb ? 'sRGB' : 'lin', (fs.statSync(path.join(T, n + '.webp')).size / 1024 | 0) + 'k webp ->', (r.out.length / 1024 | 0) + 'k ktx2', r.psnr.toFixed(1) + 'dB max' + r.mx, ok ? 'WRITTEN' : 'kept webp'); }
