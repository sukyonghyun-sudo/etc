// ================================================================ gamepad, off-screen markers, first-play hints (12-24, whole-game pass). Off: ?nopad, ?nomark, ?nohint
// ---------------- gamepad (standard layout: Xbox, DualSense, most others)
// Play: left stick moves; X (square) strikes, held keeps the chain; A (cross) or B rolls, A talks to the Stone King beside him; Y, RB, RT the three skills; LB drinks; the cross opens
// bag / hero / skills / quests; Back the map; Start the menu; the right stick's button the near / far view. In windows the left stick moves a pointer and the cross jumps
// from button to button; A presses (puts gear on in the bag), B closes, LB / RB turn the window's tabs, the right stick scrolls. The last device used decides the button names.
const PAD_ON = !Q.has('nopad') && !AUTO && !!navigator.getGamepads, PAD = { on: false, prev: [], cx: 0, cy: 0, el: null, ui: false, key: '', drove: false, hp: 0, sh: 0, hs: 0, next: 0, down: null, rep: 0 };
const padC = mkEl('div', '', '<svg viewBox="0 0 24 30"><path d="M3 2 L20 17 L12.4 18 L16 26.4 L12.2 28 L8.8 19.8 L3 25 Z"/></svg>'); padC.id = 'padc'; document.body.appendChild(padC);
const PAD_KC = { atk: ['X', '□'], dodge: ['A', '✕'], s1: ['Y', '△'], s2: ['RB', 'R1'], s3: ['RT', 'R2'], pot: ['LB', 'L1'], char: ['◀', '◀'], inv: ['▶', '▶'], skill: ['▼', '▼'], quest: ['▲', '▲'], map: ['BACK', 'CREATE'], view: ['R3', 'R3'], pause: ['START', 'OPTIONS'] };
let padPS = 0; const padKey = k => (PAD_KC[k] || ['A', '✕'])[padPS];
const padHelp = () => { const k = padKey; return `왼쪽 스틱 이동 · ${k('atk')} 공격 · ${k('dodge')} 구르기 · ${k('s1')} ${k('s2')} ${k('s3')} 스킬 · ${k('pot')} 물약<br>${k('dodge')} 상호작용 · ${k('view')} 근접 시점 · 십자 버튼 ${k('inv')} 가방 ${k('char')} 캐릭터 ${k('skill')} 스킬 ${k('quest')} 퀘스트 · ${k('map')} 지도 · ${k('pause')} 메뉴`; };
function setPad(on) { if (PAD.on === on) return; PAD.on = on; document.body.classList.toggle('pad', on);
  for (const e of $$('#hud .kc, #prompt .keycap')) { if (e.dataset.kb === undefined) e.dataset.kb = e.textContent; const h = e.closest('[data-a],[data-p],[data-act],#pot'), k = h ? h.dataset.a || h.dataset.p || h.dataset.act || 'pot' : 'dodge'; e.textContent = on ? padKey(k) : e.dataset.kb; }
  const th = $('#title .hint'); if (th) { if (th.dataset.kb === undefined) th.dataset.kb = th.innerHTML; th.innerHTML = on ? padHelp() : th.dataset.kb; }
  if (!on) { padDrop(); padHover(null); padC.classList.remove('on'); } HINT.t = 0; HINT.key = ''; }
// the character is let go of (a window opens, the pad is unplugged)
function padDrop() { if (PAD.drove) { if (stick.id === null) stick.x = stick.y = 0; held.delete('atk'); PAD.drove = false; } }
const PSEL = '.btn,.cell,.qi,.tab,.st,.tg,.seg span,.ware,.opt,.x,.ht,.node,.nd,[data-node],[data-gs],[data-mv],input';
const padRoot = () => { const top = [...openP].pop(); return top ? PNL[top] : GAL.on ? $('#gal') : FILM.on ? $('#film') : titleOn ? $('#title') : null; };
const padMid = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r]; };
function padSpots() { const R = padRoot(); if (!R) return []; const out = []; for (const e of R.querySelectorAll(PSEL)) { if (e.disabled || !e.offsetWidth && !e.getClientRects().length) continue; const [x, y] = padMid(e); if (x < 2 || y < 2 || x > innerWidth - 2 || y > innerHeight - 2) continue; const h = document.elementFromPoint(x, y); if (h && (h === e || e.contains(h) || h.contains(e) && h !== R && R.contains(h))) out.push([e, x, y]); } return out; }
// the next button that way: near, and more or less straight ahead
function padJump(dx, dy) { let best = null, bs = Infinity; for (const [e, x, y] of padSpots()) { const a = (x - PAD.cx) * dx + (y - PAD.cy) * dy, b = Math.abs((x - PAD.cx) * dy) + Math.abs((y - PAD.cy) * dx); if (a < 4) continue; const s = a + b * 2.2; if (s < bs) { bs = s; best = [x, y, e]; } }
  if (best) { [PAD.cx, PAD.cy] = best; uiSnd.hover(); } else { const s = padScroll(); if (s && dy) s.scrollTop += dy * 60; } }
const padFire = (el, t, o = {}) => { const I = { bubbles: true, cancelable: true, composed: true, clientX: PAD.cx, clientY: PAD.cy, button: 0, ...o }; el.dispatchEvent(/^pointer/.test(t) ? new PointerEvent(t, { pointerId: 991, pointerType: 'mouse', isPrimary: true, ...I }) : new MouseEvent(t, I)); };
function padHover(el) { if (el === PAD.el) return; const o = PAD.el; PAD.el = el; if (o) { o.closest?.(PSEL)?.classList.remove('padh'); if (o.isConnected) { padFire(o, 'pointerout', { relatedTarget: el }); padFire(o, 'mouseout', { relatedTarget: el }); } } if (el) { el.closest?.(PSEL)?.classList.add('padh'); padFire(el, 'pointerover', { relatedTarget: o }); padFire(el, 'mouseover', { relatedTarget: o }); } }
function padScroll() { for (let e = document.elementFromPoint(PAD.cx, PAD.cy); e && e !== document.body; e = e.parentElement) if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return e; return [...(padRoot()?.querySelectorAll('*') || [])].find(e => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) || null; }
const padEsc = () => dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true }));
function padRange(el) { const r = el.getBoundingClientRect(), f = clamp((PAD.cx - r.left) / Math.max(1, r.width), 0, 1); el.value = +el.min + f * (el.max - el.min); el.dispatchEvent(new Event('input', { bubbles: true })); }
function padRumble(ms, strong, weak) { if (!SETTINGS.rumble || !PAD.on) return; const v = PAD.g && PAD.g.vibrationActuator; if (v && v.playEffect) v.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: Math.min(1, strong), weakMagnitude: Math.min(1, weak) }).catch(() => { }); }
function padTick(dt) { if (!PAD_ON) return; const L = navigator.getGamepads(); let g = null; for (const p of L) if (p && p.connected && p.buttons.length >= 12 && (!g || p.timestamp > g.timestamp)) g = p; PAD.g = g; if (!g) { if (PAD.on) setPad(false); return; }
  const B = g.buttons.map(b => b.pressed || b.value > 0.5), hit = i => B[i] && !PAD.prev[i], dz = (x, y) => { const l = Math.hypot(x, y); if (l < 0.2) return [0, 0]; const k = Math.min(1, (l - 0.2) / 0.65) / l; return [x * k, y * k]; }, [lx, ly] = dz(g.axes[0] || 0, g.axes[1] || 0), [, ry] = dz(g.axes[2] || 0, g.axes[3] || 0);
  const any = B.some((b, i) => b && !PAD.prev[i]) || Math.hypot(lx, ly) > 0.25; if (any && !PAD.on) { padPS = /054c|dualsense|dualshock|playstation|wireless controller/i.test(g.id) ? 1 : 0; setPad(true); if (typeof sfxOn === 'function' && navigator.userActivation?.hasBeenActive) sfxOn(); }
  if (!PAD.on) { PAD.prev = B; return; }
  const R = padRoot(), dt0 = Math.min(0.05, dt || 0.016);
  if (R) { padDrop(); const key = titleOn + [...openP].join(); padC.classList.add('on');
    if (key !== PAD.key) { PAD.key = key; PAD.next = performance.now() + 140; }   // a window has just opened: the pointer goes to its first button once it stands
    if (PAD.next && performance.now() > PAD.next) { PAD.next = 0; const S = padSpots(), f = S.find(s => s[0].matches('.node.sel,.qi.on')) || S.find(s => s[0].matches('.btn:not(#dquit):not(#cfn):not(#sreset)')) || S.find(s => s[0].matches('.cell,.opt,.ware')) || S[0]; if (f) { PAD.cx = f[1]; PAD.cy = f[2]; } else { PAD.cx = innerWidth / 2; PAD.cy = innerHeight / 2; } }
    const over = PAD.el && PAD.el.closest?.(PSEL), sp = Math.max(620, innerHeight * 1.05) * (over ? 0.62 : 1); PAD.cx = clamp(PAD.cx + lx * Math.abs(lx) ** 0.6 * sp * dt0, 0, innerWidth - 2); PAD.cy = clamp(PAD.cy + ly * Math.abs(ly) ** 0.6 * sp * dt0, 0, innerHeight - 2);
    const D = B[12] ? [0, -1] : B[13] ? [0, 1] : B[14] ? [-1, 0] : B[15] ? [1, 0] : null; if (D) { const f = [12, 13, 14, 15].some(hit); PAD.rep = f ? 0.32 : PAD.rep - dt0; if (f || PAD.rep <= 0) { if (!f) PAD.rep = 0.11; padJump(...D); } }
    const el = document.elementFromPoint(PAD.cx, PAD.cy); padHover(el); padC.style.transform = `translate3d(${PAD.cx.toFixed(1)}px,${PAD.cy.toFixed(1)}px,0)`;
    if (ry) { const s = padScroll(); if (s) s.scrollTop += ry * 900 * dt0; }
    if (hit(0) && el) { PAD.down = el; if (el.matches('input[type=range]')) padRange(el); else if (el.closest('#p-inv .cell')) { padFire(el, 'contextmenu', { button: 2 }); PAD.down = null; } else { padFire(el, 'pointerdown'); padFire(el, 'mousedown'); } }
    if (B[0] && PAD.down && PAD.down.matches('input[type=range]') && (lx || D)) padRange(PAD.down);
    if (!B[0] && PAD.prev[0] && PAD.down) { const d = PAD.down; PAD.down = null; if (d.isConnected) { padFire(d, 'pointerup'); padFire(d, 'mouseup'); if (d.matches('input[type=range]')) d.dispatchEvent(new Event('change', { bubbles: true })); else padFire(d, 'click'); } }
    const top = [...openP].pop(); if ((hit(1) || hit(9)) && top !== 'dead') padEsc(); else if (hit(8) && top === 'map') padEsc();
    const st = hit(5) ? 1 : hit(4) ? -1 : 0; if (st && top) { const T = [...PNL[top].querySelectorAll('.ht')], i = T.findIndex(t => t.classList.contains('on')); if (T.length) T[(i + st + T.length) % T.length].click(); } }
  else { if (PAD.key) { PAD.key = ''; padHover(null); padC.classList.remove('on'); PAD.eat = B.slice(); }   // the button that closed the window does not also swing the sword
    if (PAD.eat) PAD.eat = PAD.eat.map((b, i) => b && B[i]); const go = i => hit(i) && !(PAD.eat && PAD.eat[i]);
    if (started && player.st !== 'dead') { if (stick.id === null && (lx || ly || PAD.drove)) { stick.x = lx; stick.y = ly; } PAD.drove = true;
      if (go(2)) pressed.add('atk'); if (B[2] && !(PAD.eat && PAD.eat[2])) held.add('atk'); else held.delete('atk');
      const by = player.pos.distanceTo(NPC_POS) < 3.6, near = by && !enemies.some(e => e.alive && e.pos.distanceTo(player.pos) < 7);
      if (by && !near && go(6)) talk();   /* K145: in a fight A stays the dodge; the left trigger speaks to him */
      if (go(0)) { if (near) talk(); else pressed.add('dodge'); } if (go(1)) pressed.add('dodge'); if (go(3)) pressed.add('s1'); if (go(5)) pressed.add('s2'); if (go(7)) pressed.add('s3'); if (go(4)) drinkPotion();
      if (go(15)) togglePanel('inv'); else if (go(14)) togglePanel('char'); else if (go(13)) togglePanel('skill'); else if (go(12)) togglePanel('quest'); else if (go(8)) togglePanel('map'); else if (go(9)) openPanel('pause'); if (go(11)) toggleView();
      const hp = player.hp; if (hp < PAD.hp - 1 && hp > 0) padRumble(150 + 200 * Math.min(1, (PAD.hp - hp) / player.maxHp * 5), 0.55 + (PAD.hp - hp) / player.maxHp * 3, 0.5); else if (shake > PAD.sh + 0.08) padRumble(50 + 160 * Math.min(1, shake - PAD.sh), (shake - PAD.sh) * 1.1, 0.25 + (shake - PAD.sh) * 0.6); PAD.hp = hp; PAD.sh = shake; }
    else { padDrop(); if (player.st === 'dead' && PAD.hp > 0) { PAD.hp = 0; padRumble(500, 1, 0.6); } } }
  PAD.prev = B; }
if (PAD_ON) { const back = e => { if (e.isTrusted && PAD.on) setPad(false); }; addEventListener('keydown', back, true); addEventListener('pointerdown', back, true); addEventListener('pointermove', e => { if (e.isTrusted && PAD.on && Math.abs(e.movementX) + Math.abs(e.movementY) > 3) setPad(false); }, true); }

// ---------------- markers at the edge of the screen: where the last of a wave are, bosses, and anyone about to strike from outside the picture
const MARK = Q.has('nomark') ? null : [], markL = mkEl('div'); markL.id = 'marks'; $('#hud').prepend(markL); const _mkF = V3(), _mkR = V3();
function markTick() { if (!MARK) return; let n = 0; const show = started && player.st !== 'dead' && !openP.size && !document.body.classList.contains('cine');
  if (show) { const al = enemies.filter(e => e.alive && e.st !== 'hang' && !(e.st === 'spawn' && e.stT < 0.8)), few = waveLeft <= 0 && al.length <= 4; camera.getWorldDirection(_mkF).setY(0).normalize(); _mkR.set(-_mkF.z, 0, _mkF.x);
    const T = IS_TOUCH, x0 = 34, x1 = VW - 34, y0 = T ? 40 : 58, y1 = VH - (T ? 40 : 128 * (parseFloat(document.documentElement.style.getPropertyValue('--ui')) || 1)), [px, py] = toScreen(player.pos, 1);
    const L = []; for (const e of al) { const d = e.pos.distanceTo(player.pos), hot = e.st === 'atk' && d < 16; if (!(few || hot || e.boss || e.mb)) continue; const [sx, sy] = toScreen(e.pos, 1.1); const inn = tmpV.z < 1 && sx > 14 && sx < VW - 14 && sy > 14 && sy < VH - 14; if (!inn) L.push([d, e, hot]); }
    L.sort((a, b) => b[2] - a[2] || a[0] - b[0]);
    for (const [d, e, hot] of L.slice(0, 5)) { const dx = e.pos.x - player.pos.x, dz = e.pos.z - player.pos.z, x = dx * _mkR.x + dz * _mkR.z, y = -(dx * _mkF.x + dz * _mkF.z), l = Math.hypot(x, y) || 1, ux = x / l, uy = y / l;
      let t = Math.min(ux > 0 ? (x1 - px) / ux : ux < 0 ? (x0 - px) / ux : 1e9, uy > 0 ? (y1 - py) / uy : uy < 0 ? (y0 - py) / uy : 1e9); for (let k = 0; k < 14 && hudBoxes.r.some(r => px + ux * t > r.left - 18 && px + ux * t < r.right + 18 && py + uy * t > r.top - 18 && py + uy * t < r.bottom + 18); k++) t -= 16;   // not on top of the bars and buttons
      let m = MARK[n]; if (!m) { m = MARK[n] = mkEl('div', 'emk', '<svg viewBox="0 0 28 28"><path d="M25 14 L7 4.5 L12 14 L7 23.5 Z"/></svg>'); markL.appendChild(m); } n++;
      { const cn = 'emk on' + (hot ? ' hot' : '') + (e.boss || e.mb ? ' big' : ''); if (m.className !== cn) m.className = cn; } m.style.opacity = hot ? 1 : clamp(1.15 - d / 40, 0.45, 0.85).toFixed(2); m.style.transform = `translate3d(${(px + ux * t).toFixed(1)}px,${(py + uy * t).toFixed(1)}px,0) rotate(${(Math.atan2(uy, ux) * 57.296).toFixed(1)}deg)`; } }
  for (let i = n; i < MARK.length; i++) if (MARK[i].className !== 'emk') MARK[i].className = 'emk'; }

// ---------------- first-play hints: one line at a time, gone for good once done (kept beside the save, not in it). Not shown to anyone past level 3
const HINT_KEY = 'ashenvale.hints.v1', HINT = { t: 0, key: '', done: null, cur: null, d0: 0, p: V3(), wait: 0, mv: 0 }, hintEl = mkEl('div', 'hudc'); hintEl.id = 'hint'; $('#hud').appendChild(hintEl); const HKB = { atk: '마우스 왼쪽', dodge: 'Space', s1: 'Q', s2: 'E', s3: 'R', pot: '1', inv: 'I', skill: 'K' };
const hk = k => IS_TOUCH ? '' : `<span class="keycap">${PAD.on ? padKey(k) : HKB[k]}</span> `;
const HINTS = [
  { k: 'move', when: () => true, done: () => HINT.mv > 3, tx: () => IS_TOUCH ? (Q.has('muiold') ? '왼쪽 원을 밀어 움직입니다' : '화면 왼쪽 아무 데나 누르고 밀면 움직입니다') : PAD.on ? '왼쪽 스틱으로 움직입니다' : '<span class="keycap">W</span><span class="keycap">A</span><span class="keycap">S</span><span class="keycap">D</span> 움직이기' },
  { k: 'atk', when: () => HINT.foe < 9, done: () => player.st === 'atk' && player.combo >= 1, tx: () => IS_TOUCH ? '오른쪽 큰 단추를 눌러 벱니다. 이어 누르면 연속 공격' : hk('atk') + '베기. 이어 누르면 연속 공격' },
  { k: 'dodge', when: () => HINT.foe < 7, done: () => player.st === 'dodge', tx: () => IS_TOUCH ? '발 모양 단추로 굴러 피합니다' : hk('dodge') + '굴러서 피하기' },
  { k: 's', when: () => HINT.foe < 7 && player.mana >= skillCost('s1'), done: () => /^s[123]$/.test(player.st), tx: () => IS_TOUCH ? '둥근 스킬 단추로 여러 적을 한 번에 칩니다' : `${hk('s1')}${hk('s2')}${hk('s3')}스킬. 푸른 막대를 씁니다` },
  { k: 'pot', when: () => player.hp < player.maxHp * 0.5 && PS.potions > 0, done: () => PS.potions < HINT.pot, tx: () => IS_TOUCH ? '붉은 병을 눌러 체력을 채웁니다' : hk('pot') + '물약으로 체력 채우기' },
  { k: 'inv', when: () => HINT.foe > 14 && INV.some(i => i && i.isNew), done: () => openP.has('inv'), tx: () => IS_TOUCH ? '가방을 열어 새 장비를 입어 보세요' : hk('inv') + '가방에서 새 장비 입기' },
  { k: 'skill', when: () => HINT.foe > 14 && PS.pts > 0, done: () => openP.has('skill'), tx: () => IS_TOUCH ? '스킬 점수가 있습니다. 별 모양 단추를 눌러 배우세요' : hk('skill') + '스킬 점수로 새 기술 배우기' }];
function hintTick(dt) { if (Q.has('nohint') || AUTO) return; if (!HINT.done) { let d = {}; try { d = JSON.parse(LS.get(HINT_KEY) || '{}') || {}; } catch (e) { } HINT.done = d; }
  const out = () => { if (HINT.cur) { HINT.cur = null; hintEl.classList.remove('on'); } }; if (!started || PS.level > 3) return out();
  const m = player.pos.distanceTo(HINT.p); if (m < 1) HINT.mv += m; HINT.p.copy(player.pos); HINT.foe = 99; for (const e of enemies) if (e.alive && e.st !== 'spawn') HINT.foe = Math.min(HINT.foe, e.pos.distanceTo(player.pos)); if (HINT.pot === undefined || PS.potions > HINT.pot) HINT.pot = PS.potions;
  let ch = false; for (const h of HINTS) if (!HINT.done[h.k] && h.done()) { HINT.done[h.k] = 1; ch = true; if (HINT.cur === h) { out(); HINT.wait = 1.2; } } HINT.pot = PS.potions; if (ch) LS.set(HINT_KEY, JSON.stringify(HINT.done));
  if (openP.size || player.st === 'dead' || document.body.classList.contains('cine')) { hintEl.classList.remove('on'); HINT.key = ''; return; }
  if (HINT.cur && !HINT.cur.when() && (HINT.t += dt) > 3) out(); if (HINT.wait > 0) { HINT.wait -= dt; return; }
  if (!HINT.cur) { const h = HINTS.find(h => !HINT.done[h.k] && h.when()); if (!h) return; HINT.cur = h; HINT.t = 0; HINT.key = ''; }
  const key = HINT.cur.k + PAD.on; if (key !== HINT.key) { HINT.key = key; hintEl.innerHTML = HINT.cur.tx(); hintEl.classList.add('on'); } }
