import { Stage, unpack, raw } from './engine.js';
import { Puppet, Troupe, BIT } from './puppets.js';
import { Show, WAYS } from './show.js';
const $ = i => document.getElementById(i), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
// Things on the street that are not people. Boxes are on the 2400x1350 plate.
const STREET = [
  { id: 'door', name: '노란 문', box: [240, 0, 610, 540], text: '노란 문. 문고리만 반질반질하다. 잠겨 있다.' },
  { id: 'pot', name: '제라늄', box: [670, 170, 915, 540], text: '제라늄. 흙이 젖어 있다. 누가 방금 물을 줬다.' },
  { id: 'window', name: '창문', box: [1095, 0, 1440, 420], text: '커튼이 쳐져 있다. 안에서 텔레비전 소리가 난다.' },
  { id: 'board', name: '게시판', box: [1528, 152, 1836, 502], text: '아이들 그림. 제일 최근 것이 11년 전이다.' },
  { id: 'shop', name: '책방', box: [1970, 70, 2400, 720], text: '불은 켜져 있다. 책등에 제목이 하나도 없다.' }];
const EYE = [.2, 4.35, 17], TILT = -Math.atan(.63 / 17), onWall = (x, y, z = -4.9) => { const F = 3186.67, d = EYE[2] - z; return [EYE[0] + (x - 1200) / F * d, EYE[1] - ((y - 675) / F - Math.tan(TILT)) * d, z]; };
// The other sets on this stage. Things are [x0, y0, x1, y1, z] in the set itself; low: how deep the friends stand behind the counter.
const LOW = { band: .55, nubi: -.48, chuk: .62, bang: -.34, yeong: -.36, nugu: .62 };
const PLACES = {
  street: { name: '벽돌 골목', things: STREET },
  kitchen: { name: '부엌', low: LOW, things: [
    { id: 'fridge', name: '냉장고', at: [-9.4, 1.6, -5.7, 8.4, -2.6], text: '냉장고. 안에 불이 켜져 있다고 여섯 명 모두 말한다. 아무도 열어 본 적은 없다.' },
    { id: 'sky', name: '창문', at: [-3.0, 5.9, 1.2, 9.6, -4.9], text: '창밖은 그림이다. 오늘도 맑다.' },
    { id: 'stew', name: '냄비', at: [2.2, 3.0, 3.7, 4.6, -3.6], text: '냄비. 뚜껑이 따뜻하다. 불은 꺼져 있다.' },
    { id: 'plates', name: '접시', at: [2.4, 6.8, 9.2, 8.6, -4.5], text: '접시는 여섯 장이다. 그 위의 컵은 일곱 개다.' },
    { id: 'cake', name: '케이크', at: [-1.6, 1.35, .15, 2.8, 2.4], text: '초가 하나 꽂혀 있다. 누구 생일이냐고 물으면 다들 웃는다.' }] },
  classroom: { name: '교실', low: LOW, things: [
    { id: 'board', name: '칠판', at: [-3.5, 4.9, 3.7, 8.5, -4.8], text: '6 빼기 1. 답을 쓰는 칸만 깨끗하다.' },
    { id: 'garden', name: '창문', at: [-9.2, 4.4, -4.9, 9.4, -4.8], text: '나무 한 그루가 보인다. 바람이 불어도 가만히 있다.' },
    { id: 'clock', name: '시계', at: [4.7, 6.7, 6.5, 8.5, -4.8], text: '열한 시. 수업이 끝나려면 아직 멀었다. 어제도 열한 시였다.' },
    { id: 'bags', name: '사물함', at: [5.7, .2, 10.4, 3.5, -3.6], text: '가방이 여섯 개다. 이름표 하나는 비어 있다.' },
    { id: 'globe', name: '지구본', at: [-1.35, 1.35, -.1, 2.75, 2.4], text: '한참을 돌려 봐도 여기는 나오지 않는다.' }] },
  laundry: { name: '빨래방', low: LOW, things: [
    { id: 'eyes', name: '가운데 세탁기', at: [.35, 1.2, 3.05, 4.7, -3.1], text: '돌지 않는 세탁기. 눈이 마주쳤다. 먼저 피한 건 이쪽이다.' },
    { id: 'lsign', name: '간판', at: [-4.1, 5.85, 2.7, 7.6, -4.7], text: "'어머! 깨끗한 빨래방'. 전구는 한 번도 나간 적이 없다." },
    { id: 'price', name: '가격표', at: [4.2, 5.85, 6.9, 8.0, -4.8], text: '얼룩은 1달러, 비밀은 2달러. 기억은 무료다.' },
    { id: 'noclock', name: '시계', at: [-7.0, 6.1, -5.2, 7.8, -4.8], text: '바늘이 없다. 다 되면 알려 준다고 한다.' },
    { id: 'basket', name: '빨래 바구니', at: [-1.65, 1.35, .25, 2.6, 2.4], text: '아직 젖어 있다. 전부 같은 사람 옷이다.' }] },
  waiting: { name: '대기실', low: LOW, things: [
    { id: 'door', name: '진료실', at: [-8.3, .6, -5.0, 7.4, -4.8], text: "'진료 중'. 안에서는 아무 소리도 나지 않는다." },
    { id: 'number', name: '번호판', at: [-7.85, 7.7, -5.45, 8.9, -4.7], text: '지금 부르는 번호는 7번이다. 기다리는 사람은 여섯이다.' },
    { id: 'posters', name: '포스터', at: [-4.15, 5.6, 3.3, 8.36, -4.8], text: '웃으면 도움이 됩니다. 아프면 말하세요. 당신은 이미 다 나았습니다.' },
    { id: 'fish', name: '어항', at: [4.6, 4.3, 9.2, 7.3, -2.9], text: '종이 물고기 세 마리. 먹이는 매일 조금씩 줄어든다.' },
    { id: 'ticket', name: '번호표 기계', at: [3.1, 1.35, 4.5, 2.6, 2.6], text: '뽑지 말라고 적혀 있다. 한 장이 벌써 나와 있다.' }] } };
let here = 'street', moving = false; const kept = {};
const ORDER = ['band', 'chuk', 'nugu', 'yeong', 'bang', 'nubi'], WALL = 21.9;
const set = Object.assign({ vol: .9, chat: .5, film: false, time: true, adult: false, calm: matchMedia('(prefers-reduced-motion: reduce)').matches }, (() => { try { return JSON.parse(localStorage.getItem('hlw-set')) || {}; } catch { return {}; } })());
const keep = () => { try { localStorage.setItem('hlw-set', JSON.stringify(set)); } catch { } };
let P, LINES, MOUTH, stage, view, mode = 'title', target = null, cw = 1, ch = 1, now = 0, last = 0, pan = 0, ptr = { x: 0, y: 0, t: -99 }, drag = null, asked = new Set(), typing = null, showAll = false, paused = false, AC, bus, amb, clips = {}, nextMutter = 1.5, jolt = 0, lastKey = false;
let who = {}, troupe; const spots = [], cam = { e: null, l: null, f: 16, b: 1, up: 0 };

// ---------------------------------------------------------------- loading
const picture = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => i.decode().then(() => ok(i), () => ok(i)); i.onerror = () => no(new Error(u)); i.src = u; }), twice = f => f().catch(f);
const checked = n => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = n; x.fillStyle = '#ded5c0'; x.fillRect(0, 0, n, n); x.fillStyle = 'rgba(176,34,28,.62)'; for (let i = 0; i < 4; i++) { x.fillRect(i * n / 4, 0, n / 8, n); x.fillRect(0, i * n / 4, n, n / 8); } return c; };   // gingham, woven here
const cut = (im, w, h) => { if (im.width === w && im.height === h) return im; const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); return c; };   // a small screen gets small cloth
const FLUFF = { fleece: [.8, .022, .0011], sweater: [1.9, .075, .0019], cardi: [1.9, .080, .0019], tweed: [1.2, .050, .0016], stripes: [.45, .035, .0012], cord: [.6, .035, .0013], denim: [.4, .030, .0012], trousers: [.25, .03, .0012], plaid: [.6, .035, .0014], knit: [1.6, .060, .0017], felt: [.5, .030, .0011] };   // how much each cloth sheds: [amount, length, thickness]
function lint(j, v, ix, hs, hc, hb, n) { // loose fibres standing off the cloth, and the odd thread end: what a lamp from behind picks out first
  if (!n) return { hs, hc, hb }; const K = j.knots, D = new DataView(v.buffer, v.byteOffset), T = ix.length / 3, P = (q, o, c) => D.getInt16(q * 32 + o + c * 2, true) / 32767 * 4, kind = j.mats.map(m => FLUFF[m.name]), tri = [], sum = []; let S = 0;
  for (let t = 0; t < T; t++) { const [a, b, c] = [ix[t * 3], ix[t * 3 + 1], ix[t * 3 + 2]], f = kind[v[a * 32 + 19]]; if (!f || v[a * 32 + 23] < 40) continue; const e = [0, 1, 2].map(k => P(b, 0, k) - P(a, 0, k)), g = [0, 1, 2].map(k => P(c, 0, k) - P(a, 0, k)), A = Math.hypot(e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]) * f[0]; if (A > 0) { S += A; tri.push(t); sum.push(S); } }
  let s = 977 + j.name.length * 31 + j.verts; const R = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, o = hs.length / 4 / K, H = new Int16Array(hs.length + n * K * 4), C = new Uint8Array(hc.length + n * 4), B = new Uint8Array(hb.length + n * 2); H.set(hs); C.set(hc); B.set(hb);
  for (let q = 0; q < n; q++) { const x = R() * S; let lo = 0, hi = sum.length - 1; while (lo < hi) { const m = lo + hi >> 1; sum[m] < x ? lo = m + 1 : hi = m; } const t = tri[lo], a = ix[t * 3], b = ix[t * 3 + 1], c = ix[t * 3 + 2], u = Math.sqrt(R()), w = R(), W = [1 - u, u * (1 - w), u * w], f = kind[v[a * 32 + 19]], at = k => P(a, 0, k) * W[0] + P(b, 0, k) * W[1] + P(c, 0, k) * W[2], nm = k => D.getInt8(a * 32 + 16 + k) / 127, L = f[1] * (.35 + R() * R() * 2.2), d = [0, 1, 2].map(k => nm(k) * .9 + (R() - .5) * 1.3), y = [0, 1, 2].map(() => (R() - .5) * 1.8), bow = (R() - .5) * 2, ao = v[a * 32 + 23] / 255; let bn = 0; for (let k = 1; k < 4; k++) if (v[a * 32 + 28 + k] > v[a * 32 + 28 + bn]) bn = k;
    for (let k = 0; k < K; k++) { const z = k / (K - 1), i = ((o + q) * K + k) * 4; for (let e = 0; e < 3; e++) H[i + e] = clamp((at(e) + nm(e) * .004 + (d[e] * z + y[e] * z * z * .8 + bow * d[(e + 1) % 3] * Math.sin(z * 5) * .25) * L) / 4, -1, 1) * 32767; H[i + 3] = ao * 32767; }
    const m = j.mats[v[a * 32 + 19]], own = m.name === 'fleece' || m.dyed, g = own ? 0 : m.bands ? m.bands[Math.floor(R() * m.bands.length)].slice(1) : m.tint || [.5, .45, .4]; for (let e = 0; e < 3; e++) C[(o + q) * 4 + e] = clamp((own ? v[a * 32 + 20 + e] / 255 : Math.sqrt(g[e])) * 1.12 + .03, 0, 1) * 255; C[(o + q) * 4 + 3] = f[2] * (.7 + R() * .7) / .064 * 255; B[(o + q) * 2] = v[a * 32 + 24 + bn]; B[(o + q) * 2 + 1] = 2; }
  return { hs: H, hc: C, hb: B, strands: o + n };
}
async function friend(j, look, yarn, fine) { // buffers and dyes of one puppet
  const [v, i, hs, hc, hb] = await Promise.all([j.v, j.i, j.hs, j.hc, j.hb].map(unpack)), m0 = new Float32Array(64), m1 = new Float32Array(64), m2 = new Float32Array(64), pal = new Uint8Array(1024 * 16 * 4), e = c => Math.sqrt(clamp(c, 0, 1)) * 255;
  j.mats.forEach((m, k) => { const fl = m.name === 'fleece', lay = fl ? 0 : look.cloth.indexOf(m.cloth), pic = m.cloth === 'print' ? 1 : m.name === 'plaid' ? 0 : m.check ? 2 : -1, bump = fl ? look.span.nap * 1.5 : (m.bump || 0) * (look.span[m.cloth] || .5); m0.set([lay, fl ? .92 : m.scale || 1, bump, m.con ?? 1], k * 4); m1.set([m.name === 'eye' ? .36 : m.coat ? .14 : m.rough, m.name === 'eye' ? .5 : m.coat ? .7 : m.spec, fl ? .34 : m.name === 'eye' ? .5 : m.name === 'mouth' ? .2 : .14, fl ? 2 : m.dyed ? 1 : pic >= 0 ? 3 : 0], k * 4); m2.set([0, 0, m.metal ? 10 : 0, pic], k * 4); for (let x = 0; x < 1024; x++) { let c = m.tint || m.base; if (m.bands) for (const b of m.bands) if (x / 1024 >= b[0]) c = b.slice(1); pal.set([e(c[0]), e(c[1]), e(c[2]), 255], (k * 1024 + x) * 4); } });
  const ix = j.verts < 65536 ? new Uint16Array(i.buffer) : new Uint32Array(i.buffer), F = lint(j, v, ix, new Int16Array(hs.buffer), hc, hb, fine);
  const ix4 = k => j.mats.findIndex(m => m.name === k), [w, h, d] = j.size || [1, 1, 1], E = j.eye || [[0, 9, 0, .1], [0, 9, 0, .1]]; j.glass = [ix4('eye'), ix4('pupil')]; j.eyev = E.flat(); j.nspot = (j.spots || []).length; j.spotv = Float32Array.from({ length: 32 }, (_, k) => (j.spots || []).flat()[k] || 0); j.rosy = E.flatMap(([x, y, z, q]) => [x * 1.62, y - q * 1.75, z * .72, j.size ? .55 : 0]); j.skull = [w * .92 + .03, h * .86 + .03, d * .96 + .03, .16, w * (j.jowl || 1.04) + .03, h * .72 + .03, d + .03, -.17];
  return { ...j, v, i: ix, ...F, m0, m1, m2, pal, yarn, sh: new Float32Array((look.sh[j.name] || look.sh.bang).flat()) };
}
async function load() {
  let done = 0; const bar = $('load').firstElementChild, all = 33, tick1 = x => { bar.style.width = ++done / all * 100 + '%'; return x; }, j = u => twice(() => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); })).then(tick1), im = n => twice(() => picture(`3d/${n}.webp`)).then(tick1), small = Math.min(screen.width, screen.height) < 700, n = small && devicePixelRatio < 2.5 ? 512 : 1024;
  const [L, lines, mouth, look, set, soft, studio, props3, ep] = await Promise.all([j('stage.json'), j('lines.json'), j('mouth.json'), j('3d/look.json'), j('3d/set.json'), j('3d/soft.json'), j('3d/studio.json'), j('3d/props.json'), j('ep1.json')]); P = L; LINES = lines; MOUTH = mouth; const [lut, lit, sun, c0, c1, ...cl] = await Promise.all(['lut', 'light', 'sun', 'c_boucle', 'c_print', ...look.cloth].map(im)); const half = d => new Uint16Array(raw(d).buffer);
  const D = { look, lut, lit, sun, cloth: cl.map(i => cut(i, n * 2, n)), dye: [c0, c1].map(i => cut(i, n, n)), env: look.env.map(e => ({ w: e.w, h: e.h, px: half(e.d) })), pup: {} }; for (const [k, o] of [['set', set], ['soft', soft], ['studio', studio]]) { const [v, i] = await Promise.all([unpack(o.v), unpack(o.i)]); D[k] = { n: o.n, fur: o.fur, lamps: o.lamps, near: o.near, v, i: new Uint32Array(i.buffer) }; } D.weave = [look.cloth.indexOf('polar_fleece'), .92, .55, 1.6]; D.dye.push(checked(n)); EP = ep; D.home = true; kept.street = { set: D.set, soft: D.soft, lit, sun, home: true };
  await Promise.all(ORDER.map(async k => { const [a, y] = await Promise.all([j(`3d/${k}.json`), im('yarn_' + k)]); D.pup[k] = await friend(a, look, y, small ? 0 : Math.round(26000 / Math.max(9, a.knots))); })); D.pup.things = await friend(props3, look, D.pup.bang.yarn, small ? 0 : 1500); stage = new Stage($('cv'), D); if (small) { LV = POCKET; low = 2; stage.first = false; level(1); } await $('sign').decode().catch(() => { });
  for (const n of ORDER) who[n] = new Puppet(n, D.pup[n]); troupe = new Troupe(ORDER.map(n => who[n])); sink(true); troupe.hush = () => { for (const n of ORDER) hush(n); nextMutter = now + 2.6; if (amb) amb.gain.setTargetAtTime(.01, AC.currentTime, .05); }; troupe.wake = () => { if (amb) amb.gain.setTargetAtTime(.10, AC.currentTime, .4); }; troupe.bump = (p, q) => { jolt = 1; thud((q.X + p.X) / 12); };
  build(); setTimeout(() => { reel('talk'); reel('e1'); }, 400); $('load').hidden = true; $('sign').hidden = $('menu').hidden = false; requestAnimationFrame(tick);
}
const sink = on => { for (const n of ORDER) { const w = who[n]; w.sink = on ? { band: -.75, chuk: -.75, nugu: -.9, yeong: -.55, bang: -.6, nubi: -.25 }[n] : 0; if (!on) { w.play = null; w.wait = rnd(0, .25); w.hand('up'); w.kick({ ry: 3, arms: 5 }); w.look('you'); } } };   // under the sign they wait crouched
// ---------------------------------------------------------------- the lights go out, the set changes, the lights come on
async function props(k) { // what a set is made of; fetched once
  if (kept[k]) return kept[k]; const j = u => twice(() => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); })), un = async o => { const [v, i] = await Promise.all([unpack(o.v), unpack(o.i)]); return { n: o.n, fur: o.fur, v, i: new Uint32Array(i.buffer) }; };
  const [set, soft, lit, sun] = await Promise.all([j(`3d/${k}/set.json`).then(un), j(`3d/${k}/soft.json`).then(un), ...['light', 'sun'].map(n => twice(() => picture(`3d/${k}/${n}.webp`)))]); await Promise.all([lit.decode?.(), sun.decode?.()].map(q => q?.catch(() => { }))); return kept[k] = { set, soft, lit, sun, home: false };
}
let gel = { v: 0, to: 0 }, EP, show = null;
async function travel(k) {
  if (moving || k === here) return; moving = true; $('hud').hidden = $('spots').hidden = true; for (const n of ORDER) hush(n); nextMutter = now + 99; clack(-.4); gel.to = 1; const t = now;
  try { const [R] = await Promise.all([props(k), new Promise(ok => setTimeout(ok, 620))]); here = k; stage.stand(R); for (const n of ORDER) { const w = who[n]; w.spot = [w.d.spot[0], PLACES[k].low?.[n] ?? w.d.spot[1], w.d.spot[2]]; w.play = null; w.wait = rnd(0, .3); w.look(pick(['you', 'sky', 'floor'])); w.kick({ ry: 2.4, arms: 4 }); } pan = 0; $('cv').setAttribute('aria-label', `${PLACES[k].name}. 손인형 여섯이 서 있다`); await new Promise(ok => setTimeout(ok, 260)); }
  catch (e) { console.error(e); $('where').textContent = '세트를 불러오지 못했다. 다시 눌러 보자.'; }
  clack(.4); gel.to = 0; moving = false; if (here === k) $('where').textContent = PLACES[k].name; $('where').classList.add('on'); setTimeout(() => $('where').classList.remove('on'), 2200); nextMutter = now + 1; if (mode === 'play') { $('hud').hidden = $('spots').hidden = false; }
}
function clack(x) { if (!AC) return; thud(x); setTimeout(() => thud(x * .5), 90); }   // the big switch
function map() { // which set next
  $('trip').hidden = false; paused = true; $('list').replaceChildren(...Object.entries(PLACES).map(([k, p]) => { const b = document.createElement('button'), i = new Image(), s = document.createElement('span'); s.textContent = p.name; i.alt = ''; twice(() => picture(`img/${k}.webp`)).then(q => { i.src = q.src; }, () => { }); b.append(i, s); b.disabled = k === here; if (k === here) b.setAttribute('aria-current', 'true'); b.onclick = () => { unmap(); travel(k); }; return b; })); $('list').querySelector('button:not(:disabled)').focus({ preventScroll: true });
}
const unmap = () => { $('trip').hidden = true; paused = false; };
// ---------------------------------------------------------------- sound
function audio() {
  if (AC) return AC.resume(); try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } bus = AC.createGain(); const c = AC.createDynamicsCompressor(); bus.connect(c); c.connect(AC.destination); street();
  bring('talk', Object.keys(MOUTH).filter(k => !k.includes('_e1_')));
}
const reels = {}, reel = n => reels[n] ||= Promise.all([fetch(`snd/${n}.json`).then(r => r.json()), fetch(`snd/${n}.mp3`).then(r => r.arrayBuffer())]).catch(e => { console.warn('reel', e); delete reels[n]; return null; });   // all the voices of one kind on one reel
async function bring(n, keys) { // and only the lines that are about to be said are unwound
  const r = await reel(n); if (!r || !AC) return; const [J, b] = r, Q = keys.filter(k => J[k] && !clips[k]), go = async () => { while (Q.length) { const k = Q.shift(), [o, l] = J[k]; if (n === 'e1' && !near.has(k)) continue; try { clips[k] = await AC.decodeAudioData(b.slice(o, o + l)); } catch { } } }; await Promise.all([go(), go(), go()]);
}
let near = new Set();
function street() { // a quiet afternoon: air
  const n = AC.sampleRate * 4, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); let y = 0; for (let i = 0; i < n; i++) { y = y * .985 + (Math.random() * 2 - 1) * .06; d[i] = y * Math.min(1, i / 4000, (n - i) / 4000); } const s = AC.createBufferSource(), f = AC.createBiquadFilter(); amb = AC.createGain(); s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = 620; amb.gain.value = .10; s.connect(f); f.connect(amb); amb.connect(bus); s.start();
}
function thud(x) { if (!AC || !set.chat) return; const n = AC.sampleRate * .16, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); let y = 0; for (let i = 0; i < n; i++) { y = y * .93 + (Math.random() * 2 - 1) * .3; d[i] = y * Math.exp(-i / n * 7); } const s = AC.createBufferSource(), g = AC.createGain(), p = AC.createStereoPanner?.(); s.buffer = b; g.gain.value = .5 * set.chat; s.connect(g); if (p) { p.pan.value = clamp(x, -.8, .8); g.connect(p); p.connect(bus); } else g.connect(bus); s.start(); }
function beep(f, d = .1, g = .12, type = 'sine', t = 0, to = 0) { if (!AC) return; const o = AC.createOscillator(), a = AC.createGain(), T = AC.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, T); if (to) o.frequency.exponentialRampToValueAtTime(to, T + d); a.gain.setValueAtTime(0, T); a.gain.linearRampToValueAtTime(g * set.vol, T + .006); a.gain.exponentialRampToValueAtTime(.0004, T + d); o.connect(a); a.connect(bus); o.start(T); o.stop(T + d + .02); }
function hiss(d, f, g, t = 0, q = .8) { if (!AC) return; const n = Math.ceil(AC.sampleRate * d), b = AC.createBuffer(1, n, AC.sampleRate), x = b.getChannelData(0), s = AC.createBufferSource(), a = AC.createGain(), l = AC.createBiquadFilter(); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 5); s.buffer = b; l.type = 'bandpass'; l.frequency.value = f; l.Q.value = q; a.gain.value = g * set.vol; s.connect(l); l.connect(a); a.connect(bus); s.start(AC.currentTime + t); }
const click = () => { hiss(.03, 2400, .5); beep(180, .05, .1, 'square'); }, toy = (m, t, d = .5, g = .10) => { const f = 440 * 2 ** ((m - 69) / 12); beep(f, d, g, 'triangle', t); beep(f * 2.01, d * .6, g * .35, 'sine', t); beep(f * 5.4, .06, g * .25, 'sine', t); };   // a toy piano
const bars = d => { beep(1000, d, .05); }, tune = (N, k, g) => { let t = 0; for (const [m, l] of N) { if (m) toy(m, t * k, .7, g); t += l; } };
const SFX = {
  hit() { thud(-.1); hiss(.12, 380, 1.3); beep(150, .16, .34, 'sine', 0, 52); }, flop() { hiss(.32, 700, .5); }, pop() { beep(300, .09, .2, 'sine', 0, 900); }, ding() { toy(88, 0, 1.1, .12); toy(93, .12, 1.2, .08); }, creak() { for (let i = 0; i < 7; i++) beep(150 + i * 19 + Math.random() * 30, .07, .05, 'sawtooth', i * .07); }, click,
  pick() { click(); hiss(.05, 1200, .5, .08); }, ring() { for (let r = 0; r < 2; r++) for (let i = 0; i < 14; i++) beep(i % 2 ? 1180 : 1410, .10, .06, 'triangle', r * 1.0 + i * .045); }, clap() { for (let i = 0; i < 90; i++) hiss(.03, 1100 + Math.random() * 1500, .22 + Math.random() * .3, .05 + Math.random() * 2.1, 1.2); },
  jingle() { tune([[72, 1], [76, 1], [79, 1], [84, 2], [81, 1], [79, 2], [77, 1], [76, 1], [74, 1], [79, 2], [72, 3]], .155, .085); tune([[48, 4], [53, 4], [55, 4], [48, 4]], .155, .06); },
  song(n) { n === 2 ? (tune([[67, 2], [64, 2], [67, 2], [64, 2], [65, 2], [62, 2], [60, 4]], .26, .06)) : (tune([[72, 1], [72, 1], [79, 1], [79, 1], [81, 1], [79, 1], [76, 2], [77, 1], [76, 1], [74, 1], [74, 1], [72, 3]], .25, .07), tune([[48, 2], [55, 2], [53, 2], [48, 2], [50, 2], [55, 2], [48, 3]], .25, .05)); }
};
function voice(k, gain, x, wire) { const c = { stop() { } }; if (!AC || !clips[k] || gain <= 0) return c; const s = AC.createBufferSource(), g = AC.createGain(), p = AC.createStereoPanner?.(); s.buffer = clips[k]; g.gain.value = gain * (wire ? 2.2 : 1); if (wire) { const h = AC.createBiquadFilter(); h.type = 'bandpass'; h.frequency.value = 1500; h.Q.value = .9; s.connect(h); h.connect(g); } else s.connect(g); if (p) { p.pan.value = clamp(x, -.8, .8); g.connect(p); p.connect(bus); } else g.connect(bus); s.start(); return { stop() { g.gain.setTargetAtTime(0, AC.currentTime, .03); s.stop(AC.currentTime + .2); } }; }
function speak(n, line, gain) { const w = who[n], s = MOUTH[`${n}_${line}`] || ''; w.voice?.stop(); w.voiceover(s, now); w.voice = voice(`${n}_${line}`, gain, w.X / 9); window.__said?.push([now, `${n}_${line}`, gain, w.X / 9]); return s.length / 30; }
const hush = n => { const w = who[n]; w.voice?.stop(); w.shut(); w.cap?.classList.remove('on'); };
function gossip() { // nobody waits for anybody to finish
  for (const n of ORDER) if (!who[n].say) who[n].cap.classList.remove('on'); if (mode !== 'play' || target || now < nextMutter || paused || troupe.still > 0) return; const on = ORDER.filter(n => who[n].say), free = ORDER.filter(n => !who[n].say && who[n].J.ry.x > -.6 && who[n].J.ry.t > -.6); if (on.length > 1 || !free.length) { nextMutter = now + .3; return; }
  const n = pick(free.filter(n => n !== gossip.last)) || free[0], w = who[n], k = w.turn = ((w.turn ?? Math.floor(rnd(0, 4))) + 1) % LINES[n].mutter.length; gossip.last = n; w.to = on.length ? who[on[0]] : pick([null, troupe.next(w)]); const t = speak(n, 'm' + k, set.vol * set.chat); w.cap.textContent = LINES[n].mutter[k]; w.cap.classList.add('on'); nextMutter = now + t * rnd(.45, .95) + rnd(0, .4);
}
// ---------------------------------------------------------------- what can be pressed
function build() {
  const add = (o, name, act) => { const b = document.createElement('button'), t = document.createElement('div'); b.className = 'spot'; b.setAttribute('aria-label', name); t.className = 'tag'; t.textContent = name; $('spots').append(b); $('over').append(t); const s = { ...o, b, t, name, on: false }; if (o.at?.[4] > 2) b.style.zIndex = 90; b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') s.on = true; }); b.addEventListener('pointerleave', () => { s.on = false; }); b.addEventListener('focus', () => { s.on = b.matches(':focus-visible'); }); b.addEventListener('blur', () => { s.on = false; }); b.addEventListener('click', () => { if (!drag?.moved) act(); }); spots.push(s); };
  for (const [k, p] of Object.entries(PLACES)) for (const o of p.things) { if (o.box) { o.a = onWall(o.box[0], o.box[1]); o.b = onWall(o.box[2], o.box[3]); } else { const [x0, y0, x1, y1, z] = o.at; o.a = [x0, y1, z]; o.b = [x1, y0, z]; } add({ ...o, place: k, dist: o.at ? 16.9 - o.at[4] : WALL }, o.name, () => inspect(o)); }
  for (const n of ORDER) { const w = who[n]; add({ id: n, who: n }, LINES[n].name, () => meet(n)); w.cap = document.createElement('div'); w.cap.className = 'mut'; $('over').append(w.cap); }
}
function place() {
  const free = mode === 'play' && !target, at = p => stage.at(p, cw, ch); for (const s of spots) { if (s.place) { const off = s.place !== here; s.b.hidden = off; if (off) { s.t.classList.remove('on'); continue; } } let x0, y0, x1, y1; if (s.who) { const w = who[s.who], c = at(w.head.slice(12, 15)), t = at(w.crown), k = cw / view.w * P.foc / c[2]; x0 = c[0] - k * .95; x1 = c[0] + k * .95; y0 = Math.min(t[1], c[1] - k * .8); y1 = Math.min(c[1] + k * 2.6, ch + 200); s.b.style.zIndex = Math.round(100 - c[2] * 4); } else { const a = at(s.a), b = at(s.b); [x0, y0, x1, y1] = [a[0], a[1], b[0], b[1]]; }
    s.b.style.transform = `translate(${x0}px,${y0}px)`; s.b.style.width = x1 - x0 + 'px'; s.b.style.height = y1 - y0 + 'px'; const mid = (x0 + x1) / 2, on = free && mid > 0 && mid < cw && y0 < ch && (s.on || showAll); s.t.classList.toggle('on', on); if (on) { const w = s.t.offsetWidth; s.t.style.transform = `translate(${clamp((x0 + x1) / 2 - w / 2, 6, cw - w - 6)}px,${clamp(s.who ? y0 - 34 : y0 + (y1 - y0) * .45, 8 + (cw < 700 ? 60 : 0), ch - 44)}px)`; } }
  for (const n of ORDER) { const w = who[n]; if (!w.cap.classList.contains('on')) continue; const [x, y] = at(w.crown), a = w.cap.offsetWidth, hud = x + a / 2 > cw - 215 ? 70 : 6, up = spots.find(s => s.who === n).t.classList.contains('on') ? 40 : 0; w.cap.style.visibility = x > -10 && x < cw + 10 ? '' : 'hidden'; w.cap.style.transform = `translate(${clamp(x - a / 2, 4, Math.max(4, cw - a - 4))}px,${clamp(y - up - w.cap.offsetHeight - 10, hud, ch * .7)}px)`; }
}
// ---------------------------------------------------------------- talking
function panel(name, text, opts, secs) {
  $('talk').hidden = false; $('talk').classList.remove('in'); void $('talk').offsetWidth; $('talk').classList.add('in'); $('who').textContent = name; $('ask').replaceChildren(); const el = $('say'); el.replaceChildren(...[...text].map(c => { const s = document.createElement('span'); s.textContent = c; return s; }));
  const show = () => { if (!typing) return; clearInterval(typing.id); typing = null; for (const s of el.children) s.style.opacity = 1; $('ask').replaceChildren(...opts.map(([t, f, c]) => { const b = document.createElement('button'); b.textContent = t; if (c) b.className = c; b.addEventListener('click', f); return b; })); if (lastKey) $('ask').firstElementChild?.focus(); };
  if (typing) clearInterval(typing.id); let i = 0; const n = el.children.length, dt = secs * 1000 * .92 / Math.max(1, n); typing = { show, id: setInterval(() => { if (paused) return; if (i < n) el.children[i++].style.opacity = 1; else show(); }, Math.max(16, dt)) };
}
function meet(n) { for (const k of ORDER) if (k !== n) hush(k); const w = who[n]; target = { who: n }; troupe.star = w; troupe.still = 0; w.held = true; w.flap = false; w.to = null; mode = 'talk'; $('hud').hidden = true; $('spots').hidden = true; asked = new Set(); w.rest(); line(n, 'hi', LINES[n].hi); w.cue(BIT.face(w), true); for (const q of troupe.others(w)) if (Math.abs(q.X - w.X) < 3.4 && Math.random() < .8) { q.cue(BIT.listen(q, w)); } }
function line(n, k, text) {
  const L = LINES[n], t = speak(n, k, set.vol), left = L.ask.map((a, i) => [a, i]).filter(([, i]) => !asked.has(i)); who[n].cue(BIT.face(who[n]), true);
  panel(L.name, text, [...left.map(([a, i]) => [a[0], () => { asked.add(i); line(n, 'a' + i, a[1]); }]), ['그만하기', leave, 'end']], t);
}
function inspect(o) { target = { thing: o }; mode = 'talk'; $('hud').hidden = true; $('spots').hidden = true; const cx = (o.a[0] + o.b[0]) / 2; for (const n of ORDER) { hush(n); who[n].cue(Math.abs(who[n].X - cx) < 4.4 ? BIT.away(who[n], () => target?.thing) : BIT.glance(who[n], troupe)); } panel(o.name, o.text, [['돌아가기', leave, 'end']], o.text.length * .045); }
function leave() { if (target?.who) { const w = who[target.who]; hush(target.who); w.held = false; w.cue(BIT.wave(w)); } troupe.star = null; if (typing) { clearInterval(typing.id); typing = null; } const was = target; target = null; mode = 'play'; $('talk').hidden = true; $('hud').hidden = false; $('spots').hidden = false; nextMutter = now + .8; if (lastKey && was) spots.find(s => s.id === (was.who || was.thing.id) && (!s.place || s.place === here))?.b.focus(); }
// ---------------------------------------------------------------- the programme

function direct(dt) { // the episode's own clock; everything on it stops with the game
  if (!show?.on) { if (stage.props?.length) stage.props = []; return; } stage.props = show.update(dt, now); troupe.star = show.line && who[show.line.w] || who.bang; troupe.still = 0; if (show.cue) $('fuse').style.transform = `scaleX(${set.time ? Math.max(0, show.left / show.cue.secs) : 1})`;
}
const HOOKS = {
  get who() { return who; }, get troupe() { return troupe; }, order: null, parts: null, timed: () => set.time, ready: l => !AC || AC.state !== 'running' || !MOUTH[l.v] || !!clips[l.v],
  speak(l, d) { const w = who[l.w], tr = MOUTH[l.v] || ''; HOOKS.quiet(); if (w) { w.voice?.stop(); w.voiceover(tr, now, l.e); w.to = d.c && who[d.c] && d.c !== l.w ? who[d.c] : null; if (d.high) w.kick({ ry: 4, arms: 6 }); } const v = voice(l.v, set.vol * (l.w === 'call' ? .8 : 1), w ? w.X / 9 : l.w === 'pd' ? -.4 : 0, l.w === 'call'); if (w) w.voice = v; HOOKS.off = v; window.__said?.push([now, l.v, set.vol, w ? w.X / 9 : 0]); return tr.length / 30; },
  soon(q) { near = new Set(q); for (const k in clips) if (k.includes('_e1_') && !near.has(k)) delete clips[k]; bring('e1', q); },
  quiet() { HOOKS.off?.stop(); HOOKS.off = null; for (const n of ORDER) hush(n); },
  caption(l) { $('cap').hidden = !l; if (!l) return; $('capwho').textContent = { call: '전화 · PD 부인', pd: 'PD' }[l.w] || LINES[l.w].name; $('capsay').textContent = l.t; },
  state(q) { $('air').classList.toggle('on', q.air); $('air').textContent = q.air ? 'ON AIR' : 'OFF AIR'; $('heat').setAttribute('aria-label', `시청자 눈치 ${q.heat} / 6`); [...$('dots').children].forEach((d, i) => d.classList.toggle('on', i < q.heat)); $('heat').classList.toggle('hot', q.heat > 3); },
  ask(c, q) {
    $('cue').hidden = false; $('cueask').textContent = c.ask; $('fuse').parentElement.hidden = !set.time; stage && beep(660, .09); $('cards').replaceChildren(...c.opts.map((o, i) => { const b = document.createElement('button'), h = document.createElement('b'), t = document.createElement('span'), m = document.createElement('small'), was = q.used[o.k] || 0; h.textContent = WAYS[o.k][0]; t.textContent = o.t; m.textContent = was ? '또 쓰면 시청자가 눈치챈다' : WAYS[o.k][1]; if (was) m.className = 'was'; b.className = o.k; b.append(h, t, m); b.onclick = () => q.choose(i); return b; }));
    if (lastKey) $('cards').firstElementChild.focus({ preventScroll: true });
  },
  chosen() { $('cue').hidden = true; click(); },
  sfx(k, q, n) { SFX[k]?.(n); if (k === 'hit') jolt = 1.6; },
  end(q, ok) {
    $('end').hidden = false; $('bars').hidden = ok; $('hud').hidden = true; if (!ok) bars(1.1); $('endno').textContent = ok ? `${EP.no} 끝` : '화면 조정 중'; $('endname').textContent = ok ? EP.title : '시청자가 전부 눈치챘다'; $('rate').textContent = q.rate.toFixed(1) + '%'; $('mood').textContent = !ok ? '방송 중단' : ['아무도 모른다', '아무도 모른다', '조금 이상했다', '이상한 줄 안다', '녹화해 둔 사람이 많다', '거의 다 들켰다', '거의 다 들켰다'][q.heat];
    $('keep').replaceChildren(...(q.keep.length ? q.keep : ['아무것도. 연출님은 한마디도 안 했다']).map(k => Object.assign(document.createElement('li'), { textContent: k }))); $('retry').hidden = ok; $('again').textContent = ok ? '다시 방송하기' : '처음부터'; ($('retry').hidden ? $('again') : $('retry')).focus({ preventScroll: true });
  }
};
function programme(from) { // the lights, the set, and four minutes to go
  HOOKS.order = ORDER; HOOKS.parts = stage.D.pup.things.parts; show ||= new Show(EP, HOOKS); $('end').hidden = $('cue').hidden = $('bars').hidden = true; if (here !== 'street') { stage.stand(kept.street); here = 'street'; for (const n of ORDER) who[n].spot = [...who[n].d.spot]; }
  audio(); if (mode === 'title') { $('title').classList.add('up'); setTimeout(() => { $('title').hidden = true; }, set.calm ? 0 : 900); } sink(false); for (const n of ORDER) hush(n); mode = 'show'; document.body.classList.add('live'); $('hud').hidden = $('show').hidden = false; $('spots').hidden = true; show.start(from); if (!from && !set.calm && cam.e) { show.cut = false; show.until = 1.9; }
}
function endShow(to) { show?.stop(); HOOKS.quiet(); stage.props = []; $('show').hidden = $('cue').hidden = $('end').hidden = $('bars').hidden = true; document.body.classList.remove('live'); cam.e = cam.l = null; mode = to; if (to === 'play') { $('hud').hidden = $('spots').hidden = false; nextMutter = now + 1.5; } }
// ---------------------------------------------------------------- the camera, on somebody's shoulder
function shot(dt) {
  gel.v += clamp(gel.to - gel.v, -dt * 2.4, dt * 1.9); stage.dim = gel.v * .985;
  view = stage.fit(cw, ch); const F = P.foc, room = Math.max(0, (P.w - view.w) / 2 - 8); let e = [...EYE], l = [.2, 3.72, 0], f = 16.2, b = 1, up = 0;
  if (mode === 'title') { const s = set.calm ? 0 : 1; e = [.6 + Math.sin(now * .11) * 1.8 * s, 7.4 + Math.sin(now * .09) * .5 * s, 46.5 + Math.sin(now * .13) * .8 * s]; l = [.3 + Math.sin(now * .11) * .3, 4.7, 0]; f = 44; }   // from the studio floor, behind the cameras
  else if (target) {
    const w = target.who && who[target.who], T = target.thing, tall = $('talk').offsetHeight / ch, p = w ? (h => [h[0] * .6 + w.spot[0] * .4, w.spot[1] + w.C[1] - .42, w.spot[2]])(w.at) : [(T.a[0] + T.b[0]) / 2, (T.a[1] + T.b[1]) / 2, T.a[2]], size = w ? 2.75 : Math.max(T.b[0] - T.a[0], (T.a[1] - T.b[1]) * 1.1);
    const want = Math.min(view.w * .84, view.h * (1 - tall) * (w ? .90 : .80)), near = clamp(F * size / want, w ? 6.2 : 7.5, w ? 15 : 19); const s = w ? Math.sin(now * .23) * .5 * (set.calm ? 0 : 1) : 0; e = [p[0] * (w ? .93 : .8) + s + (w ? -Math.sign(p[0]) * .3 : 0), p[1] + (w ? .35 : .2), p[2] + near]; l = p; f = near - (w ? .75 : .1); up = view.h * tall / 2 * .92 / F; b = w ? .62 : .7;
  } else if (mode === 'show' && (show.shot !== 'wide' || view.w < P.w * .62)) {
    const narrow = view.w < P.w * .62, T = show.things.all, c = show.shot === 'wide' ? (show.line && who[show.line.w] ? show.line.w : show.cue ? 'mid' : 'bang') : show.shot, w = who[c], tall = show.cue ? $('cue').offsetHeight / ch : .16, low = c === 'band' ? 1.35 : 0, q0 = show.things, duck = q0.duck += (low - q0.duck) * (show.cut ? 1 : 1 - Math.exp(-dt * 7)), p = w ? (h => [h[0] * .5 + w.spot[0] * .5, w.spot[1] + w.C[1] - .62, w.spot[2]])(w.at) : c === 'legs' ? [-3.2, 3.1, 2.4] : c === 'phone' ? [2.0, 4.75, 1.2] : [.0, 3.3, 0], size = c === 'mid' ? 6.6 : w ? 3.3 : c === 'phone' ? 3.6 : 4.9;
    const near = clamp(F * size / Math.min(view.w * .92, view.h * (1 - tall) * .95), 6.2, 19), s = Math.sin(show.now * .31) * .35 * (set.calm ? 0 : 1); e = [p[0] * .92 + s + (w ? -Math.sign(p[0]) * .5 : .3), p[1] + .3, p[2] + near]; l = p; f = near - (w ? .75 : .1); up = view.h * tall / 2 * .92 / F; b = w ? .7 : .8;
    const wait = show.line && show.now > show.spoken && !show.cue ? show.now - show.spoken : 0; if (wait > 0 && w && !set.calm) { const z = 1 - .13 * Math.min(1, wait / .9); e = e.map((v, i) => l[i] + (v - l[i]) * z); f *= z; }   // nobody says anything: the operator leans in
    if (show.cut) { cam.e = cam.l = null; show.cut = false; if (!set.calm) { grab.t = now; grab.x = (Math.random() - .5) * .5; grab.y = (Math.random() - .5) * .28; grab.f = Math.random() < .5 ? -1.5 : 1.8; } }
  } else if (mode === 'show') { show.things.duck = 0; const tall = show.cue ? $('cue').offsetHeight / ch : 0, z = 16.7 + tall * 2.4 - (set.calm ? 0 : Math.min(1.1, show.now % 40 * .03)); e = [.2 + Math.sin(show.now * .17) * .5 * (set.calm ? 0 : 1), 4.35, z]; l = [.2, 3.72, 0]; up = view.h * tall / 2 * .55 / F; if (show.cut) { cam.e = cam.l = null; show.cut = false; }
  } else { pan = clamp(pan, -room, room); const live = now - ptr.t < 60 && !drag, mx = live ? ptr.x / cw - .5 : 0, my = live ? ptr.y / ch - .5 : 0, w = pan * 17 / F; e = [.2 + w + mx * (room < 200 ? 2.2 : .8), 4.35 - my * 1.1, 16.7]; l = [.2 + w + mx * .3, 3.72, 0]; }
  if (dolly) { const t = (now - dolly.t) / 2.7; if (t >= 1 || mode !== 'play') dolly = null; else { const q = t * t * t * (t * (6 * t - 15) + 10), a = dolly; e = e.map((v, i) => a.e[i] + (v - a.e[i]) * q); l = l.map((v, i) => a.l[i] + (v - a.l[i]) * q); f = Math.hypot(e[0], e[2]) - .8; cam.e = [...e]; cam.l = [...l]; cam.f = f; } }   // and in between them, up to the steps
  if (!set.calm) { const q = target || mode === 'show' ? .5 : 1; e[0] += (Math.sin(now * .41) * .05 + Math.sin(now * .77 + 1) * .02) * q; e[1] += Math.sin(now * .53 + 2) * .025 * q + jolt * Math.sin(now * 46) * .05; } jolt *= Math.exp(-dt * 7);
  const k = set.calm || !cam.e ? 1 : 1 - Math.exp(-dt * (target || mode === 'show' ? 3.6 : drag ? 18 : 4)); cam.e ||= [...e]; cam.l ||= [...l]; for (let i = 0; i < 3; i++) { cam.e[i] += (e[i] - cam.e[i]) * k; cam.l[i] += (l[i] - cam.l[i]) * k; } cam.f += (f - cam.f) * k; cam.b += (b - cam.b) * k; cam.up += (up - cam.up) * k;
  const gq = mode === 'show' ? Math.max(0, 1 - (now - grab.t) / .75) : 0, gk = gq * gq * (3 - 2 * gq), hand = mode === 'show' && !set.calm ? 1 : 0, T3 = now + 3; const d = [cam.l[0] - cam.e[0] + grab.x * gk + hand * (Math.sin(T3 * 1.13) * .022 + Math.sin(T3 * 2.71) * .009), cam.l[1] - cam.e[1] + grab.y * gk + hand * (Math.sin(T3 * .93 + 2) * .018 + Math.sin(T3 * 3.3) * .006), cam.l[2] - cam.e[2]]; stage.eye = cam.e; stage.yaw = Math.atan2(d[0], -d[2]); stage.pitch = Math.atan2(d[1], Math.hypot(d[0], d[2])) - Math.atan(cam.up); stage.focus = cam.f + grab.f * gk; stage.lens = 260 * cam.b; stage.aim(view);
}
const grab = { t: -9, x: 0, y: 0, f: 0 };   // a camera has just been cut to: its operator is still finding the frame and the focus
let still = 0, dolly = null, res = 2, frozen = false, lv = 0, slow = 0, cnt = 0, tries = 0, calmly = 0, half = false, rose = false, LV = [[15, 12, 2], [9, 8, 1.5], [7, 6, 1.25], [5, 5, 1], [4, 4, .8]], low = 3;
const POCKET = [[8, 7, 2], [7, 6, 1.7], [6, 5, 1.5], [5, 5, 1.3], [4, 4, 1.1]];   // coats of pile, taps for a shadow, size of the picture
const level = n => { lv = n; [stage.shells, stage.taps, res] = LV[n]; };
function pace(ms) { // sixty pictures a second if the card can; if that would cost too much sharpness, a steady thirty, as television does it, and the good picture back
  if (!(ms > 0) || ms > 250 || paused || document.hidden) return; if (ms > (half ? 43 : 21.5)) slow++; if (++cnt < (half ? 45 : 70)) return; const bad = slow / cnt > .3; slow = cnt = 0;
  if (bad) { calmly = 0; if (half) { if (lv < LV.length - 1) level(lv + 1); } else if (lv < low) { level(lv + 1); if (rose) tries = 9; else tries++; } else { half = true; level(0); } rose = false; }
  else if (!half && ++calmly > 9 && lv > 0 && tries < 6) { calmly = 0; rose = true; level(lv - 1); }
}
const paint = () => { stage.rods = troupe.rods; stage.draw(ORDER.map(n => { const w = who[n]; return { name: n, bones: w.bones, lag: w.lag, drift: w.drift, balls: w.balls, at: w.at }; }), now); };
function tick(ms) {
  requestAnimationFrame(tick); if (frozen || half && ms - last < 26) return; const ms0 = ms - last, dt = Math.min(.1, ms0 / 1000 || 0); last = ms; const r = $('game').getBoundingClientRect(); cw = r.width; ch = r.height; if (!cw || !ch) return; if (!paused) now += dt;
  pace(ms0); const size = stage.size; stage.resize(res); if (!paused || size !== stage.size) still = 0; else if (++still > 3) return;   // a stopped picture need not be drawn again
  if (!paused) { gossip(); direct(dt); troupe.update(dt, now, set.calm); } shot(paused ? 0 : dt); stage.grain = set.film ? .014 : 0; paint(); place();
}
// ---------------------------------------------------------------- menus
const board = (h, home) => { paused = true; AC?.suspend(); $('ph').textContent = h; $('go').textContent = home ? '계속하기' : '닫기'; $('home').hidden = !home; $('pause').hidden = false; $('vol').value = set.vol; $('chat').value = set.chat; $('grain').checked = set.grain; $('calm').checked = set.calm; $('time').checked = set.time; if (lastKey) $('go').focus(); };
const unboard = () => { paused = false; AC?.resume(); $('pause').hidden = true; };
const begin = () => { audio(); $('title').classList.add('up'); mode = 'play'; if (!set.calm && cam.e) dolly = { t: now, e: [...cam.e], l: [...cam.l] }; sink(false); nextMutter = now + 2.4; setTimeout(() => { $('title').hidden = true; if (mode === 'play') { $('hud').hidden = false; $('spots').hidden = false; } }, set.calm ? 0 : 2300); };
let then = null; const door = f => { if (set.adult) return f(); then = f; $('gate').hidden = false; $('yes').focus({ preventScroll: true }); };   // grown-ups only, whichever way in
$('start').onclick = () => door(begin);
$('ep').onclick = () => door(programme); $('yes').onclick = () => { set.adult = true; keep(); $('gate').hidden = true; then(); }; $('no').onclick = () => { $('gate').hidden = true; $('ep').focus({ preventScroll: true }); };
$('again').onclick = () => programme(); $('retry').onclick = () => programme(show.save); $('roam').onclick = () => { endShow('play'); }; $('show').addEventListener('click', e => { if (!e.target.closest('button') && $('end').hidden) show.skip(); }); $('opt').onclick = () => board('설정', false); $('stop').onclick = () => board('멈춤', true); $('go').onclick = unboard;
$('home').onclick = () => { unboard(); if (mode === 'show') endShow('title'); if (target) leave(); for (const n of ORDER) hush(n); mode = 'title'; sink(true); pan = 0; $('hud').hidden = $('spots').hidden = true; $('title').hidden = false; requestAnimationFrame(() => $('title').classList.remove('up')); };
$('travel').onclick = map; $('stay').onclick = unmap; $('trip').onclick = e => { if (e.target === $('trip')) unmap(); };
$('look').onclick = () => { showAll = !showAll; $('look').setAttribute('aria-pressed', showAll); };
for (const [i, k] of [['vol', 'value'], ['chat', 'value'], ['film', 'checked'], ['calm', 'checked'], ['time', 'checked']]) $(i).oninput = e => { set[i] = k === 'value' ? +e.target.value : e.target.checked; still = 0; keep(); };
$('card').addEventListener('click', e => { if (typing && e.target.tagName !== 'BUTTON') typing.show(); });
const G = $('game'); G.addEventListener('pointerdown', e => { lastKey = false; ptr = { x: e.clientX, y: e.clientY, t: now }; if (mode === 'play') drag = { x: e.clientX, p: pan, moved: false, id: e.pointerId }; });
G.addEventListener('pointermove', e => { ptr = { x: e.clientX, y: e.clientY, t: now }; if (drag && (e.buttons || e.pointerType !== 'mouse')) { const d = e.clientX - drag.x; if (Math.abs(d) > 8) drag.moved = true; if (drag.moved && view) pan = drag.p - d / view.s; } });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { if (drag) { const d = drag; setTimeout(() => { if (drag === d) drag = null; }, 0); } });
addEventListener('keydown', e => { if (mode !== 'show' || paused || !show.on || !$('end').hidden) return; const n = +e.key; if (show.cue && n >= 1 && n <= show.cue.opts.length) { e.preventDefault(); show.choose(n - 1); } else if (!show.cue && (e.key === 'Enter' || e.key === ' ') && e.target.tagName !== 'BUTTON') { e.preventDefault(); show.skip(); } });
addEventListener('keydown', e => { if (['Tab', 'Enter', ' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) lastKey = true; if (e.key === 'Escape') { if (!$('trip').hidden) unmap(); else if (!$('pause').hidden) unboard(); else if (target) leave(); else if (mode === 'play' || mode === 'show' && $('end').hidden) board('멈춤', true); } else if (!$('pause').hidden) return; else if (target && /^[1-9]$/.test(e.key)) $('ask').children[e.key - 1]?.click(); else if (target && typing && (e.key === 'Enter' || e.key === ' ')) { typing.show(); e.preventDefault(); } else if (target && /Arrow(Up|Down)/.test(e.key)) { const a = [...$('ask').children], i = a.indexOf(document.activeElement); a[(i + (e.key === 'ArrowDown' ? 1 : a.length - 1) + (i < 0 && e.key === 'ArrowUp' ? 1 : 0)) % a.length]?.focus(); e.preventDefault(); } else if (mode === 'play' && !target && /Arrow(Left|Right)/.test(e.key)) pan += e.key === 'ArrowLeft' ? -120 : 120; });
document.addEventListener('visibilitychange', () => { if (document.hidden) AC?.suspend(); else if (!paused) AC?.resume(); });
window.claude?.hot?.snapshot?.(() => ({ mode: mode === 'title' ? 'title' : 'play' }));
load().then(() => { const go = d => { if (d?.mode === 'play') { $('title').classList.add('up'); $('title').hidden = true; mode = 'play'; sink(false); $('hud').hidden = $('spots').hidden = false; addEventListener('pointerdown', audio, { once: true }); } }; window.claude?.hot?.ready ? window.claude.hot.ready(go) : go(window.claude?.hot?.data); }).catch(e => { console.error(e); $('load').hidden = true; $('fail').hidden = false; $('fail').textContent = e.message === 'webgl2' ? '이 브라우저에서는 화면을 그릴 수 없습니다. 최신 크롬이나 사파리로 열어 주세요.' : '파일을 불러오지 못했습니다. 새로고침해 주세요. (' + e.message + ')'; });
window.__hlw = { set res(v) { res = v; }, who, get troupe() { return troupe; }, get stage() { return stage; }, BIT, cam, meet, leave, travel, programme, get show() { return show; }, get clips() { return Object.keys(clips).length; }, PLACES, get here() { return here; }, get gel() { return gel; }, get moving() { return moving; }, get mode() { return mode; }, get now() { return now; }, // for the test rig: advance and draw without waiting for the clock
  step(s, draw = true) { const was = paused; paused = false; const n = Math.max(1, Math.round(s * 60)); for (let i = 0; i < n; i++) { now += 1 / 60; gossip(); direct(1 / 60); troupe.update(1 / 60, now, set.calm); shot(1 / 60); } paused = was; if (draw) { paint(); place(); } }, paint, set paused(v) { paused = v; }, set frozen(v) { frozen = v; paused = v; }, size(w, h, r) { const b = $('game').getBoundingClientRect(); cw = b.width; ch = b.height; stage.resize(r || 1); } };
