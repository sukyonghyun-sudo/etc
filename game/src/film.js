/* ---------------- the opening and the title (12-28, K150; user DM 15:12: a cinematic at the start, the title dressed like a big game's, "no dream, no hope, despair"; 16:04: a skip button that sits naturally).
   Everything is the game's own place and people, filmed: no painted picture (DESIGN_LOCK 5). The title: the last warden on his knees, hanging on the sword he drove into the ground, ash coming down, and behind him in the
   mist the dead of the crusade, standing, waiting. The opening: six shots told by the king of stone, played before a new game and from the title's own button; a tap on the skip button, Esc, Space or Enter ends it.
   While it runs the game has not started (started = false): no wave, no foe, no number, no save is touched. The dead are actors of their own, never in the enemies list. ?introold = the title and the start as before */
const FILMON = !Q.has('introold') && !Q.has('titleold'), FILM = { on: false, t: 0, i: -1, u: 0, then: null, cut: false, dead: [], set: '', kneel: false, vo: null, vs: null, vi: -1, dg: null, dgAsk: false, hold: false, lift: 0, fog: null }, FE = {};
const TKN = 1.46;   // the moment of his fall (fall.js) that is held: on his knees, both hands on the weapon, the head sinking
// where the dead stand behind him: x, z from him, turned (rad off straight ahead), size
const TDEAD = [[-2.9, -4.6, 0.12, 1], [2.6, -5.3, -0.1, 1.04], [-5.6, -6.2, 0.22, 0.97], [5.3, -6.9, -0.2, 1.0], [-0.7, -7.6, 0.02, 1.03], [-3.9, -8.8, 0.1, 1.05], [3.2, -9.2, -0.08, 0.96], [-7.6, -9.0, 0.3, 1.0], [7.6, -9.6, -0.26, 1.03], [0.9, -11.2, 0, 1.0], [-5.9, -11.6, 0.16, 1.02], [5.6, -12.0, -0.14, 0.98]];
/* the shots. d = seconds; vo = the line of the king's voice and when it begins; say = [second of the shot, words]; c = the middle of the place (moon, ash and flames go with it); p, q = the camera at the start and the end;
   l, m = what it looks at; f = lens (degrees, held sideways); sky = SKYS; lamp = x, y, z, strength; dead = where the dead stand (x, z, turned, size) */
const VOX = [[0, 4.28], [4.68, 8.333], [13.413, 7.484], [21.297, 6.237], [27.933, 9.333], [37.667, 5.699]];
const SHOTS = [
  { d: 8.6, vo: 0, at: 2.8, c: [-3, 10], p: [-4.3, 0.8, 14.4], q: [-6.6, 4.6, 21.5], l: [-5.2, 1.15, 10.8], m: [0.6, 1.3, 3], f: 36, sky: 5, say: [[2.8, '이 골짜기에…'], [4.8, '아침은 오지 않는다.']] },
  { d: 10.2, vo: 1, at: 0.9, c: [-14, 12], p: [-11.2, 0.62, 9.9], q: [-11.9, 0.8, 10.5], l: [-17.0, 1.55, 15.2], m: [-17.0, 1.6, 15.2], f: 34, sky: 7, dead: 'raid', say: [[1.1, '십자군은 이단을 불태우러 왔다.'], [5.0, '그리고 그 불 속에서…'], [7.4, '저주를 받았다.']] },
  { d: 9.4, vo: 2, at: 0.9, c: [0, -2], p: [-1.5, 0.7, 5.4], q: [0.9, 0.95, 4.6], l: [0.2, 1.3, -4], m: [0.1, 1.45, -4], f: 32, sky: 5, dead: 'march', say: [[1.1, '죽은 자들은 다시 일어났다.'], [4.7, '누구에게 맹세했는지도… 잊은 채.']] },
  { d: 8.0, vo: 3, at: 0.9, c: [4, -7], p: [2.7, 0.75, -5.6], q: [3.1, 0.6, -6.2], l: [5.5, 1.35, -8.6], m: [5.6, 2.3, -8.7], f: 38, sky: 6, lamp: [3.4, 2.9, -6.0, 9], say: [[1.0, '그들은 신을 불렀다.'], [4.3, '아무도… 대답하지 않았다.']] },
  { d: 11.0, vo: 4, at: 0.8, c: [-9, 12], p: [-7.3, 0.6, 19.4], q: [-7.9, 0.72, 17.7], l: [-9.0, 0.7, 12], m: [-9.2, 0.72, 11], f: 34, sky: 5, say: [[1.1, '검은 계속 찾아왔다.'], [3.8, '하나가 쓰러지면, 또 하나가.'], [7.1, '모두… 이 흙이 되었다.']] },
  { d: 9.6, vo: 5, at: 1.6, c: null, hero: true, p: [1.7, 0.6, 4.5], q: [0.66, 0.86, 2.5], l: [0, 0.85, 0], m: [-0.02, 1.02, 0], f: 32, sky: 5, dead: 'title', say: [[1.8, '이제, 네 차례다.'], [4.8, '너도… 여기서 끝날 것이다.']] },
  { d: 4.6, black: true, hero: true, p: [0.66, 0.86, 2.5], q: [0.66, 0.86, 2.5], l: [0, 1, 0], m: [0, 1, 0], f: 32, sky: 5, dead: 'title', logo: true, say: [] }];
// the dead: L = [x, z, turned, size]; rel = from where he kneels; v = walking, metres a second; bow = how far their heads hang; up = [who, from, to] looks up
const DEADS = { title: { rel: true, L: TDEAD, bow: 1 }, none: { L: [] },
  march: { L: [[-1.5, -8.4, 0.03, 1], [1.7, -9.3, -0.03, 1.03], [-3.6, -10.2, 0.05, 0.98], [3.9, -11.0, -0.05, 1], [0.2, -11.6, 0, 1.04], [-5.9, -12.6, 0.08, 1.02], [6.2, -13.2, -0.06, 0.97], [-2.2, -13.8, 0.02, 1.02], [2.5, -14.6, -0.02, 1], [-7.9, -15.2, 0.1, 1], [0.6, -16.4, 0, 0.98], [5.0, -16.8, -0.04, 1.03]], bow: 1, v: 0.78, up: [0, 5.4, 8] },
  raid: { L: [[-17.7, 15.6, 0, 1], [-18.9, 16.5, 0, 1.04], [-17.4, 17.2, 0, 0.98], [-20.0, 17.7, 0, 1], [-18.6, 18.6, 0, 1.03], [-20.9, 18.9, 0, 1], [-19.8, 20.0, 0, 0.97], [-21.9, 20.6, 0, 1]].map(o => [o[0], o[1], 2.36, o[3]]), bow: 0, v: 0.72 } };
const stageOn = () => FILMON && !started && !GAL.on;
function filmDom() { if (FE.r) return; FE.r = $('#film'); FE.k = FE.r.querySelector('.f-k'); FE.s = FE.r.querySelector('.f-s'); FE.l = FE.r.querySelector('.f-l'); FE.b = $('#fskip'); FE.g = FE.b.querySelector('i');
  FE.b.onclick = e => { e.stopPropagation(); uiSnd.click(); filmEnd(true); }; FE.r.addEventListener('pointerdown', () => { FE.lit = 2.6; }); }
addEventListener('keydown', e => { if (!FILM.on) return; const k = keyOf(e); e.preventDefault(); e.stopImmediatePropagation(); if (k === 'escape' || k === 'space' || k === ' ' || k === 'enter') { if (!e.repeat && performance.now() - FILM.at > 350) filmEnd(true); } else FE.lit = 2.6; }, true);
// ---------------- the people
function deadPut(name) { if (FILM.set === name) return; FILM.set = name; const S = DEADS[name], L = S.L.slice(0, IS_TOUCH || MOB ? 8 : 12), B = S.rel ? bootPos || player.pos : _z0, T = ET.templar; if (L.length && !here('templar')) { FILM.set = ''; return; }
  L.forEach(([x, z, r, s], i) => { let e = FILM.dead[i]; if (!e) { e = FILM.dead[i] = new Actor('templar', B.x + x, B.z + z, 1); Object.assign(e, { kind: 'templar', T, hp: T.hp, maxHp: T.hp, dmgK: 1, spd: 0, cd: 99 }); for (const m of e.mats) { m.color.multiplyScalar(0.62); m.userData.c0?.multiplyScalar(0.62); } e.nod = 0.42 + (i * 7 % 5) * 0.06; e.ph = 0.36 + (i * 5 % 7) * 0.055; }
    e.home = [B.x + x, B.z + z]; e.root.rotation.y = r; e.play(T.walk, true, 0, S.v ? S.v / 1.8 : 0, true); if (e.cur) e.cur.time = S.v ? (i * 0.71) % 2.9 : e.ph; });
  FILM.dead.forEach((e, i) => { e.root.visible = i < L.length; }); }
const _z0 = V3();
function deadGone() { for (const e of FILM.dead) e.remove(); FILM.dead.length = 0; FILM.set = ''; }
const _fx = V3();
function deadTick(d) { const S = DEADS[FILM.set]; if (!S || !S.L.length) return; const u = FILM.on ? FILM.u : 0, go = (S.v || 0) * u, up = S.up ? sm(S.up[1], S.up[2], u) : 0;
  FILM.dead.forEach((e, i) => { if (!e.root.visible) return; const y = e.root.rotation.y, sn = Math.sin(y), cs = Math.cos(y); if (!S.v && e.cur) { e.cur.timeScale = 0; e.cur.time = e.ph + Math.sin(now * 0.5 + i * 1.7) * 0.05; }   // standing: one moment of the walk, the sword let hang, swaying a little
    e.tickBase(d); e.pos.set(e.home[0] + sn * go, 0, e.home[1] + cs * go); e.root.position.x = e.pos.x; e.root.position.z = e.pos.z; const a = e.nod * S.bow * (S.up && i === S.up[0] ? 1 - up * 1.3 : 1); if (!a) return; _fx.set(cs, 0, -sn); e._rot(e.rig.neck, _fx, a * 0.5); e._rot(e.rig.head, _fx, a * 0.5); }); }   // their heads hang; one looks up
// he kneels where the title shows him; with a bow (nothing to lean on) he stands
function kneelTick(d) { const Pl = player, B = bootPos || Pl.pos; if (FILM.kneel && !Pl.die) FILM.kneel = false;
  if (!FILM.kneel) { Pl.pos.copy(B); Pl.root.rotation.y = Pl.aimYaw = 0; Pl.vel.set(0, 0, 0); if (Pl.st !== 'idle') Pl.set('idle'); if (!dieCan(Pl)) { Pl.swOn = false; Pl.swK = 0; } else if (dieBegin(Pl, false)) { FILM.kneel = true; for (let t = 0; t <= TKN; t += 0.02) diePose(Pl, t); Pl.swK = 1; Pl.dth = 0; } }
  if (FILM.kneel) { Pl.swK = 1; diePose(Pl, TKN + Math.sin(now * 1.15) * 0.045 + Math.sin(now * 0.31) * 0.03); } Pl.tickBase(d); }
// from his knees into the game: he gets up by his weapon
function kneelRise() { const Pl = player, was = FILM.kneel; FILM.kneel = false; deadGone(); if (!was) return; dieEnd(Pl); if (!dieCan(Pl)) { Pl.set('idle'); Pl.play(IDLE_CLIP, true, 0); return; } Pl.set('rise'); if (dieBegin(Pl, true)) { Pl.stT = 1.02; Pl.iframe = Math.max(Pl.iframe || 0, 1.2); } else { Pl.set('idle'); Pl.play(IDLE_CLIP, true, 0); } }
function stageTick(d) { if (FILM.on) { filmTick(d); if (started) return; } const S = FILM.on ? SHOTS[FILM.i] : null, hero = !S || !!S.hero, Pl = player;
  if (S && !hero) { if (Pl.die) { dieEnd(Pl); FILM.kneel = false; } Pl.pos.set(S.c[0], 0, S.c[1]); Pl.root.visible = false; } else { if (!Pl.root.visible) { Pl.root.visible = true; FILM.kneel = false; if (Pl.die) dieEnd(Pl); } kneelTick(d); }
  deadPut(!S ? 'title' : S.dead || 'none'); deadTick(d); }
// a dead moon, low behind the trees and the chapel, half eaten by the mist: a disc of the world like the rest, only there while nobody plays
let deadMoon = null;
const FOG0 = scene.fog.color.clone();
function moonTick() { if (stageOn()) scene.fog.color.copy(FOGC); else if (!scene.fog.color.equals(FOG0)) scene.fog.color.copy(FOG0);   // the mist over things has the colour of the sky behind them here (in play it keeps the one it always had)
  const on = FILMON && !started && !GAL.on && !(FILM.on && SKYS[SHOTS[Math.max(0, FILM.i)].sky] !== SKYS[5]); if (!on) { if (deadMoon) deadMoon.visible = false; return; }
  if (!deadMoon) { const n = 384, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n), D = im.data, r = rng(4711), G = Array.from({ length: 17 * 17 }, () => r()), v = (u, w) => { const i = u | 0, j = w | 0, f = u - i, g = w - j, s = q => q * q * (3 - 2 * q), at = (a, b) => G[(a & 15) + (b & 15) * 17], F = s(f), H = s(g); return (at(i, j) * (1 - F) + at(i + 1, j) * F) * (1 - H) + (at(i, j + 1) * (1 - F) + at(i + 1, j + 1) * F) * H; };
    const fb = (u, w, k) => { let s = 0, a = 0.5; for (let o = 0; o < k; o++) { s += v(u + 60, w + 60) * a; const q = u * 1.62 - w * 1.18 + 3.7; w = u * 1.18 + w * 1.62 + 1.9; u = q; a *= 0.52; } return s / (1 - Math.pow(0.52, k)) * 0.96; };   // each finer layer turned against the one before: no squares
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const X = (i + 0.5) / n * 2 - 1, Y = (j + 0.5) / n * 2 - 1, d = Math.hypot(X, Y) / 0.5, sea = fb(X * 3.1, Y * 3.1, 5), wx = fb(X * 1.6 + 8, Y * 1.6, 3) - 0.5, cl = fb(X * 1.5 + 20, (Y + wx * 0.35) * 5.2, 5), disc = 1 - sm(0.94, 1.0, d), halo = Math.exp(-Math.max(0, d - 0.9) * 2.6) * 0.3 * (1 - sm(1.4, 1.98, d));
      const veil = 1 - 0.66 * sm(0.44, 0.68, cl) - 0.3 * sm(-0.05, 0.6, Y), lum = disc * (0.6 + 0.4 * sm(0.6, 0.38, sea)) * (1 - 0.25 * d * d) + (1 - disc) * 0.75, k = (j * n + i) * 4; D[k] = 214 * lum; D[k + 1] = 220 * lum; D[k + 2] = 222 * lum; D[k + 3] = 255 * clamp((disc * 0.92 + (1 - disc) * halo) * veil, 0, 1); }
    x.putImageData(im, 0, 0); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; deadMoon = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, fog: false, color: new THREE.Color(0.8, 0.82, 0.84) })); deadMoon.scale.setScalar(FMOON[3]); deadMoon.position.set(FMOON[0], FMOON[1], FMOON[2]); deadMoon.userData.noPort = true; deadMoon.renderOrder = -1; scene.add(deadMoon); }
  deadMoon.visible = true; deadMoon.lookAt(camera.position); }
const FMOON = (Q.get('fmoon') || '-7.5,13.5,-54,30').split(',').map(Number);
// ---------------- the opening
function filmPlay(then) { if (!FILMON || window.__nofilm || FILM.on) return then(); filmDom(); sfxOn(); ambience(); applyAudio(); filmSnd(); Object.assign(FILM, { on: true, at: performance.now(), t: 0, i: -1, u: 0, then, cut: true, vi: -1, bells: 0 }); FE.lit = 0; FE.say = null; FE.s.textContent = ''; FE.k.style.opacity = 1; FE.l.classList.remove('on');
  document.body.classList.add('film'); FE.r.classList.add('on'); skySnd(); }
function filmEnd(skip) { if (!FILM.on) return; const f = FILM.then; if (FILM.vs) { try { const g = FILM.vs._g; g.gain.setTargetAtTime(0, AC.currentTime, 0.06); FILM.vs.stop(AC.currentTime + 0.4); } catch (e) { } FILM.vs = null; }
  FILM.on = false; FILM.i = -1; FILM.then = null; FILM.cut = true; player.root.visible = true; FILM.kneel = false; if (player.die) dieEnd(player); if (bootPos) player.pos.copy(bootPos); document.body.classList.remove('film'); FE.s.textContent = ''; kneelTick(0); titleT0 = performance.now() / 1000;
  FE.k.style.opacity = 1; FE.r.classList.add('out'); requestAnimationFrame(() => requestAnimationFrame(() => { FE.k.style.transition = 'opacity 1.1s'; FE.k.style.opacity = 0; })); setTimeout(() => { FE.r.classList.remove('on', 'out'); FE.k.style.transition = ''; }, 1250); if (f) f(); }
function filmTick(d) { FILM.t += d; if (FILM.hold) FILM.t -= d; let i = 0, t = FILM.t; while (i < SHOTS.length && t >= SHOTS[i].d) { t -= SHOTS[i].d; i++; } if (i >= SHOTS.length) return filmEnd(false);
  if (i !== FILM.i) { FILM.i = i; FILM.cut = true; FILM.vi = -1; const S = SHOTS[i]; if (i === 0) sfx.toll(60, 0.3, 7, 0.8); if (i === 3) { SKS.next = 2.4; } if (S.logo) { sfx.toll(52, 0.5, 8, 0.85); FE.l.classList.add('on'); } }
  FILM.u = t; const S = SHOTS[i]; if (S.hero && !S.logo) { const n = t > 0.2 ? t > 3.2 ? 2 : 1 : 0; if (n > FILM.bells) { FILM.bells = n; sfx.toll(60, 0.3, 7, 0.8); } }
  FE.k.style.opacity = S.black ? 1 : (1 - Math.min(sm(0, i ? 0.55 : 1.8, t), 1 - sm(S.d - 0.5, S.d - 0.04, t))).toFixed(3);
  let w = ''; for (const [a, x] of S.say) if (t >= a) w = x; if (t > S.d - 0.6) w = ''; if (w !== FE.say) { FE.say = w; FE.s.classList.remove('on'); if (w) { FE.s.textContent = w; void FE.s.offsetWidth; FE.s.classList.add('on'); } }
  FE.lit = Math.max(0, FE.lit - d); FE.b.classList.toggle('lit', FE.lit > 0); let A = 0; for (const s of SHOTS) A += s.d; FE.g.style.transform = `scaleX(${Math.min(1, FILM.t / A).toFixed(3)})`; filmVoice(S, t); }
// the king's voice: one recording (assets/sfx/vo_open_0.mp3), each line set going at its moment; when the sound wakes late (a phone needs a touch first) it falls in where the line has got to
function filmSnd() { if (FILM.vo || !AC) return; FILM.vo = 1; loadSnd('vo_open_0.mp3').then(b => AC.decodeAudioData(b)).then(b => { FILM.vo = b; }).catch(() => { FILM.vo = null; }); dirgeOn(); }
function filmVoice(S, t) { if (S.vo === undefined || t < S.at || FILM.vi === S.vo || !AC || AC.state !== 'running' || !FILM.vo || FILM.vo === 1) return; const [o, n] = VOX[S.vo], k = t - S.at; FILM.vi = S.vo; if (k > n - 0.2) return;
  const s = AC.createBufferSource(), g = AC.createGain(), w = AC.createGain(); s.buffer = FILM.vo; g.gain.value = 1.55; w.gain.value = 0.42; s.connect(g).connect(AC._sg); g.connect(w).connect(AC._sw); s._g = g; s.start(0, o + k, n - k + 0.35); FILM.vs = s; }
// a low choir under the title and the opening; it dies away when the game begins
function dirgeOn() { if (!FILMON || FILM.dgAsk || !AC) return; FILM.dgAsk = true; loadSnd('amb_dirge_0.mp3').then(b => AC.decodeAudioData(b)).then(b => { if (started) { FILM.dgAsk = false; return; } const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = loopBuf(b); s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(0.5, AC.currentTime, 1.6); s.connect(g).connect(AC._ag); s._g = g; s.start(); FILM.dg = s; }).catch(() => { FILM.dgAsk = false; }); }
function dirgeOff() { const s = FILM.dg; FILM.dg = null; FILM.dgAsk = false; if (s) { s._g.gain.setTargetAtTime(0, AC.currentTime, 0.9); s.stop(AC.currentTime + 5); } }
// the title is silent until the first touch or key (browsers want one); then the wind and the choir
if (FILMON) { const wake = () => { if (started) return off(); if (!titleOn && !FILM.on) return; sfxOn(); ambience(); applyAudio(); dirgeOn(); off(); }, off = () => { removeEventListener('pointerdown', wake, true); removeEventListener('keydown', wake, true); }; addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true); }
const _fp = V3(), _fl = V3(), filmFov = f => { const a = camera.aspect; return a >= 1.45 ? f : 2 * Math.atan(Math.tan(f * Math.PI / 360) * Math.min(1.75, Math.pow(1.45 / a, 0.62))) * 57.2958; };
function filmCam() { const S = SHOTS[FILM.i]; if (!S) return; const B = bootPos || player.pos, k0 = clamp(FILM.u / S.d, 0, 1), k = k0 * 0.55 + sm(0, 1, k0) * 0.45, o = S.hero ? B : null; _fp.set(...S.p).lerp(_fl.set(...S.q), k); const lk = titleLook.set(...S.l).lerp(_fl.set(...S.m), k); if (o) { _fp.x += o.x; _fp.z += o.z; lk.x += o.x; lk.z += o.z; }
  _fp.x += Math.sin(now * 0.7) * 0.012; _fp.y += Math.sin(now * 0.93 + 1) * 0.01; camera.position.copy(_fp); camera.lookAt(lk); const f = filmFov(S.f); if (Math.abs(camera.fov - f) > 0.01) { camera.fov = f; camera.updateProjectionMatrix(); }
  if (S.lamp) { heroLight.position.set(S.lamp[0] + (o ? o.x : 0), S.lamp[1], S.lamp[2] + (o ? o.z : 0)); heroLight.intensity = S.lamp[3]; } else heroLight.intensity = 0; }
