// Simplify a dense suit mesh (Tripo) for the suit pipeline: node suit_simp.mjs in.bin out.bin targetTris   (in: u32 nv, u32 ni, f32 pos, f32 nor, u32 idx)
import { MeshoptSimplifier as S } from 'meshoptimizer'; import fs from 'fs'; await S.ready;
const [,, a, b, t] = process.argv, d = fs.readFileSync(a), B = d.buffer.slice(d.byteOffset, d.byteOffset + d.length), [nv, ni] = new Uint32Array(B, 0, 2), P = new Float32Array(B, 8, nv * 3), N = new Float32Array(B, 8 + nv * 12, nv * 3), I = new Uint32Array(B, 8 + nv * 24, ni);
const [J, e] = S.simplifyWithAttributes(I, P, 3, N, 3, [0.35, 0.35, 0.35], null, +t * 3, 0.05, ['Prune']); console.log('tris', ni / 3, '->', J.length / 3, 'err', e);
fs.writeFileSync(b, Buffer.from(J.buffer, J.byteOffset, J.byteLength));
