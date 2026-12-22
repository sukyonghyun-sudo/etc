// Cut scenes. A film is a list of shots; each shot stays as long as its lines take to read, and a tap goes on to the next line.
import * as T from 'three';
import { HX, HZ, columns } from './hall.js';
import { LETTER, OPENING, HUNTED, BURNING, FRAMED, WALTZ, FOLK } from './story.js';
import { waltz } from './motion.js';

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
    this.q = near(this.q, k / s.len, dt * 4); u.fade.value = Math.max(s.hard ? 0 : 1 - k * 2.2, this.S[this.n + 1]?.hard || s.open ? 0 : ss(k, s.len - .35, s.len)); u.dof.value = s.dof ?? .9; s.cam?.(this, this.q, k, dt); return false;
  }
  end() { this.s?.off?.(this); this.C.say('', 1); const u = this.C.P.u; u.fade.value = u.dof.value = 0; u.lid.value = 0; this.C.st().film = null; }
  skip() { while (this.n < this.S.length - 1) this.cut(this.n + 1); this.k = Math.max(this.k, this.s.jump ?? this.s.len); }
}

// A face among the dancers: from the side nobody stands in, turning with them.
function faceShot(g) {
  let a = 0; const put = (C, a, d, out) => { const y = g.o.rotation.y + a; g.head.getWorldPosition(p); return out.set(p.x + Math.sin(y) * d, p.y + .02, p.z + Math.cos(y) * d); };
  const lit = (F, s) => { const { C } = F, y = g.o.rotation.y + a + s * .85; lamp(C, p.x + Math.sin(y) * 1.05, p.y + .38, p.z + Math.cos(y) * 1.05, 1.75); };
  return { hard: 1, len: 2.5, fov: [40, 27], dof: 1, on(F) {
    const { C } = F; let best = -9; for (const q of [.45, -.45, .8, -.8, 1.2, -1.2, 0]) { put(C, q, 1.45, v); let d = 1.2 - Math.abs(q) * .12; for (const o of C.G()) if (o != g && o.o.visible && !o.dead) { const x = o.o.position.x, z = o.o.position.z, tx = v.x - p.x, tz = v.z - p.z, t = T.MathUtils.clamp(((x - p.x) * tx + (z - p.z) * tz) / (tx * tx + tz * tz), 0, 1); d = Math.min(d, Math.hypot(p.x + tx * t - x, p.z + tz * t - z) - .12); } for (const [x, z, r] of columns) d = Math.min(d, Math.hypot(v.x - x, v.z - z) - r); if (d > best) { best = d; a = q; } }
    const N = $('nm'); N.firstElementChild.textContent = g.name; N.lastElementChild.textContent = FOLK[g.name].role; N.classList.remove('off'); C.music.hit('tick');
  }, off() { $('nm').classList.add('off'); }, cam(F, q) { const { C } = F, d = 1.5 - .22 * q; put(C, a, d, v); const x = v.x, y = v.y, z = v.z; lit(F, a > 0 ? -1 : 1); look(C.cam, x, y, z, p.x, p.y - .10, p.z, .02 * Math.sign(a)); C.P.u.foc.value = d - .1; } };
}

// The way in: a letter, a hall, a wall of small skulls, a door, ten faces, and the only one who wanted to speak.
export function opening(C) {
  const st = C.st(), g = st.first, { me, X, music, P, cam } = C, u = P.u, B = C.G().filter(q => q.beast), lords = C.G().filter(q => q.lord && !q.beast); g.f0 ??= g.f; g.f = () => [AX, 0, 13.4, 0]; g.o.position.set(AX, 0, 13.4); g.o.rotation.set(0, 0, 0); g.ft = null;
  const doormen = () => B.forEach((b, i) => { b.o.position.set(i ? 1.25 : -1.25, 0, HZ - 1.15); b.o.rotation.set(0, i ? .25 : -.25, 0); }), hall = () => lamp(C, 0, 6.6, 13.8, 60);
  const die = F => { if (F.dead) return; F.dead = 1; g.f = g.f0; C.die(g, 'head'); };
  const wake = F => { if (F.awake) return; F.awake = 1; die(F); X.shadow.visible = false; X.fig.gore.value = Math.min(X.fig.gore.value, .1); st.black = 0; st.gore = 0; st.speak = null; music.on = true; hall(); music.hit('match'); };
  let nail = 0; const O = OPENING;
  return new Film(C, [
    { say: O.letter, lead: 2.4, fov: [50, 34], on() { hall(); $('letter').classList.remove('off'); music.hit('paper'); }, off() { $('letter').classList.add('off'); }, cam(F, q) { look(cam, 1.2 - .5 * q, 5.4, 9.4, .2, 6.9, 13.8, .02); u.foc.value = 1.2; } },
    { say: O.enter, pov: 1, dof: .25, on() { hall(); music.hit('creak'); }, cam(F, q, k) { const z = 19.1 - 3.4 * q; me.sp = 1.1; me.bob = k * 4.4; cam.position.set(.2 * Math.sin(k * .5), 1.62 + .02 * Math.abs(Math.sin(k * 2.2)), z); cam.rotation.set(-.02 - .22 * ss(k, 1.2, 2.6) * (1 - ss(k, F.s.R[0] - .4, F.s.R[0] + .9)), .10 * Math.sin(k * .4), 0, 'YXZ'); u.foc.value = 5; }, off() { me.sp = 0; me.bob = 0; } },
    { say: O.fire, fov: [58, 40], on() { lamp(C, 9.4, 1.4, 2, 10); music.hit('swell'); }, cam(F, q, k) { const z = 5.5 - 5 * q; C.pts[0].position.z = z - 1.2; C.pts[0].i0 = 8 + 5 * Math.sin(k * 9) * Math.sin(k * 5.3); look(cam, HX - 1.55, .95 + .1 * q, z, HX - .1, .78, z - 1.5, -.03); u.foc.value = 1.7; st.fire = .16; u.burn.value = .5; }, off() { st.fire = 0; } },
    { say: O.door, fov: [66, 46], on() { nail = 0; lamp(C, 2.2, 3.1, HZ - 1.7, 15); }, cam(F, q, k) { const e = ss(k, F.s.R[0] - .6, F.s.R[0] + 2.4); look(cam, 1.9 - 1.6 * e, 1.75 - .3 * e, HZ - 1.75 - 2.9 * e, .95 - .9 * e, 1.85 + .35 * e, HZ - .3, .10 * (1 - e)); u.foc.value = 1.6 + 2.9 * e; C.pts[0].i0 = 15 + 30 * e; C.pts[0].position.z = HZ - 1.7 - 1.3 * e; const N = [.9, 1.5, 2.1, 4.6, 5.2, 5.8, 7.4, 8.0, 8.6][nail]; if (k > N) { nail++; st.shake = .22; music.thud(music.ac.currentTime, 1.1, 320); } } },
    { say: O.lords, fov: [60, 42], on() { hall(); }, cam(F, q) { look(cam, -4.5 + 2.5 * q, 3.4 - 1.2 * q, -9.2 + 2.2 * q, .4, .8, 3, .03); u.foc.value = 9; } },
    ...lords.map(faceShot),
    { say: O.nail, fov: [64, 44], on() { nail = 0; lamp(C, 1.9, 3.0, HZ - 3.1, 40); }, cam(F, q, k) { doormen(); look(cam, 1.9 - 1.5 * q, 1.5, 15.4 + .8 * q, 0, 1.75, HZ, .02); u.foc.value = 4.6 - .6 * q; const N = [.5, 1.05, 1.6, 2.4, 2.95, 3.5, 5.6][nail]; if (k > N) { nail++; st.shake = .3; music.hit('knock'); } }, off() { st.shake = 0; } },
    { say: O.adele, fov: [58, 40], on() { lamp(C, AX + 1.5, 2.7, 15.3, 17); st.speak = g; }, cam(F, q) { const e = ss(q, 0, 1); look(cam, AX + .45 - .4 * e, 1.62, 16.6 - 1.15 * e, AX, 1.58, 13.4); u.foc.value = 3.1 - 1.15 * e; } },
    { hold: 1, len: 6.2, hard: 1, fov: [58, 40], on() { st.speak = null; music.on = false; music.hit('stop'); music.hit('knock'); st.black = 1; X.shadow.visible = true; X.shadow.position.set(AX + .1, 0, 11.4); X.shadow.rotation.set(0, 0, 0); X.fig.ft = null; X.kn.position.y = 1.2; }, cam(F, q, t) {
      look(cam, AX + .05, 1.62, 15.45, AX, 1.60, 13.4); u.foc.value = 1.95; const K = 3.7, s = ss(t, 1.2, 2.8); X.shadow.position.z = 11.4 + 1.25 * s; X.kn.position.y = 1.2 + .75 * ss(t, 2.5, 3.1) - 1.0 * ss(t, K - .12, K); const L = [1.1, 2.4, K, 4.6]; F.fl ??= 0; if (F.fl < 4 && t > L[F.fl]) { F.fl++; st.flash = 1.1; music.hit('thunder'); if (F.fl == 2) music.hit('shriek'); } if (t > K && !F.dead) { die(F); st.gore = .9; st.shake = 1.1; } if (t > 5.7) u.fade.value = 1; } },
    { hold: 1, len: 4.2, jump: .5, hard: 1, open: 1, pov: 1, dof: .8, on(F) { wake(F); for (let i = 0; i < 12; i++) X.update(.2); X.p.fill(-50); st.flash = 0; }, cam(F, q, t) { u.fade.value = t < .55 ? 1 : 0; const o = t - .5; u.lid.value = o < 0 ? 1 : Math.max(0, 1 - ss(o, 0, 1.1) * .7 + .55 * ss(o, 1.1, 1.4) * (1 - ss(o, 1.4, 1.8)) - .3 * ss(o, 1.6, 2.4)); if (u.lid.value < .02) u.lid.value = 0; u.dof.value = Math.max(0, 1 - Math.max(0, o - .8) / 1.6); cam.position.set(me.x, me.y + 1.2 + .445 * ss(o, .2, 2.4), me.z); cam.rotation.set(-.5 + .38 * ss(o, .4, 2.8), 0, .12 * (1 - ss(o, .4, 2.8)), 'YXZ'); } },
  ]);
}
export const showLetter = () => { $('letter').innerHTML = ''; const e = (t, s) => { const x = document.createElement(t); x.textContent = s; $('letter').append(x); }; e('h2', LETTER[0]); for (const l of LETTER.slice(1)) e('p', l); };

// Second act: the third body, and the iron that somebody has sawn half through.
export function hunted(C) {
  const st = C.st(), { cam, P, music, me } = C, u = P.u, L = C.SET.lustre, g = C.G().filter(q => q.dead).sort((a, b) => a.dt - b.dt)[0], b = g.fx.pool.position; let a = Math.atan2(me.x - b.x, me.z - b.z), best = -9; for (let i = 0; i < 12; i++) { const q = i * Math.PI / 6, x = b.x + Math.sin(q) * 2.7, z = b.z + Math.cos(q) * 2.7; let d = Math.min(1, HX - 1 - Math.abs(x), HZ - 1 - Math.abs(z)); for (const [X, Z, r] of columns) d = Math.min(d, Math.hypot(x - X, z - Z) - r - .2); for (const o of C.G()) if (!o.dead && o.o.visible) d = Math.min(d, Math.hypot(x - o.o.position.x, z - o.o.position.z) - .5); if (d > best + .05) { best = d; a = q; } }
  const y = Math.max(-.5, C.ground(b.x, b.z)), lz = L.L.z;
  return new Film(C, [
    { say: HUNTED.body(g, st.dead), fov: [56, 38], on() { lamp(C, b.x + Math.sin(a + .7) * 1.7, y + 2.1, b.z + Math.cos(a + .7) * 1.7, 9); }, cam(F, q) { const A = a + .5 * (q - .5), d = 2.9 - .5 * q; look(cam, b.x + Math.sin(A) * d, y + 1.25 - .3 * q, b.z + Math.cos(A) * d, b.x, y + .55, b.z, .05); u.foc.value = d - .3; } },
    { say: HUNTED.chain, lead: .5, tail: 0, len: 7.6, hold: 1, dof: .3, fov: [70, 52], on() { lamp(C, 0, 5.4, lz, 50); st.safe = 1; L.drop(C); }, cam(F, q, k) { const e = ss(k, 1.3, 2.4); look(cam, 2.6, 1.15 + .2 * e, lz - 5.2, .1, 6.2 - 5.2 * e, lz, -.04); u.foc.value = 5.5; }, off() { if (!L.down) { L.t = -1; L.fell(C); } st.safe = 0; } },
  ]);
}
// Third act: oil along the walls, and the same door again.
export function burning(C) {
  const st = C.st(), { cam, P, music } = C, u = P.u;
  return new Film(C, [
    { say: BURNING.wall, fov: [66, 46], dof: .3, on() { st.fire = .02; lamp(C, 9.2, 2.2, 1, 10); music.hit('match'); }, cam(F, q, k) { st.fire = Math.max(st.fire, .34 * ss(k, .4, 4)); look(cam, HX - 2.5, 1.25 + .15 * q, 3.4 - 2.6 * q, HX - .3, .85, 1.4 - 4.6 * q, .03); u.foc.value = 5; } },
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

// Eight are dead and he was never named. The music has stopped; he takes off the linen and asks for one more dance.
export function lastWaltz(C) {
  const st = C.st(), { cam, P, me, music, X } = C, u = P.u, G = C.G(), man = st.killer, you = G.you, cx = 0, cz = -10.9, cp = waltz(() => [cx, cz], 0, 0), R0 = 3.1, live = G.filter(g => !g.dead && !g.beast && g != man), face = v.clone(); let kt = 0, mode = 0, beat = 0, cut = 0; st.dead = Math.max(st.dead, 8);
  X.shadow.visible = false; man.o.visible = true; man.arms(false); if (man.cup) man.cup.visible = false; Object.assign(me, { x: cx, z: cz + .2, yaw: Math.PI, pitch: 0, sp: 0 });
  live.forEach((g, i) => { const a = (i + .5) / live.length * 6.283; g.o.position.set(cx + Math.sin(a) * R0, 0, cz + Math.cos(a) * R0 * .92); g.o.rotation.set(0, a + Math.PI, 0); g.ft = null; g.att = 0; if (g.cup) g.cup.visible = false; });
  const put = (g, a) => { g.o.position.set(a[0], a[1], a[2]); g.o.rotation.set(0, a[3], 0, 'YXZ'); }, tempo = () => kt * .62;
  // Where everybody is while this lasts; the hall asks for each guest in turn.
  st.ball = (g, dt) => {
    if (g == man) {
      if (mode == 0) { const z = cz + 2.75 - 1.75 * ss(kt, .6, 3.4); g.o.position.set(cx, 0, z); g.o.rotation.set(0, Math.PI, 0); g.pose(kt > 3.6 && kt < 6.4 ? 'bow' : 'idle', st.t, 0, dt); }
      else { g.hold = 1; g.ahead = d => cp.at(tempo() + d * .62, 0, true); put(g, cp.at(tempo(), 0, true)); if (mode == 2) { g.hold = Math.max(0, 1 - kt * 3); g.arms(true); g.up = ss(kt, .3, 1.2) * (1 - ss(kt, 1.62, 1.74)); g.pose('stab', st.t, 0, dt); } else { g.arms(false); g.pose('waltz', tempo(), mode == 1 ? 0 : null, dt); } }
      return g.sh.visible = true;
    }
    if (!live.includes(g)) return false; g.sh.visible = true; g.pose('unison', st.t, 0, dt); return true;
  };
  const step = () => { const b = Math.floor(tempo() / .46); if (b != beat) { beat = b; music.foot('stone', b % 3 ? .35 : .7, 0, 1); if (b % 3 == 0) music.hit('heart'); } };
  const end = () => { st.ball = null; you.o.visible = false; you.led = false; you.cut.value = 0; you.head.visible = true; man.arms(false); man.hold = 0; man.ahead = null; man.ft = null; st.speak = null; };
  const eye = (k, back) => { kt = k; const a = cp.at(tempo(), 0, false); man.head.getWorldPosition(face); const dx = a[0] - face.x, dz = a[2] - face.z, l = Math.hypot(dx, dz) || 1, D = l + back; look(cam, face.x + dx / l * D, 1.60 + .02 * Math.sin(tempo() / .46 * 2.09), face.z + dz / l * D, face.x, face.y - .06, face.z, .05 * Math.sin(tempo() * 1.1)); u.foc.value = D; me.x = cam.position.x; me.z = cam.position.z; lamp(C, cam.position.x + dz / l * .5, 2.05, cam.position.z - dx / l * .5, 3.2); };
  return new Film(C, [
    { say: WALTZ.ask, pov: 1, fov: [62, 46], dof: .5, on() { mode = 0; music.on = false; music.hit('stop'); st.speak = null; }, cam(F, q, k) { kt = k; man.head.getWorldPosition(face); look(cam, cx, 1.6, cz - .55, face.x, face.y - .22, face.z); u.foc.value = Math.max(.8, face.z - cz + .55); lamp(C, cx + .9, 2.5, cz + .3, 9); } },
    { say: WALTZ.dance, fov: [58, 42], dof: .85, on() { mode = 1; st.speak = man; beat = 0; kt = 0; man.ft = null; man.o.position.set(cx, 0, cz); }, cam(F, q, k) { eye(k, .34); step(); } },
    { hold: 1, len: 2.5, hard: 1, fov: [58, 42], dof: .85, on(F) { mode = 2; kt = 0; cut = 0; st.speak = null; music.hit('stop'); }, cam(F, q, k) { eye(k, .5); if (k > 1.66 && !cut) { cut = 1; st.gore = 1; st.shake = 1.2; st.blood = 1; music.hit('chop'); music.hit('kill'); X.burst(cam.position.x, 1.5, cam.position.z, 200, 2.6); } if (k > 2) u.fade.value = 1; } },
    { say: WALTZ.after, lead: 1.4, tail: 1, len: 14, hard: 1, open: 1, fov: [60, 44], dof: .6, on() { mode = 3; kt = 0; beat = 0; man.ft = you.ft = null; you.led = true; you.hold = 1; you.o.visible = true; you.head.visible = false; you.cut.value = 1; you.gore.value = 1; st.gore = .3; lamp(C, cx - 1.4, 2.6, cz + 1.9, 13); }, cam(F, q, k, dt) {
      kt = k; you.ahead = d => cp.at(tempo() + d * .62, 0, false); put(you, cp.at(tempo(), 0, false)); you.pose('waltz', tempo(), null, dt); step(); look(cam, cx + .35, .17, cz + 2.75, cx, .98 + .08 * q, cz, .62 - .1 * q); u.foc.value = 2.7; st.gore = Math.min(st.gore, .3); u.lid.value = Math.max(k < .9 ? 1 - ss(k, .1, .9) : 0, ss(k, 10.6, 13.4)); if (k > 13.6) u.fade.value = 1; }, off: end },
  ]);
}
