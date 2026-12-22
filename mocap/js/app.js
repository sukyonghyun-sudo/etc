import * as THREE from 'three';
import { solve, finish, legsVisible, DEFAULTS, editWeight } from './solve.js';
import { Viewer, HANDLES, fk } from './viewer.js';
import { toBVH, toFBX, toGLB, toJSON, sceneToGLB } from './export.js';
import { bakeRetarget } from './retarget.js';
import { fkBuffers } from './rig.js';
import { zip } from './zip.js';
import { INTENTS } from './intent.js';
import { SAMPLES, sampleTrack } from './samples.js';

const $ = id => document.getElementById(id), video = $('video'), over = $('over'), tl = $('tl');
const S = { tracks: [], who: 0, params: { ...DEFAULTS }, edits: [], contacts: null, trim: null, solved: null, view: null, f: 0, playing: false, hasVideo: false, name: 'mocap', nativeFps: 30 };
const raw = () => S.tracks[S.who];
const css = n => { const c = document.createElement('canvas').getContext('2d'), p = document.createElement('i'); p.style.color = `var(${n})`; document.body.append(p); c.fillStyle = getComputedStyle(p).color; p.remove(); c.fillRect(0, 0, 1, 1); const d = c.getImageData(0, 0, 1, 1).data; return `rgb(${d[0]},${d[1]},${d[2]})`; };
let C = {}, toastT;
const toast = m => { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 4500); };
const JN = { Hips: '골반', Spine: '허리', Spine1: '등', Spine2: '가슴', Neck: '목', Head: '머리', Shoulder: '어깨', Arm: '위팔', ForeArm: '아래팔', Hand: '손', UpLeg: '허벅지', Leg: '종아리', Foot: '발', ToeBase: '발가락' };
const kor = b => b.replace(/^(Left|Right)?(.+)$/, (_, s, r) => (s ? (s === 'Left' ? '왼쪽 ' : '오른쪽 ') : '') + (JN[r] || r));

// ---- 3D view ----
let base = null;
const V = new Viewer($('vp'), {
  onPick: b => { V.select(b); poseBar(); },
  onEdit: (ph, bone, q, p) => {
    if (ph === 'start') { pause(); return; }
    push(); const trim = S.trim || [0, S.solved.n - 1], fr = S.f, mv = V.gz.mode === 'translate', last = [...S.edits].reverse().find(e => e.bone === bone);
    if (last && last.frame === fr) { last.q = new THREE.Quaternion(...last.q).multiply(new THREE.Quaternion(...q)).toArray(); last.p = (last.p || [0, 0, 0]).map((v, i) => v + (mv ? p[i] : 0)); }
    else S.edits.push({ bone, frame: fr, radius: +($('rad')?.value ?? 10), q, p: mv ? p : [0, 0, 0] });
    refresh(); poseBar();
  },
});
function theme() { for (const k of ['ink', 'dim', 'line', 'act', 'left', 'right', 'bg', 'panel', 'floor', 'grid', 'on']) C[k] = css('--' + k); const m = C.floor.match(/\d+/g); V.theme(C.floor, C.grid, +m[0] < 90); drawTL(); }
new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', theme);

// ---- history ----
const undo = [], redo = [], snap = () => JSON.stringify({ params: S.params, edits: S.edits, trim: S.trim, contacts: S.contacts && { L: [...S.contacts.L], R: [...S.contacts.R] } });
function push() { undo.push(snap()); if (undo.length > 100) undo.shift(); redo.length = 0; hist(); }
function restore(j) { const o = JSON.parse(j); S.params = o.params; S.edits = o.edits; S.trim = o.trim; S.contacts = o.contacts && { L: Int8Array.from(o.contacts.L), R: Int8Array.from(o.contacts.R) }; panel(); resolve(); poseBar(); }
const hist = () => { $('undo').disabled = !undo.length; $('redo').disabled = !redo.length; };
$('undo').onclick = () => { if (undo.length) { redo.push(snap()); restore(undo.pop()); hist(); } }; $('redo').onclick = () => { if (redo.length) { undo.push(snap()); restore(redo.pop()); hist(); } };

// ---- solve pipeline ----
function resolve() { if (!raw()) return; S.solved = solve(raw(), S.params, S.contacts); refresh(); intentList(); }
function refresh() {
  if (!S.solved) return; const n = S.solved.n; if (S.trim) S.trim = [Math.min(S.trim[0], n - 1), Math.min(S.trim[1], n - 1)];
  S.view = finish(S.solved, S.params, S.edits, S.trim); V.setClip(S.view); show(S.f); editList(); drawTL();
}
let rq; const lazy = () => { cancelAnimationFrame(rq); rq = requestAnimationFrame(resolve); };
const range = () => S.trim || [0, (S.solved?.n || 1) - 1];
function show(f, sync = true) {
  if (!S.solved) return; const [a, b] = range(); S.f = Math.max(0, Math.min(S.solved.n - 1, f)); V.show(Math.max(a, Math.min(b, S.f)) - a);
  if (sync && S.hasVideo && !S.playing) video.currentTime = Math.min(video.duration || 1e9, raw().from + (S.f + .5) / raw().fps);
  $('time').textContent = `${(S.f / raw().fps).toFixed(2)}초, 프레임 ${S.f} / ${S.solved.n - 1}`; drawOver(); drawTL();
}

// ---- transport ----
let clock = 0, lastT = 0;
function play() { if (!S.solved) return; const [a, b] = range(); if (S.f >= b || S.f < a) show(a); S.playing = true; $('play').textContent = '정지'; clock = S.f / raw().fps; lastT = performance.now(); video.playbackRate = +$('rate').value; if (S.hasVideo) video.play().catch(() => {}); requestAnimationFrame(step); }
function pause() { if (!S.playing) return; S.playing = false; $('play').textContent = '재생'; video.pause(); show(S.f); }
function step(t) {
  if (!S.playing) return; const r = raw(), [a, b] = range(); clock += (t - lastT) / 1000 * $('rate').value; lastT = t;
  if (S.hasVideo && !video.seeking && !video.paused) { const vt = video.currentTime - r.from; if (Math.abs(vt - clock) > .12) clock = vt; else clock += (vt - clock) * .1; }
  let f = Math.floor(clock * r.fps); if (f > b) { f = a; clock = a / r.fps; if (S.hasVideo) { video.currentTime = r.from + clock; video.play().catch(() => {}); } V.snap = true; }
  if (f !== S.f) show(f, false); requestAnimationFrame(step);
}
$('play').onclick = () => S.playing ? pause() : play(); $('prev').onclick = () => { pause(); show(S.f - 1); }; $('next').onclick = () => { pause(); show(S.f + 1); }; $('rate').onchange = () => video.playbackRate = +$('rate').value;
const setTrim = (a, b) => { push(); S.trim = a <= 0 && b >= S.solved.n - 1 ? null : [a, b]; refresh(); };
$('tIn').onclick = () => S.solved && S.f < range()[1] - 1 && setTrim(S.f, range()[1]); $('tOut').onclick = () => S.solved && S.f > range()[0] + 1 && setTrim(range()[0], S.f); $('tAll').onclick = () => S.solved && S.trim && setTrim(0, 1e9);
addEventListener('keydown', e => {
  if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && !/range|checkbox|radio/.test(e.target.type)) return; const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); (e.shiftKey ? $('redo') : $('undo')).click(); } else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); $('redo').click(); }
  else if (e.ctrlKey || e.metaKey || e.altKey) return;
  else if (k === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('play').click(); } else if (k === 'arrowleft' && e.target.type !== 'range') $('prev').click(); else if (k === 'arrowright' && e.target.type !== 'range') $('next').click(); else if (k === 'i') $('tIn').click(); else if (k === 'o') $('tOut').click();
});

// ---- video in ----
let vurl;
function leaveSample() { if (!S.sample) return; S.sample = null; S.params = { ...DEFAULTS }; panel(); samples(); }
const problem = m => { const p = $('problem'); p.hidden = !m; $('pMsg').textContent = m || ''; };
// Which video codec is inside? Only used to explain a file that will not open.
async function codecOf(blob) {
  const n = blob.size, k = 4e6, bits = [blob.slice(0, k), blob.slice(Math.max(k, n - k), n)]; let t = '';
  for (const b of bits) t += new TextDecoder('latin1').decode(await b.arrayBuffer());
  return /hvc1|hev1|dvh1/.test(t) ? 'HEVC(H.265)' : /ap4h|apch|apcn|apcs/.test(t) ? 'ProRes' : /av01/.test(t) ? 'AV1' : /mp4v/.test(t) ? 'MPEG-4' : '';
}
// Phones do not decode a picture until playback is asked for, so nudge play() and never wait forever.
function loadMedia(url) {
  return new Promise((res, rej) => {
    const t0 = Date.now(), end = (f, x) => { clearInterval(iv); video.onerror = null; f(x); };
    const iv = setInterval(() => {
      if (video.readyState >= 2 && video.videoWidth) end(res); else if (video.readyState >= 2 && !video.videoWidth) end(rej, new Error('codec')); else if (Date.now() - t0 > 20000) end(rej, new Error('timeout'));
    }, 60);
    video.onerror = () => end(rej, new Error('codec')); video.muted = true; video.playsInline = true; video.preload = 'auto'; video.src = url; video.load(); video.play().then(() => S.playing || video.pause()).catch(() => {});
  });
}
async function openVideo(blob, name) {
  if (S.busy) { toast('지금 작업이 끝난 뒤에 열어 주세요.'); return; } leaveSample(); pause(); problem(''); if (vurl) URL.revokeObjectURL(vurl); vurl = URL.createObjectURL(blob); $('empty').hidden = true; S.busy = true; $('run').disabled = true; V.blank();
  S.hasVideo = false; S.tracks = []; S.solved = S.view = null; S.edits = []; S.contacts = null; S.trim = null; S.f = 0; undo.length = redo.length = 0; hist(); who(); editList(); $('report').replaceChildren(); $('time').textContent = ''; drawOver(); drawTL();
  $('meta').textContent = name || ''; $('busy').hidden = false; $('bStop').hidden = true; $('bBar').removeAttribute('value'); $('bMsg').textContent = '영상 불러오는 중'; let auto = false;
  try {
    await loadMedia(vurl); video.pause();
    if (!isFinite(video.duration)) await new Promise(r => { video.ondurationchange = () => isFinite(video.duration) && r(); video.currentTime = 1e7; setTimeout(r, 4000); });
    video.currentTime = 0; S.hasVideo = true;
    S.name = (name || 'mocap').replace(/\.[^.]+$/, ''); $('fname').value = S.name; const d = video.duration, cut = Math.min(d, 20);
    $('from').value = 0; $('to').value = cut.toFixed(1); $('from').max = $('to').max = d.toFixed(1);
    const { detectFps } = await tracker(); S.nativeFps = await detectFps(video); $('meta').textContent = `${name || ''} ${video.videoWidth}×${video.videoHeight}, ${d.toFixed(1)}초, ${+S.nativeFps.toFixed(2)} fps`; $('meta').title = $('meta').textContent;
    $('run').disabled = false; tab('track'); auto = true; if (cut < d) toast('긴 영상이라 앞 20초만 먼저 추출합니다. 추적 탭에서 구간을 바꿀 수 있습니다.');
  } catch (e) {
    console.error(e); const c = await codecOf(blob).catch(() => ''); video.removeAttribute('src'); video.load();
    problem((e.message === 'timeout' ? '영상을 불러오다 멈췄습니다.' : e.message === 'codec' ? '이 브라우저가 이 영상을 재생하지 못합니다.' : '영상을 열지 못했습니다. ' + e.message) + (c ? ` 영상 형식이 ${c}입니다.` : '') +
      (/HEVC|ProRes/.test(c) ? ' 아이폰이나 갤럭시에서 고효율로 찍은 영상에 흔합니다. 다른 브라우저(Safari, Edge)로 열거나, MP4(H.264)로 변환해서 다시 올려 주세요. 아이폰은 설정 > 카메라 > 포맷에서 "높은 호환성"을 고르면 다음 촬영부터 바로 열립니다.' : ' MP4(H.264)로 변환해서 다시 올려 주세요.'));
  } finally { S.busy = false; $('busy').hidden = true; $('bStop').hidden = false; $('bBar').value = 0; }
  if (auto) $('run').click();
}
let trk; const tracker = () => trk ||= import('./tracker.js');
$('pick').onclick = $('empty').onclick = () => $('fVideo').click(); $('pBtn').onclick = () => $('fVideo').click(); $('fVideo').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) openVideo(f, f.name); };
const st = document.body; let dc = 0;
st.addEventListener('dragenter', () => { dc++; $('stage').classList.add('drop'); }); st.addEventListener('dragleave', () => { if (--dc <= 0) { dc = 0; $('stage').classList.remove('drop'); } }); st.addEventListener('dragover', e => e.preventDefault());
st.addEventListener('drop', e => { e.preventDefault(); dc = 0; $('stage').classList.remove('drop'); const f = e.dataTransfer.files[0]; if (!f) return; if (/\.(glb|gltf|fbx|vrm)$/i.test(f.name)) loadChar(f); else if (/\.json$/i.test(f.name)) loadProj(f); else openVideo(f, f.name); });

let rec;
$('cam').onclick = async () => {
  if (rec) { rec.stop(); return; } if (S.busy) return;
  let ms; try { ms = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } }); } catch (e) { toast(e.name === 'NotFoundError' ? '연결된 카메라가 없습니다.' : '카메라를 쓸 수 없습니다. 브라우저의 카메라 권한을 확인하거나 영상 파일을 열어 주세요.'); return; }
  leaveSample(); problem(''); pause(); S.tracks = []; S.solved = S.view = null; S.hasVideo = false; V.blank(); drawOver(); drawTL(); $('run').disabled = true;
  $('empty').hidden = true; video.removeAttribute('src'); video.srcObject = ms; video.play(); $('live').hidden = false; const parts = [], t0 = Date.now(), ty = ['video/webm;codecs=vp9', 'video/webm', 'video/mp4'].find(t => MediaRecorder.isTypeSupported(t));
  const iv = setInterval(() => $('recT').textContent = ((Date.now() - t0) / 1000).toFixed(1) + '초', 100);
  rec = new MediaRecorder(ms, { mimeType: ty, videoBitsPerSecond: 8e6 }); rec.ondataavailable = e => parts.push(e.data);
  rec.onstop = () => { clearInterval(iv); ms.getTracks().forEach(t => t.stop()); video.srcObject = null; $('live').hidden = true; $('cam').textContent = '웹캠 녹화'; rec = null; openVideo(new Blob(parts, { type: ty }), '웹캠.webm'); }; rec.start(500); $('cam').textContent = '녹화 끝내기';
};

// ---- tracking ----
// While tracking, solve just the last few frames so the dummy follows along.
let sig, liveL = null, liveC = null;
function live(t, i) {
  if (!t || !t.ok[i]) return; const a = Math.max(0, i - 11), n = i - a + 1; if (n < 5) return; const cut = (x, k) => x.subarray(a * k, (i + 1) * k);
  try {
    const c = solve({ ...t, n, world: cut(t.world, 99), image: cut(t.image, 66), vis: cut(t.vis, 33), ok: cut(t.ok, 1), hands: { L: cut(t.hands.L, 63), R: cut(t.hands.R, 63) }, handOk: { L: cut(t.handOk.L, 1), R: cut(t.handOk.R, 1) } }, { ...S.params, lengths: liveL, footLock: 0, intent: 0 });
    liveL ||= { ...c.rig.L }; c.root = c.root.map((v, k) => k % 3 === 1 ? v : 0); const o = (n - 1) * c.rig.bones.length * 4, q = c.q; // ease toward each new estimate; the newest frame is always the shakiest
    if (liveC && liveC.q.length === q.length - o) for (let b = 0; b < liveC.q.length; b += 4) { let d = 0, l = 0; for (let k = 0; k < 4; k++) d += liveC.q[b + k] * q[o + b + k]; const w = .3 + .5 * Math.min(1, Math.acos(Math.min(1, Math.abs(d))) / .25); for (let k = 0; k < 4; k++) { q[o + b + k] = liveC.q[b + k] * (1 - w) * (d < 0 ? -1 : 1) + q[o + b + k] * w; l += q[o + b + k] ** 2; } l = Math.sqrt(l) || 1; for (let k = 0; k < 4; k++) q[o + b + k] /= l; }
    const y = (n - 1) * 3 + 1; if (liveC) c.root[y] = liveC.y * .6 + c.root[y] * .4; liveC = { q: q.slice(o), y: c.root[y] };
    V.setClip(c); V.show(n - 1);
  } catch (e) { console.warn(e); }
}
$('bStop').onclick = () => { if (sig) sig.stop = true; };
$('run').onclick = async () => {
  if (S.busy) return; const a = Math.max(0, +$('from').value || 0), b = Math.min(video.duration, +$('to').value || video.duration); if (b - a < .1) { toast('끝 시간이 시작 시간보다 뒤여야 합니다.'); return; }
  problem(''); pause(); S.busy = true; sig = {}; $('run').disabled = true; $('busy').hidden = false; $('bMsg').textContent = '준비 중'; $('bBar').value = 0; liveL = liveC = null; const old = S.tracks; S.solved = S.view = null;
  try {
    const { extract } = await tracker(), nf = S.nativeFps > 11 && S.nativeFps < 250 ? S.nativeFps : 30, pick = $('fps').value, fps = pick === 'auto' ? nf / Math.ceil(nf / (S.params.combat ? 61 : 31)) : +pick || nf; // auto: a whole fraction of the video's own rate, so no picture repeats; strikes need up to 60
    const tr = await extract(video, { quality: $('quality').value, people: +$('people').value, fingers: $('doHands').checked, fps, sharp: S.params.combat, from: a, to: b, signal: sig,
      onProgress: p => { $('bBar').value = p.p; $('bMsg').textContent = p.stage === 'model' ? p.text : p.stage === 'turn' ? `뒤집히거나 누운 자세를 여러 각도로 다시 보는 중 ${p.i} / ${p.n}` : p.stage === 'fill' ? `놓친 프레임 확대해서 다시 찾는 중 ${p.i} / ${p.n}` : `${p.i} / ${p.n} 프레임, 약 ${Math.ceil(p.eta)}초 남음${p.delegate === 'CPU' ? ' (CPU 처리)' : ''}`; }, onFrame: (i, t) => { S.tracks = t; S.who = 0; S.f = i; drawOver(); live(t[0], i); } });
    if (!tr) { S.tracks = old; toast('추출을 중지했습니다.'); return; }
    if (!tr.length) { S.tracks = []; problem('영상에서 사람을 찾지 못했습니다. 사람이 더 크게 보이는 구간을 고른 뒤 움직임 추출을 다시 눌러 주세요.'); return; }
    S.tracks = tr; S.who = 0; S.edits = []; S.contacts = null; S.trim = null; S.f = 0; undo.length = redo.length = 0; hist(); S.params.upperOnly = legsVisible(raw()) < .45; who(); panel(); report(); V.snap = true; resolve(); play();
  } catch (e) { console.error(e); S.tracks = old; problem('영상은 열렸지만 움직임을 추출하지 못했습니다. ' + e.message); } finally { S.busy = false; $('busy').hidden = true; $('run').disabled = false; if (!S.solved) { if (old.length && S.tracks === old) resolve(); else { S.tracks = []; V.blank(); } } drawOver(); }
};
function who() { $('whoL').hidden = S.tracks.length < 2; $('who').replaceChildren(...S.tracks.map((_, i) => new Option(`${i + 1}번`, i))); $('who').value = S.who; }
$('who').onchange = e => { S.who = +e.target.value; S.edits = []; S.contacts = null; undo.length = redo.length = 0; hist(); S.params.upperOnly = legsVisible(raw()) < .45; panel(); report(); V.snap = true; resolve(); };
function report() {
  const r = raw(), avg = ks => { let s = 0, m = 0; for (let i = 0; i < r.n; i++) if (r.ok[i]) for (const k of ks) { s += r.vis[i * 33 + k]; m++; } return m ? s / m : 0; }, sum = a => a.reduce((x, y) => x + y, 0) / r.n, el = $('report'); el.replaceChildren();
  const row = (l, v) => { const d = document.createElement('div'); d.className = 'bar'; const a = document.createElement('span'), b = document.createElement('i'), c = document.createElement('span'); a.textContent = l; b.style.setProperty('--w', v * 100 + '%'); c.textContent = Math.round(v * 100) + '%'; d.append(a, b, c); el.append(d); };
  const h = document.createElement('h2'); h.textContent = '추적 신뢰도'; el.append(h); const det = sum(r.ok), arm = avg([13, 14, 15, 16]), leg = avg([25, 26, 27, 28]); row('감지', det); row('팔', arm); row('다리', leg); if (r.handOk && (sum(r.handOk.L) || sum(r.handOk.R))) { row('왼손가락', sum(r.handOk.L)); row('오른손가락', sum(r.handOk.R)); }
  const warn = t => { const p = document.createElement('p'); p.className = 'warn'; p.textContent = t; el.append(p); };
  if (S.params.upperOnly) warn('다리가 잘 보이지 않아 상반신 모드로 바꿨습니다. 다듬기에서 끌 수 있습니다.'); else if (leg < .6) warn('다리가 자주 가려집니다. 발 움직임을 확인해 주세요.'); if (det < .9) warn('사람을 놓친 프레임이 있어 앞뒤 동작으로 메웠습니다.');
}

// ---- clean-up panel ----
const F = [
  ['h', '동작 이해'], ['r', 'intent', '동작에 맞게 보정', 0, 100, 1, '%', '걷기, 점프 같은 동작을 알아보고 그 동작답게 고칩니다'], ['c', 'combat', '격투·액션 동작 찾기'], ['s', 'hilt', '무기 쥐는 법', [['auto', '알아서 판단'], ['two', '양손으로 쥠'], ['none', '한 손 또는 맨손']]], ['i'],
  ['h', '노이즈'], ['r', 'smooth', '떨림 제거', 0, 100, 1, '%', '멈춘 곳은 강하게, 빠른 동작은 약하게 알아서 조절합니다'], ['r', 'snap', '동작 절도', 0, 100, 1, '%', '높일수록 멈추는 자세가 딱 고정됩니다'], ['r', 'depthFix', '깊이 과장 보정', 0, 100, 5, '%', '앞으로 숙거나 무릎이 굽어 보이는 오차를 줄입니다'], ['c', 'mirror', '좌우 반전'], ['c', 'fingers', '손가락 동작 사용'],
  ['h', '발과 바닥'], ['r', 'footLock', '발 고정', 0, 100, 1, '%'], ['r', 'contactSens', '접지 민감도', 10, 120, 1, ''], ['c', 'floor', '바닥에 맞추기'], ['b', '접지 수정 되돌리기'],
  ['h', '이동과 카메라'], ['s', 'root', '이동', [['full', '영상대로 이동'], ['inplace', '제자리']]], ['r', 'pitch', '카메라 기울기 보정', -35, 35, .5, '°'], ['r', 'fov', '카메라 화각', 25, 100, 1, '°'], ['c', 'upperOnly', '상반신만 사용'],
  ['h', '몸'], ['r', 'height', '키', 80, 220, 1, 'cm'], ['r', 'headPitch', '고개 각도', -30, 30, 1, '°'], ['r', 'armSpread', '팔 벌림', -20, 30, 1, '°'],
  ['h', '반복'], ['r', 'loop', '끝을 처음과 잇기', 0, 1.5, .05, '초'], ['h', '포즈 수정 목록'], ['e'],
];
function panel() {
  const p = $('p-clean'); p.replaceChildren();
  for (const [t, k, label, a, b, s, u, tip] of F) {
    if (t === 'h') { const h = document.createElement('h2'); h.textContent = k; p.append(h); continue; }
    if (t === 'i') { const d = document.createElement('div'); d.id = 'intents'; p.append(d); continue; }
    if (t === 'e') { const d = document.createElement('div'); d.id = 'edits'; p.append(d); continue; }
    if (t === 'b') { const x = document.createElement('button'); x.textContent = k; x.onclick = () => { if (S.contacts) { push(); S.contacts = null; resolve(); } }; p.append(x); continue; }
    const l = document.createElement('label'); let i;
    if (t === 'r') { l.className = 'sl'; const h = document.createElement('span'), o = document.createElement('output'); h.append(label, o); i = document.createElement('input'); Object.assign(i, { type: 'range', min: a, max: b, step: s, value: S.params[k] }); const w = () => o.textContent = (+i.value) + u; w(); let live = false; i.oninput = () => { if (!live) { push(); live = true; } S.params[k] = +i.value; w(); lazy(); }; i.onchange = () => live = false; i.ondblclick = () => { push(); S.params[k] = DEFAULTS[k]; i.value = DEFAULTS[k]; w(); lazy(); }; l.title = (tip ? tip + '. ' : '') + '더블클릭하면 기본값으로 돌아갑니다'; l.append(h, i); }
    else if (t === 'c') { l.className = 'chk'; i = document.createElement('input'); i.type = 'checkbox'; i.checked = S.params[k]; i.onchange = () => { push(); S.params[k] = i.checked; if (k === 'mirror' && S.contacts) S.contacts = { L: S.contacts.R, R: S.contacts.L }; resolve(); }; l.append(i, label); }
    else { i = document.createElement('select'); a.forEach(([v, n]) => i.append(new Option(n, v))); i.value = S.params[k]; i.onchange = () => { push(); S.params[k] = i.value; V.snap = true; resolve(); }; l.append(label, i); }
    i.id = 'c-' + k; p.append(l);
  }
  editList(); intentList();
}
let seen = '';
function intentList() {
  const d = $('intents'); if (!d) return; const it = S.solved?.intents || [], ty = [...new Set(it.map(s => s.type))], key = JSON.stringify([ty, S.params.intentOff, S.params.intent > 0, ty.map(t => it.filter(s => s.type === t).length)]); if (key === seen && d.childElementCount) return; seen = key;
  if (!ty.length) { const m = document.createElement('p'); m.textContent = S.params.intent > 0 ? '알아본 동작이 없어 떨림만 정리했습니다.' : '꺼져 있습니다.'; d.replaceChildren(m); return; }
  d.replaceChildren(...ty.map(t => { const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span'), c = it.filter(x => x.type === t).length, sm = document.createElement('small'); l.className = 'chk'; i.type = 'checkbox'; i.checked = !(S.params.intentOff || []).includes(t); i.onchange = () => { push(); S.params.intentOff = i.checked ? (S.params.intentOff || []).filter(x => x !== t) : [...(S.params.intentOff || []), t]; resolve(); }; s.textContent = INTENTS[t][0] + (c > 1 ? ` ${c}번` : ''); sm.textContent = INTENTS[t][1]; s.append(sm); l.append(i, s); return l; }));
}
function editList() {
  const d = $('edits'); if (!d) return; if (!S.edits.length) { d.textContent = '3D 화면의 포즈 수정을 켜고 관절을 돌리면 여기에 쌓입니다.'; return; }
  d.replaceChildren(...S.edits.map((e, i) => { const r = document.createElement('div'), a = document.createElement('button'), x = document.createElement('button'); a.textContent = `${kor(e.bone)}, ${e.radius ? `프레임 ${e.frame} ±${e.radius}` : '전체 구간'}`; a.onclick = () => { pause(); show(e.frame); }; x.textContent = '삭제'; x.onclick = () => { push(); S.edits.splice(i, 1); refresh(); }; r.append(a, x); return r; }));
}

// ---- pose editing ----
let editing = false, radius = 10;
$('poseBtn').onclick = () => { if (!S.view) return toast('먼저 영상에서 움직임을 추출해 주세요.'); editing = !editing; pause(); $('poseBtn').setAttribute('aria-pressed', editing); V.editMode(editing); poseBar(); };
function poseBar() {
  const b = $('poseBar'); b.hidden = !editing; if (!editing) return; b.replaceChildren();
  const s = document.createElement('select'); s.id = 'joint'; s.append(new Option('관절 선택', '')); HANDLES.forEach(h => s.append(new Option(kor(h), h))); s.value = V.sel || ''; s.onchange = () => { V.select(s.value || null); poseBar(); };
  const r = document.createElement('select'); r.id = 'rad'; for (const [v, n] of [[3, '±3프레임'], [10, '±10프레임'], [30, '±30프레임'], [90, '±90프레임'], [0, '전체 구간']]) r.append(new Option('영향 ' + n, v)); r.value = radius; r.onchange = () => radius = +r.value; b.append(s, r);
  if (V.sel === 'Hips') { const m = document.createElement('button'); m.textContent = V.gz.mode === 'rotate' ? '위치 옮기기' : '회전하기'; m.onclick = () => { V.gz.setMode(V.gz.mode === 'rotate' ? 'translate' : 'rotate'); V.gz.setSpace(V.gz.mode === 'rotate' ? 'local' : 'world'); poseBar(); }; b.append(m); } else { V.gz.setMode('rotate'); V.gz.setSpace('local'); }
  const o = document.createElement('span'); o.textContent = V.sel ? '고리를 끌어 돌리세요.' : '흰 점을 눌러 관절을 고르세요.'; b.append(o);
}
document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => V.view(b.dataset.v)); $('follow').onchange = e => V.follow = e.target.checked;

// ---- overlay on video ----
const LINK = [[11, 13, 'L'], [13, 15, 'L'], [23, 25, 'L'], [25, 27, 'L'], [27, 31, 'L'], [29, 31, 'L'], [15, 19, 'L'], [12, 14, 'R'], [14, 16, 'R'], [24, 26, 'R'], [26, 28, 'R'], [28, 32, 'R'], [30, 32, 'R'], [16, 20, 'R'], [11, 12], [23, 24], [11, 23], [12, 24], [7, 8], [0, 7], [0, 8]];
function drawOver() {
  const w = over.clientWidth, h = over.clientHeight, k = Math.min(2, devicePixelRatio); if (over.width !== Math.round(w * k) || over.height !== Math.round(h * k)) { over.width = Math.round(w * k); over.height = Math.round(h * k); }
  const x = over.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w, h); if (!raw() || S.sample) return; const { w: W, h: H } = raw(), s = Math.min(w / W, h / H), ox = (w - W * s) / 2, oy = (h - H * s) / 2;
  S.tracks.forEach((t, ti) => {
    if (!t.ok[S.f]) return; const P = i => [ox + t.image[(S.f * 33 + i) * 2] * W * s, oy + t.image[(S.f * 33 + i) * 2 + 1] * H * s], me = ti === S.who; x.lineCap = 'round';
    for (const [a, b, c] of LINK) { const v = Math.min(t.vis[S.f * 33 + a], t.vis[S.f * 33 + b]); x.globalAlpha = (me ? 1 : .35) * (.2 + .8 * v); x.strokeStyle = c === 'L' ? '#6aa9f5' : c === 'R' ? '#ff6a4d' : '#fff'; x.lineWidth = me ? 3 : 2; x.beginPath(); x.moveTo(...P(a)); x.lineTo(...P(b)); x.stroke(); }
    if (S.tracks.length > 1) { x.globalAlpha = 1; x.fillStyle = '#fff'; x.font = '600 16px system-ui'; const p = P(0); x.fillText(ti + 1 + '번', p[0] - 10, p[1] - 34); }
  }); x.globalAlpha = 1;
}
over.onclick = e => { if (S.tracks.length < 2 || S.busy) return; const b = over.getBoundingClientRect(), { w: W, h: H } = raw(), s = Math.min(b.width / W, b.height / H), px = (e.clientX - b.left - (b.width - W * s) / 2) / s / W, py = (e.clientY - b.top - (b.height - H * s) / 2) / s / H; let bi = 0, bd = 9; S.tracks.forEach((t, i) => { if (!t.ok[S.f]) return; const o = S.f * 66, d = Math.hypot((t.image[o + 46] + t.image[o + 22]) / 2 - px, (t.image[o + 47] + t.image[o + 23]) / 2 - py); if (d < bd) { bd = d; bi = i; } }); if (bi !== S.who) { $('who').value = bi; $('who').onchange({ target: { value: bi } }); } };

// ---- timeline ----
const LB = 74; let lanes;
function drawTL() {
  const w = tl.clientWidth, h = tl.clientHeight, k = Math.min(2, devicePixelRatio); if (!w) return; if (tl.width !== Math.round(w * k) || tl.height !== Math.round(h * k)) { tl.width = Math.round(w * k); tl.height = Math.round(h * k); }
  const x = tl.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w, h); x.font = '13px "IBM Plex Sans KR",system-ui,sans-serif'; x.textBaseline = 'middle'; const rh = (h - 20) / 5; lanes = { ruler: [0, 20], act: [20, rh], conf: [20 + rh, rh], L: [20 + rh * 2, rh], R: [20 + rh * 3, rh], edit: [20 + rh * 4, rh] };
  [['act', '동작'], ['conf', '신뢰도'], ['L', '왼발 접지'], ['R', '오른발 접지'], ['edit', '포즈 수정']].forEach(([l, t]) => { x.fillStyle = C.dim; x.fillText(t, 0, lanes[l][0] + rh / 2); x.fillStyle = C.line; x.globalAlpha = .45; x.fillRect(LB, lanes[l][0] + 2, w - LB, rh - 4); x.globalAlpha = 1; });
  if (!S.solved || !raw()) return; const r = raw(), n = S.solved.n, X = f => LB + f / n * (w - LB), cw = Math.max(1, (w - LB) / n);
  const sec = n / r.fps, st = [.1, .25, .5, 1, 2, 5, 10, 30, 60].find(s => s / sec * (w - LB) > 56) || 120; x.fillStyle = C.dim; for (let s = 0; s <= sec; s += st) { const px = X(s * r.fps); x.fillRect(px, 13, 1, 6); if (px < w - 30) x.fillText(+s.toFixed(2) + '초', px + (s ? 4 : 12), 9); }
  x.fillStyle = C.dim; for (let f = 0; f < n; f++) { let v = 0; if (r.ok[f]) { for (const j of [13, 14, 15, 16, 25, 26, 27, 28]) v += r.vis[f * 33 + j] / 8; } const y = lanes.conf[0] + rh - 2; if (v < .5) { x.fillStyle = C.act; x.fillRect(X(f), y - Math.max(3, v * (rh - 4)), cw + .5, Math.max(3, v * (rh - 4))); x.fillStyle = C.dim; } else x.fillRect(X(f), y - v * (rh - 4), cw + .5, v * (rh - 4)); }
  for (const s of ['L', 'R']) { x.fillStyle = s === 'L' ? C.left : C.right; for (let f = 0; f < n; f++) if (S.solved.contacts[s][f]) x.fillRect(X(f), lanes[s][0] + 2, cw + .5, rh - 4); }
  // the action names: standing at the back, then long ones, shorter ones on top
  for (const s of [...S.solved.intents].sort((p, q) => (q.type === 'stand') - (p.type === 'stand') || (q.b - q.a) - (p.b - p.a))) { const px = X(s.a), pw = X(s.b + 1) - px - 1, y = lanes.act[0] + 1, nm = INTENTS[s.type][0]; x.fillStyle = C.panel; x.fillRect(px - 1, y, pw + 2, rh - 2); x.fillStyle = C.ink; x.globalAlpha = s.off ? .3 : 1; x.fillRect(px, y, pw, rh - 2); x.globalAlpha = 1; x.fillStyle = C.panel; if (x.measureText(nm).width < pw - 8) x.fillText(nm, px + 5, y + rh / 2 - 1); }
  for (const e of S.edits) { x.fillStyle = C.ink; x.globalAlpha = .3; if (e.radius) x.fillRect(X(e.frame - e.radius), lanes.edit[0] + rh / 2 - 2, X(e.radius * 2) - LB, 4); x.globalAlpha = 1; const px = X(e.frame + .5), py = lanes.edit[0] + rh / 2; x.beginPath(); x.moveTo(px, py - 6); x.lineTo(px + 6, py); x.lineTo(px, py + 6); x.lineTo(px - 6, py); x.fill(); }
  const [a, b] = range(); x.fillStyle = C.panel; x.globalAlpha = .72; x.fillRect(LB, 20, X(a) - LB, h); x.fillRect(X(b + 1), 20, w, h); x.globalAlpha = 1; x.fillStyle = C.ink; for (const [p, d] of [[X(a), 1], [X(b + 1), -1]]) { x.fillRect(p - (d < 0 ? 3 : 0), 0, 3, h); x.fillRect(p - (d < 0 ? 9 : 0), 0, 9, 14); }
  x.fillStyle = C.act; x.fillRect(X(S.f + .5) - 1, 0, 2, h);
}
let drag = null;
const evf = e => { const b = tl.getBoundingClientRect(); return [Math.max(0, Math.min(S.solved.n - 1, Math.floor((e.clientX - b.left - LB) / (b.width - LB) * S.solved.n))), e.clientY - b.top, e.clientX - b.left, b.width]; };
tl.addEventListener('pointerdown', e => {
  if (!S.solved) return; pause(); tl.setPointerCapture(e.pointerId); const [f, y, px, w] = evf(e), X = q => LB + q / S.solved.n * (w - LB), [a, b] = range();
  if (y < 20 && Math.abs(px - X(a) - 4) < 9) { push(); drag = { t: 'in' }; } else if (y < 20 && Math.abs(px - X(b + 1) + 4) < 9) { push(); drag = { t: 'out' }; }
  else { const s = ['L', 'R'].find(s => y >= lanes[s][0] && y < lanes[s][0] + lanes[s][1]); if (s && px > LB) { push(); S.contacts ||= { L: new Int8Array(S.solved.n).fill(-1), R: new Int8Array(S.solved.n).fill(-1) }; drag = { t: 'c', s, v: 1 - S.solved.contacts[s][f], l: f }; } else drag = { t: 'seek' }; } move(e);
});
function move(e) {
  if (!drag) return; const [f] = evf(e), [a, b] = range();
  if (drag.t === 'seek') show(f); else if (drag.t === 'in') { S.trim = [Math.min(f, b - 2), b]; show(S.trim[0]); } else if (drag.t === 'out') { S.trim = [a, Math.max(f, a + 2)]; show(S.trim[1]); }
  else { for (let i = Math.min(f, drag.l); i <= Math.max(f, drag.l); i++) S.contacts[drag.s][i] = S.solved.contacts[drag.s][i] = drag.v; drag.l = f; drawTL(); }
}
tl.addEventListener('pointermove', move); const end = () => { if (!drag) return; const t = drag.t; drag = null; if (t === 'c') resolve(); else if (t !== 'seek') { if (S.trim && S.trim[0] <= 0 && S.trim[1] >= S.solved.n - 1) S.trim = null; refresh(); } }; tl.addEventListener('pointerup', end); tl.addEventListener('pointercancel', end);
new ResizeObserver(() => { drawTL(); drawOver(); }).observe(tl); new ResizeObserver(drawOver).observe(over);

// ---- character ----
$('charPick').onclick = () => $('fChar').click(); $('fChar').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) loadChar(f); };
async function loadChar(f) { if (!S.view) return toast('먼저 영상에서 움직임을 추출해 주세요.'); tab('char'); $('charMsg').textContent = '불러오는 중'; try { const n = await V.load(f); $('charMsg').textContent = `${f.name}: 관절 ${n}개를 연결했습니다.`; $('charClear').hidden = $('cglbL').hidden = false; } catch (e) { console.error(e); $('charMsg').textContent = '불러오지 못했습니다. ' + e.message; } }
$('charClear').onclick = () => { V.clear(); $('charMsg').textContent = ''; $('charClear').hidden = $('cglbL').hidden = true; if (document.querySelector('[name=fmt]:checked').value === 'cglb') document.querySelector('[name=fmt]').checked = true; };

// ---- save ----
const inClaude = !!window.claude?.use, dl = inClaude ? window.claude.use('downloads') : null;
async function saveFile(name, data) {
  if (inClaude) {
    const d = await dl; if (!d) throw new Error('이 화면에서는 파일을 저장할 수 없습니다.'); if (!/\.json$/.test(name)) { data = zip([[name, typeof data === 'string' ? new TextEncoder().encode(data) : data]]); name = name.replace(/\.[^.]+$/, m => '_' + m.slice(1)) + '.zip'; }
    try { await d.save({ filename: name, data: new Blob([data]) }); } catch (e) { if (e.code === 'declined') return null; throw new Error(e.message || e.code); } return name;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data])); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3e4); return name;
}
export async function build(fmt) {
  const clip = finish(S.solved, S.params, S.edits, S.trim, +$('ofps').value), px = $('prefix').value, nm = ($('fname').value.trim() || 'mocap').replace(/[\\/:*?"<>|]/g, '_');
  if (fmt === 'fbx') return [nm + '.fbx', toFBX(clip, { prefix: px, mesh: $('fbxMesh').checked, name: nm })]; if (fmt === 'bvh') return [nm + '.bvh', toBVH(clip, px)]; if (fmt === 'glb') return [nm + '.glb', await toGLB(clip, px, nm)]; if (fmt === 'json') return [nm + '.json', toJSON(clip, nm)];
  const an = bakeRetarget(V.rt, clip, fk, fkBuffers(clip.rig), nm); V.sync(); return [nm + '_character.glb', await sceneToGLB(V.custom, an)];
}
$('save').onclick = async () => { if (!S.solved) return toast('먼저 영상에서 움직임을 추출해 주세요.'); pause(); $('save').disabled = true; try { const [n, d] = await build(document.querySelector('[name=fmt]:checked').value), s = await saveFile(n, d); $('saveMsg').textContent = s ? `${s} 저장함 (${((d.length || 0) / 1e6).toFixed(2)} MB)` : '저장을 취소했습니다.'; } catch (e) { console.error(e); $('saveMsg').textContent = '저장하지 못했습니다. ' + e.message; } $('save').disabled = false; };

// ---- project ----
const b64 = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }, un = (s, T) => new T(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
export const project = () => JSON.stringify({ format: 'mocap-studio-project', version: 1, name: S.name, who: S.who, ...JSON.parse(snap()), tracks: S.tracks.map(t => ({ fps: t.fps, w: t.w, h: t.h, from: t.from, n: t.n, world: b64(t.world), image: b64(t.image), vis: b64(t.vis), ok: b64(t.ok), hands: { L: b64(t.hands.L), R: b64(t.hands.R) }, handOk: { L: b64(t.handOk.L), R: b64(t.handOk.R) } })) });
$('saveProj').onclick = async () => { if (!S.solved) return toast('저장할 동작이 없습니다.'); try { await saveFile(S.name + '.mocap.json', project()); } catch (e) { toast(e.message); } };
$('openProj').onclick = () => $('fProj').click(); $('fProj').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) loadProj(f); };
async function loadProj(f) {
  if (S.busy) return; try {
    const o = JSON.parse(await f.text()); if (o.format !== 'mocap-studio-project') throw new Error('이 도구에서 저장한 프로젝트 파일이 아닙니다.'); pause(); leaveSample(); problem('');
    S.tracks = o.tracks.map(t => ({ ...t, world: un(t.world, Float32Array), image: un(t.image, Float32Array), vis: un(t.vis, Float32Array), ok: un(t.ok, Uint8Array), hands: { L: un(t.hands.L, Float32Array), R: un(t.hands.R, Float32Array) }, handOk: { L: un(t.handOk.L, Uint8Array), R: un(t.handOk.R, Uint8Array) } }));
    { S.hasVideo = false; video.removeAttribute('src'); video.load(); $('run').disabled = true; $('empty').hidden = true; $('meta').textContent = o.name + ' (영상 없이 동작만)'; } S.who = o.who || 0; S.name = o.name; $('fname').value = o.name; S.f = 0; undo.length = redo.length = 0; hist(); who(); report(); V.snap = true; restore(JSON.stringify({ params: { ...DEFAULTS, ...o.params }, edits: o.edits, trim: o.trim, contacts: o.contacts }));
  } catch (e) { console.error(e); toast('프로젝트를 열지 못했습니다. ' + e.message); }
}

// ---- tabs, start ----
function tab(t) { document.querySelectorAll('[role=tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.t === t)); document.querySelectorAll('.pane').forEach(p => p.classList.toggle('on', p.id === 'p-' + t)); }
document.querySelectorAll('[role=tab]').forEach(b => b.onclick = () => tab(b.dataset.t));
panel(); tab('track'); hist(); theme(); document.fonts?.ready.then(drawTL);
window.studio = { S, V, build, project, openVideo, loadProj, loadChar, resolve, show, play, pause };
// ---- example motions on the dummy ----
function sample(key) {
  if (S.busy) return; pause(); problem(''); S.sample = key; S.hasVideo = false; S.tracks = [sampleTrack(key)]; S.who = 0; S.edits = []; S.contacts = null; S.trim = null; S.f = 0; S.name = SAMPLES[key][0]; $('fname').value = S.name;
  S.params = { ...DEFAULTS, smooth: 5, depthFix: 0 }; undo.length = redo.length = 0; hist(); who(); panel(); $('report').replaceChildren(); samples(); V.snap = true; resolve(); play();
}
function samples() { $('samples').hidden = !S.sample; $('samples').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === S.sample)); }
$('samples').append(...Object.entries(SAMPLES).map(([k, [n]]) => { const b = document.createElement('button'); b.textContent = n; b.dataset.s = k; b.onclick = () => sample(k); return b; }));
sample('walk');
