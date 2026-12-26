import * as THREE from 'three';
import { load, Person } from './person.js';
import { Torch } from './torch.js';
import { yard, height, HOUSE } from './yard.js';

const $ = i => document.getElementById(i), phone = matchMedia('(hover: none)').matches || innerWidth < 760, TOTAL = 10.27e6;
const GAITS = { walk: '걷기', run: '달리기', creep: '살금살금', limp: '절뚝이기' }, STILLS = { idle: '서 있기', look: '살피기', light: '웅크리기', cold: '추위', scared: '겁먹음' };
const both = o => Object.fromEntries(Object.entries(o).flatMap(([k, w]) => k.endsWith('*') ? ['l', 'r'].map(s => [k.slice(0, -1) + s, w]) : k.endsWith('+') ? ['lb', 'lt', 'rb', 'rt'].map(s => [k.slice(0, -1) + s, w]) : [[k, w]]));
const FACES = {
  무표정: {}, 미소: { 'lip_corner_puller_*': .72, 'cheek_raiser_*': .55, 'dimpler_*': .2, 'inner_brow_raiser_*': .2 },
  웃음: { 'lip_corner_puller_*': 1, jaw_drop: .32, 'cheek_raiser_*': .75, 'upper_lip_raiser_*': .3, 'inner_brow_raiser_*': .35, 'outer_brow_raiser_*': .1 },
  놀람: { jaw_drop: .55, 'inner_brow_raiser_*': 1, 'outer_brow_raiser_*': 1, 'upper_lid_raiser_*': 1 },
  공포: { 'inner_brow_raiser_*': 1, 'brow_lowerer_*': .45, 'upper_lid_raiser_*': 1, 'lip_stretcher_*': .9, jaw_drop: .22, 'lower_lip_depressor_*': .5 },
  분노: { 'brow_lowerer_*': 1, 'lid_tightener_*': .8, 'upper_lid_raiser_*': .5, 'lip_pressor_*': 1, 'lip_tightener_*': .7, 'nose_wrinkler_*': .45, chin_raiser_b: .4 },
  슬픔: { 'inner_brow_raiser_*': 1, 'brow_lowerer_*': .5, 'lip_corner_depressor_*': 1, chin_raiser_b: .6, chin_raiser_t: .3, 'eyes_closed_*': .22 },
  혐오: { 'nose_wrinkler_*': 1, 'upper_lip_raiser_*': .9, 'lip_corner_depressor_*': .6, 'brow_lowerer_*': .6, 'lid_tightener_*': .5 },
  의심: { brow_lowerer_l: .9, outer_brow_raiser_r: 1, inner_brow_raiser_r: .6, 'lip_pressor_*': .6, mouth_left: .35, 'lid_tightener_*': .6 },
  '혀 내밀기': { tongue_out: 1, jaw_drop: .42, 'lip_corner_puller_*': .3, eyes_closed_r: 1, cheek_raiser_r: .8 },
};
const SHAPES = [['skel0', '키', -2.5, 2.5], ['body0', '체격', -2.2, 3], ['body1', '근육형 ↔ 곡선형', -2.2, 2.2], ['skel3', '상체 길이', -3, 3], ['body4', '골반', -3, 3], ['face0', '얼굴 폭', -3, 3], ['face1', '이목구비 깊이', 3, -3], ['face2', '턱', -3, 3], ['face3', '눈매', -3, 3], ['face5', '입매', -3, 3]];
const TOPS = ['#6b2226', '#2f4a39', '#27384f', '#8a7a5c', '#3b3436'];
const buttons = (el, list, on) => { el.innerHTML = ''; for (const [k, t] of list) { const b = document.createElement('button'); b.textContent = t; b.dataset.k = k; b.setAttribute('aria-pressed', false); b.onclick = () => on(k, b); el.append(b); } };
const mark = (el, k) => el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));

try { await start(); } catch (e) { console.error(e); $('bar').parentNode.hidden = true; $('say').textContent = /webgl/i.test(e.message) ? '이 브라우저에서 3D 화면(WebGL)을 켤 수 없습니다.' : '불러오지 못했습니다. 페이지를 새로 고쳐 주세요.'; }

async function start() {
  const canvas = $('view'), ren = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = .92; ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
  let dpr = Math.min(devicePixelRatio, phone ? 1.6 : 2); const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, .05, 90);
  const sky = () => { // what eyes and leather reflect: a dark sky, snow below, one warm window
    const s = new THREE.Scene(), add = (c, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }; s.background = new THREE.Color('#1a2735'); add(new THREE.Color(.42, .52, .64), 0, -4, 0, 20, 20); add(new THREE.Color(6, 3.8, 2.0), 4, 1.5, 3, .7, .7); add(new THREE.Color(4, 5, 6.5), -3, 5, 5, 2.4, 2.4);
    const g = new THREE.PMREMGenerator(ren); scene.environment = g.fromScene(s, .02).texture; scene.environmentIntensity = .55;
  }; sky(); canvas.addEventListener('webglcontextrestored', () => setTimeout(sky));
  const world = yard(scene, phone), kit = await load('./', n => { $('bar').style.width = Math.min(100, n / TOTAL * 100) + '%'; $('say').textContent = `사람을 불러오는 중 ${(n / 1e6).toFixed(1)} / ${(TOTAL / 1e6).toFixed(1)} MB`; }, document.documentElement.dataset.pack);
  $('say').textContent = '옷을 입히는 중'; await new Promise(r => setTimeout(r, 30));
  const P = new Person(kit), clip = kit.extras.clips; scene.add(P.root); P.play('idle', 0);

  const torch = new Torch(P), light = on => { torch.on = on; $('torch').setAttribute('aria-pressed', on); $('torch').textContent = on ? '손전등 끄기' : '손전등 켜기'; }; $('torch').onclick = () => light(!torch.on);

  // breath in the cold
  const puffT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#ffffff66'); g.addColorStop(.5, '#ffffff26'); g.addColorStop(1, '#ffffff00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const puffs = Array.from({ length: 8 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, transparent: true, depthWrite: false, opacity: 0, color: '#c9d8e8' })); s.life = 9; s.v = new THREE.Vector3(); scene.add(s); return s; }); let breathe = 1, puff = 0;

  // ---------- state
  const me = { pos: new THREE.Vector3(.7, 0, .7), yaw: .75, v: 0, gait: 'walk', still: 'idle', auto: false, way: 0 }, view = { yaw: .5, pitch: .13, dist: phone ? 4.4 : 3.9, cam: 'near' }, keys = new Set(), stick = { x: 0, y: 0 }, look = new THREE.Vector3(me.pos.x, 1.15, me.pos.z); let dist = view.dist + 1.6, bones = null, talking = false, base = {}, face = '무표정', talkAt = 0, vis = {};
  const WAY = [[2.6, .6], [2.9, -1.9], [.6, -2.6], [-2.8, -2.3], [-3.6, .8], [-1.2, 2.6], [1.4, 2.6]];
  const send = () => P.face({ ...base, ...(talking ? Object.fromEntries(Object.entries(vis).map(([k, w]) => [k, Math.min(1, (base[k] ?? 0) * .6 + w)])) : {}) });

  // ---------- controls
  addEventListener('keydown', e => { if (e.target.matches?.('input') || e.ctrlKey || e.metaKey) return; keys.add(e.code); if (/^(Arrow|Space)/.test(e.code) && !e.target.matches?.('button,summary')) e.preventDefault(); if (e.code === 'KeyF' && !e.repeat) light(!torch.on); if (e.code === 'KeyC') setGait(me.gait === 'creep' ? 'walk' : 'creep', false); if (/^(Key[WASD]|Arrow)/.test(e.code)) me.auto = false; });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  const fingers = new Map(); let pinch = 0;
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; canvas.focus({ preventScroll: true }); });
  canvas.addEventListener('pointermove', e => { const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f[0], dy = e.clientY - f[1]; fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; return; } view.yaw -= dx * .0062; view.pitch = Math.min(1.1, Math.max(-.12, view.pitch + dy * .0045)); });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, e => { fingers.delete(e.pointerId); pinch = 0; });
  const zoom = k => { view.dist = Math.min(9, Math.max(.62, view.dist * k)); mark($('cams'), ''); }; canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .0011)); }, { passive: false });
  const pad = $('stick'), nub = $('nub'), drag = e => { const r = pad.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; nub.style.transform = `translate(${x * R * .7}px, ${y * R * .7}px)`; };
  pad.addEventListener('pointerdown', e => { pad.setPointerCapture(e.pointerId); me.auto = false; drag(e); }); pad.addEventListener('pointermove', e => pad.hasPointerCapture(e.pointerId) && drag(e)); for (const t of ['pointerup', 'pointercancel']) pad.addEventListener(t, () => { stick.x = stick.y = 0; nub.style.transform = ''; });

  // ---------- panel
  const tab = t => { document.querySelectorAll('[data-p]').forEach(p => p.hidden = p.dataset.p !== t); document.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-selected', b.dataset.t === t)); $('panel').classList.remove('shut'); me.tab = t; };
  document.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tab(b.dataset.t); if (b.dataset.t === 'face' && view.dist > 1.6) camera('face'); }); $('fold').onclick = () => $('panel').classList.toggle('shut');
  const setGait = (g, go = true) => { me.gait = g; me.auto = go; mark($('gaits'), g); if (go) { mark($('stills'), ''); if (view.dist < 2) camera('near'); } };
  buttons($('gaits'), Object.entries(GAITS), k => setGait(k, !(me.auto && me.gait === k)));
  const setStill = k => { me.still = k; me.auto = false; mark($('stills'), k); }; buttons($('stills'), Object.entries(STILLS), setStill);
  const setFace = k => { face = k; base = both(FACES[k]); mark($('faces'), k); $('muscles').querySelectorAll('input').forEach(i => { i.value = base[i.name] ?? 0; }); send(); }; buttons($('faces'), Object.keys(FACES).map(k => [k, k]), setFace);
  $('talk').onclick = () => { talking = !talking; $('talk').setAttribute('aria-pressed', talking); $('talk').textContent = talking ? '말 멈추기' : '말하기'; send(); };
  for (const n of Object.keys(P.meshes.face.morphTargetDictionary)) { const l = document.createElement('label'), i = document.createElement('input'); l.append(n.replaceAll('_', ' '), document.createElement('span'), i); Object.assign(i, { type: 'range', min: 0, max: 1, step: .01, value: 0, name: n }); i.oninput = () => { base[n] = +i.value; mark($('faces'), ''); send(); }; $('muscles').append(l); }
  const tall = () => { let a = 9, b = -9; for (let i = 1; i < P.p.length; i += 3) { if (P.p[i] < a) a = P.p[i]; if (P.p[i] > b) b = P.p[i]; } return Math.round((b - a) * 100); };
  const outs = {}, ins = {}, show = () => { for (const [k, , a, b] of SHAPES) { const w = P.coef[k] ?? 0; ins[k].value = a < b ? w : -w; outs[k].textContent = k === 'skel0' ? tall() + 'cm' : w ? (w > 0 ? '+' : '−') + Math.abs(w).toFixed(1) : '평균'; } torch.fit(); };
  for (const [k, t, a, b] of SHAPES) { const l = document.createElement('label'), o = outs[k] = document.createElement('output'), i = ins[k] = document.createElement('input'); l.append(t, o, i); Object.assign(i, { type: 'range', min: Math.min(a, b), max: Math.max(a, b), step: .05, value: 0, id: 's-' + k }); let due = 0; i.oninput = () => { if (due) return; due = requestAnimationFrame(() => { due = 0; P.shape({ [k]: a < b ? +i.value : -i.value }); show(); }); }; $('sliders').append(l); }
  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random()), clampN = (x, m) => Math.max(-m, Math.min(m, x));
  $('any').onclick = () => { const c = {}; for (const k in kit.modes) c[k] = clampN(gauss() * (k[0] === 'f' ? 1.35 : 1.05), 2.4); P.shape(c, true); top(TOPS[Math.random() * TOPS.length | 0]); P.look.set({ hat: ['#c9b48a', '#7a2a24', '#30353c', '#b7bcc0'][Math.random() * 4 | 0], leg: ['#25282d', '#3a3227', '#2a3446'][Math.random() * 3 | 0], hair: ['#1d1512', '#0f0d0d', '#3a2417', '#6b6460'][Math.random() * 4 | 0] }); show(); };
  $('plain').onclick = () => { P.shape({}, true); show(); };
  const camera = k => { view.cam = k; Object.assign(view, { near: { dist: phone ? 4.4 : 3.9, pitch: .13 }, face: { dist: .86, pitch: .03, yaw: me.yaw + .22 }, far: { dist: 7.5, pitch: .3 }, back: { dist: 3.4, pitch: .2, yaw: me.yaw + Math.PI } }[k]); mark($('cams'), k); }; buttons($('cams'), [['near', '전신'], ['face', '얼굴'], ['far', '멀리'], ['back', '뒤에서']], camera);
  let mode = 'worn'; const see = k => { mode = k; mark($('views'), k); const d = k !== 'bare'; if (P.dressed !== d) { P.dressed = d; P.wear(); } if (bones) { scene.remove(bones); bones.dispose(); bones = null; } P.look.skin.wireframe = k === 'wire'; if (k === 'bones') { bones = new THREE.SkeletonHelper(P.bones.hips); bones.material.depthTest = false; bones.material.vertexColors = false; bones.material.color.set('#fff'); bones.renderOrder = 9; scene.add(bones); } }; buttons($('views'), [['worn', '옷 입은 모습'], ['bare', '점토 원본'], ['bones', '뼈대 겹치기'], ['wire', '그물망']], see);
  const top = c => { P.look.set({ top: c }); $('tops').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === c)); }; for (const c of TOPS) { const b = document.createElement('button'); b.style.background = c; b.dataset.k = c; b.setAttribute('aria-label', '스웨터 색 ' + (TOPS.indexOf(c) + 1)); b.onclick = () => top(c); $('tops').append(b); }
  tab('move'); mark($('gaits'), 'walk'); mark($('stills'), 'idle'); setFace('무표정'); camera('near'); view.yaw = me.yaw - .55; see('worn'); top(TOPS[0]); show(); if (phone) $('panel').classList.add('shut');

  // what a reload should keep
  const back = d => { if (!d?.shape) return; P.shape(d.shape, true); show(); setGait(d.gait, false); setStill(d.still); setFace(d.face); top(d.top ?? TOPS[0]); light(!!d.torch); }; let topNow = () => $('tops').querySelector('[aria-pressed=true]')?.dataset.k;
  const hot = self.claude?.hot; hot?.snapshot?.(() => ({ shape: P.coef, gait: me.gait, still: me.still, face, top: topNow(), torch: torch.on })); if (hot?.ready) hot.ready(back); else back(hot?.data);

  const size = () => { const w = innerWidth, h = innerHeight; ren.setPixelRatio(dpr); ren.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 46 : 36; cam.updateProjectionMatrix(); }; addEventListener('resize', size); size();

  // ---------- every frame
  const v = new THREE.Vector3(), h = new THREE.Vector3(), q = new THREE.Quaternion(), ang = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), feet = { left: { px: 99, pz: 99 }, right: { px: 99, pz: 99 } }; let last = performance.now(), T = 0, slow = 0, count = 0, ms = 16, cur = 'idle', hush = false;
  function move(dt) {
    const k = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0); let x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + stick.x, z = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp') + stick.y; const amt = Math.hypot(x, z); let gait = me.gait, turn = 7;
    let dir = null; if (amt > .18) { dir = Math.atan2(x, z) + view.yaw; if (gait === 'walk' && (keys.has('ShiftLeft') || keys.has('ShiftRight') || Math.hypot(stick.x, stick.y) > .93)) gait = 'run'; }
    else if (me.auto) { const w = WAY[me.way]; if (Math.hypot(w[0] - me.pos.x, w[1] - me.pos.z) < 1.05) me.way = (me.way + 1) % WAY.length; dir = Math.atan2(WAY[me.way][0] - me.pos.x, WAY[me.way][1] - me.pos.z); turn = 2.6; }
    const want = dir === null ? me.still : gait; if (want !== cur) { P.play(want, dir === null || cur in STILLS ? .32 : .25); cur = want; }
    const goal = dir === null ? 0 : clip[gait].speed * P.stride; me.v += (goal - me.v) * (1 - Math.exp(-dt * 9)); if (goal && cur in GAITS) P.acts[cur].timeScale = Math.max(.55, me.v / goal);
    if (dir !== null) me.yaw += ang(dir, me.yaw) * (1 - Math.exp(-dt * turn)); if (me.v > .01) { me.pos.x += Math.sin(me.yaw) * me.v * dt; me.pos.z += Math.cos(me.yaw) * me.v * dt; }
    const r = Math.hypot(me.pos.x, me.pos.z); if (r > 15) { me.pos.x *= 15 / r; me.pos.z *= 15 / r; } const hx = HOUSE.w / 2 + .4, hz = HOUSE.d / 2 + .4, dx = me.pos.x - HOUSE.x, dz = me.pos.z - HOUSE.z; if (Math.abs(dx) < hx && Math.abs(dz) < hz) { if (hx - Math.abs(dx) < hz - Math.abs(dz)) me.pos.x = HOUSE.x + Math.sign(dx) * hx; else me.pos.z = HOUSE.z + Math.sign(dz) * hz; }
    me.pos.y = height(me.pos.x, me.pos.z); const dz2 = me.pos.z - (HOUSE.z + HOUSE.d / 2); if (Math.abs(me.pos.x - HOUSE.x - .1) < 1.35 && dz2 < 1.05) me.pos.y = Math.max(me.pos.y, .12 * Math.min(1, (1.05 - dz2) / .12));
  }
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; T += dt; move(dt);
    if (talking && T > talkAt) { talkAt = T + .07 + Math.random() * .11; const o = Math.random(), a = Math.random(); vis = both(o < .16 ? { 'lip_pressor_*': .5 } : o < .5 ? { jaw_drop: .12 + a * .3, 'lower_lip_depressor_*': .3 * a } : o < .72 ? { jaw_drop: .10 + a * .12, 'lip_pucker_*': .5 + a * .3, 'lip_funneler_+': .4 } : { jaw_drop: .08 + a * .1, 'lip_stretcher_*': .45, 'upper_lip_raiser_*': .25 }); if (Math.random() < .1) vis.inner_brow_raiser_l = vis.inner_brow_raiser_r = .5; if (Math.random() < .05) { vis = {}; talkAt = T + .45; } send(); }
    P.root.position.copy(me.pos); P.root.rotation.y = me.yaw; torch.release(); P.update(dt); torch.hold(dt); P.root.updateMatrixWorld(true);
    // the eyes meet the camera when it is in front
    P.bones.head.getWorldPosition(h); P.bones.head.getWorldQuaternion(q); v.copy(cam.position).sub(h).applyQuaternion(q.invert()); const gx = Math.atan2(v.x, v.z), gy = Math.atan2(v.y - .07, Math.hypot(v.x, v.z)), sees = Math.abs(gx) < .75 && v.length() < 3; P.gaze.x += ((sees ? Math.max(-.5, Math.min(.5, gx)) : 0) - P.gaze.x) * (1 - Math.exp(-dt * 8)); P.gaze.y += ((sees ? Math.max(-.3, Math.min(.3, gy)) : 0) - P.gaze.y) * (1 - Math.exp(-dt * 8));
    // a print where a foot comes to rest
    for (const k of ['left', 'right']) { const f = feet[k]; P.bones[k + '_toe_base'].getWorldPosition(v); const sp = Math.hypot(v.x - f.x, v.z - f.z) / Math.max(dt, .001), porch = Math.abs(me.pos.x - HOUSE.x - .1) < 1.4 && me.pos.z < HOUSE.z + HOUSE.d / 2 + 1.1; f.x = v.x; f.z = v.z; if (v.y - me.pos.y < .075 && sp < .3 + me.v * .15 && !porch) { P.bones[k + '_foot'].getWorldPosition(h); const x = v.x * .62 + h.x * .38, z = v.z * .62 + h.z * .38; if (Math.hypot(x - f.px, z - f.pz) > .12) { f.px = x; f.pz = z; world.step(x, z, Math.atan2(v.x - h.x, v.z - h.z)); } } }
    breathe -= dt * (cur === 'run' ? 2.6 : cur === 'scared' ? 1.7 : 1); if (breathe < 0) breathe = 3; if (breathe < .55 && T > puff) { puff = T + .13; const s = puffs.reduce((a, b) => a.life > b.life ? a : b); P.bones.head.getWorldQuaternion(q); s.position.set(0, -.005, .135).applyQuaternion(q).add(P.bones.head.getWorldPosition(h)); s.v.set(0, .05, .34).applyQuaternion(q); s.v.x += .1; s.life = 0; }
    for (const s of puffs) { s.life += dt; const u = s.life / 1.5; s.material.opacity = u < 1 ? .34 * Math.min(1, u * 8) * (1 - u) ** 1.6 : 0; s.visible = u < 1; s.scale.setScalar(.05 + u * .26); s.position.addScaledVector(s.v, dt); s.v.multiplyScalar(1 - dt * 1.8); }
    // camera
    const low = innerWidth <= 760 && !$('panel').classList.contains('shut'); dist += (view.dist * (low && view.dist > 2 ? 1.22 : 1) - dist) * (1 - Math.exp(-dt * 6)); const near = Math.max(0, Math.min(1, (2.4 - dist) / 1.4)); P.bones.head.getWorldPosition(h); h.y += .065; const wide = innerWidth > 760 && !$('panel').classList.contains('shut'); v.set(me.pos.x, me.pos.y + .98 * P.stride, me.pos.z).lerp(h, near); look.lerp(v, 1 - Math.exp(-dt * (near > .5 ? 12 : 8)));
    cam.position.set(Math.sin(view.yaw) * Math.cos(view.pitch), Math.sin(view.pitch), Math.cos(view.yaw) * Math.cos(view.pitch)).multiplyScalar(dist).add(look); cam.position.y = Math.max(cam.position.y, height(cam.position.x, cam.position.z) + .18); { const dx = cam.position.x - HOUSE.x, dz = cam.position.z - HOUSE.z, hx = HOUSE.w / 2 + .3, hz = HOUSE.d / 2 + .3; if (Math.abs(dx) < hx && Math.abs(dz) < hz) cam.position.z = HOUSE.z + hz; } cam.lookAt(look);
    const off = wide ? 164 : 0, rise = !wide && innerWidth <= 760 && !$('panel').classList.contains('shut') ? innerHeight * .20 : 0; if (off || rise) cam.setViewOffset(innerWidth, innerHeight, off, rise, innerWidth, innerHeight); else cam.clearViewOffset();
    world.tick(T, cam, me.pos, dpr * innerHeight / 900); if (!hush) ren.render(scene, cam);
    ms += (now - (frame.t ?? now) - ms) * .05; frame.t = now; if (++count % 45 === 0) { $('stat').textContent = `초당 ${Math.round(1000 / Math.max(1, ms))}장, 삼각형 74,000개, 뼈 88개, 표정 68개`; slow = ms > 26 ? slow + 1 : 0; if (slow > 2 && dpr > .9) { dpr *= .8; slow = 0; size(); } }
  }
  ren.compile(scene, cam); $('load').hidden = true; ren.setAnimationLoop(frame); Object.assign(window, { gnm: { P, me, view, camera, setGait, setStill, setFace, see, tab, light, skip: s => { hush = true; for (let i = 0; i < s * 30; i++) frame(last + 33.4); hush = false; last = performance.now(); } } });
}
