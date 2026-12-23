import { Stage } from './engine.js';
import { Puppet, Troupe, BIT } from './puppets.js';
const $ = i => document.getElementById(i), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
// Things on the street that are not people. Boxes are on the 2400x1350 plate.
const THINGS = [
  { id: 'door', name: '노란 문', box: [240, 0, 610, 540], text: '노란 문. 문고리만 반질반질하다. 잠겨 있다.' },
  { id: 'pot', name: '제라늄', box: [670, 170, 915, 540], text: '제라늄. 흙이 젖어 있다. 누가 방금 물을 줬다.' },
  { id: 'window', name: '창문', box: [1095, 0, 1440, 420], text: '커튼이 쳐져 있다. 안에서 텔레비전 소리가 난다.' },
  { id: 'board', name: '게시판', box: [1528, 152, 1836, 502], text: '아이들 그림. 제일 최근 것이 11년 전이다.' },
  { id: 'shop', name: '책방', box: [1970, 70, 2400, 720], text: '불은 켜져 있다. 책등에 제목이 하나도 없다.' }];
const ORDER = ['band', 'chuk', 'nugu', 'yeong', 'bang', 'nubi'], WALL = 21.9;
const set = Object.assign({ vol: .9, chat: .5, grain: true, calm: matchMedia('(prefers-reduced-motion: reduce)').matches }, (() => { try { return JSON.parse(localStorage.getItem('hlw-set')) || {}; } catch { return {}; } })());
const keep = () => { try { localStorage.setItem('hlw-set', JSON.stringify(set)); } catch { } };
let P, LINES, MOUTH, stage, view, mode = 'title', target = null, cw = 1, ch = 1, now = 0, last = 0, pan = 0, ptr = { x: 0, y: 0, t: -99 }, drag = null, asked = new Set(), typing = null, showAll = false, paused = false, AC, bus, amb, clips = {}, nextMutter = 1.5, jolt = 0, lastKey = false;
let who = {}, troupe; const spots = [], cam = { x: 0, y: 0, d: 0, f: 17, b: 0 };

// ---------------------------------------------------------------- loading
async function load() {
  const j = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); }); let Z; [P, LINES, MOUTH, Z] = await Promise.all([j('stage.json'), j('lines.json'), j('mouth.json'), j('relief.json')]); stage = new Stage($('cv'), P, new Int16Array(Uint8Array.from(atob(Z.z), c => c.charCodeAt(0)).buffer));
  const names = ['bg', 'rail']; for (const n of ORDER) { const d = P.who[n]; names.push(d.trunk.t, d.arm.l.t, d.arm.r.t, ...Object.values(d.head).flat().filter(Boolean).map(h => h.t)); } let done = 0; const bar = $('load').firstElementChild;
  const img = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(n)); i.src = `img/${n}.webp`; }), one = async n => { let i; try { i = await img(n); } catch { i = await img(n); } stage.add(n, i); bar.style.width = ++done / names.length * 100 + '%'; };
  const queue = [...names], work = async () => { while (queue.length) await one(queue.shift()); }; await Promise.all([...Array(8)].map(work)); await $('sign').decode().catch(() => { });
  for (const n of ORDER) who[n] = new Puppet(n, P.who[n], P.foc); troupe = new Troupe(ORDER.map(n => who[n])); sink(true); troupe.hush = () => { for (const n of ORDER) hush(n); nextMutter = now + 2.6; if (amb) amb.gain.setTargetAtTime(.01, AC.currentTime, .05); }; troupe.wake = () => { if (amb) amb.gain.setTargetAtTime(.10, AC.currentTime, .4); }; troupe.bump = (p, q) => { jolt = 1; thud((q.X + p.X) / 12); };
  build(); $('load').hidden = true; $('sign').hidden = $('menu').hidden = false; requestAnimationFrame(tick);
}
const sink = on => { for (const n of ORDER) { const w = who[n]; w.sink = on ? { band: -2.0, chuk: -1.5, nugu: -2.0, yeong: -1.25, bang: -1.35, nubi: -.9 }[n] : 0; if (!on) { w.play = null; w.wait = rnd(0, .25); w.arms('up', 'up'); w.kick({ ry: 3, l1: 4, r1: 4 }); w.look('you'); } } };   // under the sign they wait crouched
// ---------------------------------------------------------------- sound
function audio() {
  if (AC) return AC.resume(); try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } bus = AC.createGain(); const c = AC.createDynamicsCompressor(); bus.connect(c); c.connect(AC.destination); street();
  const L = Object.keys(MOUTH), work = async () => { while (L.length) { const k = L.shift(); try { clips[k] = await AC.decodeAudioData(await (await fetch(`snd/${k}.mp3`)).arrayBuffer()); } catch { } } }; for (let i = 0; i < 6; i++) work();
}
function street() { // a quiet afternoon: air
  const n = AC.sampleRate * 4, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); let y = 0; for (let i = 0; i < n; i++) { y = y * .985 + (Math.random() * 2 - 1) * .06; d[i] = y * Math.min(1, i / 4000, (n - i) / 4000); } const s = AC.createBufferSource(), f = AC.createBiquadFilter(); amb = AC.createGain(); s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = 620; amb.gain.value = .10; s.connect(f); f.connect(amb); amb.connect(bus); s.start();
}
function thud(x) { if (!AC || !set.chat) return; const n = AC.sampleRate * .16, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); let y = 0; for (let i = 0; i < n; i++) { y = y * .93 + (Math.random() * 2 - 1) * .3; d[i] = y * Math.exp(-i / n * 7); } const s = AC.createBufferSource(), g = AC.createGain(), p = AC.createStereoPanner?.(); s.buffer = b; g.gain.value = .5 * set.chat; s.connect(g); if (p) { p.pan.value = clamp(x, -.8, .8); g.connect(p); p.connect(bus); } else g.connect(bus); s.start(); }
function voice(k, gain, x) { const c = { stop() { } }; if (!AC || !clips[k] || gain <= 0) return c; const s = AC.createBufferSource(), g = AC.createGain(), p = AC.createStereoPanner?.(); s.buffer = clips[k]; g.gain.value = gain; s.connect(g); if (p) { p.pan.value = clamp(x, -.8, .8); g.connect(p); p.connect(bus); } else g.connect(bus); s.start(); return { stop() { g.gain.setTargetAtTime(0, AC.currentTime, .03); s.stop(AC.currentTime + .2); } }; }
function speak(n, line, gain) { const w = who[n], s = MOUTH[`${n}_${line}`] || ''; w.voice?.stop(); w.voiceover(s, now); w.voice = voice(`${n}_${line}`, gain, (w.neck[0] - P.w / 2) / P.w); return s.length / 30; }
const hush = n => { const w = who[n]; w.voice?.stop(); w.shut(); w.cap?.classList.remove('on'); };
function gossip() { // nobody waits for anybody to finish
  for (const n of ORDER) if (!who[n].say) who[n].cap.classList.remove('on'); if (mode !== 'play' || target || now < nextMutter || paused || troupe.still > 0) return; const on = ORDER.filter(n => who[n].say), free = ORDER.filter(n => !who[n].say && who[n].J.ry.x > -.6 && who[n].J.ry.t > -.6); if (on.length > 1 || !free.length) { nextMutter = now + .3; return; }
  const n = pick(free.filter(n => n !== gossip.last)) || free[0], w = who[n], k = w.turn = ((w.turn ?? Math.floor(rnd(0, 4))) + 1) % LINES[n].mutter.length; gossip.last = n; w.to = on.length ? who[on[0]] : pick([null, troupe.next(w)]); const t = speak(n, 'm' + k, set.vol * set.chat); w.cap.textContent = LINES[n].mutter[k]; w.cap.classList.add('on'); nextMutter = now + t * rnd(.45, .95) + rnd(0, .4);
}
// ---------------------------------------------------------------- what can be pressed
function build() {
  const add = (o, name, act) => { const b = document.createElement('button'), t = document.createElement('div'); b.className = 'spot'; b.setAttribute('aria-label', name); t.className = 'tag'; t.textContent = name; $('spots').append(b); $('over').append(t); const s = { ...o, b, t, name, on: false }; b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') s.on = true; }); b.addEventListener('pointerleave', () => { s.on = false; }); b.addEventListener('focus', () => { s.on = b.matches(':focus-visible'); }); b.addEventListener('blur', () => { s.on = false; }); b.addEventListener('click', () => { if (!drag?.moved) act(); }); spots.push(s); };
  for (const o of THINGS) add({ ...o, dist: WALL }, o.name, () => inspect(o));
  for (const n of ORDER) { const w = who[n], h = w.head.c[0].box, m = w.neck[0]; add({ id: n, box: [Math.max(h[0], m - 190), h[1] + 20, Math.min(h[2], m + 190), Math.min(P.h, h[3] + 330)], dist: w.dist, who: n }, LINES[n].name, () => meet(n)); w.cap = document.createElement('div'); w.cap.className = 'mut'; $('over').append(w.cap); }
}
function place() {
  const free = mode === 'play' && !target; for (const s of spots) { let dx = 0, dy = 0; if (s.who) { const w = who[s.who]; dx = w.J.rx.x * P.foc / w.dist; dy = -w.J.ry.x * P.foc / w.dist; } const [x0, y0] = stage.at(s.box[0] + dx, s.box[1] + dy, s.dist, view, cw, ch), [x1, y1] = stage.at(s.box[2] + dx, Math.min(s.box[3] + Math.max(dy, 0), P.h + 900), s.dist, view, cw, ch); s.b.style.cssText = `transform:translate(${x0}px,${y0}px);width:${x1 - x0}px;height:${y1 - y0}px`; const mid = (x0 + x1) / 2, on = free && mid > 0 && mid < cw && y0 < ch && (s.on || showAll); s.t.classList.toggle('on', on); if (on) { const w = s.t.offsetWidth; s.t.style.transform = `translate(${clamp((x0 + x1) / 2 - w / 2, 6, cw - w - 6)}px,${clamp(s.who ? y0 - 34 : y0 + (y1 - y0) * .45, 8 + (cw < 700 ? 60 : 0), ch - 44)}px)`; } }
  for (const n of ORDER) { const w = who[n]; if (!w.cap.classList.contains('on')) continue; const k = P.foc / w.dist, [x, y] = stage.at(w.neck[0] + w.J.rx.x * k, w.neck[1] - (w.top + clamp(w.J.ry.x, -.3, .3)) * k - 8, w.dist, view, cw, ch), a = w.cap.offsetWidth, hud = x + a / 2 > cw - 215 ? 70 : 6, up = spots.find(s => s.who === n).t.classList.contains('on') ? 40 : 0; w.cap.style.visibility = x > -10 && x < cw + 10 ? '' : 'hidden'; w.cap.style.transform = `translate(${clamp(x - a / 2, 4, Math.max(4, cw - a - 4))}px,${clamp(y - up - w.cap.offsetHeight, hud, ch * .7)}px)`; }
}
// ---------------------------------------------------------------- talking
function panel(name, text, opts, secs) {
  $('talk').hidden = false; $('talk').classList.remove('in'); void $('talk').offsetWidth; $('talk').classList.add('in'); $('who').textContent = name; $('ask').replaceChildren(); const el = $('say'); el.replaceChildren(...[...text].map(c => { const s = document.createElement('span'); s.textContent = c; return s; }));
  const show = () => { if (!typing) return; clearInterval(typing.id); typing = null; for (const s of el.children) s.style.opacity = 1; $('ask').replaceChildren(...opts.map(([t, f, c]) => { const b = document.createElement('button'); b.textContent = t; if (c) b.className = c; b.addEventListener('click', f); return b; })); if (lastKey) $('ask').firstElementChild?.focus(); };
  if (typing) clearInterval(typing.id); let i = 0; const n = el.children.length, dt = secs * 1000 * .92 / Math.max(1, n); typing = { show, id: setInterval(() => { if (paused) return; if (i < n) el.children[i++].style.opacity = 1; else show(); }, Math.max(16, dt)) };
}
function meet(n) { for (const k of ORDER) if (k !== n) hush(k); const w = who[n]; target = { who: n }; troupe.star = w; troupe.still = 0; w.held = true; w.flap = false; w.to = null; mode = 'talk'; $('hud').hidden = true; $('spots').hidden = true; asked = new Set(); w.rest(); line(n, 'hi', LINES[n].hi); w.cue(BIT.face(w)); for (const q of troupe.others(w)) if (Math.abs(q.X - w.X) < 3.4 && Math.random() < .8) { q.cue(BIT.listen(q, w)); } }
function line(n, k, text) {
  const L = LINES[n], t = speak(n, k, set.vol), left = L.ask.map((a, i) => [a, i]).filter(([, i]) => !asked.has(i)); who[n].cue(BIT.face(who[n]));
  panel(L.name, text, [...left.map(([a, i]) => [a[0], () => { asked.add(i); line(n, 'a' + i, a[1]); }]), ['그만하기', leave, 'end']], t);
}
function inspect(o) { target = { thing: o }; mode = 'talk'; $('hud').hidden = true; $('spots').hidden = true; const cx = ((o.box[0] + o.box[2]) / 2 - P.w / 2) * WALL / P.foc; for (const n of ORDER) { hush(n); who[n].cue(Math.abs(who[n].X - cx) < 4.4 ? BIT.away(who[n], () => target?.thing) : BIT.glance(who[n], troupe)); } panel(o.name, o.text, [['돌아가기', leave, 'end']], o.text.length * .045); }
function leave() { if (target?.who) { const w = who[target.who]; hush(target.who); w.held = false; w.cue(BIT.wave(w)); } troupe.star = null; if (typing) { clearInterval(typing.id); typing = null; } const was = target; target = null; mode = 'play'; $('talk').hidden = true; $('hud').hidden = false; $('spots').hidden = false; nextMutter = now + .8; if (lastKey && was) spots.find(s => s.id === (was.who || was.thing.id))?.b.focus(); }
// ---------------------------------------------------------------- the camera, on somebody's shoulder
function shot(dt) {
  view = stage.fit(cw, ch); const F = P.foc, room = Math.max(0, (P.w - view.w) / 2 - 8), roomY = Math.max(0, (P.h - view.h) / 2 - 4); let x = 0, y = 0, d = 0, f = 16.4, b = 1;
  if (mode === 'title') { d = set.calm ? 0 : .5 + Math.sin(now * .16) * .4; x = set.calm ? 0 : Math.sin(now * .11) * .22; f = 14.2; }
  else if (target) {
    const w = target.who && who[target.who], T = target.thing, k = w && P.foc / w.dist, o = w ? { p: [w.neck[0] + w.J.rx.x * k * .5, w.neck[1] - w.top * .42 * k], z: w.dist - .4 } : { p: [(T.box[0] + T.box[2]) / 2, (T.box[1] + T.box[3]) / 2], z: WALL }, tall = $('talk').offsetHeight / ch, size = w ? 500 : Math.max(T.box[2] - T.box[0], (T.box[3] - T.box[1]) * 1.1);
    const want = Math.min(view.w * .84, view.h * (1 - tall) * (w ? .86 : .80)), near = clamp(o.z * size / want, w ? 6.4 : 7, o.z); d = o.z - near; f = near - (w ? .3 : 0); const up = view.h * tall / 2 * .92; x = ((o.p[0] - P.w / 2) * o.z) / F; y = ((o.p[1] - P.h / 2) * o.z + up * near) / F; b = w ? 1 : .7;
  } else { pan = clamp(pan, -room, room); const live = now - ptr.t < 60 && !drag, mx = live ? ptr.x / cw - .5 : 0, my = live ? ptr.y / ch - .5 : 0; x = (pan + (room < 40 ? mx * Math.min(110, room + 60) : 0)) * 17 / F; y = clamp(my * 24, -roomY, roomY) * 17 / F; d = .35; }
  if (!set.calm) { x += Math.sin(now * .83) * .018 + Math.sin(now * 1.9 + 1) * .010; y += Math.sin(now * 1.07 + 2) * .014 + Math.sin(now * 2.3) * .007 + jolt * Math.sin(now * 46) * .03; } jolt *= Math.exp(-dt * 7);
  const k = set.calm ? 1 : 1 - Math.exp(-dt * (target ? 4.2 : drag ? 18 : 5)); cam.x += (x - cam.x) * k; cam.y += (y - cam.y) * k; cam.d += (d - cam.d) * k; cam.f += (f - cam.f) * k * .9; cam.b += (b - cam.b) * k;
  const z = WALL - cam.d, mx = Math.max(0, (P.w / 2 * WALL - view.w / 2 * z) / F), my = Math.max(0, (P.h / 2 * WALL - view.h / 2 * z) / F); cam.x = clamp(cam.x, -mx, mx); cam.y = clamp(cam.y, -my, my); stage.cam.x = cam.x; stage.cam.y = cam.y; stage.cam.d = cam.d; stage.focus = cam.f; stage.lens = 900 * cam.b; // never show the edge of the plate
}
let slow = 0, res = 2;
function tick(ms) {
  requestAnimationFrame(tick); const dt = Math.min(.1, (ms - last) / 1000 || 0); last = ms; const r = $('game').getBoundingClientRect(); cw = r.width; ch = r.height; if (!cw || !ch) return; if (!paused) now += dt;
  slow = slow * .97 + (dt > .034 ? .03 : 0); if (slow > .6 && res > 1) { res = Math.max(1, res - .25); slow = 0; } stage.resize(res); if (!paused) { gossip(); troupe.update(dt, now, set.calm); } shot(paused ? 0 : dt); stage.grain = set.grain ? .03 : 0; stage.draw(view, [{ t: 'bg', box: [0, 0, P.w, P.h], dist: WALL, solid: 1 }, ...troupe.layers(ORDER), { t: 'rail', box: P.rail.box, dist: P.rail.dist }], now); place();
}
// ---------------------------------------------------------------- menus
const board = (h, home) => { paused = true; AC?.suspend(); $('ph').textContent = h; $('go').textContent = home ? '계속하기' : '닫기'; $('home').hidden = !home; $('pause').hidden = false; $('vol').value = set.vol; $('chat').value = set.chat; $('grain').checked = set.grain; $('calm').checked = set.calm; if (lastKey) $('go').focus(); };
const unboard = () => { paused = false; AC?.resume(); $('pause').hidden = true; };
const begin = () => { audio(); $('title').classList.add('up'); mode = 'play'; sink(false); nextMutter = now + 1.1; setTimeout(() => { $('title').hidden = true; if (mode === 'play') { $('hud').hidden = false; $('spots').hidden = false; } }, set.calm ? 0 : 850); };
$('start').onclick = begin; $('opt').onclick = () => board('설정', false); $('stop').onclick = () => board('멈춤', true); $('go').onclick = unboard;
$('home').onclick = () => { unboard(); if (target) leave(); for (const n of ORDER) hush(n); mode = 'title'; sink(true); pan = 0; $('hud').hidden = $('spots').hidden = true; $('title').hidden = false; requestAnimationFrame(() => $('title').classList.remove('up')); };
$('look').onclick = () => { showAll = !showAll; $('look').setAttribute('aria-pressed', showAll); };
for (const [i, k] of [['vol', 'value'], ['chat', 'value'], ['grain', 'checked'], ['calm', 'checked']]) $(i).oninput = e => { set[i] = k === 'value' ? +e.target.value : e.target.checked; keep(); };
$('card').addEventListener('click', e => { if (typing && e.target.tagName !== 'BUTTON') typing.show(); });
const G = $('game'); G.addEventListener('pointerdown', e => { lastKey = false; ptr = { x: e.clientX, y: e.clientY, t: now }; if (mode === 'play') drag = { x: e.clientX, p: pan, moved: false, id: e.pointerId }; });
G.addEventListener('pointermove', e => { ptr = { x: e.clientX, y: e.clientY, t: now }; if (drag && (e.buttons || e.pointerType !== 'mouse')) { const d = e.clientX - drag.x; if (Math.abs(d) > 8) drag.moved = true; if (drag.moved && view) pan = drag.p - d / view.s; } });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { if (drag) { const d = drag; setTimeout(() => { if (drag === d) drag = null; }, 0); } });
addEventListener('keydown', e => { if (['Tab', 'Enter', ' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) lastKey = true; if (e.key === 'Escape') { if (!$('pause').hidden) unboard(); else if (target) leave(); else if (mode === 'play') board('멈춤', true); } else if (!$('pause').hidden) return; else if (target && /^[1-9]$/.test(e.key)) $('ask').children[e.key - 1]?.click(); else if (target && typing && (e.key === 'Enter' || e.key === ' ')) { typing.show(); e.preventDefault(); } else if (target && /Arrow(Up|Down)/.test(e.key)) { const a = [...$('ask').children], i = a.indexOf(document.activeElement); a[(i + (e.key === 'ArrowDown' ? 1 : a.length - 1) + (i < 0 && e.key === 'ArrowUp' ? 1 : 0)) % a.length]?.focus(); e.preventDefault(); } else if (mode === 'play' && !target && /Arrow(Left|Right)/.test(e.key)) pan += e.key === 'ArrowLeft' ? -120 : 120; });
document.addEventListener('visibilitychange', () => { if (document.hidden) AC?.suspend(); else if (!paused) AC?.resume(); });
window.claude?.hot?.snapshot?.(() => ({ mode: mode === 'title' ? 'title' : 'play' }));
load().then(() => { const go = d => { if (d?.mode === 'play') { $('title').classList.add('up'); $('title').hidden = true; mode = 'play'; sink(false); $('hud').hidden = $('spots').hidden = false; addEventListener('pointerdown', audio, { once: true }); } }; window.claude?.hot?.ready ? window.claude.hot.ready(go) : go(window.claude?.hot?.data); }).catch(e => { console.error(e); $('load').hidden = true; $('fail').hidden = false; $('fail').textContent = e.message === 'webgl2' ? '이 브라우저에서는 화면을 그릴 수 없습니다. 최신 크롬이나 사파리로 열어 주세요.' : '파일을 불러오지 못했습니다. 새로고침해 주세요. (' + e.message + ')'; });
window.__hlw = { set res(v) { res = v; }, who, get troupe() { return troupe; }, BIT, cam, meet, leave, get mode() { return mode; }, get now() { return now; }, // for the test rig: advance and draw without waiting for the clock
  step(s, draw = true) { const n = Math.max(1, Math.round(s * 60)); for (let i = 0; i < n; i++) { now += 1 / 60; gossip(); troupe.update(1 / 60, now, set.calm); shot(1 / 60); } if (draw) stage.draw(view, [{ t: 'bg', box: [0, 0, P.w, P.h], dist: WALL, solid: 1 }, ...troupe.layers(ORDER), { t: 'rail', box: P.rail.box, dist: P.rail.dist }], now); }, set paused(v) { paused = v; } };
