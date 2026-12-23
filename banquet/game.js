import * as T from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { U, canvas, rr, loadSurf } from './paint.js';
import { Lens } from './lens.js';
import { Hands } from './hand.js';
import { buildHall, HX, HZ, HY, POOL, columns, tables } from './hall.js';
import { buildGuests } from './guests.js';
import { loadPeople } from './people.js';
import { BEAT, setJoints } from './motion.js';
import { Prints } from './detail.js';
import { FOLK, INSIDE, SIGNS, THINGS, SOULS, PAINTED, BELL, WHY, motive, ACTS, END, LAST, TASK, TWO, FRAMED, CAUGHT, nth, tag } from './story.js';
import { opening, hunted, burning, framed, lastWaltz, ending, showLetter, readT } from './film.js';
import * as UI from './ui.js';
import { start as startHunt, update as hunt, mash, LEVEL } from './hunt.js';
import { Fire, Lustre, Dawn, Shut, Recall } from './stage.js';
import { makeCase, josa, HAND, SCENT } from './case.js';
import { Gore, STYLE } from './gore.js';
import { Music } from './music.js';

self.createImageBitmap = undefined; // makes GLTFLoader decode textures through <img>, which strict page policies allow
const { $, OPT } = UI, TAU = Math.PI * 2;
// A phone with a pen calls itself a fine pointer, so the first finger on the screen settles it.
let touch = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad/.test(navigator.userAgent); document.documentElement.classList.toggle('touch', touch); addEventListener('pointerdown', e => { if (e.pointerType != 'mouse' && !touch) { touch = true; document.documentElement.classList.add('touch'); } }, true);
const r = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); document.body.prepend(r.domElement);
r.outputColorSpace = T.LinearSRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
const S = new T.Scene(); S.background = new T.Color('#030306'); S.fog = new T.FogExp2('#0b0c14', .017);
const cam = new T.PerspectiveCamera(70, 1, .08, 90), P = new Lens(r), music = new Music();
// `q` is how much of full sharpness is drawn; it follows what the machine can keep up with, never past `top`.
const grain = [], base = m => (grain.push([m, m.size]), m);
let q = touch ? .66 : .8, top = 1, redraw = 0; const size = () => { const w = innerWidth, h = innerHeight, R = Math.min(devicePixelRatio, 2), d = Math.min(devicePixelRatio, touch ? 2 : 1.5) * q; redraw = 2; r.setPixelRatio(R); r.setSize(w, h, false); for (const [m, s] of grain) m.size = s * d / R; cam.aspect = w / h; cam.fov = w < h ? 82 : 62; cam.updateProjectionMatrix(); P.size(w * d | 0, h * d | 0, touch || q < .7 ? 2 : 4, Math.floor(w * R), Math.floor(h * R)); P.u.hi.value = q < .5 ? 0 : 1; }; addEventListener('resize', size);

const sky = new T.HemisphereLight('#6f7fae', '#2a1a14', .2); S.add(sky);
const sun = new T.SpotLight('#9fb4e8', 520, 60, 1.0, .8, 1.6); sun.position.set(5, 24, 13); sun.target.position.set(-1, 0, -2); sun.castShadow = true; sun.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048); sun.shadow.camera.near = 8; sun.shadow.camera.far = 50; sun.shadow.bias = -.0008; sun.shadow.normalBias = .04; S.add(sun, sun.target);
const pts = [['#ff9a52', 60, 0, 6.6, 13.8, 18], ['#ff9a52', 68, 0, 6.6, -3.5, 18], ['#ff8c44', 34, -10.4, 4.6, 0, 13], ['#ff8c44', 34, 10.4, 4.6, 0, 13]].map(l => { const p = new T.PointLight(l[0], l[1], l[5], 1.6); p.position.set(l[2], l[3], l[4]); p.i0 = l[1]; p.h0 = p.position.clone(); S.add(p); return p; });
let HD; const LAMP = [[0, 7, 13.8, .026], [0, 7, -3.5, .026], [-11, 4.5, 0, .010], [11, 4.5, 0, .010], [-11, 4.5, 7, .008], [11, 4.5, -7, .008], [0, 0, 0, .0016]].map(l => ({ p: new T.Vector3(l[0], l[1], l[2]), k: l[3], k0: l[3], c: new T.Color('#ffa050') }));
// Candles live and die together; the lantern is the player's own.
function lamps(dt) {
  const D = st.dark, fz = st.phase == 'freeze' && st.mode == 'play' || !!st.black; const rc = st.mode == 'recall' ? SET.recall : null; HD.show = (st.mode == 'play' || rc || st.film?.pov || st.held || st.brink > 0) && !st.noHand ? 1 : 0; HD.update(dt, { t: st.t, speed: me.sp || 0, bob: me.bob || 0, talk: st.talk || st.book, dark: fz, hide: fz && !st.fight || st.doc || rc && !rc.me, fight: st.fight || rc && rc.hand > .2, held: st.held, mash: st.mash });
  { let d = 9; for (const g of G) if (!g.dead && g.o.visible) { const p = g.o.position, x = p.x - me.x, z = p.z - me.z, l = Math.hypot(x, z); if (l < d && -Math.sin(me.yaw) * x - Math.cos(me.yaw) * z > .3 * l) d = l; } st.prox = near(st.prox ?? 1, T.MathUtils.clamp((d / 2.9) ** 1.7, .10, 1), dt * 5); HD.spot.intensity *= st.prox; HD.fill.intensity *= .4 + .6 * st.prox; }
  st.lit = near(st.lit ?? 1, fz ? .0 : 1, dt * (fz ? 7 : 1.6)); const L = st.lit; if (st.talk || st.por) st.tg = st.talk || st.por; st.tq = st.por ? 1 : near(st.tq || 0, st.talk ? 1 : 0, dt * 3); const Q = st.fire, fk = .82 + .18 * Math.sin(st.t * 9.1) * Math.sin(st.t * 5.3); pts.forEach((p, i) => { p.intensity = p.i0 * L * (.94 + .06 * Math.sin(st.t * 5 + i * 2) * Math.sin(st.t * 2.3 + i)) * (i == 0 && SET?.lustre.down && !st.mob ? .12 : 1); if (i > 1) { p.intensity += 34 * Q * fk * (.55 + .45 * L); p.position.y = 4.6 - 1.9 * Q; p.position.x = (p.x0 ??= p.position.x) * (1 - .2 * Q); p.color.set('#ff8c44').lerp(red, Q * .12); const n = (cam.position.x - p.position.x) ** 2 + (cam.position.y - p.position.y) ** 2 + (cam.position.z - p.position.z) ** 2; p.intensity *= 1 - Q * .8 * (1 - Math.min(1, n / 22)); } if (st.tq > .01) { const q = st.tg.o.position; p.intensity *= 1 - st.tq * (1 - Math.min(1, ((q.x - p.position.x) ** 2 + (q.y + 1.6 - p.position.y) ** 2 + (q.z - p.position.z) ** 2) / 14)); } }); { // Face to face, two of the hall's lamps are borrowed: a warm one before and above them on one side, a cold one behind on the other.
    const q = st.tq, [, A, B] = pts, on = q > .5 && st.tg; A.position.copy(A.h0); A.color.set('#ff9a52'); B.position.z = 0; if (q > .01) { A.intensity *= Math.max(0, 1 - 2 * q); B.intensity *= Math.max(0, 1 - 2 * q); }
    if (on) { const g = st.tg, k = (q - .5) * 2, s = g.i % 2 ? 1 : -1; g.head.getWorldPosition(w1); const e = st.por ? cam.position : me, x = e.x - w1.x, z = e.z - w1.z, l = Math.hypot(x, z) || 1, fx = x / l, fz = z / l; A.position.set(w1.x + fx * .85 - fz * .95 * s, w1.y + .50, w1.z + fz * .85 + fx * .95 * s); B.position.set(w1.x - fx * .75 + fz * .85 * s, w1.y + .55, w1.z - fz * .75 - fx * .85 * s); A.color.set('#ffc48c'); B.color.set('#9dbcff'); A.intensity = 3.6 * k * (.97 + .03 * Math.sin(st.t * 7) * Math.sin(st.t * 3.1)); B.intensity = 4.2 * k; } HD.spot.intensity *= 1 - .88 * q; HD.fill.intensity *= 1 - .85 * q; }
  LAMP.forEach((l, i) => { l.k = i < 6 ? l.k0 * L * (i == 0 && SET?.lustre.down ? 0 : 1) + (i > 1 ? .03 * Q * fk : 0) : HD.k * l.k0; }); LAMP[6].p.copy(HD.p);
  H.fs.forEach((f, i) => { const u = f.out ? 0 : Math.max(0, L * 1.35 - .35 * ((i * 37 % 17) / 17)); f.visible = u > .03; f.scale.set(f.w0 ??= f.scale.x, f.w0 * u * (1.9 + .35 * Math.sin(st.t * 7 + i * 2.1) * Math.sin(st.t * 3.1 + i)), 1); });
  S.environmentIntensity = (.42 * L + .05) + .5 * st.flash; H.mir.value = .25 + .9 * L + 2 * st.flash; sky.intensity = .20 + .5 * D + 1.5 * st.flash; st.mq = near(st.mq || 0, st.mob ? 1 : 0, dt * 2); sun.intensity = 520 * (1 - .74 * Math.max(st.tq, st.mq)) * (1 + .9 * D + 4.6 * st.flash); P.u.expo.value = near(P.u.expo.value, 1 + 1.1 * D, dt * 2); U.uFlat.value = .20 * L * (1 - .55 * Q); U.uBoil.value = CALM ? 0 : 1;
}
// Paint flecks drifting through the air.
const NF = 700, fg = new T.BufferGeometry(), fpos = new Float32Array(NF * 3), fcol = new Float32Array(NF * 3); for (let i = 0; i < NF; i++) { fpos.set([rr(-HX, HX), rr(0, 10), rr(-HZ, HZ)], i * 3); const c = new T.Color(['#8a867e', '#6a6660', '#8a6a4a', '#55525a', '#a09a8e'][i % 5]); fcol.set([c.r, c.g, c.b], i * 3); }
fg.setAttribute('position', new T.BufferAttribute(fpos, 3)); fg.setAttribute('color', new T.BufferAttribute(fcol, 3)); const flecks = new T.Points(fg, new T.PointsMaterial({ size: .011, vertexColors: true, alphaTest: .5, map: new T.CanvasTexture(canvas(32, 32, c => { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(16, 16, 14, 9, .6, 0, 7); c.fill(); })) })); flecks.frustumCulled = false; S.add(flecks); base(flecks.material); size();

let H, G, X, SET, shards = [], st, READY = false;
const me = { lord: true, x: 0, z: 17.5, y: 0, yaw: 0, pitch: 0, sp: 0 };
const nm = i => G[i].name;
// Another night, another man, for another reason: never the same two times running.
function another(L) { const [k, m] = UI.store.get('last') || []; let c, n = 0; do c = makeCase(L); while ((c.killer == k || c.motive == m) && ++n < 60); return c; }
// `S0`: a night kept from before, or nothing for a new one.
function reset(S0) {
  st = { mode: 'title', got: 0, sus: 0, phase: 'dance', left: NIGHT[0], t: st?.t || 0, dt: 0, ts: 1, tr: 0, tv: 0, decay: 0, melt: 0, gone: 0, end: 0, dead: 0, wrong: 0, dark: 0, gore: 0, blood: 0, near: null, mark: {}, know: {}, hear: [], past: [], ev: [], ws: [], claims: {}, bodies: 0, mob: null, mad: 0, evt: null, evk: 0, nextE: 13, deck: [], flash: 0, fi: 0, creep: 0, fov: 0, nk: 0, docs: [], fire: 0, act: 0, wounds: 0, hunt: null, fight: null, shake: 0, black: 0, air: 1, lit: 1, time: 0, hold: false, sus0: 0, seen: [], sight: null }; music.rate = 1; music.tense = 0; music.fire = 0;
  Object.assign(me, { x: 0, y: 0, z: 18.2, yaw: 0, pitch: .02, sp: 0 }); G?.forEach(g => { if (g.mask) g.mask.fx.open.value = g.mask.fx.sw.value = g.mask.fx.grin.value = 0; g.up = 1; g.crouch = 0; g.aim = null; g.jolt = 0; g.r_ = 0; }); shards.forEach(s => { s.on = true; s.o.visible = true; }); UI.skulls(0); UI.refresh(); $('nb').classList.remove('new');
  $('hud').classList.remove('lit'); for (const k of ['fade', 'lid', 'dof', 'rush', 'fear', 'burn', 'gore']) P.u[k].value = 0; S.fog.color.set('#0b0c14'); if (SET) { SET.shut.o.visible = false; SET.fire.set(0); SET.lustre.reset(); SET.dawn.set(0); HD.bl.value = 0; } for (const i of ['talk', 'book', 'doc', 'say', 'big', 'card', 'fin']) $(i).classList.add('off'); prompt(''); $('eye').classList.remove('on'); $('dead').textContent = ''; if (!X) return;
  X.reset(); PR.reset(); for (const g of G) g.wet = null; me.wet = null; X.fig.wet = null; G.you.o.visible = false; $('hud').classList.remove('cine'); music.level(); const g0 = G.filter(g => !g.lord).pop(); if (g0.f0) g0.f = g0.f0; // the first to die
  // `seat`: named on the card the first victim holds, so a suspect
  st.c = S0?.c ?? another(G.filter(g => !g.beast && g != g0).map(g => ({ id: g.i, name: g.name, traits: g.id, dancing: g.dancing, lady: !g.lord }))); st.c.P[g0.i] ??= {}; for (const g of G) g.seat = st.c.table.includes(g.i); st.killer = G[st.c.killer]; X.cloak(st.killer, st.c.P[st.c.killer].hand); X.killerId = st.killer.id; st.first = g0; for (const g of G) if (g.cup) { g.hand = st.c.P[g.i].hand ?? 1; g.grab(); }
  if (S0) restore(S0);
}
// The night as it stood when the candles were last lit.
const KEEP = ['got', 'left', 'dead', 'wrong', 'mark', 'know', 'hear', 'past', 'ev', 'ws', 'claims', 'bodies', 'docs', 'fire', 'act', 'wounds', 'time', 'recalled', 'spared', 'sus', 'asked', 'read', 'hw', 'taught', 'framed', 'tip', 'seen'];
function save() { if (st.mode != 'play' || st.phase != 'dance' || st.hunt || st.fight || st.dead >= MAXD) return; const o = { v: 1, c: { ...st.c, name: undefined }, me: [me.x, me.z, me.yaw], on: shards.map(s => s.on), down: SET.lustre.down, B: G.filter(g => g.dead).map(g => [g.i, g.style, g.spot.x, g.spot.z, g.spot.r, g.seen ? 1 : 0, g.ev, g.spot.y0 ?? null]) }; for (const k of KEEP) o[k] = st[k]; UI.store.set('night', o); }
const forget = () => UI.store.set('night', null), kept = () => { const o = UI.store.get('night'); if (o?.v != 1 || o.c.table) return o?.v == 1 ? o : null; const q = JSON.parse(JSON.stringify(o).replaceAll(' 연미복', ' 옷').replaceAll('맨머리', '짧은 머리').replaceAll('추는 자', '추는 사람').replaceAll('추지 않는 자', '추지 않는 사람')); q.c.table = G.filter(g => g.lord && !g.beast).map(g => g.i); return q; }; // a night kept from when all ten were gentlemen
function restore(o) {
  for (const k of KEEP) if (o[k] !== undefined) st[k] = o[k]; st.left = Math.max(st.left, 45); [me.x, me.z, me.yaw] = o.me; o.on.forEach((v, i) => { shards[i].on = v; shards[i].o.visible = v; }); UI.skulls(st.got); tickWorld(0, 1);
  for (const [i, style, x, z, r, seen, ev] of o.B) { const g = G[i]; g.o.position.set(x, Math.max(-.72, ground(x, z)), z); g.o.rotation.set(0, r, 0); X.kill(g, style); g.seen = !!seen; g.ev = ev; if (g.cup) g.cup.visible = false; } for (let i = 0; i < 40; i++) X.update(.2); X.p.fill(-50); $('dead').textContent = `희생자 ${st.dead}명`; music.decay = Math.min(1, st.dead * .13); if (o.down || st.dead >= 3) SET.lustre.fell(C); st.act = Math.max(st.act, actNo()); UI.unread(st);
}
let bigT, sayT; const big = (s, ms = 1800) => { $('big').textContent = s; $('big').classList.remove('off'); clearTimeout(bigT); if (ms) bigT = setTimeout(() => $('big').classList.add('off'), ms); };
// A line breaks between sentences first, so that no sentence loses its last word to the next line.
const say = (s, ms = 6500) => { const Q = s.match(/[^.?!]+[.?!]+[”’]?\s*|[^.?!]+$/g) || [s]; $('say').replaceChildren(...Q.length > 1 && Q.length < 5 ? Q.flatMap(q => { const e = document.createElement('span'); e.textContent = q.trim(); return [e, ' ']; }) : [s]); $('say').classList.remove('off'); clearTimeout(sayT); if (ms) sayT = setTimeout(() => $('say').classList.add('off'), ms); };

// Input
const K = {}; addEventListener('keydown', e => { K[e.code] = 1; if (e.repeat) return; if (UI.paused()) { if (/Escape|KeyP/.test(e.code)) UI.resume(); return; } if (e.code == 'KeyP') return UI.pause(); if (e.code == 'KeyE' || e.code == 'Space' && (st?.fight || /recall|mob|slain/.test(st?.mode))) act(); if (e.code == 'Space' && (st?.film || st?.cap)) tapped(); if (e.code == 'KeyQ') st?.book ? closeAll() : book(); if (e.code == 'Escape') st?.doc ? $('dx').onclick() : st?.talk || st?.book ? closeAll() : UI.pause(); if (/Arrow|Space/.test(e.code) && st?.mode == 'play') e.preventDefault(); }); addEventListener('keyup', e => K[e.code] = 0); addEventListener('blur', () => { for (const k in K) K[k] = 0; });
const cv = r.domElement, mv = { x: 0, y: 0 }, ptr = {}; const turn = (dx, dy, k) => { if (st.fight) return; k *= OPT.sens; me.yaw -= dx * k; me.pitch = T.MathUtils.clamp(me.pitch - dy * k, -1.1, 1.25); };
// One place where a finger or the mouse goes down, moves and lets go.
const down = (id, x, y, mouse) => { if (UI.paused()) return; if (st.fight) return act(); if (st.film || st.cap || st.mode == 'recall') return tapped(); if (st.mode != 'play' || st.talk || st.book || st.doc) return; const L = !mouse && (OPT.left ? x > innerWidth * .55 : x < innerWidth * .45) && !Object.values(ptr).some(p => p.L); ptr[id] = { x, y, sx: x, sy: y, L, mouse, at: performance.now() }; if (L) $('stick').style.cssText = `display:block;left:${x}px;top:${y}px`; };
const drag = (id, X, Y) => { const p = ptr[id]; if (!p) return; if (p.L) { const x = X - p.sx, y = Y - p.sy, d = Math.hypot(x, y) || 1, m = T.MathUtils.clamp((d - 7) / 49, 0, 1); mv.x = x / d * m; mv.y = y / d * m; $('stick').firstChild.style.transform = `translate(${mv.x * 40}px,${mv.y * 40}px)`; } else turn(X - p.x, Y - p.y, p.mouse ? .0035 : .006); p.x = X; p.y = Y; p.at = performance.now(); };
const lift = id => { if (ptr[id]?.L) { mv.x = mv.y = 0; $('stick').style.display = 'none'; $('stick').firstChild.style.transform = ''; } delete ptr[id]; }, liftAll = () => { for (const id in ptr) lift(id); mv.x = mv.y = 0; };
// Fingers are read from the list of touches really on the glass, so one whose release never arrived is dropped at the next touch;
// losing the page lets go as well, and a thumb that has not stirred for three seconds stops the feet. Otherwise the player walks on alone.
const TE = 'ontouchstart' in window, fingers = e => { const on = new Set([...e.touches].map(t => 't' + t.identifier)); for (const id in ptr) if (id[0] == 't' && !on.has(id)) lift(id); };
if (TE) {
  cv.addEventListener('touchstart', e => { e.preventDefault(); fingers(e); for (const t of e.changedTouches) down('t' + t.identifier, t.clientX, t.clientY, false); }, { passive: false });
  cv.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) drag('t' + t.identifier, t.clientX, t.clientY); }, { passive: false });
  for (const n of ['touchstart', 'touchend', 'touchcancel']) addEventListener(n, fingers, { capture: true, passive: true });
}
cv.addEventListener('pointerdown', e => { const mouse = e.pointerType == 'mouse'; if (!mouse && TE) return; if (mouse && !st.fight && st.mode == 'play' && !st.talk && !st.book && !st.doc) { try { cv.requestPointerLock()?.catch?.(() => { }); } catch { } } down(e.pointerId, e.clientX, e.clientY, mouse); try { cv.setPointerCapture(e.pointerId); } catch { } });
cv.addEventListener('pointermove', e => { if (document.pointerLockElement == cv) return turn(e.movementX, e.movementY, .0022); drag(e.pointerId, e.clientX, e.clientY); });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(n, e => lift(e.pointerId));
cv.addEventListener('contextmenu', e => e.preventDefault()); for (const n of ['blur', 'pagehide', 'orientationchange']) addEventListener(n, liftAll); document.addEventListener('visibilitychange', liftAll);

const ground = (x, z) => { const d = Math.min(POOL.x - Math.abs(x), z - POOL.z0, POOL.z1 - z); if (d > 0) return -Math.min(.78, d * 1.1); let y = 0; for (let i = 0; i < 4; i++) if (Math.abs(x) < 6.5 - i * .45 && z < -HZ + 6.6 - i * .75) y = .25 * (i + 1); return y; };
function move(dt) {
  for (const id in ptr) if (ptr[id].L && performance.now() - ptr[id].at > 3000) mv.x = mv.y = 0; // walks on as soon as the thumb stirs
  if (st.fight) { me.vx = me.vz = me.sp = 0; me.want = false; return; }
  let x = mv.x + ((K.KeyD || K.ArrowRight) ? 1 : 0) - ((K.KeyA || K.ArrowLeft) ? 1 : 0), z = mv.y + ((K.KeyS || K.ArrowDown) ? 1 : 0) - ((K.KeyW || K.ArrowUp) ? 1 : 0); const n = Math.hypot(x, z); if (n > 1) { x /= n; z /= n; }
  const run = K.ShiftLeft || touch && st.hunt?.mode == 'chase', sp = (run ? 4.1 : 2.1) * (me.y < -.3 ? .55 : 1) * (st.holding ? .6 : 1) * (1 - .06 * Math.min(3, st.wounds)), s = Math.sin(me.yaw), c = Math.cos(me.yaw), tx = (x * c + z * s) * sp, tz = (z * c - x * s) * sp, k = 1 - Math.exp(-dt * 9);
  me.vx = (me.vx || 0) + (tx - (me.vx || 0)) * k; me.vz = (me.vz || 0) + (tz - (me.vz || 0)) * k; me.x += me.vx * dt; me.z += me.vz * dt; me.sp = Math.hypot(me.vx, me.vz); me.want = n > .15;
  const circ = (a, b, q) => { const dx = me.x - a, dz = me.z - b, d = Math.hypot(dx, dz); if (d < q && d > .001) { me.x = a + dx / d * q; me.z = b + dz / d * q; } };
  for (const [a, b, q] of columns) circ(a, b, q + .3); circ(0, -HZ + 2.6, 2.5); for (const g of G) if (!g.beast && !g.dead) circ(g.o.position.x, g.o.position.z, .7);
  for (const [a, b, w, h] of tables) { const dx = me.x - a, dz = me.z - b, ox = w + .3 - Math.abs(dx), oz = h + .3 - Math.abs(dz); if (ox > 0 && oz > 0) ox < oz ? me.x += Math.sign(dx) * ox : me.z += Math.sign(dz) * oz; }
  me.x = T.MathUtils.clamp(me.x, -HX + .7, HX - .7); me.z = T.MathUtils.clamp(me.z, -HZ + 1.2, HZ - .9); me.y += (ground(me.x, me.z) - me.y) * (1 - Math.exp(-dt * 9)); const b0 = Math.floor((me.bob || 0) / Math.PI); me.bob = (me.bob || 0) + Math.PI * me.sp * dt / (.58 + .16 * me.sp); const b1 = Math.floor(me.bob / Math.PI); if (b1 != b0 && me.want) { const s = b1 & 1 ? -.09 : .09, a = Math.atan2(me.vx, me.vz); land.call(me, b1 & 1, me.x + Math.cos(a) * s, me.y, me.z - Math.sin(a) * s, a, me.sp); }
}
// Seconds of walking about between two murders; talk, the notebook and papers stop the clock. The first night is for learning the house, and its candle is not lit before the first body has been looked at.
const NIGHT = [105, 90, 80, 68], MAXD = 8, DARK = 6.2; let FULL = NIGHT[0];
const alive = () => G.filter(g => !g.dead && !g.beast), suspects = () => alive().filter(g => g.seat);
const learn = (k, s) => { if (!st[k].includes(s)) st[k].push(s); };
// A foot has come down: a heel click for whoever is close, and whatever the sole was carrying.
function land(i, x, y, z, a, v) { const k = PR.step(this, i, x, y, z, a, !this.lord, G), d = Math.hypot(x - me.x, z - me.z); if (d > 10 || st.mode == 'title') return; const r = Math.atan2(x - me.x, z - me.z) - me.yaw - Math.PI; music.foot(k, (this.b ? .30 + .12 * Math.min(2, v) : .5) / (1 + d * d * .12), -Math.sin(r) * Math.min(1, d) * .8, !this.lord); }
function die(g, style, fell) { X.kill(g, style, fell); if (g.cup) { const c = g.cup, p = g.o.position; if (c.visible && p.y > -.1 && !st.mob) { S.add(c); c.scale.setScalar(1); const cx = p.x + Math.cos(g.o.rotation.y) * .7, cz = p.z - Math.sin(g.o.rotation.y) * .7; c.position.set(cx, Math.max(0, ground(cx, cz), ground(cx, cz - .12), ground(cx - Math.sign(cx) * .12, cz)) + .045, cz); c.rotation.set(0, g.i, 1.5); music.foot('glass', .6, 0, 1); } else c.visible = false; } g.ev = st.c.evidence[st.dead] || null; st.dead++; $('dead').textContent = `희생자 ${st.dead}명`; const d = Math.hypot(g.o.position.x - me.x, g.o.position.z - me.z); if (d < 7) st.gore = Math.max(st.gore, 1 - d / 9); music.hit('kill', !g.lord); music.hit('gore'); for (const s of shards) if (s.g == g) s.y = 1.6; }
function choose() { // someone near the player, sparing the key witnesses: the one who breaks the lie to the end, the other for a while
  const keep = st.dead < 5 ? [st.c.breaker, st.c.mistress] : [st.c.breaker]; const c = alive().filter(g => g != st.killer && !keep.includes(g.i)); const d = g => Math.abs(Math.hypot(g.o.position.x - me.x, g.o.position.z - me.z) - 5) + Math.random() * 6 + (g.seat ? 2 : 0); return c.sort((a, b) => d(a) - d(b))[0];
}
function murder() { const v = st.victim || choose(); if (v && !v.dead) die(v); st.victim = null; }
function lose(kind) { closeAll(); st.phase = 'dance'; st.walk = null; st.hunt = null; st.fight = null; st.holding = false; st.black = 0; music.tense = 0; prompt(''); st.over = kind; if (kind != 'hunted') forget(); big({ hunted: '마흔여덟', mob: '저 사람이다', late: '마지막 왈츠' }[kind], 2800); if (kind == 'late') roll(lastWaltz(C), () => finish('late', ...END.late, fate())); else slay(); }
const why = () => motive(st.c.motive, !st.killer.lord), fate = () => `살인자는 ${josa(st.killer.name, '이었습니다', '였습니다')}. ${why()[0]} ${josa(nm(st.c.breaker), '과', '와')} 함께 있었다던 말이 거짓이었습니다.`;

// Cut scenes run on their own clock; the game goes on from `then` when they are over.
function roll(film, then) { closeAll(); st.near = null; st.evt = null; st.film = film; st.then = then; st.mode = 'film'; liftAll(); $('hud').classList.add('cine'); prompt('건너뛰기'); }
function rolled() { const f = st.then; st.mode = 'play'; st.film = st.then = null; $('hud').classList.remove('cine'); prompt(''); f?.(); }
// Lines said one after another over a scene that has its own business; a tap brings the next.
const lines = (L, t = .2) => { st.cap = { L, i: -1, t }; };
function speak(dt) { const c = st.cap; if (!c || (c.t -= dt) > 0) return; if (++c.i >= c.L.length) { st.cap = null; return; } c.t = readT(c.L[c.i]); say(c.L[c.i], 0); }
const tapped = () => { if (st.film) st.film.next(); else if (st.mode == 'recall') SET.recall.next(); else if (st.cap && st.cap.i >= 0 && st.cap.i < st.cap.L.length - 1) st.cap.t = 0; };

// Interrogation
const folk = g => FOLK[g.name], actNo = () => st.dead >= 6 ? 2 : st.dead >= 3 ? 1 : 0;
function closeAll() { if (st.doc) return; document.documentElement.classList.remove('talking'); st.talk = null; $('talk').classList.add('off'); $('book').classList.add('off'); st.book = false; for (const k in K) K[k] = 0; }
const prompt = UI.prompt; function menu(line, ops) { $('line').textContent = line; const o = $('ops'); o.className = o.textContent = ''; $('foot').textContent = ''; document.documentElement.classList.add('talking'); for (const [t, f, k] of ops) { const b = document.createElement('button'); b.textContent = t; if (k) b.className = ['', 'k', 'seen', 'q', 'pri'][k]; b.onclick = f; (k > 2 ? $('foot') : o).append(b); } $('talk').firstElementChild.scrollTop = 0; }
// Said once a night, when the panel that raised the question is put away.
function hint(k, t) { if ((st.tip ??= {})[k]) return; st.tip[k] = 1; st.hint = t; }
function talk(g) {
  document.exitPointerLock?.(); st.talk = g; mv.x = mv.y = 0; prompt(''); $('say').classList.add('off'); $('who').textContent = g.name; const q = st.c.P[g.i];
  $('who').append(Object.assign(document.createElement('i'), { textContent: g.seat ? '용의자' : '증인', className: g.seat ? 'y' : '' }));
  if (g.seat) { st.know[g.i] = 1; $('see').textContent = `${folk(g).role}. ${g.cup ? HAND[q.hand] + '으로 잔을 든다' : HAND[q.hand] + '을 먼저 내민다'}. 장갑에서 ${SCENT[q.scent]} 냄새가 난다.`; } else $('see').textContent = `${folk(g).role}. ${folk(g).see}` + ['', ' 숨이 가쁘다.', ' 더는 울지 않는다.'][actNo()];
  $('talk').classList.remove('off'); ask(g, `“${folk(g).hi[actNo()]}”`);
}
function ask(g, line) {
  const q = st.c.P[g.i], his = (a, b) => g.lord ? a : b, A = (st.asked ??= {})[g.i] ??= {}, was = k => A[k] ? 2 : 0, ops = [[g.seat ? '불이 꺼졌을 때 누구와 있었습니까?' : '불이 꺼졌을 때 무엇을 보았습니까?', () => {
    A.a = 1; if (!g.seat) { learn('hear', `${g.name}: ${q.note}`); return ask(g, `“${q.say}”`); }
    st.claims[g.i] = 1; hint('word', q.claim == null ? '혼자 있었다는 말이 맞는지는 좌석표에 없는 증인들에게 물어본다. 증인은 거짓말하지 않는다.' : `이 말이 사실인지 ${nm(q.claim)}에게도 물어본다. 두 사람의 말이 어긋나면 한쪽이 거짓말하는 것이다.`); ask(g, q.claim == null ? his('“혼자 있었소. 기둥 옆에. 증인은 없지만 거짓말도 아니오.”', '“혼자 있었어요. 기둥 옆에요. 증인은 없지만 거짓말은 아니에요.”') : `“${josa(nm(q.claim), '과', '와')} 함께 ${his('있었소. 한순간도 떨어지지 않았지', '있었어요. 한순간도 떨어지지 않았어요')}.”`);
  }, was('a')], ['다른 손님에 대해 아는 것이 있습니까?', () => { A.b = 1; learn('hear', `${g.name}의 말. ${q.gossip.note}`); ask(g, `“${q.gossip.say}”`); }, was('b')]];
  ops.push(['스무 해 전 그 밤에 무엇을 했습니까?', () => { A.c = 1; learn('past', `${g.name}: ${folk(g).fire.match(/^.{12,}?[.?!](?= |$)/)?.[0] ?? folk(g).fire}`); ask(g, `“${folk(g).fire}”`); }, was('c')]);
  if (st.recalled) ops.unshift(['그날 밤 그 문 안에 제가 있었습니다.', () => { A.e = 1; ask(g, `“${INSIDE[g.name]}”`); }, was('e')]);
  for (const i in st.claims) if (g.seat && st.c.P[i].claim == g.i) ops.unshift([`${josa(nm(i), '은', '는')} 당신과 있었다던데요.`, () => { A['d' + i] = 1; const ok = q.claim == i; learn('hear', ok ? `${g.name}: ${josa(nm(i), '과', '와')} 함께 있었다고 확인` : `${g.name}: ${josa(nm(i), '을', '를')} 본 적 없다고 부인`); if (q.claim != null) st.claims[g.i] = 1; ask(g, ok ? his('“그렇소. 내 바로 곁에 있었소.”', '“네. 제 바로 곁에 있었어요.”') : `“${josa(nm(i), '이', '가')}? ${his('금시초문이오. 그 시간에 나는', '처음 듣는 말이에요. 그 시간에 저는')} ${q.claim == null ? his('혼자였소', '혼자였어요') : josa(nm(q.claim), '과', '와') + his(' 있었소', ' 있었어요')}.”`); }, was('d' + i)]);
  ops.sort((a, b) => (a[2] == 2) - (b[2] == 2)); // what has not been asked stays on top, a contradiction to throw at him first of all
  if (g.seat) ops.push(['당신이 살인자다', () => accuse(g), 4]); ops.push(['물러난다', closeAll, 3]); menu(line, ops); UI.unread(st);
}
function accuse(g) {
  // Everything known about him, laid out: what he said, who says otherwise, and what the dead tore from the killer.
  menu(`“${folk(g).deny}”`, [['살인자로 고발한다', () => verdict(g), 4], ['더 알아본다', closeAll, 3]]); $('ops').prepend(UI.proof(st, G, g));
  // The price of being quick is said before it is paid: stop him now, or let more die and learn the whole of that night.
  $('see').textContent = st.docs.length < 4 ? `읽은 문서 ${st.docs.length}장. 네 장을 읽기 전에 잡으면 그날 밤의 진실은 묻힌다.` : `오늘 밤의 살인자는 단 한 명이다. 세 번 틀리면 당신이 죽는다. 지금까지 ${st.wrong}번 틀렸다.`;
}
function verdict(g) { closeAll(); const right = g == st.killer; if (!right) st.wrong++; execute(g, right); }

// The execution: every living guest draws a knife, closes in, and nobody stops when the screaming does.
const EX = { stab: 3.0, fall: 6.0, stop: 12.4, stare: 15.2, back: 17.4 }; // the culprit gets nine seconds more, to say why
function ring(g, right, p, E) {
  const clear = a => { let q = 9; for (let d = .8; d < 4; d += .4) { const x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; q = Math.min(q, HX - 1 - Math.abs(x), HZ - 1 - Math.abs(z)); for (const [a1, b1, r1] of columns) q = Math.min(q, Math.hypot(x - a1, z - b1) - r1 - .25); for (const [a1, b1, w1, h1] of tables) q = Math.min(q, Math.max(Math.abs(x - a1) - w1, Math.abs(z - b1) - h1) - .2); q = Math.min(q, Math.hypot(x, z + HZ - 2.6) - 2.4); } return Math.min(q, .6); };
  const a0 = Math.atan2(me.x - p.x, me.z - p.z); let ca = a0, best = -9; for (let i = 0; i < 24; i++) { const o = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 12, v = clear(a0 + o) - Math.abs(o) * .08; if (v > best) { best = v; ca = a0 + o; } }
  const L = alive().filter(o => o != g).map(o => { const x = o.o.position.x - p.x, z = o.o.position.z - p.z; let a = Math.atan2(x, z) - ca; a = (a % TAU + TAU) % TAU; return { g: o, a, d: Math.hypot(x, z) }; }).sort((x, y) => x.a - y.a);
  // As many as can reach him stand close; the rest press in behind them and wait.
  const gap = E == SL ? 1.2 : .92, F = Math.min(7, L.length), B = L.length - F; let nf = 0, nb = 0; L.forEach((m, i) => { m.front = Math.floor((i + 1) * F / L.length) > Math.floor(i * F / L.length); m.a = ca + gap + (m.front ? (nf++ + .5) / F : (nb++ + .5) / B) * (TAU - gap * 2); m.i = i; m.k = 0; m.in = .2 + Math.min(1, m.d / 16) * .9 + rr(0, .4); m.ph = rr(0, 1); m.sp = rr(.95, 1.35); m.n = 0; });
  st.phase = 'dance'; st.mob = { t: 0, g, right, L, ca, E, x: p.x, z: p.z, y: Math.max(-.72, ground(p.x, p.z)), r: g.o.rotation.y, k: 0, hits: 0 }; g.jolt = 0; $('hud').classList.add('cine');
  document.exitPointerLock?.(); prompt(''); $('say').classList.add('off'); music.on = true; music.rate = .8; st.near = null; return st.mob;
}
// A long speech in pieces short enough to read under a picture, each keeping its quotation marks.
const split = s => { const q = s.replace(/[“”]/g, '').match(/[^.?!]+[.?!]+/g).map(x => x.trim()), L = []; for (const x of q) { const n = L.length - 1; if (n >= 0 && (L[n] + x).length < 44) L[n] += ' ' + x; else L.push(x); } return L.map(x => `“${x}”`); };
// The picture goes black for a moment, and everybody is already around him. Nobody is killed in a corner: he stands on the nearest floor with room for a ring of people.
function stand(p) {
  const room = (x, z) => { const y = ground(x, z); for (let i = 0; i < 8; i++) if (Math.abs(ground(x + 1.5 * Math.sin(i * TAU / 8), z + 1.5 * Math.cos(i * TAU / 8)) - y) > .06) return 0; let q = Math.min(HX - 2 - Math.abs(x), HZ - 2.4 - z); for (const [a, b, w] of columns) q = Math.min(q, Math.hypot(x - a, z - b) - w); for (const [a, b, w, h] of tables) q = Math.min(q, Math.max(Math.abs(x - a) - w, Math.abs(z - b) - h)); for (const o of G) if (o.dead) q = Math.min(q, Math.hypot(x - o.o.position.x, z - o.o.position.z) - .2); return Math.abs(y) > .05 ? 0 : q; };
  if (room(p.x, p.z) >= 1.5) return p; let best = p, bd = 99; for (let x = -9; x <= 9; x += .5) for (let z = -13; z <= 17; z += .5) { const d = Math.hypot(x - p.x, z - p.z); if (d < bd && room(x, z) >= 1.7) { bd = d; best = { x, z }; } } return best;
}
function execute(g, right) { const p = g.o.position, q = stand(p), m = ring(g, right, q, EX); m.from = p.clone(); m.r = m.ca + rr(-.4, .4); st.mode = 'mob'; big(!right ? '죽여라' : g.lord ? '저놈을 죽여라' : '저 여자를 죽여라', 2600); }
const cp = new T.Vector3(), cq = new T.Quaternion(), cm = new T.Matrix4(), up = new T.Vector3(0, 1, 0);
function mobRules(dt) {
  const m = st.mob, t = m.t += dt, g = m.g; if (t > 2.2 && t < EX.stop && !m.btn) { m.btn = 1; prompt('건너뛰기'); }
  if (m.from && !m.cut && t >= .45) { m.cut = 1; for (const o of m.L) { const D = rr(3.4, 5.2), q = o.g.o.position; q.x = T.MathUtils.clamp(m.x + Math.sin(o.a) * D, -HX + 1.2, HX - 1.2); q.z = T.MathUtils.clamp(m.z + Math.cos(o.a) * D, -HZ + 5, HZ - 1.2); q.y = Math.max(-.72, ground(q.x, q.z)); o.g.o.rotation.y = o.a + Math.PI; o.in = rr(.5, 1.3); } } // while it is black they have already closed around him
  if (t > EX.stab) music.rate = Math.max(.52, music.rate - dt * .06); g.jolt = Math.max(0, (g.jolt || 0) - dt * 3.2);
  if (m.right) unmask(dt);
  if (t > EX.fall && !g.dead) { if (m.right) X.kill(g, 'stab', 1); else { die(g, 'stab', 1); } if (m.right) music.hit('kill'); g.fx.pool.scale.setScalar(.6); }
  if (t > EX.stab - 1.4 && !m.word) { m.word = 1; if (!m.right) say(`“${folk(g).last}”`, 5200); }
  if (t > EX.stop && !m.quiet) { m.quiet = 1; music.on = false; music.rate = 1; prompt(''); if (m.right) lines([`${josa(g.name, '이', '가')} 피거품 사이로 말했다.`, ...split(why()[1])], .3); else say(`${josa(g.name, '은', '는')} 살인자가 아니었다.`, 5200); }
  if (m.right && t > EX.stare && !st.cap) { st.mode = 'end'; st.end = 2; }
  if (!m.right && t > EX.back) { m.L.forEach(o => { o.g.arms(false); o.g.up = 1; o.g.crouch = 0; o.g.aim = null; }); st.mob = null; $('hud').classList.remove('cine'); if (st.wrong > 2) return lose('mob'); st.mode = 'play'; st.left = Math.max(st.left, 35); music.on = true; big('무고한 자였다', 2600); say(st.dead >= MAXD - 1 ? '무고한 피가 너무 많이 흘렀다. 다음에 음악이 멈추면 끝이다.' : '살인자는 아직 저들 사이에 있다. 세 번 틀리면 칼은 당신에게 향한다.', 7000); }
}
function unmask(dt) {
  const k = st.killer; if (!st.fallen) { st.fallen = k.half.clone(); S.attach(st.fallen); k.half.updateWorldMatrix(true, false); k.half.matrixWorld.decompose(st.fallen.position, st.fallen.quaternion, st.fallen.scale); st.vy = 1; k.half.visible = false; }
  const F = st.fallen, lo = ground(F.position.x, F.position.z) + .1; if (F.position.y > lo) { st.vy -= dt * 6; F.position.y = Math.max(lo, F.position.y + st.vy * dt); F.rotation.x -= dt * 2.4; F.position.x += Math.sin(st.mob.ca) * dt * .9; F.position.z += Math.cos(st.mob.ca) * dt * .9; }
}
// Where on him a knife goes in: a point on the front of the chest, the belly or the hip, wherever he is by now.
const wound = (y, part, from, out) => { const b = y.b, L = y.dead ? T.MathUtils.smoothstep(-y.o.rotation.x, .5, 1.3) : 0; y.o.updateMatrixWorld(true); b[part ? part > 1 ? 'pe' : 'wa' : 'sp'].getWorldPosition(out); if (part == 3) out.lerp(b.hd.getWorldPosition(w1), .45); if (!part) out.lerp(b.hd.getWorldPosition(w1), .25); const dx = from.x - out.x, dz = from.z - out.z, l = Math.hypot(dx, dz) || 1, q = .10 * (1 - L) + .05 * L; out.x += dx / l * q; out.z += dz / l * q; out.y += .10 * L; return out; };
// He is about to be on his back. Three kneel on either side of him and one at his head, each over a part of him nobody else has; the others look on over their shoulders.
function gather(m) {
  const y = m.g, s = y.spot, q = m.you ? .45 : 0, fx = -Math.sin(s.r), fz = -Math.cos(s.r), kx = s.x + fx * q, kz = s.z + fz * q, at = (a, l) => [kx + fx * a + fz * l, kz + fz * a - fx * l], S1 = []; m.kx = kx; m.kz = kz; m.side = Math.sin(m.ca + 2.5 - Math.atan2(fx, fz)) > 0 ? 1 : -1;
  for (const [a, l, part] of [[.78, .66, 1], [1.30, .58, 0], [.24, .58, 2]]) for (const e of [1, -1]) if (!(m.you && part == 1 && e == m.side)) S1.push([...at(a, l * e), part, 1]); if (!m.you) S1.push([...at(1.78, .06), 3, 1]);
  for (const [a, l] of [[.36, 1.30], [.98, 1.34], [1.62, 1.22], [-.28, 1.28], [.66, 1.92], [1.34, 1.90], [.02, 1.90]]) for (const e of [1, -1]) S1.push([...at(a, l * e), 1, 0]);
  const free = new Set(m.L); for (const [x, z, part, front] of S1) { let b = null, bd = 99; for (const o of free) { const p = o.g.o.position, d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; b = o; } } if (!b) break; free.delete(b); b.to = [x, z]; b.part = part; b.kneel = front; b.at2 = 0; b.k = 0; b.ph = Math.random() * .5; b.n = 0; }
}
// Place one member of the mob; returns the pose it should hold.
function mobGuest(m, o, dt) {
  const t = m.t, T0 = t - o.in, sm = T.MathUtils.smootherstep, g = o.g, p = g.o.position, y = m.g, E = m.E; if (T0 <= 0) { g.att = 0; return 'idle'; } if (!m.right && !m.you && t > E.stare) return null; g.att = 0; g.arms(true); g.up ??= 1;
  const down = y.dead && y.dt > (m.you ? .1 : 1.25); if (down && !m.set) { m.set = 1; gather(m); }
  const strike = (r, c) => { // raise slowly, strike fast; blood where the point goes in
    const q = (o.ph += dt * o.sp * r) % 1, u = q < .62 ? sm(q, 0, .62) : 1 - sm(q, .62, .76), n = Math.floor(o.ph + .26); g.up = u; g.aim = wound(y, o.part ?? (o.i % 3 ? 0 : 1), p, o.v ??= new T.Vector3());
    if (n == o.n) return; o.n = n; m.hits++; y.jolt = 1; m.kick = [rr(-1, 1), rr(-1, 1)]; st.blood = Math.min(1, st.blood + .012); g.gore.value = Math.min(1, g.gore.value + .13); X.burst(o.v.x, o.v.y, o.v.z, 26, c ? 2.6 : 2); if (t - (m.snd || 0) > .16) { m.snd = t; music.hit('gore'); if (!m.you && !y.dead && t - (m.gr || 0) > 1.7) { m.gr = t; music.hit('groan'); } } if (m.hits % 7 == 3) st.gore = Math.min(m.you ? .78 : .5, st.gore + (m.you ? .3 : .2));
  };
  if (o.to) {
    const [x, z] = o.to, l = o.kneel ? wound(y, o.part, p, w2) : w2.set(m.kx - Math.sin(y.spot.r) * .7, 0, m.kz - Math.cos(y.spot.r) * .7), fc = Math.atan2(l.x - p.x, l.z - p.z), over = t > E.stop + .4; g.sh.visible = p.y >= 0;
    if (!o.at2) { g.crouch = 0; const d = Math.hypot(x - p.x, z - p.z); if (go(g, x, z, T.MathUtils.clamp(d * 1.7, 1.2, 2.6), fc, dt) || d < .12) o.at2 = 1; return 'watch'; }
    p.x = near(p.x, x, dt * 6); p.z = near(p.z, z, dt * 6); g.o.rotation.y = veer(g.o.rotation.y, fc, dt, 4); if (!o.kneel) return 'watch';
    o.k = T.MathUtils.clamp(o.k + dt * (over ? -.9 : 1.7), 0, 1); g.crouch = sm(o.k, 0, 1); if (over) { g.up = near(g.up, .55, dt * 3); if (o.k < .75) return 'watch'; g.aim = wound(y, o.part, p, o.v ??= new T.Vector3()); return 'stab'; }
    const flat = y.dt > (m.you ? 1.0 : 2.35); if (o.k > .9 && flat && t < E.stop) strike(1.15, 1); else { g.up = near(g.up, 1, dt * 4); g.aim = wound(y, o.part, p, o.v ??= new T.Vector3()); } return 'stab';
  }
  const act = t > E.stab && t < E.stop && o.here, wob = .05 * Math.sin(t * 1.3 + o.i), r = o.front ? .92 + (act ? .10 * g.up - .08 : .22) : 1.55 + .08 * Math.sin(t * .9 + o.i * 2.1), X1 = m.x + Math.sin(o.a + wob) * r, Z1 = m.z + Math.cos(o.a + wob) * r, fc = Math.atan2(m.x - p.x, m.z - p.z); g.crouch = 0;
  if (!o.here) { const d = Math.hypot(X1 - p.x, Z1 - p.z); if (go(g, X1, Z1, T.MathUtils.clamp(d / Math.max(.4, E.stab - .3 - t), 1.6, 4.6), fc, dt) || d < .3) o.here = 1; return 'march'; }
  const q = Math.min(1, dt * 7); p.x += (X1 - p.x) * q; p.z += (Z1 - p.z) * q; p.y += (Math.max(-.72, ground(p.x, p.z)) - p.y) * q; g.sh.visible = p.y >= 0; g.o.rotation.y = veer(g.o.rotation.y, fc, dt, 5);
  if (!o.front) return 'watch'; if (act && (!m.you || t < E.fall)) strike(1, 0); else { g.up = near(g.up, 1, dt * 3); g.aim = wound(y, 0, p, o.v ??= new T.Vector3()); } return 'stab';
}

// The player's death, first person: surrounded, stabbed, felled, beheaded, and still watching.
const SL = { stab: 3.1, fall: 7.6, cut: 12.2, stop: 16.4, stare: 99, back: 99, end: 22 };
function slay() {
  const at = stand(me), cut = at != me; if (cut) { me.x = at.x; me.z = at.z; P.u.fade.value = 1; } // cornered: black for a breath, then the middle of them
  const y = G.you; X.shadow.visible = false; st.killer.o.visible = false; y.o.visible = false; y.dead = false; y.behead(false); y.o.position.set(me.x, Math.max(-.72, ground(me.x, me.z)), me.z);
  const m = ring(y, false, y.o.position, SL); m.you = true; m.blk = cut; m.r = m.ca + Math.PI; m.yB = m.y < -.1 ? -.04 : m.y; m.yaw0 = me.yaw; m.roll = 0; m.jp = 0; m.L = m.L.filter(o => o.g != st.killer); y.o.rotation.set(0, m.r, 0); st.mode = 'slain'; st.end = 0; music.hit('stop'); $('say').classList.add('off');
}
function slainRules(dt) {
  const m = st.mob, t = m.t += dt, E = SL, y = m.g, sm = T.MathUtils.smootherstep, h = X.shadow; st.gore = Math.max(st.gore, t > E.stab ? .16 : 0); if (t > E.cut + 1.2) st.gore = Math.min(st.gore, .34);
  if (t > 1.6 && !m.btn) { m.btn = 1; prompt('건너뛰기'); say(CAUGHT[st.over] || CAUGHT.hunted, 5200); }
  if ((m.hb = (m.hb || 0) + dt) > (t < E.stab ? .8 : t < E.cut ? .5 : 1.5)) { m.hb = 0; music.hit('heart'); }
  // The killer leads, straight at the eyes.
  const fr = m.yaw0, dn = sm(t, E.fall + .1, E.fall + 1.2), K = m.side, a = fr + Math.PI, d = 4.8 - 3.95 * sm(t, .4, 2.9), px = me.x + Math.sin(a) * d, pz = me.z + Math.cos(a) * d; h.visible = true; if (K && !m.kp) { const r = y.spot.r, f1 = -Math.sin(r), f2 = -Math.cos(r); m.kp = [m.kx + f1 * .78 + f2 * .68 * K, m.kz + f2 * .78 - f1 * .68 * K]; }
  h.position.set(m.kp ? T.MathUtils.lerp(px, m.kp[0], dn) : px, m.y, m.kp ? T.MathUtils.lerp(pz, m.kp[1], dn) : pz); const ph = (t * 1.25) % 1; let tx = m.x, tz = m.z;
  if (m.kp && t > E.fall + .5) { const over = sm(t, E.stop, E.stop + 1.4), T1 = X.task ??= { at: new T.Vector3(), c: 0 }; T1.c = sm(t, E.fall + .9, E.fall + 1.7) * (1 - over); wound(y, 1, h.position, T1.at); tx = T1.at.x; tz = T1.at.z; if (over >= 1) X.task = null; }
  h.rotation.set(0, Math.atan2(tx - h.position.x, tz - h.position.z), 0); X.kn.position.y = t < 2.4 ? 1.2 : t < E.stop ? 1.05 + .85 * (ph < .6 ? sm(ph, 0, .6) : 1 - sm(ph, .6, .74)) : 1.1;
  if (t > 2.95 && !m.first) { m.first = 1; st.gore = .8; m.jp = 1.6; m.kick = [.6, 1]; music.hit('kill'); music.hit('chop'); }
  if (t > E.fall && !y.dead) { X.kill(y, 'stab', 2); music.hit('kill'); st.blood = Math.max(st.blood, .7); }
  y.o.visible = t > E.cut + .12; if (t > E.cut && !m.cut) { m.cut = 1; music.hit('chop'); music.level(.4); st.gore = 1; y.behead(true); y.gore.value = 1; X.burst(m.x + Math.sin(m.ca) * 1.45, m.yB + .3, m.z + Math.cos(m.ca) * 1.45, 260, 3.4); say('목이 떨어졌다. 눈은 아직 감기지 않았다.', 5000); }
  if (t > E.cut) y.fx.stump.visible = false;
  if (t > E.stop && !m.quiet) { m.quiet = 1; music.on = false; prompt(''); }
  if (t > E.end - 2.4) st.melt = Math.min(1, st.melt + dt * .42);
  if (t > E.end) { h.visible = false; X.task = null; const [a, b] = END[st.over || 'hunted']; finish(st.over || 'hunted', a, `${b}${st.spared && st.over == 'hunted' ? ' 살인자는 한 번 당신을 놓아주었습니다. 두 번은 아니었습니다.' : ''}`, st.over == 'hunted' && kept() ? '살인자의 이름은 아직 밝히지 않겠습니다. 마지막으로 촛불이 켜졌을 때로 돌아가 다시 찾을 수 있습니다.' : fate()); }
}
let PR; const e2 = new T.Euler(), q3 = new T.Quaternion(), la = (px, py, pz, x, y, z, out) => { cm.lookAt(v.set(px, py, pz), v2.set(x, y, z), up); return out.setFromRotationMatrix(cm); };
function slainCam(dt) {
  const m = st.mob, t = m.t, E = SL, sm = T.MathUtils.smootherstep, sx = Math.sin(m.ca), sz = Math.cos(m.ca), yB = m.yB; if (m.blk && t < 2) P.u.fade.value = 1 - sm(t, .15, .8); if (m.g.jolt > .9) { m.jp = Math.max(m.jp, .8); m.g.jolt = .85; } m.g.jolt = Math.max(0, m.g.jolt - dt * 3); m.jp *= Math.exp(-dt * 5.5); const j = m.jp, kx = (m.kick?.[0] || 0) * j, ky = (m.kick?.[1] || 0) * j;
  // Standing: glance left and right at the closing ring, then reel with each blow.
  const pan = (1 - sm(t, 2.0, 2.8)) * 1.15 * Math.sin(Math.min(t, 2.8) * 2.25), weak = sm(t, E.stab, E.fall); cam.position.set(me.x + .10 * kx, m.y + 1.62 - .28 * weak + .02 * Math.sin(t * 5) - .08 * Math.abs(ky), me.z); cam.quaternion.setFromEuler(e2.set(.02 - .16 * weak + .20 * ky, m.yaw0 + pan + .22 * kx + .12 * weak * Math.sin(t * 1.7), .05 * Math.sin(t * 1.1) + .25 * kx + .15 * weak * Math.sin(t * 1.3), 'YXZ'));
  // On the floor, looking up into the masks.
  const f = sm(t, E.fall, E.fall + .95); if (f > 0) { const px = m.x + sx * 1.55, pz = m.z + sz * 1.55, py = yB + .24 + .05 * Math.abs(Math.sin((t - E.fall) * 7)) * Math.exp(-(t - E.fall - .9) * 2) * (t > E.fall + .9 ? 1 : 0); la(px, py, pz, m.x - sx * .1, yB + 1.12 + .1 * Math.sin(t * .8), m.z - sz * .1, cq); cq.multiply(q3.setFromEuler(e2.set(.05 * ky, .05 * kx, .55 + .1 * kx + .1 * Math.sin(t * .6)))); cp.set(px, py, pz); cam.position.lerp(cp, f * f); cam.quaternion.slerp(cq, f); }
  // Severed: the view tumbles across the floor, stops upright, and looks back.
  const u = t - E.cut; if (u > 0) { const k = 1 - Math.pow(1 - Math.min(1, u / 2.1), 2.4), D = 1.55 + 1.75 * k, px = m.x + sx * D, pz = m.z + sz * D, py = yB + .3 + .55 * Math.abs(Math.sin(k * Math.PI * 2.5)) * (1 - k); la(px, py, pz, m.x + sx * .5, yB + .5 + .25 * sm(t, E.stop, E.stop + 2), m.z + sz * .5, cq); cq.multiply(q3.setFromEuler(e2.set((1 - k) * -TAU * 2 , 0, .30 + (1 - k) * 2.2, 'ZXY'))); cam.position.set(px, py, pz); cam.quaternion.copy(cq); }
}
function mobCam(dt) {
  const m = st.mob, t = m.t, sm = T.MathUtils.smootherstep; if (m.from) P.u.fade.value = t < .45 ? sm(t, 0, .4) : 1 - sm(t, .55, 1.1); const b = m.k = (m.from ? t < .45 ? 0 : 1 : sm(t, 0, 1.8)) * (m.right ? 1 : 1 - sm(t, EX.stare, EX.back)), f = m.g.dead ? sm(m.g.dt, 1.5, 2.7) : 0, cx = m.x - Math.sin(m.r) * .62 * f, cz = m.z - Math.cos(m.r) * .62 * f;
  const a = m.ca + .5 * Math.sin(t * .62), d = 3.5 - .7 * sm(t, 3, 7) + .3 * f, h = 1.75 + .85 * sm(t, 2.4, 5) + .35 * f, sh = m.g.jolt * .025; cp.set(cx + Math.sin(a) * d + rr(-sh, sh), m.y + h + rr(-sh, sh), cz + Math.cos(a) * d); v.set(cx, m.y + 1.25 - .8 * f + .55 * sm(t, EX.stop, EX.stop + 2), cz); cm.lookAt(cp, v, up); cq.setFromRotationMatrix(cm); cq.multiply(q3.setFromEuler(e2.set(0, 0, .22 * Math.sin(t * .9) * (1 - sm(t, EX.stop, EX.stop + 1)))));
  // While he speaks: his face, then what he sees above him, then all of them again.
  const n = m.right && t > EX.stop && st.cap ? st.cap.i : -1; if (n > 0 && n % 3) { m.g.head.getWorldPosition(w1); const A = m.ca + .5 + .06 * (t - EX.stop), low = n % 3 == 2; if (low) { cp.set(w1.x - Math.sin(A) * .5, Math.max(m.y + .32, w1.y + .15), w1.z - Math.cos(A) * .5); v.set(w1.x + Math.sin(A) * 2.6, m.y + 1.75, w1.z + Math.cos(A) * 2.6); } else { cp.set(w1.x + Math.sin(A) * .75, w1.y + 1.0, w1.z + Math.cos(A) * .75); v.copy(w1); } cm.lookAt(cp, v, up); cq.setFromRotationMatrix(cm); }
  cam.position.lerp(cp, b); cam.quaternion.slerp(cq, b);
}
function examine(g) {
  g.seen = true; st.bodies++; const e = g.ev, [t, d] = folk(g).doc; if (e) learn('ev', e[1]); hint('body', '시신은 살인자의 모습을 하나씩 알려 준다. 수첩을 펴면 그 특징에 맞는 용의자가 표시된다.'); music.hit('gore'); if (!st.docs.some(q => q[0] == t)) st.docs.push([t, d + (g == st.first ? `\n식탁에 앉은 사람. ${G.filter(q => q.seat).map(q => q.name).join(', ')}.` : '')]);
  // Beside the trace of the man there is the trace of his reason: the same small rite on every body.
  const mark = SIGNS[st.c.motive][st.bodies - 2]; paper(t, `${st.docs.find(q => q[0] == t)[1]}\n${tag(Math.min(7, st.bodies - 1))}`, `${g.name}. ${STYLE[g.style]}. ${e ? e[0] : '시신에 새로운 흔적은 없다.'}${mark ? ' ' + mark : ''}${st.bodies == 3 ? ' ' + WHY[st.c.motive] : ''}`);
}
// Things that can be looked at: the nearest one still unseen that lies ahead. Boxes are measured to their nearest edge. [name, x, z, half width, half depth, reach, how squarely it must be faced]
const SIGHT = [['door', 0, HZ, 1.6, 0, 1.7, .75], ['king', 0, -HZ + 2.6, 0, 0, 3.5, .85], ['pool', 0, 3.4, 0, 0, 5.3, .94], ...[-1, 1].flatMap(s => [['feast', s * 5.4, 14.6, 1.1, 2.7, 1.0, .75], ['wall', s * HX, 0, 0, HZ - 3, 1.75, .85], ...[0, 1, 2, 3].map(i => ['soul' + (i + (s > 0 ? 4 : 0)), s * 10.6, -10.5 + 7 * i, .9, 1.0, 1.35, .8])])];
function sight(fx, fz) {
  let b = null, bd = 9; for (const [k, a, c, w, h, R, f] of [...SIGHT, ...G.filter(g => g.beast).map((g, i) => ['gate' + i, g.o.position.x, g.o.position.z, 0, 0, 2.3, .7])]) {
    if (st.seen.includes(k)) continue; const x = T.MathUtils.clamp(me.x, a - w, a + w) - me.x, z = T.MathUtils.clamp(me.z, c - h, c + h) - me.z, d = Math.hypot(x, z), q = (x * fx + z * fz) / (d || 1); if (d > R || q < f) continue; const e = d / R - (k == st.sight ? .2 : 0); if (e < bd) { bd = e; b = k; }
  } return b;
}
const called = k => k.startsWith('soul') ? [SOULS[+k[4]][0] + '의 초상화', `${SOULS[+k[4]][0]}, ${SOULS[+k[4]][1]}\n${PAINTED[0]}`] : THINGS[k];
function look(k) {
  st.sight = null; st.seen.push(k); const [t, d] = called(k), n = st.seen.filter(q => q.startsWith('soul')).length; if (k.startsWith('gate')) st.after = () => { for (const q of [.25, .85, 1.45]) music.thud(music.ac.currentTime + q, .5, 260); };
  paper(t, d, k.startsWith('soul') ? PAINTED[n == 8 ? 2 : 1] : '');
}
// A paper held up to the lantern. The world waits.
function paper(t, d, foot = '') { document.exitPointerLock?.(); mv.x = mv.y = 0; for (const k in K) K[k] = 0; st.doc = 1; $('dt').textContent = t; $('dd').textContent = ''; for (const l of d.split('\n')) { const p = document.createElement('p'), m = /^(하나|둘|셋|넷)\. (.+)$/.exec(l); if (m) { const b = document.createElement('b'); b.textContent = m[1]; p.append(b, m[2]); p.className = 'i'; } else p.textContent = l; $('dd').append(p); } $('df').textContent = foot; document.documentElement.classList.add('talking'); $('doc').classList.remove('off'); $('doc').firstElementChild.scrollTop = 0; prompt(''); $('say').classList.add('off'); music.hit('paper'); }
$('dx').onclick = () => { st.doc = 0; document.documentElement.classList.remove('talking'); $('doc').classList.add('off'); UI.unread(st); save(); if (st.after) { const f = st.after; st.after = null; return f(); } if (!st.recalled && st.docs.length > 2 && st.mode == 'play' && st.phase == 'dance' && st.left > 2) return recall(); if (st.docs.length > 3 && st.mode == 'play' && !st.past.includes(TWO)) { st.past.push(TWO); say(TWO, 9000); save(); } };
function recall() { st.recalled = 1; closeAll(); st.mode = 'recall'; st.evt = null; st.near = null; SET.recall = new Recall(C); $('hud').classList.add('cine'); prompt('건너뛰기'); }
function act() { if (st.fight) return mash(C); if (st.doc) return $('dx').onclick(); if (st.film) return st.film.skip(); if (st.mode == 'recall') return SET.recall.skip(); if (st.mode == 'slain') { if (st.mob.btn) st.mob.t = Math.max(st.mob.t, SL.end - 1.6); return; } if (st.mode == 'mob' && st.mob.btn && st.mob.t < EX.stop) { st.mob.t = Math.max(st.mob.t, EX.stop - .3); return; } const n = st.near; if (st.mode != 'play' || !n && !st.sight || st.phase == 'freeze' || st.talk || st.book) return; !n ? look(st.sight) : n.dead ? examine(n) : talk(n); }
// Whoever has nothing left to ask need not wait for the music.
const snuff = () => { closeAll(); if (st.phase == 'dance') { st.left = Math.min(st.left, .6); say('촛불을 불어 껐다. 음악도 오래가지 않을 것이다.', 2500); } };
function book() { if (st.mode != 'play' || st.phase == 'freeze' || st.talk || st.doc) return; if (st.book) return closeAll(); st.book = true; liftAll(); prompt(''); document.exitPointerLock?.(); music.hit('paper'); UI.book(st, G); }
$('act').oncontextmenu = e => e.preventDefault(); $('act').onclick = () => { if (!st.hunt) act(); }; for (const [n, v] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false], ['pointerleave', false]]) $('act').addEventListener(n, () => { if (st.fight && v) mash(C); else st.hold = v && !!st.hunt; });

function rules(dt) {
  // Whoever is looked at comes before whoever is merely close; nobody behind the back is offered. The one already offered keeps a small lead, so two people side by side do not flicker.
  const near = [...alive().map(g => [g, 2.15]), ...G.filter(g => g.dead && !g.seen && g.dt > 2).map(g => [g, 3])], fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw); let n = null, nd = 9;
  for (const [g, R] of near) { const q = (g.dead ? g.fx.pool : g.o).position, x = q.x - me.x, z = q.z - me.z, d = Math.hypot(x, z), c = (x * fx + z * fz) / (d || 1); if (d > R || c < .1 && d > (g.dead ? 1.3 : .6)) continue; const k = d - 1.3 * c - (g.dead ? 1.5 : 0) - (g == st.near ? .2 : 0); if (k < nd) { nd = k; n = g; } }
  st.near = n; st.sight = n || !st.bodies || st.phase != 'dance' ? null : sight(fx, fz); if (st.phase == 'dance') n ? prompt(n.dead ? '시신을 살핀다' : '말을 건다', n.name, touch ? '' : 'E') : st.sight ? prompt('살펴본다', called(st.sight)[0], touch ? '' : 'E') : prompt(''); else if (st.phase == 'warn') prompt('');
  if (!st.hunt && !(st.dead == 1 && !st.bodies && st.phase == 'dance' && st.time < 60)) st.left -= dt; const T0 = DARK - st.left; st.time += dt; if (touch && !st.taught) { st.trod = (st.trod || 0) + me.sp * dt; st.spun = (st.spun || 0) + Math.min(.2, Math.abs(me.yaw - (st.yaw0 ?? me.yaw))); st.yaw0 = me.yaw; if (st.trod > 4 && st.spun > .8) st.taught = 1; } if (!st.taught && st.time > 12.5 && st.phase == 'dance') { st.taught = 1; say(touch ? `화면 ${OPT.left ? '오른쪽' : '왼쪽'}을 끌면 걷고, ${OPT.left ? '왼쪽' : '오른쪽'}을 끌면 둘러본다.` : 'WASD로 걷고 마우스로 둘러본다. 수첩은 Q.', 6000); }
  if (st.phase == 'dance' && st.left <= 0) { save(); st.phase = 'warn'; st.left = 1.6; music.hit('warn'); big('음악이 멈춘다', 1500); }
  else if (st.phase == 'warn' && st.left <= 0) { st.phase = 'freeze'; st.left = DARK; st.done = false; st.hunted = false; st.victim = choose(); music.on = false; music.hit('stop'); big('움직이지 마', 1500); }
  else if (st.phase == 'freeze') {
    if (st.hunt) hunt(C, dt); else if (me.want && me.sp > .4 && T0 > .5) st.sus += dt * (18 + me.sp * 7); if (st.mode != 'play') return;
    const v = st.victim, k = st.killer; if (T0 > .7 && !st.walk) { const a = k.o.position, b = (v || k).o.position, w = Math.atan2(a.x - b.x, a.z - b.z); const R = T.MathUtils.clamp(Math.hypot(a.x - b.x, a.z - b.z), 1.6, 5); st.walk = { a: new T.Vector3(b.x + Math.sin(w) * R, 0, b.z + Math.cos(w) * R), b: new T.Vector3(b.x + Math.sin(w) * .75, 0, b.z + Math.cos(w) * .75), w }; X.fig.ft = null; X.shadow.visible = true; k.o.visible = false; }
    if (st.walk && !st.hunt) { const { a, b, w } = st.walk, go = T.MathUtils.smoothstep(T0, .7, 2.8), back = T.MathUtils.smoothstep(T0, 3.9, 6), h = X.shadow; h.position.lerpVectors(a, b, go - back); h.position.y = T.MathUtils.lerp(st.walk.y ?? Math.max(-.72, ground(a.x, a.z)), Math.max(-.72, ground(h.position.x, h.position.z)), Math.min(1, dt * 7)); st.walk.y = h.position.y; h.rotation.set(0, w + Math.PI + (st.walk.turned ? 1 : T.MathUtils.smoothstep(T0, 3.5, 4.3)) * Math.PI, 0); if (!st.hunted) X.kn.position.y = 1.2 + .75 * T.MathUtils.smoothstep(T0, 2.2, 2.75) - 1.0 * T.MathUtils.smoothstep(T0, 2.85, 3.0); if ((st.stepT = (st.stepT || 0) + dt) > .42) { st.stepT = 0; music.hit('step'); } }
    if (T0 > 1.1 && !(st.tip ??= {}).man) { st.tip.man = 1; say('삼베를 쓴 저 사람이 살인자다. 불이 켜지면 다시 신사들 사이로 숨는다.', 5200); }
    if (!st.done && T0 > 2.95) { st.done = true; murder(); X.fig.wet = [1, 1]; }
    // From the third victim on he does not go back to his place. Neither does he if you gave yourself away.
    if (st.done && !st.hunted && st.dead < MAXD && T0 > 3.6 && (st.dead >= 3 || st.sus >= 100)) { st.hunted = true; startHunt(C, st.sus >= 100); }
    if (st.sus > 100) st.sus = 100;
    if (st.left <= 0) { X.shadow.visible = false; k.o.visible = true; st.walk = null; prompt(''); if (st.dead >= MAXD) return lose('late'); st.phase = 'dance'; st.left = NIGHT[1 + actNo()] + rr(-3, 3); FULL = st.left; music.on = true; music.hit('match'); music.decay = Math.min(1, st.dead * .13); st.sus = Math.min(st.sus, 40); save(); curtain(); if (st.dead == MAXD - 1) say('다음에 음악이 멈추면 끝이다. 지금 고발해야 한다.', 8000); }
  }
  if (st.hint && st.phase == 'dance' && !st.card) { say(st.hint, 7500); st.hint = null; }
  if (st.phase == 'dance') { // strange interludes
    st.sus = Math.max(0, st.sus - dt * 1.2); if (!st.evt && (st.nextE -= dt) < 0 && st.left > 10 && !st.card) { if (!st.deck.length) st.deck = ['gather', 'king', 'unison', 'laugh'].sort(() => Math.random() - .5); st.evt = { k: st.deck.pop(), t: 0 }; music.hit(st.evt.k == 'king' ? 'bell' : 'swell'); }
  }
  $('bar').firstChild.style.width = Math.min(100, st.sus) + '%';
  if (st.phase == 'freeze' && !st.hunt) prompt(''); else if (st.hunt) { const f = st.fight; f ? prompt(touch ? '연타해라' : '연타해라', '', touch ? '' : 'E', 'fight', Math.min(1, f.n / f.need)) : prompt(st.holding ? '참는 중' : st.gasp ? '숨이 차다' : '숨 참기', st.holding || st.gasp ? '' : touch ? '꾹 누르기' : '스페이스', '', st.gasp ? 'bad' : st.holding ? 'in' : 'idle', st.air); }
  for (const s of shards) if (s.on && Math.hypot(me.x - s.o.position.x, me.z - s.o.position.z) < 1.35) { s.on = false; s.o.visible = false; const [l, w] = st.c.words[st.got++]; UI.skulls(st.got); UI.buzz(30); learn('ws', w); music.hit('get'); if (st.got == 5) { st.docs.push(BELL.sign); paper(BELL.sign[0], BELL.sign[1], `쪽지 뒷면: “${l}.”`); } else say(`${BELL.lead} “${l}.”`, 8000); UI.unread(st); }
}
function finish(k, title, story, truth, won) {
  document.exitPointerLock?.(); const m = Math.floor(st.time / 60), n = Math.floor(st.time % 60), back = k == 'hunted' && kept(); if (!back) forget(); UI.finish(k, title, story, truth, [['희생자', st.dead + '명'], ['문서', st.docs.length + '장'], ['몸싸움', st.wounds + '번'], ['시간', `${m}:${String(n).padStart(2, '0')}`]], back ? '촛불이 켜졌을 때로 돌아간다' : won ? '다른 밤으로' : '다시 초대받는다');
  for (const i of ['hud', 'talk', 'say']) $(i).classList.add('off'); st.mode = 'over'; music.on = false; music.tense = 0; P.u.dof.value = 0; P.u.gore.value = 0; st.gore = 0;
}
// An act begins: three knocks and a title.
function card(name, sub, text) { $('card').innerHTML = ''; for (const [t, x] of [['small', name], ['b', sub]]) { const e = document.createElement(t); e.textContent = x; $('card').append(e); } $('card').classList.remove('off'); st.card = 5.5; st.cardSay = text; music.hit('knock'); }
function curtain() {
  const n = actNo(), a = ACTS[n]; if (n > st.act) { st.act = n; const open = () => card(a.name, a.sub, a.say); return n == 1 && !SET.lustre.down ? roll(hunted(C), open) : n == 2 ? roll(burning(C), open) : open(); }
  if (st.dead == 5 && !st.framed) { st.framed = 1; return roll(framed(C), blame); } big(`${nth(st.dead)} 번째 시신`, 2400);
}
// Everybody saw the knife in your hand. Let it go, or read it first and pay for that.
function blame() {
  st.mode = 'choose'; $('who').textContent = FRAMED.who; $('see').textContent = FRAMED.see; $('talk').classList.remove('off');
  const done = (t, f) => { closeAll(); st.held = st.stare = 0; st.mode = 'play'; music.foot('glass', .5, 0, 1); music.hit('chop'); big(t, 2400); f(); save(); };
  menu(FRAMED.line, [[FRAMED.drop, () => done('칼을 버렸다', () => say(FRAMED.dropped, 6000))], [FRAMED.read, () => {
    const e = st.c.evidence.find(e => !st.ev.includes(e[1])), w = st.c.words.find(w => !st.ws.includes(w[1])); done('칼자루의 흔적', () => { if (st.wrong < 2) st.wrong++; if (e) learn('ev', e[1]); else if (w) learn('ws', w[1]); UI.unread(st); say(`${e ? `칼자루에 살인자의 흔적이 남아 있다: ${e[1]}.` : w ? `칼날에 글씨가 긁혀 있다. “${w[0]}.”` : '칼자루는 깨끗이 닦여 있다.'} 하지만 사람들은 이제 당신 말을 덜 믿는다. ${3 - st.wrong}번 더 틀리면 당신 차례다.`, 10000); });
  }, 1]]);
}
// How it ends once he is dead: with enough papers in hand, the player decides about the door.
function reckon() {
  if (st.docs.length < 4) return part('half');
  st.mode = 'choose'; forget(); $('who').textContent = st.killer.name; $('see').textContent = folk(st.killer).role; $('talk').classList.remove('off');
  menu(`${why()[0]} ${why()[2]}`, [['등불을 들고 문 앞으로 간다', brink, 1]]);
}
// The last choice is made in front of the nailed door, with everybody who is left standing along the way to it.
function brink() {
  disarm(); st.brink = 1; st.open = 1; st.kn = 1.6; st.tolls = 0; $('hud').classList.add('cine'); Object.assign(me, { x: 0, z: 12.6, yaw: Math.PI, pitch: 0, sp: 0 }); let n = 0; const D = G.filter(g => g.dead);
  for (const g of G) if (!g.dead && !g.beast) { for (let ok = 0; !ok && n < 40; n++) { const x = (n % 2 ? 1 : -1) * (1.7 + .95 * (n % 4 > 1) + .12 * Math.sin(n * 5)), z = 14.3 + 1.02 * Math.floor(n / 4) + .4 * (n % 4 > 1); if (ok = z < 19.6 && !D.some(d => Math.hypot(d.spot.x - x, d.spot.z - z) < .8)) { g.o.position.set(x, 0, z); g.o.rotation.set(0, Math.atan2(-x, 12.6 - z), 0); g.att = 0; } } }
  $('who').textContent = '못 박힌 문'; $('see').textContent = ''; menu((st.act == 2 ? LAST.fire : '') + END.choice[0], [[END.choice[1], () => part('dawn')], [END.choice[2], () => part('ash'), 1]]);
}
function atDoor(dt) {
  const wide = cam.aspect > 1, tv = Math.tan(cam.fov * Math.PI / 360); st.brink += dt; cam.position.set(.2, 1.62 + .012 * Math.sin(st.t * 1.4), 11.5 + 1.1 * T.MathUtils.smootherstep(st.brink, 1, 7)); st.look = [wide ? .04 : .06 - Math.atan(.46 * tv), Math.PI - (wide ? Math.atan(.42 * tv * cam.aspect) : 0)]; cam.rotation.set(st.look[0], st.look[1], 0, 'YXZ');
  if ((st.kn -= dt) < 0) { st.kn = st.tolls++ % 3 == 2 ? 3.4 : .62; music.thud(music.ac.currentTime, .55, 260); st.shake = Math.max(st.shake || 0, .04); } // three beats, as before
}
const disarm = () => { for (const o of st.mob?.L || []) { o.g.arms(false); o.g.up = 1; o.g.crouch = 0; o.g.aim = null; } st.mob = null; };
function part(k) { document.documentElement.classList.remove('talking'); $('talk').classList.add('off'); $('say').classList.add('off'); st.how = k; if (k != 'ash') SET.lustre.L.o.visible = false; else G.forEach(g => { if (g.beast) g.o.visible = false; }); st.noHand = 1; disarm(); st.tolls = 0; st.kn = null; st.brink = st.brink ? -1 : 0; if (st.fallen) S.remove(st.fallen); st.cap = null;
  roll(ending(C, k), () => { const [a, b] = END[k]; P.u.fade.value = k == 'ash' ? 1 : .55; finish(k, a, b, `살인자는 ${josa(st.killer.name, '이었습니다', '였습니다')}. ${why()[0]} ${josa(nm(st.c.breaker), '이', '가')} 거짓 알리바이를 무너뜨렸고, ${josa(nm(st.c.lover), '은', '는')} 사랑 때문에 거짓말했습니다.`, true); });
}
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches; // softer warping and lightning
const FL = [1.35, 3.15, 4.75], fwd = new T.Vector3(), bx = new T.Vector3(), by = new T.Vector3(), bz = new T.Vector3(), w1 = new T.Vector3(), w2 = new T.Vector3(), bm4 = new T.Matrix4(), nq = new T.Quaternion();
const near = (a, b, k) => a + (b - a) * Math.min(1, k);
// Everything uncanny that is not a guest: events, lightning, warping, portraits, statues, the king's neck, the lens.
function director(dt) {
  const sm = T.MathUtils.smootherstep, fz = st.phase == 'freeze' && st.mode == 'play' && !st.hunt, T0 = DARK - st.left, E = st.evt; if (E) { if (!st.talk && !st.book) E.t += dt; if (st.phase != 'dance' || st.mode != 'play') E.t = Math.max(E.t, 7); st.evk = sm(E.t, 0, 1.8) * (1 - sm(E.t, 7, 8.8)); if (E.t > 8.8) st.evt = null; if (!st.evt) { st.evk = 0; st.nextE = rr(9, 14); } }
  { const k = st.mode == 'play' && st.evt?.k, e = st.evk; music.sag = k ? e * { laugh: 1, king: .7, gather: .45, unison: 0 }[k] : 0; music.bare = k == 'unison' && e > .3; music.hush = k && k != 'gather' && e > .15; } // laughter without a sound; a bow under a bell; a count kept by the bass alone
  // Lightning in the dark, and a step closer each time.
  st.flash *= Math.exp(-dt * 7); if (!fz) { st.fi = st.phase == 'freeze' ? st.fi : 0; st.creep = 0; } else if (st.fi < FL.length && T0 > FL[st.fi] && !st.hunted) { st.fi++; st.flash = 1; st.creep = st.dead >= 2 && !st.done || st.dead >= 3 ? 0 : [.3, .52, .7][st.fi - 1]; music.hit('thunder'); if (st.fi == 3 && st.dead > 2) music.hit('shriek'); } if (fz && T0 > 5.5) st.creep = 0;
  const slain = st.mode == 'slain' || st.mode == 'mob', warn = st.phase == 'warn'; st.mad = near(st.mad, st.mode == 'title' ? .04 : .02 + .10 * Math.min(1, st.dead / 7) + (st.evt ? .06 * st.evk : 0) + (warn ? .14 : 0) + (slain ? .10 : 0), dt * 1.2); if (CALM) { st.mad = Math.min(st.mad, .12); st.flash *= .5; }
  { const L = 1.0 + 5 * st.flash - .35 * st.dark; H.glass.forEach((m, i) => m.emissiveIntensity = L * (.92 + .08 * Math.sin(st.t * .7 + i))); S.beam.uniforms.k.value = 1 + 5 * st.flash; X.fig.rim.value.setRGB(.17, .23, .36).multiplyScalar(1 + 4 * st.flash); }
  // Lens
  const run = Math.min(1, (me.sp || 0) / 4.6), base = st.film?.fov ? st.film.fov : st.mode == 'title' ? cam.aspect < 1 ? 52 : 36 : st.mode == 'mob' || st.mode == 'end' ? cam.aspect < 1 ? 76 : 50 : cam.aspect < 1 ? 82 : 62, tk = st.talk && st.talk.head.getWorldPosition(w1).distanceTo(cam.position), fv = tk ? T.MathUtils.clamp(2 * Math.atan((cam.aspect < 1 ? .64 : .37) / tk) * 57.3, 14, cam.aspect < 1 ? 68 : 50) : base + (warn ? 16 : fz ? -7 : 0) + (st.fight ? -16 : st.hunt?.mode == 'chase' ? 13 : 0) + 7 * run * (st.mode == 'play' ? 1 : 0) + 10 * (st.gore || 0) * (slain ? 1 : 0) + 6 * st.flash; st.fov = st.fov ? near(st.fov, fv, dt * (warn ? 1.6 : 4)) : fv; if (Math.abs(cam.fov - st.fov) > .02) { cam.fov = st.fov; cam.updateProjectionMatrix(); }
  if (st.mode == 'play') { me.lean = near(me.lean || 0, -((me.vx || 0) * Math.cos(me.yaw) - (me.vz || 0) * Math.sin(me.yaw)) * .022, dt * 6); cam.rotation.z += me.lean + st.mad * .05 * Math.sin(st.t * .43) + (warn ? .05 * Math.sin(st.t * 3) : 0); }
  // Portraits lean out of their frames.
  for (const p of H.portraits) { p.gr.getWorldPosition(w1); const d = Math.hypot(w1.x - me.x, w1.z - me.z), t = fz ? 1 : st.mode == 'play' || slain ? (1 - sm(d, 3.2, 7.5)) * .8 + (st.evt ? .25 * st.evk : 0) : .12; p.e = near(p.e, t, dt * (fz ? 5 : 2)); const e = p.e; p.h.position.set(.05 * Math.sin(st.t * .8 + w1.z) * e, .3 - .05 * e, .06 + .26 * e); p.f.scale.z = .16 + .30 * e; nq.copy(p.h.quaternion); p.h.lookAt(cam.position.x, w1.y + (cam.position.y - w1.y) * .2, cam.position.z); p.h.quaternion.slerp(nq, 1 - Math.min(1, dt * 4)); p.h.quaternion.slerp(nq.identity(), Math.min(1, dt * (8 - 6 * e))); gaze(p.f, 1); p.f.live(dt); p.f.fx.open.value = near(p.f.fx.open.value, p.f.lim * e * (.45 + .45 * Math.sin(st.t * 1.1 + w1.z)), dt * 4); p.f.fx.grin.value = .9 * e; }
  // Statues turn only while unwatched.
  cam.getWorldDirection(fwd); for (const o of H.statues) { const dx = o.position.x - cam.position.x, dz = o.position.z - cam.position.z, l = Math.hypot(dx, dz) || 1; if ((dx * fwd.x + dz * fwd.z) / l < .35) o.rotation.y = lerpA(o.rotation.y, Math.atan2(-dx, -dz), Math.min(1, dt * 2.5)); }
  // The king leans off his throne to look at you.
  const ek = st.evt?.k == 'king' ? st.evk : 0; st.nk = near(st.nk, ek, dt * 3); const k = st.nk, R0 = H.rest; H.head.position.set(R0.x + .04 * k * Math.sin(st.t * .7), R0.y - .05 * k, R0.z + .12 * k);
  const F = H.km.fx; gaze(H.km, 1); H.km.live(dt); if (X.shadow.visible) gaze(X.fig.mask, 1); F.open.value = near(F.open.value, k > .1 ? .75 + .45 * Math.sin(st.t * 6) : fz ? .15 : .35 + .3 * Math.sin(st.dt * 5), dt * 9); F.grin.value = near(F.grin.value, fz ? 1.25 : .55 + .6 * k, dt * 3); F.sw.value = .5 * st.mad * Math.sin(st.t * .3);
}
// Eyes find the player wherever the head points; past their reach they strain at the corner.
const gz = new T.Vector3(); function gaze(m, k, own = m) { m.worldToLocal(gz.copy(cam.position)); const g = own.fx.gaze.value, a = Math.atan2(gz.x, Math.max(.01, gz.z)), b = Math.atan2(gz.y, Math.hypot(gz.x, gz.z)); g.x = near(g.x, T.MathUtils.clamp(a, -.62, .62) * k, .2); g.y = near(g.y, T.MathUtils.clamp(b, -.32, .32) * k, .2); }
// Faces: jaw, grin and slump per guest. People blink; the lidless cannot.
function face(g, dt, look) {
  const F = g.mask?.fx; if (!F) return; const fz = st.phase == 'freeze' && st.mode == 'play' || st.black, m = st.mob, w = st.t * 1.3 + g.t * 4; let o = .03 + .10 * Math.max(0, Math.sin(w * .6)), q = .5 * st.mad * Math.sin(w * .2), s = .12;
  gaze(g.mask, 1); g.fc.shut = 0; const sp = st.talk == g || st.speak == g; g.fc.say = near(g.fc.say, sp ? 1 : 0, dt * 9);
  if (sp) { o = .04; s = .15; } else if (fz) { o = .1 + st.creep * 1.5; s = .4 + st.creep; q = st.creep * Math.sin(g.t * 5); } else if (m) { o = m.g == g ? 1.5 : m.t > m.E.stop ? .05 : .55 + .4 * Math.sin(st.t * 6 + g.t); s = m.g == g ? -.6 : 1.15; q = 0; } else if (st.evt) { const L = st.evt.k == 'laugh'; o = near(o, L ? .75 + .45 * Math.sin(st.t * 9 + g.t) : .25, st.evk); s = near(s, 1.25, st.evk); } else if (look != null) { g.sm = Math.min(1.2, (g.sm || 0) + dt * .28); s = g.sm; o = .05 + .12 * g.sm; } else g.sm = 0;
  F.open.value = near(F.open.value, o * g.mask.lim, dt * 7); F.sw.value = near(F.sw.value, q, dt * 2); F.grin.value = near(F.grin.value, s, dt * 3);
}
function stalker(g, dt) { // walks closer while unwatched, stands still under your eyes
  const fz = st.phase == 'freeze' && st.mode == 'play', T0 = DARK - st.left, o = g.o, c = g.c ??= { x: o.position.x, z: o.position.z, h: 0, v: 0, t: 0 }; if (st.mode == 'title') g.c = null;
  if (fz && !st.hunt && !st.hunted && g == G.find(q => q.beast) && st.dead == 2 && T0 > 4.4 && T0 < 5.75) { const e = T.MathUtils.smootherstep(T0, 4.75, 5.15), a = me.yaw, D = 1.75 - .5 * e; o.position.set(me.x - Math.sin(a) * D, Math.max(-.72, ground(me.x, me.z)), me.z - Math.cos(a) * D); o.rotation.set(0, a, 0, 'YXZ'); c.x = o.position.x; c.z = o.position.z; c.h = a; g.pose('reach', st.t, 0, dt); g.mask.fx.open.value = 1.7 * e; g.mask.fx.grin.value = 1.2 * e; gaze(g.mask, 1); return; }
  cam.getWorldDirection(fwd); const dx = me.x - c.x, dz = me.z - c.z, d = Math.hypot(dx, dz), seen = -(dx * fwd.x + dz * fwd.z) / (d || 1) > .55, slain = st.mode == 'slain' || st.mode == 'mob', stop = slain ? 3.6 : 2.7;
  c.v = near(c.v, seen && !slain || d < stop || fz || st.mode != 'play' && !slain ? 0 : 1.7, dt * (seen ? 9 : 2.5)); c.h = lerpA(c.h, Math.atan2(dx, dz), Math.min(1, dt * 2)); c.x += Math.sin(c.h) * c.v * dt; c.z += Math.cos(c.h) * c.v * dt; c.t += dt * c.v * .55;
  for (const [a, b, r] of columns) { const x = c.x - a, z = c.z - b, l = Math.hypot(x, z) || 1; if (l < r + .7) { c.x = a + x / l * (r + .7); c.z = b + z / l * (r + .7); } } for (const [a, b, w, h] of tables) { const x = c.x - a, z = c.z - b, ox = w + .5 - Math.abs(x), oz = h + .5 - Math.abs(z); if (ox > 0 && oz > 0) ox < oz ? c.x += Math.sign(x) * ox : c.z += Math.sign(z) * oz; }
  c.x = T.MathUtils.clamp(c.x, -HX + 1, HX - 1); c.z = T.MathUtils.clamp(c.z, -HZ + 5, HZ - 1.5); o.position.set(c.x, ground(c.x, c.z), c.z); o.rotation.set(0, c.h, 0, 'YXZ'); g.pose('stalk', st.t, 0, dt); face(g, dt, 0);
}
const v = new T.Vector3(), v2 = new T.Vector3(); let hx = 0, hy = 0;
const lerpA = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
// Turn at a human rate; walk, hurry or run to a place without sliding, passing through columns or through each other.
const veer = (a, b, dt, max = 3) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + T.MathUtils.clamp(d * dt * 6, -max * dt, max * dt); };
function go(g, x, z, spd, face, dt) {
  const p = g.o.position, R = g.o.rotation; let dx = x - p.x, dz = z - p.z; const d = Math.hypot(dx, dz); R.x = R.z = 0;
  if (d > .07) { const far = d > .5, w = far ? Math.atan2(dx, dz) : face, al = far ? Math.max(.1, Math.cos(w - R.y)) : 1; g.vg = near(g.vg || 0, Math.min(spd, d * 2.4 + .12) * al, dt * 5); const q = Math.min(d, g.vg * dt) / d; p.x += dx * q; p.z += dz * q; R.y = veer(R.y, w, dt, 2.8 + spd); } else { g.vg = 0; R.y = veer(R.y, face, dt); }
  for (const o of G) if (o != g && !o.dead && o.o.visible) { dx = p.x - o.o.position.x; dz = p.z - o.o.position.z; const l = Math.hypot(dx, dz), gap = o == g.mate ? .46 : .55; if (l < gap && l > .01) { const q = (gap - l) / l * Math.min(1, dt * 5); p.x += dx * q; p.z += dz * q; } }
  for (const [a, b, r] of columns) { dx = p.x - a; dz = p.z - b; const l = Math.hypot(dx, dz) || 1; if (l < r + .35) { p.x = a + dx / l * (r + .35); p.z = b + dz / l * (r + .35); } }
  p.y = near(p.y, Math.max(-.72, ground(p.x, p.z)), dt * 7); return d < .2;
}
function tickWorld(dt, first) {
  const t = st.dt, fz = st.phase == 'freeze';
  for (const g of G) {
    if (g.dead) { g.fc.shut = near(g.fc.shut, g.dt > 1.5 ? .35 + .5 * (g.i % 3 == 0) : 0, dt); gaze(g.prop || g.mask, 1, g.mask); continue; } const p = g.o.position, R = g.o.rotation; g.gore.value += (Math.min(.62, st.dead * .085) - g.gore.value) * Math.min(1, dt * .5);
    if (first) { const [x, y, z, a] = g.f(t, st.tr); p.set(x, y, z); R.set(0, a, 0, 'YXZ'); g.att = 1; g.hold = g.mate ? 1 : 0; g.vg = 0; g.aside = null; g.ft = null; g.ahead = d => g.f(st.dt + d, st.tr + d * st.tv); }
    if (st.ball?.(g, dt)) { face(g, dt, 0); continue; }
    if (g.beast) { stalker(g, dt); continue; }
    const toMe = Math.atan2(me.x - p.x, me.z - p.z), mm = st.mob, mo = mm && mm.L.find(o => o.g == g), E = st.evt, ek = st.evk, near2 = Math.hypot(me.x - p.x, me.z - p.z), lookAt = (x, z) => { const l = Math.atan2(x - p.x, z - p.z) - R.y; return Math.atan2(Math.sin(l), Math.cos(l)); };
    if (mm && mm.g == g) { if (mm.from && mm.t < .45) p.copy(mm.from); else { p.set(mm.x, mm.y, mm.z); R.set(0, mm.r, 0); } g.att = 0; if (g.cup) g.cup.visible = false; g.gore.value = Math.min(1, g.gore.value + (g.jolt || 0) * dt * .5); g.pose(mm.t > EX.stab - .4 ? 'torn' : 'plead', st.t, null, dt); face(g, dt); continue; }
    if (mo) { const k = mobGuest(mm, mo, dt); if (k) { if (g.cup) g.cup.visible = false; g.pose(k, st.t, mm.t > mm.E.stop + .5 ? lookAt(cam.position.x, cam.position.z) : null, dt); face(g, dt); continue; } }
    // Where should they be, and doing what? `to` pulls them out of the dance: x, z, facing, speed.
    let kd = g.kind, to = null; const idle = g.lord ? (g.cup ? g.kind : 'idle') : 'x', q = st.talk, still = fc => [p.x, p.z, fc, 1];
    if (q == g) { to = still(toMe); kd = idle; }
    else if (g.mate && q == g.mate) { const m = g.mate.o.position; if (!g.aside) { const a = Math.atan2(m.x - me.x, m.z - me.z), sd = Math.sign((p.x - m.x) * Math.cos(a) - (p.z - m.z) * Math.sin(a)) || 1; g.aside = [m.x + Math.cos(a) * sd * 1.15 + Math.sin(a) * .3, m.z - Math.sin(a) * sd * 1.15 + Math.cos(a) * .3]; } to = [...g.aside, Math.atan2(m.x - p.x, m.z - p.z), 1.6]; kd = idle; }
    else if (st.phase == 'freeze') { if (st.creep && g != st.victim && g != st.killer) { const D = 1.45 + (g.i % 4) * .34; let A = Math.atan2(p.x - me.x, p.z - me.z); if (X.shadow.visible) { const sA = Math.atan2(X.shadow.position.x - me.x, X.shadow.position.z - me.z), o = Math.atan2(Math.sin(A - sA), Math.cos(A - sA)); if (Math.abs(o) < .5) A = sA + (o < 0 ? -.5 : .5); } to = near2 < D ? still(toMe) : [me.x + Math.sin(A) * D, me.z + Math.cos(A) * D, toMe, 1.5 + st.creep]; kd = 'reach'; } else if (g.att < 1) { to = still(toMe); kd = 'reach'; } }
    else if (st.push) { to = [(g.i % 2 ? 1 : -1) * (.35 + .55 * (g.i % 4 > 1)), SET.shut.z - .75 - .5 * (g.i % 5), 0, 1.25 + .1 * (g.i % 3)]; kd = 'reach'; }
    else if (st.exit) { const s = g.i % 2 ? 1 : -1; to = p.z > 18.6 ? [s * .5, HZ + 2, 0, 1.15] : [s * (.55 + .2 * (g.i % 3)), 19, 0, 1.0 + .12 * (g.i % 4)]; }
    else if (st.brink) { to = still(Math.atan2(cam.position.x - p.x, cam.position.z - p.z)); kd = g.lord ? 'idle' : 'x'; }
    else if (st.stare) { const D = 2.7 + (g.i % 4) * .55; to = [me.x - Math.sin(toMe) * D, me.z - Math.cos(toMe) * D, toMe, 1.5]; kd = near2 > D + .4 ? 'stalk' : idle; }
    else if (E && ek > .25) {
      if (E.k == 'gather') { const D = 2.2 + (g.i % 4) * .6; if (p.y > -.1) { to = near2 < D ? still(toMe) : [me.x - Math.sin(toMe) * D, me.z - Math.cos(toMe) * D, toMe, 1.15 + (g.i % 3) * .12]; kd = 'stalk'; } }
      else if (E.k == 'king') { to = still(Math.atan2(-p.x, -HZ + 3 - p.z)); kd = 'bow'; }
      else { to = still(toMe); kd = E.k == 'laugh' ? 'roar' : 'unison'; }
    } else if (g.mate?.dead) { const m = g.mate.spot; to = still(Math.atan2(m.x - p.x, m.z - p.z)); kd = idle; }
    if (g.mate && q != g.mate) g.aside = null;
    if (to) { g.att = 0; go(g, to[0], to[1], to[3], to[2], dt); }
    else { const [x, y, z, a] = g.f(t, st.tr); // walk home, then fall back into step
      if (g.att < 1) { const d = Math.hypot(x - p.x, z - p.z); if (g.att > 0 || d < .5) { g.att = Math.min(1, g.att + dt / .8); const k = Math.min(1, dt * 5 / (1.02 - g.att)); p.x += (x - p.x) * k; p.z += (z - p.z) * k; p.y = near(p.y, y, k); R.y = lerpA(R.y, a, k); } else { go(g, x, z, d > 4 ? 2.1 : 1.6, a, dt); kd = idle; } }
      if (g.att >= 1) { p.set(x, y, z); R.set(0, a, 0, 'YXZ'); } }
    g.sh.visible = p.y >= 0; if (g.mate) g.hold = first ? 1 : near(g.hold, !to && g.att >= 1 && g.mate.att >= 1 && !g.mate.dead ? 1 : 0, dt * 4); if (kd == 'waltz' && g.att < .4) kd = idle; if (g.cup) g.cup.visible = kd == 'toast' || kd == 'laugh';
    let look = null; const gz = st.film && st.gaze?.(g); g.far = gz ? 1 : 0; if (gz) look = lookAt(gz[0], gz[1]); else if (st.phase == 'freeze' || q == g || st.stare || st.brink || near2 < 4.5 && st.mode == 'play') look = lookAt(me.x, me.z); if (E && ek > .3 && q != g) look = E.k == 'king' && E.t < 4.2 ? null : lookAt(me.x, me.z);
    g.pose(kd, kd == 'waltz' ? t : st.t, look, first ? 1 : dt); face(g, dt, look);
  }
  X.update(dt, me); 
  if (first || (nf & 1)) r.shadowMap.needsUpdate = true;
}
// What the metal, blood and eyes reflect: the hall itself, photographed once without its guests.
function probe() { const all = [...G, G.you], v0 = all.map(g => g.o.visible); all.forEach(g => g.o.visible = false); HD.L.visible = HD.R.visible = HD.pv.visible = false; flecks.visible = false; S.environment = null; const t = new T.WebGLCubeRenderTarget(256, { type: T.HalfFloatType }), c = new T.CubeCamera(.1, 80, t); c.position.set(0, 2.4, 6.4); S.add(c); r.shadowMap.needsUpdate = true; c.update(r, S); S.remove(c); const pm = new T.PMREMGenerator(r); S.environment = pm.fromCubemap(t.texture).texture; pm.dispose(); t.dispose(); all.forEach((g, i) => g.o.visible = v0[i]); flecks.visible = true; }
const red = new T.Color('#e01a20'), amber = new T.Color('#ff9c58');
let last = performance.now(), slow = 0, nf = 0, lost = 0;
// Put away, a phone may also take the graphics from the page. When they come back everything drawn once must be drawn again.
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = setTimeout(() => say('화면이 끊겼습니다. 새로고침해 주세요.', 0), 6000); });
cv.addEventListener('webglcontextrestored', () => { clearTimeout(lost); lost = 0; if (READY) probe(); r.shadowMap.needsUpdate = true; });
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now; if (document.hidden || lost) return; if (UI.paused() && st.mode != 'title') { if (redraw && redraw--) P.render(S, cam, LAMP); return; }
  if (++nf > 40 && raw < .5) { slow += (raw - slow) * .04; if (nf % 90 == 0 && !OPT.q) { if (slow > (q > .56 ? .0225 : .030) && q > .38) { top = q - .03; q = Math.max(.38, q - .1); size(); slow = .018; nf = 1; } else if (slow < .0178 && q + .08 <= top && st.phase == 'dance' && !st.film) { q += .08; size(); } } }
  step(dt);
}
function step(dt) {
  st.t += dt; U.uT.value = st.t; const fz = st.phase == 'freeze' || st.black; st.ts += ((fz || st.halt ? 0 : st.book || st.doc ? 0 : st.mob ? .06 : 1) - st.ts) * (1 - Math.exp(-dt * 4)); st.dt += dt * st.ts; { const b = st.phase == 'dance' && !st.mob ? music.pos() : null; if (b != null) { const e = ((b - st.dt / BEAT) % 3 + 4.5) % 3 - 1.5; st.dt += T.MathUtils.clamp(e * .8, -.12, .12) * dt; } } st.tv += (.070 * st.ts * (st.talk ? .1 : st.evt && st.evk > .25 ? 0 : 1) - st.tv) * Math.min(1, dt * 3); st.tr += st.tv * dt;
  if (st.mode == 'play' && !st.talk && !st.book && !st.doc) { move(dt); if (!st.fight || st.hunt) rules(dt); } if (st.card && !st.doc) { const c = st.card; st.card = Math.max(0, c - dt); if (c > 1.9 && st.card <= 1.9 && st.cardSay) { if (st.mode == 'play') say(st.cardSay, 8500); st.cardSay = ''; } if (st.card < 1.3) $('card').classList.add('off'); }
  if (st.mode == 'mob') mobRules(dt); if (st.mode == 'slain') slainRules(dt);
  st.gore = Math.max(0, st.gore - dt * .16); st.blood += (Math.min(1, st.dead / 7) - st.blood) * Math.min(1, dt * .35); U.uBlood.value = st.blood; P.u.gore.value = Math.min(1, st.gore);
  tickWorld(dt);
  for (let i = 0; i < NF; i++) { if (fz) break; fpos[i * 3 + 1] -= dt * (.12 + (i % 7) * .05); fpos[i * 3] += Math.sin(st.t + i) * dt * .12; if (fpos[i * 3 + 1] < 0 || Math.hypot(fpos[i * 3] - cam.position.x, fpos[i * 3 + 1] - cam.position.y, fpos[i * 3 + 2] - cam.position.z) < 1.4) { fpos[i * 3] = rr(-HX, HX); fpos[i * 3 + 1] = rr(5, 10); fpos[i * 3 + 2] = rr(-HZ, HZ); } } fg.attributes.position.needsUpdate = true;
  for (const s of shards) { s.o.rotation.y = Math.atan2(cam.position.x - s.o.position.x, cam.position.z - s.o.position.z) + .25 * Math.sin(st.t * .9 + s.i); s.o.rotation.z = .12 * Math.sin(st.t * .63 + s.i * 2); }
  // The king: laughs through the dance, stares when it stops.
  st.dark += ((st.phase == 'freeze' && st.mode == 'play' || st.black ? 1 : 0) - st.dark) * (1 - Math.exp(-dt * 12)); P.u.dark.value = st.dark * .87 * (1 - Math.min(1, st.flash * 1.3));
  const open = st.phase != 'dance' || st.mode == 'over' ? 1 : 0; H.head.getWorldPosition(v); v2.set(cam.position.x - v.x, cam.position.y - v.y, cam.position.z - v.z); const ay = Math.atan2(v2.x, v2.z), ax = -Math.atan2(v2.y, Math.hypot(v2.x, v2.z)), k = 1 - Math.exp(-dt * 7);
  hy += ((open ? T.MathUtils.clamp(ay, -1.1, 1.1) : .35 * Math.sin(st.dt * .8)) - hy) * k; hx += ((open ? T.MathUtils.clamp(ax, -.2, .6) : -.22 + .09 * Math.sin(st.dt * 5)) - hx) * k; H.head.rotation.set(hx, hy, open ? 0 : .12 * Math.sin(st.dt * 1.1));
  H.rays.rotation.z = .06 * Math.sin(st.dt * .5);
  if (st.mode == 'title') tableau(dt);
  else if (!/over|choose|leave|film|recall/.test(st.mode) || st.mode == 'recall' && SET.recall.me) { const am = Math.min(1, me.sp / 3), bo = Math.abs(Math.sin(me.bob)) * .030 * am, sd = Math.cos(me.bob) * .010 * am; cam.position.set(me.x + Math.cos(me.yaw) * sd, me.y + 1.645 + bo, me.z - Math.sin(me.yaw) * sd); cam.rotation.set(me.pitch, me.yaw, 0, 'YXZ'); }
  if (st.mob) st.mob.you ? st.mode == 'slain' && slainCam(dt) : mobCam(dt);
  if (st.mode == 'end') { st.mob.t += dt; st.end += dt; if (st.end > 3.4) reckon(); } else if (st.brink > 0) atDoor(dt);
  if (st.mode == 'recall' && SET.recall.update(dt)) { st.mode = 'play'; $('hud').classList.remove('cine'); prompt(''); say('이제 안다. 나는 손님이 아니라 증인으로 불려 왔다.', 6500); }
  if (st.film && st.film.update(dt)) rolled(); if (st.cap) speak(dt);
  if (st.open) { st.open = Math.max(0, st.open - dt * .7); P.u.lid.value = T.MathUtils.smoothstep(st.open, 0, 1); }
  if (st.mode == 'play') UI.hud(dt, st, G, me, FULL); director(dt); if (st.mode == 'slain') P.u.lid.value = st.melt * 1.05; mood(dt); lamps(dt); H.skulls.update(cam); P.render(S, cam, LAMP);
}
// The first picture: he stands in the nave with the dance going on behind him, and looks at whoever is looking.
function tableau(dt) {
  const t = st.t, tall = cam.aspect < 1, sh = X.shadow, z = 11.2, a = Math.sin(t * .11) * .22; sh.visible = true; sh.position.set(0, 0, z); sh.rotation.set(0, .10 * Math.sin(t * .23), 0); X.kn.position.y = 1.74 + .03 * Math.sin(t * .9); X.fig.gore.value = .5;
  const D = tall ? 1.62 + 1.2 * Math.max(0, cam.aspect - .5) : 1.75, x = Math.sin(a) * D, zz = z + Math.cos(a) * D, h = 1.6 + .025 * Math.sin(t * .31); cam.position.set(x, h, zz); cam.rotation.set(tall ? -.19 - .55 * Math.max(0, cam.aspect - .5) : .05, a + (tall ? 0 : Math.atan(.42 * Math.tan(cam.fov * Math.PI / 360) * cam.aspect)), 0, 'YXZ');
  const L = pts[0]; L.position.set(-1.35, 1.25, z + 1.05); L.i0 = near(L.i0, 5.2 + 1.2 * Math.sin(t * 7.3) * Math.sin(t * 3.1), .2); st.tf = D - .12;
}
const smoke = new T.Color().setRGB(.062, .025, .012);
// Fear, focus, shake and fire: everything the lens should feel this frame.
function mood(dt) {
  const u = P.u, o = st.hunt, ch = o?.mode == 'chase', d = o ? Math.hypot(o.x - me.x, o.z - me.z) : 9; st.beat = Math.max(0, (st.beat || 0) - dt * 4); u.fear.value = near(u.fear.value, st.mode != 'play' ? 0 : Math.min(1, .16 * st.wounds + (o ? .25 + .5 * st.sus / 100 + .25 * Math.max(0, 1 - d / 5) : 0) + .22 * st.beat), dt * 6);
  u.rush.value = near(u.rush.value, ch && !st.fight ? Math.min(1, me.sp / 4) * .9 : 0, dt * 4); if (st.mode == 'play' || st.mode == 'mob' || st.mode == 'title') { const g = st.talk, f = st.fight; u.dof.value = near(u.dof.value, g || f || st.doc ? 1 : st.mode == 'title' ? .7 : 0, dt * 5); if (g) { u.foc.value = cam.position.distanceTo(g.head.getWorldPosition(w1)) - .09; const x = w1.x - me.x, z = w1.z - me.z, tv = Math.tan(cam.fov * Math.PI / 360), wide = cam.aspect > 1, a = Math.atan2(-x, -z) - (wide ? Math.atan(.46 * tv * cam.aspect) : 0) - me.yaw; me.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 4.5); me.pitch = near(me.pitch, Math.atan2(w1.y - cam.position.y, Math.hypot(x, z)) - Math.atan((wide ? .06 : .52) * tv), dt * 4.5); } else if (st.doc) u.foc.value = .45; else u.foc.value = st.mode == 'title' ? st.tf ?? 1.5 : .85; }
  st.shake = (st.shake || 0) * Math.exp(-dt * 4.2); const q = (CALM ? .4 : 1) * st.shake * OPT.shake; if (q > .002) { cam.rotation.x += (Math.random() - .5) * .05 * q; cam.rotation.y += (Math.random() - .5) * .05 * q; cam.rotation.z += (Math.random() - .5) * .06 * q; }
  if (!st.film && st.mode != 'title') { const m = st.mob, L = pts[0]; if (m) { L.position.set(m.x, m.y + 4.9, m.z); L.i0 = near(L.i0, m.you ? 25 : 38, dt * 2); } else if (L.i0 != 60) { L.position.set(0, 6.6, 13.8); L.i0 = 60; } }
  if (st.act == 2 && /play|mob/.test(st.mode)) st.fire = Math.min(1, st.fire + dt / 68); SET.fire.set(st.fire); music.fire = /over|title/.test(st.mode) ? 0 : st.fire; u.burn.value = st.burn ?? .75 * st.fire; S.fog.color.set('#0b0c14').lerp(smoke, st.fire); SET.lustre.update(dt, C);
}
const C = { snuff, S, pts, st: () => st, me, G: () => G, K, music, cam, P, say, big, learn, lose, ground, die, get X() { return X; }, get HD() { return HD; }, get SET() { return SET; }, get touch() { return touch; }, book, closeAll, canPause: () => /play|film|recall|mob/.test(st.mode) && !st.talk && !st.book && !st.doc, release() { liftAll(); for (const k in K) K[k] = 0; st.hold = false; document.exitPointerLock?.(); }, title, quality() { const w = OPT.q == 1 ? 1 : OPT.q == 2 ? .48 : null; if (w && w != q) { q = w; size(); } }, sparks: (x, y, z, n) => X.burst(x, y, z, n, 3, 1) };
function begin(S0) {
  reset(S0); G.forEach(g => { if (g.half) g.half.visible = true; }); pts[0].color.copy(amber); if (!S0) tickWorld(0, 1); st.noHand = 0; X.shadow.visible = false; pts[0].position.set(0, 6.6, 13.8); pts[0].i0 = 60; music.start(); if (!S0) { music.decay = 0; UI.store.set('last', [st.c.killer, st.c.motive]); } music.on = true; $('top').classList.add('off'); $('hud').classList.remove('off'); $('big').classList.add('off'); $('bar').firstChild.style.width = 0; document.activeElement?.blur(); shell();
  if (S0) { st.mode = 'play'; FULL = NIGHT[1 + actNo()]; P.u.lid.value = 1; st.open = 1; music.hit('match'); const a = [...ACTS].reverse().find(a => a.at <= st.dead); big(`${a.name} ${a.sub}`, 2600); return; }
  $('hud').classList.add('cine'); showLetter(); roll(opening(C), () => { me.pitch = -.18; say('', 1); const go = () => card(ACTS[0].name, ACTS[0].sub, ACTS[0].say); if (st0) return go(); paper(...TASK); st.after = go; }); if (st0) { st.film.skip(); st.film.k = 99; }
}
function title() { reset(); X.cloak(G[0], 1); tickWorld(0, 1); st.mode = 'title'; st.noHand = 0; $('hud').classList.add('off'); $('top').classList.remove('off'); pts[0].color.copy(amber); G.forEach(g => { if (g.half) g.half.visible = true; }); music.on = false; music.tense = 0; music.fire = 0; $('cont').hidden = !UI.store.get('night'); }
// The whole screen on a phone, kept awake, and a back gesture that pauses instead of leaving.
let lock; async function awake() { try { lock = await navigator.wakeLock?.request('screen'); } catch { lock = null; } }
function shell() { if (touch && OPT.full && !document.fullscreenElement) { try { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch(() => { }); } catch { } } awake(); if (history.state?.k != 'in') { try { history.pushState({ k: 'in' }, ''); } catch { } } }
addEventListener('popstate', () => { if (!st || /title|over/.test(st.mode) || UI.paused()) return; if (st.doc) $('dx').onclick(); else if (st.talk || st.book) closeAll(); else UI.pause(); try { history.pushState({ k: 'in' }, ''); } catch { } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (READY && C.canPause()) UI.pause(); } else if (lock) awake(); });
$('go').onclick = () => { forget(); begin(); }; $('again').onclick = () => { const o = st.over == 'hunted' && kept(); if (!o) forget(); begin(o || undefined); }; $('home').onclick = title; $('cont').onclick = () => { const o = UI.store.get('night'); if (o?.v == 1) begin(o); else begin(); };
const st0 = location.search.includes('skip');

(async () => {
  const load = (k, t) => { $('go').style.setProperty('--k', k * 100 + '%'); $('go').firstElementChild.textContent = t; };
  try {
    const L = new GLTFLoader(), M = {}, N = ['wash', 'seated', 'androm', 'candle', 'bust', 'lantern']; let n = 0; const TL = new T.TextureLoader(), all = N.length + 3, got = k => load((n += k) / all * .8, '촛불을 켜는 중');
    await Promise.all([loadSurf(TL, touch ? 4 : 8), loadPeople(TL).then(o => { setJoints(o.joints, o.palms); got(3); }), ...N.map(async k => { M[k] = (await L.loadAsync('./models/' + k + '.glb')).scene; got(1); })]);
    load(.86, '무덤을 여는 중'); await new Promise(f => setTimeout(f, 30)); H = buildHall(S, M);
    load(.94, '손님을 부르는 중'); await new Promise(f => setTimeout(f, 30)); G = buildGuests(S, M);
    shards = H.relics.map((o, i) => ({ i, o, on: true }));
    X = new Gore(S, [...G, G.you]); SET = { fire: new Fire(S), lustre: new Lustre(H), dawn: new Dawn(S), shut: new Shut(S) }; PR = new Prints(S); for (const g of G) g.land = land; X.fig.land = land;
    HD = new Hands(S, cam, M, touch); HD.give(X.mine); X.dry = (x, z) => ground(x, z) > -.1; if (SET?.dawn) base(SET.dawn.s.material); size(); reset(); X.cloak(G[0], 1); tickWorld(0, 1); lamps(.01); probe(); UI.portraits(r, S, G, pts[0]);
    r.compile(S, cam); READY = true; $('go').disabled = false; $('go').firstElementChild.textContent = '초대에 응한다'; $('cont').hidden = !UI.store.get('night'); UI.init(C); window.GAME = { save, begin, title, UI, cur: curtain, lose, st: () => st, execute, die, act, murder, talk, book, verdict, closeAll, X, me, step, G, H, shards, cam, P, rules, HD, S, pts, sun, LAMP, sky, SET, C, examine, card, part, reckon, startHunt, recall, music }; window.READY = true;
    last = performance.now(); if (!location.search.includes('hold')) requestAnimationFrame(frame); else step(.01);
  } catch (e) { console.error(e); $('go').firstElementChild.textContent = '열지 못했습니다'; $('top').classList.add('err'); document.querySelector('#top .tag').textContent = '이 브라우저에서 3D 화면을 열지 못했습니다. 새로고침하거나 다른 브라우저로 열어 주세요.'; }
})();
