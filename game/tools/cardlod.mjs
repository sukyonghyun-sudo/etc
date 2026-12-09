// LOD for foliage made of cards: keep a random fraction of connected components (cards), widen kept ones slightly.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
const [, , src, dst, keepS, minTris] = process.argv; const keep = +keepS, MIN = +(minTris || 3000);
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(src);
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
  const idx = prim.getIndices(); if (!idx) continue; console.log('prim', prim.getMaterial()?.getName(), idx.getCount()/3); if (/bark|trunk/i.test(prim.getMaterial()?.getName() || '')) continue; const I = idx.getArray(); const nt = I.length / 3; if (nt < MIN) continue;
  const pos = prim.getAttribute('POSITION');
  // union-find over vertices by shared position (weld) so a card is one component
  const key = new Map(), par = new Int32Array(pos.getCount()); const p = [0, 0, 0];
  for (let v = 0; v < pos.getCount(); v++) { pos.getElement(v, p); const k = p.map(x => Math.round(x * 1e4)).join(','); if (!key.has(k)) key.set(k, v); par[v] = key.get(k); }
  const find = v => { while (par[v] !== v) { par[v] = par[par[v]]; v = par[v]; } return v; };
  for (let t = 0; t < nt; t++) { const a = find(I[t * 3]), b = find(I[t * 3 + 1]), c = find(I[t * 3 + 2]); par[b] = a; par[find(c)] = a; }
  const comp = new Map(); for (let t = 0; t < nt; t++) { const r = find(I[t * 3]); if (!comp.has(r)) comp.set(r, []); comp.get(r).push(t); }
  const out = []; let big = 0;
  for (const tris of comp.values()) { const k = tris.length > 400 ? 1 : keep; if (tris.length > 400) big++; if (rnd() < k) for (const t of tris) out.push(I[t * 3], I[t * 3 + 1], I[t * 3 + 2]); }
  idx.setArray(pos.getCount() > 65535 ? new Uint32Array(out) : new Uint16Array(out));
  console.log(mesh.getName(), 'components', comp.size, 'big', big, 'tris', nt, '->', out.length / 3);
}
await io.write(dst, doc);
