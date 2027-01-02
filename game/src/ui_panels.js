// ================================================================ PANELS & MENUS
const PNL = {}; $$('.panel').forEach(p => PNL[p.id.slice(2)] = p);
const openP = new Set(); let zTop = 10, backToPause = false;
const SIDE = new Set(['inv', 'char']);
let coverHold = false;   // the game clock waits under the loading cover (uiBoot)
const uiPaused = () => started && (openP.size > (DEADSC && openP.has('dead') ? 1 : 0) || coverHold);   // (the world goes on round his body)
// A menu that covers the whole phone screen (user DM 12-11 23:29: learning a skill "restarted the game" on the iPhone; Safari drops a page that uses too
// much memory and reloads it, which lands on the title): behind such a panel the 3D picture is not drawn at all, and the resolution scaler does not climb
// while the game is paused (a paused frame is cheap, so it used to raise the resolution and reallocate every render target in the menu).
let uiCover = false, coverT = 0;
function updCover() { uiCover = IS_TOUCH && [...openP].some(n => { if (DEADSC && n === 'dead') return false; const r = PNL[n].getBoundingClientRect(); return r.width >= innerWidth * 0.96 && r.height >= innerHeight * 0.9; }); }
addEventListener('resize', () => { if (openP.size) setTimeout(updCover, 200); });
// scale each panel so it always fits the viewport (short phones, small windows) without clipping
// 12-27 (K124): on a phone held sideways the skill window was drawn at 0.67 and the credits at 0.6 (letters of 7 to 8 px): there the windows are laid out for the low screen (ui.css .lp) and what is still too tall scrolls (?lpold)
const LPNEW = IS_TOUCH && UI2 && !Q.has('lpold'), LAND = () => LPNEW && innerWidth > innerHeight && innerHeight <= 560; const lpSet = () => document.body.classList.toggle('lp', LAND()); lpSet(); addEventListener('resize', lpSet);
function fitPanel(P) { if (P.id === 'p-dead') return; const b = P.querySelector('.body'); P.style.setProperty('--fit', 1); P.style.maxHeight = 'none'; if (b) b.style.maxHeight = 'none';
  const h = P.offsetHeight, w = P.offsetWidth; P.style.maxHeight = ''; if (b) b.style.maxHeight = '';
  const ui = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui')) || 1;
  // a phone held upright gets full-width panels that scroll instead of a whole panel shrunk to fit the height (12-11: text was unreadably small)
  const port = IS_TOUCH && innerHeight > innerWidth;
  const [sw, sh] = safeWH(); let fit = Math.min(IS_TOUCH ? 1 : BIG, port ? 1 : ui, port ? (UI2 ? Math.max(0.9, (innerHeight - 8 - sh) / h) : 1) : (innerHeight - 20 - sh) / h, (innerWidth - 12 - sw) / w);
  if (LAND()) fit = Math.max(P.id === 'p-inv' ? 0.55 : 0.94, Math.min(1, (innerHeight - 10 - sh) / h, (innerWidth - 12 - sw) / w));
  // 12-12: on a desktop the bag sits on the right, over the menu buttons; on a short window (720 high) it covered them, the one that closes it too.
  // It now fits between the top of the window and the top of those buttons, centred in that space (scaled about its own vertical centre).
  if (P.id === 'p-inv' && !IS_TOUCH) { const m = $('#mic').getBoundingClientRect(), top = 10, bot = m.top - 10; if (bot - top > 200) { fit = Math.min(fit, (bot - top) / h); P.style.top = ((top + bot) / 2).toFixed(1) + 'px'; } else P.style.top = ''; }
  P.style.setProperty('--fit', Math.max(0.55, fit).toFixed(3)); }
addEventListener('resize', () => { for (const n of openP) { if (UI2 && n === 'skill') { $('#tree').innerHTML = ''; renderSkills(); } fitPanel(PNL[n]); } });   // 12-24: the skill tree is laid out in pixels; turned upright its fourth column stood off the screen
// the parts of the screen a notch or a rounded corner takes (left, right, top, bottom)
const safeEl = mkEl('div', ''); safeEl.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.appendChild(safeEl);
const safeWH = () => { if (!IS_TOUCH || !UI2) return [0, 0]; const c = getComputedStyle(safeEl), f = k => parseFloat(c[k]) || 0; return [f('paddingLeft') + f('paddingRight'), f('paddingTop') + f('paddingBottom')]; };
const DEAD_SHUT = new Set(Q.has('deadold') ? [] : ['inv', 'char', 'skill', 'quest', 'map', 'shop', 'dlg']);
function openPanel(n, fromPause = false) { if (openP.has(n)) return;
  if (started && !titleOn && player.st === 'dead' && DEAD_SHUT.has(n)) return;   // while the hero falls: an open bag stopped the clock, so the death panel only came after it was closed
  for (const o of [...openP]) { if (n === 'conf' || o === 'conf') continue; if (SIDE.has(n) && SIDE.has(o)) continue; if (n === 'shop' && o === 'dlg') { closePanel(o, true); continue; } closePanel(o, true); }
  openP.add(n); if (n === 'dead') deadAt = performance.now(); const P = PNL[n]; P.style.zIndex = ++zTop; P.classList.add('open'); RENDER[n]?.(); fitPanel(P); hideTip(); document.body.classList.toggle('modal', openP.size > 0); if (n !== 'dead') uiSnd.open(); backToPause = fromPause; clearTimeout(coverT); coverT = setTimeout(updCover, 380); }
function closePanel(n, silent = false) { if (!openP.has(n)) return; openP.delete(n); { const fa = document.activeElement; if (fa && fa !== document.body && fa.blur) fa.blur(); }   /* a closed panel is only transparent: without this, Enter would press its last-clicked button again */ PNL[n].classList.remove('open'); hideTip(); document.body.classList.toggle('modal', openP.size > 0); clearTimeout(coverT); uiCover = false; if (openP.size) coverT = setTimeout(updCover, 380);
  if (n === 'inv') { INV.forEach(it => it && (it.isNew = false)); $('.mb.inv').classList.remove('on'); newDot(); }
  if (!silent) { uiSnd.close(); if (backToPause && openP.size === 0 && started && n !== 'pause') { backToPause = false; openPanel('pause'); } } }
// phones: a menu button answers the finger at once (:active comes too late or not at all on a quick tap)
if (IS_TOUCH && UI2) { let hd = null; const off = () => { hd?.classList.remove('down'); hd = null; }; addEventListener('pointerdown', e => { off(); hd = e.target.closest?.('.mb,.btn,.ht,.tab,.st') || null; hd?.classList.add('down'); }, true); addEventListener('pointerup', () => setTimeout(off, 90), true); addEventListener('pointercancel', off, true); }
const newDot = () => { const n = INV.filter(it => it && it.isNew).length || ''; $('#pinew').textContent = n; $('#pskp').textContent = PS.pts || ''; const d = document.querySelector('.mb.inv .dot'); if (d && UI2) d.textContent = n; };   // how many new things are in the bag (it was an empty red square)
const togglePanel = (n, fp) => openP.has(n) ? closePanel(n) : openPanel(n, fp);
$$('[data-close]').forEach(b => b.addEventListener('click', () => { closePanel(b.closest('.panel').id.slice(2)); }));
// Tabs across the hero's screens (12-12, menu stage 2; ARPGs such as Diablo IV move between character, bag, skills, quests and map in one strip): the
// heading of each of the five panels becomes the strip, the open screen lit; a tab closes this screen and opens that one. Unspent points show on 스킬.
const HTABS = [['char', '캐릭터'], ['inv', '가방'], ['skill', '스킬'], ['quest', '퀘스트'], ['map', '지도']];
for (const [n] of HTABS) { const P = PNL[n], hd = P.querySelector('.hd'); const nav = mkEl('nav', 'htabs', HTABS.map(([k, t]) => `<button class="ht${k === n ? ' on' : ''}" data-go="${k}">${t}${k === 'skill' ? '<b class="hpt"></b>' : ''}</button>`).join(''));
  nav.setAttribute('aria-label', '화면'); hd.replaceWith(nav);
  nav.addEventListener('click', e => { const b = e.target.closest('.ht'); if (!b || b.dataset.go === n) return; const back = backToPause; closePanel(n, true); openPanel(b.dataset.go, back); uiSnd.click(); }); }
function confirmBox(title, text, yes, label = '확인') { $('#cft').textContent = title; $('#cfp').innerHTML = text; $('#cfy').textContent = label; openPanel('conf');
  $('#cfy').onclick = () => { closePanel('conf', true); yes(); }; $('#cfn').onclick = () => closePanel('conf'); }
document.addEventListener('pointerover', e => { if (e.target.closest?.('.btn,.tab,.opt,.ware,.mb') && !e.target.closest('.btn')?.disabled) uiSnd.hover(); });
document.addEventListener('click', e => { if (e.target.closest?.('.btn,.tab,.opt,.mb,.seg span')) uiSnd.click(); });
// paint all icons into the static markup
const icPaint = e => { const k = e.dataset.icon; e.style.backgroundImage = `url(${skillIcon(k)})`; };   // 12-27 (K136): 1.3 s of painting before the title for pictures that are first seen in play: one at a time once the title stands, those of the action bar first
if (LATER) { const L = [...$$('[data-icon]')], bar = e => e.closest('#hud,#ab,#mic,#tch') ? 0 : 1; L.sort((a, b) => bar(a) - bar(b)); const go = () => { const e = L.shift(); if (!e) return; icPaint(e); setTimeout(go, 24); }, w = () => window.__ready ? go() : setTimeout(w, 60); w(); } else $$('[data-icon]').forEach(icPaint);
$('#boss').insertAdjacentHTML('afterbegin', `<div class="em" style="background-image:url(${skillIcon('boss-em')})"></div>`);
$('#boss .bar').prepend($('#boss .em'));
// the camera button switches between the close view and the high view (same as V and the Settings row); it stays lit while the close view is on
function toggleView() { SETTINGS.nearcam = !SETTINGS.nearcam; saveSettings(); renderSettings(); uiSnd.click(); if (SETTINGS.nearcam && nearFar()) feed('거대한 적과 싸울 때는 멀리서 봅니다', '#cbb78a'); }
$('.mb.view').classList.toggle('act', !!SETTINGS.nearcam);
$$('.mb').forEach(b => b.addEventListener('click', () => b.dataset.act === 'view' ? toggleView() : togglePanel(b.dataset.p)));

// ---------------- tooltips
const tipEl = $('#tip'), tip2El = $('#tip2'); let tipPinned = false;
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
function deltaRows(it) { const s = it.base === 'ring' ? (!EQ.ring1 ? 'ring1' : !EQ.ring2 ? 'ring2' : 'ring1') : it.base; const a = calcStats(EQ), b = calcStats({ ...EQ, [s]: it });
  const R = [['공격 피해', avgStrike(a), avgStrike(b)], ['체력', a.maxHp, b.maxHp], ['방어력', a.armor, b.armor], ['공격 속도', a.aspd * 100, b.aspd * 100, '%'], ['치명타 확률', a.crit, b.crit, '%'], ['치명타 피해', a.critDmg, b.critDmg, '%'],
    ['마나', a.maxMana, b.maxMana], ['이동 속도', a.move * 100, b.move * 100, '%'], ['적중 시 체력 회복', a.lifeHit, b.lifeHit], ['재사용 대기시간 감소', a.cdr, b.cdr, '%'], ['초당 체력 회복', a.regen, b.regen]];
  const out = R.filter(r => Math.abs(r[2] - r[1]) >= 0.5).map(([n, x0, x1, u = '']) => { const d = x1 - x0; return `<div class="tt-d ${d > 0 ? 'up' : 'dn'}">${n} ${d > 0 ? '+' : '−'}${fmt(Math.abs(d))}${u}</div>`; });
  return out.length ? `<div class="tt-x" style="padding-top:8px">장착 시</div>${out.join('')}` : ''; }
function itemTip(it, o = {}) { const R = RAR[it.rar]; let h = (o.equipped ? '<div class="tt-eq">장착 중</div>' : '') + `<div class="tt-h" style="--tc:${R.c};--tg:${hexA(R.c, .2)};--tg2:${hexA(R.c, it.rar >= 2 ? .7 : .2)}"><b>${it.name}</b><i>${R.n} ${it.base === 'weapon' ? WC_NAME[wcOf(it)] : SLOT_NAME[it.base === 'ring' ? 'ring1' : it.base]}</i></div>`;
  if (it.power) h += `<div class="tt-m">${it.power}<small>무기 공격력</small></div>`; if (it.armor) h += `<div class="tt-m">${it.armor}<small>방어력</small></div>`;
  if (it.base === 'weapon') h += `<div class="tt-a" style="color:#cdb48a">${WC_TRAIT[wcOf(it)]}</div>`; { const K = armKind(it); if (K) h += `<div class="tt-a" style="color:#cdb48a">${ARMT[K].t}</div>`; }
  for (const a of it.aff) h += `<div class="tt-a">${AFF[a.k].t(a.v)}</div>`; if (it.leg) h += `<div class="tt-l">${LEG[it.leg].t}</div>`;
  { const S = setOf(it); if (S) { const n = setCount(S); h += `<div class="tt-a" style="color:#b9a67e;margin-top:6px">세트: ${S.name} (${n}/4)</div>`; for (const [need, , t] of S.b) h += `<div class="tt-a" style="color:${n >= need ? '#d8c48f' : '#6d6558'}">(${need}) ${t}</div>`; } }   // 12-22 armour sets
  if (o.compare) h += deltaRows(it);
  h += `<div class="tt-b"><span>아이템 레벨 ${it.ilvl}</span><span>${o.buy ? '가격' : '판매가'} <span class="coin"></span>${fmt(o.price ?? sellValue(it))}</span></div>`; if (o.hint) h += `<div class="tt-x">${o.hint}</div>`; return h; }
function skillTip(k) { const S = SK[k]; if (!S) return ''; const N = S.node, r = N ? PS.skills[N] : 0, max = N ? TREE.find(t => t.id === N).max : 0;
  let h = `<div class="tt-h" style="--tc:#f3dcaa"><b>${S.n}</b><i>${S.type}${N ? ` · 랭크 ${r}/${max}` : ''}</i></div>`;
  if (k === 's1' || k === 's2' || k === 's3') h += `<div class="tt-m" style="font-size:15px">${skillCost(k)}<small>마나</small> &nbsp; ${skillCD(k).toFixed(1)}초<small>재사용 대기</small></div>`;
  if (k === 'pot') h += `<div class="tt-m" style="font-size:15px">${PS.potions}<small>보유 (최대 9)</small></div>`;
  h += `<div class="tt-f" style="font-style:normal;color:#ddd0b5;font-size:16px;padding-top:8px">${S.d()}</div>`; if (S.dmg) h += `<div class="tt-x" style="color:#cdb68a">${S.dmg()}</div>`;
  h += `<div class="tt-x">키: ${S.key}${N ? (IS_TOUCH ? ' · 스킬 창에서 랭크 올리기' : ' · 스킬 창(K)에서 랭크 올리기') : ''}</div>`; return h; }
function placeTip(el, r, side = 'auto') { el.style.left = '-9999px'; el.classList.add('on'); const K = IS_TOUCH ? 1 : BIG, w = el.offsetWidth * K, h = el.offsetHeight * K;
  if (side === 'top') { const x = clamp(r.left + r.width / 2 - w / 2, 8, innerWidth - w - 8), y = clamp(r.top - h - 14, 8, innerHeight - h - 8); el.style.left = x + 'px'; el.style.top = y + 'px'; return [x, y, w]; }
  let x = side === 'right' || (side === 'auto' && r.left - w - 14 < 8) ? r.right + 14 : r.left - w - 14; x = clamp(x, 8, innerWidth - w - 8);
  const y = clamp(r.top + r.height / 2 - h / 2, 8, innerHeight - h - 8); el.style.left = x + 'px'; el.style.top = y + 'px'; return [x, y, w]; }
function showItemTip(it, anchor, o = {}) { tipEl.innerHTML = itemTip(it, o); const r = anchor.getBoundingClientRect(); const [x, y, w] = placeTip(tipEl, r);
  const s = it.base === 'ring' ? (EQ.ring1 ? 'ring1' : null) : it.base; const cur = o.compare && s && EQ[s] && EQ[s] !== it ? EQ[s] : null;
  if (cur) { tip2El.innerHTML = itemTip(cur, { equipped: true }); tip2El.classList.add('on'); const K = IS_TOUCH ? 1 : BIG, w2 = tip2El.offsetWidth * K, h2 = tip2El.offsetHeight * K; let x2 = x < r.left ? x - w2 - 10 : x + w + 10; if (x2 < 8 || x2 + w2 > innerWidth - 8) x2 = UI2 ? (x < r.left ? r.right + 14 : r.left - w2 - 14) : x < r.left ? x + w + 10 : x - w2 - 10;   /* no room beside the first card: the other side of the item, not on top of it */ tip2El.style.left = clamp(x2, 8, innerWidth - w2 - 8) + 'px'; tip2El.style.top = clamp(y, 8, innerHeight - h2 - 8) + 'px'; } else tip2El.classList.remove('on'); }
function hideTip() { tipEl.classList.remove('on'); tip2El.classList.remove('on'); tipPinned = false; closeSheet(); }
// Phones: a tapped item opens one card at the bottom (landscape: at the right edge) with its buttons, instead of two floating cards over the bag that
// stayed until another tap (user 12-11 20:18, iPhone screenshot: "how do I close this"). The card shows the item, what changes if it is worn and which item
// it replaces; its buttons wear/take off, drop (bag) or sell (shop), or close it. A tap anywhere else closes it too; a double tap still wears the item.
const sheet = $('#isheet'), sheetUse = $('#isuse'), sheetDrop = $('#isdrop'), sheetLock = $('#islock'); let sheetC = null, sheetShop = false;
function closeSheet() { if (!sheet) return; sheet.classList.remove('on'); sheetC?.classList.remove('sel'); sheetC = null; }
function openSheet(c, shop = false) { const it = shop ? INV[+c.dataset.i] : cellItem(c); hideTip(); if (!it) return; sheetC = c; sheetShop = shop; c.classList.add('sel'); const eqd = !!c.dataset.s;
  const s = it.base === 'ring' ? (EQ.ring1 ? 'ring1' : null) : it.base, cur = !eqd && s && EQ[s] && EQ[s] !== it ? EQ[s] : null;
  sheet.querySelector('.is-b').innerHTML = itemTip(it, { compare: !eqd, equipped: eqd }) + (cur ? `<div class="tt-x is-cur">바꿀 장비: <b style="color:${RAR[cur.rar].c}">${cur.name}</b></div>` : '');
  sheetUse.textContent = shop ? '판매' : eqd ? '해제' : '장착'; sheetUse.classList.toggle('red', shop); sheetDrop.style.display = shop ? 'none' : ''; sheetLock.textContent = it.lock ? '잠금 해제' : '잠금'; sheet.classList.add('on'); sheet.scrollTop = 0; }
sheetLock.onclick = () => { const c = sheetC, it = c && (sheetShop ? INV[+c.dataset.i] : cellItem(c)); closeSheet(); toggleLock(it); };
sheetUse.onclick = () => { const c = sheetC, shop = sheetShop; closeSheet(); if (!c) return; if (shop) sellAt(+c.dataset.i); else if (cellItem(c)) useCell(c); };
sheetDrop.onclick = () => { const c = sheetC; closeSheet(); const it = c && cellItem(c); if (!it || !started) return; discardCell(c, it); };
// 12-12: dropping an item (dragged out of the bag, or the sheet's drop button) puts it on the ground; it can be picked up again, but ground items are
// not saved, so after a reload or a trip to the title it is gone. Rare and better items ask first, as selling them does; common ones drop at once.
function discardCell(c, it) { if (lockSay(it)) return; const go = () => { if (cellItem(c) !== it) return; const fs = c.dataset.s; if (fs) EQ[fs] = null; else INV[+c.dataset.i] = null;
    const L = dropItem(player.pos, it); L.noAuto = L.own = true; feed('버림: ' + it.name, '#a48e68'); if (fs) recalc(); renderInv(); uiSnd.pickup(); save(); };
  if (it.rar >= 2 || it.leg) confirmBox('아이템 버리기', `<b style="color:${RAR[it.rar].c}">${it.name}</b> 아이템을 바닥에 버릴까요?<br>다시 주울 수 있지만, 타이틀로 나가거나 다시 불러오면 바닥의 아이템은 사라집니다.`, go, '버리기'); else go(); }
$('#isx').onclick = closeSheet;
addEventListener('pointerdown', e => { if (sheetC && !e.target.closest('#isheet') && !e.target.closest('#p-inv .cell, #sgrid .cell')) closeSheet(); }, true);
document.addEventListener('pointerover', e => { if (drag?.on || IS_TOUCH) return; const t = e.target.closest?.('[data-tip]'); if (t) { tipEl.innerHTML = skillTip(t.dataset.tip); placeTip(tipEl, t.getBoundingClientRect(), 'top'); tip2El.classList.remove('on'); } });
document.addEventListener('pointerout', e => { if (e.target.closest?.('[data-tip]') && !tipPinned) hideTip(); });
H.buffs.addEventListener('pointerover', e => { const b = e.target.closest('.bf'); if (!b) return; const D = BUFF_DEF[b.dataset.buff]; tipEl.innerHTML = `<div class="tt-h" style="--tc:${D.debuff ? '#ff8a6a' : '#f3dcaa'}"><b>${D.n}</b><i>${D.kind || (D.debuff ? '약화 효과' : '강화 효과')}</i></div><div class="tt-f" style="font-style:normal;color:#ddd0b5">${D.d}</div>`; placeTip(tipEl, b.getBoundingClientRect(), 'top'); });
H.buffs.addEventListener('pointerout', hideTip);

// ---------------- inventory
const igrid = $('#igrid'), icells = [], eqCells = {}; let invFilter = 'all';
for (let i = 0; i < INV_N; i++) { const c = mkEl('div', 'cell', '<div class="it"></div>'); c.dataset.i = i; igrid.appendChild(c); icells.push(c); }
const EQPOS = { helm: [0, 0], chest: [0, 1], gloves: [0, 2], weapon: [0, 3], amulet: [1, 0], ring1: [1, 1], ring2: [1, 2], boots: [1, 3] };
for (const s of SLOTS) { const c = mkEl('div', 'cell big es', `<div class="sl" style="background-image:url(${slotIcon(s)})"></div><div class="it"></div>`); c.dataset.s = s; const [col, row] = EQPOS[s]; c.style[col ? 'right' : 'left'] = STUDIO ? '0' : '24px'; c.style.top = (STUDIO ? 4 + row * 88 : 2 + row * 62) + 'px'; $('#doll').appendChild(c); eqCells[s] = c; }
function setCell(c, it, dim = false) { c.className = c.className.replace(/\s?(r\d|ghost|ok|no|flash)\b/g, ''); if (it) c.classList.add('r' + it.rar); if (dim) c.classList.add('ghost'); const ic = c.querySelector('.it'); ic.style.backgroundImage = it ? `url(${itemIcon(it)})` : ''; const sl = c.querySelector('.sl'); if (sl) sl.style.display = it ? 'none' : '';
  c.querySelector('.new')?.remove(); if (it?.isNew) c.insertAdjacentHTML('beforeend', '<i class="new"></i>'); c.querySelector('.up')?.remove(); if (it && !c.dataset.s && c.closest('#p-inv,#sgrid') && isUpgrade(it)) c.insertAdjacentHTML('beforeend', '<i class="up"></i>'); c.querySelector('.lk')?.remove(); if (it?.lock) c.insertAdjacentHTML('beforeend', '<i class="lk"></i>'); }
// 12-27 (K132): a locked thing is neither sold nor thrown away (Shift and a click; on a phone the button of its card)
function toggleLock(it) { if (!it) return; it.lock = it.lock ? undefined : 1; uiSnd.click(); feed(it.lock ? `잠금: ${it.name}` : `잠금 해제: ${it.name}`, '#d8c48f'); if (openP.has('shop')) renderShop(); if (openP.has('inv')) renderInv(); save(); }
const lockSay = it => { if (!it.lock) return false; uiSnd.deny(); feed('잠근 아이템입니다', '#ff8a6a'); return true; };
// Inventory convenience (user 12-11 17:19). A small arrow marks bag items that would make the hero stronger overall (strike damage x health / damage taken),
// so the better piece shows without opening each one; "최적 장착" wears every such piece in turn until nothing in the bag beats what is worn.
const powerScore = o => avgStrike(o) * o.maxHp / (1 - o.dr);
const upSlots = it => it.base === 'ring' ? ['ring1', 'ring2'] : SLOTS.includes(it.base) ? [it.base] : [];
function isUpgrade(it, b0 = powerScore(calcStats(EQ))) { return upSlots(it).some(s => powerScore(calcStats({ ...EQ, [s]: it })) > b0 * 1.005); }
function equipBest() { let n = 0, guard = 40; while (guard--) { const b0 = powerScore(calcStats(EQ)); let best = null;
    INV.forEach((it, i) => { if (!it) return; for (const s of upSlots(it)) { const v = powerScore(calcStats({ ...EQ, [s]: it })); if (v > b0 * 1.005 && (!best || v > best.v)) best = { i, s, v }; } });
    if (!best) break; const it = INV[best.i]; INV[best.i] = EQ[best.s]; EQ[best.s] = it; it.isNew = false; n++; }
  if (n) { afterEquip(null); feed(`더 좋은 장비 ${n}개를 장착했습니다`, '#cfe0a8'); } else { uiSnd.deny(); feed('가방에 더 좋은 장비가 없습니다', '#a48e68'); } }
$('#ibest').onclick = equipBest;
const matchFilter = it => invFilter === 'all' || (invFilter === 'new' ? it.isNew : itemCat(it) === invFilter);
function renderInv() { INV.forEach((it, i) => setCell(icells[i], it, it && !matchFilter(it))); for (const s of SLOTS) setCell(eqCells[s], EQ[s]); $('#igold').textContent = fmt(PS.gold); $('#icount').textContent = `${INV.filter(Boolean).length} / ${INV_N}`; renderAuto(); renderIStat(); }
// The bag's stats column (UI style A, 12-12 22:35): what the worn gear gives, read from the same numbers as the character sheet, so a swap shows at once.
function renderIStat() { const o = ST, r = (n, v) => `<span>${n}</span><b class="num">${v}</b>`;
  $('#istat').innerHTML = '<div class="lbl">능력치</div>' + r('평균 공격 피해', fmt(avgStrike())) + r('무기 공격력', fmt(o.power)) + r('공격 속도', (aspdNow() * 100).toFixed(0) + '%') + r('치명타 확률', o.crit.toFixed(1) + '%')
    + r('치명타 피해', '+' + o.critDmg + '%') + r('체력', fmt(o.maxHp)) + r('방어력', fmt(o.armor)) + r('피해 감소', (o.dr * 100).toFixed(1) + '%') + r('마나', fmt(o.maxMana)) + r('이동 속도', (moveMul() * 100).toFixed(0) + '%'); }
$('#itabs').addEventListener('click', e => { const t = e.target.closest('.tab'); if (!t) return; invFilter = t.dataset.f; $$('#itabs .tab').forEach(o => o.classList.toggle('on', o === t)); renderInv(); });
const CAT_O = { weapon: 0, armor: 1, jewel: 2 }, BASE_O = ['weapon', 'helm', 'chest', 'gloves', 'boots', 'amulet', 'ring'];
$('#isort').addEventListener('click', () => { const items = INV.filter(Boolean).sort((a, b) => CAT_O[itemCat(a)] - CAT_O[itemCat(b)] || BASE_O.indexOf(a.base) - BASE_O.indexOf(b.base) || b.rar - a.rar || b.ilvl - a.ilvl); INV.fill(null); items.forEach((it, i) => INV[i] = it); renderInv(); uiSnd.page(); save(); });
function equipFromInv(i) { const it = INV[i]; if (!it) return; let s = it.base; if (it.base === 'ring') s = !EQ.ring1 ? 'ring1' : !EQ.ring2 ? 'ring2' : 'ring1'; INV[i] = EQ[s]; EQ[s] = it; it.isNew = false; afterEquip(s); }
function unequip(s) { const it = EQ[s]; if (!it) return; const i = INV.indexOf(null); if (i < 0) { feed('가방이 가득 찼습니다', '#ff5b4d'); uiSnd.deny(); return; } INV[i] = it; EQ[s] = null; afterEquip(null); }
function afterEquip(s) { recalc(); uiSnd.equip(); renderInv(); if (s) { const c = eqCells[s]; c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); } hideTip(); save(); }
const cellItem = c => c.dataset.s ? EQ[c.dataset.s] : INV[+c.dataset.i];
const tipFor = c => { const it = cellItem(c); if (!it) return; showItemTip(it, c, { compare: !c.dataset.s, hint: PAD.on ? padKey('dodge') + (c.dataset.s ? ': 해제' : ': 장착') : IS_TOUCH ? (c.dataset.s ? '두 번 탭: 해제 · 끌기: 이동' : '두 번 탭: 장착 · 끌기: 이동') : (c.dataset.s ? '우클릭: 해제 · 끌기: 이동' : '우클릭: 장착 · Shift+클릭: 잠금 · 끌기: 이동/버리기') }); };
$('#p-inv').addEventListener('pointerover', e => { if (drag?.on || IS_TOUCH) return; const c = e.target.closest('.cell'); if (c && cellItem(c)) tipFor(c); });
$('#p-inv').addEventListener('pointerout', e => { if (!IS_TOUCH && e.target.closest('.cell')) hideTip(); });
const useCell = c => { if (c.dataset.s) unequip(c.dataset.s); else equipFromInv(+c.dataset.i); };
$('#p-inv').addEventListener('contextmenu', e => { const c = e.target.closest('.cell'); e.preventDefault(); if (c && cellItem(c)) useCell(c); });
$('#p-inv').addEventListener('click', e => { if (!e.shiftKey || IS_TOUCH) return; const c = e.target.closest('.cell'); if (c && cellItem(c)) toggleLock(cellItem(c)); });
$('#p-inv').addEventListener('dblclick', e => { const c = e.target.closest('.cell'); if (c && cellItem(c) && !IS_TOUCH) useCell(c); });
// drag & drop (mouse and touch)
let drag = null, lastTap = { c: null, t: 0 }; const dragEl = $('#drag');
$('#p-inv').addEventListener('pointerdown', e => { const c = e.target.closest('.cell'); if (!c || e.button !== 0 || !cellItem(c)) return; e.preventDefault(); drag = { c, it: cellItem(c), x0: e.clientX, y0: e.clientY, on: false }; });
addEventListener('pointermove', e => { if (!drag) return; if (!drag.on && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 7) { drag.on = true; hideTip(); dragEl.style.backgroundImage = `url(${itemIcon(drag.it)})`; dragEl.style.display = 'block'; drag.c.classList.add('ghost');
    for (const s of SLOTS) eqCells[s].classList.toggle('ok', fitsSlot(drag.it, s) && eqCells[s] !== drag.c); }
  if (drag.on) { dragEl.style.left = e.clientX + 'px'; dragEl.style.top = e.clientY + 'px'; } });
addEventListener('pointerup', e => { if (!drag) return; const d = drag; drag = null; dragEl.style.display = 'none'; d.c.classList.remove('ghost'); for (const s of SLOTS) eqCells[s].classList.remove('ok', 'no');
  if (!d.on) { if (IS_TOUCH) { const t = performance.now(); if (lastTap.c === d.c && t - lastTap.t < 380) { useCell(d.c); lastTap.c = null; return; } lastTap = { c: d.c, t }; openSheet(d.c); } return; }
  const tgt = document.elementFromPoint(e.clientX, e.clientY); const tc = tgt?.closest('#p-inv .cell'); const from = d.c;
  if (tc && tc !== from) { const fs = from.dataset.s, ts = tc.dataset.s;
    if (ts) { if (!fitsSlot(d.it, ts)) { uiSnd.deny(); return; } if (fs) { [EQ[fs], EQ[ts]] = [EQ[ts], EQ[fs]]; } else { const i = +from.dataset.i; INV[i] = EQ[ts]; EQ[ts] = d.it; } d.it.isNew = false; afterEquip(ts); return; }
    const ti = +tc.dataset.i; if (fs) { const o = INV[ti]; if (o && !fitsSlot(o, fs)) { uiSnd.deny(); return; } INV[ti] = EQ[fs]; EQ[fs] = o; afterEquip(o ? fs : null); return; }
    const fi = +from.dataset.i; [INV[fi], INV[ti]] = [INV[ti], INV[fi]]; uiSnd.pickup(); renderInv(); save(); return; }
  if (!tgt?.closest('.panel') && started) discardCell(from, d.it); });

// ---------------- character sheet
function renderChar() { const o = ST; const row = (n, v, up) => `<span>${n}</span><span class="v${up ? ' up' : ''}">${v}</span>`; const sh = n => (UI2 ? '</div><div class="sg">' : '') + `<div class="sh lbl">${n}</div>`;
  $('#cwho').textContent = UI2 ? `레벨 ${PS.level} 성전기사 · ${WC_NAME[WPN.kind]}` : `레벨 ${PS.level} 대검 성전기사`;
  $('#cstats').innerHTML = (UI2 ? '<div>' : '') + sh('공격') + row('평균 공격 피해', fmt(avgStrike())) + row('무기 공격력', fmt(o.power)) + row('추가 피해', '+' + o.dmgPct + '%') + row('공격 속도', (aspdNow() * 100).toFixed(0) + '%', hasBuff('lust')) + row('치명타 확률', o.crit.toFixed(1) + '%') + row('치명타 피해', '+' + o.critDmg + '%') + row('재사용 대기시간 감소', o.cdr + '%')
    + sh('방어') + row('체력', `${fmt(player.hp)} / ${fmt(o.maxHp)}`) + row('방어력', fmt(o.armor)) + row('피해 감소', (o.dr * 100).toFixed(1) + '%') + row('초당 체력 회복', o.regen.toFixed(1)) + row('적중 시 체력 회복', fmt(o.lifeHit))
    + sh('자원') + row('마나', `${fmt(player.mana)} / ${fmt(o.maxMana)}`) + row('초당 마나 회복', o.manaRegen.toFixed(1)) + row('적중 시 마나 회복', o.manaHit.toFixed(1)) + row('이동 속도', (moveMul() * 100).toFixed(0) + '%')
    + sh('기록') + row('경험치', `${fmt(PS.xp)} / ${fmt(xpNeed(PS.level))}`) + row('처치한 적', fmt(PS.kills)) + row('최고 웨이브', PS.bestWave) + (vowMarks() ? row('돌의 각인', `${vowMarks()}/${VOWMAX}`) : '') + row('골드', `<span class="coin"></span>${fmt(PS.gold)}`) + row('플레이 시간', `${Math.floor(PS.time / 60)}분 ${Math.floor(PS.time % 60)}초`) + row('사망 횟수', PS.deaths) + (UI2 ? '</div>' : ''); }

// ---------------- skill tree
let selNode = 's1';
function renderSkills() { const tree = $('#tree'), W = tree.clientWidth || 520, LP = LAND(), HH = LP ? 288 : 430, NR = LP ? 24 : 34, colX = c => (c + 0.5) / 4 * W, rowY = r => LP ? 46 + r * 94 : 80 + r * 140, LY = LP ? 36 : 58; $('#spts').textContent = PS.pts; $('#pskp').textContent = PS.pts || '';
  let svg = `<svg viewBox="0 0 ${W} ${HH}">`; for (const N of TREE) { if (!N.row) continue; const P = TREE.find(o => o.col === N.col && o.row === N.row - 1), st = nodeState(N), lit = st.parOk && st.lvlOk;
    svg += `<line x1="${colX(N.col)}" y1="${rowY(N.row - 1) + NR}" x2="${colX(N.col)}" y2="${rowY(N.row) - NR}" stroke="${lit ? '#d6ae6c' : '#3a2c1c'}" stroke-width="${lit ? 3 : 2}" ${lit ? 'style="filter:drop-shadow(0 0 4px rgba(255,190,110,.7))"' : ''}/>`; }
  for (const [r, L] of [[1, 3], [2, 6]]) svg += `<text x="8" y="${rowY(r) - LY}" fill="${PS.level >= L ? '#a8916a' : UI2 ? '#b0966a' : '#5c4a33'}" font-family="Cinzel, Nanum Myeongjo, serif" font-size="${UI2 ? 12 : 10}" letter-spacing="${UI2 ? 1 : 2}"${UI2 ? ' font-weight="700" stroke="#14120e" stroke-width="5" paint-order="stroke"' : ''}>레벨 ${L} 필요</text><line x1="8" y1="${rowY(r) - LY + 8}" x2="${W - 8}" y2="${rowY(r) - LY + 8}" stroke="rgba(160,120,70,.16)"/>`;
  svg += '</svg>'; tree.innerHTML = svg + TREE_COLS.map((n, c) => `<div class="lbl" style="position:absolute;top:2px;left:${colX(c)}px;transform:translateX(-50%);color:#cdb68a">${n}</div>`).join('');
  for (const N of TREE) { const st = nodeState(N), icon = N.act ? SK[N.act].icon : N.icon; const d = mkEl('div', `node${N.act ? '' : ' pas'}${selNode === N.id ? ' sel' : ''}${!st.lvlOk || !st.parOk ? ' lock' : ''}${st.can ? ' can' : ''}`, `<div class="nf" style="background-image:url(${treeIcon(icon)})"></div><div class="rk">${st.r}/${N.max}</div><i class="pl"></i>`);
    d.style.left = colX(N.col) + 'px'; d.style.top = rowY(N.row) + 'px'; d.onclick = e => { if (e.target.classList.contains('pl')) { learn(N.id); } selNode = N.id; renderSkills(); }; tree.appendChild(d); }
  const N = TREE.find(n => n.id === selNode), st = nodeState(N), r = st.r; let h;
  if (N.act) { const S = SK[N.act]; h = `<h3>${S.n}</h3><div class="ty">${S.type} 스킬 · 랭크 ${r}/${N.max}</div><p>${S.d()}</p>${S.dmg ? `<p style="font-size:15px;color:#cdb68a">${S.dmg()}</p>` : ''}`;
    if (N.act !== 'atk') h += `<div class="kv"><span>마나 소모</span><span>${skillCost(N.act)}</span></div><div class="kv"><span>재사용 대기시간</span><span>${skillCD(N.act).toFixed(1)}초</span></div>`;
    if (r < N.max) h += `<div class="kv"><span>다음 랭크</span><span class="nx">피해 +${N.act === 'atk' ? 12 : 15}%${N.act !== 'atk' ? ', 마나 소모 −2' : ''}</span></div>`; }
  else h = `<h3>${N.n}</h3><div class="ty">패시브 · 랭크 ${r}/${N.max}</div><p>${r ? N.d(r) : '아직 배우지 않았습니다.'}</p>${r < N.max ? `<div class="kv"><span>다음 랭크</span><span class="nx">${N.nx(r)}</span></div>` : ''}`;
  if (!st.lvlOk) h += `<p style="color:#ff8a6a;font-size:15px">캐릭터 레벨 ${ROW_LVL[N.row]} 필요.</p>`; else if (!st.parOk) h += `<p style="color:#ff8a6a;font-size:15px">위의 스킬을 먼저 배워야 합니다.</p>`;
  h += `<div style="display:flex;flex-direction:column;gap:8px;margin-top:14px"><button class="btn" id="slearn" ${st.can ? '' : 'disabled'}>${r >= N.max ? '마스터' : '배우기 — 1포인트'}</button><button class="btn sm" id="sreset" style="align-self:center">포인트 초기화</button></div>`;
  $('#sdet').innerHTML = h; $('#slearn').onclick = () => { learn(N.id); renderSkills(); };
  $('#sreset').onclick = () => confirmBox('스킬 초기화', '사용한 스킬 포인트를 모두 돌려받을까요? 언제든 다시 배울 수 있습니다.', () => { respec(); renderSkills(); }, '초기화'); }

// ---------------- quest log
let selQuest = 'q1';
function renderQuestLog() { const vis = QUESTS.filter(Q => qState(Q.id).st !== 'locked'); if (!(selQuest === 'vow' && vowOpen()) && !vis.find(q => q.id === selQuest)) selQuest = vis[0].id;
  $('#qlist').innerHTML = vis.map(Q => { const s = qState(Q.id); return `<div class="qi${Q.id === selQuest ? ' on' : ''}${s.st === 'done' ? ' done' : ''}" data-q="${Q.id}">${Q.n}<small>${s.st === 'done' ? '완료' : '진행 중'}</small></div>`; }).join('');
  if (vowOpen()) { const v = vowS(); $('#qlist').insertAdjacentHTML('beforeend', `<div class="qi${selQuest === 'vow' ? ' on' : ''}" data-q="vow">돌의 맹세<small>${v.id ? `${VOWS[v.id].n} ${v.p}/${v.need}` : `지킨 맹세 ${v.n}`}</small></div>`); }
  $$('#qlist .qi').forEach(e => e.onclick = () => { selQuest = e.dataset.q; renderQuestLog(); });
  if (selQuest === 'vow') { vowPage(); return; }
  const Q = QUESTS.find(q => q.id === selQuest), s = qState(Q.id);
  $('#qdet').innerHTML = `<div class="lbl">${s.st === 'done' ? '완료' : '목표'}</div><h3>${Q.n}</h3><p>${Q.d}</p>${Q.led ? '<div class="led">' : ''}` + Q.obj.map((o, i) => `<div class="qo${s.p[i] >= o.need ? ' done' : ''}">${o.t}${o.need > 1 ? `<span class="num">${s.p[i]}/${o.need}</span>` : ''}</div>`).join('') + (Q.led ? '</div>' : '')
    + `<div class="rule" style="margin:16px 0 10px"></div><div class="lbl">보상</div><p class="rw" style="font-family:var(--ft);font-size:13px">경험치 ${fmt(Q.rw.xp)} &nbsp;·&nbsp; <span class="coin"></span>${fmt(Q.rw.gold)} 골드${Q.rw.item ? ` &nbsp;·&nbsp; <span style="color:${RAR[Q.rw.item].c}">${RAR[Q.rw.item].n}${Q.rw.item < RAR.length - 1 ? ' 이상' : ''} 아이템</span>` : ''}</p>`; }

// ---------------- world map
const mapx = $('#mapc').getContext('2d');
// K132 (user 12-27 15:52 "the map is a crude code drawing"): the panel shows an inked chart of the valley. It was drawn over a straight-down picture of the real
// scene (_qa/k132/top.js), so every tomb, wall and gate pillar on it stands where it stands in the game: 20 px a metre, 0,0 in the middle. The marks are cut from one
// photograph-like sheet of cast coins. ?mapold = the drawing before.
const MAPPIC = PLAN && !Q.has('mapold'), mapA = { bg: null, mk: null, hot: [], at: null }; let mapLoad = null;
const mapGet = () => mapLoad || (mapLoad = MAPPIC ? Promise.all(['map_vale', 'map_marks'].map(n => { const i = new Image(); i.src = `assets/ui/${n}.webp`; return i.decode().then(() => i); })).then(([a, b]) => { mapA.bg = a; mapA.mk = b; if (openP.has('map')) drawMap(); }, () => { mapLoad = null; }) : Promise.resolve());
const MKS = { boss: [0, 0], elite: [128, 0], king: [256, 0], altar: [384, 0], chest: [128, 128] };
const MAPLG = [['me', '나'], ['foe', '망자'], ['elite', '정예'], ['boss', '우두머리'], ['king', '돌의 왕 (상점)'], ['altar', '납골당 제단'], ['chest', '떨어진 보물']];
function drawMapPic() { const x = mapx, W = 1600, H = 1000, S = 20, m = (wx, wz) => [W / 2 + wx * S, H / 2 + wz * S], K = Math.min(2.6, Math.max(1, 1000 / (x.canvas.clientWidth || 840))), hot = []; x.drawImage(mapA.bg, 0, 0);
  const coin = (k, wx, wz, d, t, c, sub) => { const [px, pz] = m(wx, wz), q = d * K, a = MKS[k]; x.save(); x.shadowColor = c || 'rgba(0,0,0,.9)'; x.shadowBlur = c ? 16 : 9; x.shadowOffsetY = c ? 0 : 3; if (c) x.drawImage(mapA.mk, a[0], a[1], 128, 128, px - q / 2, pz - q / 2, q, q); x.drawImage(mapA.mk, a[0], a[1], 128, 128, px - q / 2, pz - q / 2, q, q); x.restore(); hot.push([px, pz, q / 2 + 6, t, c || '#ecd9ae', sub]); };
  const text = (t, px, pz, sz, c = '#ecd9ae') => { x.font = `700 ${sz}px Cinzel, 'Nanum Myeongjo', serif`; x.textAlign = 'center'; x.lineJoin = 'round'; x.save(); x.shadowColor = '#0a0603'; x.shadowBlur = 10; x.lineWidth = sz * 0.2; x.strokeStyle = 'rgba(12,8,4,.86)'; x.strokeText(t, px, pz); x.restore(); x.fillStyle = c; x.fillText(t, px, pz); };
  x.save(); x.globalCompositeOperation = 'lighter'; for (const f of fires) { const [px, pz] = m(f.x, f.z), R = 46; x.fillStyle = icRG(x, px, pz, 0, R, [[0, 'rgba(255,176,84,.85)'], [0.16, 'rgba(214,104,30,.5)'], [1, 'rgba(120,40,6,0)']]); x.fillRect(px - R, pz - R, 2 * R, 2 * R); } x.restore();
  const PL = 21 * K, place = (t, wx, wz) => { const [px, pz] = m(wx, wz); text(t, px, pz, PL, '#cdb98d'); };
  if (K < 2) { place('수도원 폐허', 18.4, -14.6); place('무덤 행렬', 0, 12.6); place('어둠의 숲', -31, 2); place('어둠의 숲', 31, 4.5); } place('묘지 문', 0, 23.6);
  coin('altar', MON.x, MON.z, 50, '납골당 제단'); coin('king', NPC_POS.x, NPC_POS.z, 50, '돌의 왕', null, '물건을 사고파는 곳');
  for (const L of LOOT) if (L.kind === 'item') coin('chest', L.pos.x, L.pos.z, 26 + L.item.rar * 4, L.item.name, RAR[L.item.rar].c, RAR[L.item.rar].n);
  for (const e of enemies) if (e.alive && !e.boss && !e.elite && !e.mb) { const [px, pz] = m(e.pos.x, e.pos.z), R = 7.5 * K; x.beginPath(); x.arc(px, pz, R + 2.5, 0, 7); x.fillStyle = 'rgba(14,6,3,.85)'; x.fill(); x.beginPath(); x.arc(px, pz, R, 0, 7); x.fillStyle = icRG(x, px - R * 0.35, pz - R * 0.4, 0, R * 1.5, [[0, '#d0483a'], [0.45, '#94180f'], [1, '#3c0705']]); x.fill(); hot.push([px, pz, R + 4, ENAME[e.kind] || '망자', '#e08a78']); }
  for (const e of enemies) if (e.alive && e.elite && !e.boss && !e.mb) coin('elite', e.pos.x, e.pos.z, 34, e.disp || ENAME[e.kind], null, '정예');
  for (const e of enemies) if (e.alive && (e.boss || e.mb)) coin('boss', e.pos.x, e.pos.z, 58, e.mb ? e.mb.n : '잊혀진 기사', null, '우두머리');
  { const [px, pz] = m(player.pos.x, player.pos.z), h = 50 * K; x.save(); x.translate(px, pz); x.fillStyle = icRG(x, 0, 0, 0, h, [[0, 'rgba(255,226,160,.5)'], [1, 'rgba(255,200,110,0)']]); x.fillRect(-h, -h, 2 * h, 2 * h); x.rotate(-player.root.rotation.y + Math.PI); x.shadowColor = '#000'; x.shadowBlur = 8; x.drawImage(mapA.mk, 286, 130, 68, 80, -h * 0.425, -h * 0.55, h * 0.85, h); x.restore(); hot.push([px, pz, h / 2, '나', '#ffe9b8']); }
  const lab = (t, wx, wz, d) => { const [px, pz] = m(wx, wz); text(t, px, pz - d * K * 0.5 - 9 * K, 24 * K); }; lab('납골당 제단', MON.x, MON.z, 50); lab('돌의 왕', NPC_POS.x, NPC_POS.z, 50);
  if (K < 2) { x.save(); x.shadowColor = '#000'; x.shadowBlur = 12; x.drawImage(mapA.mk, 512, 0, 256, 256, W - 214, 28, 180, 180); x.restore(); text('북', W - 124, 26, 22); }
  mapA.hot = hot; if (mapA.at) { let b = null, bd = 1e9; for (const h of hot) { const d = Math.hypot(h[0] - mapA.at[0], h[1] - mapA.at[1]); if (d < h[2] * 1.2 && d < bd) { bd = d; b = h; } }
    if (b) { const sz = 24 * K, y = Math.max(sz * 2.6, b[1] - b[2] - 14); x.font = `700 ${sz}px Cinzel, 'Nanum Myeongjo', serif`; const w = Math.max(x.measureText(b[3]).width, 90 * K) + 34 * K, h = (b[5] ? 2.5 : 1.6) * sz, X = Math.min(W - w - 8, Math.max(8, b[0] - w / 2)); x.fillStyle = 'rgba(10,7,5,.94)'; x.fillRect(X, y - h, w, h); x.strokeStyle = '#7d6238'; x.lineWidth = 2; x.strokeRect(X, y - h, w, h);
      x.textAlign = 'center'; x.fillStyle = b[4]; x.fillText(b[3], X + w / 2, y - h + sz * 1.12); if (b[5]) { x.font = `400 ${sz * 0.78}px 'Nanum Myeongjo', serif`; x.fillStyle = '#b7a681'; x.fillText(b[5], X + w / 2, y - h + sz * 2.08); } } }
  let g = document.getElementById('maplg'); if (!g) { g = document.createElement('div'); g.id = 'maplg'; g.className = 'pic'; x.canvas.after(g); g.innerHTML = MAPLG.map(([k, t]) => `<span><i class="${k}"${MKS[k] ? ` style="background-position:${-MKS[k][0] * 22 / 128}px ${-MKS[k][1] * 22 / 128}px"` : ''}></i>${t}</span>`).join('') + '<b></b>'; fitPanel(PNL.map); }
  const n = enemies.filter(e => e.alive).length + Math.max(0, waveLeft), t = wave ? `웨이브 ${wave} · 남은 적 ${n}` : ''; const b = g.querySelector('b'); if (b.textContent !== t) b.textContent = t; }
if (MAPPIC) { const c = $('#mapc'), at = e => { const r = c.getBoundingClientRect(); mapA.at = [(e.clientX - r.left) * 1600 / r.width, (e.clientY - r.top) * 1000 / r.height]; if (mapA.bg) drawMap(); }; c.addEventListener('pointermove', at); c.addEventListener('pointerdown', at); c.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { mapA.at = null; if (mapA.bg) drawMap(); } }); setTimeout(mapGet, 9000); }
function drawMap() { if (MAPPIC) { if (mapA.bg) drawMapPic(); else { mapx.fillStyle = '#17110a'; mapx.fillRect(0, 0, 1600, 1000); mapGet(); } return; }
  const MK = LPNEW || UI2 && !IS_TOUCH ? Math.max(1, 11.5 / (22 * (mapx.canvas.clientWidth || 840) / 1600)) : 1; const x = mapx, W = 1600, H2 = 1000, S = 22.5, cx = W / 2, cz = H2 / 2; const m = (wx, wz) => [cx + wx * S, cz + wz * S];
  x.fillStyle = '#1d160e'; x.fillRect(0, 0, W, H2); x.save(); x.globalAlpha = 0.07; x.globalCompositeOperation = 'overlay'; for (let i = 0; i < W; i += 128) for (let j = 0; j < H2; j += 128) x.drawImage(icNoise, i, j); x.restore();
  x.fillStyle = icRG(x, cx, cz, 50, 760, [[0, 'rgba(150,115,70,.28)'], [1, 'rgba(0,0,0,.5)']]); x.fillRect(0, 0, W, H2);
  for (const t of trees) { const [tx, tz] = m(t.x, t.z); if (tx < -30 || tx > W + 30 || tz < -30 || tz > H2 + 30) continue; x.beginPath(); x.arc(tx, tz, 10 + t.s * 10, 0, 7); x.fillStyle = 'rgba(16,20,14,.85)'; x.fill(); x.beginPath(); x.arc(tx - 3, tz - 3, 5 + t.s * 5, 0, 7); x.fillStyle = 'rgba(40,46,30,.6)'; x.fill(); }
  const [ax, az] = m(0, 0); x.beginPath(); x.arc(ax, az, ARENA * S, 0, 7); x.fillStyle = icRG(x, ax, az, 20, ARENA * S, [[0, 'rgba(110,88,58,.55)'], [1, 'rgba(60,46,30,.5)']]); x.fill(); x.setLineDash([10, 8]); x.strokeStyle = 'rgba(214,174,108,.55)'; x.lineWidth = 2; x.stroke(); x.setLineDash([]);
  for (const [gx, gz] of graveSpots) { const [px, pz] = m(gx, gz); x.fillStyle = 'rgba(20,14,8,.7)'; x.fillRect(px - 4, pz - 6, 9, 15); x.fillStyle = '#9a8c70'; x.fillRect(px - 5, pz - 8, 9, 14); x.fillRect(px - 8, pz - 4, 15, 4); }
  for (const s of solids) { if (s.r < 0.8) continue; const [px, pz] = m(s.x, s.z); x.beginPath(); x.arc(px, pz, Math.max(5, s.r * S * 0.7), 0, 7); x.fillStyle = 'rgba(64,56,44,.85)'; x.fill(); x.strokeStyle = 'rgba(150,130,100,.5)'; x.lineWidth = 1.5; x.stroke(); }
  for (const f of fires) { const [fx, fz] = m(f.x, f.z); x.fillStyle = icRG(x, fx, fz, 0, 26, [[0, 'rgba(255,180,80,.95)'], [1, 'rgba(255,100,20,0)']]); x.fillRect(fx - 26, fz - 26, 52, 52); }
  const label = (t, wx, wz, dy = -30, sz = 26) => { const [px, pz] = m(wx, wz); if (MK > 1) { sz = Math.max(sz, 22 * MK); if (dy < 0) dy -= sz * 0.12; } x.font = `700 ${sz}px Cinzel, 'Nanum Myeongjo', serif`; x.textAlign = 'center'; x.lineWidth = 5; x.strokeStyle = 'rgba(0,0,0,.85)'; x.strokeText(t, px, pz + dy); x.fillStyle = '#e9cf98'; x.fillText(t, px, pz + dy); };
  { const [px, pz] = m(MON.x, MON.z); x.save(); x.translate(px, pz); x.rotate(Math.PI / 4); x.fillStyle = '#e0b766'; x.fillRect(-10, -10, 20, 20); x.strokeStyle = '#000'; x.lineWidth = 3; x.strokeRect(-10, -10, 20, 20); x.restore(); }
  { const [px, pz] = m(NPC_POS.x, NPC_POS.z); x.beginPath(); x.arc(px, pz, 16, 0, 7); x.strokeStyle = '#8fb0ff'; x.lineWidth = 3; x.stroke(); x.beginPath(); x.arc(px, pz, 7, 0, 7); x.fillStyle = '#cfe0ff'; x.fill(); }
  label('납골당 제단', MON.x, MON.z, -34); label('돌의 왕', NPC_POS.x, NPC_POS.z, -34); label('수도원 폐허', 15, -10, -44, 22); label(PLAN ? '묘지 문' : '옛 성문', 0, ARCHZ, PLAN ? -30 : 44, 22); label('무덤 행렬', 0, 11.5, 0, 22); label('어둠의 숲', -27, -17, 0, 22); label('어둠의 숲', 27, 16, 0, 22);
  for (const L of LOOT) { if (L.kind !== 'item') continue; const [lx, lz] = m(L.pos.x, L.pos.z); x.save(); x.translate(lx, lz); x.rotate(Math.PI / 4); x.fillStyle = RAR[L.item.rar].c; x.fillRect(-6, -6, 12, 12); x.strokeStyle = '#000'; x.lineWidth = 2; x.strokeRect(-6, -6, 12, 12); x.restore(); }
  for (const e of enemies) { if (!e.alive) continue; const [ex, ez] = m(e.pos.x, e.pos.z); x.beginPath(); x.arc(ex, ez, e.boss ? 16 : e.elite ? 9 : 6, 0, 7); x.fillStyle = e.kind === 'apostate' ? '#d9c7a4' : '#c0281a'; x.fill(); if (e.elite || e.boss) { x.strokeStyle = '#ffd060'; x.lineWidth = 3; x.stroke(); } }
  { const [px, pz] = m(player.pos.x, player.pos.z); x.save(); x.translate(px, pz); x.rotate(-player.root.rotation.y + Math.PI); x.beginPath(); x.moveTo(0, -20); x.lineTo(13, 14); x.lineTo(0, 7); x.lineTo(-13, 14); x.closePath(); x.fillStyle = '#fff3d6'; x.shadowColor = '#ffc060'; x.shadowBlur = 18; x.fill(); x.restore(); }
  x.save(); x.translate(W - 110, 110); x.drawImage(icCanvas(SKILL_ICON['m-map']), -80, -80, 160, 160); x.restore();
  const LK = MK > 1 ? MK * 1.08 : 1, LH = 34 * LK, LW = 290 * (MK > 1 ? LK * 0.72 : 1); x.font = `700 ${20 * LK}px Cinzel, 'Nanum Myeongjo', serif`; x.textAlign = 'left'; const lg = [['#fff3d6', '나'], ['#c0281a', '망자'], ['#d9c7a4', '배교자'], ['#e0b766', '제단'], ['#8fb0ff', '돌의 왕'], ['#ffaa50', '화로'], ['#f4d35e', '떨어진 보물']];
  // on a phone held upright the key would cover a third of the map: it stands under it instead
  const LGU = LPNEW && MK > 1.9; let lgd = document.getElementById('maplg'); if (LGU && !lgd) { lgd = document.createElement('div'); lgd.id = 'maplg'; x.canvas.after(lgd); lgd.innerHTML = lg.map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join(''); } if (lgd) lgd.style.display = LGU ? '' : 'none';
  if (!LGU) {
  x.fillStyle = 'rgba(8,6,4,.8)'; x.fillRect(24, H2 - 24 - lg.length * LH - 18, LW, lg.length * LH + 18); x.strokeStyle = 'rgba(160,120,70,.5)'; x.strokeRect(24, H2 - 24 - lg.length * LH - 18, LW, lg.length * LH + 18); lg.forEach(([c, t], i) => { const y = H2 - 24 - (lg.length - i) * LH + 8 * LK; x.beginPath(); x.arc(24 + 26 * LK, y, 9 * LK, 0, 7); x.fillStyle = c; x.fill(); x.fillStyle = '#d8c49a'; x.fillText(t.toUpperCase(), 24 + 48 * LK, y + 7 * LK); }); }
  x.fillStyle = icRG(x, W / 2, H2 / 2, H2 * 0.45, W * 0.62, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.7)']]); x.fillRect(0, 0, W, H2); }
let mapTimer = 0; setInterval(() => { if (openP.has('map')) drawMap(); }, 250);

// ---------------- settings
const SET_ROWS = [['master', '전체 음량', 'range', 0, 1], ['sfx', '효과음 음량', 'range', 0, 1], ['amb', '환경음 음량', 'range', 0, 1], ['shake', '화면 흔들림', 'range', 0, 1.5], ['uiScale', '인터페이스 크기', 'range', 0.75, 1.3],
  ['nums', '피해 숫자 표시', 'tog'], ['foebar', '적 체력 바', 'pick', [['off', '끔'], ['elite', '정예만'], ['all', '모두']]], ['fps', '프레임 표시 (FPS)', 'tog'], ['nearcam', '근접 카메라 (V)', 'tog'], ['rumble', '게임패드 진동', 'tog'], ['maxres', '최대 해상도', 'tog'], ['quality', '그래픽 품질', 'seg'], ['music', '음악 음량', 'range', 0, 1]];   // music last: rows before it keep their place
// Settings in side tabs (UI style A step 3, 12-12 22:40): every row is still built in the same order (probes and saved settings unchanged); the tab only
// shows its own rows. Sound / screen / combat display / accessibility.
const SET_TABS = [['snd', '소리'], ['gfx', '화면'], ['cmb', '전투 표시'], ['acc', '접근성']], SET_GRP = { master: 'snd', sfx: 'snd', amb: 'snd', music: 'snd', quality: 'gfx', maxres: 'gfx', fps: 'gfx', nums: 'cmb', foebar: 'cmb', nearcam: 'cmb', rumble: 'acc', shake: 'acc', uiScale: 'acc' }; let setTab = 'snd';
function renderSettings() { const b = $('#setb'); b.innerHTML = ''; $('.mb.view').classList.toggle('act', !!SETTINGS.nearcam);
  const nav = mkEl('div', 'stabs', SET_TABS.map(([g, n]) => `<button class="st${g === setTab ? ' on' : ''}" data-g="${g}">${n}</button>`).join('')); b.append(nav); const rows = mkEl('div', 'srows'); rows.dataset.g = setTab; b.append(rows);
  nav.onclick = e => { const t = e.target.closest('.st'); if (!t || t.dataset.g === setTab) return; setTab = t.dataset.g; rows.dataset.g = setTab; nav.querySelectorAll('.st').forEach(x => x.classList.toggle('on', x === t)); uiSnd.click(); };
  for (const [k, n, t, mn, mx] of SET_ROWS) { const r = mkEl('div', 'row', `<span>${n}</span>`); r.dataset.g = SET_GRP[k];
    if (t === 'range') { const i = mkEl('input'); i.type = 'range'; i.min = mn; i.max = mx; i.step = 0.01; i.value = SETTINGS[k]; const pct = () => i.style.setProperty('--v', ((i.value - mn) / (mx - mn) * 100) + '%'); pct(); const v = mkEl('span', 'num', ''); v.style.cssText = 'width:44px;text-align:right;font-size:12px;color:#e9cf98';
      const show = () => v.textContent = Math.round(i.value * 100) + '%'; show(); i.oninput = () => { SETTINGS[k] = +i.value; pct(); show(); applyAudio(); if (k === 'uiScale') uiResize(); saveSettings(); }; i.onchange = () => { if (k === 'sfx' || k === 'master') sfx.hit(false); };
      const w = mkEl('div'); w.style.cssText = 'display:flex;align-items:center;gap:10px'; w.append(i, v); r.append(w); }
    else if (t === 'tog') { const g = mkEl('div', 'tg' + (SETTINGS[k] ? ' on' : '')); g.onclick = () => { SETTINGS[k] = !SETTINGS[k]; g.classList.toggle('on', SETTINGS[k]); saveSettings(); uiSnd.click(); if (k === 'maxres') applyRes(); }; r.append(g); }
    else if (t === 'pick') { const s = mkEl('div', 'seg', mn.map(([v, l]) => `<span data-v="${v}"${SETTINGS[k] === v ? ' class="on"' : ''}>${l}</span>`).join('')); s.onclick = e => { const v = e.target.dataset.v; if (!v) return; SETTINGS[k] = v; for (const o of ebPool.values()) o.el.remove(); ebPool.clear(); s.querySelectorAll('span').forEach(x => x.classList.toggle('on', x.dataset.v === v)); saveSettings(); uiSnd.click(); }; r.append(s); }
    else { const s = mkEl('div', 'seg', `<span data-q="low">낮음</span><span data-q="high">높음</span>`); s.querySelector(`[data-q="${HQ ? 'high' : 'low'}"]`).classList.add('on');
      s.onclick = e => { const q = e.target.dataset.q; if (!q || (q === 'high') === HQ) return; confirmBox('그래픽 품질', `그래픽 품질을 <b>${q === 'high' ? '높음' : '낮음'}</b>으로 바꿀까요? 게임을 다시 불러옵니다${started ? ' (진행 상황은 먼저 저장됩니다)' : ''}.`, () => { LS.set('ashenvale.q', q); if (started) save(); const u = new URL(location.href); u.searchParams.delete('low'); u.searchParams.delete('hq'); location.href = u.toString(); }, '다시 불러오기'); }; r.append(s); }
    rows.append(r); }
  const f = mkEl('div', 'sfoot', ''); f.style.cssText = 'display:flex;gap:10px;margin-top:14px'; const rs = mkEl('button', 'btn sm', '기본값으로'), del = mkEl('button', 'btn sm red', '저장 데이터 삭제');
  rs.onclick = () => { Object.assign(SETTINGS, SET_DEF); saveSettings(); applyAudio(); uiResize(); renderSettings(); };
  del.disabled = !readSave(); del.onclick = () => confirmBox('저장 삭제', '저장된 진행 상황을 삭제할까요? 되돌릴 수 없습니다.', () => { LS.del(SAVE_KEY); if (started) { window.__noSave = true; location.reload(); return; } renderSettings(); refreshTitle(); feed('저장 데이터를 삭제했습니다', '#a48e68'); }, '삭제');   /* erased while playing: back to the title, or the autosave would write it straight back */ f.append(rs, del); b.append(f); }

// ---------------- pause
$('#p-pause').addEventListener('click', e => { const b = e.target.closest('.btn'); if (!b) return; if (b.dataset.open) { closePanel('pause', true); openPanel(b.dataset.open, true); return; }
  const a = b.dataset.act; if (a === 'resume') closePanel('pause'); if (a === 'save') { const ok = save(); feed(ok ? '저장했습니다' : '이 브라우저에서는 저장할 수 없습니다', ok ? '#f0cf86' : '#ff8a6a'); if (ok) { b.textContent = '저장했습니다'; clearTimeout(b._t); b._t = setTimeout(() => b.textContent = '저장하기', 1600); } }   // the line in the corner lies behind this window: the plate says it too
  if (a === 'quit') confirmBox('타이틀로 나가기', '골짜기를 떠나 타이틀 화면으로 돌아갈까요? 진행 상황은 저장됩니다.', () => toTitle(), '나가기'); });

// ---------------- the Stone King: dialog + shop
const DLG = { hello: '“또 한 자루의 검이 골짜기에 왔군… 마지막 검이 쓰러진 뒤로 종이 세 번 울렸다. 이 무덤들에 아직 이름이 있던 시절, 나는 이곳의 왕이었다. 이제 나는 돌이다 — 그리고 돌은 기억한다.”',
  who: '“수도승들은 납골당을 지키라며 내 모습을 돌에 새겼다. 내가 죽자 그들은 내게 남은 것을 그 안에 봉인했지. 나는 이 원을 떠날 수 없다. 그저 지켜보고, 거래할 수 있을 뿐.”',
  what: '“납골당 아래에서 이단을 섬기던 자들을 불태우러 십자군이 왔다. 이단자들은 불타면서 그들을 저주했고, 십자군은 핏속에 저주를 품은 채 다시 일어났다. 그들의 지휘관은 아직도 맹세를 지키고 있다 — 누구에게 맹세했는지 잊었을 뿐. 종이 세 번째로 울리면 그가, 아니면 그와 함께 묻힌 다른 우두머리가 일어난다. 쓰러뜨려라. 그러면 골짜기도 잠시나마 잠들 수 있으리라.”',
  shop: '“망자에게 금은 아무 의미가 없다. 내게는 아직 의미가 있지만.”', bless: '“무릎을 꿇어라… 됐다. 한동안 돌의 힘이 네 팔에 깃들 것이다. 헛되이 쓰지 마라.”', poor: '“돈이 모자라는구나, 기사여.”', bye: '“그럼 가라. 망자는 끈기가 있다. 나는 그보다 더하지.”' };
let sayTimer = 0;
let DLG_LAST = '';
function say(t) { DLG_LAST = t; const el = $('#dsay'); clearInterval(sayTimer); const t0 = performance.now(); el.textContent = ''; sayTimer = setInterval(() => { const i = Math.ceil((performance.now() - t0) * 0.09); el.textContent = t.slice(0, i); if (i >= t.length) clearInterval(sayTimer); }, 16); snd('ui_page', 0.3, 0.9, 0.05); }
$('#dsay').addEventListener('pointerdown', () => { clearInterval(sayTimer); const o = DLG_LAST; if (o) $('#dsay').textContent = o; });
function dlgOptions() { const blessP = 60 + PS.level * 15; const opts = [['그대는 누구인가?', () => say(DLG.who)], ['이곳에 무슨 일이 있었나?', () => say(DLG.what)], ['거래를 하고 싶다.', () => openPanel('shop')],
    [`내 검에 축복을. (<span class="coin"></span>${blessP})`, () => { if (hasBuff('bless')) { say('“돌은 이미 네게 응답했다. 그 힘이 다하면 다시 오너라.”'); uiSnd.deny(); return; } if (PS.gold < blessP) { say(DLG.poor); uiSnd.deny(); return; } PS.gold -= blessP; addBuff('bless', 120); say(DLG.bless); uiSnd.legend(); feed('왕의 축복: 2분 동안 피해 +15%', '#f0cf86'); }], ...(vowOpen() ? [[vowS().id ? '내가 한 맹세 말인데.' : '맹세를 하겠다.', vowTalk]] : []), ['이만 가겠다.', () => { say(DLG.bye); setTimeout(() => closePanel('dlg'), 900); }]];
  dlgSet(opts); }
function dlgSet(opts) { $('#dopt').innerHTML = opts.map(([t], i) => `<div class="opt" data-i="${i}"><span class="keycap">${i + 1}</span>${t}</div>`).join(''); $$('#dopt .opt').forEach(o => o.onclick = () => opts[+o.dataset.i][1]()); DLGOPT = opts; }
let DLGOPT = [];
function talk() { if (!PS.talked) { PS.talked = true; questEvent('talk'); } openPanel('dlg'); say(DLG.hello); }
H.prompt.addEventListener('click', () => talk());
const WARES = () => [{ id: 'pot', n: '치유 물약', d: '체력을 회복합니다. 최대 9개까지 들 수 있습니다.', icon: potionIcon(), price: 35 + PS.level * 3 },
  { id: 'arms', n: '봉인된 성물함 — 무기', d: '마법 등급 이상의 무작위 무기.', icon: itemIcon({ base: 'weapon', v: 0, rar: 2 }), price: ECO_OLD ? 220 + PS.level * 30 : 400 + PS.level * 60, base: 'weapon' },
  { id: 'armor', n: '봉인된 성물함 — 방어구', d: '마법 등급 이상의 무작위 방어구.', icon: itemIcon({ base: 'chest', v: 1, rar: 2 }), price: ECO_OLD ? 180 + PS.level * 25 : 320 + PS.level * 50, base: () => pick(['helm', 'chest', 'gloves', 'boots']) },
  { id: 'jewel', n: '봉인된 성물함 — 장신구', d: '마법 등급 이상의 무작위 반지 또는 목걸이.', icon: itemIcon({ base: 'ring', v: 0, rar: 2 }), price: ECO_OLD ? 260 + PS.level * 30 : 450 + PS.level * 60, base: () => pick(['ring', 'amulet']) }];
function buy(w, row) { if (PS.gold < w.price) { uiSnd.deny(); say(DLG.poor); row.classList.remove('shake'); void row.offsetWidth; row.classList.add('shake'); return; }
  if (w.id === 'pot') { if (PS.potions >= 9) { feed('물약을 더 들 수 없습니다', '#ff8a6a'); uiSnd.deny(); return; } PS.gold -= w.price; PS.potions++; uiSnd.gold(); feed('치유 물약 구매', '#ff8a6a'); }
  else { if (!INV.includes(null)) { feed('가방이 가득 찼습니다', '#ff5b4d'); uiSnd.deny(); return; } PS.gold -= w.price; const r = RS(); const rar = r < 0.08 ? 3 : r < 0.4 ? 2 : 1; const it = rollItem(PS.level + Math.max(1, Math.ceil(wave / 2)) + 1, 0, typeof w.base === 'function' ? w.base() : w.base, rar); if (it.rar < rar) it.rar = rar; addToInv(it); uiSnd.gold(); if (it.rar === 3) uiSnd.legend(); feed('성물함이 열렸다: ' + it.name, RAR[it.rar].c); }
  renderShop(); save(); }
// 12-24: one stray click sold a magic item for good. What was sold can be bought back for the same gold until the hero leaves for the title (the last eight things).
const SOLD = []; const soldPut = it => { if (!UI2) return; SOLD.unshift({ it, g: sellValue(it) }); if (SOLD.length > 24) SOLD.pop(); };
function buyBack(k) { const o = SOLD[k]; if (!o) return; if (PS.gold < o.g) { uiSnd.deny(); feed('골드가 모자랍니다', '#ff8a6a'); return; } if (!INV.includes(null)) { uiSnd.deny(); feed('가방이 가득 찼습니다', '#ff5b4d'); return; }
  SOLD.splice(k, 1); PS.gold -= o.g; addToInv(o.it); o.it.isNew = false; uiSnd.gold(); hideTip(); feed(`되삼: ${o.it.name} (골드 −${fmt(o.g)})`, '#f0d38b'); renderShop(); save(); }
function renderBack(W) { if (!UI2) return; const d = mkEl('div', 'bb', `<div class="lbl">되사기 — 판 값 그대로</div><div class="g2">${SOLD.length ? '' : '<span class="no">방금 판 물건이 여기에 놓입니다.</span>'}</div>`), g = d.lastChild;
  SOLD.forEach((o, k) => { const c = mkEl('div', 'cell', '<div class="it"></div>'); setCell(c, o.it); c.onclick = () => buyBack(k); c.onpointerover = () => { if (!IS_TOUCH) showItemTip(o.it, c, { compare: true, buy: true, price: o.g, hint: '클릭: 되사기' }); }; c.onpointerout = () => { if (!IS_TOUCH) hideTip(); }; g.appendChild(c); }); W.appendChild(d); }
function sellAt(i) { const it = INV[i]; if (!it || lockSay(it)) return; const go = () => { INV[i] = null; PS.gold += sellValue(it); soldPut(it); uiSnd.gold(); feed(`판매: ${it.name} (골드 ${fmt(sellValue(it))})`, '#f0d38b'); hideTip(); renderShop(); save(); };
  if (it.rar >= 2) confirmBox('아이템 판매', `<b style="color:${RAR[it.rar].c}">${it.name}</b> 아이템을 <span class="coin"></span>${fmt(sellValue(it))} 골드에 판매할까요?`, go, '판매'); else go(); }
const sgrid = $('#sgrid'); const scells = []; for (let i = 0; i < INV_N; i++) { const c = mkEl('div', 'cell', '<div class="it"></div>'); c.dataset.i = i; sgrid.appendChild(c); scells.push(c); }
sgrid.addEventListener('click', e => { const c = e.target.closest('.cell'); if (!c) return; if (IS_TOUCH) { if (INV[+c.dataset.i]) openSheet(c, true); } else if (e.shiftKey) toggleLock(INV[+c.dataset.i]); else sellAt(+c.dataset.i); });   // phones: the card first, then its sell button
sgrid.addEventListener('pointerover', e => { if (IS_TOUCH) return; const c = e.target.closest('.cell'); if (c && INV[+c.dataset.i]) showItemTip(INV[+c.dataset.i], c, { compare: true, hint: '클릭: 판매 · Shift+클릭: 잠금' }); });
sgrid.addEventListener('pointerout', () => { if (!IS_TOUCH) hideTip(); });
// what a heap sale takes: the chosen grades, without what keepIt holds back. The button says how many and for how much before it is pressed
const heap = () => { const L = []; let kept = 0; INV.forEach((it, i) => { if (!it || !(SETTINGS.sellR || [1])[it.rar]) return; if (keepIt(it)) kept++; else L.push(i); }); return { L, kept, g: L.reduce((a, i) => a + sellValue(INV[i]), 0) }; };
$('#sjunk').onclick = () => { const { L, g } = heap(); if (!L.length) { uiSnd.deny(); feed('고른 등급에 팔 아이템이 없습니다', '#a48e68'); return; } for (const i of L) { soldPut(INV[i]); INV[i] = null; } PS.gold += g; uiSnd.gold(); feed(`아이템 ${L.length}개 판매 (골드 ${fmt(g)})`, '#f0d38b'); hideTip(); renderShop(); save(); };
$('#sgr').onclick = e => { const v = e.target.dataset.v; if (v === undefined) return; const R = [...(SETTINGS.sellR || [1, 0, 0])]; R[v] = R[v] ? 0 : 1; SETTINGS.sellR = R; saveSettings(); uiSnd.click(); renderShop(); };
$('#iauto').onclick = e => { const v = e.target.dataset.v; if (v === undefined) return; SETTINGS.autoSell = +v; saveSettings(); uiSnd.click(); renderAuto(); };
function renderAuto() { $$('#iauto span').forEach(s => s.classList.toggle('on', +s.dataset.v === (SETTINGS.autoSell || 0))); }
function renderHeap() { const { L, kept, g } = heap(); $$('#sgr span').forEach(s => s.classList.toggle('on', !!(SETTINGS.sellR || [1])[+s.dataset.v])); $('#sjunk').innerHTML = L.length ? `${L.length}개 팔기 <span class="coin"></span>${fmt(g)}` : '팔 것 없음'; $('#sjunk').disabled = !L.length; $('#skeep').textContent = kept ? `남겨 두는 것 ${kept}개: 잠금, 입은 세트의 짝, 지금보다 좋은 장비` : ''; }
function renderShop() { renderHeap(); $('#sgold').textContent = fmt(PS.gold); INV.forEach((it, i) => setCell(scells[i], it)); const W = $('#wares'); W.innerHTML = '';
  for (const w of WARES()) { const row = mkEl('div', 'ware' + (PS.gold < w.price ? ' poor' : ''), `<div class="cell"><div class="it" style="background-image:url(${w.icon})"></div></div><div><b>${w.n}</b><i>${w.d}</i></div><div class="pr"><span class="coin"></span>${fmt(w.price)}</div>`); row.onclick = () => buy(w, row); W.appendChild(row); } renderBack(W); }

// ---------------- death
$('#drev').onclick = () => revive(); $('#dquit').onclick = () => toTitle();
// Back to the title in place (user 12-11: declining to continue after a death loaded the whole game again). The game is saved, the field is cleared
// (enemies, orbs, loot), the hero stands up where the title shows him, and the title's Continue / New Vigil start from the save as on a fresh load.
let bootPos = null, bootRy = 0;
function toTitle() { save(); SOLD.length = 0; try { sessionStorage.removeItem('av_play'); } catch (er) { } for (const n of [...openP]) closePanel(n, true); const Pl = player;
  for (const e of [...enemies]) e.remove(); enemies.length = 0; for (const b of orbs) scene.remove(b.o); orbs.length = 0; clearBile(); boss = null; mid = null; midPend = 0; bossEl.style.display = 'none';
  for (const L of [...LOOT]) removeLoot(L); walkTo = null; BUFFS.length = 0; uiDirty.buffs = true;
  Pl.hp = Pl.maxHp; Pl.mana = ST.maxMana; dieEnd(Pl); Pl.set('idle'); Pl.play('Unsheathed Idle', true, 0.3); Pl.iframe = 0; if (bootPos) { Pl.pos.copy(bootPos); Pl.root.rotation.y = bootRy; } deadT = -1;
  wave = 0; waveLeft = 0; waveTimer = 1.5; banner('', 0.01); started = false; titleOn = true; document.body.classList.add('title'); refreshTitle();
  const T = $('#title'); T.classList.remove('out'); T.classList.add('on'); uiDirty.all = true; }

// ---------------- render table
const RENDER = { inv: renderInv, char: renderChar, skill: renderSkills, quest: renderQuestLog, map: drawMap, set: renderSettings, dlg: dlgOptions, shop: renderShop, pause: newDot };

// ---------------- keyboard
// 12-24: the menus answer the keyboard. Arrow keys move over the buttons of the top panel (or the title), Enter presses the lit one; after a fall Enter stands him up.
function menuBtns() { const top = [...openP].pop(); const R = top ? PNL[top] : titleOn && !GAL.on ? $('#title') : null; return R ? [...R.querySelectorAll('.btn')].filter(b => !b.disabled && b.offsetWidth > 0) : []; }
let deadAt = 0;
function menuKeys(e, k) { if (!UI2 || IS_TOUCH || e.target.matches?.('input')) return false; const dead = openP.has('dead'), d = { arrowdown: 1, arrowright: 1, arrowup: -1, arrowleft: -1 }[k];
  if (d) { const B = menuBtns(); if (!B.length) return false; const i = B.indexOf(document.activeElement);
    if (i >= 0 && openP.has('pause') && [...openP].pop() === 'pause') { const c = e => { const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }, [x, y] = c(B[i]), v = k === 'arrowup' || k === 'arrowdown'; let g = null, m = 1e9; for (const o of B) { const [a, f] = c(o), l = (v ? f - y : a - x) * d, s = Math.abs(v ? a - x : f - y); if (l > 8 && l + s * 2 < m) { m = l + s * 2; g = o; } } if (g) g.focus(); uiSnd.hover(); e.preventDefault(); return true; }   // pictures in rows: the arrows go where they point
    B[i < 0 ? (d > 0 ? 0 : B.length - 1) : (i + d + B.length) % B.length].focus(); uiSnd.hover(); e.preventDefault(); return true; }
  if (dead && k === 'enter' && !e.repeat && performance.now() - deadAt > 500) { if (document.activeElement !== $('#dquit')) { e.preventDefault(); revive(); } return true; }
  return false; }
addEventListener('keydown', e => { const k = keyOf(e); if (!AUTO && menuKeys(e, k)) return; if (titleOn) { if (k === 'escape') { const top = [...openP].pop(); if (top) closePanel(top); } return; } if (!started || AUTO) return;
  if (openP.has('dead')) return;
  if (openP.has('dlg') && /^[1-6]$/.test(k)) { DLGOPT[+k - 1]?.[1](); return; }
  if (openP.has('conf') && k === 'enter') { if (document.activeElement !== $('#cfn') && document.activeElement !== $('#cfy')) $('#cfy').click(); return; }
  if (k === 'escape') { if (drag) { drag.c.classList.remove('ghost'); for (const s of SLOTS) eqCells[s].classList.remove('ok', 'no'); drag = null; dragEl.style.display = 'none'; return; } const top = [...openP].pop(); if (top) closePanel(top); else openPanel('pause'); return; }
  if (k === 'v') { toggleView(); return; }   // close view / high view
  if (openP.has('conf')) return;   // nothing opens underneath a question that is waiting for an answer
  if (k === 'tab') { e.preventDefault(); togglePanel('map'); return; }
  const P = { i: 'inv', b: 'inv', c: 'char', k: 'skill', l: 'quest', m: 'map' }[k]; if (P) { togglePanel(P); return; }
  if (openP.size) return;
  if (k === '1') drinkPotion(); if (k === 'f' && player.pos.distanceTo(NPC_POS) < 3.6) talk(); });
H.pot.addEventListener('pointerdown', e => { e.preventDefault(); H.pot.classList.add('down'); drinkPotion(); });
for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) H.pot.addEventListener(ev, () => H.pot.classList.remove('down'));

// ---------------- title + boot
if (Q.has('menuold')) document.body.classList.add('mold');
function refreshTitle() { const d = readSave(); $('#tcont').disabled = !d; $('#tcinfo').textContent = d ? `레벨 ${d.PS.level} · 웨이브 ${d.wave}` : ''; }
// ?try=flail (sword, mace, scythe, dual): a game of its own, saved apart, that starts with every weapon of that kind in the bag; in his hands is the plain greatsword, as in every game (user DM 12-27 06:52)
function tryWeapons() { const n = BASES.weapon.names.length, end = [5, 9, 12, 16, 20, 23, 26, 29, n].find(k => k > TRY_W) || n; let r = 0; for (let v = TRY_W; v < end; v++, r++) { const it = makeItem('weapon', Math.min(2, r), 5); it.v = v; it.name = BASES.weapon.names[v]; const i = INV.indexOf(null); if (i >= 0) INV[i] = it; } PS.gs1 = 1; recalc(); player.hp = player.maxHp; }
// a trial game saved before that: the greatsword goes into his hands once, what he held into the bag
function trySword() { if (TRY_W === undefined || PS.gs1) return; PS.gs1 = 1; if (!EQ.weapon || wcOf(EQ.weapon) === 'gs') return; const i = INV.indexOf(null); if (i < 0) return; const it = makeItem('weapon', 0, 0); it.name = '낡은 대검'; it.v = 0; it.power = 100; it.isNew = false; INV[i] = EQ.weapon; EQ.weapon = it; recalc(); uiDirty.all = true; }
function beginPlay(cont) { const d = cont && readSave(); if (d) { loadSave(d); trySword(); } else { newGame(); wave = 0; waveLeft = 0; waveTimer = 1.5; firstHold = Q.has('firstold') ? 0 : 25; if (TRY_W !== undefined) tryWeapons(); }
  sfxOn(); ambience(); musicOn(); applyAudio(); titleOn = false; document.body.classList.remove('title'); $('#title').classList.add('out'); setTimeout(() => $('#title').classList.remove('on'), 800);
  try { sessionStorage.setItem('av_play', '1'); } catch (er) { }
  camPos.copy(camera.position); camLook.copy(titleLook); camInit = true; if (FILMON) { kneelRise(); dirgeOff(); } started = true; introOn(); banner(d ? '파수가 다시 시작된다' : '망자들이 일어선다', 1.8); uiDirty.all = true; if (!d) setTimeout(() => feed('제단 서쪽의 돌의 왕과 대화하세요', '#f0cf86'), 2500); save(); }
$('#tcont').onclick = () => beginPlay(true);
const newVigil = () => filmPlay(() => beginPlay(false));   // 12-28 (K150): a new game opens with the film; it can be skipped
$('#tnew').onclick = () => { if (readSave()) confirmBox('새 게임', '새 게임을 시작할까요? 저장된 진행 상황을 덮어씁니다.', newVigil, '시작'); else newVigil(); };
$('#tfilm').onclick = () => filmPlay(() => { }); if (!FILMON) $('#tfilm').remove();
// ---------------- gallery (user DM 12-12 15:01: from the title, a view-only gallery to check our models: the hero in each helmet, armour, gloves, boots and
// weapon doing each move, and each monster doing each of its moves). The engine side is galTick (tpl.html); here the panel. The gear shown is a set of its own
// (GALS.g), put on with applyGearLook(set): the worn items (EQ) and the save are never touched, and the worn look comes back on leaving.
const GALS = { tab: 'hero', g: { helm: 0, chest: 0, gloves: 0, boots: 0, weapon: 0, rar: 1 }, mv: 'idle', mk: null, mc: -1 };
const GAL_ROWS = [...[['helm', '투구', 0], ['chest', '갑옷', -1], ['gloves', '장갑', -1], ['boots', '장화', -1]].map(r => [...r, SETS ? BASES[r[0]].names.length - 1 : BASES[r[0]].n0 - 1]), ['weapon', '무기', 0, BASES.weapon.names.length - 1], ['rar', '등급', 0, 3]];
const GAL_KINDS = Object.keys(ET).filter(k => TPL_H[ET[k].tpl || k] && !ET[k].only).concat(Object.keys(MB).filter(k => ET[MB[k].kind] && TPL_H[ET[MB[k].kind].tpl || MB[k].kind])), galKN = k => ENAME[k] || (MB[k] && MB[k].n) || k;   // 12-22 (audit D-004): the mid-bosses after the enemies
const galHere = k => { if (MB[k] && MB[k].god) return GODB.ok; if (SKINS[k]) return here(k); const n = MB[k] && !ET[k] ? MB[k].kind : k; return here(ET[n].tpl || n); }, lateSeen = () => { if (GALS.tab === 'mon') galRender(); };   // a foe whose file is still on its way cannot be chosen yet
const galName = (k, v) => k === 'rar' ? RAR[v].n : v < 0 ? '없음' : BASES[k].names[v];
const galEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function galGear() { const g = GALS.g, it = (base, v) => v < 0 ? null : { base, v, rar: g.rar }; applyGearLook({ helm: it('helm', g.helm), chest: it('chest', g.chest), gloves: it('gloves', g.gloves), boots: it('boots', g.boots), weapon: it('weapon', g.weapon) }); }
const galMoves = () => [['idle', '대기'], ['run', '달리기'], ...ATK.map((_, i) => ['a' + i, (i + 1) + '타']), ['dodge', SK.dodge.n], ['s1', SK.s1.n], ['s2', SK.s2.n], ['s3', SK.s3.n], ['hit', '피격'], ['stagger', '비틀거림'], ['death', '쓰러짐']];
// where the subject sits on screen: beside the panel (desktop, phone held sideways) or above it (phone held upright)
function galFrame() { const r = $('#gal').getBoundingClientRect(); if (r.width > innerWidth * 0.7) { GAL.sx = 0; GAL.sy = (innerHeight - r.top) / innerHeight / 2; } else { GAL.sx = r.right / innerWidth / 2; GAL.sy = 0; } }
function galRender() { const B = $('#gbody'); let h = ''; document.querySelectorAll('#gal [data-gt]').forEach(b => b.classList.toggle('on', b.dataset.gt === GALS.tab));
  if (GALS.tab === 'hero') { h += GAL_ROWS.map(([k, l]) => `<div class="g-row"><span class="g-l">${l}</span><button class="btn g-a" data-gs="${k}" data-d="-1" aria-label="${l} 이전">‹</button><span class="g-v"${k === 'rar' ? ` style="color:${RAR[GALS.g.rar].c}"` : ''}>${galName(k, GALS.g[k])}</span><button class="btn g-a" data-gs="${k}" data-d="1" aria-label="${l} 다음">›</button></div>`).join('');
    h += `<div class="g-h">동작 · ${WC_NAME[WPN.kind]}</div><div class="g-grid">` + galMoves().map(([m, l]) => `<button class="btn${GALS.mv === m ? ' on' : ''}" data-gm="${m}">${l}</button>`).join('') + '</div>'; }
  else { h += '<div class="g-grid">' + GAL_KINDS.map(k => `<button class="btn${GALS.mk === k ? ' on' : ''}" data-gk="${k}"${galHere(k) ? '' : ' disabled'}>${galEsc(galKN(k))}</button>`).join('') + '</div>';
    if (GALS.mk) h += `<div class="g-h">동작 · ${galEsc(galKN(GALS.mk))}</div><div class="g-grid">` + galClips().map((c, i) => `<button class="btn${GALS.mc === i ? ' on' : ''}" data-gc="${i}">${galEsc(c.label)}${c.once && !c.live ? ' · 클립' : ''}</button>`).join('') + '</div><div class="g-n">표시 없는 동작은 실제 전투와 같게 재생. ‘클립’은 원본 동작만 재생(전투 연출 없음).</div>'; }   // 12-21: which buttons show the motion of play (galMonPlay)
  B.innerHTML = h; $('#grot').textContent = GAL.auto ? '자동 회전 끄기' : '자동 회전 켜기'; }
function galEnter() { if (GAL.on) return; sfxOn(); uiSnd.open(); $('#title').classList.remove('on'); document.body.classList.add('gal'); galOpen(); Object.assign(GALS, { tab: 'hero', mv: 'idle', mk: null, mc: -1 }); galGear(); galHero('idle'); galRender(); galFrame(); }
function galExit() { if (!GAL.on) return; uiSnd.close(); galClose(); applyGearLook(); document.body.classList.remove('gal'); $('#title').classList.add('on'); }
$('#tgal').onclick = galEnter; $('#gx').onclick = galExit;
$('#grot').onclick = () => { GAL.auto = !GAL.auto; };
$('#gcam').onclick = () => { GAL.yaw = GAL.ry + 0.45; GAL.pitch = galPit0(); GAL.dist = galDist0(); };
$('#gal').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !GAL.on) return; const d = b.dataset; uiSnd.click();
  if (d.gt) { GALS.tab = d.gt; if (d.gt === 'hero') { galMon(null); Object.assign(GALS, { mk: null, mc: -1 }); galGear(); galHero(GALS.mv = 'idle'); } else if (!GALS.mk) { GALS.mk = GAL_KINDS[0]; GALS.mc = 0; galMon(GALS.mk); } }
  else if (d.gs) { const R = GAL_ROWS.find(r => r[0] === d.gs); let v = GALS.g[d.gs] + +d.d; if (v > R[3]) v = R[2]; if (v < R[2]) v = R[3]; GALS.g[d.gs] = v; galGear(); if (d.gs === 'weapon') galHero(GALS.mv = 'idle'); }
  else if (d.gm) { GALS.mv = d.gm; galHero(d.gm); }
  else if (d.gk) { GALS.mk = d.gk; GALS.mc = 0; galMon(d.gk); }
  else if (d.gc) { GALS.mc = +d.gc; galMonPlay(GALS.mc); }
  galRender(); });
addEventListener('keydown', e => { if (GAL.on && keyOf(e) === 'escape') galExit(); });
addEventListener('resize', () => { if (GAL.on) galFrame(); });
// turning the camera: drag on the picture; closer / further: wheel, or two fingers (the game's own wheel zoom is left alone)
{ const pts = new Map(); let pd0 = 0;
  addEventListener('pointerdown', e => { if (!GAL.on || e.target !== renderer.domElement) return; pts.set(e.pointerId, [e.clientX, e.clientY]); GAL.drag = true; if (pts.size === 2) { const [a, b] = [...pts.values()]; pd0 = Math.hypot(a[0] - b[0], a[1] - b[1]); } }, true);
  addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!GAL.on || !p) return;
    if (pts.size === 1) { GAL.yaw -= (e.clientX - p[0]) * 0.008; GAL.pitch = clamp(GAL.pitch + (e.clientY - p[1]) * 0.006, -0.12, 1.2); }
    p[0] = e.clientX; p[1] = e.clientY; if (pts.size === 2) { const [a, b] = [...pts.values()], dd = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd0 && dd) GAL.dist = clamp(GAL.dist * pd0 / dd, 1.6, GAL.mon && GAL.mon.god ? 21 : 14); pd0 = dd; } }, true);
  const up = e => { pts.delete(e.pointerId); if (!pts.size) GAL.drag = false; pd0 = 0; }; addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
  addEventListener('wheel', e => { if (!GAL.on || e.target !== renderer.domElement) return; e.preventDefault(); e.stopImmediatePropagation(); GAL.dist = clamp(GAL.dist * (e.deltaY > 0 ? 1.1 : 1 / 1.1), 1.6, GAL.mon && GAL.mon.god ? 21 : 14); }, { capture: true, passive: false }); }
$('#tset').onclick = () => { sfxOn(); applyAudio(); openPanel('set'); }; $('#tcred').onclick = () => openPanel('cred');
const soundLater = () => { const un = () => { sfxOn(); ambience(); musicOn(); applyAudio(); removeEventListener('pointerdown', un, true); removeEventListener('keydown', un, true); }; addEventListener('pointerdown', un, true); addEventListener('keydown', un, true); };
function uiBoot() { bootPos = player.pos.clone(); bootRy = player.root.rotation.y; newGame(); if (AUTO) { PS.potions = 9; } if (!started) document.body.classList.add('title');
  // pre-compile the direct-to-screen portrait path while the loading screen is still up
  if (STUDIO) studioShot($('#dollc')); else renderPortrait($('#dollc'), 172, 250, player.pos.clone().add(V3(0, 1.3, -4)), player.pos.clone().add(V3(0, 1, 0)), 30);
  { const bm = new THREE.Mesh(beamGeo, beamMat(RAR[2].c3)); bm.position.copy(player.pos); if (PRTON) renderer.setRenderTarget(composer.renderTarget2); if (PRTON) renderer.compile(bm, camera, scene); else { scene.add(bm); renderer.compile(scene, camera); scene.remove(bm); } renderer.setRenderTarget(null); }
  const ld = $('#load'), lift = () => { coverHold = false; ld.style.pointerEvents = 'none'; ld.style.transition = 'opacity .8s'; ld.style.opacity = 0; setTimeout(() => ld.remove(), 850); };
  // 12-12: the big garbage collection after loading (the heap drops ~33 MB; 75-750 ms) fell in the first second of play when play starts at once (a reload in
  // the middle of play, autoplay). Then, where the browser reports its heap (Chrome), the cover stays up and the game clock waits until that collection has run
  // (the heap falls by 16 MB or more), at most 1.5 s. From the title the player is not playing yet, so the cover lifts at once as before.
  if (!started) { titleOn = true; if (FILMON) stageTick(0); refreshTitle(); $('#title').classList.add('on'); } else { uiDirty.all = true; }
  // The page was reloaded in the middle of play (the phone took the GPU away, or Safari dropped the page for memory): straight back into the saved game
  // instead of the title, which looked like the game had started over. Sound needs a touch on phones, so it starts with the first one.
  { let back = false; try { back = sessionStorage.getItem('av_play') === '1'; } catch (er) { } if (back && !started && readSave()) { beginPlay(true);
      // why it reloaded (12-12, iPhone reloads mid-fight): the phone took the GPU away (the game reloaded itself), or Safari dropped the page (only a heartbeat)
      let why = '화면 다시 불러옴', st = null; try { const L = sessionStorage.getItem('av_lost'), H = sessionStorage.getItem('av_hb'); if (L) { st = JSON.parse(L); why = '다시 불러옴(그래픽 회수)'; } else if (H) { st = JSON.parse(H); why = '다시 불러옴(사파리)'; } sessionStorage.removeItem('av_lost'); sessionStorage.removeItem('av_hb'); } catch (er) { }
      feed(why + ' · 저장된 곳에서 이어 함' + (st && st.w ? ` · 웨이브 ${st.w}${st.b ? ' 보스전' : ''} · 적 ${st.n}` : ''), '#a48e68');
      soundLater(); } }
  if (IS_TOUCH) document.body.classList.add('touch');
  const pm = performance.memory; if (started && pm) { coverHold = true; let h0 = pm.usedJSHeapSize, n = 0; const w = setInterval(() => { const h = pm.usedJSHeapSize; if (h < h0 - 16 * 1048576 || ++n >= 15) { clearInterval(w); lift(); } h0 = Math.max(h0, h); }, 100); } else lift();
  // 12-27 (K136): the title stood there from the first second (ui.html): its buttons are live from here on, and what was pressed meanwhile is done now
  if (window.__early) { const w = __early.done(); titleT0 = performance.now() / 1000; if (w && !started) { if (w === 'tnew!') newVigil(); else $('#' + w).click(); if (started || FILM.on) { soundLater(); const T = $('#title'); T.style.transition = 'opacity .5s'; } } } }
const UIDBG = { xpNeed, BUFF_DEF, toTitle, ncS, TCAM, BASES, ARMK, ARMT, ARMSETS, save, makeItem, calcStats, ECON, spawnLoot, thingWarm, tip: it => itemTip(it), port(a, b, c, d, e, f) { const cv = document.createElement('canvas'); cv.width = cv.height = 240; renderPortrait(cv, 120, 120, V3(a, b, c), V3(d, e, f), 28); return cv.toDataURL(); }, setNpcCam(a, b, c, d, e, f) { NPCCAM = V3(a, b, c); NPCLOOK = V3(d, e, f); }, PS, INV, EQ, ST, BUFFS, LOOT, open: openPanel, close: closePanel, gainXP, give(n = 8, minR = 0) { for (let i = 0; i < n; i++) addToInv(rollItem(PS.level + 3, 0.1, null, minR)); }, drop(n = 4, minR = 0) { for (let i = 0; i < n; i++) dropItem(player.pos, rollItem(PS.level + 3, 0.1, null, minR)); }, feed: (t, c) => feed(t, c), dropAt(x, z, n = 3) { const p = V3(x, 0, z); for (let i = 0; i < n; i++) dropItem(p, rollItem(PS.level + 3, 0.1, null, i % 4)); spawnLoot(p, { kind: 'gold', amt: 57 }); spawnLoot(p, { kind: 'potion' }); }, talk, toast, feed, addBuff, recalc, floorGlow, begin: beginPlay, get title() { return titleOn; },
  learn, nodeState, TREE, addBuff, drinkPotion, equipFromInv, calcStats, SLOTS, get potCd() { return potCd; } };   // QA balance runs: a test player that spends points, drinks and wears better gear
