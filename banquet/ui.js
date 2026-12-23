// Everything flat: the prompt, the goal, the notebook, the pause sheet, settings, endings, and the portraits in the notebook.
import { U as PU } from './paint.js';
import * as T from 'three';
import { FOLK, END, TAGS, SIGNS, WHY, THINGS, SOULS } from './story.js';
import { HAT, FACE, COAT, HAND, SCENT, josa } from './case.js';

export const $ = i => document.getElementById(i);
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k != null)); return e; };
const store = { get(k) { try { return JSON.parse(localStorage.getItem('murder-ball.' + k)); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem('murder-ball.' + k) : localStorage.setItem('murder-ball.' + k, JSON.stringify(v)); } catch { /* private window: nothing is kept */ } } };
export { store };

// Settings
export const OPT = { vol: .8, mus: .8, sens: 1, fs: 1, shake: 1, vib: 1, left: 0, q: 0, aid: 1, full: 1, art: 4, ...store.get('opt') };
export const buzz = p => { if (OPT.vib) { try { navigator.vibrate?.(p); } catch { /* not allowed here */ } } };
let C, back = null;
// How the flesh is painted (people.js): as it is, a portrait going bad, old stage paint, wet oil wiped by hand.
const STYLES = [['지금 그대로', '사람 살빛 그대로 둔 얼굴.'], ['썩은 초상화', '살빛이 녹색과 보라로 상하고, 주름이 깊게 파고든 얼굴.'], ['굳은 분장', '두껍게 바른 분이 갈라지고, 입과 눈 화장이 어긋난 얼굴.'], ['번진 유화', '덜 마른 물감을 손으로 쓸어 버린 얼굴.'], ['움직이는 그림', '성당 전체를 손으로 칠한 그림. 붓 자국이 쉬지 않고 떨리고, 아무도 웃음을 멈추지 못한다.']];
export function apply() { PU.uStl.value = OPT.art; document.documentElement.style.setProperty('--fs', OPT.fs); C?.music.level(); C?.quality(); store.set('opt', OPT); }
export function init(ctx) {
  C = ctx; apply(); for (const b of document.querySelectorAll('#menu0 [data-m]')) b.onclick = () => sheet(b.dataset.m, null);
  $('nb').onclick = () => C.book(); $('shut').onclick = () => C.closeAll(); $('pz').onclick = () => pause();
}

// The one thing you can do now. `ring` turns it into the round button of a struggle or a held breath.
let last = 'x'; export function prompt(verb, name = '', key = '', ring = '', k = 1) {
  const a = $('act'), id = verb + name + key + ring; if (id != last) { last = id; a.textContent = ''; a.className = (ring ? 'ring ' + ring : '') + (verb ? '' : ' off'); if (name) a.append(el('small', '', name)); if (verb) a.append(el('span', '', key ? el('kbd', '', key) : null, verb)); document.documentElement.classList.toggle('hold', !!ring); }
  if (ring) a.style.setProperty('--k', k.toFixed(3));
}
const SK = '<svg viewBox="0 0 32 38"><path d="M16 2C6 2 2 9 3 17c.4 4 3 5 4 8l1 6q8 5 16 0l1-6c1-3 3.600-4 4-8C30 9 26 2 16 2Z"/><path d="M7 15q5-4 7 1-1 5-5 4-3-1-2-5ZM25 15q-5-4-7 1 1 5 5 4 3-1 2-5ZM16 21l-2 4h4Z"/></svg>';
export function skulls(n) { const g = $('got'); g.innerHTML = SK.repeat(5); for (let i = 0; i < n; i++) g.children[i].classList.add('y'); }

// Which stories cannot both be true, among those already heard?
export function clash(st, G) { const out = {}; for (const g of G) { const c = g.seat && st.claims[g.i] ? st.c.P[g.i].claim : null; if (c != null && st.claims[c] && st.c.P[c].claim != g.i) out[g.i] = c; } return out; }

// What to do next, in one line, with an arrow when it is a place.
export function goal(st, G) {
  const body = G.filter(g => g.dead && !g.seen && g.dt > 2)[0], lords = G.filter(g => g.seat), men = lords.filter(g => !g.dead), told = lords.filter(g => st.claims[g.i]).length;
  if (st.dead > 6) return { t: '음악이 멈추기 전에 살인자를 고발한다' };
  if (body) return { t: `${body.name}의 시신을 살핀다`, at: body.fx.pool.position };
  if (Object.keys(clash(st, G)).length) return { t: st.ev.length < 2 ? '시신을 더 살펴 살인자의 모습을 알아낸다' : '거짓말한 사람 가운데 흔적과 맞는 사람을 고발한다' };
  if (told < 3 || told < lords.length && men.some(g => !st.claims[g.i])) return { t: `불이 꺼졌을 때 누구와 있었는지 묻는다 (${told}/${lords.length})` };
  if (st.got < 5) return { t: `입에 쪽지를 문 해골을 찾는다 (${st.got}/5)` };
  return { t: '수첩을 펴고 살인자를 가려낸다' };
}
let gt = '', gT = 0, gN = 0;
export function hud(dt, st, G, me, full) {
  const dark = st.phase == 'freeze', w = $('wax'); w.style.setProperty('--k', dark || st.phase == 'warn' ? 0 : Math.max(0, Math.min(1, st.left / full)).toFixed(3)); w.className = dark ? 'out' : st.left < 10 || st.phase == 'warn' ? 'low' : '';
  const e = $('eye'); e.classList.toggle('on', dark || st.sus > 4); e.classList.toggle('hot', st.sus > 60); e.style.setProperty('--o', (.22 + .78 * Math.min(1, st.sus / 70)).toFixed(2));
  if ((gN -= dt) < 0) { gN = .25; const g = dark ? { t: st.fight ? '' : st.hunt ? st.hunt.mode == 'chase' ? '달아나 기둥 뒤로 숨는다' : '움직이지 않는다. 가까이 오면 숨을 참는다' : '움직이지 않는다' } : goal(st, G), b = $('goal'), s = b.lastElementChild; hud.at = g.at; if (g.t != gt) { gt = g.t; gT = 6; s.textContent = g.t; } b.classList.toggle('nw', !g.at); b.style.visibility = g.t ? '' : 'hidden'; }
  gT = Math.max(0, gT - dt); $('goal').classList.toggle('fresh', gT > 0); if (hud.at) { const a = Math.atan2(hud.at.x - me.x, hud.at.z - me.z) - me.yaw - Math.PI; $('goal').firstElementChild.style.transform = `rotate(${(-a * 180 / Math.PI).toFixed(0)}deg)`; }
}
export const refresh = () => { gt = ''; gN = 0; };

// The notebook
const TABS = [['sus', '용의자'], ['ev', '흔적'], ['hear', '들은 말'], ['doc', '문서']]; let tab = 'sus', seen = {};
const facts = st => { const no = {}; for (const w of st.ws) { const m = /^(머리|가면|옷): (.+), (.+) 아님$/.exec(w); if (m) { const s = { 머리: '', 가면: ' 가면', 옷: ' 옷' }[m[1]]; no[m[2] + s] = no[m[3] + s] = 1; } } return { yes: st.ev, no, dance: st.ws.includes('춤추는 사람') ? 1 : st.ws.includes('춤추지 않는 사람') ? 0 : null }; };
const SW = { face: ['#efe8da', '#2b2730', '#cf9d3e', '#b01c25'], coat: ['#3a5fd6', '#bb1b2a', '#3c9149', '#8240c4', '#a19d95'] };
const count = st => ({ sus: 0, ev: st.ev.length + st.ws.length, hear: st.hear.length, doc: st.docs.length + st.past.length });
export function unread(st) { const c = count(st), s = st.read || {}; $('nb').classList.toggle('new', Object.keys(c).some(k => c[k] > (s[k] || 0))); }
export function book(st, G, t = tab) {
  tab = t; const n = count(st), bar = $('tabs'), P = $('page'), top = P.dataset.t == t ? P.scrollTop : 0; bar.textContent = ''; st.read ??= {}; seen = { ...st.read };
  for (const [k, name] of TABS) { const b = el('button', k == t ? 'on' : '', name, n[k] ? el('i', '', String(n[k])) : null); b.onclick = () => book(st, G, k); bar.append(b); } st.read[t] = n[t]; unread(st);
  P.textContent = ''; P.dataset.t = t; ({ sus, ev, hear, doc })[t](P, st, G); P.scrollTop = top; $('book').classList.remove('off');
}
const none = t => el('p', 'no', t), list = L => { const u = el('ul', 'li'); for (const t of L) { const m = /^([^:.]{2,12}?)(?:: |의 말\. )(.+)$/s.exec(t); u.append(m ? el('li', '', el('b', '', m[1]), document.createTextNode(' ' + m[2])) : el('li', '', t)); } return u; };
// The case against one suspect, in sentences: the alibi, and each trace of the killer held against it.
export function proof(st, G, g) {
  const F = facts(st), q = st.c.P[g.i], [h, f, c] = g.id, bad = clash(st, G)[g.i], nm = i => G[i].name, who = q.claim, aid = OPT.aid, O = el('div', 'proof'), row = (k, cls, t) => O.append(el('p', aid ? cls : '', el('b', '', k), el('span', '', t)));
  if (!st.claims[g.i]) row('알리바이', '', '아직 묻지 않았다.'); else if (who == null) row('알리바이', '', '혼자 있었다고 한다. 본 사람은 따로 찾아야 한다.');
  else if (bad != null) row('알리바이', 'y', `거짓말이다. ${josa(nm(who), '은', '는')} 함께 있지 않았다고 한다.`); else if (st.claims[who]) row('알리바이', 'n', `${josa(nm(who), '과', '와')} 함께 있었다. 두 사람의 말이 맞는다.`); else row('알리바이', '', `${josa(nm(who), '과', '와')} 함께 있었다고 한다. ${nm(who)}에게는 아직 묻지 않았다.`);
  if (st.hear.some(t => t.includes(josa(g.name, '은', '는') + ' 커튼 뒤에'))) row('증언', 'n', `${josa(nm(st.c.mistress), '이', '가')} 커튼 뒤에 함께 있었다고 한다.`);
  const T = [HAT[h], FACE[f] + ' 가면', COAT[c] + ' 옷', HAND[q.hand] + '잡이', SCENT[q.scent] + ' 냄새'], hit = st.ev.filter(e => T.includes(e)), miss = st.ev.filter(e => !T.includes(e)), no = T.filter(t => F.no[t]); if (F.dance != null) (!!F.dance == !!g.dancing ? hit : miss).push(F.dance ? '춤추는 사람' : '춤추지 않는 사람');
  if (!hit.length && !miss.length && !no.length) row('흔적', '', '살인자의 흔적을 아직 찾지 못했다.'); if (hit.length) row('맞는 흔적', 'y', hit.join(', ')); if (miss.length || no.length) row('다른 흔적', 'n', [...miss, ...no.map(t => t + ' 아님')].join(', ')); return O;
}
function sus(P, st, G) {
  const F = facts(st), aid = OPT.aid, bad = clash(st, G), nm = i => G[i].name; const tips = el('div', 'tips'); for (const e of st.ev) tips.append(el('span', '', e)); if (F.dance != null) tips.append(el('span', '', F.dance ? '춤추는 사람' : '춤추지 않는 사람')); for (const k in F.no) tips.append(el('span', 'n', k + ' 아님'));
  P.append(el('h3', '', '살인자에 대해 아는 것'), tips.childNodes.length ? tips : none('아직 없다. 시신을 살피고, 쪽지를 문 해골을 찾는다.'), el('h3', '', '용의자 열 사람'), el('p', 'no', '아델 부인의 좌석표에 적힌 사람들이다. 살인자는 이 가운데 단 한 명이다. 누르면 의심, 한 번 더 누르면 제외로 표시한다.')); P.lastChild.style.margin = '-.3rem 0 .7rem';
  const box = el('div', 'sus'); P.append(box); for (const g of G.filter(g => g.seat)) {
    const [h, f, c] = g.id, q = st.c.P[g.i], m = st.mark[g.i] || 0, k = st.know[g.i], b = el('button', g.dead ? 'rip' : m ? 'm' + m : ''), tr = el('div', 'tr'), cls = (v, test) => !aid || g.dead ? '' : test === true ? 'y' : test === false || F.no[v] ? 'n' : '';
    const has = (v, R) => { const hit = F.yes.find(e => R.includes(e)); return hit == null ? null : hit == v; }, chip = (v, col, t, key = v) => { const s = el('span', cls(key, t)); if (col) { const i = el('i'); i.style.background = col; s.append(i); } s.append(v); return s; };
    tr.append(chip(HAT[h], '', has(HAT[h], Object.values(HAT))), chip(FACE[f] + ' 가면', SW.face[f], has(FACE[f] + ' 가면', FACE.map(x => x + ' 가면'))), chip(COAT[c] + (g.lord ? ' 연미복' : ' 드레스'), SW.coat[c], has(COAT[c] + ' 옷', COAT.map(x => x + ' 옷')), COAT[c] + ' 옷'), chip(g.dancing ? '춤춘다' : '춤추지 않는다', '', F.dance == null ? null : !!F.dance == !!g.dancing));
    if (k) tr.append(chip(HAND[q.hand] + '잡이', '', has(HAND[q.hand] + '잡이', HAND.map(x => x + '잡이'))), chip(SCENT[q.scent] + ' 냄새', '', has(SCENT[q.scent] + ' 냄새', SCENT.map(x => x + ' 냄새'))));
    const al = el('p', bad[g.i] != null ? 'bad' : '', !st.claims[g.i] ? '알리바이를 아직 묻지 않았다' : q.claim == null ? '혼자 있었다고 한다' : josa(nm(q.claim), '과', '와') + ' 함께 있었다고 한다' + (bad[g.i] != null ? `. ${josa(nm(bad[g.i]), '은', '는')} 부인한다` : ''));
    b.append(g.pic || document.createElement('canvas'), el('b', '', g.name), el('p', 'ro', FOLK[g.name].role), tr, al); if (!k && !g.dead) b.append(el('p', '', '손과 냄새는 말을 걸어 보아야 안다')); if (g.dead || m) b.append(el('span', 'st', g.dead ? '사망' : m == 1 ? '의심' : '제외'));
    if (!g.dead) b.onclick = () => { st.mark[g.i] = (m + 1) % 3; C.music.hit('paper'); book(st, G); }; box.append(b);
  }
  P.append(el('h3', '', '증인'), el('p', 'no', G.filter(g => !g.seat && !g.beast && g != st.first).map(g => g.name + (g.dead ? ' (사망)' : '')).join(', ') + '. 좌석표에 이름이 없으니 살인자가 아니고, 거짓말도 하지 않는다.'));
  if (st.phase == 'dance' && st.left > 10 && st.dead < 7 && !G.some(g => g.dead && !g.seen)) { const b = el('button', 'snuff', el('b', '', '촛불을 불어 끈다'), el('span', '', '오늘 밤 더 알아볼 것이 없을 때, 기다리지 않고 음악을 멈춘다')); b.onclick = C.snuff; P.append(b); }
}
function ev(P, st) { P.append(el('h3', '', '시신이 남긴 흔적'), st.ev.length ? list(st.ev.map(e => '살인자는 ' + (/잡이|가면|옷/.test(e) ? (/잡이/.test(e) ? e + '다' : e.replace(/ (가면|옷)$/, ' $1을 ') + (/가면/.test(e) ? '썼다' : '입었다')) : /냄새/.test(e) ? e.replace(' 냄새', ' 냄새가 난다') : e == '짧은 머리' ? '모자를 쓰지 않고 머리가 짧다' : e == '긴 머리' ? '머리가 길다' : e == '올린 머리' ? '머리를 틀어 올렸다' : josa(e, '을', '를') + ' 썼다'))) : none('시신을 살피면 살인자의 흔적이 하나씩 적힌다.'), el('h3', '', `해골이 문 쪽지 (${st.ws.length}/5)`), st.ws.length ? list(st.ws.map(w => { const m = /^(머리|가면|옷): (.+), (.+) 아님$/.exec(w), s = m && { 머리: '', 가면: ' 가면', 옷: ' 옷' }[m[1]]; return m ? `살인자의 ${josa(m[1], '은', '는')} ${josa(m[2] + s, '도', '도')} ${m[3] + s}도 아니다` : /^춤/.test(w) ? `살인자는 ${w}다` : w == '거짓말쟁이는 둘. 사랑과 피' ? '식탁에 앉은 열 사람 가운데 거짓말하는 사람은 둘이다. 하나는 사랑 때문에, 하나는 피 때문에' : w; })) : none('성당 곳곳에 입에 쪽지를 문 해골이 다섯 개 있다.')); }
function hear(P, st) { P.append(el('h3', '', '오늘 밤에 대해 들은 말'), st.hear.length ? list(st.hear) : none('손님에게 말을 걸면 들은 말이 여기 적힌다. 용의자 가운데 둘은 거짓말을 한다.')); }
function doc(P, st) { P.append(el('h3', '', '모은 문서')); if (!st.docs.length) P.append(none('시신이 쥐고 있던 종이가 여기 모인다. 네 장 이상 읽으면 마지막 선택이 달라진다.')); for (const [t, d] of st.docs) P.append(el('details', '', el('summary', '', t), el('p', '', d))); if (st.bodies) P.append(el('h3', '', '손목에 묶인 이름표'), list(TAGS.slice(0, st.bodies))); if (st.bodies > 1) P.append(el('h3', '', '살인자가 시신마다 남긴 것'), list(SIGNS[st.c.motive].slice(0, st.bodies - 1))); if (st.bodies > 2) P.append(el('h3', '', '왜 죽이는가'), el('p', '', WHY[st.c.motive]));
  if (st.seen.length) { P.append(el('h3', '', `성당에서 본 것 (${st.seen.length}/${Object.keys(THINGS).length + SOULS.length})`)); for (const k of st.seen) { const s = k.startsWith('soul') && SOULS[+k[4]], [t, d] = s ? [s[0] + '의 초상화', `${s[0]}, ${s[1]}`] : THINGS[k]; P.append(el('details', '', el('summary', '', t), el('p', '', d.replace('\n', ' ')))); } }
  P.append(el('h3', '', '스무 해 전 그 밤'), st.past.length ? list(st.past) : none('손님들에게 그 밤에 대해 물으면 여기 적힌다.')); }

// Pause and its pages
export const HOW = () => C.touch ? [['걷기', OPT.left ? '화면 오른쪽을 끈다' : '화면 왼쪽을 끈다'], ['둘러보기', OPT.left ? '화면 왼쪽을 끈다' : '화면 오른쪽을 끈다'], ['말 걸기, 살피기', '다가가면 뜨는 붉은 버튼을 누른다'], ['숨 참기', '쫓길 때 둥근 버튼을 꾹 누르고 있는다'], ['뿌리치기', '붙잡히면 화면을 마구 두드린다'], ['달리기', '쫓기면 저절로 뛴다']] : [['걷기', 'W A S D'], ['둘러보기', '마우스 (화면을 한 번 누른 뒤)'], ['달리기', 'Shift'], ['말 걸기, 살피기', 'E'], ['수첩', 'Q'], ['숨 참기', '스페이스를 누르고 있는다'], ['뿌리치기', '붙잡히면 E를 연타한다'], ['멈춤', 'Esc 또는 P']];
export const paused = () => !$('menu').classList.contains('off');
export function pause() { if (!C.canPause()) return; C.release(); sheet('main', resume); }
export function resume() { $('menu').classList.add('off'); back = null; C.music.duck(1); }
function sheet(p, from) {
  const M = $('menu'), I = M.firstElementChild, btn = (t, f, c = '') => { const b = el('button', c, t); b.onclick = f; return b; }; if (from) back = from; C.music.duck(back ? .35 : 1); const up = () => back ? sheet('main') : M.classList.add('off'); I.textContent = ''; I.className = 'in'; M.scrollTop = 0; M.classList.remove('off');
  if (p == 'sty') {
    const L = C.G().filter(g => g.id && !g.beast && !g.dead), F = [6, 3, 17, 7, 4, 5, 0, 15].map(i => L.find(g => g.i == i)).filter(Boolean).slice(0, 6), pics = el('div', 'faces'), t = el('p', 'd'), d = el('div', 'seg two'), was = OPT.art, draw = w => portraits(C.P.r, C.S, C.G(), C.pts[0], w), show = () => { pics.textContent = ''; pics.append(...draw(F)); t.textContent = STYLES[OPT.art][1]; };
    STYLES.forEach(([n], k) => { const b = btn(n, () => { OPT.art = k; apply(); for (const q of d.children) q.classList.toggle('on', q == b); show(); }, OPT.art == k ? 'on' : ''); d.append(b); }); show();
    I.append(el('h2', '', '그림체'), pics, d, t, btn('이 그림체로 한다', () => { if (OPT.art != was) draw(); up(); }, 'pri')); return;
  }
  if (p == 'main') I.classList.add('main'), I.append(el('h2', '', '잠시 멈춤'), btn('계속한다', resume, 'pri'), btn('수첩을 편다', () => { resume(); C.book(); }), btn('하는 법', () => sheet('how')), btn('그림체', () => sheet('sty')), btn('설정', () => sheet('set')), btn('처음 화면으로', () => { resume(); C.title(); }), el('p', 'd', '불이 켜질 때마다 저절로 저장된다. 어둠 속에서 죽으면 그때로 돌아갈 수 있다.'));
  if (p == 'how') { const d = el('dl', 'how'); for (const [a, b] of HOW()) d.append(el('dt', '', a), el('dd', '', b)); I.classList.add('wide'); I.append(el('h2', '', '하는 법'), d, el('h3', '', '밤은 이렇게 흐른다'), el('p', '', '음악이 흐르는 동안 시신을 살피고, 손님에게 묻고, 쪽지를 문 해골을 찾는다. 초가 다 타면 음악이 멈추고 불이 꺼진다. 그때는 움직이지 않는다.'), el('h3', '', '살인자를 찾으려면'), el('p', '', '좌석표에 적힌 열 사람 가운데 단 한 명이다. 신사 여섯, 부인 넷이고, 밤마다 바뀐다. 시신과 해골이 살인자의 모습을 알려 준다. 서로 함께 있었다는 말이 어긋나는 사람이 거짓말쟁이인데, 하나는 사랑 때문에, 하나는 피 때문에 거짓말한다. 나머지 손님은 증인이고 거짓말하지 않는다. 고발하기 전에 그 사람의 알리바이와 흔적이 한 화면에 펼쳐진다. 세 번 틀리면 칼은 당신에게 향한다.'), btn('돌아간다', up)); }
  if (p == 'cred') { I.classList.add('wide'); const a = el('a', '', '원본 링크와 사용 허락'); a.href = 'CREDITS.md'; a.target = '_blank'; I.append(el('h2', '', '만든 이들'), el('p', '', '사람과 정장: MakeHuman (CC0)'), el('p', '', '드레스, 조각상, 촛대, 등불(CC BY 4.0, 채색과 형태 수정): persnip, Santa Cruz Museum of Art and History, A9908244, thebest6337.business, robint1, mana5677, OpusPoly, apariciosilva3D'), el('p', '', '왕좌의 조각상: Smithsonian (CC0)'), el('p', '', '석재와 목재: Poly Haven (CC0)'), el('p', '', '악기 녹음(CC BY 3.0, 편집): tonejs-instruments'), el('p', '', '효과음: OpenGameArt (CC0)'), el('p', '', '글꼴(SIL OFL 1.1): Noto Serif KR'), a, btn('돌아간다', up)); }
  if (p == 'end') { I.classList.add('two'); const got = store.get('ends') || {}, box = el('div', 'ends'), N = { dawn: '살인자를 고발하고, 문을 연다', ash: '살인자를 고발하고, 문을 닫는다', half: '진실을 다 읽지 못한 채 고발한다', hunted: '어둠 속에서 붙잡힌다', mob: '세 번 잘못 고발한다', late: '끝까지 고발하지 못한다' }; for (const k in N) box.append(el('div', got[k] ? '' : 'no', el('b', '', got[k] ? END[k][0] : '아직 보지 못한 결말'), N[k])); I.append(el('h2', '', `결말 ${Object.keys(got).length}/6`), box, btn('돌아간다', up)); }
  if (p == 'set') { I.classList.add('two');
    const slide = (t, k, a, b, s) => { const i = el('input'); i.type = 'range'; i.min = a; i.max = b; i.step = s; i.value = OPT[k]; i.id = 'o' + k; const v = () => i.style.setProperty('--v', (i.value - a) / (b - a) * 100 + '%'); v(); i.oninput = () => { OPT[k] = +i.value; v(); apply(); }; const l = el('label', '', t); l.htmlFor = i.id; return el('div', 'opt', l, i); };
    const seg = (t, k, L) => { const d = el('div', 'seg'); L.forEach(([n, v]) => { const b = btn(n, () => { OPT[k] = v; apply(); for (const q of d.children) q.classList.toggle('on', q == b); if (k == 'vib' && v) buzz(40); }, OPT[k] == v ? 'on' : ''); d.append(b); }); return el('div', 'opt', el('span', '', t), d); }, onoff = [['켬', 1], ['끔', 0]];
    I.append(el('h2', '', '설정'), slide('전체 소리', 'vol', 0, 1, .05), slide('음악', 'mus', 0, 1, .05), slide('시점 감도', 'sens', .4, 2, .1), seg('글자 크기', 'fs', [['작게', .92], ['보통', 1], ['크게', 1.12]]), seg('화질', 'q', [['자동', 0], ['높게', 1], ['가볍게', 2]]), seg('화면 흔들림', 'shake', onoff), seg('수첩 대조', 'aid', onoff));
    I.append(btn('그림체 고르기', () => sheet('sty'))); if (C.touch) I.append(seg('걷는 손', 'left', [['왼손', 0], ['오른손', 1]])); if (C.touch && navigator.vibrate) I.append(seg('진동', 'vib', onoff)); if (C.touch && document.documentElement.requestFullscreen) I.append(seg('전체 화면', 'full', onoff)); I.append(el('p', 'd', '수첩 대조를 켜면 흔적과 맞는 특징에는 줄을 긋고, 어긋나는 특징은 지워 준다.'), btn('돌아간다', up));
  }
}

// The last page of the night.
export function finish(k, title, text, truth, stat, again) {
  const F = $('fin'), q = s => F.querySelector(s), got = store.get('ends') || {}; got[k] = 1; store.set('ends', got); q('.k').textContent = `결말 ${Object.keys(got).length}/6`; q('h2').textContent = title; q('.b').textContent = text; q('.w').textContent = truth; const d = q('dl'); d.textContent = ''; for (const [a, b] of stat) d.append(el('div', '', el('dt', '', a), el('dd', '', b))); $('again').textContent = again; F.scrollTop = 0; F.classList.remove('off');
}

// Bust portraits, taken once in the hall by the light of one candle.
// `list`: only these, and nearer, as separate pictures; otherwise everybody alive, for the notebook.
export function portraits(r, S, G, light, list) {
  const W = 184, H = 268, rt = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, samples: 4 }), cam = new T.PerspectiveCamera(27, W / H, .1, 40), px = new Uint16Array(W * H * 4), v = new T.Vector3(), f = new T.Vector3(), q = new T.Quaternion(), vis = G.map(g => g.o.visible), L0 = light.position.clone(), I0 = light.intensity, h2 = T.DataUtils.fromHalfFloat, tone = x => { x = Math.max(0, x) * 1.15; x = Math.min(1, x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14)); return Math.pow(x, 1 / 2.2) * 255; };
  const out = [], R = list ? 1.02 : 1.55; for (const g of list || G) if (g.id && !g.beast && !g.dead) {
    G.forEach(o => { o.o.visible = o == g; }); g.o.updateMatrixWorld(true); g.head.getWorldPosition(v); g.head.getWorldQuaternion(q); f.set(0, 0, 1).applyQuaternion(q); f.y = 0; f.normalize(); const a = g.i % 2 ? .38 : -.38, x = f.x * Math.cos(a) + f.z * Math.sin(a), z = f.z * Math.cos(a) - f.x * Math.sin(a);
    cam.position.set(v.x + x * R, v.y + .03, v.z + z * R); cam.lookAt(v.x, v.y - .045, v.z); light.position.set(v.x + f.x * .9 + (a > 0 ? -1 : 1) * f.z * .75, v.y + .42, v.z + f.z * .9 - (a > 0 ? -1 : 1) * f.x * .75); light.intensity = 2.1; g.mask.fx.gaze.value.set(a * .9, 0); g.fc.live(0);
    r.setRenderTarget(rt); r.render(S, cam); r.readRenderTargetPixels(rt, 0, 0, W, H, px); const c = document.createElement('canvas'); c.width = W; c.height = H; const x2 = c.getContext('2d'), D = x2.createImageData(W, H); for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) { const s = ((H - 1 - y) * W + i) * 4, d = (y * W + i) * 4; for (let k = 0; k < 3; k++) D.data[d + k] = tone(h2(px[s + k])); D.data[d + 3] = 255; } x2.putImageData(D, 0, 0); if (list) out.push(c); else g.pic = c;
  }
  r.setRenderTarget(null); rt.dispose(); G.forEach((g, i) => { g.o.visible = vis[i]; }); light.position.copy(L0); light.intensity = I0; return out;
}
export { FOLK };
