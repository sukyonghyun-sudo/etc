// The person outside: nineteen bones under a coat (tools/stranger.py). The body is Google's GNM Body, the walk was recorded at CMU; what one sees is the friends' own cloth.
// He is drawn like any box of things: a kit, one place to a bone. So whoever wants him says where he stands and what he is doing, and gets nineteen places back.
import { M, V, unpack } from './engine.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k);
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qabout = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; }, turned = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
const between = (a, b) => { const c = V.cross(a, b), w = 1 + V.dot(a, b); if (w < 1e-4) return [0, 1, 0, 0]; const l = Math.hypot(...c, w); return [c[0] / l, c[1] / l, c[2] / l, w / l]; };   // the shortest turn from one direction to another
export class Stranger {
  constructor(d) { // d: the kit as the stage keeps it
    this.d = d; this.foot = d.foot; this.names = Object.keys(d.parts); this.at = this.names.map(n => d.parts[n].slice(2)); this.N = this.names.length; this.k = Object.fromEntries(this.names.map((n, i) => [n.slice(2), i])); this.clips = {}; this.Q = Array.from({ length: this.N }, () => [0, 0, 0, 1]); this.P = this.at.map(a => [...a]);
    this.now = 'idle'; this.t = 0; this.was = null; this.w = 1; this.rate = 1; this.yaw = this.yawTo = 0; this.nod = this.nodTo = 0; this.tail = { x: 0, v: 0, z: 0, w: 0 }; this.arm = 0; this.armTo = 0; this.point = null; this.ready = Promise.all(Object.entries(d.moves).map(async ([k, m]) => { const b = await unpack(m.d); this.clips[k] = { ...m, d: new Int16Array(b.buffer, b.byteOffset, b.byteLength >> 1) }; })).then(() => this);
  }
  get speed() { return (this.clips[this.now]?.speed || 0) * this.rate; }   // how fast the ground goes by, in his own units
  play(k, over = .35, at) { if (k === this.now && at === undefined) return; this.was = over > 0 ? { k: this.now, t: this.t, rate: this.rate } : null; this.over = over; this.w = over > 0 ? 0 : 1; this.now = k; this.t = at ?? 0; }
  look(yaw = 0, nod = 0) { this.yawTo = clamp(yaw, -1.2, 1.2); this.nodTo = clamp(nod, -.5, .5); }
  read(k, t, w) { // what the recording says at this moment; w: how much of it
    const c = this.clips[k]; if (!c) return; const n = c.n - 1, f = ((t * c.rate) % n + n) % n, a = Math.floor(f), u = f - a, S = this.N * 7, D = c.d; for (let b = 0; b < this.N; b++) { const i = a * S + b * 7, j = i + S, q = this.Q[b], p = this.P[b]; let s = 0; const r = [0, 1, 2, 3].map(e => mix(D[i + e], D[j + e], u) / 32767); if (w < 1) for (let e = 0; e < 4; e++) s += r[e] * q[e]; for (let e = 0; e < 4; e++) q[e] = w < 1 ? mix(q[e], s < 0 ? -r[e] : r[e], w) : r[e]; const l = Math.hypot(...q); for (let e = 0; e < 4; e++) q[e] /= l; for (let e = 0; e < 3; e++) { const x = mix(D[i + 4 + e], D[j + 4 + e], u) / 32767 * 4; p[e] = w < 1 ? mix(p[e], x, w) : x; } }
  }
  turn(b, q, about = this.P[this.k[b]], ...with_) { for (const n of [b, ...with_]) { const i = this.k[n]; this.Q[i] = qmul(q, this.Q[i]); if (n !== b) this.P[i] = V.add(about, turned(q, V.sub(this.P[i], about))); } }
  update(dt, wind = 0) {
    this.t += dt * this.rate; if (this.w < 1) { this.was.t += dt * this.was.rate; this.w = Math.min(1, this.w + dt / this.over); this.read(this.was.k, this.was.t, 1); this.read(this.now, this.t, ease(this.w)); } else this.read(this.now, this.t, 1);
    const go = 1 - Math.exp(-dt * 2.6); this.yaw += (this.yawTo - this.yaw) * go; this.nod += (this.nodTo - this.nod) * go; this.arm += (this.armTo - this.arm) * (1 - Math.exp(-dt * 4)); const y = this.yaw;
    if (Math.abs(y) > .003) { this.turn('chest', qabout(0, 1, 0, y * .22), undefined, 'head', 'clav_l', 'clav_r', 'arm_l', 'arm_r', 'fore_l', 'fore_r', 'hand_l', 'hand_r', 'scarf'); this.turn('head', qabout(0, 1, 0, y * .78)); } if (Math.abs(this.nod) > .003) this.turn('head', qabout(Math.cos(y), 0, -Math.sin(y), this.nod));
    if (this.arm > .01 && this.point) this.reach('r', this.point, this.arm);
    const T = this.tail, c = this.P[this.k.chest], m = Math.max(1, Math.ceil(dt * 90)), h = dt / m, px = this.cx ?? c[0], pz = this.cz ?? c[2]; this.cx = c[0]; this.cz = c[2]; for (let i = 0; i < m; i++) { T.v += (-T.x * 26 - T.v * 3.4 + wind * (5 + 3 * Math.sin(this.t * 5.1) + 2 * Math.sin(this.t * 8.7)) - (c[0] - px) / Math.max(dt, .004) * 1.5) * h; T.x += T.v * h; T.w += (-T.z * 26 - T.w * 3.4 + wind * 2 * Math.sin(this.t * 6.3) - (c[2] - pz) / Math.max(dt, .004) * 2) * h; T.z += T.w * h; }
    this.turn('scarf', qmul(qabout(0, 0, 1, clamp(T.x, -.8, .8)), qabout(1, 0, 0, clamp(-T.z, -.45, .06))));
  }
  reach(s, to, k) { // the hand goes to a place (in his own units): two sticks and an elbow that hangs outward
    const I = this.k, a = I['arm_' + s], f = I['fore_' + s], h = I['hand_' + s], S = this.P[a], E = this.P[f], H = this.P[h], l1 = Math.hypot(...V.sub(E, S)), l2 = Math.hypot(...V.sub(H, E)), G = to.map((x, i) => mix(H[i], x, k)); let d = V.sub(G, S), l = clamp(Math.hypot(...d), Math.abs(l1 - l2) + .01, l1 + l2 - .02); d = V.norm(d); const c = clamp((l1 * l1 + l * l - l2 * l2) / (2 * l1 * l), -1, 1), sn = Math.sqrt(1 - c * c); let o = V.sub(E, S), out = s === 'r' ? [-1, -1.1, -.2] : [1, -1.1, -.2]; o = o.map((x, i) => mix(x, out[i], k)); const p = V.dot(o, d); o = V.norm(o.map((x, i) => x - d[i] * p));
    const E2 = S.map((x, i) => x + d[i] * c * l1 + o[i] * sn * l1), H2 = S.map((x, i) => x + d[i] * l), q1 = between(V.norm(V.sub(E, S)), V.norm(V.sub(E2, S))), q2 = between(V.norm(V.sub(H, E)), V.norm(V.sub(H2, E2))); this.Q[a] = qmul(q1, this.Q[a]); this.Q[f] = qmul(q2, this.Q[f]); this.Q[h] = qmul(q2, this.Q[h]); this.P[f] = E2; this.P[h] = H2;
  }
  put(m, show) { // m: where he stands. One place to a bone, each turned about its own joint
    for (let b = 0; b < this.N; b++) { const [x, y, z, w] = this.Q[b], p = this.P[b], a = this.at[b], r = [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0, 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0, 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0, 0, 0, 0, 1]; for (let e = 0; e < 3; e++) r[12 + e] = p[e] - (r[e] * a[0] + r[4 + e] * a[1] + r[8 + e] * a[2]); show(this.names[b], M.mul(m, r)); }
  }
}
