// The dark, once he stops going back to his place: he looks for you, hears you, chases you, and you can still tear yourself loose.
// He sees along a cone, blocked by piers. Standing still among the frozen guests hides you almost as well as stone does.
import { MathUtils as M } from 'three';
import { HX, HZ, columns, tables } from './hall.js';
import { HUNT, TORN, SPARE } from './story.js';

const rnd = (a, b) => a + (b - a) * Math.random(), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), near = (a, b, k) => a + (b - a) * Math.min(1, k);
// Is there clear air between two points at chest height?
export function clear(x0, z0, x1, z1) {
  const dx = x1 - x0, dz = z1 - z0, L = dx * dx + dz * dz || 1;
  for (const [a, b, r] of columns) { const t = M.clamp(((a - x0) * dx + (b - z0) * dz) / L, 0, 1); if (Math.hypot(x0 + dx * t - a, z0 + dz * t - b) < r + .12) return false; } return true;
}
export const LEVEL = n => n >= 6 ? 2 : n >= 3 ? 1 : 0;

// `C` is the game: st(), me, X (his body is X.shadow / X.fig), G, music, say, big, learn, slay, ground, K, HD.
export function start(C, chase = false) {
  const st = C.st(), lv = LEVEL(st.dead), p = C.X.shadow.position; st.air = 1; st.gasp = 0; C.X.shadow.visible = true;
  st.hunt = { t: 0, lv, dur: [9, 15, 20][lv], x: p.x, z: p.z, y: p.y, h: C.X.shadow.rotation.y, v: 0, mode: 'seek', gx: p.x, gz: p.z, wait: .6, lost: 0, flash: rnd(1.5, 3), word: rnd(2, 4), scrape: .5, stun: 0, seen: 0 };
  C.music.tense = 1; if (chase) { st.sus = 100; } else if (!(st.tip ??= {}).hunt) { st.tip.hunt = 1; C.say('살인자가 돌아가지 않는다. 기둥 뒤에 숨거나, 굳은 손님들 틈에 꼼짝 말고 서 있어라. 가까이 오면 ' + (C.touch ? '둥근 버튼을 꾹 눌러 숨을 참아라.' : '스페이스를 눌러 숨을 참아라.'), 7500); }
}
function goal(C, o) { // somewhere to search: often near the player, never exactly right
  const { me } = C, e = o.lv == 2 ? 3 : 4.4; if (Math.random() < .62) { o.gx = me.x + rnd(-e, e); o.gz = me.z + rnd(-e, e); } else { const c = columns[Math.random() * columns.length | 0]; o.gx = c[0] + rnd(-1.6, 1.6); o.gz = c[1] + rnd(-1.6, 1.6); }
  o.gx = M.clamp(o.gx, -HX + 1.2, HX - 1.2); o.gz = M.clamp(o.gz, -HZ + 7, HZ - 1.6);
}
function walk(C, o, sp, dt) {
  let dx = o.gx - o.x, dz = o.gz - o.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
  for (const [a, b, r] of columns) { const x = a - o.x, z = b - o.z, f = x * dx + z * dz; if (f < 0 || f > 2.4 || f > d + .3) continue; const s = x * dz - z * dx, R = r + .55; if (Math.abs(s) < R) { const k = (1 - Math.abs(s) / R) * 1.7 * (s > 0 ? -1 : 1); dx += dz * k; dz -= dx * k; } }
  const w = Math.atan2(dx, dz), t = wrap(w - o.h); o.h += M.clamp(t * dt * 7, -4.2 * dt, 4.2 * dt); o.v = near(o.v, sp * Math.max(.15, Math.cos(t)) * Math.min(1, d / .5), dt * 4); o.x += Math.sin(o.h) * o.v * dt; o.z += Math.cos(o.h) * o.v * dt;
  for (const [a, b, r] of columns) { const x = o.x - a, z = o.z - b, l = Math.hypot(x, z) || 1; if (l < r + .42) { o.x = a + x / l * (r + .42); o.z = b + z / l * (r + .42); } }
  for (const [a, b, p, q] of tables) { const x = o.x - a, z = o.z - b, ox = p + .4 - Math.abs(x), oz = q + .4 - Math.abs(z); if (ox > 0 && oz > 0) ox < oz ? o.x += Math.sign(x) * ox : o.z += Math.sign(z) * oz; }
  for (const g of C.G()) if (!g.dead && g.o.visible) { const p = g.o.position, x = o.x - p.x, z = o.z - p.z, l = Math.hypot(x, z) || 1; if (l < .55) { o.x += x / l * (.55 - l); o.z += z / l * (.55 - l); } }
  o.x = M.clamp(o.x, -HX + .8, HX - .8); o.z = M.clamp(o.z, -HZ + 5, HZ - 1); return d;
}
const press0 = f => f.t / f.dur - .8 * f.n / f.need;
export const mash = C => { const f = C.st().fight; if (f && !f.won) { f.n++; f.k = 1; C.music.hit('grunt'); } };

export function update(C, dt) {
  const st = C.st(), o = st.hunt, { me, X, music } = C, still = !me.want || me.sp < .35; o.t += dt;
  const dx = me.x - o.x, dz = me.z - o.z, d = Math.hypot(dx, dz), to = Math.atan2(dx, dz), pan = Math.sin(me.yaw + Math.PI - Math.atan2(-dx, -dz)) * Math.min(1, d);
  // Breath: held with Space or the button. It runs out.
  const hold = (C.K.Space || st.hold) && !st.gasp && !st.fight; st.holding = hold; st.air = M.clamp((st.air ?? 1) + dt * (hold ? -1 / 5.5 : .34), 0, 1); if (hold && st.air <= 0) { st.gasp = 2.2; st.sus += 30; music.breath(1, 0, 1); C.say('숨이 터져 나왔다.', 1800); } if (st.gasp) st.gasp = Math.max(0, st.gasp - dt);
  if (!hold && (o.br = (o.br ?? 0) - dt) < 0) { const e = o.mode == 'chase' ? .75 : 1.5; o.br = e; o.bi = !o.bi; music.breath(o.bi, .16 + .22 * Math.min(1, st.sus / 100), o.mode == 'chase' ? 1 : 0); }
  if ((o.hb = (o.hb ?? 0) - dt) < 0) { o.hb = M.clamp(.38 + d * .085, .38, 1.15) * (o.mode == 'chase' ? .8 : 1); music.hit('heart'); st.beat = 1; }
  if ((o.flash -= dt) < 0 && !st.fight) { o.flash = rnd(3.2, 6.5); st.flash = 1; music.hit('thunder'); }
  X.grab = !!st.fight; if (st.fight) return fight(C, dt);

  // What he can tell.
  const seeAng = Math.abs(wrap(to - o.h)), los = clear(o.x, o.z, me.x, me.z), crowd = C.G().some(g => !g.dead && !g.beast && g.o.visible && Math.hypot(g.o.position.x - me.x, g.o.position.z - me.z) < 1.25);
  let k = 0; if (los && d < 11 && seeAng < 1.05) k = M.lerp(1.15, .12, d / 11) * (still ? crowd ? .10 : .34 : me.sp > 3.3 ? 2 : 1) * (1 + 2.2 * st.flash);
  if (!still) k = Math.max(k, me.sp > 3.3 ? d < 9 ? .75 * (1 - d / 9) + .2 : 0 : d < 4.5 ? .5 * (1 - d / 4.5) : 0); if (d < 3 && !hold) k = Math.max(k, .62 * (1 - d / 3) + .08);
  if (hold && still) k *= .25; if (d < .95 && los) k = Math.max(k, 1.4);
  if ((o.numb = Math.max(0, (o.numb || 0) - dt)) > 0) k *= .45; st.sus = M.clamp(st.sus + dt * (k > .02 ? k * 78 : -9), 0, 100); o.seen = los && (seeAng < 1.2 || d < 2);

  if (o.mode == 'chase') {
    if (o.seen || !still && d < 5) { o.gx = me.x + (me.vx || 0) * .18; o.gz = me.z + (me.vz || 0) * .18; o.lost = 0; } else o.lost += dt; st.sus = Math.max(st.sus, 60);
    o.wind = Math.max(0, (o.wind || 0) - dt); const D = o.wind ? (o.v = near(o.v, 0, dt * 9), o.h += wrap(to - o.h) * Math.min(1, dt * 7), 9) : walk(C, o, (3.25 + .28 * o.lv + (d > 6 ? .45 : 0)) * (o.y < -.3 ? .52 : 1), dt); st.shake = Math.max(st.shake || 0, .22 * Math.max(0, 1 - d / 5));
    if (o.lost > 2.3 || D < .5 && !o.seen) { o.mode = 'seek'; o.wait = 1.6; st.sus = 48; music.tense = 1; C.say('살인자가 당신을 놓쳤다. 움직이지 마라.', 2600); }
    if (d < 1.02 && los && !o.wind) grab(C, o);
  } else if (o.stun > 0) { o.stun -= dt; o.v = near(o.v, 0, dt * 6); o.x -= Math.sin(o.h) * dt * 2.6 * Math.max(0, o.stun - 1.9); o.z -= Math.cos(o.h) * dt * 2.6 * Math.max(0, o.stun - 1.9); }
  else {
    if (st.sus >= 100) { o.mode = 'chase'; o.lost = 0; o.wind = .85; music.tense = 2; music.hit('shriek'); C.big('뛰어', 1300); st.shake = .5; st.flash = 1; }
    else if (st.sus > 42 && k > .02) { o.gx = me.x; o.gz = me.z; o.wait = 0; }
    if (o.wait > 0) { o.wait -= dt; o.v = near(o.v, 0, dt * 6); o.h += Math.sin(o.t * 1.7) * dt * 1.1; if (o.wait <= 0) goal(C, o); } else if (walk(C, o, st.sus > 42 ? 2.1 : 1.35 + .2 * o.lv, dt) < .6) o.wait = rnd(.7, 1.7);
    if ((o.scrape -= dt) < 0 && d < 12) { o.scrape = rnd(2.6, 5); music.scrape(pan * .85, .30 / (1 + d * .28)); }
    if ((o.word -= dt) < 0 && d < 9) { o.word = rnd(6, 9); const W = st.c.motive == 1 ? HUNT.filter((_, i) => i != 2) : HUNT; st.hw = ((st.hw ?? -1) + 1) % W.length; C.say(W[st.hw], 2600); music.breath(1, .3 / (1 + d * .3), 2, pan); }
  }
  place(C, o, dt); X.kn.position.y = near(X.kn.position.y, o.mode == 'chase' ? 1.75 : 1.12, dt * 5);
  if (o.t > o.dur + (o.mode == 'chase' ? 7 : 0)) stop(C);
}
function place(C, o, dt) { const s = C.X.shadow; o.y = near(o.y, Math.max(-.72, C.ground(o.x, o.z)), dt * 8); s.position.set(o.x, o.y, o.z); s.rotation.set(0, o.h, 0); }

// Face to face. Every tug pushes the knife back; fail and it comes down.
function grab(C, o) { const st = C.st(); st.fight = { t: 0, n: 0, k: 0, need: 9 + 3 * (st.wounds || 0) + 2 * o.lv, dur: 4.2 }; C.music.hit('grab'); C.music.hit('shriek'); st.flash = 1; st.shake = 1; C.say('', 1); C.big('뿌리쳐', 0); }
function fight(C, dt) {
  const st = C.st(), o = st.hunt, f = st.fight, { me, X, music } = C; f.t += dt; f.k *= Math.exp(-dt * 9); st.mash = f.k;
  const a = Math.atan2(o.x - me.x, o.z - me.z), D = 1.0 - .10 * M.clamp(press0(f), 0, 1) + .03 * Math.sin(f.t * 13), u = M.clamp(f.n / f.need, 0, 1), press = f.t / f.dur; o.x = near(o.x, me.x + Math.sin(a) * D, dt * 10); o.z = near(o.z, me.z + Math.cos(a) * D, dt * 10); o.h = a + Math.PI; o.v = 0; place(C, o, dt);
  me.yaw += wrap(a + Math.PI - me.yaw) * Math.min(1, dt * 11); me.pitch = near(me.pitch, .10 + .05 * Math.sin(f.t * 9), dt * 8); X.kn.position.y = near(X.kn.position.y, 1 + .9 * M.clamp(.35 + press * .75 - u * .8 + .05 * Math.sin(f.t * 21), 0, 1), dt * 8); st.shake = Math.max(st.shake || 0, .16 + .22 * f.k); if (Math.random() < dt * 1.6) st.flash = Math.max(st.flash, .7);
  if (f.n >= f.need) {
    st.fight = null; X.grab = false; st.mash = 0; C.big('', 1); st.wounds = (st.wounds || 0) + 1; st.gore = Math.max(st.gore, .62); C.HD.bl.value = Math.min(1, C.HD.bl.value + .4); o.mode = 'seek'; o.stun = 4.4; o.wait = 1.8; st.sus = 10; o.dur = Math.min(o.dur, o.t + 7 + 2.5 * o.lv); o.numb = 8; music.tense = 1; music.hit('gore'); music.hit('shove');
    const E = st.c.evidence.slice(2).filter(e => !st.ev.includes(e[1])), e = E[Math.random() * E.length | 0], [hat] = X.killerId; if (e) { C.learn('ev', e[1]); const m = /가면/.test(e[1]) ? TORN.face : / 옷$/.test(e[1]) ? TORN.coat : TORN.hat[hat]; C.say(`뿌리쳤다. ${m}. 살인자의 흔적: ${e[1]}. 달아나라.`, 5200); } else C.say('뿌리쳤다. 달아나라.', 3000);
  } else if (f.t > f.dur && st.c.motive == 1 && !st.spared) { st.spared = 1; st.fight = null; X.grab = false; st.mash = 0; C.big('', 1); st.sus = 0; o.mode = 'seek'; o.stun = 5; o.wait = 9; o.numb = 9; o.dur = o.t + 4.4; music.tense = 0; music.hit('stop'); C.learn('past', SPARE[1]); C.say(SPARE[0], 7000);
  } else if (f.t > f.dur) { st.fight = null; X.grab = false; st.mash = 0; C.big('', 1); C.lose('hunted'); }
}
// The candles are about to be lit again: he steps back into the crowd.
export function stop(C) {
  const st = C.st(), o = st.hunt, { me, X } = C, w = Math.atan2(o.x - me.x, o.z - me.z), x = M.clamp(o.x + Math.sin(w) * 4, -HX + 1, HX - 1), z = M.clamp(o.z + Math.cos(w) * 4, -HZ + 5, HZ - 1);
  st.walk.a.set(x, 0, z); st.walk.b.set(o.x, 0, o.z); st.walk.w = w; st.walk.y = o.y; st.walk.turned = 1; st.hunt = null; X.grab = false; st.holding = false; C.music.tense = 0; st.left = 2.2; X.kn.position.y = 1.0;
}
