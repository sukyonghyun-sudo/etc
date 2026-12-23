// Cut scenes. A film is a list of shots; each shot stays as long as its lines take to read, and a tap goes on to the next line.
import * as T from 'three';
import { HX, HZ, columns } from './hall.js';
import { LETTER, OPENING, HUNTED, BURNING, FRAMED, WALTZ, FOLK, LAST } from './story.js';
import { waltz } from './motion.js';
import { paintMat } from './paint.js';

const ss = T.MathUtils.smootherstep, near = (a, b, k) => a + (b - a) * Math.min(1, k), v = new T.Vector3(), w = new T.Vector3(), p = new T.Vector3(), m4 = new T.Matrix4(), up = new T.Vector3(0, 1, 0), $ = i => document.getElementById(i);
export const readT = s => Math.max(2.5, 1.2 + s.length * .084);
export const look = (cam, px, py, pz, x, y, z, roll = 0) => { cam.position.set(px, py, pz); m4.lookAt(v.set(px, py, pz), w.set(x, y, z), up); cam.quaternion.setFromRotationMatrix(m4); if (roll) cam.rotateZ(roll); };
const AX = -3.0; // where she stands, clear of what will fall later
const lamp = (C, x, y, z, i) => { const l = C.pts[0]; l.position.set(x, y, z); l.i0 = i; };

// shot: { say: [lines], len, lead, fov: [upright, wide], hard: no fade in, hold: a tap does nothing, on(film), cam(film, q, k) }
export class Film {
  constructor(C, shots) { this.C = C; this.S = shots; this.n = -1; for (const s of shots) { s.R = (s.say || []).map(readT); s.lead ??= .35; s.len ??= s.lead + s.R.reduce((a, b) => a + b, 0) + .3; } }
  get s() { return this.S[this.n]; }
  cut(n) { this.s?.off?.(this); this.n = n; this.k = 0; this.l = -1; this.q = 0; this.pov = !!this.s.pov; const f = this.s.fov; this.fov = f ? f[this.C.cam.aspect < 1 ? 0 : 1] : 0; if (!this.s.keep) this.C.say('', 1); this.s.on?.(this); }
  next() { const s = this.s; if (!s || s.hold || this.k < .4) return; let a = s.lead; for (let i = 0; i <= this.l; i++) a += s.R[i]; this.k = Math.max(this.k, this.l < s.R.length - 1 ? a : s.len - .3); }
  // True when it is over.
  update(dt) {
    if (this.n < 0) this.cut(0); this.k += dt; if (this.k >= this.s.len) { if (this.n == this.S.length - 1) { this.end(); return true; } this.cut(this.n + 1); }
    const s = this.s, k = this.k, u = this.C.P.u; let a = s.lead, l = -1; for (let i = 0; i < s.R.length; i++) { if (k >= a) l = i; a += s.R[i]; } if (l != this.l) { this.l = l; if (l >= 0) this.C.say(s.say[l], 0); }
    this.q = near(this.q, k / s.len, dt * 4); u.fade.value = Math.max(s.hard ? 0 : 1 - k * 2.2, this.S[this.n + 1]?.hard || s.open ? 0 : ss(k, s.len - .35, s.len)); u.dof.value = s.dof ?? .9; s.cam?.(this, this.q, k, dt); if (!s.pov) { const c = this.C.cam, t = this.h = (this.h || 0) + dt; c.rotateX(.0032 * Math.sin(t * .9) + .0016 * Math.sin(t * 2.3)); c.rotateY(.0036 * Math.sin(t * .7 + 2) + .0014 * Math.sin(t * 1.9)); } return false; // a camera on a shoulder
  }
  end() { this.s?.off?.(this); this.C.say('', 1); const u = this.C.P.u; u.fade.value = u.dof.value = 0; u.lid.value = 0; this.C.st().film = null; }
  skip() { while (this.n < this.S.length - 1) this.cut(this.n + 1); this.k = Math.max(this.k, this.s.jump ?? this.s.len); }
}

// A face among the dancers. He has let go of his partner and stands quite still, and then his head comes round to you.
function faceShot(g, n) {
  let a = 0; const put = (a, d, out) => { const y = g.o.rotation.y + a; return out.set(p.x + Math.sin(y) * d, p.y + .02, p.z + Math.cos(y) * d); };
  return { hard: 1, len: n < 2 ? 2.6 : 2.05, fov: [40, 27], dof: 1, on(F) {
    const { C } = F, st = C.st(); if (g.mate) g.mate.o.visible = false; g.head.getWorldPosition(p); let best = -9;
    for (const q of [.62, -.62, .85, -.85, .4, -.4, 1.1, -1.1, 0]) { put(q, 1.45, v); let d = 1.2 - Math.abs(Math.abs(q) - .62) * .2; for (const o of C.G()) if (o != g && o.o.visible && !o.dead) { const x = o.o.position.x, z = o.o.position.z, tx = v.x - p.x, tz = v.z - p.z, t = T.MathUtils.clamp(((x - p.x) * tx + (z - p.z) * tz) / (tx * tx + tz * tz), 0, 1); d = Math.min(d, Math.hypot(p.x + tx * t - x, p.z + tz * t - z) - .12); } for (const [x, z, r] of columns) d = Math.min(d, Math.hypot(v.x - x, v.z - z) - r); if (d > best) { best = d; a = q; } }
    // Lit as he will be when you question him.
    st.por = g; g.hold = 0; st.ball = (o, dt) => { if (o != g) return false; const c = C.cam.position, q = o.o.position, y = Math.atan2(c.x - q.x, c.z - q.z) - o.o.rotation.y; o.pose(o.cup ? 'toast' : 'idle', st.t, F.k > .4 ? Math.atan2(Math.sin(y), Math.cos(y)) : -.5 * Math.sign(a), F.k < .06 ? 1 : dt); return true; }; st.ball(g, 1);
    const N = $('nm'); N.classList.remove('pl'); N.firstElementChild.textContent = g.name; N.lastElementChild.textContent = FOLK[g.name].role; N.classList.remove('off'); C.music.hit('tick');
  }, off() { const st = F0.st(); $('nm').classList.add('off'); st.por = st.ball = null; st.tq = 0; if (g.mate) { g.mate.o.visible = true; g.hold = 1; } }, cam(F, q) { const { C } = F, d = 1.46 - .24 * q; g.head.getWorldPosition(p); put(a, d, v); const x = v.x, y = v.y, z = v.z; look(C.cam, x, y, z, p.x, p.y - .10, p.z, .02 * Math.sign(a)); C.P.u.foc.value = d - .1; } };
}
let F0; const hv = new T.Vector3();
// When and where, set in the upper corner; and the name of the thing, on black.
const place = (a, b) => { const N = $('nm'); N.firstElementChild.textContent = a; N.lastElementChild.textContent = b; N.classList.add('pl'); N.classList.remove('off'); }, unplace = () => { const N = $('nm'); if (N.classList.contains('pl')) N.classList.add('off'); };
const mark = on => { let m = $('mark'); if (!m) { m = document.createElement('div'); m.id = 'mark'; m.append($('logo').content.cloneNode(true)); $('hud').append(m); } m.className = on ? 'on' : ''; };
// The doormen's hammers.
let HAM; const hammers = B => HAM ??= B.map(b => { const g = new T.Group(), w = new T.Mesh(new T.CylinderGeometry(.013, .016, .34, 10), paintMat({ color: '#6a4528', s: 5, streak: .5, fleck: 0, rough: .7 })), h = new T.Mesh(new T.CylinderGeometry(.026, .026, .13, 12).rotateX(Math.PI / 2), paintMat({ color: '#50525a', s: 5, streak: .2, fleck: 0, rough: .35, metal: .9 })); w.position.y = .10; h.position.y = .26; g.add(w, h); w.castShadow = h.castShadow = true; b.put(g, true, false, 0); g.visible = false; return g; });

// The way in: the door that was nailed, the dance that went on, a letter, a hall, a door nailed again, ten faces, and the only one who wanted to speak.
export function opening(C) {
  F0 = C; const st = C.st(), g = st.first, { me, X, music, P, cam } = C, u = P.u, B = C.G().filter(q => q.beast), lords = C.G().filter(q => q.lord && !q.beast), ten = C.G().filter(q => q.seat), H = hammers(B), D = C.SET.shut; g.f0 ??= g.f; g.f = () => [AX, 0, 13.4, 0]; g.o.position.set(AX, 0, 13.4); g.o.rotation.set(0, 0, 0); g.ft = null;
  const hall = () => lamp(C, 0, 6.6, 13.8, 60), seen = on => C.G().forEach(o => { o.o.visible = on; });
  const die = F => { if (F.dead) return; F.dead = 1; g.f = g.f0; C.die(g, 'head'); };
  const wake = F => { if (F.awake) return; F.awake = 1; die(F); X.shadow.visible = false; X.fig.gore.value = Math.min(X.fig.gore.value, .1); st.black = 0; st.gore = 0; st.speak = null; music.on = true; hall(); music.hit('match'); Object.assign(me, { x: -1.3, z: 17.0 }); me.yaw = Math.atan2(me.x - AX - .3, me.z - 13.4); };
  // Two doormen at the door, their backs to us, striking in turn.
  const P1 = .92, blow = (i, k) => (k - .1 + i * P1 / 2) / P1, hammering = k => { st.ball = (o, dt) => { const i = B.indexOf(o); if (i < 0) return false; const w = blow(i, k()), q = w % 1; o.o.position.set(i ? .92 : -.92, 0, HZ - .98); o.o.rotation.set(0, i ? .12 : -.12, 0); o.up = q < .6 ? ss(q, 0, .6) : 1 - ss(q, .6, .74); o.low = 0; o.pose('hammer', st.t, null, dt); return true; }; };
  let nail = 0; const O = OPENING, DZ = D.z;
  return new Film(C, [
    // Twenty years ago. We see it as the one who did it saw it.
    { say: O.nailed, lead: 1.1, fov: [74, 56], dof: .35, on() { place('1869년 12월 22일 밤', '성 아그네스 고아원'); nail = 0; music.on = false; seen(false); st.fire = 1; st.pj = 0; music.hit('creak'); }, cam(F, q, k, dt) {
      const [r0, r1] = F.s.R, t1 = F.s.lead + r0, t2 = t1 + r1, sh = ss(k, .3, t1 - .5), e = ss(k, t2 - .2, F.s.len); st.fire = 1; lamp(C, 0, 3.2, DZ - 2.6, 60); C.SET.dawn.moon(DZ, 40 * sh); u.burn.value = 1.3 * (1 - .8 * sh); if (k > 5) unplace(); look(cam, .10 * Math.sin(k * .7), 1.60 - .32 * e, DZ + 2.0 - .42 * e, 0, 1.66 - .28 * e, DZ, .03 * e); u.foc.value = 1.9;
      const N = [t1 - .5, t1 + .5, t1 + 1.25, t1 + 2.0, t2 + .25, t2 + .71, t2 + 1.17, t2 + 2.1, t2 + 2.4, t2 + 2.7][nail]; if (k > N) { const n = nail++; if (!n) { st.shake = .5; music.hit('chop'); music.thud(music.ac.currentTime, 1.2, 180); } else if (n < 4) { st.shake = .3; music.thud(music.ac.currentTime, 1.3, 900); music.hit('door'); } else { st.pj = 1.2; st.shake = .3; music.hit('door'); music.thud(music.ac.currentTime, 1.1, 320); } }
      st.pj *= Math.exp(-dt * 8); D.set(sh, T.MathUtils.clamp((k - t1 - .15) / .75, 0, 3), st.pj); }, off() { unplace(); D.o.visible = false; st.fire = 0; u.burn.value = 0; C.SET.dawn.set(0); seen(true); } },
    // Next door, at the same hour. Everyone hears it, and everyone looks away again.
    { say: O.ball, hard: 1, fov: [56, 40], dof: .75, on(F) {
      st.gore = 0; music.on = true; music.hit('swell'); nail = 0; const t1 = F.s.lead + F.s.R[0], t2 = t1 + F.s.R[1]; let best = -9; // the couple with the clearest view of the door
      for (const c of lords) if (c.mate && c.mate != g && !c.mate.dead) { let d = 9; for (let i = 0; i < 6; i++) { const [x, , z] = c.f(st.dt + i * 2, st.tr + i * 2 * (st.tv || 0)), l = Math.hypot(x, HZ - z), dx = -x / l, dz = (HZ - z) / l; for (let e = .8; e < 3; e += .5) for (const [a, b, w] of columns) d = Math.min(d, Math.hypot(x + dx * e - a, z + dz * e - b) - w); d = Math.min(d, (HZ - 2.5 - z) * .5); } const [x1, , z1, r1] = c.f(st.dt + t1 + .8, st.tr + (t1 + .8) * (st.tv || 0)); d = Math.min(d, 1.2) - Math.abs(c.o.position.z - 6) * .03 - .9 * Math.abs(Math.cos(Math.atan2(-x1, HZ - z1) - r1)); if (d > best) { best = d; F.pair = c; } }
      const c = F.pair.o.position; F.c = [c.x, c.z]; F.t2 = t2; st.gaze = o => o != g && st.halt ? [0, HZ] : null; }, cam(F, q, k, dt) {
      const t1 = F.s.lead + F.s.R[0], N = [t1 + .1, t1 + .56, t1 + 1.02][nail]; if (k > N) { nail++; music.hit('door'); music.thud(music.ac.currentTime, .9, 320); st.shake = .1; }
      // They stop where both of them can turn to the door, and the music stops with them.
      if (!st.halt && k > t1 + .5 && k < F.t2) { const o = F.pair.o, a = Math.atan2(-o.position.x, HZ - o.position.z) - o.rotation.y; if (Math.abs(Math.cos(a)) < .22 || k > t1 + 2.1) { st.halt = 1; music.on = false; } } if (st.halt && k > F.t2 + .1) { st.halt = 0; music.on = true; music.hit('swell'); }
      const c = F.pair.o.position, m = F.pair.mate.o.position, e = ss(k, t1, t1 + 2.6); F.c[0] = near(F.c[0], (c.x + m.x) / 2, dt * 5); F.c[1] = near(F.c[1], (c.z + m.z) / 2, dt * 5); const [x, z] = F.c, l = Math.hypot(x, HZ - z), dx = -x / l, dz = (HZ - z) / l, d = 3.1 - 1.15 * e, y = Math.max(0, C.ground(x, z)); lamp(C, x + dx * 1.7 + dz * .9, y + 2.5, z + dz * 1.7 - dx * .9, 9); look(cam, x + dx * d, y + 1.62, z + dz * d, x, y + 1.36 + .16 * e, z, .02); u.foc.value = d - .1; }, off() { st.gaze = null; st.halt = 0; music.on = true; } },
    { say: O.dead, fov: [58, 40], on() { lamp(C, 9.4, 1.4, 2, 10); }, cam(F, q, k) { const z = 5.5 - 5 * q; C.pts[0].position.z = z - 1.2; C.pts[0].i0 = 8 + 5 * Math.sin(k * 9) * Math.sin(k * 5.3); look(cam, HX - 1.55, .95 + .1 * q, z, HX - .1, .78, z - 1.5, -.03); u.foc.value = 1.7; st.fire = .16; u.burn.value = .5; }, off() { st.fire = 0; } },
    { say: O.letter, lead: 1.6, fov: [50, 34], on() { hall(); $('letter').classList.remove('off'); music.hit('paper'); }, off() { $('letter').classList.add('off'); }, cam(F, q) { look(cam, 1.2 - .5 * q, 5.4, 9.4, .2, 6.9, 13.8, .02); u.foc.value = 1.2; } },
    { say: O.enter, pov: 1, dof: .25, on() { place('1889년 12월 22일 밤', '스무 해 뒤, 성 아그네스 대성당'); hall(); music.hit('creak'); }, cam(F, q, k) { if (k > 5) unplace(); const z = 19.1 - 3.4 * q; me.sp = 1.1; me.bob = k * 4.4; cam.position.set(.2 * Math.sin(k * .5), 1.62 + .02 * Math.abs(Math.sin(k * 2.2)), z); cam.rotation.set(-.04, .10 * Math.sin(k * .4), 0, 'YXZ'); u.foc.value = 5; }, off() { unplace(); me.sp = 0; me.bob = 0; } },
    { say: O.nail, fov: [60, 40], dof: .7, on(F) { nail = 0; lamp(C, -1.7, 2.9, HZ - 2.5, 19); H.forEach(h => { h.visible = true; }); B.forEach(b => { b.arms(false); b.fist(true, true); b.ft = null; }); hammering(() => F.k); }, cam(F, q, k) { if (cam.aspect < 1) look(cam, -2.7 + .4 * q, 1.7, HZ - 3.3 + .2 * q, -.62, 1.42, HZ - .8, -.02); else look(cam, -2.75 + .7 * q, 1.66, HZ - 2.75 - .1 * q, .15, 1.52, HZ - .8, -.02); u.foc.value = 2.5; const n = Math.floor(blow(0, k) + .27) + Math.floor(blow(1, k) + .27); if (n > nail) { nail = n; st.shake = .16; music.thud(music.ac.currentTime, 1.1, 900); music.hit('door'); } }, off() { st.shake = 0; st.ball = null; H.forEach(h => { h.visible = false; }); B.forEach(b => { b.fist(true, false); b.up = 1; b.low = 0; b.ft = null; }); } },
    { say: O.lords, fov: [70, 42], on() { hall(); }, cam(F, q) { if (cam.aspect < 1) { const e = ss(q, 0, 1); look(cam, .9 - .7 * e, 5.6 - 3.3 * e, 20.0 - 2.6 * e, -.2, .5 + .6 * e, 8.5 - 2.5 * e, .02); } else look(cam, -4.5 + 2.5 * q, 3.4 - 1.2 * q, -9.2 + 2.2 * q, .4, .8, 3, .03); u.foc.value = cam.aspect < 1 ? 7 : 9; } },
    ...ten.map(faceShot),
    { say: O.adele, fov: [52, 36], on() { lamp(C, AX + 1.5, 2.7, 15.3, 17); st.speak = g; }, cam(F, q) { const e = ss(q, 0, 1); look(cam, AX + .45 - .4 * e, 1.62, 16.1 - 1.0 * e, AX, 1.58, 13.4); u.foc.value = 2.6 - 1.0 * e; } },
    // The music stops, everyone turns to her, and she gets as far as the first word.
    { say: O.name, lead: 1.35, hold: 1, len: 5.1, hard: 1, fov: [52, 36], on() { music.on = false; music.hit('stop'); music.hit('knock'); st.black = 1; st.gaze = o => o != g ? [AX, 13.4] : null; X.shadow.visible = true; X.shadow.position.set(AX + .1, 0, 11.4); X.shadow.rotation.set(0, 0, 0); X.fig.ft = null; X.kn.position.y = 1.2; X.fig.far.value.set(-2, -1); }, off() { st.gaze = null; X.fig.far.value.set(1.25, 2.9); }, cam(F, q, t) {
      look(cam, AX + .05, 1.62, 15.1, AX, 1.60, 13.4); u.foc.value = 1.6; const K = 3.7, s = ss(t, 1.2, 2.8); if (t > 3.1) st.speak = null; X.shadow.position.z = 11.4 + 1.25 * s; X.kn.position.y = 1.2 + .75 * ss(t, 2.5, 3.1) - 1.0 * ss(t, K - .12, K); const L = [1.1, 2.4, K, 4.6]; F.fl ??= 0; if (F.fl < 4 && t > L[F.fl]) { F.fl++; st.flash = 1.1; music.hit('thunder'); if (F.fl == 2) music.hit('shriek'); } if (t > K && !F.dead) { die(F); C.say('', 1); st.gore = .9; st.shake = 1.1; } } },
    // Who did it, plainly: a cloak with somebody in it, and then ten people without one.
    { say: O.cloth, lead: .5, hard: 1, fov: [54, 38], dof: .5, on(F) { die(F); C.say('', 1); st.black = 1; X.shadow.visible = true; X.kn.position.y = .95; st.flash = 1; music.hit('thunder'); F.fl = 1.6; X.fig.far.value.set(-2, -1); lamp(C, AX - 1.2, 3.4, 8.6, 46); }, off() { X.fig.far.value.set(1.25, 2.9); }, cam(F, q, k, dt) {
      if ((F.fl -= dt) < 0) { F.fl = 1.7; st.flash = 1; music.hit('thunder'); } const e = ss(k, 0, F.s.len); st.gore = Math.max(0, .5 - k * .4); X.shadow.position.set(AX + .1, 0, 12.65 + .25 * e); X.shadow.rotation.y = .1 * Math.sin(k * .8); const E = ss(k, F.s.lead + F.s.R[0] - .4, F.s.len); X.fig.face.getWorldPosition(hv); const hy = hv.y; look(cam, AX + .6 - .35 * e, 1.5 + (hy - 1.5) * E, 15.4 - .5 * e - .95 * E, AX + .1, 1.5 + (hy - 1.46) * E, 12.7, .05 * E); u.foc.value = cam.position.z - 12.8 - .25 * e; } },
    { len: 4.2, hold: 1, hard: 1, open: 1, on() { mark(true); st.gore = 0; music.hit('knock'); }, off() { mark(false); }, cam() { u.fade.value = 1; } },
    { say: O.back, lead: .6, fov: [64, 46], dof: .35, on(F) { wake(F); st.flash = 0; }, cam(F, q) { look(cam, AX + 1.3 - 1.2 * q, .85 + .75 * q, 16.4 - .5 * q, AX - .9, .9, 7, .02); u.foc.value = 6; } },
    { hold: 1, len: 5, jump: .5, hard: 1, open: 1, pov: 1, dof: .8, on(F) { wake(F); for (let i = 0; i < 12; i++) X.update(.2); X.p.fill(-50); st.flash = 0; }, cam(F, q, t) { u.fade.value = t < .55 ? 1 : 0; const o = t - .5; u.lid.value = o < 0 ? 1 : Math.max(0, 1 - ss(o, 0, 1.1) * .7 + .55 * ss(o, 1.1, 1.4) * (1 - ss(o, 1.4, 1.8)) - .3 * ss(o, 1.6, 2.4)); if (u.lid.value < .02) u.lid.value = 0; u.dof.value = Math.max(0, 1 - Math.max(0, o - .8) / 1.6); cam.position.set(me.x, me.y + 1.2 + .445 * ss(o, .2, 2.6), me.z); cam.rotation.set(-.34 + .16 * ss(o, .4, 3), me.yaw, .12 * (1 - ss(o, .4, 2.8)), 'YXZ'); } },
  ]);
}
export const showLetter = () => { $('letter').innerHTML = ''; const e = (t, s) => { const x = document.createElement(t); x.textContent = s; $('letter').append(x); }; e('h2', LETTER[0]); for (const l of LETTER.slice(1)) e('p', l); };

// Where to stand to see a body with nothing in the way.
function around(C, b) {
  const { me } = C; let a = Math.atan2(me.x - b.x, me.z - b.z), best = -9; for (let i = 0; i < 12; i++) { const q = i * Math.PI / 6, x = b.x + Math.sin(q) * 2.7, z = b.z + Math.cos(q) * 2.7; let d = Math.min(1, HX - 1 - Math.abs(x), HZ - 1 - Math.abs(z)); for (const [X, Z, r] of columns) d = Math.min(d, Math.hypot(x - X, z - Z) - r - .2); for (const o of C.G()) if (!o.dead && o.o.visible) d = Math.min(d, Math.hypot(x - o.o.position.x, z - o.o.position.z) - .5); if (d > best + .05) { best = d; a = q; } }
  return a;
}
// Iron falling on marble: the nails, one after another.
let NAIL; const nails = S => { if (!NAIL) { NAIL = new T.Group(); const g = new T.CylinderGeometry(.011, .004, .15, 8), h = new T.CylinderGeometry(.024, .024, .012, 10).translate(0, .078, 0), m = paintMat({ color: '#4a4648', s: 6, streak: .3, fleck: .1, rough: .45, metal: .8 }); for (let i = 0; i < 9; i++) { const n = new T.Group(); n.add(new T.Mesh(g, m), new T.Mesh(h, m)); n.children.forEach(c => { c.castShadow = true; }); NAIL.add(n); } NAIL.visible = false; } S.add(NAIL); return NAIL; };

// Second act: the third body, and the iron that somebody has sawn half through.
export function hunted(C) {
  const st = C.st(), { cam, P, music, me } = C, u = P.u, L = C.SET.lustre, g = C.G().filter(q => q.dead).sort((a, b) => a.dt - b.dt)[0], b = g.fx.pool.position; const a = around(C, b);
  const y = Math.max(-.5, C.ground(b.x, b.z)), lz = L.L.z;
  return new Film(C, [
    { say: HUNTED.body(g, st.dead).slice(0, 1), lead: 1, fov: [64, 44], dof: .4, on() { lamp(C, b.x + Math.sin(a + .7) * 1.7, y + 2.1, b.z + Math.cos(a + .7) * 1.7, 9); music.hit('swell'); }, cam(F, q) { const A = a - .5 + .35 * q, d = 3.7 - .5 * q; look(cam, b.x + Math.sin(A) * d, y + 1.9 - .5 * q, b.z + Math.cos(A) * d, b.x, y + .5, b.z, -.03); u.foc.value = d; } },
    { say: HUNTED.body(g, st.dead).slice(1, 2), hard: 1, fov: [56, 38], on() { lamp(C, b.x + Math.sin(a + .7) * 1.7, y + 2.1, b.z + Math.cos(a + .7) * 1.7, 9); }, cam(F, q) { const A = a + .9 * q; look(cam, b.x + Math.sin(A) * .7, y + 3.0 - .5 * q, b.z + Math.cos(A) * .7, b.x, y + .2, b.z, .08); u.foc.value = 2.7 - .5 * q; } },
    // He is seen crossing the far end of the hall, and he stops.
    { say: HUNTED.body(g, st.dead).slice(2), hard: 1, lead: .7, fov: [44, 26], dof: .3, on(F) { st.black = 1; music.on = false; music.hit('stop'); C.X.shadow.visible = true; st.killer.o.visible = false; C.X.kn.position.y = .95; C.X.fig.ft = null; F.fl = 1.4; F.st = 0; }, cam(F, q, k, dt) {
      const h = C.X.shadow, t = Math.min(k, 5), x = -3.4 + .72 * t, z = 14.2; h.position.set(x, Math.max(-.72, C.ground(x, z)), z); h.rotation.set(0, Math.PI / 2 * (1 - ss(k, 4.8, 5.9)), 0); if ((F.st -= dt) < 0 && k < 5) { F.st = .62; music.hit('step'); } if ((F.fl -= dt) < 0) { F.fl = 2.2; st.flash = 1; music.hit('thunder'); }
      lamp(C, x + .9, 2.4, z - 3.2, 15); look(cam, .9, 1.35, 19.8 - 1.4 * q, .1 + x * .35, 1.25, z, .02); u.foc.value = cam.position.z - z; }, off() { st.black = 0; st.flash = 0; music.on = true; C.X.shadow.visible = false; st.killer.o.visible = true; } },
    { say: HUNTED.chain, lead: .5, tail: 0, len: 7.6, hold: 1, dof: .3, fov: [70, 52], on() { lamp(C, 0, 5.4, lz, 50); st.safe = 1; L.drop(C); }, cam(F, q, k) { const e = ss(k, 1.3, 2.4); look(cam, 2.6, 1.15 + .2 * e, lz - 5.2, .1, 6.2 - 5.2 * e, lz, -.04); u.foc.value = 5.5; }, off() { if (!L.down) { L.t = -1; L.fell(C); } st.safe = 0; } },
  ]);
}
// Third act: oil along the walls, and the same door again.
export function burning(C) {
  const st = C.st(), { cam, P, music } = C, u = P.u;
  return new Film(C, [
    { say: BURNING.wall, fov: [66, 46], dof: .3, on() { st.fire = .02; lamp(C, 9.2, 2.2, 1, 10); music.hit('match'); }, cam(F, q, k) { st.fire = Math.max(st.fire, .34 * ss(k, .4, 4)); look(cam, HX - 2.5, 1.25 + .15 * q, 3.4 - 2.6 * q, HX - .3, .85, 1.4 - 4.6 * q, .03); u.foc.value = 5; } },
    // Between the flames, still turning.
    { say: BURNING.waltz, hard: 1, lead: .8, fov: [58, 38], dof: .5, on() { lamp(C, 0, 4.2, 6.5, 26); }, cam(F, q) { st.fire = Math.max(st.fire, .42); const c = C.G().find(g => g.lord && g.mate && !g.dead && !g.mate.dead); if (!c) { look(cam, 1.6 - 1.1 * q, .62, 13.2 - 1.6 * q, -.2, 1.5, 3, -.02); u.foc.value = 8; return; } const a = c.o.position, b = c.mate.o.position, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, l = Math.hypot(x, z - 15) || 1, y = Math.max(-.72, C.ground(x, z)), D = 3.6 - .5 * q; lamp(C, x - x / l * 2 + 1.2, y + 2.4, z + (15 - z) / l * 2, 13); look(cam, x - x / l * D, y + .75, z + (15 - z) / l * D, x, y + 1.25, z, -.02); u.foc.value = D; } },
    { say: BURNING.door, fov: [66, 46], dof: .3, on() { music.hit('knock'); lamp(C, 0, 3, 16.2, 22); }, cam(F, q) { st.fire = Math.max(st.fire, .5); look(cam, -.9 + .9 * q, 1.35, 12.4 + 1.6 * q, 0, 2.1, HZ, .02); u.foc.value = 6; } },
  ]);
}
// The light comes back, and the knife is in the wrong hand.
export function framed(C) {
  const st = C.st(), { cam, P, me, music } = C, u = P.u; st.held = 1; st.stare = 1; const at = (pitch, yaw) => { cam.position.set(me.x, me.y + 1.62, me.z); cam.rotation.set(pitch, me.yaw + yaw, 0, 'YXZ'); };
  return new Film(C, [
    { say: FRAMED.hand, pov: 1, on() { music.hit('stop'); }, cam(F, q, k) { at(-.34 - .10 * ss(k, .2, 2), .02 * Math.sin(k)); u.foc.value = .55; u.dof.value = 1; } },
    { say: FRAMED.eyes, pov: 1, hard: 1, open: 1, on() { music.hit('swell'); }, cam(F, q, k) { const e = cam.aspect < 1 ? ss(k, F.s.len - 2.6, F.s.len - .6) : 0; at(-.40 + .30 * ss(k, 0, 1.2) - .30 * e, .7 * Math.sin(Math.max(0, k - .8) * .62) * (1 - e)); u.foc.value = .55 + 3 * ss(k, .2, 1.2); u.dof.value = .7; } },
  ]);
}

// Eight are dead and the killer was never named. The music has stopped; the linen comes off, and there is one more dance. A gentleman leads the player; a lady is led.
export function lastWaltz(C) {
  const st = C.st(), { cam, P, me, music, X } = C, u = P.u, G = C.G(), man = st.killer, you = G.you, cx = 0, cz = -10.9, cp = waltz(() => [cx, cz], 0, 0), R0 = 3.1, led = man.lord, live = G.filter(g => !g.dead && !g.beast && g != man), face = v.clone(); let kt = 0, mode = 0, beat = 0, cut = 0; st.dead = Math.max(st.dead, 8);
  X.shadow.visible = false; man.o.visible = true; man.arms(false); if (man.cup) man.cup.visible = false; Object.assign(me, { x: cx, z: cz + .2, yaw: Math.PI, pitch: 0, sp: 0 });
  live.forEach((g, i) => { const a = (i + .5) / live.length * 6.283; g.o.position.set(cx + Math.sin(a) * R0, 0, cz + Math.cos(a) * R0 * .92); g.o.rotation.set(0, a + Math.PI, 0); g.ft = null; g.att = 0; if (g.cup) g.cup.visible = false; });
  const put = (g, a) => { g.o.position.set(a[0], a[1], a[2]); g.o.rotation.set(0, a[3], 0, 'YXZ'); }, tempo = () => kt * .62;
  // Where everybody is while this lasts; the hall asks for each guest in turn.
  st.ball = (g, dt) => {
    if (g == man) {
      if (mode == 0) { const z = cz + 2.75 - 1.75 * ss(kt, .6, 3.4); g.o.position.set(cx, 0, z); g.o.rotation.set(0, Math.PI, 0); g.pose(kt > 3.6 && kt < 6.4 ? 'bow' : 'idle', st.t, 0, dt); }
      else { g.hold = 1; g.ahead = d => cp.at(tempo() + d * .62, 0, led); put(g, cp.at(tempo(), 0, led)); if (mode == 2) { g.hold = Math.max(0, 1 - kt * 3); g.arms(true); g.up = ss(kt, .3, 1.2) * (1 - ss(kt, 1.62, 1.74)); g.pose('stab', st.t, 0, dt); } else { g.arms(false); g.pose('waltz', tempo(), mode == 1 ? 0 : null, dt); } }
      return g.sh.visible = true;
    }
    if (!live.includes(g)) return false; g.sh.visible = true; g.pose('unison', st.t, 0, dt); return true;
  };
  const step = () => { const b = Math.floor(tempo() / .46); if (b != beat) { beat = b; music.foot('stone', b % 3 ? .35 : .7, 0, 1); if (b % 3 == 0) music.hit('heart'); } };
  const end = () => { st.ball = null; you.o.visible = false; you.led = false; you.behead(false); man.arms(false); man.hold = 0; man.ahead = null; man.ft = null; st.speak = null; };
  const eye = (k, back) => { kt = k; const a = cp.at(tempo(), 0, !led); man.head.getWorldPosition(face); const dx = a[0] - face.x, dz = a[2] - face.z, l = Math.hypot(dx, dz) || 1, D = l + back; look(cam, face.x + dx / l * D, 1.60 + .02 * Math.sin(tempo() / .46 * 2.09), face.z + dz / l * D, face.x, face.y - .06, face.z, .05 * Math.sin(tempo() * 1.1)); u.foc.value = D; me.x = cam.position.x; me.z = cam.position.z; lamp(C, cam.position.x + dz / l * .5, 2.05, cam.position.z - dx / l * .5, 3.2); };
  return new Film(C, [
    { say: WALTZ.ask, pov: 1, fov: [62, 46], dof: .5, on() { mode = 0; music.on = false; music.hit('stop'); st.speak = null; }, cam(F, q, k) { kt = k; man.head.getWorldPosition(face); look(cam, cx, 1.6, cz - .55, face.x, face.y - .22, face.z); u.foc.value = Math.max(.8, face.z - cz + .55); lamp(C, cx + .9, 2.5, cz + .3, 9); } },
    { say: WALTZ.dance, fov: [58, 42], dof: .85, on() { mode = 1; st.speak = man; beat = 0; kt = 0; man.ft = null; man.o.position.set(cx, 0, cz); }, cam(F, q, k) { eye(k, .34); step(); } },
    { hold: 1, len: 2.5, hard: 1, fov: [58, 42], dof: .85, on(F) { mode = 2; kt = 0; cut = 0; st.speak = null; music.hit('stop'); }, cam(F, q, k) { eye(k, .5); if (k > 1.66 && !cut) { cut = 1; st.gore = 1; st.shake = 1.2; st.blood = 1; music.hit('chop'); music.hit('kill'); X.burst(cam.position.x, 1.5, cam.position.z, 200, 2.6); } if (k > 2) u.fade.value = 1; } },
    { say: WALTZ.after, lead: 1.4, tail: 1, len: 14, hard: 1, open: 1, fov: [60, 44], dof: .6, on() { mode = 3; kt = 0; beat = 0; man.ft = you.ft = null; you.led = led; you.hold = 1; you.o.visible = true; you.behead(true); you.gore.value = 1; st.gore = .3; lamp(C, cx - 1.4, 2.6, cz + 1.9, 13); }, cam(F, q, k, dt) {
      kt = k; you.ahead = d => cp.at(tempo() + d * .62, 0, !led); put(you, cp.at(tempo(), 0, !led)); you.pose('waltz', tempo(), null, dt); step(); look(cam, cx + .35, .17, cz + 2.75, cx, .98 + .08 * q, cz, .62 - .1 * q); u.foc.value = 2.7; st.gore = Math.min(st.gore, .3); u.lid.value = Math.max(k < .9 ? 1 - ss(k, .1, .9) : 0, ss(k, 10.6, 13.4)); if (k > 13.6) u.fade.value = 1; }, off: end },
  ]);
}

// How it ends. Three ways out of the same door, and none of them in one breath.
export function ending(C, how) {
  const st = C.st(), { cam, P, me, music } = C, u = P.u, D = C.SET.shut, dawn = C.SET.dawn, tall = () => cam.aspect < 1, N = nails(C.S), at = (...a) => { look(cam, ...a); me.x = cam.position.x; me.z = cam.position.z; }, knockAt = (F, dt, v = 1) => { if ((F.kn = (F.kn ?? .5) - dt) < 0) { F.kn = (F.b = (F.b || 0) + 1) % 3 ? .55 : 1.4; st.pj = 1; st.shake = Math.max(st.shake || 0, .1 * v); music.hit('door'); music.thud(music.ac.currentTime, v, 320); } };
  // The two doormen keep their places on either side of it.
  const M = C.G().filter(g => g.beast); st.ball = (g, dt) => { const i = M.indexOf(g); if (i < 0) return false; g.o.position.set(i ? 2.75 : -2.75, 0, HZ - 1.5); g.o.rotation.set(0, Math.PI + (i ? .5 : -.5), 0); g.pose('idle', st.t, null, dt); return true; };
  const cold = () => { st.fire = Math.max(0, st.fire - .02); }, L = LAST[how];
  if (how == 'ash') return new Film(C, [
    // They watch him walk backwards out of the light.
    { say: [L[0]], fov: [70, 50], dof: .25, lead: .8, on() { lamp(C, 0, 3.4, 16.4, 20); music.hit('match'); }, cam(F, q, k) { st.fire = Math.max(st.fire, Math.min(.7, k * .13)); st.burn = Math.min(.2, k * .04); at(.12 * Math.sin(k * .8), 1.6, 14.0 + 3.9 * ss(q, 0, 1), 0, 1.45, 8, .01 * Math.sin(k)); u.foc.value = 3.4; } },
    { say: [L[1]], hard: 1, lead: 2.2, len: 8.4, fov: [70, 50], dof: .15, on(F) { st.push = 1; F.nl = 0; F.sl = 0; st.pj = 0; lamp(C, 0, 3.2, D.z - 2.6, 50); }, cam(F, q, k) {
      const sh = ss(k, .5, 3.3), nb = Math.min(3, Math.max(0, k - 4.4) / .85); st.fire = Math.max(st.fire, .95); st.burn = .5 * (1 - .5 * sh); dawn.moon(D.z, 46 * sh); if (k > 3.25 && !F.sl) { F.sl = 1; st.shake = .5; music.hit('chop'); music.thud(music.ac.currentTime, 1.2, 180); } if (Math.ceil(nb) > F.nl) { F.nl = Math.ceil(nb); st.shake = .3; music.thud(music.ac.currentTime, 1.3, 900); music.hit('door'); }
      D.set(sh, nb, 0); const e = ss(k, 3.6, 6.4); at(.08 * Math.sin(k * .7), 1.62, D.z + 2.25 - .4 * e, 0, 1.7 - .06 * e, D.z, .02 * e); u.foc.value = cam.position.z - D.z; } },
    // Close on the board: the blows come through it.
    { say: [L[2]], hard: 1, lead: .9, fov: [46, 32], dof: .8, cam(F, q, k, dt) { st.burn = .28; dawn.moon(D.z, 46); knockAt(F, dt, 1.1); st.pj *= Math.exp(-dt * 8); D.set(1, 3, st.pj); at(.9 - .5 * q, 1.5, D.z + 1.75 - .35 * q, .15, 1.6, D.z + .1, -.05); u.foc.value = 1.6; } },
    // And away, as a child once went. The same knocking, further and further off.
    { say: [L[3]], hard: 1, lead: 4.2, len: 10.5, fov: [58, 40], dof: .4, cam(F, q, k, dt) { st.burn = .3; dawn.moon(D.z, 46); if (k < 7.6) knockAt(F, dt, Math.max(.2, 1 - k * .11)); st.pj = (st.pj || 0) * Math.exp(-dt * 8); D.set(1, 3, st.pj); const e = 1.05 + 1.2 * ss(k, 0, 9); F.fov = (tall() ? 52 : 36) + 44 * ss(k, 0, 9); at(.09 * Math.sin(k * 2.2), 1.6 + .03 * Math.abs(Math.sin(k * 2.2)), D.z + e, 0, 1.6, D.z, .015 * Math.sin(k * 2.2)); u.foc.value = e; u.fade.value = ss(k, 7.4, 9.2); }, off() { st.burn = null; st.push = 0; st.ball = null; } },
  ]);
  const drop = say => ({ say, lead: .9, fov: [44, 30], dof: .9, on(F) { N.visible = true; F.hitn = 0; lamp(C, .9, 1.5, HZ - 3.0, 22); }, cam(F, q, k) {
    cold(); N.children.forEach((n, i) => { const t0 = .5 + i * .42, t = k - t0, x = -.42 + .105 * i + .05 * Math.sin(i * 7), z = HZ - 1.75 + .16 * Math.sin(i * 3.7); n.visible = t > 0; if (t <= 0) return; let y = 1.3 - 4.9 * t * t, a = t * 7; const land = Math.sqrt(1.29 / 4.9); if (t > land) { const b = t - land, w = .16 * Math.exp(-b * 5) * Math.abs(Math.sin(b * 13)); y = .013 + w; a = 0; n.rotation.set(Math.PI / 2 + w * 5, 0, i * 2.4 + Math.min(b, .5) * 3); if (F.hitn <= i) { F.hitn = i + 1; music.foot('glass', .55, 0, 1); music.thud(music.ac.currentTime, .3, 1500); } } else n.rotation.set(a, 0, i); n.position.set(x, y, z); });
    at(.75 - .5 * q, .30 + .05 * q, HZ - 3.05 + .15 * q, -.05, .05, HZ - 1.7, .04); u.foc.value = 1.35; }, off() { N.visible = false; } });
  const open = (say, f = 1) => ({ say, hard: 1, lead: 1.3, fov: [66, 46], dof: .3, on() { music.hit('creak'); music.on = false; lamp(C, 0, 5, 12, 30); }, cam(F, q, k, dt) { cold(); const o = ss(k, .3, 4); dawn.set(o * f, dt); at(.25 * (1 - q), 1.42 + .1 * q, 11.6 + 1.6 * q, 0, 1.75, HZ, 0); u.foc.value = 6; } });
  if (how == 'half') {
    const d = C.G().filter(g => g.dead), g = d.find(g => !g.seen && g != st.killer) || d.find(g => g != st.killer) || d[0], b = g.fx.pool.position, a = around(C, b), y = Math.max(-.5, C.ground(b.x, b.z));
    return new Film(C, [drop([L[0]]), open([L[1]], .8),
      { say: [L[2]], hard: 1, fov: [66, 46], dof: .15, on() { st.exit = 1; lamp(C, 0, 6.6, 9, 40); }, cam(F, q, k, dt) { cold(); dawn.set(.8, dt); at(-3.6 + 1.2 * q, 5.4 - 1.0 * q, -2.5 + 2.4 * q, -.3, 1.3, 16, 0); u.foc.value = 18; } },
      { say: [L[3]], hard: 1, lead: 1, fov: [56, 38], dof: .5, on() { lamp(C, b.x + Math.sin(a + .7) * 1.7, y + 2.1, b.z + Math.cos(a + .7) * 1.7, 8); }, cam(F, q, k, dt) { cold(); dawn.set(.8, dt); const A = a + .4 * (q - .5), d = 2.3 + .7 * q; at(b.x + Math.sin(A) * d, y + .8 + .8 * q, b.z + Math.cos(A) * d, b.x, y + .45, b.z, .03); u.foc.value = d; }, off() { st.exit = 0; st.ball = null; } }]);
  }
  return new Film(C, [drop([L[0]]), open([L[1]]),
    // Turned round: daylight on every mask, and nobody dancing.
    { say: [L[2]], hard: 1, lead: 1.2, fov: [62, 40], dof: .45, on() { lamp(C, 0, 3.2, 19.4, 0); }, cam(F, q, k, dt) { cold(); dawn.set(.34, dt); at(-1.0 + 2.0 * q, 1.62, 20.0 - 1.1 * q, .3 * (1 - 2 * q), 1.5, 14.5, 0); u.foc.value = 3.6; } },
    { say: [L[3]], hard: 1, lead: 1.4, len: 9, fov: [66, 46], dof: .15, on(F) { st.exit = 1; F.bl = .3; lamp(C, 0, 6.6, 9, 36); }, cam(F, q, k, dt) { cold(); dawn.set(1.15, dt); if ((F.bl -= dt) < 0 && k < 7) { F.bl = 2.1; music.hit('bell'); } at(3.6 - 1.2 * q, 5.4 - 1.0 * q, -2.5 + 2.6 * q, .3, 1.3, 16, 0); u.foc.value = 18; } },
    { say: [L[4]], hard: 1, lead: 2.2, len: 8, fov: [60, 42], dof: .1, on() { music.hit('bell'); st.exit = 1; }, cam(F, q, k, dt) { cold(); const e = ss(k, 2, 7.6); dawn.set(1.1 + 1.6 * e, dt); u.expo.value = 1 + 3 * e; $('hud').classList.toggle('lit', e > .3); at(0, 1.62 + .012 * Math.sin(k * 5), 14.6 + 3.8 * ss(k, 0, 8), 0, 1.75, HZ, 0); u.foc.value = 6; }, off() { st.exit = 0; st.ball = null; } }]);
}
