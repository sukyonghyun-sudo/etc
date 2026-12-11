// ================================================================ PANELS & MENUS
const PNL = {}; $$('.panel').forEach(p => PNL[p.id.slice(2)] = p);
const openP = new Set(); let zTop = 10, backToPause = false;
const SIDE = new Set(['inv', 'char']);
const uiPaused = () => started && openP.size > 0;
// scale each panel so it always fits the viewport (short phones, small windows) without clipping
function fitPanel(P) { if (P.id === 'p-dead') return; const b = P.querySelector('.body'); P.style.setProperty('--fit', 1); P.style.maxHeight = 'none'; if (b) b.style.maxHeight = 'none';
  const h = P.offsetHeight, w = P.offsetWidth; P.style.maxHeight = ''; if (b) b.style.maxHeight = '';
  const ui = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui')) || 1;
  P.style.setProperty('--fit', Math.max(0.55, Math.min(1, ui, (innerHeight - 20) / h, (innerWidth - 20) / w)).toFixed(3)); }
addEventListener('resize', () => { for (const n of openP) fitPanel(PNL[n]); });
function openPanel(n, fromPause = false) { if (openP.has(n)) return;
  for (const o of [...openP]) { if (n === 'conf' || o === 'conf') continue; if (SIDE.has(n) && SIDE.has(o)) continue; if (n === 'shop' && o === 'dlg') { closePanel(o, true); continue; } closePanel(o, true); }
  openP.add(n); const P = PNL[n]; P.style.zIndex = ++zTop; P.classList.add('open'); RENDER[n]?.(); fitPanel(P); hideTip(); document.body.classList.toggle('modal', openP.size > 0); if (n !== 'dead') uiSnd.open(); backToPause = fromPause; }
function closePanel(n, silent = false) { if (!openP.has(n)) return; openP.delete(n); { const fa = document.activeElement; if (fa && fa !== document.body && fa.blur) fa.blur(); }   /* a closed panel is only transparent: without this, Enter would press its last-clicked button again */ PNL[n].classList.remove('open'); hideTip(); document.body.classList.toggle('modal', openP.size > 0);
  if (n === 'inv') { INV.forEach(it => it && (it.isNew = false)); $('.mb.inv').classList.remove('on'); }
  if (!silent) { uiSnd.close(); if (backToPause && openP.size === 0 && started && n !== 'pause') { backToPause = false; openPanel('pause'); } } }
const togglePanel = (n, fp) => openP.has(n) ? closePanel(n) : openPanel(n, fp);
$$('[data-close]').forEach(b => b.addEventListener('click', () => { closePanel(b.closest('.panel').id.slice(2)); }));
function confirmBox(title, text, yes, label = 'Confirm') { $('#cft').textContent = title; $('#cfp').innerHTML = text; $('#cfy').textContent = label; openPanel('conf');
  $('#cfy').onclick = () => { closePanel('conf', true); yes(); }; $('#cfn').onclick = () => closePanel('conf'); }
document.addEventListener('pointerover', e => { if (e.target.closest?.('.btn,.tab,.opt,.ware,.mb') && !e.target.closest('.btn')?.disabled) uiSnd.hover(); });
document.addEventListener('click', e => { if (e.target.closest?.('.btn,.tab,.opt,.mb,.seg span')) uiSnd.click(); });
// paint all icons into the static markup
$$('[data-icon]').forEach(e => { const k = e.dataset.icon; e.style.backgroundImage = `url(${skillIcon(k)})`; });
$('#boss').insertAdjacentHTML('afterbegin', `<div class="em" style="background-image:url(${skillIcon('boss-em')})"></div>`);
$('#boss .bar').prepend($('#boss .em'));
// the camera button switches between the close view and the high view (same as V and the Settings row); it stays lit while the close view is on
function toggleView() { SETTINGS.nearcam = !SETTINGS.nearcam; saveSettings(); renderSettings(); uiSnd.click(); }
$('.mb.view').classList.toggle('act', !!SETTINGS.nearcam);
$$('.mb').forEach(b => b.addEventListener('click', () => b.dataset.act === 'view' ? toggleView() : togglePanel(b.dataset.p)));

// ---------------- tooltips
const tipEl = $('#tip'), tip2El = $('#tip2'); let tipPinned = false;
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
function deltaRows(it) { const s = it.base === 'ring' ? (!EQ.ring1 ? 'ring1' : !EQ.ring2 ? 'ring2' : 'ring1') : it.base; const a = calcStats(EQ), b = calcStats({ ...EQ, [s]: it });
  const R = [['Strike Damage', avgStrike(a), avgStrike(b)], ['Life', a.maxHp, b.maxHp], ['Armor', a.armor, b.armor], ['Attack Speed', a.aspd * 100, b.aspd * 100, '%'], ['Critical Chance', a.crit, b.crit, '%'], ['Critical Damage', a.critDmg, b.critDmg, '%'],
    ['Mana', a.maxMana, b.maxMana], ['Movement Speed', a.move * 100, b.move * 100, '%'], ['Life per Hit', a.lifeHit, b.lifeHit], ['Cooldown Reduction', a.cdr, b.cdr, '%'], ['Life per Second', a.regen, b.regen]];
  const out = R.filter(r => Math.abs(r[2] - r[1]) >= 0.5).map(([n, x0, x1, u = '']) => { const d = x1 - x0; return `<div class="tt-d ${d > 0 ? 'up' : 'dn'}">${d > 0 ? '+' : '−'}${fmt(Math.abs(d))}${u} ${n}</div>`; });
  return out.length ? `<div class="tt-x" style="padding-top:8px">IF EQUIPPED</div>${out.join('')}` : ''; }
function itemTip(it, o = {}) { const R = RAR[it.rar]; let h = (o.equipped ? '<div class="tt-eq">EQUIPPED</div>' : '') + `<div class="tt-h" style="--tc:${R.c};--tg:${hexA(R.c, .2)};--tg2:${hexA(R.c, it.rar >= 2 ? .7 : .2)}"><b>${it.name}</b><i>${R.n} ${SLOT_NAME[it.base === 'ring' ? 'ring1' : it.base]}</i></div>`;
  if (it.power) h += `<div class="tt-m">${it.power}<small>Weapon Power</small></div>`; if (it.armor) h += `<div class="tt-m">${it.armor}<small>Armor</small></div>`;
  for (const a of it.aff) h += `<div class="tt-a">${AFF[a.k].t(a.v)}</div>`; if (it.leg) h += `<div class="tt-l">${LEG[it.leg].t}</div>`;
  if (o.compare) h += deltaRows(it);
  h += `<div class="tt-b"><span>ITEM LEVEL ${it.ilvl}</span><span>${o.buy ? 'PRICE' : 'SELLS FOR'} <span class="coin"></span>${fmt(o.price ?? sellValue(it))}</span></div>`; if (o.hint) h += `<div class="tt-x">${o.hint}</div>`; return h; }
function skillTip(k) { const S = SK[k]; if (!S) return ''; const N = S.node, r = N ? PS.skills[N] : 0, max = N ? TREE.find(t => t.id === N).max : 0;
  let h = `<div class="tt-h" style="--tc:#f3dcaa"><b>${S.n}</b><i>${S.type}${N ? ` · Rank ${r}/${max}` : ''}</i></div>`;
  if (k === 's1' || k === 's2' || k === 's3') h += `<div class="tt-m" style="font-size:15px">${skillCost(k)}<small>Mana</small> &nbsp; ${skillCD(k).toFixed(1)}s<small>Cooldown</small></div>`;
  if (k === 'pot') h += `<div class="tt-m" style="font-size:15px">${PS.potions}<small>carried (max 9)</small></div>`;
  h += `<div class="tt-f" style="font-style:normal;color:#ddd0b5;font-size:16px;padding-top:8px">${S.d()}</div>`; if (S.dmg) h += `<div class="tt-x" style="color:#cdb68a">${S.dmg()}</div>`;
  h += `<div class="tt-x">KEY: ${S.key}${N ? ' · RANK UP IN SKILLS (K)' : ''}</div>`; return h; }
function placeTip(el, r, side = 'auto') { el.style.left = '-9999px'; el.classList.add('on'); const w = el.offsetWidth, h = el.offsetHeight;
  if (side === 'top') { const x = clamp(r.left + r.width / 2 - w / 2, 8, innerWidth - w - 8), y = clamp(r.top - h - 14, 8, innerHeight - h - 8); el.style.left = x + 'px'; el.style.top = y + 'px'; return [x, y, w]; }
  let x = side === 'right' || (side === 'auto' && r.left - w - 14 < 8) ? r.right + 14 : r.left - w - 14; x = clamp(x, 8, innerWidth - w - 8);
  const y = clamp(r.top + r.height / 2 - h / 2, 8, innerHeight - h - 8); el.style.left = x + 'px'; el.style.top = y + 'px'; return [x, y, w]; }
function showItemTip(it, anchor, o = {}) { tipEl.innerHTML = itemTip(it, o); const r = anchor.getBoundingClientRect(); const [x, y, w] = placeTip(tipEl, r);
  const s = it.base === 'ring' ? (EQ.ring1 ? 'ring1' : null) : it.base; const cur = o.compare && s && EQ[s] && EQ[s] !== it ? EQ[s] : null;
  if (cur) { tip2El.innerHTML = itemTip(cur, { equipped: true }); tip2El.classList.add('on'); const w2 = tip2El.offsetWidth, h2 = tip2El.offsetHeight; let x2 = x < r.left ? x - w2 - 10 : x + w + 10; if (x2 < 8 || x2 + w2 > innerWidth - 8) x2 = x < r.left ? x + w + 10 : x - w2 - 10; tip2El.style.left = clamp(x2, 8, innerWidth - w2 - 8) + 'px'; tip2El.style.top = clamp(y, 8, innerHeight - h2 - 8) + 'px'; } else tip2El.classList.remove('on'); }
function hideTip() { tipEl.classList.remove('on'); tip2El.classList.remove('on'); tipPinned = false; }
document.addEventListener('pointerover', e => { if (drag?.on || IS_TOUCH) return; const t = e.target.closest?.('[data-tip]'); if (t) { tipEl.innerHTML = skillTip(t.dataset.tip); placeTip(tipEl, t.getBoundingClientRect(), 'top'); tip2El.classList.remove('on'); } });
document.addEventListener('pointerout', e => { if (e.target.closest?.('[data-tip]') && !tipPinned) hideTip(); });
H.buffs.addEventListener('pointerover', e => { const b = e.target.closest('.bf'); if (!b) return; const D = BUFF_DEF[b.dataset.buff]; tipEl.innerHTML = `<div class="tt-h" style="--tc:${D.debuff ? '#ff8a6a' : '#f3dcaa'}"><b>${D.n}</b><i>${D.debuff ? 'Affliction' : 'Blessing'}</i></div><div class="tt-f" style="font-style:normal;color:#ddd0b5">${D.d}</div>`; placeTip(tipEl, b.getBoundingClientRect(), 'top'); });
H.buffs.addEventListener('pointerout', hideTip);

// ---------------- inventory
const igrid = $('#igrid'), icells = [], eqCells = {}; let invFilter = 'all';
for (let i = 0; i < INV_N; i++) { const c = mkEl('div', 'cell', '<div class="it"></div>'); c.dataset.i = i; igrid.appendChild(c); icells.push(c); }
const EQPOS = { helm: [0, 0], chest: [0, 1], gloves: [0, 2], weapon: [0, 3], amulet: [1, 0], ring1: [1, 1], ring2: [1, 2], boots: [1, 3] };
for (const s of SLOTS) { const c = mkEl('div', 'cell big es', `<div class="sl" style="background-image:url(${slotIcon(s)})"></div><div class="it"></div>`); c.dataset.s = s; const [col, row] = EQPOS[s]; c.style[col ? 'right' : 'left'] = '24px'; c.style.top = (2 + row * 62) + 'px'; $('#doll').appendChild(c); eqCells[s] = c; }
function setCell(c, it, dim = false) { c.className = c.className.replace(/\s?(r\d|ghost|ok|no|flash)\b/g, ''); if (it) c.classList.add('r' + it.rar); if (dim) c.classList.add('ghost'); const ic = c.querySelector('.it'); ic.style.backgroundImage = it ? `url(${itemIcon(it)})` : ''; const sl = c.querySelector('.sl'); if (sl) sl.style.display = it ? 'none' : '';
  c.querySelector('.new')?.remove(); if (it?.isNew) c.insertAdjacentHTML('beforeend', '<i class="new"></i>'); }
const matchFilter = it => invFilter === 'all' || (invFilter === 'new' ? it.isNew : itemCat(it) === invFilter);
function renderInv() { INV.forEach((it, i) => setCell(icells[i], it, it && !matchFilter(it))); for (const s of SLOTS) setCell(eqCells[s], EQ[s]); $('#igold').textContent = fmt(PS.gold); $('#icount').textContent = `${INV.filter(Boolean).length} / ${INV_N}`; }
$('#itabs').addEventListener('click', e => { const t = e.target.closest('.tab'); if (!t) return; invFilter = t.dataset.f; $$('#itabs .tab').forEach(o => o.classList.toggle('on', o === t)); renderInv(); });
const CAT_O = { weapon: 0, armor: 1, jewel: 2 }, BASE_O = ['weapon', 'helm', 'chest', 'gloves', 'boots', 'amulet', 'ring'];
$('#isort').addEventListener('click', () => { const items = INV.filter(Boolean).sort((a, b) => CAT_O[itemCat(a)] - CAT_O[itemCat(b)] || BASE_O.indexOf(a.base) - BASE_O.indexOf(b.base) || b.rar - a.rar || b.ilvl - a.ilvl); INV.fill(null); items.forEach((it, i) => INV[i] = it); renderInv(); uiSnd.page(); save(); });
function equipFromInv(i) { const it = INV[i]; if (!it) return; let s = it.base; if (it.base === 'ring') s = !EQ.ring1 ? 'ring1' : !EQ.ring2 ? 'ring2' : 'ring1'; INV[i] = EQ[s]; EQ[s] = it; it.isNew = false; afterEquip(s); }
function unequip(s) { const it = EQ[s]; if (!it) return; const i = INV.indexOf(null); if (i < 0) { feed('Your pack is full', '#ff5b4d'); uiSnd.deny(); return; } INV[i] = it; EQ[s] = null; afterEquip(null); }
function afterEquip(s) { recalc(); uiSnd.equip(); renderInv(); if (s) { const c = eqCells[s]; c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); } hideTip(); save(); }
const cellItem = c => c.dataset.s ? EQ[c.dataset.s] : INV[+c.dataset.i];
const tipFor = c => { const it = cellItem(c); if (!it) return; showItemTip(it, c, { compare: !c.dataset.s, hint: IS_TOUCH ? (c.dataset.s ? 'DOUBLE-TAP TO UNEQUIP · DRAG TO MOVE' : 'DOUBLE-TAP TO EQUIP · DRAG TO MOVE') : (c.dataset.s ? 'RIGHT-CLICK TO UNEQUIP · DRAG TO MOVE' : 'RIGHT-CLICK TO EQUIP · DRAG TO MOVE OR DISCARD') }); };
$('#p-inv').addEventListener('pointerover', e => { if (drag?.on || IS_TOUCH) return; const c = e.target.closest('.cell'); if (c && cellItem(c)) tipFor(c); });
$('#p-inv').addEventListener('pointerout', e => { if (!IS_TOUCH && e.target.closest('.cell')) hideTip(); });
const useCell = c => { if (c.dataset.s) unequip(c.dataset.s); else equipFromInv(+c.dataset.i); };
$('#p-inv').addEventListener('contextmenu', e => { const c = e.target.closest('.cell'); e.preventDefault(); if (c && cellItem(c)) useCell(c); });
$('#p-inv').addEventListener('dblclick', e => { const c = e.target.closest('.cell'); if (c && cellItem(c) && !IS_TOUCH) useCell(c); });
// drag & drop (mouse and touch)
let drag = null, lastTap = { c: null, t: 0 }; const dragEl = $('#drag');
$('#p-inv').addEventListener('pointerdown', e => { const c = e.target.closest('.cell'); if (!c || e.button !== 0 || !cellItem(c)) return; e.preventDefault(); drag = { c, it: cellItem(c), x0: e.clientX, y0: e.clientY, on: false }; });
addEventListener('pointermove', e => { if (!drag) return; if (!drag.on && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 7) { drag.on = true; hideTip(); dragEl.style.backgroundImage = `url(${itemIcon(drag.it)})`; dragEl.style.display = 'block'; drag.c.classList.add('ghost');
    for (const s of SLOTS) eqCells[s].classList.toggle('ok', fitsSlot(drag.it, s) && eqCells[s] !== drag.c); }
  if (drag.on) { dragEl.style.left = e.clientX + 'px'; dragEl.style.top = e.clientY + 'px'; } });
addEventListener('pointerup', e => { if (!drag) return; const d = drag; drag = null; dragEl.style.display = 'none'; d.c.classList.remove('ghost'); for (const s of SLOTS) eqCells[s].classList.remove('ok', 'no');
  if (!d.on) { if (IS_TOUCH) { const t = performance.now(); if (lastTap.c === d.c && t - lastTap.t < 380) { useCell(d.c); lastTap.c = null; return; } lastTap = { c: d.c, t }; tipFor(d.c); tipPinned = true; } return; }
  const tgt = document.elementFromPoint(e.clientX, e.clientY); const tc = tgt?.closest('#p-inv .cell'); const from = d.c;
  if (tc && tc !== from) { const fs = from.dataset.s, ts = tc.dataset.s;
    if (ts) { if (!fitsSlot(d.it, ts)) { uiSnd.deny(); return; } if (fs) { [EQ[fs], EQ[ts]] = [EQ[ts], EQ[fs]]; } else { const i = +from.dataset.i; INV[i] = EQ[ts]; EQ[ts] = d.it; } d.it.isNew = false; afterEquip(ts); return; }
    const ti = +tc.dataset.i; if (fs) { const o = INV[ti]; if (o && !fitsSlot(o, fs)) { uiSnd.deny(); return; } INV[ti] = EQ[fs]; EQ[fs] = o; afterEquip(o ? fs : null); return; }
    const fi = +from.dataset.i; [INV[fi], INV[ti]] = [INV[ti], INV[fi]]; uiSnd.pickup(); renderInv(); save(); return; }
  if (!tgt?.closest('.panel') && started) { const fs = from.dataset.s; if (fs) EQ[fs] = null; else INV[+from.dataset.i] = null; const L = dropItem(player.pos, d.it); L.noAuto = true; feed('Discarded ' + d.it.name, '#a48e68'); if (fs) recalc(); renderInv(); uiSnd.pickup(); save(); } });

// ---------------- character sheet
function renderChar() { const o = ST; const row = (n, v, up) => `<span>${n}</span><span class="v${up ? ' up' : ''}">${v}</span>`; const sh = n => `<div class="sh lbl">${n}</div>`;
  $('#cwho').textContent = `Level ${PS.level} Greatsword Templar`;
  $('#cstats').innerHTML = sh('Offense') + row('Average strike damage', fmt(avgStrike())) + row('Weapon power', fmt(o.power)) + row('Bonus damage', '+' + o.dmgPct + '%') + row('Attack speed', (aspdNow() * 100).toFixed(0) + '%', hasBuff('lust')) + row('Critical strike chance', o.crit.toFixed(1) + '%') + row('Critical strike damage', '+' + o.critDmg + '%') + row('Cooldown reduction', o.cdr + '%')
    + sh('Defense') + row('Life', `${fmt(player.hp)} / ${fmt(o.maxHp)}`) + row('Armor', fmt(o.armor)) + row('Damage reduction', (o.dr * 100).toFixed(1) + '%') + row('Life per second', o.regen.toFixed(1)) + row('Life per hit', fmt(o.lifeHit))
    + sh('Resource') + row('Mana', `${fmt(player.mana)} / ${fmt(o.maxMana)}`) + row('Mana per second', o.manaRegen.toFixed(1)) + row('Mana per hit', o.manaHit.toFixed(1)) + row('Movement speed', (moveMul() * 100).toFixed(0) + '%')
    + sh('Chronicle') + row('Experience', `${fmt(PS.xp)} / ${fmt(xpNeed(PS.level))}`) + row('Foes slain', fmt(PS.kills)) + row('Furthest tolling', PS.bestWave) + row('Gold', `<span class="coin"></span>${fmt(PS.gold)}`) + row('Time in the vale', `${Math.floor(PS.time / 60)}m ${Math.floor(PS.time % 60)}s`) + row('Deaths', PS.deaths); }

// ---------------- skill tree
let selNode = 's1';
function renderSkills() { const tree = $('#tree'), W = tree.clientWidth || 520, colX = c => (c + 0.5) / 4 * W, rowY = r => 80 + r * 140; $('#spts').textContent = PS.pts; $('#pskp').textContent = PS.pts ? `· ${PS.pts} POINT${PS.pts > 1 ? 'S' : ''}` : '';
  let svg = `<svg viewBox="0 0 ${W} 430">`; for (const N of TREE) { if (!N.row) continue; const P = TREE.find(o => o.col === N.col && o.row === N.row - 1), st = nodeState(N), lit = st.parOk && st.lvlOk;
    svg += `<line x1="${colX(N.col)}" y1="${rowY(N.row - 1) + 34}" x2="${colX(N.col)}" y2="${rowY(N.row) - 34}" stroke="${lit ? '#d6ae6c' : '#3a2c1c'}" stroke-width="${lit ? 3 : 2}" ${lit ? 'style="filter:drop-shadow(0 0 4px rgba(255,190,110,.7))"' : ''}/>`; }
  for (const [r, L] of [[1, 3], [2, 6]]) svg += `<text x="8" y="${rowY(r) - 58}" fill="${PS.level >= L ? '#a8916a' : '#5c4a33'}" font-family="Cinzel" font-size="10" letter-spacing="2">REQUIRES LEVEL ${L}</text><line x1="8" y1="${rowY(r) - 50}" x2="${W - 8}" y2="${rowY(r) - 50}" stroke="rgba(160,120,70,.16)"/>`;
  svg += '</svg>'; tree.innerHTML = svg + TREE_COLS.map((n, c) => `<div class="lbl" style="position:absolute;top:2px;left:${colX(c)}px;transform:translateX(-50%);color:#cdb68a">${n}</div>`).join('');
  for (const N of TREE) { const st = nodeState(N), icon = N.act ? SK[N.act].icon : N.icon; const d = mkEl('div', `node${N.act ? '' : ' pas'}${selNode === N.id ? ' sel' : ''}${!st.lvlOk || !st.parOk ? ' lock' : ''}${st.can ? ' can' : ''}`, `<div class="nf" style="background-image:url(${skillIcon(icon)})"></div><div class="rk">${st.r}/${N.max}</div><i class="pl"></i>`);
    d.style.left = colX(N.col) + 'px'; d.style.top = rowY(N.row) + 'px'; d.onclick = e => { if (e.target.classList.contains('pl')) { learn(N.id); } selNode = N.id; renderSkills(); }; tree.appendChild(d); }
  const N = TREE.find(n => n.id === selNode), st = nodeState(N), r = st.r; let h;
  if (N.act) { const S = SK[N.act]; h = `<h3>${S.n}</h3><div class="ty">${S.type} skill · Rank ${r} of ${N.max}</div><p>${S.d()}</p>${S.dmg ? `<p style="font-size:15px;color:#cdb68a">${S.dmg()}</p>` : ''}`;
    if (N.act !== 'atk') h += `<div class="kv"><span>MANA COST</span><span>${skillCost(N.act)}</span></div><div class="kv"><span>COOLDOWN</span><span>${skillCD(N.act).toFixed(1)}s</span></div>`;
    if (r < N.max) h += `<div class="kv"><span>NEXT RANK</span><span class="nx">+${N.act === 'atk' ? 12 : 15}% damage${N.act !== 'atk' ? ', −2 mana cost' : ''}</span></div>`; }
  else h = `<h3>${N.n}</h3><div class="ty">Passive · Rank ${r} of ${N.max}</div><p>${r ? N.d(r) : 'Not yet learned.'}</p>${r < N.max ? `<div class="kv"><span>NEXT RANK</span><span class="nx">${N.nx(r)}</span></div>` : ''}`;
  if (!st.lvlOk) h += `<p style="color:#ff8a6a;font-size:15px">Requires character level ${ROW_LVL[N.row]}.</p>`; else if (!st.parOk) h += `<p style="color:#ff8a6a;font-size:15px">Learn the skill above it first.</p>`;
  h += `<div style="display:flex;flex-direction:column;gap:8px;margin-top:14px"><button class="btn" id="slearn" ${st.can ? '' : 'disabled'}>${r >= N.max ? 'Mastered' : 'Learn — 1 point'}</button><button class="btn sm" id="sreset" style="align-self:center">Reset all points</button></div>`;
  $('#sdet').innerHTML = h; $('#slearn').onclick = () => { learn(N.id); renderSkills(); };
  $('#sreset').onclick = () => confirmBox('Reset Skills', 'Return every spent skill point? You can spend them again freely.', () => { respec(); renderSkills(); }, 'Reset'); }

// ---------------- quest log
let selQuest = 'q1';
function renderQuestLog() { const vis = QUESTS.filter(Q => qState(Q.id).st !== 'locked'); if (!vis.find(q => q.id === selQuest)) selQuest = vis[0].id;
  $('#qlist').innerHTML = vis.map(Q => { const s = qState(Q.id); return `<div class="qi${Q.id === selQuest ? ' on' : ''}${s.st === 'done' ? ' done' : ''}" data-q="${Q.id}">${Q.n}<small>${s.st === 'done' ? 'Completed' : 'In progress'}</small></div>`; }).join('');
  $$('#qlist .qi').forEach(e => e.onclick = () => { selQuest = e.dataset.q; renderQuestLog(); });
  const Q = QUESTS.find(q => q.id === selQuest), s = qState(Q.id);
  $('#qdet').innerHTML = `<div class="lbl">${s.st === 'done' ? 'Completed' : 'Objectives'}</div><h3>${Q.n}</h3><p>${Q.d}</p>` + Q.obj.map((o, i) => `<div class="qo${s.p[i] >= o.need ? ' done' : ''}">${o.t}${o.need > 1 ? `<span class="num">${s.p[i]}/${o.need}</span>` : ''}</div>`).join('')
    + `<div class="rule" style="margin:16px 0 10px"></div><div class="lbl">Rewards</div><p class="rw" style="font-family:var(--ft);font-size:13px">${fmt(Q.rw.xp)} XP &nbsp;·&nbsp; <span class="coin"></span>${fmt(Q.rw.gold)} Gold${Q.rw.item ? ` &nbsp;·&nbsp; <span style="color:${RAR[Q.rw.item].c}">${RAR[Q.rw.item].n} item${Q.rw.item < RAR.length - 1 ? ' or better' : ''}</span>` : ''}</p>`; }

// ---------------- world map
const mapx = $('#mapc').getContext('2d');
function drawMap() { const x = mapx, W = 1600, H2 = 1000, S = 22.5, cx = W / 2, cz = H2 / 2; const m = (wx, wz) => [cx + wx * S, cz + wz * S];
  x.fillStyle = '#1d160e'; x.fillRect(0, 0, W, H2); x.save(); x.globalAlpha = 0.07; x.globalCompositeOperation = 'overlay'; for (let i = 0; i < W; i += 128) for (let j = 0; j < H2; j += 128) x.drawImage(icNoise, i, j); x.restore();
  x.fillStyle = icRG(x, cx, cz, 50, 760, [[0, 'rgba(150,115,70,.28)'], [1, 'rgba(0,0,0,.5)']]); x.fillRect(0, 0, W, H2);
  for (const t of trees) { const [tx, tz] = m(t.x, t.z); if (tx < -30 || tx > W + 30 || tz < -30 || tz > H2 + 30) continue; x.beginPath(); x.arc(tx, tz, 10 + t.s * 10, 0, 7); x.fillStyle = 'rgba(16,20,14,.85)'; x.fill(); x.beginPath(); x.arc(tx - 3, tz - 3, 5 + t.s * 5, 0, 7); x.fillStyle = 'rgba(40,46,30,.6)'; x.fill(); }
  const [ax, az] = m(0, 0); x.beginPath(); x.arc(ax, az, ARENA * S, 0, 7); x.fillStyle = icRG(x, ax, az, 20, ARENA * S, [[0, 'rgba(110,88,58,.55)'], [1, 'rgba(60,46,30,.5)']]); x.fill(); x.setLineDash([10, 8]); x.strokeStyle = 'rgba(214,174,108,.55)'; x.lineWidth = 2; x.stroke(); x.setLineDash([]);
  for (const [gx, gz] of graveSpots) { const [px, pz] = m(gx, gz); x.fillStyle = 'rgba(20,14,8,.7)'; x.fillRect(px - 4, pz - 6, 9, 15); x.fillStyle = '#9a8c70'; x.fillRect(px - 5, pz - 8, 9, 14); x.fillRect(px - 8, pz - 4, 15, 4); }
  for (const s of solids) { if (s.r < 0.8) continue; const [px, pz] = m(s.x, s.z); x.beginPath(); x.arc(px, pz, Math.max(5, s.r * S * 0.7), 0, 7); x.fillStyle = 'rgba(64,56,44,.85)'; x.fill(); x.strokeStyle = 'rgba(150,130,100,.5)'; x.lineWidth = 1.5; x.stroke(); }
  for (const f of fires) { const [fx, fz] = m(f.x, f.z); x.fillStyle = icRG(x, fx, fz, 0, 26, [[0, 'rgba(255,180,80,.95)'], [1, 'rgba(255,100,20,0)']]); x.fillRect(fx - 26, fz - 26, 52, 52); }
  const label = (t, wx, wz, dy = -30, sz = 26) => { const [px, pz] = m(wx, wz); x.font = `700 ${sz}px Cinzel`; x.textAlign = 'center'; x.lineWidth = 5; x.strokeStyle = 'rgba(0,0,0,.85)'; x.strokeText(t, px, pz + dy); x.fillStyle = '#e9cf98'; x.fillText(t, px, pz + dy); };
  { const [px, pz] = m(MON.x, MON.z); x.save(); x.translate(px, pz); x.rotate(Math.PI / 4); x.fillStyle = '#e0b766'; x.fillRect(-10, -10, 20, 20); x.strokeStyle = '#000'; x.lineWidth = 3; x.strokeRect(-10, -10, 20, 20); x.restore(); }
  { const [px, pz] = m(NPC_POS.x, NPC_POS.z); x.beginPath(); x.arc(px, pz, 16, 0, 7); x.strokeStyle = '#8fb0ff'; x.lineWidth = 3; x.stroke(); x.beginPath(); x.arc(px, pz, 7, 0, 7); x.fillStyle = '#cfe0ff'; x.fill(); }
  label('THE OSSUARY ALTAR', MON.x, MON.z, -34); label('THE STONE KING', NPC_POS.x, NPC_POS.z, -34); label('ABBEY RUIN', 15, -10, -44, 22); label('THE OLD GATE', 0, 17.5, 44, 22); label('BARROW ROWS', 0, 11.5, 0, 22); label('THE DARK WOOD', -27, -17, 0, 22); label('THE DARK WOOD', 27, 16, 0, 22);
  for (const L of LOOT) { if (L.kind !== 'item') continue; const [lx, lz] = m(L.pos.x, L.pos.z); x.save(); x.translate(lx, lz); x.rotate(Math.PI / 4); x.fillStyle = RAR[L.item.rar].c; x.fillRect(-6, -6, 12, 12); x.strokeStyle = '#000'; x.lineWidth = 2; x.strokeRect(-6, -6, 12, 12); x.restore(); }
  for (const e of enemies) { if (!e.alive) continue; const [ex, ez] = m(e.pos.x, e.pos.z); x.beginPath(); x.arc(ex, ez, e.boss ? 16 : e.elite ? 9 : 6, 0, 7); x.fillStyle = e.kind === 'apostate' ? '#d9c7a4' : '#c0281a'; x.fill(); if (e.elite || e.boss) { x.strokeStyle = '#ffd060'; x.lineWidth = 3; x.stroke(); } }
  { const [px, pz] = m(player.pos.x, player.pos.z); x.save(); x.translate(px, pz); x.rotate(-player.root.rotation.y + Math.PI); x.beginPath(); x.moveTo(0, -20); x.lineTo(13, 14); x.lineTo(0, 7); x.lineTo(-13, 14); x.closePath(); x.fillStyle = '#fff3d6'; x.shadowColor = '#ffc060'; x.shadowBlur = 18; x.fill(); x.restore(); }
  x.save(); x.translate(W - 110, 110); x.drawImage(icCanvas(SKILL_ICON['m-map']), -80, -80, 160, 160); x.restore();
  x.font = '700 20px Cinzel'; x.textAlign = 'left'; const lg = [['#fff3d6', 'You'], ['#c0281a', 'The fallen'], ['#d9c7a4', 'Apostates'], ['#e0b766', 'Altar'], ['#8fb0ff', 'Stone King'], ['#ffaa50', 'Brazier'], ['#f4d35e', 'Fallen treasure']];
  x.fillStyle = 'rgba(8,6,4,.8)'; x.fillRect(24, H2 - 24 - lg.length * 34 - 18, 290, lg.length * 34 + 18); x.strokeStyle = 'rgba(160,120,70,.5)'; x.strokeRect(24, H2 - 24 - lg.length * 34 - 18, 290, lg.length * 34 + 18); lg.forEach(([c, t], i) => { const y = H2 - 24 - (lg.length - i) * 34 + 8; x.beginPath(); x.arc(50, y, 9, 0, 7); x.fillStyle = c; x.fill(); x.fillStyle = '#d8c49a'; x.fillText(t.toUpperCase(), 72, y + 7); });
  x.fillStyle = icRG(x, W / 2, H2 / 2, H2 * 0.45, W * 0.62, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.7)']]); x.fillRect(0, 0, W, H2); }
let mapTimer = 0; setInterval(() => { if (openP.has('map')) drawMap(); }, 250);

// ---------------- settings
const SET_ROWS = [['master', 'Master volume', 'range', 0, 1], ['sfx', 'Effects volume', 'range', 0, 1], ['amb', 'Ambience volume', 'range', 0, 1], ['shake', 'Screen shake', 'range', 0, 1.5], ['uiScale', 'Interface scale', 'range', 0.75, 1.3],
  ['nums', 'Damage numbers', 'tog'], ['bars', 'Enemy health bars', 'tog'], ['fps', 'Frame rate counter', 'tog'], ['nearcam', 'Close camera (V)', 'tog'], ['maxres', 'Maximum resolution', 'tog'], ['quality', 'Graphics quality', 'seg']];
function renderSettings() { const b = $('#setb'); b.innerHTML = ''; $('.mb.view').classList.toggle('act', !!SETTINGS.nearcam); for (const [k, n, t, mn, mx] of SET_ROWS) { const r = mkEl('div', 'row', `<span>${n}</span>`);
    if (t === 'range') { const i = mkEl('input'); i.type = 'range'; i.min = mn; i.max = mx; i.step = 0.01; i.value = SETTINGS[k]; const pct = () => i.style.setProperty('--v', ((i.value - mn) / (mx - mn) * 100) + '%'); pct(); const v = mkEl('span', 'num', ''); v.style.cssText = 'width:44px;text-align:right;font-size:12px;color:#e9cf98';
      const show = () => v.textContent = Math.round(i.value * 100) + '%'; show(); i.oninput = () => { SETTINGS[k] = +i.value; pct(); show(); applyAudio(); if (k === 'uiScale') uiResize(); saveSettings(); }; i.onchange = () => { if (k === 'sfx' || k === 'master') sfx.hit(false); };
      const w = mkEl('div'); w.style.cssText = 'display:flex;align-items:center;gap:10px'; w.append(i, v); r.append(w); }
    else if (t === 'tog') { const g = mkEl('div', 'tg' + (SETTINGS[k] ? ' on' : '')); g.onclick = () => { SETTINGS[k] = !SETTINGS[k]; g.classList.toggle('on', SETTINGS[k]); saveSettings(); uiSnd.click(); if (k === 'maxres') applyRes(); }; r.append(g); }
    else { const s = mkEl('div', 'seg', `<span data-q="low">Low</span><span data-q="high">High</span>`); s.querySelector(`[data-q="${HQ ? 'high' : 'low'}"]`).classList.add('on');
      s.onclick = e => { const q = e.target.dataset.q; if (!q || (q === 'high') === HQ) return; confirmBox('Graphics Quality', `Switch to <b>${q === 'high' ? 'High' : 'Low'}</b> quality? The game will reload${started ? ' and your progress will be saved first' : ''}.`, () => { LS.set('ashenvale.q', q); if (started) save(); const u = new URL(location.href); u.searchParams.delete('low'); u.searchParams.delete('hq'); location.href = u.toString(); }, 'Reload'); }; r.append(s); }
    b.append(r); }
  const f = mkEl('div', '', ''); f.style.cssText = 'display:flex;gap:10px;margin-top:14px'; const rs = mkEl('button', 'btn sm', 'Restore defaults'), del = mkEl('button', 'btn sm red', 'Erase saved game');
  rs.onclick = () => { Object.assign(SETTINGS, SET_DEF); saveSettings(); applyAudio(); uiResize(); renderSettings(); };
  del.disabled = !readSave(); del.onclick = () => confirmBox('Erase Save', 'Erase your saved vigil? This cannot be undone.', () => { LS.del(SAVE_KEY); if (started) { window.__noSave = true; location.reload(); return; } renderSettings(); refreshTitle(); feed('Saved game erased', '#a48e68'); }, 'Erase');   /* erased while playing: back to the title, or the autosave would write it straight back */ f.append(rs, del); b.append(f); }

// ---------------- pause
$('#p-pause').addEventListener('click', e => { const b = e.target.closest('.btn'); if (!b) return; if (b.dataset.open) { closePanel('pause', true); openPanel(b.dataset.open, true); return; }
  const a = b.dataset.act; if (a === 'resume') closePanel('pause'); if (a === 'save') { const ok = save(); feed(ok ? 'Progress saved' : 'Saving is unavailable in this browser', ok ? '#f0cf86' : '#ff8a6a'); }
  if (a === 'quit') confirmBox('Quit to Title', 'Leave the vale and return to the title screen? Your progress will be saved.', () => toTitle(), 'Quit'); });

// ---------------- the Stone King: dialog + shop
const DLG = { hello: '“Another sword come to the vale… The bell has tolled thrice since the last of them fell. I was a king here once, when these graves still had names. Now I am stone — and stone remembers.”',
  who: '“The monks carved my likeness to watch over the ossuary. When I died they sealed what was left of me inside it. I cannot leave this circle. I can only watch, and bargain.”',
  what: '“A crusade came to burn the heretics who worshipped beneath the ossuary. The heretics cursed them as they burned, and the crusaders rose again with the curse in their blood. Their commander still keeps his oath — he has simply forgotten whom he swore it to. When the bell tolls a third time he rises beneath the altar. Break him, and the vale may sleep a while.”',
  shop: '“Gold means nothing to the dead. It still means something to me.”', bless: '“Kneel… There. The stone\'s strength is in your arm, for a time. Do not waste it.”', poor: '“You lack the coin, knight.”', bye: '“Go, then. The dead are patient. I am more patient still.”' };
let sayTimer = 0;
let DLG_LAST = '';
function say(t) { DLG_LAST = t; const el = $('#dsay'); clearInterval(sayTimer); const t0 = performance.now(); el.textContent = ''; sayTimer = setInterval(() => { const i = Math.ceil((performance.now() - t0) * 0.09); el.textContent = t.slice(0, i); if (i >= t.length) clearInterval(sayTimer); }, 16); snd('ui_page', 0.3, 0.9, 0.05); }
$('#dsay').addEventListener('pointerdown', () => { clearInterval(sayTimer); const o = DLG_LAST; if (o) $('#dsay').textContent = o; });
function dlgOptions() { const blessP = 60 + PS.level * 15; const opts = [['Who are you?', () => say(DLG.who)], ['What happened to this place?', () => say(DLG.what)], ['Show me your offerings.', () => openPanel('shop')],
    [`Bless my blade. (<span class="coin"></span>${blessP})`, () => { if (hasBuff('bless')) { say('“The stone has already answered you. Come back when it fades.”'); uiSnd.deny(); return; } if (PS.gold < blessP) { say(DLG.poor); uiSnd.deny(); return; } PS.gold -= blessP; addBuff('bless', 120); say(DLG.bless); uiSnd.legend(); feed("King's Blessing: +15% damage for 2 minutes", '#f0cf86'); }], ['Farewell.', () => { say(DLG.bye); setTimeout(() => closePanel('dlg'), 900); }]];
  $('#dopt').innerHTML = opts.map(([t], i) => `<div class="opt" data-i="${i}"><span class="keycap">${i + 1}</span>${t}</div>`).join(''); $$('#dopt .opt').forEach(o => o.onclick = () => opts[+o.dataset.i][1]()); DLGOPT = opts; }
let DLGOPT = [];
function talk() { if (!PS.talked) { PS.talked = true; questEvent('talk'); } openPanel('dlg'); say(DLG.hello); }
H.prompt.addEventListener('click', () => talk());
const WARES = () => [{ id: 'pot', n: 'Healing Draught', d: 'Restores Life. You can carry nine.', icon: potionIcon(), price: 35 + PS.level * 3 },
  { id: 'arms', n: 'Sealed Reliquary — Arms', d: 'A random weapon, Magic or better.', icon: itemIcon({ base: 'weapon', v: 0, rar: 2 }), price: 220 + PS.level * 30, base: 'weapon' },
  { id: 'armor', n: 'Sealed Reliquary — Armor', d: 'A random piece of armor, Magic or better.', icon: itemIcon({ base: 'chest', v: 1, rar: 2 }), price: 180 + PS.level * 25, base: () => pick(['helm', 'chest', 'gloves', 'boots']) },
  { id: 'jewel', n: 'Sealed Reliquary — Jewelry', d: 'A random ring or amulet, Magic or better.', icon: itemIcon({ base: 'ring', v: 0, rar: 2 }), price: 260 + PS.level * 30, base: () => pick(['ring', 'amulet']) }];
function buy(w, row) { if (PS.gold < w.price) { uiSnd.deny(); say(DLG.poor); row.classList.remove('shake'); void row.offsetWidth; row.classList.add('shake'); return; }
  if (w.id === 'pot') { if (PS.potions >= 9) { feed('You cannot carry more draughts', '#ff8a6a'); uiSnd.deny(); return; } PS.gold -= w.price; PS.potions++; uiSnd.gold(); feed('Bought a Healing Draught', '#ff8a6a'); }
  else { if (!INV.includes(null)) { feed('Your pack is full', '#ff5b4d'); uiSnd.deny(); return; } PS.gold -= w.price; const r = RS(); const rar = r < 0.08 ? 3 : r < 0.4 ? 2 : 1; const it = rollItem(PS.level + Math.max(1, wave) + 1, 0, typeof w.base === 'function' ? w.base() : w.base, rar); if (it.rar < rar) it.rar = rar; addToInv(it); uiSnd.gold(); if (it.rar === 3) uiSnd.legend(); feed('The reliquary opens: ' + it.name, RAR[it.rar].c); }
  renderShop(); save(); }
function sellAt(i) { const it = INV[i]; if (!it) return; const go = () => { INV[i] = null; PS.gold += sellValue(it); uiSnd.gold(); feed(`Sold ${it.name} for ${fmt(sellValue(it))} gold`, '#f0d38b'); hideTip(); renderShop(); save(); };
  if (it.rar >= 2) confirmBox('Sell Item', `Sell <b style="color:${RAR[it.rar].c}">${it.name}</b> for <span class="coin"></span>${fmt(sellValue(it))} gold?`, go, 'Sell'); else go(); }
const sgrid = $('#sgrid'); const scells = []; for (let i = 0; i < INV_N; i++) { const c = mkEl('div', 'cell', '<div class="it"></div>'); c.dataset.i = i; sgrid.appendChild(c); scells.push(c); }
sgrid.addEventListener('click', e => { const c = e.target.closest('.cell'); if (c) sellAt(+c.dataset.i); });
sgrid.addEventListener('pointerover', e => { const c = e.target.closest('.cell'); if (c && INV[+c.dataset.i]) showItemTip(INV[+c.dataset.i], c, { compare: true, hint: 'CLICK TO SELL' }); });
sgrid.addEventListener('pointerout', hideTip);
$('#sjunk').onclick = () => { let g = 0, n = 0; INV.forEach((it, i) => { if (it && it.rar === 0) { g += sellValue(it); n++; INV[i] = null; } }); if (!n) { feed('No common items to sell', '#a48e68'); return; } PS.gold += g; uiSnd.gold(); feed(`Sold ${n} common item${n > 1 ? 's' : ''} for ${fmt(g)} gold`, '#f0d38b'); renderShop(); save(); };
function renderShop() { $('#sgold').textContent = fmt(PS.gold); INV.forEach((it, i) => setCell(scells[i], it)); const W = $('#wares'); W.innerHTML = '';
  for (const w of WARES()) { const row = mkEl('div', 'ware' + (PS.gold < w.price ? ' poor' : ''), `<div class="cell"><div class="it" style="background-image:url(${w.icon})"></div></div><div><b>${w.n}</b><i>${w.d}</i></div><div class="pr"><span class="coin"></span>${fmt(w.price)}</div>`); row.onclick = () => buy(w, row); W.appendChild(row); } }

// ---------------- death
$('#drev').onclick = () => revive(); $('#dquit').onclick = () => toTitle();
// Back to the title in place (user 12-11: declining to continue after a death loaded the whole game again). The game is saved, the field is cleared
// (enemies, orbs, loot), the hero stands up where the title shows him, and the title's Continue / New Vigil start from the save as on a fresh load.
let bootPos = null, bootRy = 0;
function toTitle() { save(); for (const n of [...openP]) closePanel(n, true); const Pl = player;
  for (const e of [...enemies]) e.remove(); enemies.length = 0; for (const b of orbs) scene.remove(b.o); orbs.length = 0; boss = null; bossEl.style.display = 'none';
  for (const L of [...LOOT]) removeLoot(L); walkTo = null; BUFFS.length = 0; uiDirty.buffs = true;
  Pl.hp = Pl.maxHp; Pl.mana = ST.maxMana; Pl.set('idle'); Pl.play('Unsheathed Idle', true, 0.3); Pl.iframe = 0; if (bootPos) { Pl.pos.copy(bootPos); Pl.root.rotation.y = bootRy; } deadT = -1;
  wave = 0; waveLeft = 0; waveTimer = 1.5; banner('', 0.01); started = false; titleOn = true; document.body.classList.add('title'); refreshTitle();
  const T = $('#title'); T.classList.remove('out'); T.classList.add('on'); uiDirty.all = true; }

// ---------------- render table
const RENDER = { inv: renderInv, char: renderChar, skill: renderSkills, quest: renderQuestLog, map: drawMap, set: renderSettings, dlg: dlgOptions, shop: renderShop };

// ---------------- keyboard
addEventListener('keydown', e => { const k = keyOf(e); if (titleOn) { if (k === 'escape') { const top = [...openP].pop(); if (top) closePanel(top); } return; } if (!started || AUTO) return;
  if (openP.has('dead')) return;
  if (openP.has('dlg') && /^[1-5]$/.test(k)) { DLGOPT[+k - 1]?.[1](); return; }
  if (openP.has('conf') && k === 'enter') { $('#cfy').click(); return; }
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
function refreshTitle() { const d = readSave(); $('#tcont').disabled = !d; $('#tcinfo').textContent = d ? `· LEVEL ${d.PS.level} · ${ordinal(d.wave).toUpperCase()} TOLLING` : ''; }
function beginPlay(cont) { const d = cont && readSave(); if (d) loadSave(d); else { newGame(); wave = 0; waveLeft = 0; waveTimer = 1.5; }
  sfxOn(); ambience(); applyAudio(); titleOn = false; document.body.classList.remove('title'); $('#title').classList.add('out'); setTimeout(() => $('#title').classList.remove('on'), 800);
  camPos.copy(camera.position); camLook.copy(titleLook); camInit = true; started = true; banner(d ? 'THE VIGIL RESUMES' : 'THE FALLEN RISE', 1.8); uiDirty.all = true; if (!d) setTimeout(() => feed('Speak with the Stone King, west of the altar', '#f0cf86'), 2500); save(); }
$('#tcont').onclick = () => beginPlay(true);
$('#tnew').onclick = () => { if (readSave()) confirmBox('New Vigil', 'Begin a new vigil? Your saved progress will be overwritten.', () => beginPlay(false), 'Begin'); else beginPlay(false); };
$('#tset').onclick = () => { sfxOn(); applyAudio(); openPanel('set'); }; $('#tcred').onclick = () => openPanel('cred');
function uiBoot() { bootPos = player.pos.clone(); bootRy = player.root.rotation.y; newGame(); if (AUTO) { PS.potions = 9; } if (!started) document.body.classList.add('title');
  // pre-compile the direct-to-screen portrait path while the loading screen is still up
  renderPortrait($('#dollc'), 172, 250, player.pos.clone().add(V3(0, 1.3, -4)), player.pos.clone().add(V3(0, 1, 0)), 30);
  { const bm = new THREE.Mesh(beamGeo, beamMat(RAR[2].c3)); bm.position.copy(player.pos); scene.add(bm); renderer.compile(scene, camera); scene.remove(bm); }
  const ld = $('#load'); ld.style.transition = 'opacity .8s'; ld.style.opacity = 0; setTimeout(() => ld.remove(), 850);
  if (!started) { titleOn = true; refreshTitle(); $('#title').classList.add('on'); } else { uiDirty.all = true; }
  if (IS_TOUCH) document.body.classList.add('touch'); }
const UIDBG = { port(a, b, c, d, e, f) { const cv = document.createElement('canvas'); cv.width = cv.height = 240; renderPortrait(cv, 120, 120, V3(a, b, c), V3(d, e, f), 28); return cv.toDataURL(); }, setNpcCam(a, b, c, d, e, f) { NPCCAM = V3(a, b, c); NPCLOOK = V3(d, e, f); }, PS, INV, EQ, ST, open: openPanel, close: closePanel, gainXP, give(n = 8, minR = 0) { for (let i = 0; i < n; i++) addToInv(rollItem(PS.level + 3, 0.1, null, minR)); }, drop(n = 4, minR = 0) { for (let i = 0; i < n; i++) dropItem(player.pos, rollItem(PS.level + 3, 0.1, null, minR)); }, dropAt(x, z, n = 3) { const p = V3(x, 0, z); for (let i = 0; i < n; i++) dropItem(p, rollItem(PS.level + 3, 0.1, null, i % 4)); spawnLoot(p, { kind: 'gold', amt: 57 }); spawnLoot(p, { kind: 'potion' }); }, talk, toast, feed, addBuff, recalc, floorGlow, begin: beginPlay, get title() { return titleOn; } };
