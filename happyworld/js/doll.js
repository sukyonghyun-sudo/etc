// Reads a sewn doll (models/*.bin) and gives it bones, cloth, fuzz and loose fibres.
import * as T from 'three';
import { make, tex, wig, strands, fuzzy, strandy, G } from './cloth.js';
export async function read(name) {
  const b = await (await fetch(`./models/${name}.bin`)).arrayBuffer(), h = new DataView(b).getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, h)).trim()), o = 8 + h, P = H.puppets[name]; P.name = name;
  P.geo = P.parts.map(d => {
    const n = d.n, g = new T.BufferGeometry(), q = new Uint16Array(b, o + d.p, n * 3), p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = P.lo[i % 3] + q[i] / 65535 * (P.hi[i % 3] - P.lo[i % 3]);
    const nb = new Int8Array(b, o + d.nn, n * 3), nf = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) nf[i] = nb[i] / 127;
    const c3 = new Uint8Array(b, o + d.c, n * 3), c = new Uint8Array(n * 4).fill(255); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[i * 4 + k] = c3[i * 3 + k];
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nf, 3)); g.setAttribute('col', new T.BufferAttribute(c, 4, true)); g.setAttribute('aux', new T.BufferAttribute(new Uint8Array(b.slice(o + d.x, o + d.x + n * 4)), 4, true));
    g.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(b.slice(o + d.j, o + d.j + n * 4)), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(new Uint8Array(b.slice(o + d.w, o + d.w + n * 4)), 4, true));
    g.setAttribute('uvs', new T.BufferAttribute(d.uv >= 0 ? new Float32Array(b.slice(o + d.uv, o + d.uv + n * 8)) : new Float32Array(n * 2), 2)); g.setIndex(new T.BufferAttribute(d.wide ? new Uint32Array(b.slice(o + d.i, o + d.i + d.k * 4)) : new Uint16Array(b.slice(o + d.i, o + d.i + d.k * 2)), 1)); return [d.mat, g];
  });
  P.wigs = (P.hair ?? []).map(d => { const q = new Uint16Array(b, o + d.g, d.n * d.k * 3), g = new Float32Array(q.length); for (let i = 0; i < q.length; i++) g[i] = d.lo[i % 3] + q[i] / 65535 * (d.hi[i % 3] - d.lo[i % 3]); return wig({ ...d, g, c: new Uint8Array(b, o + d.c, d.n * 3) }, G.wig ?? 1); });
  return P;
}
export class Doll extends T.Group {
  constructor(P, { shells = true, img = {} } = {}) {
    super(); this.B = {}; this.rest = {}; this.mats = []; const bones = P.bones.map(b => { const o = new T.Bone(); o.name = b.n; this.B[b.n] = o; return o; });
    P.bones.forEach((b, i) => { const q = new T.Vector3(...b.at); if (b.p >= 0) { q.sub(new T.Vector3(...P.bones[b.p].at)); bones[b.p].add(bones[i]); } else this.add(bones[i]); bones[i].position.copy(q); this.rest[b.n] = q.clone(); });
    this.updateMatrixWorld(true); const sk = this.sk = new T.Skeleton(bones); this.meshes = {};
    if (P.wigs.length && G.strands) for (const g of P.wigs) { const m = make('wig', 'STRAND'), q = new T.SkinnedMesh(g, m); q.bind(sk, new T.Matrix4()); q.frustumCulled = false; q.receiveShadow = true; this.add(q); this.mats.push(m); }
    const face = P.face && { ...P.face, tex: tex('face_' + P.name) }; if (face) face.tex.wrapS = face.tex.wrapT = T.ClampToEdgeWrapping;
    for (const [k, g] of P.geo) {
      const add = (geo, m, cast) => { const s = new T.SkinnedMesh(geo, m); s.bind(sk, new T.Matrix4()); s.frustumCulled = false; s.castShadow = cast; s.receiveShadow = true; this.add(s); this.mats.push(m); return s; };
      if (k === 'dome') { const m = new T.MeshPhysicalMaterial({ transparent: true, opacity: .16, roughness: .06, color: 0xffffff, specularIntensity: 1 }); const s = add(g, m, false); s.renderOrder = 5; continue; }
      const m = make(k, '', { img: img[k], face }), s = add(g, m, true); this.meshes[k] = s;
      if (shells && fuzzy(k) && G.shells) { const q = new T.InstancedBufferGeometry(); for (const a in g.attributes) q.setAttribute(a, g.attributes[a]); q.setIndex(g.index); q.instanceCount = G.shells; s.shell = add(q, make(k, 'SHELL', { face }), false); }
      if (shells && strandy(k) && G.strands) { const h = strands(g, k, G.strands); if (h) s.hair = add(h, make(k, 'STRAND', { face }), false); }
    }
  }
  boil(v) { for (const m of this.mats) if (m.userData.u) m.userData.u.boil.value = v; }
}
