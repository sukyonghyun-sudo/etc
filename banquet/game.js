import * as T from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { U, Painter, canvas, paintMat, rr } from './paint.js';
import { buildHall, HX, HZ, POOL, columns, tables } from './hall.js';
import { buildGuests, HAT, FACE, COAT } from './guests.js';
import { mask } from './masks.js';
import { Music } from './music.js';

self.createImageBitmap = undefined; // makes GLTFLoader decode textures through <img>, which strict page policies allow
const $ = i => document.getElementById(i), touch = matchMedia('(pointer:coarse)').matches, TAU = Math.PI * 2;
const r = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); document.body.prepend(r.domElement);
r.outputColorSpace = T.LinearSRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false;
const S = new T.Scene(); S.background = new T.Color('#12040a'); S.fog = new T.FogExp2('#3a0a12', .012);
const cam = new T.PerspectiveCamera(70, 1, .08, 90), P = new Painter(r), music = new Music();
let q = touch ? .8 : 1; const size = () => { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio, touch ? 1.6 : 1.25) * q; r.setPixelRatio(d); r.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 82 : 68; cam.updateProjectionMatrix(); P.size(w * d | 0, h * d | 0); }; addEventListener('resize', size); size();

S.add(new T.HemisphereLight('#ffd9a8', '#1f5a70', .85));
const sun = new T.SpotLight('#ffd9a0', 720, 60, 1.0, .8, 1.6); sun.position.set(5, 24, 13); sun.target.position.set(-1, 0, -2); sun.castShadow = true; sun.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048); sun.shadow.camera.near = 8; sun.shadow.camera.far = 50; sun.shadow.bias = -.0008; sun.shadow.normalBias = .04; S.add(sun, sun.target);
const pts = [['#1fd8c0', 26, 0, 1.2, 1.5, 11], ['#ffa860', 52, 0, 5.4, -12, 14], ['#ff7a2a', 34, -9, 4.2, 6, 12], ['#ff7a2a', 34, 9, 4.2, 0, 12]].map(l => { const p = new T.PointLight(l[0], l[1], l[5], 1.5); p.position.set(l[2], l[3], l[4]); p.i0 = l[1]; S.add(p); return p; });

// Paint flecks drifting through the air.
const NF = 700, fg = new T.BufferGeometry(), fpos = new Float32Array(NF * 3), fcol = new Float32Array(NF * 3); for (let i = 0; i < NF; i++) { fpos.set([rr(-HX, HX), rr(0, 10), rr(-HZ, HZ)], i * 3); const c = new T.Color(['#fff2d8', '#ffb01e', '#ff5a2a', '#58e0cc', '#f7a0c0'][i % 5]); fcol.set([c.r * 1.6, c.g * 1.6, c.b * 1.6], i * 3); }
fg.setAttribute('position', new T.BufferAttribute(fpos, 3)); fg.setAttribute('color', new T.BufferAttribute(fcol, 3)); const flecks = new T.Points(fg, new T.PointsMaterial({ size: .05, vertexColors: true, alphaTest: .5, map: new T.CanvasTexture(canvas(32, 32, c => { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(16, 16, 14, 9, .6, 0, 7); c.fill(); })) })); flecks.frustumCulled = false; S.add(flecks);

let H, G, shards = [], st, READY = false;
const me = { x: 0, z: 17.5, y: 0, yaw: 0, pitch: 0, sp: 0 };
function reset() {
  st = { mode: 'title', got: 0, sus: 0, phase: 'dance', left: 17, t: 0, dt: 0, decay: 0, melt: 0, gone: 0, end: 0, dead: 0, wrong: 0, dark: 0, near: null }; $('note').textContent = $('dead').textContent = ''; if (G) newCase();
  Object.assign(me, { x: 0, z: 18.2, yaw: 0, pitch: .06, sp: 0 }); shards.forEach(s => { s.on = true; s.y = 2.45; s.o.visible = true; }); $('got').innerHTML = '<svg viewBox="0 0 32 38"><path d="M3 6Q16-1 29 6 31 26 16 36 1 26 3 6Z"/><path d="M8 14q4-4 6 1-4 2-6-1ZM24 14q-4-4-6 1 4 2 6-1ZM9 24q7 6 14 0" stroke-width="1.3"/></svg>'.repeat(5);
  P.u.gone.value = 0; P.u.melt.value = 0; $('act').classList.add('off');
}
let bigT, sayT; const big = (s, ms = 1800) => { $('big').textContent = s; $('big').classList.remove('off'); clearTimeout(bigT); if (ms) bigT = setTimeout(() => $('big').classList.add('off'), ms); };
const say = (s, ms = 6500) => { $('say').textContent = s; $('say').classList.remove('off'); clearTimeout(sayT); if (ms) sayT = setTimeout(() => $('say').classList.add('off'), ms); };

// Input
const K = {}; addEventListener('keydown', e => { K[e.code] = 1; if (e.code == 'KeyE') act(); if (/Arrow|Space/.test(e.code) && st?.mode == 'play') e.preventDefault(); }); addEventListener('keyup', e => K[e.code] = 0); addEventListener('blur', () => { for (const k in K) K[k] = 0; });
const cv = r.domElement, mv = { x: 0, y: 0 }, ptr = {}; const turn = (dx, dy, k) => { me.yaw -= dx * k; me.pitch = T.MathUtils.clamp(me.pitch - dy * k, -1.1, 1.25); };
cv.addEventListener('pointerdown', e => { if (st.mode != 'play') return; if (e.pointerType == 'mouse') { try { cv.requestPointerLock()?.catch?.(() => { }); } catch { } } const L = e.pointerType != 'mouse' && e.clientX < innerWidth * .45; ptr[e.pointerId] = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, L }; try { cv.setPointerCapture(e.pointerId); } catch { } if (L) { $('stick').style.cssText = `display:block;left:${e.clientX}px;top:${e.clientY}px`; } });
cv.addEventListener('pointermove', e => { if (document.pointerLockElement == cv) return turn(e.movementX, e.movementY, .0022); const p = ptr[e.pointerId]; if (!p) return; if (p.L) { let x = (e.clientX - p.sx) / 50, y = (e.clientY - p.sy) / 50, n = Math.max(1, Math.hypot(x, y)); mv.x = x / n; mv.y = y / n; $('stick').firstChild.style.transform = `translate(${mv.x * 40}px,${mv.y * 40}px)`; } else turn(e.clientX - p.x, e.clientY - p.y, e.pointerType == 'mouse' ? .0035 : .006); p.x = e.clientX; p.y = e.clientY; });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (ptr[e.pointerId]?.L) { mv.x = mv.y = 0; $('stick').style.display = 'none'; $('stick').firstChild.style.transform = ''; } delete ptr[e.pointerId]; });

const ground = (x, z) => { const d = Math.min(POOL.x - Math.abs(x), z - POOL.z0, POOL.z1 - z); if (d > 0) return -Math.min(.78, d * 1.1); let y = 0; for (let i = 0; i < 4; i++) if (Math.abs(x) < 6.5 - i * .45 && z < -HZ + 6.6 - i * .75) y = .25 * (i + 1); return y; };
function move(dt) {
  let x = mv.x + ((K.KeyD || K.ArrowRight) ? 1 : 0) - ((K.KeyA || K.ArrowLeft) ? 1 : 0), z = mv.y + ((K.KeyS || K.ArrowDown) ? 1 : 0) - ((K.KeyW || K.ArrowUp) ? 1 : 0); const n = Math.hypot(x, z); if (n > 1) { x /= n; z /= n; }
  const sp = (me.y < -.3 ? 2.1 : K.ShiftLeft || touch ? 4.6 : 3.1), s = Math.sin(me.yaw), c = Math.cos(me.yaw), tx = (x * c + z * s) * sp, tz = (z * c - x * s) * sp, k = 1 - Math.exp(-dt * 14);
  me.vx = (me.vx || 0) + (tx - (me.vx || 0)) * k; me.vz = (me.vz || 0) + (tz - (me.vz || 0)) * k; me.x += me.vx * dt; me.z += me.vz * dt; me.sp = Math.hypot(me.vx, me.vz); me.want = n > .15;
  const circ = (a, b, q) => { const dx = me.x - a, dz = me.z - b, d = Math.hypot(dx, dz); if (d < q && d > .001) { me.x = a + dx / d * q; me.z = b + dz / d * q; } };
  for (const [a, b, q] of columns) circ(a, b, q + .3); circ(0, -HZ + 2.6, 2.5); for (const g of G) if (!g.fly && !g.dead) circ(g.o.position.x, g.o.position.z, .62);
  for (const [a, b, w, h] of tables) { const dx = me.x - a, dz = me.z - b, ox = w + .3 - Math.abs(dx), oz = h + .3 - Math.abs(dz); if (ox > 0 && oz > 0) ox < oz ? me.x += Math.sign(dx) * ox : me.z += Math.sign(dz) * oz; }
  me.x = T.MathUtils.clamp(me.x, -HX + .7, HX - .7); me.z = T.MathUtils.clamp(me.z, -HZ + 1.2, HZ - .9); me.y += (ground(me.x, me.z) - me.y) * (1 - Math.exp(-dt * 9)); me.bob = (me.bob || 0) + me.sp * dt * 2.2;
}
const MAXD = 7, DARK = 4.2;
const suspects = () => G.filter(g => g.lord && !g.fly && !g.dead);
function newCase() {
  G.forEach(g => { g.dead = false; g.fall = 0; g.blood.visible = g.knife.visible = false; if (g.mask) g.mask.visible = true; });
  const L = suspects(), k = st.killer = L[Math.floor(Math.random() * L.length)], [h, f, c] = k.id;
  const lines = [[`범인은 ${k.kind == 'waltz' ? '지금도 누군가와 춤추고 있어' : '춤추지 않고 혼자 있어'}`, k.kind == 'waltz' ? '춤추는 자' : '춤추지 않는 자'], [`비명이 날 때 ${FACE[f]} 가면이 웃고 있었어`, `${FACE[f]} 가면`], [`어둠 속에서 ${HAT[h]}의 그림자를 봤어`, HAT[h]], [`칼을 닦던 소매는 ${COAT[c]} 외투였어`, `${COAT[c]} 외투`]];
  for (let i = 3; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [lines[i], lines[j]] = [lines[j], lines[i]]; }
  lines.splice(2, 0, ['왕은 전부 알고 있어. 이 무도회는 왕이 주문한 구경거리거든', '왕이 꾸민 무도회']); st.clues = lines;
}
function die(g) {
  g.dead = true; g.fall = .001; const p = g.o.position; g.spot = [p.x, p.y < -.1 ? -.3 : p.y, p.z, g.o.rotation.y, Math.random() < .5 ? 1 : -1]; g.sh.visible = false; st.dead++; $('dead').textContent = `희생자 ${st.dead}명`;
  for (const s of shards) if (s.g == g) s.y = 1.5;
}
function murder() { // the killer prefers someone the player can stumble over
  const c = G.filter(g => !g.dead && !g.fly && g != st.killer && g.o.position.y > -.1); if (!c.length) return;
  const d = g => Math.abs(Math.hypot(g.o.position.x - me.x, g.o.position.z - me.z) - 5) + Math.random() * 6; c.sort((a, b) => d(a) - d(b)); die(c[0]); music.hit('kill');
}
function lose(t) { st.mode = 'caught'; st.end = 0; music.on = false; music.hit('stop'); big(t, 0); $('say').classList.add('off'); $('act').classList.add('off'); document.exitPointerLock?.(); }
function act() {
  const g = st.near; if (st.mode != 'play' || !g || st.phase == 'freeze') return; $('act').classList.add('off'); $('big').classList.add('off');
  if (g == st.killer) { st.mode = 'end'; st.end = 0; st.phase = 'dance'; music.on = false; music.hit('stop'); document.exitPointerLock?.(); say('가면이 떨어졌다. 그 아래에는 얼굴이 없었다.', 0); return; }
  die(g); music.hit('kill'); st.wrong++; st.near = null;
  if (st.wrong > 1) lose('또 무고한 사람이었다'); else { big('범인이 아니다', 2600); say('손님들이 그를 찔렀다. 한 번 더 틀리면 다음은 당신이다.', 6000); }
}
$('act').onclick = act;

function rules(dt) {
  st.left -= dt; st.decay += (st.dead * .045 - st.decay) * Math.min(1, dt * .8);
  if (st.phase == 'dance' && st.left <= 0) { st.phase = 'warn'; st.left = 1.5; music.hit('warn'); big('음악이 멈춘다', 1400); }
  else if (st.phase == 'warn' && st.left <= 0) { st.phase = 'freeze'; st.left = DARK; st.done = false; music.on = false; music.hit('stop'); big('움직이지 마', 1700); }
  else if (st.phase == 'freeze') {
    if (me.want && me.sp > .4 && st.left < DARK - .4) st.sus += dt * (26 + me.sp * 9);
    if (!st.done && st.left < DARK - 1.7) { st.done = true; murder(); }
    if (st.left <= 0) { if (st.dead >= MAXD) return lose('이제 당신 차례다'); st.phase = 'dance'; st.left = rr(20, 25); music.on = true; music.decay = Math.min(1, st.dead * .13); big(st.dead == 1 ? '살인이다' : `${st.dead}번째 시체`, 2200); if (st.dead == MAXD - 1) say('다음에 음악이 멈추면 끝이다. 지금 지목해야 한다.', 7000); }
  }
  if (st.phase == 'dance') st.sus = Math.max(0, st.sus - dt * 1.2);
  if (st.sus >= 100) return lose('살인자가 당신을 찾았다');
  for (const s of shards) if (s.on && Math.hypot(me.x - s.o.position.x, me.z - s.o.position.z) < 1.35) { s.on = false; s.o.visible = false; $('got').children[st.got].classList.add('y'); const [l, n] = st.clues[st.got++]; music.hit('get'); say(`“${l}.”`); const li = document.createElement('li'); li.textContent = n; $('note').append(li); if (st.got == 5) setTimeout(() => st.mode == 'play' && say('증언을 모두 모았다. 범인을 찾아 지목하라.', 7000), 5200); }
  let n = null, nd = 2.1; for (const g of suspects()) { const d = Math.hypot(me.x - g.o.position.x, me.z - g.o.position.z); if (d < nd) { nd = d; n = g; } } st.near = n; $('act').classList.toggle('off', !n || st.phase == 'freeze'); $('bar').firstChild.style.width = Math.min(100, st.sus) + '%';
}
function finish(title, story, btn) { document.exitPointerLock?.(); $('top').querySelector('h1').textContent = title; $('story').textContent = story; $('go').textContent = btn; $('help').hidden = true; $('top').classList.remove('off'); $('hud').classList.add('off'); st.mode = 'over'; music.on = false; }

const v = new T.Vector3(), v2 = new T.Vector3(); let boil = -1, hx = 0, hy = 0;
function tickWorld(first) { // everything painted moves on twos, twelve frames a second
  const t = st.dt, fz = st.phase == 'freeze' || st.mode == 'caught';
  for (const g of G) { if (g.dead) { const s = g.spot, k = g.fall = Math.min(1, g.fall + .11), e = k * k; g.o.position.set(s[0], s[1] + .16 * e, s[2]); g.o.rotation.set(-1.5 * e, s[3], .1 * s[4], 'YXZ'); g.blood.visible = k >= 1; g.knife.visible = true; if (k >= 1) { g.grow = Math.min(1, (g.grow || 0) + .02); } else g.grow = 0; g.blood.scale.setScalar(.25 + 1.0 * Math.sqrt(g.grow)); g.blood.position.set(s[0] - Math.sin(s[3]) * .9, s[1] + .035 + g.i * .001, s[2] - Math.cos(s[3]) * .9); continue; }
    if (!fz || first) { const [x, y, z, a, tilt] = g.f(t); g.o.position.set(x, y, z); g.o.rotation.set(tilt || 0, a, 0, 'YXZ'); g.sh.visible = y >= 0 && !g.fly; }
    let look = null; if (fz) { look = Math.atan2(me.x - g.o.position.x, me.z - g.o.position.z) - g.o.rotation.y; look = Math.atan2(Math.sin(look), Math.cos(look)); look = T.MathUtils.clamp(look, -1.9, 1.9); } g.pose(g.kind, t, look); }
  for (const s of shards) if (s.g) s.o.position.set(s.g.o.position.x, 0, s.g.o.position.z), s.o.position.y = s.y + (s.g.o.position.y);
  for (const f of H.fs) f.scale.set(f.scale.x, f.scale.x * rr(1.5, 2.3), 1); pts.forEach((p, i) => p.intensity = p.i0 * (i ? rr(.85, 1.1) : 1));
  r.shadowMap.needsUpdate = true;
}
let last = performance.now(), slow = 0, nf = 0;
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now; if (document.hidden) return;
  if (++nf > 40 && raw < .5) { slow += (raw - slow) * .04; if (nf % 90 == 0) { if (slow > .030 && q > .5) { q -= .12; size(); } else if (slow < .0145 && q < 1 && !touch) { q += .06; size(); } } }
  step(dt);
}
function step(dt) {
  st.t += dt; U.uT.value = st.t; const fz = st.phase == 'freeze' || st.mode == 'caught'; if (!fz) st.dt += dt;
  if (st.mode == 'play') { move(dt); rules(dt); }
  const f = Math.floor(st.t * 12); if (f != boil) { boil = f; const k = (f >> 1) % 4; U.uBoil.value.set([0, .013, -.009, .006][k], [0, -.008, .011, .015][k]); P.u.fr.value = (f >> 1) % 5; tickWorld(); }
  for (let i = 0; i < NF; i++) { if (fz) break; fpos[i * 3 + 1] -= dt * (.12 + (i % 7) * .05); fpos[i * 3] += Math.sin(st.t + i) * dt * .12; if (fpos[i * 3 + 1] < 0 || Math.hypot(fpos[i * 3] - cam.position.x, fpos[i * 3 + 1] - cam.position.y, fpos[i * 3 + 2] - cam.position.z) < 1.4) { fpos[i * 3] = rr(-HX, HX); fpos[i * 3 + 1] = rr(5, 10); fpos[i * 3 + 2] = rr(-HZ, HZ); } } fg.attributes.position.needsUpdate = true;
  for (const s of shards) { s.o.rotation.y = Math.atan2(cam.position.x - s.o.position.x, cam.position.z - s.o.position.z) + .5 * Math.sin(st.t * 1.3 + s.i); s.o.children[0].position.y = Math.sin(st.t * 2 + s.i) * .08; }
  // The king: laughs through the dance, stares when it stops.
  st.dark += ((st.phase == 'freeze' && st.mode == 'play' ? 1 : 0) - st.dark) * (1 - Math.exp(-dt * 12)); P.u.dark.value = st.dark * .87;
  const open = st.phase != 'dance' || st.mode == 'caught' || st.mode == 'over' ? 1 : 0; H.head.getWorldPosition(v); v2.set(cam.position.x - v.x, cam.position.y - v.y, cam.position.z - v.z); const ay = Math.atan2(v2.x, v2.z), ax = -Math.atan2(v2.y, Math.hypot(v2.x, v2.z)), k = 1 - Math.exp(-dt * 7);
  hy += ((open ? T.MathUtils.clamp(ay, -1.1, 1.1) : .35 * Math.sin(st.dt * .8)) - hy) * k; hx += ((open ? T.MathUtils.clamp(ax, -.2, .6) : -.22 + .09 * Math.sin(st.dt * 5)) - hx) * k; H.head.rotation.set(hx, hy, open ? 0 : .12 * Math.sin(st.dt * 1.1));
  H.lids.forEach(l => l.rotation.x += ((open ? -.85 : .75) - l.rotation.x) * k); H.eyes.forEach(e => { e.lookAt(cam.position); }); H.rays.rotation.z = .06 * Math.sin(st.dt * .5); H.gob.rotation.z = .05 * Math.sin(st.dt * .7);
  if (st.mode == 'title') { const a = st.t * .05; cam.position.set(-3.4 + Math.sin(a) * 1.2, 2.1, 12.4); cam.rotation.set(.12, -.2 + .1 * Math.sin(a * 1.7), .07 + .03 * Math.sin(st.t * .4), 'YXZ'); }
  else if (st.mode != 'over') { const bo = Math.sin(me.bob) * .035 * Math.min(1, me.sp / 2); cam.position.set(me.x, me.y + 1.66 + bo, me.z); cam.rotation.set(me.pitch, me.yaw, fz ? 0 : .035 * Math.sin(st.dt * .9) + .02 * Math.sin(st.dt * 2.3), 'YXZ'); }
  if (st.mode == 'end') { st.end += dt; const e = st.end, k = st.killer; k.mask.visible = false; if (!st.fallen) { st.fallen = k.mask.clone(); S.attach(st.fallen); k.mask.updateWorldMatrix(true, false); k.mask.matrixWorld.decompose(st.fallen.position, st.fallen.quaternion, st.fallen.scale); st.vy = 1; }
    const F = st.fallen, lo = ground(F.position.x, F.position.z) + .1; if (F.position.y > lo) { st.vy -= dt * 6; F.position.y = Math.max(lo, F.position.y + st.vy * dt); F.rotation.x -= dt * 2.4; const dx = me.x - k.o.position.x, dz = me.z - k.o.position.z; F.position.x += dx * dt * .3; F.position.z += dz * dt * .3; }
    const dx = k.o.position.x - me.x, dz = k.o.position.z - me.z, w = Math.atan2(-dx, -dz) - me.yaw; me.yaw += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 5); me.pitch += (-.08 - me.pitch) * Math.min(1, dt * 3);
    if (e > 2.5) st.decay = Math.min(1.1, st.decay + dt * .16); if (e > 6.5) st.gone = Math.min(1, st.gone + dt * .24); if (e > 6.5 && !st.rung) { st.rung = 1; music.hit('end'); $('say').classList.add('off'); }
    if (st.gone >= 1) { S.remove(F); finish('범인 검거', `희생자는 ${st.dead}명이었습니다. 살인자의 가면이 벗겨지자 왕의 그림도 함께 벗겨졌습니다.`, '다른 무도회로'); } }
  if (st.mode == 'caught') { st.end += dt; if (st.end > 1.2) st.melt = Math.min(1, st.melt + dt * .4); if (st.end > 4) finish('벽에 걸리다', `당신은 새로운 초상화가 되었습니다. 살인자는 ${COAT[st.killer.id[2]]} 외투에 ${FACE[st.killer.id[1]]} 가면, ${HAT[st.killer.id[0]]} 차림이었습니다.`, '다시 초대받기'); }
  U.uDecay.value = st.decay; P.u.melt.value = st.melt * st.melt; P.u.gone.value = st.gone; P.render(S, cam);
}
$('go').onclick = () => { reset(); tickWorld(1); st.mode = 'play'; music.start(); music.decay = 0; music.on = true; $('top').classList.add('off'); $('hud').classList.remove('off'); $('big').classList.add('off'); say('이 신사들 가운데 살인자가 있다. 금빛 가면을 찾아라.', 5500); $('bar').firstChild.style.width = 0; $('go').blur(); };

(async () => {
  try {
    const L = new GLTFLoader(), M = {}, N = ['lord', 'dress', 'wash', 'seated', 'androm', 'candle', 'bust']; let n = 0;
    await Promise.all(N.map(async k => { M[k] = (await L.loadAsync('./models/' + k + '.glb')).scene; $('go').textContent = `물감을 푸는 중 ${++n}/${N.length}`; }));
    $('go').textContent = '벽을 칠하는 중'; await new Promise(f => setTimeout(f, 30)); H = buildHall(S, M);
    $('go').textContent = '손님을 부르는 중'; await new Promise(f => setTimeout(f, 30)); G = buildGuests(S, M);
    const gm = mask({ nose: 1.3, cheek: 1.5, brow: 1.5, skin: ['#ffc42a', '#ffe07a', '#f09a14', '#d8700c'], side: '#c25a08', iris: '#0f8a7a' }); gm.scale.set(.24, .28, .2); gm.material.emissive.set('#5a3204'); const hold = [G[0], G[13 - 1], null, null, G[6]], pos = [null, null, [5.4, 2.1, 12.0 - .6], [-3.6, 2.1, -12.6], null];
    for (let i = 0; i < 5; i++) { const o = new T.Group(); o.add(gm.clone()); const s = { i: [0, 1, 2, 4, 3][i], o, g: hold[i], on: true }; if (pos[i]) o.position.set(...pos[i]); S.add(o); shards.push(s); }
    // Paint-blood and a carving knife for each guest, hidden until needed.
    const bt = new T.CanvasTexture(canvas(256, 256, c => { for (let i = 0; i < 260; i++) { const a = rr(0, TAU), d = Math.pow(rr(0, 1), .7) * 84 * (1 + .25 * Math.sin(a * 5)); c.fillStyle = ['#7a0410', '#b00a16', '#d4141c', '#4a020a'][i % 4]; c.globalAlpha = .85; c.beginPath(); c.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, rr(6, 26), rr(4, 12), a + rr(-.6, .6), 0, 7); c.fill(); } for (let i = 0; i < 40; i++) { const a = rr(0, TAU), d = rr(90, 124); c.beginPath(); c.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, rr(1, 5), 0, 7); c.fill(); } })); bt.colorSpace = T.SRGBColorSpace;
    const bm = new T.MeshLambertMaterial({ map: bt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), bg = new T.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), kb = paintMat({ color: '#d8dde0', col2: '#8a1018', s: 3 }), kh = paintMat({ color: '#f0a51e', s: 3 });
    for (const g of G) { g.blood = new T.Mesh(bg, bm); g.blood.receiveShadow = true; S.add(g.blood); const k = g.knife = new T.Group(); k.add(new T.Mesh(new T.BoxGeometry(.05, .012, .2).translate(0, 0, .08), kb), new T.Mesh(new T.CylinderGeometry(.022, .03, .17, 8).rotateX(1.57).translate(0, 0, .26), kh)); k.position.set(.06, 1.22, .16); k.rotation.x = -.25; g.o.add(k); }
    reset(); tickWorld(1); r.compile(S, cam); READY = true; $('go').disabled = false; $('go').textContent = '연회장으로 들어간다'; window.GAME = { st: () => st, die, act, murder, me, step, G, H, shards, cam, P, rules }; window.READY = true;
    last = performance.now(); if (!location.search.includes('hold')) requestAnimationFrame(frame); else step(.01);
  } catch (e) { console.error(e); $('go').textContent = '불러오지 못했습니다'; $('story').textContent = '이 브라우저에서 3D 화면을 열지 못했습니다. 새로고침하거나 다른 브라우저로 열어 주세요.'; }
})();
