// Spending triangles only where they can be seen: lighter lists over the same points for people far off and for every shadow.
import * as T from 'three';

const L = {}; // models/lod.bin: four counts, then the lists for man, lady and head
export function setLod(buf) { const n = new Uint16Array(buf, 0, 4); let o = 8; ['man', 'lady', 'head'].forEach((k, i) => { L[k] = new T.BufferAttribute(new Uint16Array(buf, o, n[i]), 1); o += n[i] * 2; }); }
const a = new T.Vector3(), b = new T.Vector3(), FAR = 5.4; // metres away through a lens of 90 degrees
export function thin(m, k) {
  const lo = L[k]; if (!lo) return; let full = null; const down = g => { if (g.index != lo && g.index) { full = g.index; g.index = lo; } }, back = g => { if (full) { g.index = full; full = null; } };
  m.onBeforeRender = (r, s, c, g) => { a.setFromMatrixPosition(m.matrixWorld); b.setFromMatrixPosition(c.matrixWorld); if (c.isPerspectiveCamera && a.distanceTo(b) * Math.tan(c.fov * .00873) > FAR) down(g); }; m.onAfterRender = (r, s, c, g) => back(g);
  m.onBeforeShadow = (r, o, c, sc, g) => down(g); m.onAfterShadow = (r, o, c, sc, g) => back(g);
}
// Many copies of one thing, split into neighbourhoods. `G`: shapes from near to far, `D`: where each one ends.
export class Flock {
  constructor(S, G, D, mat, M, key) {
    this.D = D; this.c = []; const K = {}; for (const m of M) (K[key(m)] ??= []).push(m);
    for (const k in K) { const l = K[k], c = new T.Vector3(); let im; const o = G.map(g => { const q = new T.InstancedMesh(g, mat, l.length); if (im) q.instanceMatrix = im; else { im = q.instanceMatrix; l.forEach((m, i) => q.setMatrixAt(i, m)); } q.computeBoundingSphere(); q.visible = g == G[1]; q.matrixAutoUpdate = false; S.add(q); return q; }); c.copy(o[0].boundingSphere.center); this.c.push([c, o, o[0].boundingSphere.radius]); }
  }
  update(cam) { const t = Math.tan(cam.fov * .00873); for (const [c, o, r] of this.c) { const d = Math.max(0, c.distanceTo(cam.position) - r * .6) * t; let k = this.D.findIndex(x => d < x); if (k < 0) k = o.length - 1; for (let i = 0; i < o.length; i++) o[i].visible = i == k; } }
}
