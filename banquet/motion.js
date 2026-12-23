// How bodies move: feet that plant and step, legs and arms solved to reach them, and a real closed-hold waltz.
import * as T from 'three';
export const BEAT = .46; // seconds per beat, shared with the music
const cl = T.MathUtils.clamp, ss = T.MathUtils.smoothstep, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), PI = Math.PI;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), q1 = new T.Quaternion(), q2 = new T.Quaternion(), e1 = new T.Euler(), m4 = new T.Matrix4(), X = V(), Z = V(), D = V(), N = V(), U = V(), E = V(), F = V(), H = V(), tg = V(), at = V(), pl = V(), ga = new T.Quaternion(), gb = new T.Quaternion(), qc = new T.Quaternion(), qi = new T.Quaternion(), A1 = V(), A2 = V();
// A rotation whose y axis is dir and whose z axis leans toward ref.
const basis = (out, dir, ref) => { Z.copy(ref).addScaledVector(dir, -ref.dot(dir)); if (Z.lengthSq() < 1e-6) Z.set(.01, 0, 1); Z.normalize(); X.crossVectors(dir, Z); return out.setFromRotationMatrix(m4.makeBasis(X, dir, Z)); };

// Joints in metres; the figure faces +z and its left is +x. Order matches the baked skin indices.
const JO = ['pe', 'wa', 'sp', 'hd', 'lu', 'lf', 'lh', 'ru', 'rf', 'rh', 'lt', 'lc', 'lo', 'rt', 'rc', 'ro', 'ls', 'rs'], UP = { ls: 'sp', rs: 'sp', wa: 'pe', sp: 'wa', hd: 'sp', lu: 'sp', lf: 'lu', lh: 'lf', ru: 'sp', rf: 'ru', rh: 'rf', lt: 'pe', lc: 'lt', lo: 'lc', rt: 'pe', rc: 'rt', ro: 'rc' };
const RIG = {}, PALM = {}; export function setJoints(j, palms) { for (const k in j) RIG[k] = { ...j[k], ls: j[k].lu, rs: j[k].ru }; Object.assign(PALM, palms); } // measured on the bodies themselves
const HOLD = { d: .42, dx: -.09 };
// Closed hold, measured from each dancer's own feet: wrist, fingers, palm, elbow direction.
const GRIP = {
  man: { l: [[.47, 1.37, .19], [.55, .75, .15], [0, 0, 1], [.2, -.8, -.5]], r: [[-.30, 1.24, .41], [.50, -.05, .86], [.86, 0, -.50], [-1, -.3, -.2]] },
  lady: { r: [[-.56, 1.38, .17], [-.55, .75, -.15], [0, 0, 1], [-.3, -1, -.3]], l: [[.185, 1.42, .255], [-.05, .12, 1], [0, -1, 0], [1, -.35, -.2]] },
};

// A knife forced down on somebody an arm's length away: `u` 0 held off above the brow, 1 at the eyes. Wrist, fingers, palm, elbow direction.
const STABBING = (u, j) => { const p = -.50 - .22 * u, l = Math.hypot(.16, p, .84), b = [.16 / l, p / l, .84 / l], f = [.62, .74, .25], d = f[0] * b[0] + f[1] * b[1] + f[2] * b[2], g = f.map((v, i) => v - d * b[i]); return [[-.13 + .05 * u + j, 1.93 - .09 * u + j, .20 + .14 * u], g, [g[1] * b[2] - g[2] * b[1], g[2] * b[0] - g[0] * b[2], g[0] * b[1] - g[1] * b[0]], [-1, -.35, -.1]]; };

// A knife carried point down beside the thigh (`u` 0) or lifted over the head with its point toward whoever stands in front (1). `w`: the swing of the walk.
const CARRY = (u, w) => { const k = u * u * (3 - 2 * u), m = (a, b) => a.map((v, i) => v + (b[i] - v) * k), p = m([-.31, 1.00 + .02 * w, .22 + .12 * w], [-.30, 1.84, .05]); p[2] += .12 * Math.sin(PI * k); return [p, m([.12, .16, .97], [.15, .80, .55]), m([1, -.05, -.10], [.95, -.10, -.25]), m([-1, -.6, -.3], [-1, -.1, .55])]; };

// A knife driven into one spot of a body, `l` in the attacker's own space: `u` 1 drawn back, 0 up to the hilt; `c` 1 when crouched over somebody lying down.
const DRIVE = (l, u, c) => {
  const x = l.x + .17, z = Math.max(.12, l.z), n = Math.hypot(x, z), hx = x / n, hz = z / n, dn = .50 + .45 * c, fw = Math.sqrt(1 - dn * dn), b = [hx * fw, -dn, hz * fw], f = [hx * (.5 + .5 * c), .85 - .65 * c, hz * (.5 + .5 * c)], d = f[0] * b[0] + f[1] * b[1] + f[2] * b[2], g = f.map((v, i) => v - d * b[i]), m = Math.hypot(...g); g.forEach((v, i) => { g[i] = v / m; });
  const p = [l.x, l.y, l.z].map((v, i) => v - b[i] * (.36 - .09 * (1 - u)) - g[i] * .10), k = u * (.20 - .06 * c), w = [p[0] - hx * k, p[1] + u * (.34 + .08 * c), p[2] - hz * k], tip = w.map((v, i) => v + b[i] * .37 + g[i] * .10); return [w, g, [g[1] * b[2] - g[2] * b[1], g[2] * b[0] - g[0] * b[2], g[0] * b[1] - g[1] * b[0]], [-1, -.35 + .6 * u, -.35], tip];
};
export class Rig {
  constructor(kind) {
    this.o = new T.Group(); this.t = Math.random() * 9; this.lord = kind == 'man'; this.kindOf = kind; const g = RIG[kind], b = this.b = {}; this.rest = {}; this.limbs = {};
    for (const k of JO) { const n = b[k] = new T.Bone(), u = UP[k]; n.position.set(...g[k]); if (u) { n.position.sub(V(...g[u])); b[u].add(n); } }
    // Between chest and upper arm, a joint that turns half as far: the armpit opens instead of folding.
    for (const [h, u] of [['ls', 'lu'], ['rs', 'ru']]) b[h].updateMatrix = function () { const q = b[u].quaternion, s = q.w < 0 ? -1 : 1; this.quaternion.set(q.x * s, q.y * s, q.z * s, q.w * s + 1).normalize(); T.Object3D.prototype.updateMatrix.call(this); };
    this.sk = new T.Skeleton(JO.map(k => b[k]), JO.map(k => new T.Matrix4().makeTranslation(...g[k].map(v => -v)))); this.o.add(b.pe); this.ease = 1; this.neckY = g.hd[1]; this.hand = 1; this.hold = 0;
    for (const k of JO) { const s = k[0] == 'l' ? -1 : 1, arm = /^[lr][ufh]$/.test(k), h = new T.Quaternion().setFromAxisAngle(V(0, 0, 1), s * Math.atan2(g.lf[0] - g.lu[0], g.lu[1] - g.lf[1])), I = new T.Quaternion(), p = arm && k[1] != 'u' ? h : I; this.rest[k] = { p, pi: p.clone().invert(), q: arm && k[1] == 'u' ? h : I }; b[k].quaternion.copy(this.rest[k].q); }
    for (const [u, l, e, ref] of [['lu', 'lf', 'lh', -1], ['ru', 'rf', 'rh', -1], ['lt', 'lc', 'lo', 1], ['rt', 'rc', 'ro', 1]]) { const a = b[l].position, c = b[e].position, r = V(0, 0, ref), f = c.clone().normalize(), palm = V(...PALM[kind][u[0] == 'l' ? 'L' : 'R'].palm); this.limbs[u] = { l, e, a: a.length(), c: c.length(), qu: basis(new T.Quaternion(), a.clone().normalize(), r).invert(), ql: basis(new T.Quaternion(), f, r).invert(), qh: basis(new T.Quaternion(), f, palm).invert() }; }
    this.pe0 = g.pe[1]; this.py = this.pe0; this.px = 0; this.vx = this.vz = this.v = 0; this.s = [0, 0];
  }
  // Ease a joint toward a rotation about the figure's axes: x = forward, y = up, z = its right.
  set(k, x, y, z) { const r = this.rest[k]; q1.setFromEuler(e1.set(x, y, z, 'YZX')); q1.set(-q1.z, q1.y, q1.x, q1.w); q2.copy(r.pi).multiply(q1).multiply(r.p).multiply(r.q); this.b[k].quaternion.slerp(q2, this.ease); }
  arm(L, out, fwd, bend, inward = 0, twist = 0) { const g = L ? 1 : -1; this.set(L ? 'lu' : 'ru', g * out, -g * twist, fwd); this.set(L ? 'lf' : 'rf', 0, -g * inward, bend); this.set(L ? 'lh' : 'rh', -g * .10, 0, .12); }
  // Two-bone reach: bends the joint toward `pole` so the end lands on `to`. Leaves the lower bone's rotation in gb.
  limb(u, root, pq, to, pole, w) {
    const r = this.limbs[u], b = this.b, a = r.a, c = r.c * b[r.l].scale.x; D.copy(to).sub(root); const d = cl(D.length(), Math.abs(a - c) + .02, (a + c) * .999); D.normalize(); N.copy(pole).addScaledVector(D, -pole.dot(D)).normalize(); const ca = cl((a * a + d * d - c * c) / (2 * a * d), -1, 1);
    U.copy(D).multiplyScalar(ca).addScaledVector(N, Math.sqrt(1 - ca * ca)); E.copy(root).addScaledVector(U, a); F.copy(root).addScaledVector(D, d).sub(E).normalize(); basis(ga, U, N).multiply(r.qu); basis(gb, F, N).multiply(r.ql);
    b[u].quaternion.slerp(qi.copy(pq).invert().multiply(ga), w); b[r.l].quaternion.slerp(qi.copy(ga).invert().multiply(gb), w); return r;
  }
  grip(L, g, w) { // wrist, fingers and palm of one hand in the figure's own space
    const u = L ? 'lu' : 'ru', b = this.b; H.copy(b.pe.position); qc.copy(b.pe.quaternion); for (const k of ['wa', 'sp']) { H.add(tg.copy(b[k].position).applyQuaternion(qc)); qc.multiply(b[k].quaternion); } H.add(tg.copy(b[u].position).applyQuaternion(qc));
    const r = this.limb(u, H, qc, tg.set(...g[0]), pl.set(...g[3]), w); basis(ga, A1.set(...g[1]).normalize(), A2.set(...g[2])).multiply(r.qh); b[r.e].quaternion.slerp(qi.copy(gb).invert().multiply(ga), w);
  }
  // Feet stay where they were put down; a step begins on the beat, or when the body has moved on without them.
  feet(dt, { drop = .018, rise = 0, beat = null, ahead = null, down = 0 } = {}) {
    const b = this.b, o = this.o; o.updateWorldMatrix(true, false); const m = o.matrixWorld.elements, x = m[12], z = m[14], a = Math.atan2(m[8], m[10]), sc = Math.hypot(m[4], m[5], m[6]), W = this.lord ? .108 : .085, g0 = RIG[this.kindOf], an = g0.lo[1], hip = g0.lt[0], ca = Math.cos(a), sa = Math.sin(a), home = (i, x, z, a) => { const s = i ? -W : W; return [x + Math.cos(a) * s, z - Math.sin(a) * s, a]; };
    let P = this.ft; if (!P || Math.hypot(x - this.lx, z - this.lz) > 1.3 || dt <= 0) { P = this.ft = [0, 1].map(i => { const [X, Z, A] = home(i, x, z, a); return { x: X, z: Z, a: A, s: 1, d: .3, p: 0, y: 0 }; }); this.lx = x; this.lz = z; this.vx = this.vz = 0; this.py = this.pe0 - drop; this.bn = null; }
    if (dt > 0) { const k = 1 - Math.exp(-dt * 11); this.vx += (cl((x - this.lx) / dt, -6, 6) - this.vx) * k; this.vz += (cl((z - this.lz) / dt, -6, 6) - this.vz) * k; } this.lx = x; this.lz = z; const v = this.v = Math.hypot(this.vx, this.vz);
    const go = (f, e, d) => { f.s = 0; f.d = d; f.sx = f.x; f.sz = f.z; f.sa = f.a; [f.ex, f.ez, f.ea] = e; };
    if (beat != null) { const n = Math.floor(beat); if (n != this.bn) { const i = (n & 1) ^ (this.lord ? 0 : 1); this.bn = n; if (ahead) { const [X, , Z, A] = ahead(BEAT * 1.35); go(P[i], home(i, X, Z, A), BEAT * .82); P[i].on = 1; } } }
    else { // free walking, turning on the spot, or running
      this.bn = null; const d = cl(.50 - .075 * v, .2, .5), need = P.map((f, i) => { const [X, Z] = home(i, x, z, a), back = v > .2 ? ((X - f.x) * this.vx + (Z - f.z) * this.vz) / v : 0, e = Math.hypot(X - f.x, Z - f.z), y = Math.abs(wrap(a - f.a)); return f.s < 1 ? -1 : v > .2 ? (back > .02 ? back : -1) : e > .09 || y > .42 ? e + y * .3 : -1; });
      const i = need[0] > need[1] ? 0 : 1, q = P[1 - i]; if (need[i] > 0 && (q.s >= 1 || v > 1.8 && (q.s > .55 || need[i] > .40))) { go(P[i], home(i, x, z, a), d); P[i].on = 0; }
      P.forEach((f, i) => { if (f.s < 1 && !f.on) { const r = (1 - f.s) * f.d + f.d * .5, [X, Z, A] = home(i, x + this.vx * r, z + this.vz * r, a); f.ex = X; f.ez = Z; f.ea = A; } });
    }
    const L = this.limbs.lt.a + this.limbs.lt.c, loc = this.loc ??= [V(), V()]; let hard = 9, lean = 0;
    P.forEach((f, i) => {
      let lift = 0, pt = 0; const bk = (x - f.x) * sa + (z - f.z) * ca;
      if (f.s < 1) { f.s = Math.min(1, f.s + dt / f.d); if (f.s >= 1) this.land?.(i, f.x, o.position.y || m[13], f.z, f.a, v); const k = f.s * f.s * (3 - 2 * f.s); f.x = f.sx + (f.ex - f.sx) * k; f.z = f.sz + (f.ez - f.sz) * k; f.a = f.sa + wrap(f.ea - f.sa) * k; const g = Math.min(1, v / 1.3); lift = (f.on ? .022 : .03 + .05 * g + .05 * ss(v, 2, 4)) * Math.sin(PI * f.s); pt = f.on ? .22 : g * (f.s < .55 ? .55 * (1 - f.s) : -.32 * f.s); lean += i ? 1 : -1; } else pt = Math.max(rise * .34, cl((bk - .10) * 1.9, 0, .7));
      f.p += (pt - f.p) * Math.min(1, dt * 16); if (dt <= 0) f.p = 0; const dx = (f.x - x) / sc, dz = (f.z - z) / sc, u = Math.max(0, f.p); const l = loc[i].set(dx * ca - dz * sa, an + .14 * Math.sin(u) + .05 * Math.max(0, -f.p) + lift, dx * sa + dz * ca + .13 * (1 - Math.cos(u))); this.s[i] = cl(l.z / .38, -1, 1);
      if (down > 0) l.lerp(tg.set(i ? -.13 : .12, i ? .11 : .09, i ? -.40 : .24), down); // on one knee
      const h = Math.hypot(l.x - (i ? -hip : hip), l.z); hard = Math.min(hard, l.y + Math.sqrt(Math.max(.05, L * L * .992 - h * h)));
    });
    hard += this.pe0 - g0.lt[1]; hard = Math.max(hard, this.pe0 - drop - .12); const want = Math.min(this.pe0 - drop + rise * .035, hard); // past that the trailing foot leaves the floor, as in a run
    this.py += (want - this.py) * (dt > 0 ? 1 - Math.exp(-dt * 15) : 1); this.py = Math.min(this.py, hard + .012); this.px += (lean * .022 - this.px) * Math.min(1, dt * 7); b.pe.position.set(this.px, this.py, 0);
    P.forEach((f, i) => { const u = i ? 'rt' : 'lt', da = wrap(f.a - a); H.copy(b[u].position).applyQuaternion(b.pe.quaternion).add(b.pe.position); const r = this.limb(u, H, b.pe.quaternion, loc[i], pl.set(Math.sin(da) * .6 + (i ? -.06 : .06), i ? -1.6 * down : 0, 1), 1); q1.setFromEuler(e1.set(f.p + (i ? 1.15 * down : 0), da * (1 - down), 0, 'YXZ')); b[r.e].quaternion.copy(qi.copy(gb).invert().multiply(q1)); });
  }
  // Skirts and coat tails trail the body and swing past it when it stops.
  swing(dt) {
    const w = this.sway; if (!w) return; const o = this.o, x = o.position.x, z = o.position.z, a = o.rotation.y, h = Math.min(dt, .034); let q = this.sq; if (!q || dt <= 0 || dt >= 1 || Math.hypot(x - q.x, z - q.z) > 1) { this.sq = { x, z, a, vx: 0, vz: 0, va: 0, r: 0 }; w.value.set(0, 0, 0); return; }
    const vx = (x - q.x) / dt, vz = (z - q.z) / dt, r = wrap(a - q.a) / dt, c = Math.cos(a), s = Math.sin(a), tx = cl(-(vx * c - vz * s) * .085, -.15, .15), tz = cl(-(vx * s + vz * c) * .085, -.15, .15), tr = cl(-r * .13, -.5, .5), v = w.value, K = 46, C = 6.5;
    q.vx += ((tx - v.x) * K - q.vx * C) * h; q.vz += ((tz - v.y) * K - q.vz * C) * h; q.va += ((tr - v.z) * K - q.va * C) * h; v.x += q.vx * h; v.y += q.vz * h; v.z += q.va * h; q.x = x; q.z = z; q.a = a;
  }
  // Legs swing free: falling, hanging, dead.
  limp(dt) { const p = this.b.pe, k = Math.min(1, dt * 4); p.position.x += -p.position.x * k; p.position.y += (this.pe0 - p.position.y) * k; p.quaternion.slerp(q1.identity(), k); this.set('lo', 0, 0, 0); this.set('ro', 0, 0, 0); this.ft = null; }

  pose(kind, t, look, dt = .016) {
    const s = Math.sin, w = this.tt = (this.tt ?? this.t * 7) + dt, L = this.lord; this.ease = dt >= 1 ? 1 : 1 - Math.exp(-dt * (kind == 'die' ? 7 : 5));
    this.swing(dt);
    if (kind == 'die') { this.limp(dt); const c = Math.exp(-t * .55), p = t % 7.3, tw = c + .2 * Math.exp(-p * 2.2) * (t > 5 ? 1 : 0), j = s(t * 17 + this.t) * tw, j2 = s(t * 13.3) * tw; this.set('lu', 1.1 + .5 * j, 0, .5 + .4 * j2); this.set('ru', -1.5 + .5 * j2, 0, .9 * c + .2 + .4 * j); this.set('lf', .3 * j2, .4, .7 + .5 * j); this.set('rf', -.4, 0, .4 + .5 * j2); this.set('lh', 0, 0, .3); this.set('rh', 0, 0, .3); this.set('lt', .28, 0, .5 * c + .3 * j); this.set('rt', -.2, 0, .25 + .35 * j2); this.set('lc', 0, 0, -.9 + .3 * j); this.set('rc', 0, 0, -.35 + .3 * j2); this.set('wa', .15 * j, .2, -.55 * c - .15 * j2); this.set('sp', 0, -.2, -.35 * c); this.set('hd', .35, .7 + .2 * j, -.2);
      const q = this.fold || 0; if (q > 0) { this.set('lt', .16, 0, .10 * q + .1 * j * (1 - q)); this.set('rt', -.16, 0, .04 * q); this.set('lc', 0, 0, -1.62 * q); this.set('rc', 0, 0, -1.55 * q); this.set('lu', .35, 0, .25 + .2 * j); this.set('ru', -.35, 0, .2 + .2 * j2); this.set('wa', .10 * j, 0, -.10 + .08 * j2); this.set('sp', 0, 0, -.12); this.set('hd', .12 * j, .1 * j2, -.28 + .3 * j); } return; }
    if (kind == 'puppet') { this.limp(dt); const q = t * 1.7 + this.t, a = s(q), b = s(q - .9); this.set('lu', 1.7 + .25 * a, 0, .3 + .15 * b); this.set('ru', -1.7 + .25 * a, 0, .3 - .15 * b); this.set('lf', .5 + .2 * b, 0, .2); this.set('rf', -.5 + .2 * b, 0, .2); this.set('lh', .4, 0, 0); this.set('rh', -.4, 0, 0); this.set('wa', .12 * b, .15 * a, -.2); this.set('sp', -.12 * a, 0, -.25); this.set('lt', .08 + .10 * b, 0, .14 * a); this.set('rt', -.08 + .10 * b, 0, -.14 * a); this.set('lc', 0, 0, -.3 + .15 * b); this.set('rc', 0, 0, -.3 - .15 * b); this.set('hd', .25 + .1 * b, .15 * a, -.7); return; }
    // Everyone alive: breath, a slow shift of weight, arms that answer the opposite foot.
    const br = .012 * s(w * 1.6), sh = .5 * s(w * .37 + this.t) + .5 * s(w * .23 + this.t * 3), v = this.v, g = Math.min(1, v / 1.2), run = ss(v, 2, 4), [fl, fr] = this.s, sw = (.30 + .5 * run) * g, leg = {}, dance = kind == 'waltz' && this.hold > .02;
    let wa = [.018 * sh, .10 * (fr - fl) * g, -.03 * g - .12 * run], sp = [-.012 * sh, .16 * (fl - fr) * g, br - .02], hd = [.03 * sh, .10 * s(w * .19 + this.t), -.02 + br], reachL = .65, held = null;
    const hang = R => { const f = R ? fl : fr; this.arm(!R, .09 + .05 * run, .04 + sw * f, .20 + .10 * g + 1.0 * run + .15 * Math.max(0, f) * g, .1); };
    if (kind == 'waltz') {
      const B = t / BEAT, u = (B / 3 % 1 + 1) % 1, up = .5 - .5 * Math.cos(2 * PI * (u - .06)), tilt = .045 * s(PI * B / 3); leg.beat = this.hold > .5 ? B : null; leg.ahead = this.ahead; leg.drop = .05; leg.rise = up;
      wa = [tilt, 0, L ? .02 : .05]; sp = [tilt * .6, L ? .05 : .10, (L ? .02 : .13) + br]; hd = [L ? 0 : -.06, L ? .32 : .5, L ? .03 : .12]; reachL = .5; if (this.hold < 1) { hang(0); hang(1); }
    } else if (kind == 'x') { const h = Math.pow(Math.max(0, s(w * .31 + this.t)), 6); this.arm(1, .12, .24 + .02 * sh, 1.22, .92); this.arm(0, .12 + .06 * h, .24 + .35 * h, 1.22 + .75 * h, .92); }
    else if (kind == 'toast' || kind == 'laugh') { // a glass in the hand they really use, a sip now and then
      const H = this.hand, sip = ss(s(w * .42 + this.t * 2), .82, .97), c = kind == 'laugh' ? Math.pow(Math.max(0, s(w * .53 + this.t)), 5) : 0, ge = Math.max(0, s(w * .7 + this.t)); this.arm(!H, .16, .32 + .55 * sip, 1.62 + .42 * sip, .30 + .25 * sip); this.arm(H, .10, .06 + .22 * ge * (1 - sip), .28 + .85 * ge * (1 - sip), .2); wa[2] += .03 * c * s(w * 21); sp[2] += .06 * c; hd[2] += .16 * c + .06 * sip; hd[1] += .25 * s(w * .33 + this.t * 2); }
    else if (kind == 'roar') { const c = .6 + .4 * s(w * .9 + this.t), j = s(w * 23 + this.t) * .028 * c; this.arm(1, .22, .30 + j, 1.65, 1.0); this.arm(0, .16, .10 - j, .55, .3); wa[2] = -.16 + .20 * c + j; sp[2] = -.05 + .12 * c + j; hd[2] = .30 * c + j; leg.drop = .03 + .03 * (1 - c); }
    else if (kind == 'stalk') { hang(0); hang(1); hd[2] = -.10; hd[0] = .10 * (s(this.t * 7) > 0 ? 1 : -1); reachL = .8; }
    else if (kind == 'reach') { hang(0); if (v < .5 && s(this.t * 5) > .1) this.arm(0, .10, .95 + .04 * sh, .75, .12); else hang(1); wa[2] -= .05 * (1 - g); sp[2] -= .08 * (1 - g); hd[0] = .16 * (s(this.t * 7) > 0 ? 1 : -1); reachL = .8; }
    else if (kind == 'unison') { hang(0); hang(1); hd = [.30, 0, -.05]; wa = [0, wa[1], -.01]; sp = [0, sp[1], .012 * s(t * 1.6)]; }
    else if (kind == 'bow') { this.ease *= .6; if (L) { this.arm(1, .16, .55, 1.75, 1.0); this.arm(0, .20, -.25, .25); wa[2] = -.52; sp[2] = -.34; hd[2] = look != null ? .42 : -.22; } else { leg.drop = .24; this.arm(1, .42, .12, .35); this.arm(0, .42, .12, .35); wa[2] = -.12; sp[2] = -.16; hd[2] = look != null ? .16 : -.32; } }
    else if (kind == 'march') { hang(0); this.arm(0, .16, .10 + sw * fl * .6, 1.0 + .7 * run, .15); wa[2] -= .06; hd[2] = -.02; }
    else if (kind == 'prowl') { const u = this.up ?? 0; this.ease = 1 - Math.exp(-dt * 12); hang(0); held = CARRY(u, sw * fl * (1 - u)); wa[1] += .10 * u; sp[1] += .12 * u; wa[2] -= .05 - .06 * u; hd = [.12, 0, -.08]; }
    else if (kind == 'grab') { const u = this.up ?? 0; this.ease = 1 - Math.exp(-dt * 14); this.arm(1, .02, 1.12 + .03 * s(t * 11), .42, .55); held = STABBING(u, .012 * s(t * 27)); wa[2] = -.10 - .10 * u; hd = [.10 * s(t * 3), .06 * s(t * 2.3), -.10]; }
    else if (kind == 'stab') { // drawn back slowly, driven home fast, always into the body and never past it
      this.ease = 1 - Math.exp(-dt * 16); const u = this.up ?? 1, c = this.crouch || 0; this.arm(1, .30, .75 - .2 * u, .55 + .3 * c, .35); wa = [.03 * sh, .20 * (u - .5), .10 * u - .20 * (1 - u) - c * (.34 + .16 * (1 - u))]; sp = [0, .20 * (u - .5), .08 * u - .16 * (1 - u) - c * (.12 + .12 * (1 - u))]; hd[2] = -.18 - .15 * c; leg.drop = .04 + .04 * (1 - u) + .44 * c; leg.down = c;
      if (this.aim) { this.o.updateWorldMatrix(true, false); held = DRIVE(this.o.worldToLocal(at.copy(this.aim)), u, c); const e = this.slip ??= [0, 0, 0]; held[0] = held[0].map((v, i) => v + e[i]); }
    }
    else if (kind == 'watch') { hang(0); this.arm(0, .14, .16 + .03 * sh, .55, .1); wa[2] -= .08; sp[2] -= .10; hd[2] = -.30; }
    else if (kind == 'hammer') { this.ease = 1 - Math.exp(-dt * 18); const u = this.up ?? 0; this.set('ru', -.12, 0, .98 + .34 * u); this.set('rf', 0, .1, .55 + 1.35 * u); this.set('rh', 0, 0, -1.2 + .8 * u); this.arm(1, .10, 1.25, .35, .25); wa[2] = -.05 - .06 * (1 - u); sp[2] = -.04 - .06 * (1 - u); hd[2] = -.04; }
    else if (kind == 'plead') { this.arm(1, .22, .85 + .05 * s(w * 9), 1.35, .25); this.arm(0, .22, .85 + .05 * s(w * 8.3), 1.35, .25); wa[2] = .10; sp[2] = .06; hd[1] = .35 * s(w * 5.5); leg.drop = .06; }
    else if (kind == 'torn') { const j = this.jolt || 0, a = s(t * 9 + this.t), b = s(t * 7.3); this.ease = 1 - Math.exp(-dt * 13); this.arm(1, .35 + .2 * a, .9 + .3 * b, 1.5, .5); this.arm(0, .35 - .2 * b, .9 + .3 * a, 1.5, .5); wa = [.22 * j * a, .35 * j * b, .10 - .50 * j]; sp = [.18 * j * b, 0, .12 - .28 * j]; hd = [.25 * a * j, .25 * b, .35 - .6 * j]; leg.drop = .10 + .10 * j; }
    else { hang(0); hang(1); }
    // Heads turn only as far as a neck allows; the shoulders give the rest, and what is behind stays behind.
    if (look != null && Math.abs(look) < 2.1) { const y = cl(look, -1.2, 1.2); if (dance) { hd[1] = this.far ? y : cl(y, -.95, .95); hd[2] = .02; } else { wa[1] += y * .08; sp[1] += y * .22; hd[1] = y * reachL; } } else if (look != null) hd[1] *= .3;
    this.set('pe', this.px * 1.2, 0, 0); this.set('wa', ...wa); this.set('sp', ...sp); const e = this.ease; this.ease = e * (dt >= 1 ? 1 : .75); this.set('hd', cl(hd[0], -.4, .4), cl(hd[1], -1, 1), hd[2]); this.ease = e;
    this.feet(dt >= 1 ? 0 : dt, leg);
    if (held) this.grip(0, held, 1 - Math.exp(-dt * (kind == 'stab' ? 24 : 14)));
    if (held?.[4] && this.blade && dt > 0) { this.blade.updateWorldMatrix(true, false); this.o.worldToLocal(this.blade.localToWorld(at.set(0, .37, 0))); this.slip = this.slip.map((v, i) => cl(v + (held[4][i] - at.getComponent(i)) * Math.min(1, dt * 5), -.24, .24)); } // no two hands hold a knife alike: watch the point, not the wrist
    if (dance) { const g = GRIP[this.led ? 'lady' : this.kindOf], w = ss(this.hold, 0, 1); this.grip(1, g.l, w); this.grip(0, g.r, w); }
  }
}
// Where a couple is, `t` seconds into the dance and `tr` metres of travel along the floor: one natural turn every two bars.
export function waltz(track, i, a0) {
  const cp = { off: 0, spin(t) { const b = t / BEAT / 3, n = Math.floor(b), u = b - n; return PI * (n + u + .055 * Math.sin(2 * PI * u)); } };
  cp.at = (t, tr, man) => { const u = t / BEAT / 3, a = a0 - tr - .010 * Math.sin(2 * PI * u), [x, z] = track(a), r = -cp.spin(t) + cp.off + i * .9, h = man ? r + PI : r, s = man ? 1 : -1, l = -HOLD.dx / 2; return [x + Math.sin(r) * HOLD.d / 2 * s + Math.cos(h) * l, 0, z + Math.cos(r) * HOLD.d / 2 * s - Math.sin(h) * l, h]; };
  return cp;
}
