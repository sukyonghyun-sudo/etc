// Small true things: soles that carry blood off the stains, and heels on marble.
import * as T from 'three';
import { canvas } from './paint.js';
import { POOL } from './hall.js';

// Left half of the sheet is a gentleman's sole, right half a lady's; toes point up.
const soles = () => new T.CanvasTexture(canvas(256, 256, g => {
  g.fillStyle = '#fff'; const e = (x, y, a, b, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); };
  e(62, 78, 30, 56, .06); e(60, 124, 21, 34); g.beginPath(); g.moveTo(40, 190); g.lineTo(84, 190); g.quadraticCurveTo(92, 246, 62, 246); g.quadraticCurveTo(32, 246, 40, 190); g.fill();
  e(190, 78, 23, 50, .1); e(188, 112, 14, 24); e(190, 226, 10, 11);
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 240; i++) { g.globalAlpha = .35 + .5 * Math.random(); e(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 4, 1 + Math.random() * 2, Math.random() * 3); }
}));
const N = 360, ax = new T.Vector3(0, 1, 0), p = new T.Vector3(), q = new T.Quaternion(), sc = new T.Vector3(), m4 = new T.Matrix4();
export class Prints {
  constructor(S) {
    const g = new T.PlaneGeometry(.26, .33).rotateX(-Math.PI / 2).rotateY(Math.PI), k = this.k = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3); g.setAttribute('aK', k);
    const m = new T.MeshStandardMaterial({ map: soles(), color: '#5a040a', roughness: .16, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aK;varying float vK;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvK=aK.x;vMapUv.x=(aK.z>.5?1.-vMapUv.x:vMapUv.x)*.5+aK.y*.5;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vK;').replace('#include <map_fragment>', '#include <map_fragment>\nfloat br=fract(sin(dot(floor(vMapUv*46.),vec2(12.99,78.2)))*43758.5);diffuseColor.a*=smoothstep(br*.8-.15,br*.8+.15,vK)*(.45+.55*vK);'); };
    this.o = new T.InstancedMesh(g, m, N); this.o.receiveShadow = true; this.o.frustumCulled = false; this.o.renderOrder = 1; S.add(this.o); this.reset();
  }
  reset() { this.i = 0; for (let i = 0; i < N; i++) this.o.setMatrixAt(i, m4.makeScale(0, 0, 0)); this.o.instanceMatrix.needsUpdate = true; }
  put(x, z, a, left, lady, k) { const i = this.i = (this.i + 1) % N; this.o.setMatrixAt(i, m4.compose(p.set(x + Math.sin(a) * .06, .026 + (i % 40) * .0002, z + Math.cos(a) * .06), q.setFromAxisAngle(ax, a), sc.set(1, 1, 1))); this.o.instanceMatrix.needsUpdate = true; this.k.setXYZ(i, k, lady ? 1 : 0, left ? 0 : 1); this.k.needsUpdate = true; }
  // One foot meets the floor. `who.wet` is what each sole still carries.
  step(who, i, x, y, z, a, lady, G) {
    const w = who.wet ??= [0, 0]; if (y < -.1) { w[i] = Math.max(w[i], .75); return 'water'; }
    let on = 0; for (const g of G) if (g.dead && g.fx.pool.visible) { const c = g.fx.pool; if (Math.hypot(x - c.position.x, z - c.position.z) < c.scale.x * .95) on = 1; } if (on) { w[i] = 1; return 'wet'; }
    if (w[i] > .07 && y < .06 && (Math.abs(x) > POOL.x + .5 || z < POOL.z0 - .5 || z > POOL.z1 + .5)) this.put(x, z, a, !i, lady, w[i]); const r = w[i] > .3 ? 'wet' : 'dry'; w[i] *= .80; return r;
  }
}
