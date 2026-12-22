import * as T from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { U, Painter, canvas, rr, warpJS } from './paint.js';
import { buildHall, HX, HZ, HY, POOL, columns, tables } from './hall.js';
import { buildGuests, setPeople } from './guests.js';
import { setFlesh } from './flesh.js';
import { makeCase, josa, HAT, FACE, COAT, HAND, SCENT } from './case.js';
import { Gore, STYLE } from './gore.js';
import { Music } from './music.js';

self.createImageBitmap = undefined; // makes GLTFLoader decode textures through <img>, which strict page policies allow
const $ = i => document.getElementById(i), touch = matchMedia('(pointer:coarse)').matches, TAU = Math.PI * 2;
const r = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); document.body.prepend(r.domElement);
r.outputColorSpace = T.LinearSRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false;
const S = new T.Scene(); S.background = new T.Color('#030306'); S.fog = new T.FogExp2('#0b0c14', .017);
const cam = new T.PerspectiveCamera(70, 1, .08, 90), P = new Painter(r), music = new Music();
let q = touch ? .8 : 1; const size = () => { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio, touch ? 1.6 : 1.25) * q; r.setPixelRatio(d); r.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 82 : 68; cam.updateProjectionMatrix(); P.size(w * d | 0, h * d | 0); }; addEventListener('resize', size); size();

S.add(new T.HemisphereLight('#7f8cb4', '#3e2420', .8));
const sun = new T.SpotLight('#b9c6ee', 640, 60, 1.0, .8, 1.6); sun.position.set(5, 24, 13); sun.target.position.set(-1, 0, -2); sun.castShadow = true; sun.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048); sun.shadow.camera.near = 8; sun.shadow.camera.far = 50; sun.shadow.bias = -.0008; sun.shadow.normalBias = .04; S.add(sun, sun.target);
const pts = [['#ff9c58', 90, 0, 6.2, 10.5, 15], ['#ffa660', 100, 0, 5.6, -13, 16], ['#ff9650', 60, -9, 4.0, 4, 13], ['#ff9650', 60, 9, 4.0, -2, 13], ['#ffa868', 6.5, 0, 0, 0, 9]].map(l => { const p = new T.PointLight(l[0], l[1], l[5], 1.5); p.position.set(l[2], l[3], l[4]); p.i0 = l[1]; S.add(p); return p; });

// Paint flecks drifting through the air.
const NF = 700, fg = new T.BufferGeometry(), fpos = new Float32Array(NF * 3), fcol = new Float32Array(NF * 3); for (let i = 0; i < NF; i++) { fpos.set([rr(-HX, HX), rr(0, 10), rr(-HZ, HZ)], i * 3); const c = new T.Color(['#8a867e', '#6a6660', '#ff6a1a', '#55525a', '#a09a8e'][i % 5]); fcol.set([c.r, c.g, c.b], i * 3); }
fg.setAttribute('position', new T.BufferAttribute(fpos, 3)); fg.setAttribute('color', new T.BufferAttribute(fcol, 3)); const flecks = new T.Points(fg, new T.PointsMaterial({ size: .05, vertexColors: true, alphaTest: .5, map: new T.CanvasTexture(canvas(32, 32, c => { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(16, 16, 14, 9, .6, 0, 7); c.fill(); })) })); flecks.frustumCulled = false; S.add(flecks);

let H, G, X, shards = [], st, READY = false;
const me = { x: 0, z: 17.5, y: 0, yaw: 0, pitch: 0, sp: 0 };
const nm = i => G[i].name;
function reset() {
  st = { mode: 'title', got: 0, sus: 0, phase: 'dance', left: 40, t: st?.t || 0, dt: 0, ts: 1, decay: 0, melt: 0, gone: 0, end: 0, dead: 0, wrong: 0, dark: 0, gore: 0, blood: 0, near: null, mark: {}, know: {}, hear: [], ev: [], ws: [], claims: {}, bodies: 0, mob: null, mad: 0, evt: null, evk: 0, nextE: 13, deck: [], flash: 0, fi: 0, creep: 0, fov: 0, nk: 0 }; music.rate = 1;
  Object.assign(me, { x: 0, y: 0, z: 18.2, yaw: 0, pitch: .02, sp: 0 }); G?.forEach(g => { if (g.mask) g.mask.fx.open.value = g.mask.fx.sw.value = g.mask.fx.grin.value = 0; g.up = 1; g.low = 0; g.jolt = 0; g.r_ = 0; }); shards.forEach(s => { s.on = true; s.o.visible = true; }); $('got').innerHTML = '<svg viewBox="0 0 32 38"><path d="M16 2C6 2 2 9 3 17c.4 4 3 5 4 8l1 6q8 5 16 0l1-6c1-3 3.600-4 4-8C30 9 26 2 16 2Z"/><path d="M7 15q5-4 7 1-1 5-5 4-3-1-2-5ZM25 15q-5-4-7 1 1 5 5 4 3-1 2-5ZM16 21l-2 4h4ZM12 28v5M16 29v5M20 28v5" stroke-width="1.4"/></svg>'.repeat(5);
  P.u.gone.value = 0; P.u.melt.value = 0; for (const i of ['act', 'talk', 'book']) $(i).classList.add('off'); $('dead').textContent = ''; if (!X) return;
  X.reset(); G.you.o.visible = false; $('hud').classList.remove('cine'); if (music.m) music.m.gain.value = .5; const L = G.filter(g => g.lord && !g.beast).map(g => ({ id: g.i, name: g.name, traits: g.id, dancing: g.dancing })), D = G.filter(g => !g.lord).map(g => ({ id: g.i, name: g.name }));
  const first = D.pop(); st.c = makeCase(L, D); st.c.P[first.id] = {}; st.killer = G[st.c.killer]; X.cloak(st.killer); st.first = G[first.id];
}
let bigT, sayT; const big = (s, ms = 1800) => { $('big').textContent = s; $('big').classList.remove('off'); clearTimeout(bigT); if (ms) bigT = setTimeout(() => $('big').classList.add('off'), ms); };
const say = (s, ms = 6500) => { $('say').textContent = s; $('say').classList.remove('off'); clearTimeout(sayT); if (ms) sayT = setTimeout(() => $('say').classList.add('off'), ms); };

// Input
const K = {}; addEventListener('keydown', e => { K[e.code] = 1; if (e.repeat) return; if (e.code == 'KeyE') act(); if (e.code == 'KeyQ') book(); if (e.code == 'Escape') closeAll(); if (/Arrow|Space/.test(e.code) && st?.mode == 'play') e.preventDefault(); }); addEventListener('keyup', e => K[e.code] = 0); addEventListener('blur', () => { for (const k in K) K[k] = 0; });
const cv = r.domElement, mv = { x: 0, y: 0 }, ptr = {}; const turn = (dx, dy, k) => { me.yaw -= dx * k; me.pitch = T.MathUtils.clamp(me.pitch - dy * k, -1.1, 1.25); };
cv.addEventListener('pointerdown', e => { if (st.mode != 'play' || st.talk || st.book) return; if (e.pointerType == 'mouse') { try { cv.requestPointerLock()?.catch?.(() => { }); } catch { } } const L = e.pointerType != 'mouse' && e.clientX < innerWidth * .45; ptr[e.pointerId] = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, L }; try { cv.setPointerCapture(e.pointerId); } catch { } if (L) { $('stick').style.cssText = `display:block;left:${e.clientX}px;top:${e.clientY}px`; } });
cv.addEventListener('pointermove', e => { if (document.pointerLockElement == cv) return turn(e.movementX, e.movementY, .0022); const p = ptr[e.pointerId]; if (!p) return; if (p.L) { let x = (e.clientX - p.sx) / 50, y = (e.clientY - p.sy) / 50, n = Math.max(1, Math.hypot(x, y)); mv.x = x / n; mv.y = y / n; $('stick').firstChild.style.transform = `translate(${mv.x * 40}px,${mv.y * 40}px)`; } else turn(e.clientX - p.x, e.clientY - p.y, e.pointerType == 'mouse' ? .0035 : .006); p.x = e.clientX; p.y = e.clientY; });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (ptr[e.pointerId]?.L) { mv.x = mv.y = 0; $('stick').style.display = 'none'; $('stick').firstChild.style.transform = ''; } delete ptr[e.pointerId]; });

const ground = (x, z) => { const d = Math.min(POOL.x - Math.abs(x), z - POOL.z0, POOL.z1 - z); if (d > 0) return -Math.min(.78, d * 1.1); let y = 0; for (let i = 0; i < 4; i++) if (Math.abs(x) < 6.5 - i * .45 && z < -HZ + 6.6 - i * .75) y = .25 * (i + 1); return y; };
function move(dt) {
  let x = mv.x + ((K.KeyD || K.ArrowRight) ? 1 : 0) - ((K.KeyA || K.ArrowLeft) ? 1 : 0), z = mv.y + ((K.KeyS || K.ArrowDown) ? 1 : 0) - ((K.KeyW || K.ArrowUp) ? 1 : 0); const n = Math.hypot(x, z); if (n > 1) { x /= n; z /= n; }
  const sp = (me.y < -.3 ? 2.1 : K.ShiftLeft || touch ? 4.6 : 3.1), s = Math.sin(me.yaw), c = Math.cos(me.yaw), tx = (x * c + z * s) * sp, tz = (z * c - x * s) * sp, k = 1 - Math.exp(-dt * 14);
  me.vx = (me.vx || 0) + (tx - (me.vx || 0)) * k; me.vz = (me.vz || 0) + (tz - (me.vz || 0)) * k; me.x += me.vx * dt; me.z += me.vz * dt; me.sp = Math.hypot(me.vx, me.vz); me.want = n > .15;
  const circ = (a, b, q) => { const dx = me.x - a, dz = me.z - b, d = Math.hypot(dx, dz); if (d < q && d > .001) { me.x = a + dx / d * q; me.z = b + dz / d * q; } };
  for (const [a, b, q] of columns) circ(a, b, q + .3); circ(0, -HZ + 2.6, 2.5); for (const g of G) if (!g.beast && !g.dead) circ(g.o.position.x, g.o.position.z, .7);
  for (const [a, b, w, h] of tables) { const dx = me.x - a, dz = me.z - b, ox = w + .3 - Math.abs(dx), oz = h + .3 - Math.abs(dz); if (ox > 0 && oz > 0) ox < oz ? me.x += Math.sign(dx) * ox : me.z += Math.sign(dz) * oz; }
  me.x = T.MathUtils.clamp(me.x, -HX + .7, HX - .7); me.z = T.MathUtils.clamp(me.z, -HZ + 1.2, HZ - .9); me.y += (ground(me.x, me.z) - me.y) * (1 - Math.exp(-dt * 9)); me.bob = (me.bob || 0) + me.sp * dt * 2.2;
}
const MAXD = 8, DARK = 6.2;
const alive = () => G.filter(g => !g.dead && !g.beast), suspects = () => alive().filter(g => g.lord);
const learn = (k, s) => { if (!st[k].includes(s)) st[k].push(s); };
function die(g, style) { X.kill(g, style); g.ev = st.c.evidence[st.dead] || null; st.dead++; $('dead').textContent = `희생자 ${st.dead}명`; const d = Math.hypot(g.o.position.x - me.x, g.o.position.z - me.z); if (d < 7) st.gore = Math.max(st.gore, 1 - d / 9); music.hit('kill'); music.hit('gore'); for (const s of shards) if (s.g == g) s.y = 1.6; }
function choose() { // someone near the player, sparing the key witnesses for a while
  const keep = st.dead < 5 ? [st.c.breaker, st.c.mistress] : []; const c = alive().filter(g => g != st.killer && !keep.includes(g.i)); const d = g => Math.abs(Math.hypot(g.o.position.x - me.x, g.o.position.z - me.z) - 5) + Math.random() * 6 + (g.lord ? 2 : 0); return c.sort((a, b) => d(a) - d(b))[0];
}
function murder() { const v = st.victim || choose(); if (v && !v.dead) die(v); st.victim = null; }
function lose(t) { closeAll(); st.phase = 'dance'; st.walk = null; big(t, 2800); slay(); }

// Interrogation
const QUIP = ['피가 튀었군요. 아니, 원래 붉은 옷입니다.', '춤을 멈추면 안 됩니다. 멈춘 사람부터 죽더군요.', '바닥이 미끄럽지요. 어제는 와인이었는데.', '웃고 있는 게 아닙니다. 가면이 그렇게 생겼을 뿐.', '저 머리, 방금까지 저와 이야기하고 있었는데.', '당신 목은 참 가늘군요.', '비명도 음악에 맞춰 지르더군요. 예의 바르게도.'];
function closeAll() { st.talk = null; $('talk').classList.add('off'); $('book').classList.add('off'); st.book = false; for (const k in K) K[k] = 0; }
function menu(line, ops) { $('line').textContent = line; const o = $('ops'); o.textContent = ''; for (const [t, f, k] of ops) { const b = document.createElement('button'); b.textContent = t; if (k) b.className = 'k'; b.onclick = f; o.append(b); } }
function talk(g) {
  document.exitPointerLock?.(); st.talk = g; mv.x = mv.y = 0; $('act').classList.add('off'); $('say').classList.add('off'); $('who').textContent = g.name; const q = st.c.P[g.i];
  if (g.lord) { st.know[g.i] = 1; $('see').textContent = `${HAND[q.hand]}으로 잔을 든다. 장갑에서 ${SCENT[q.scent]} 냄새가 난다.`; } else $('see').textContent = '치맛자락이 피에 젖어 무겁다.';
  $('talk').classList.remove('off'); ask(g, `“${QUIP[(g.i * 3 + st.dead) % QUIP.length]}”`);
}
function ask(g, line) {
  const q = st.c.P[g.i], ops = [[`${st.first.name}이 죽을 때 어디 있었습니까?`, () => {
    if (!g.lord) { learn('hear', `${g.name}: ${q.note}`); return ask(g, `“${q.say}”`); }
    st.claims[g.i] = 1; ask(g, q.claim == null ? '“혼자 있었소. 기둥 옆에. 증인은 없지만 거짓말도 아니오.”' : `“${josa(nm(q.claim), '과', '와')} 함께 있었소. 한순간도 떨어지지 않았지.”`);
  }], ['다른 손님에 대해 아는 것이 있습니까?', () => { learn('hear', `${g.name}의 말. ${q.gossip.note}`); ask(g, `“${q.gossip.say}”`); }]];
  for (const i in st.claims) if (g.lord && st.c.P[i].claim == g.i) ops.push([`${josa(nm(i), '은', '는')} 당신과 있었다던데요.`, () => { const ok = q.claim == i; learn('hear', ok ? `${g.name}: ${josa(nm(i), '과', '와')} 함께 있었다고 확인` : `${g.name}: ${josa(nm(i), '을', '를')} 본 적 없다고 부인`); if (q.claim != null) st.claims[g.i] = 1; ask(g, ok ? '“그렇소. 내 바로 곁에 있었소.”' : `“${josa(nm(i), '이', '가')}? 금시초문이오. 그 시간에 나는 ${q.claim == null ? '혼자였소' : josa(nm(q.claim), '과', '와') + ' 있었소'}.”`); }]);
  if (g.lord) ops.push(['당신이 살인자다.', () => accuse(g), 1]); ops.push(['물러난다.', closeAll]); menu(line, ops);
}
function accuse(g) {
  const cl = st.c.P[g.i].claim, others = suspects().filter(o => o != g && o.i != cl).sort(() => Math.random() - .5).slice(0, cl == null ? 3 : 2).map(o => o.i), L = [...others, ...(cl == null ? [] : [cl])].sort((a, b) => a - b);
  menu('가면 속 눈이 깜박이지 않는다. “증명해 보시오. 누가 내 알리바이를 부정하오?”', [...L.map(i => [`${josa(nm(i), '이', '가')} 당신의 거짓말을 깨뜨린다.`, () => verdict(g, i), 1]), ['아직 모른다. 물러난다.', closeAll]]);
}
function verdict(g, w) {
  closeAll(); const right = g == st.killer; if (right && w == st.c.breaker) return execute(g, true);
  st.wrong++; if (right) { st.sus = Math.min(99, st.sus + 35); if (st.wrong > 2) return lose('증거가 없었다', 1); big('증거가 틀렸다', 2600); return say('그가 웃는다. 군중은 당신 말을 믿지 않는다. 증인을 잘못 짚었다.', 7000); }
  execute(g, false);
}

// The execution: every living guest draws a knife, closes in, and nobody stops when the screaming does.
const EX = { stab: 3.2, fall: 7.6, stop: 12.4, stare: 15.2, back: 17.4 };
function ring(g, right, p, E) {
  const clear = a => { let q = 9; for (let d = .8; d < 4; d += .4) { const x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; q = Math.min(q, HX - 1 - Math.abs(x), HZ - 1 - Math.abs(z)); for (const [a1, b1, r1] of columns) q = Math.min(q, Math.hypot(x - a1, z - b1) - r1 - .25); for (const [a1, b1, w1, h1] of tables) q = Math.min(q, Math.max(Math.abs(x - a1) - w1, Math.abs(z - b1) - h1) - .2); q = Math.min(q, Math.hypot(x, z + HZ - 2.6) - 2.4); } return Math.min(q, .6); };
  const a0 = Math.atan2(me.x - p.x, me.z - p.z); let ca = a0, best = -9; for (let i = 0; i < 24; i++) { const o = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 12, v = clear(a0 + o) - Math.abs(o) * .08; if (v > best) { best = v; ca = a0 + o; } }
  const L = alive().filter(o => o != g).map(o => { const x = o.o.position.x - p.x, z = o.o.position.z - p.z; let a = Math.atan2(x, z) - ca; a = (a % TAU + TAU) % TAU; return { g: o, a, d: Math.hypot(x, z) }; }).sort((x, y) => x.a - y.a);
  const gap = E == SL ? 1.2 : .92; L.forEach((m, i) => { m.a = ca + gap + (i + .5) / L.length * (TAU - gap * 2); m.i = i; m.k = 0; m.in = .2 + Math.min(1, m.d / 16) * .9 + rr(0, .4); m.ph = rr(0, 1); m.sp = rr(.95, 1.35); m.n = 0; });
  st.phase = 'dance'; st.mob = { t: 0, g, right, L, ca, E, x: p.x, z: p.z, y: Math.max(-.72, ground(p.x, p.z)), r: g.o.rotation.y, k: 0, hits: 0 }; g.jolt = 0; $('hud').classList.add('cine');
  document.exitPointerLock?.(); $('act').classList.add('off'); $('say').classList.add('off'); music.on = true; music.rate = .8; st.near = null; return st.mob;
}
function execute(g, right) { ring(g, right, g.o.position, EX); st.mode = 'mob'; big(right ? '저 자를 죽여라' : '죽여라', 2600); }
const cp = new T.Vector3(), cq = new T.Quaternion(), cm = new T.Matrix4(), up = new T.Vector3(0, 1, 0);
function mobRules(dt) {
  const m = st.mob, t = m.t += dt, g = m.g; if (t > 2.2 && t < EX.stop && !m.btn) { m.btn = 1; $('act').textContent = '건너뛴다'; $('act').classList.remove('off'); }
  if (t > EX.stab) music.rate = Math.max(.52, music.rate - dt * .06); g.jolt = Math.max(0, (g.jolt || 0) - dt * 3.2);
  if (m.right) unmask(dt);
  if (t > EX.fall && !g.dead) { if (m.right) X.kill(g, 'stab'); else die(g, 'stab'); if (m.right) music.hit('kill'); g.fx.pool.scale.setScalar(.6); }
  if (t > EX.stop && !m.quiet) { m.quiet = 1; music.on = false; music.rate = 1; $('act').classList.add('off'); say(m.right ? '비명이 멎은 뒤에도 그들은 한참을 더 찔렀다.' : `${josa(g.name, '은', '는')} 살인자가 아니었다.`, 5200); }
  if (m.right && t > EX.stare) { st.mode = 'end'; st.end = 2; }
  if (!m.right && t > EX.back) { m.L.forEach(o => { o.g.blade.visible = false; o.g.up = 1; o.g.low = 0; }); st.mob = null; $('hud').classList.remove('cine'); if (st.wrong > 2) return lose('무고한 피가 너무 많다', 1); st.mode = 'play'; st.left = Math.max(st.left, 14); music.on = true; big('무고한 자였다', 2600); say('살인자는 아직 저들 사이에 있다. 세 번 틀리면 칼은 당신에게 향한다.', 7000); }
}
function unmask(dt) {
  const k = st.killer; if (!st.fallen) { st.fallen = k.half.clone(); S.attach(st.fallen); k.half.updateWorldMatrix(true, false); k.half.matrixWorld.decompose(st.fallen.position, st.fallen.quaternion, st.fallen.scale); st.vy = 1; k.half.visible = false; }
  const F = st.fallen, lo = ground(F.position.x, F.position.z) + .1; if (F.position.y > lo) { st.vy -= dt * 6; F.position.y = Math.max(lo, F.position.y + st.vy * dt); F.rotation.x -= dt * 2.4; F.position.x += Math.sin(st.mob.ca) * dt * .9; F.position.z += Math.cos(st.mob.ca) * dt * .9; }
}
// Place one member of the mob; returns the pose it should hold.
function mobGuest(m, o, dt) {
  const t = m.t, T0 = t - o.in, sm = T.MathUtils.smootherstep, k = o.k = m.right || m.you ? sm(T0, 0, 2.6) : sm(T0, 0, 2.6) * (1 - sm(t, m.E.stare, m.E.back)), g = o.g; if (k <= 0) return null;
  const f = m.g.dead ? sm(m.g.dt, .3, 1.6) : 0, cx = m.x - Math.sin(m.r) * .85 * f, cz = m.z - Math.cos(m.r) * .85 * f, act = t > m.E.stab && t < m.E.stop && k > .97;
  if (act) { // raise slowly, strike fast
    const q = (o.ph += dt * o.sp) % 1, u = q < .62 ? sm(q, 0, .62) : 1 - sm(q, .62, .76); const n = Math.floor(o.ph + .26); g.up = u; if (n != o.n) { o.n = n; if (o.r < 1.5 && (!m.you || t < m.E.fall || m.g.dead)) { m.hits++; m.g.jolt = 1; m.kick = [rr(-1, 1), rr(-1, 1)]; st.blood = Math.min(1, st.blood + .012); g.gore.value = Math.min(1, g.gore.value + .13); X.burst(cx + rr(-.2, .2), (m.g.dead ? .35 : rr(1, 1.5)) + m.y, cz + rr(-.2, .2), 26, m.g.dead ? 2.6 : 2); if (t - (m.snd || 0) > .16) { m.snd = t; music.hit('gore'); } if (m.hits % 7 == 3) st.gore = Math.min(m.you ? .78 : .5, st.gore + (m.you ? .3 : .2)); } }
  } else g.up += ((t > m.E.stop ? .6 : 1) - (g.up ??= 1)) * Math.min(1, dt * 3);
  g.low = f * (t > m.E.stop ? 1 - sm(t, m.E.stop + .3, m.E.stop + 1.6) : 1);
  const n = m.L.length, base = n < 9 ? 1.12 : 1.42 + .42 * Math.sin(t * .9 + o.i * Math.PI), r = o.r = base + .3 * f + (act ? .16 * g.up - .14 : .1), wob = .05 * Math.sin(t * 1.3 + o.i), p = g.o.position;
  const X1 = cx + Math.sin(o.a + wob) * r, Z1 = cz + Math.cos(o.a + wob) * r; p.x += (X1 - p.x) * k; p.z += (Z1 - p.z) * k; p.y += (Math.max(-.72, ground(p.x, p.z)) - p.y) * k; g.sh.visible = p.y >= 0;
  g.o.rotation.y = lerpA(g.o.rotation.y, Math.atan2(cx - p.x, cz - p.z), Math.min(1, k * 2.5)); g.blade.visible = k > .03; return k < .97 ? (t > m.E.stare ? null : 'march') : 'stab';
}

// The player's death, first person: surrounded, stabbed, felled, beheaded, and still watching.
const SL = { stab: 3.1, fall: 7.6, cut: 12.2, stop: 16.4, stare: 99, back: 99, end: 22 };
function slay() {
  const y = G.you; X.shadow.visible = false; st.killer.o.visible = false; y.o.visible = false; y.dead = false; y.cut.value = 0; y.head.visible = true; y.o.position.set(me.x, Math.max(-.72, ground(me.x, me.z)), me.z);
  const m = ring(y, false, y.o.position, SL); m.you = true; m.r = m.ca + Math.PI; m.yB = m.y < -.1 ? -.04 : m.y; m.yaw0 = me.yaw; m.roll = 0; m.jp = 0; m.L = m.L.filter(o => o.g != st.killer); y.o.rotation.set(0, m.r, 0); st.mode = 'slain'; st.end = 0; music.hit('stop'); $('say').classList.add('off');
}
function slainRules(dt) {
  const m = st.mob, t = m.t += dt, E = SL, y = m.g, sm = T.MathUtils.smootherstep, h = X.shadow; st.gore = Math.max(st.gore, t > E.stab ? .16 : 0); if (t > E.cut + 1.2) st.gore = Math.min(st.gore, .34);
  if (t > 1.6 && !m.btn) { m.btn = 1; $('act').textContent = '건너뛴다'; $('act').classList.remove('off'); }
  if ((m.hb = (m.hb || 0) + dt) > (t < E.stab ? .8 : t < E.cut ? .5 : 1.5)) { m.hb = 0; music.hit('heart'); }
  // The killer leads, straight at the eyes.
  const fr = m.yaw0, dn = sm(t, E.fall, E.fall + 1), wd = t < E.cut + 1.2 ? 1 : 1; h.visible = true; const d = (4.8 - 3.95 * sm(t, .4, 2.9)) * wd, a = fr + Math.PI; h.position.set(me.x + Math.sin(a) * d * (1 - dn) + Math.sin(m.ca + 2.5) * 1.0 * dn, m.y < -.1 ? -.3 : m.y, me.z + Math.cos(a) * d * (1 - dn) + Math.cos(m.ca + 2.5) * 1.0 * dn);
  const bx = m.x + Math.sin(m.ca) * .9 * dn, bz = m.z + Math.cos(m.ca) * .9 * dn; h.rotation.set(.12 + .3 * dn, Math.atan2(bx - h.position.x, bz - h.position.z), .06 * Math.sin(t * 2)); const ph = (t * 1.25) % 1; X.kn.position.y = t < 2.4 ? 1.2 : t < E.stop ? 1.05 + .85 * (ph < .6 ? sm(ph, 0, .6) : 1 - sm(ph, .6, .74)) : 1.1;
  if (t > 2.95 && !m.first) { m.first = 1; st.gore = .8; m.jp = 1.6; m.kick = [.6, 1]; music.hit('kill'); music.hit('chop'); }
  if (t > E.fall && !y.dead) { X.kill(y, 'stab'); music.hit('kill'); st.blood = Math.max(st.blood, .7); }
  y.o.visible = t > E.cut + .12; if (t > E.cut && !m.cut) { m.cut = 1; music.hit('chop'); if (music.m) music.m.gain.value = .2; st.gore = 1; y.cut.value = 1; y.head.visible = false; y.gore.value = 1; X.burst(m.x + Math.sin(m.ca) * 1.45, m.yB + .3, m.z + Math.cos(m.ca) * 1.45, 260, 3.4); say('목이 떨어졌다. 눈은 아직 감기지 않았다.', 5000); }
  if (t > E.cut) y.fx.stump.visible = false;
  if (t > E.stop && !m.quiet) { m.quiet = 1; music.on = false; $('act').classList.add('off'); }
  if (t > E.end - 2.4) st.melt = Math.min(1, st.melt + dt * .42);
  if (t > E.end) { h.visible = false; finish('벽에 걸리다', `당신의 머리는 액자에 담겨 새로운 초상화가 되었습니다. 살인자는 ${josa(st.killer.name, '이었습니다', '였습니다')}. ${st.c.motive}. ${josa(nm(st.c.breaker), '과', '와')} 함께 있었다던 말이 거짓이었습니다.`, '다시 초대받기'); }
}
const e2 = new T.Euler(), q3 = new T.Quaternion(), la = (px, py, pz, x, y, z, out) => { cm.lookAt(v.set(px, py, pz), v2.set(x, y, z), up); return out.setFromRotationMatrix(cm); };
function slainCam(dt) {
  const m = st.mob, t = m.t, E = SL, sm = T.MathUtils.smootherstep, sx = Math.sin(m.ca), sz = Math.cos(m.ca), yB = m.yB; if (m.g.jolt > .9) { m.jp = Math.max(m.jp, .8); m.g.jolt = .85; } m.g.jolt = Math.max(0, m.g.jolt - dt * 3); m.jp *= Math.exp(-dt * 5.5); const j = m.jp, kx = (m.kick?.[0] || 0) * j, ky = (m.kick?.[1] || 0) * j;
  // Standing: glance left and right at the closing ring, then reel with each blow.
  const pan = (1 - sm(t, 2.0, 2.8)) * 1.15 * Math.sin(Math.min(t, 2.8) * 2.25), weak = sm(t, E.stab, E.fall); cam.position.set(me.x + .10 * kx, m.y + 1.62 - .28 * weak + .02 * Math.sin(t * 5) - .08 * Math.abs(ky), me.z); cam.quaternion.setFromEuler(e2.set(.02 - .16 * weak + .20 * ky, m.yaw0 + pan + .22 * kx + .12 * weak * Math.sin(t * 1.7), .05 * Math.sin(t * 1.1) + .25 * kx + .15 * weak * Math.sin(t * 1.3), 'YXZ'));
  // On the floor, looking up into the masks.
  const f = sm(t, E.fall, E.fall + .95); if (f > 0) { const px = m.x + sx * 1.55, pz = m.z + sz * 1.55, py = yB + .24 + .05 * Math.abs(Math.sin((t - E.fall) * 7)) * Math.exp(-(t - E.fall - .9) * 2) * (t > E.fall + .9 ? 1 : 0); la(px, py, pz, m.x - sx * .1, yB + 1.12 + .1 * Math.sin(t * .8), m.z - sz * .1, cq); cq.multiply(q3.setFromEuler(e2.set(.05 * ky, .05 * kx, .55 + .1 * kx + .1 * Math.sin(t * .6)))); cp.set(px, py, pz); cam.position.lerp(cp, f * f); cam.quaternion.slerp(cq, f); }
  // Severed: the view tumbles across the floor, stops upright, and looks back.
  const u = t - E.cut; if (u > 0) { const k = 1 - Math.pow(1 - Math.min(1, u / 2.1), 2.4), D = 1.55 + 1.75 * k, px = m.x + sx * D, pz = m.z + sz * D, py = yB + .3 + .55 * Math.abs(Math.sin(k * Math.PI * 2.5)) * (1 - k); la(px, py, pz, m.x + sx * .5, yB + .5 + .25 * sm(t, E.stop, E.stop + 2), m.z + sz * .5, cq); cq.multiply(q3.setFromEuler(e2.set((1 - k) * -TAU * 2 , 0, .30 + (1 - k) * 2.2, 'ZXY'))); cam.position.set(px, py, pz); cam.quaternion.copy(cq); }
}
function mobCam(dt) {
  const m = st.mob, t = m.t, sm = T.MathUtils.smootherstep; const b = m.k = sm(t, 0, 1.8) * (m.right ? 1 : 1 - sm(t, EX.stare, EX.back)), f = m.g.dead ? sm(m.g.dt, .3, 2) : 0, cx = m.x - Math.sin(m.r) * .85 * f, cz = m.z - Math.cos(m.r) * .85 * f;
  const a = m.ca + .5 * Math.sin(t * .62), d = 3.5 - .7 * sm(t, 3, 7) + .3 * f, h = 1.75 + .85 * sm(t, 2.4, 5) + .35 * f, sh = m.g.jolt * .025; cp.set(cx + Math.sin(a) * d + rr(-sh, sh), m.y + h + rr(-sh, sh), cz + Math.cos(a) * d); v.set(cx, m.y + 1.25 - .8 * f + .55 * sm(t, EX.stop, EX.stop + 2), cz); cm.lookAt(cp, v, up); cq.setFromRotationMatrix(cm); cq.multiply(q3.setFromEuler(e2.set(0, 0, .22 * Math.sin(t * .9) * (1 - sm(t, EX.stop, EX.stop + 1))))); cam.position.lerp(cp, b); cam.quaternion.slerp(cq, b);
}
function examine(g) { g.seen = true; st.bodies++; const e = g.ev; if (e) learn('ev', e[1]); say(`${g.name}. ${STYLE[g.style]}. ${e ? e[0] : '새로운 흔적은 없다.'}`, 10000); music.hit('gore'); }
function act() { if (st.mode == 'slain') { if (st.mob.btn) st.mob.t = Math.max(st.mob.t, SL.end - 1.6); return; } if (st.mode == 'mob' && st.mob.btn && st.mob.t < EX.stop) { st.mob.t = Math.max(st.mob.t, EX.stop - .3); return; } const n = st.near; if (st.mode != 'play' || !n || st.phase == 'freeze' || st.talk || st.book) return; n.dead ? examine(n) : talk(n); }
function book() {
  if (st.mode != 'play' || st.phase == 'freeze' || st.talk) return; if (st.book) return closeAll(); st.book = true; document.exitPointerLock?.(); const fill = (id, a, no) => { $(id).textContent = ''; for (const t of a.length ? a : [no]) { const li = document.createElement('li'); li.textContent = t; $(id).append(li); } };
  fill('ev', st.ev, '아직 살핀 시신이 없다'); fill('ws', st.ws, '아직 찾은 해골이 없다'); fill('hs', st.hear, '아직 심문한 사람이 없다'); const S = $('sus'); S.textContent = '';
  for (const g of G.filter(g => g.lord && !g.beast)) { const b = document.createElement('button'), [h, f, c] = g.id, q = st.c.P[g.i], n = document.createElement('b'); n.textContent = g.name + (g.dead ? ' (사망)' : st.mark[g.i] == 1 ? ' (의심)' : ''); b.append(n); const line = (t, col) => { const d = document.createElement('div'); if (col) { const i = document.createElement('i'); i.style.background = col; d.append(i); } d.append(t); b.append(d); };
    line(HAT[h] + ', ' + (g.dancing ? '춤춘다' : '춤추지 않는다')); line(FACE[f] + ' 가면', ['#e6dfd3', '#3a3440', '#c8963a', '#a01820'][f]); line(COAT[c] + ' 연미복', ['#2c50c8', '#b01420', '#3a8a46', '#7630b8', '#98948e'][c]); line(st.know[g.i] ? `${HAND[q.hand]}잡이, ${SCENT[q.scent]} 냄새` : '손과 냄새: 모름'); line('알리바이: ' + (st.claims[g.i] ? (q.claim == null ? '혼자 있었다' : josa(nm(q.claim), '과', '와') + ' 함께') : '모름'));
    b.className = g.dead ? 'rip' : ['', 'hot', 'out'][st.mark[g.i] || 0]; if (!g.dead) b.onclick = () => { st.mark[g.i] = ((st.mark[g.i] || 0) + 1) % 3; st.book = false; book(); }; S.append(b); }
  $('book').classList.remove('off');
}
$('act').onclick = act; $('nb').onclick = book; $('shut').onclick = closeAll;

function rules(dt) {
  const near = [...alive().map(g => [g, 2.15]), ...G.filter(g => g.dead && !g.seen && g.dt > 2).map(g => [g, 3])]; let n = null, nd = 9; for (const [g, R] of near) { const d = Math.hypot(me.x - (g.dead ? g.fx.pool : g.o).position.x, me.z - (g.dead ? g.fx.pool : g.o).position.z); if (d < R && d - (g.dead ? 1.5 : 0) < nd) { nd = d - (g.dead ? 1.5 : 0); n = g; } }
  st.near = n; $('act').classList.toggle('off', !n || st.phase != 'dance'); if (n) $('act').textContent = n.dead ? '시신을 살핀다' : `${n.name}에게 말을 건다`;
  st.left -= dt; const T0 = DARK - st.left;
  if (st.phase == 'dance' && st.left <= 0) { st.phase = 'warn'; st.left = 1.6; music.hit('warn'); big('음악이 멈춘다', 1500); }
  else if (st.phase == 'warn' && st.left <= 0) { st.phase = 'freeze'; st.left = DARK; st.done = false; st.victim = choose(); music.on = false; music.hit('stop'); big('움직이지 마', 1500); }
  else if (st.phase == 'freeze') {
    if (me.want && me.sp > .4 && T0 > .5) st.sus += dt * (22 + me.sp * 8);
    const v = st.victim, k = st.killer; if (T0 > .7 && !st.walk) { const a = k.o.position, b = (v || k).o.position, w = Math.atan2(a.x - b.x, a.z - b.z); st.walk = { a: a.clone(), b: new T.Vector3(b.x + Math.sin(w) * .75, Math.max(0, b.y), b.z + Math.cos(w) * .75), w }; X.shadow.visible = true; k.o.visible = false; }
    if (st.walk) { const { a, b, w } = st.walk, go = T.MathUtils.smootherstep(T0, .7, 2.8), back = T.MathUtils.smootherstep(T0, 3.7, 5.7), q = go - back, h = X.shadow; h.position.lerpVectors(a, b, q); h.position.y = Math.max(-.1, h.position.y) + .05 * Math.sin(T0 * 3); h.rotation.set(.12 * Math.sin(T0 * 2), w + Math.PI + back * Math.PI, .1 * Math.sin(T0 * 2.6)); X.kn.position.y = 1.2 + .75 * T.MathUtils.smoothstep(T0, 2.2, 2.75) - 1.0 * T.MathUtils.smoothstep(T0, 2.85, 3.0); if ((st.stepT = (st.stepT || 0) + dt) > .42) { st.stepT = 0; music.hit('step'); } }
    if (!st.done && T0 > 2.95) { st.done = true; murder(); }
    if (st.left <= 0) { X.shadow.visible = false; k.o.visible = true; st.walk = null; if (st.dead >= MAXD) return lose('이제 당신 차례다', 1); st.phase = 'dance'; st.left = rr(42, 50); music.on = true; music.decay = Math.min(1, st.dead * .13); big(`${st.dead}번째 시체`, 2400); if (st.dead == MAXD - 1) say('다음에 음악이 멈추면 끝이다. 지금 지목해야 한다.', 8000); }
  }
  if (st.phase == 'dance') { // strange interludes
    st.sus = Math.max(0, st.sus - dt * 1.2); if (!st.evt && (st.nextE -= dt) < 0 && st.left > 10) { if (!st.deck.length) st.deck = ['gather', 'king', 'unison', 'laugh'].sort(() => Math.random() - .5); st.evt = { k: st.deck.pop(), t: 0 }; music.hit('swell'); }
  }
  $('bar').firstChild.style.width = Math.min(100, st.sus) + '%'; if (st.sus >= 100) return lose('살인자가 당신을 찾았다', 1);
  for (const s of shards) if (s.on && Math.hypot(me.x - s.o.position.x, me.z - s.o.position.z) < 1.35) { s.on = false; s.o.visible = false; $('got').children[st.got].classList.add('y'); const [l, w] = st.c.words[st.got++]; learn('ws', w); music.hit('get'); say(`“${l}.”`, 8000); }
}
function finish(title, story, btn) { document.exitPointerLock?.(); $('top').querySelector('h1').textContent = title; $('story').textContent = story; $('go').textContent = btn; $('help').hidden = true; $('top').classList.remove('off'); $('hud').classList.add('off'); st.mode = 'over'; music.on = false; }

const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches; // softer warping and lightning
const FL = [1.35, 3.15, 4.75], fwd = new T.Vector3(), bx = new T.Vector3(), by = new T.Vector3(), bz = new T.Vector3(), w1 = new T.Vector3(), bm4 = new T.Matrix4(), nq = new T.Quaternion();
const near = (a, b, k) => a + (b - a) * Math.min(1, k);
// Everything uncanny that is not a guest: events, lightning, warping, portraits, statues, the king's neck, the lens.
function director(dt) {
  const sm = T.MathUtils.smootherstep, fz = st.phase == 'freeze' && st.mode == 'play', T0 = DARK - st.left, E = st.evt; if (E) { if (!st.talk && !st.book) E.t += dt; if (st.phase != 'dance' || st.mode != 'play') E.t = Math.max(E.t, 7); st.evk = sm(E.t, 0, 1.8) * (1 - sm(E.t, 7, 8.8)); if (E.t > 8.8) st.evt = null; if (!st.evt) { st.evk = 0; st.nextE = rr(9, 14); } }
  // Lightning in the dark, and a step closer each time.
  st.flash *= Math.exp(-dt * 7); if (!fz) { st.fi = 0; st.creep = 0; } else if (st.fi < FL.length && T0 > FL[st.fi]) { st.fi++; st.flash = 1; st.creep = [.3, .52, .7][st.fi - 1]; music.hit('thunder'); if (st.fi == 3 && st.dead > 2) music.hit('shriek'); } if (fz && T0 > 5.5) st.creep = 0;
  const slain = st.mode == 'slain' || st.mode == 'mob', warn = st.phase == 'warn'; st.mad = near(st.mad, st.mode == 'title' ? .22 : .16 + .62 * Math.min(1, st.dead / 7) + (st.evt ? .35 * st.evk : 0) + (warn ? .5 : 0) + (slain ? .45 : 0), dt * 1.2); if (CALM) { st.mad = Math.min(st.mad, .12); st.flash *= .5; } U.uMad.value = st.mad;
  { const L = 1.0 + 5 * st.flash - .35 * st.dark; H.glass.forEach((m, i) => m.emissiveIntensity = L * (.92 + .08 * Math.sin(st.t * .7 + i))); S.beam.uniforms.k.value = 1 + 5 * st.flash; }
  // Lens
  const run = Math.min(1, (me.sp || 0) / 4.6), base = cam.aspect < 1 ? 82 : 68, fv = base + (warn ? 24 : fz ? -9 : 0) + 7 * run * (st.mode == 'play' ? 1 : 0) + 10 * (st.gore || 0) * (slain ? 1 : 0) + (st.talk ? -14 : 0) + 6 * st.flash; st.fov = st.fov ? near(st.fov, fv, dt * (warn ? 1.6 : 4)) : fv; if (Math.abs(cam.fov - st.fov) > .02) { cam.fov = st.fov; cam.updateProjectionMatrix(); }
  if (st.mode == 'play') { me.lean = near(me.lean || 0, -((me.vx || 0) * Math.cos(me.yaw) - (me.vz || 0) * Math.sin(me.yaw)) * .022, dt * 6); cam.rotation.z += me.lean + st.mad * .05 * Math.sin(st.t * .43) + (warn ? .10 * Math.sin(st.t * 3) : 0); }
  // Portraits lean out of their frames.
  for (const p of H.portraits) { p.gr.getWorldPosition(w1); const d = Math.hypot(w1.x - me.x, w1.z - me.z), t = fz ? 1 : st.mode == 'play' || slain ? (1 - sm(d, 3.2, 7.5)) * .8 + (st.evt ? .25 * st.evk : 0) : .12; p.e = near(p.e, t, dt * (fz ? 5 : 2)); const e = p.e; p.h.position.set(.05 * Math.sin(st.t * .8 + w1.z) * e, .3 - .05 * e, .06 + .26 * e); p.f.scale.z = .16 + .30 * e; nq.copy(p.h.quaternion); p.h.lookAt(cam.position.x, w1.y + (cam.position.y - w1.y) * .2, cam.position.z); p.h.quaternion.slerp(nq, 1 - Math.min(1, dt * 4)); p.h.quaternion.slerp(nq.identity(), Math.min(1, dt * (8 - 6 * e))); gaze(p.f, 1); p.f.fx.open.value = near(p.f.fx.open.value, p.f.lim * e * (.45 + .45 * Math.sin(st.t * 1.1 + w1.z)), dt * 4); p.f.fx.grin.value = .9 * e; }
  // Statues turn only while unwatched.
  cam.getWorldDirection(fwd); for (const o of H.statues) { const dx = o.position.x - cam.position.x, dz = o.position.z - cam.position.z, l = Math.hypot(dx, dz) || 1; if ((dx * fwd.x + dz * fwd.z) / l < .35) o.rotation.y = lerpA(o.rotation.y, Math.atan2(-dx, -dz), Math.min(1, dt * 2.5)); }
  // The king leans off his throne to look at you.
  const ek = st.evt?.k == 'king' ? st.evk : 0; st.nk = near(st.nk, ek, dt * 3); const k = st.nk, R0 = H.rest; H.head.position.set(R0.x + .25 * k * Math.sin(st.t * .7), R0.y - .28 * k, R0.z + .55 * k);
  const F = H.km.fx; gaze(H.km, 1); F.open.value = near(F.open.value, k > .1 ? .75 + .45 * Math.sin(st.t * 6) : fz ? .15 : .35 + .3 * Math.sin(st.dt * 5), dt * 9); F.grin.value = near(F.grin.value, fz ? 1.25 : .55 + .6 * k, dt * 3); F.sw.value = .5 * st.mad * Math.sin(st.t * .3);
  for (const f of H.fs) { f.b0 ??= f.position.clone(); warpJS(f.b0.x, f.b0.y, f.b0.z, f.position); }
}
// Eyes find the player wherever the head points; past their reach they strain at the corner.
const gz = new T.Vector3(); function gaze(m, k, own = m) { m.worldToLocal(gz.copy(cam.position)); const D = gz.length(); if (own == m) { for (const q of m.fine) q.visible = D < 62; if (m.eyes) m.eyes.visible = D < 130; } const g = own.fx.gaze.value, a = Math.atan2(gz.x, Math.max(.01, gz.z)), b = Math.atan2(gz.y, Math.hypot(gz.x, gz.z)); g.x = near(g.x, T.MathUtils.clamp(a, -.62, .62) * k, .2); g.y = near(g.y, T.MathUtils.clamp(b, -.32, .32) * k, .2); }
// Faces: jaw, grin and slump per guest. Nobody ever blinks.
function face(g, dt, look) {
  const F = g.mask?.fx; if (!F) return; const fz = st.phase == 'freeze' && st.mode == 'play', m = st.mob, w = st.t * 1.3 + g.t * 4; let o = .03 + .10 * Math.max(0, Math.sin(w * .6)), q = .5 * st.mad * Math.sin(w * .2), s = .12;
  gaze(g.mask, 1);
  if (st.talk == g) { o = .06 + .34 * Math.abs(Math.sin(st.t * 7) * Math.sin(st.t * 2.7)); s = .35; } else if (fz) { o = .1 + st.creep * 1.5; s = .4 + st.creep; q = st.creep * Math.sin(g.t * 5); } else if (m) { o = m.g == g ? 1.5 : m.t > m.E.stop ? .05 : .55 + .4 * Math.sin(st.t * 6 + g.t); s = m.g == g ? -.6 : 1.15; q = 0; } else if (st.evt) { const L = st.evt.k == 'laugh'; o = near(o, L ? .75 + .45 * Math.sin(st.t * 9 + g.t) : .25, st.evk); s = near(s, 1.25, st.evk); } else if (look != null) { g.sm = Math.min(1.2, (g.sm || 0) + dt * .28); s = g.sm; o = .05 + .12 * g.sm; } else g.sm = 0;
  F.open.value = near(F.open.value, o * g.mask.lim, dt * 7); F.sw.value = near(F.sw.value, q, dt * 2); F.grin.value = near(F.grin.value, s, dt * 3);
}
function stalker(g, dt) { // walks closer while unwatched, stands still under your eyes
  const fz = st.phase == 'freeze' && st.mode == 'play', T0 = DARK - st.left, o = g.o, c = g.c ??= { x: o.position.x, z: o.position.z, h: 0, v: 0, t: 0 }; if (st.mode == 'title') g.c = null;
  if (fz && g == G.find(q => q.beast) && st.dead > 2 && T0 > 4.4 && T0 < 5.75) { const e = T.MathUtils.smootherstep(T0, 4.75, 5.15), a = me.yaw, D = 1.75 - .5 * e; o.position.set(me.x - Math.sin(a) * D, Math.max(-.72, ground(me.x, me.z)), me.z - Math.cos(a) * D); o.rotation.set(.10 * e, a, 0, 'YXZ'); g.pose(e > .3 ? 'reach' : 'stalk', st.t * 2, 0, dt); g.mask.fx.open.value = 1.7 * e; g.mask.fx.grin.value = 1.2 * e; gaze(g.mask, 1); return; }
  cam.getWorldDirection(fwd); const dx = me.x - c.x, dz = me.z - c.z, d = Math.hypot(dx, dz), seen = -(dx * fwd.x + dz * fwd.z) / (d || 1) > .55, slain = st.mode == 'slain' || st.mode == 'mob', stop = slain ? 3.6 : 2.7;
  c.v = near(c.v, seen && !slain || d < stop || fz || st.mode != 'play' && !slain ? 0 : 2.5, dt * (seen ? 14 : 3)); c.h = lerpA(c.h, Math.atan2(dx, dz), Math.min(1, dt * 2)); c.x += Math.sin(c.h) * c.v * dt; c.z += Math.cos(c.h) * c.v * dt; c.t += dt * c.v * .55;
  for (const [a, b, r] of columns) { const x = c.x - a, z = c.z - b, l = Math.hypot(x, z) || 1; if (l < r + .7) { c.x = a + x / l * (r + .7); c.z = b + z / l * (r + .7); } } for (const [a, b, w, h] of tables) { const x = c.x - a, z = c.z - b, ox = w + .5 - Math.abs(x), oz = h + .5 - Math.abs(z); if (ox > 0 && oz > 0) ox < oz ? c.x += Math.sign(x) * ox : c.z += Math.sign(z) * oz; }
  c.x = T.MathUtils.clamp(c.x, -HX + 1, HX - 1); c.z = T.MathUtils.clamp(c.z, -HZ + 5, HZ - 1.5); o.position.set(c.x, ground(c.x, c.z), c.z); o.rotation.set(0, c.h, 0, 'YXZ'); g.pose('stalk', c.t * 2.2 + g.t, 0, dt); face(g, dt, 0);
}
const v = new T.Vector3(), v2 = new T.Vector3(); let hx = 0, hy = 0;
const lerpA = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
function tickWorld(dt, first) {
  const t = st.dt, fz = st.phase == 'freeze';
  for (const g of G) { if (g.dead) { if (g.mask) gaze(g.prop ? g.prop.children[0] : g.mask, 1, g.mask); continue; } const [x, y, z, a, tilt] = g.f(t); g.o.position.set(x, y, z); g.o.rotation.set(tilt || 0, a, 0, 'YXZ'); g.sh.visible = y >= 0; g.gore.value += (Math.min(.62, st.dead * .085) - g.gore.value) * Math.min(1, dt * .5);
    if (g.beast) { stalker(g, dt); continue; }
    if (g.couple != null) { const q = st.talk; g.av = near(g.av || 0, q && q != g && q.couple === g.couple ? 1 : 0, dt * 3); if (g.av > .01 && G.find(o => o != g && o.couple === g.couple)) { const p = g.o.position, a = me.yaw; p.x += -Math.sin(a - .7) * 1.15 * g.av; p.z += -Math.cos(a - .7) * 1.15 * g.av; } }
    const mm = st.mob, mo = mm && mm.L.find(o => o.g == g); if (mm && mm.g == g) { g.o.position.set(mm.x, mm.y, mm.z); g.o.rotation.set(0, mm.r, 0); g.gore.value = Math.min(1, g.gore.value + (g.jolt || 0) * dt * .5); g.pose(mm.t > EX.stab - .4 ? 'torn' : 'laugh', st.t, null, dt); face(g, dt); continue; }
    if (mo) { const k = mobGuest(mm, mo, dt); if (k) { let lk = null; if (mm.t > mm.E.stop + .5) { lk = Math.atan2(cam.position.x - g.o.position.x, cam.position.z - g.o.position.z) - g.o.rotation.y; lk = Math.atan2(Math.sin(lk), Math.cos(lk)); } g.pose(k, st.t, lk, dt); face(g, dt); continue; } }
    let kd = g.kind; const E = st.evt, ek = st.evk; if (E && !g.beast) { const p = g.o.position, ax = p.x - me.x, az = p.z - me.z, d = Math.hypot(ax, az) || 1; if (E.k == 'gather' && y >= 0 && g != st.talk) { const D = Math.max(Math.min(d, 2.3 + (g.i % 4) * .55), d * (1 - .62 * ek)); p.x = me.x + ax / d * D; p.z = me.z + az / d * D; p.y = Math.max(-.72, ground(p.x, p.z)); g.o.rotation.y = lerpA(g.o.rotation.y, Math.atan2(-ax, -az), ek); if (ek > .15) kd = 'stalk'; } if (E.k == 'laugh' && g != st.talk) { g.o.rotation.y = lerpA(g.o.rotation.y, Math.atan2(-ax, -az), ek); if (ek > .3) kd = 'laugh'; } if (E.k == 'king' && g != st.talk) { g.o.rotation.y = lerpA(g.o.rotation.y, Math.atan2(-p.x, -HZ + 3 - p.z), ek); if (ek > .3) kd = 'bow'; } if (E.k == 'unison' && g != st.talk) { g.o.rotation.y = lerpA(g.o.rotation.y, Math.atan2(me.x - g.o.position.x, me.z - g.o.position.z), ek); if (ek > .3) kd = 'unison'; } }
    if (st.phase == 'freeze' && st.creep && !g.beast && g != st.victim && g != st.killer) { const p = g.o.position, ax = p.x - me.x, az = p.z - me.z, d = Math.hypot(ax, az), D = Math.max(1.45 + (g.i % 4) * .32, d * (1 - st.creep)); if (D < d) { let A = Math.atan2(ax, az); if (X.shadow.visible) { const sA = Math.atan2(X.shadow.position.x - me.x, X.shadow.position.z - me.z), o = Math.atan2(Math.sin(A - sA), Math.cos(A - sA)); if (Math.abs(o) < .5) A = sA + (o < 0 ? -.5 : .5); } p.x = me.x + Math.sin(A) * D; p.z = me.z + Math.cos(A) * D; p.y = Math.max(-.72, ground(p.x, p.z)); g.o.rotation.y = Math.atan2(-ax, -az); kd = 'reach'; } }
    let look = null; const dx = me.x - x, dz = me.z - z; if (fz || st.talk == g || Math.hypot(dx, dz) < (g.owl ? 9 : 3.6) && !g.beast && st.mode == 'play') { look = Math.atan2(me.x - g.o.position.x, me.z - g.o.position.z) - g.o.rotation.y; look = Math.atan2(Math.sin(look), Math.cos(look)); g.lk = g.lk == null ? look : lerpA(g.lk, look, 1); look = g.lk; } if (E && ek > .3 && !g.beast && st.talk != g) { look = null; if (E.k == 'gather' || E.k == 'laugh' || E.k == 'king' && E.t > 4.2) { look = Math.atan2(me.x - g.o.position.x, me.z - g.o.position.z) - g.o.rotation.y; look = Math.atan2(Math.sin(look), Math.cos(look)); } } if (look != null) look = T.MathUtils.clamp(look, g.owl ? -2.75 : -1.75, g.owl ? 2.75 : 1.75); g.pose(kd, kd == 'unison' || kd == 'reach' || kd == 'stalk' ? st.t : t, look, first ? 1 : dt); face(g, dt, look); }
  X.update(dt, me); 
  H.fs.forEach((f, i) => f.scale.set(f.scale.x, f.scale.x * (1.9 + .35 * Math.sin(st.t * 7 + i * 2.1) * Math.sin(st.t * 3.1 + i)), 1)); pts.forEach((p, i) => p.intensity = p.i0 * (i ? .97 + .09 * Math.sin(st.t * 5 + i * 2) * Math.sin(st.t * 2.3 + i) : 1)); { const a = cam.rotation.y, l = pts[4]; l.position.set(cam.position.x + Math.cos(a) * .7 - Math.sin(a) * .3, cam.position.y + .25, cam.position.z - Math.sin(a) * .7 - Math.cos(a) * .3); if (st.mode == 'title') l.intensity = 0; } if (st.dead > 3) pts[0].color.lerp(red, Math.min(1, dt * .3));
  if (first || !touch || (nf & 1)) r.shadowMap.needsUpdate = true;
}
const red = new T.Color('#e01a20'), amber = new T.Color('#ff9c58');
let last = performance.now(), slow = 0, nf = 0;
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now; if (document.hidden) return;
  if (++nf > 40 && raw < .5) { slow += (raw - slow) * .04; if (nf % 90 == 0) { if (slow > .030 && q > .5) { q -= .12; size(); } else if (slow < .0145 && q < 1 && !touch) { q += .06; size(); } } }
  step(dt);
}
function step(dt) {
  st.t += dt; U.uT.value = st.t; const fz = st.phase == 'freeze'; st.ts += ((fz ? 0 : st.talk || st.book ? .1 : st.mob ? .06 : 1) - st.ts) * (1 - Math.exp(-dt * 4)); st.dt += dt * st.ts;
  if (st.mode == 'play' && !st.talk && !st.book) { move(dt); rules(dt); }
  if (st.mode == 'mob') mobRules(dt); if (st.mode == 'slain') slainRules(dt);
  if (st.talk) { v.setFromMatrixPosition(st.talk.head.matrixWorld); const dx = v.x - me.x, dz = v.z - me.z, k = 1 - Math.exp(-dt * 5); me.yaw = lerpA(me.yaw, Math.atan2(-dx, -dz), k); me.pitch += (Math.atan2(v.y - cam.position.y - .47, Math.hypot(dx, dz)) - me.pitch) * k; }
  st.gore = Math.max(0, st.gore - dt * .16); st.blood += (Math.min(1, st.dead / 7) - st.blood) * Math.min(1, dt * .35); U.uBlood.value = st.blood; P.u.gore.value = Math.min(1, st.gore);
  U.uBoil.value.set(.012 * Math.sin(st.t * .7), .012 * Math.cos(st.t * .53)); tickWorld(dt);
  for (let i = 0; i < NF; i++) { if (fz) break; fpos[i * 3 + 1] -= dt * (.12 + (i % 7) * .05); fpos[i * 3] += Math.sin(st.t + i) * dt * .12; if (fpos[i * 3 + 1] < 0 || Math.hypot(fpos[i * 3] - cam.position.x, fpos[i * 3 + 1] - cam.position.y, fpos[i * 3 + 2] - cam.position.z) < 1.4) { fpos[i * 3] = rr(-HX, HX); fpos[i * 3 + 1] = rr(5, 10); fpos[i * 3 + 2] = rr(-HZ, HZ); } } fg.attributes.position.needsUpdate = true;
  for (const s of shards) { s.o.rotation.y = Math.atan2(cam.position.x - s.o.position.x, cam.position.z - s.o.position.z) + .25 * Math.sin(st.t * .9 + s.i); s.o.rotation.z = .12 * Math.sin(st.t * .63 + s.i * 2); }
  // The king: laughs through the dance, stares when it stops.
  st.dark += ((st.phase == 'freeze' && st.mode == 'play' ? 1 : 0) - st.dark) * (1 - Math.exp(-dt * 12)); P.u.dark.value = st.dark * .87 * (1 - Math.min(1, st.flash * 1.3));
  const open = st.phase != 'dance' || st.mode == 'over' ? 1 : 0; H.head.getWorldPosition(v); v2.set(cam.position.x - v.x, cam.position.y - v.y, cam.position.z - v.z); const ay = Math.atan2(v2.x, v2.z), ax = -Math.atan2(v2.y, Math.hypot(v2.x, v2.z)), k = 1 - Math.exp(-dt * 7);
  hy += ((open ? T.MathUtils.clamp(ay, -1.1, 1.1) : .35 * Math.sin(st.dt * .8)) - hy) * k; hx += ((open ? T.MathUtils.clamp(ax, -.2, .6) : -.22 + .09 * Math.sin(st.dt * 5)) - hx) * k; H.head.rotation.set(hx, hy, open ? 0 : .12 * Math.sin(st.dt * 1.1));
  H.rays.rotation.z = .06 * Math.sin(st.dt * .5);
  if (st.mode == 'title') { const a = st.t * .05; cam.position.set(-3.4 + Math.sin(a) * 1.2, 2.1, 12.4); cam.rotation.set(.12, -.2 + .1 * Math.sin(a * 1.7), .07 + .03 * Math.sin(st.t * .4), 'YXZ'); }
  else if (st.mode != 'over') { const bo = Math.sin(me.bob) * .035 * Math.min(1, me.sp / 2); cam.position.set(me.x, me.y + 1.66 + bo, me.z); cam.rotation.set(me.pitch, me.yaw, fz ? 0 : .035 * Math.sin(st.dt * .9) + .02 * Math.sin(st.dt * 2.3), 'YXZ'); }
  if (st.mob) st.mob.you ? st.mode == 'slain' && slainCam(dt) : mobCam(dt);
  if (st.mode == 'end') { st.mob.t += dt; st.end += dt; const e = st.end, k = st.killer, F = st.fallen;
    if (e > 2.5) st.decay = Math.min(1.1, st.decay + dt * .16); if (e > 6.5) st.gone = Math.min(1, st.gone + dt * .24); if (e > 6.5 && !st.rung) { st.rung = 1; music.hit('end'); $('say').classList.add('off'); }
    if (st.gone >= 1) { S.remove(F); finish('범인 검거', `범인은 ${josa(k.name, '이었습니다', '였습니다')}. ${st.c.motive}. ${josa(nm(st.c.breaker), '이', '가')} 그의 알리바이를 무너뜨렸고, ${josa(nm(st.c.lover), '은', '는')} 그저 사랑 때문에 거짓말했습니다. 희생자는 ${st.dead}명입니다.`, '다른 무도회로'); } }
  director(dt); U.uDecay.value = st.decay; P.u.melt.value = st.melt * st.melt; P.u.gone.value = st.gone; P.render(S, cam);
}
$('go').onclick = () => { reset(); G.forEach(g => { if (g.half) g.half.visible = true; }); pts[0].color.copy(amber); tickWorld(0, 1); { const g = st.first; g.f0 ??= g.f; g.o.position.set(-1.1, 0, 14.2); g.o.rotation.set(0, 2.2, 0); g.o.updateMatrixWorld(true); die(g, 'head'); X.update(1.2); for (let i = 0; i < 30; i++) X.update(.2); X.p.fill(-50); st.gore = 0; } st.mode = 'play'; music.start(); music.decay = 0; music.on = true; $('top').classList.add('off'); $('hud').classList.remove('off'); $('big').classList.add('off'); say('첫 희생자가 문 앞에 전시되어 있다. 가까이 가서 시신을 살펴라.', 8000); $('bar').firstChild.style.width = 0; $('go').blur(); };

(async () => {
  try {
    const L = new GLTFLoader(), M = {}, N = ['people', 'wash', 'seated', 'androm', 'candle', 'bust', 'flesh']; let n = 0; const TL = new T.TextureLoader(), sk = TL.loadAsync('./models/skin.jpg'), cl = TL.loadAsync('./models/cloth.jpg');
    await Promise.all(N.map(async k => { M[k] = (await L.loadAsync('./models/' + k + '.glb')).scene; $('go').textContent = `촛불을 켜는 중 ${++n}/${N.length}`; }));
    setFlesh(M.flesh, await sk); setPeople(M.people, await cl); $('go').textContent = '무덤을 여는 중'; await new Promise(f => setTimeout(f, 30)); H = buildHall(S, M);
    $('go').textContent = '손님을 부르는 중'; await new Promise(f => setTimeout(f, 30)); G = buildGuests(S, M);
    shards = H.relics.map((o, i) => ({ i, o, on: true }));
    X = new Gore(S, [...G, G.you]);
    reset(); tickWorld(0, 1); r.compile(S, cam); READY = true; $('go').disabled = false; $('go').textContent = '성당 안으로 들어간다'; window.GAME = { lose, st: () => st, execute, die, act, murder, talk, book, verdict, closeAll, X, me, step, G, H, shards, cam, P, rules }; window.READY = true;
    last = performance.now(); if (!location.search.includes('hold')) requestAnimationFrame(frame); else step(.01);
  } catch (e) { console.error(e); $('go').textContent = '불러오지 못했습니다'; $('story').textContent = '이 브라우저에서 3D 화면을 열지 못했습니다. 새로고침하거나 다른 브라우저로 열어 주세요.'; }
})();
