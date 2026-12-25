/* What is left to do when the last quest is done (12-25; until now wave 9 ended every quest and only the counter went on).
   1. The King's oaths: he offers three of six, the hero swears one. Each lays a hardship on the fight that really changes it, asks for a deed, and pays when it is kept; dying breaks it.
      Every oath kept is cut into his stone: +1 % damage and +15 life for good, twenty times at most, so there is something to climb for without the numbers running away.
   2. A ledger of all thirteen bosses (a quest of its own, 13 names to strike out).
   The offer is made from the count of oaths sworn, not from chance, so closing the window does not deal new ones. Saved in PS.vow and PS.bk; a save without them loads as before. ?nooath leaves it all out */
const VOWON = !Q.has('nooath');
const VOWS = {
  dry: { n: '메마른 맹세', h: '물약을 마실 수 없다', no: '메마른 맹세 — 물약을 마실 수 없습니다', k: 'wave', need: r => 3 + Math.min(2, r >> 2) },
  glass: { n: '갈라진 갑옷의 맹세', h: '받는 피해가 40% 늘어난다', k: 'kills', need: r => 70 + Math.min(70, r * 10) },
  hush: { n: '침묵의 맹세', h: '스킬을 쓸 수 없다', no: '침묵의 맹세 — 스킬을 쓸 수 없습니다', k: 'lord', need: r => 1 + Math.min(1, r >> 3) },
  hunt: { n: '사냥꾼의 맹세', h: '이름난 망자가 네 배 자주 일어난다', k: 'elite', need: r => 8 + Math.min(8, r) },
  swift: { n: '빠른 종의 맹세', h: '망자가 20% 빠르게 움직이고 더 자주 친다', k: 'wave', need: r => 3 + Math.min(2, r >> 2) },
  fire: { n: '불비의 맹세', h: '불덩이가 세 배 자주 떨어진다', k: 'wave', need: r => 3 + Math.min(2, r >> 2) } };
const VOWG = { wave: n => `웨이브 ${n}개를 끝까지 버티기`, kills: n => `망자 ${n}명 처치`, lord: n => `우두머리 ${n}명 처치`, elite: n => `이름난 망자 ${n}명 처치` }, VOWMAX = 20;
const vowS = () => { const v = PS.vow && typeof PS.vow === 'object' ? PS.vow : (PS.vow = {}); if (!(v.n >= 0)) v.n = 0; if (!(v.c >= 0)) v.c = 0; if (v.id && !VOWS[v.id]) v.id = null; return v; };   // n kept, c sworn, id / p / need the one that stands
const vowOpen = () => VOWON && qState('q4').st === 'done', vowIs = k => VOWON && !!PS.vow && PS.vow.id === k, vowMarks = () => VOWON && PS.vow ? Math.min(VOWMAX, PS.vow.n || 0) : 0;
// three of the six, a different three each time one has been sworn; every oath comes round three times in six
const VOWDEAL = [['dry', 'glass', 'hunt'], ['hush', 'swift', 'fire'], ['glass', 'hunt', 'swift'], ['dry', 'hush', 'fire'], ['hunt', 'fire', 'glass'], ['swift', 'dry', 'hush']], vowOffer = () => VOWDEAL[vowS().c % 6];
const vowPay = () => { const r = vowS().n; return { gold: 300 + PS.level * 50 + Math.min(20, r) * 40, xp: Math.round(xpNeed(PS.level) * 0.12), rar: r % 3 === 2 ? 3 : 2 }; };
const vowPayT = P => `<span class="coin"></span>${fmt(P.gold)} · <span style="color:${RAR[P.rar].c}">${RAR[P.rar].n} 아이템</span>${vowS().n < VOWMAX ? ' · 각인' : ''}`;
function vowTake(k) { const v = vowS(); if (!vowOpen() || v.id || !VOWS[k]) return; Object.assign(v, { id: k, p: 0, need: VOWS[k].need(v.n), on: false, c: v.c + 1 }); uiDirty.buffs = uiDirty.quests = true; const p = player.pos.clone();
  sfx.toll(62, 0.3, 5, 0.6); cinderAt(p.clone().add(V3(0, 0.3, 0)), 26, 1.6, 3, 1.5, 0.8); feed(`${VOWS[k].n}: ${VOWS[k].h}`, '#e8b48a'); save(); }
function vowEnd() { const v = vowS(); v.id = null; v.p = 0; v.on = false; uiDirty.buffs = uiDirty.quests = true; }
function vowEvent(k, n = 1) { const v = PS.vow; if (!VOWON || !v || !v.id || VOWS[v.id].k !== k) return; v.p = Math.min(v.need, v.p + n); uiDirty.buffs = uiDirty.quests = true; if (v.p >= v.need) vowKept(); }
// a wave counts when it was sworn before its bell and the next bell comes: one that was half over, or loaded again, does not
function vowWave() { const v = PS.vow; if (!VOWON || !v || !v.id) return; const was = v.on; v.on = true; if (was) vowEvent('wave'); }
function vowKept() { const v = vowS(), D = VOWS[v.id], P = vowPay(), mk = v.n < VOWMAX; v.n++; vowEnd(); PS.gold += P.gold; const it = rollItem(PS.level + Math.max(1, Math.ceil(wave / 2)), 0, P.rar === 3 ? pick(['weapon', 'helm', 'chest', 'gloves', 'boots', 'ring', 'amulet']) : null, P.rar); if (!addToInv(it)) dropItem(player.pos, it);
  if (mk) { const f = player.hp / player.maxHp; recalc(); player.hp = Math.max(1, player.maxHp * f); }
  const p = player.pos.clone(); sfx.toll(98, 0.3, 5, 0.7); uiSnd.legend(); burst(p.clone().add(V3(0, 0.4, 0)), 46, new THREE.Color(2.0, 1.2, 0.45), 2, 6, 1.4, -2); cinderAt(p.clone().add(V3(0, 0.4, 0)), 40, 2, 4.5, 1.7, 1); puff(p, 8, 1.8, 0.9); flash(p.clone().add(V3(0, 2, 0)), 0xffc070, 16, 0.6);
  toast('맹세를 지켰다', D.n, `골드 +${fmt(P.gold)} · ${RAR[it.rar].n} 아이템${mk ? ` · 돌의 각인 ${v.n}/${VOWMAX}` : ''}`); if (mk) feed('돌의 각인: 피해 +1%, 최대 체력 +15', '#f0cf86'); gainXP(P.xp); save(); }
function vowBreak() { if (!VOWON || !PS.vow || !PS.vow.id) return ''; const n = VOWS[PS.vow.id].n; vowEnd(); return `<br>${n}가 깨졌다.`; }
let vowDn = -9e9; function vowDeny(k) { if (!vowIs(k)) return false; const t = performance.now(); if (t - vowDn > 900) { vowDn = t; uiSnd.deny(); feed(VOWS[k].no, '#ff8a6a'); } return true; }
const vowElite = () => vowIs('hunt') ? 0.3 : 0.075, vowFire = () => vowIs('fire') ? 0.34 : 1, vowHurt = () => vowIs('glass') ? 1.4 : 1;
function vowSpawn(e) { if (vowIs('swift')) { e.spd *= 1.2; if (!(e.atkK > 1.2)) e.atkK = 1.2; } }
// ---- at the stone: he asks, the hero picks
function vowTalk() { const v = vowS(), back = ['다른 이야기를 하자.', () => { say(DLG.hello); dlgOptions(); }];
  if (v.id) { const D = VOWS[v.id]; say(`“네 입으로 ${D.n}를 했다. ${D.h}. 돌은 잊지 않는다.”`); dlgSet([[`이 맹세를 거두겠다. <small>${VOWG[D.k](v.need)} · ${v.p}/${v.need}</small>`, vowDrop], back]); return; }
  say(v.n ? `“${v.n}번의 맹세가 내 몸에 새겨져 있다. 이번에는 무엇을 걸겠느냐?”` : '“파수는 끝나지 않는다. 그러나 맹세한 자의 파수는 다르다. 스스로 짐을 지고 지켜 내라. 그러면 네 이름을 내 몸에 새기고, 그 힘을 나누어 주마.”');
  const P = vowPay(); dlgSet([...vowOffer().map(k => { const D = VOWS[k]; return [`${D.n} <small>${D.h}. ${VOWG[D.k](D.need(v.n))} — ${vowPayT(P)}</small>`, () => { vowTake(k); say('“들었다. 죽으면 맹세도 함께 죽는다. 가라.”'); dlgSet([['가겠다.', () => closePanel('dlg')]]); }]; }), back]); }
function vowDrop() { confirmBox('맹세 거두기', `<b>${VOWS[vowS().id]?.n || ''}</b>를 거둘까요? 지금까지 한 것은 사라지고, 벌은 없습니다.`, () => { vowEnd(); save(); feed('맹세를 거두었습니다', '#a48e68'); if (openP.has('dlg')) vowTalk(); if (openP.has('quest')) renderQuestLog(); }, '거두기'); }
// ---- the ledger
const LEDGER = ['fknight', 'gwarden', 'gchoir', 'gflag', 'gbell', 'gbloat', 'ghang', 'gwax', 'gcrow', 'ghoulking', 'abbot', 'exec', 'geater', 'gdig'], ledName = id => id === 'fknight' ? '잊혀진 기사' : MB[id].n;
const LEDN = (LEDGER.every(id => id === 'fknight' || MB[id]) ? '열네' : '열세') + ' 개의 이름';
if (VOWON) QUESTS.push({ id: 'q5', n: LEDN, d: '돌의 왕은 자신과 함께 묻힌 우두머리들의 이름을 모두 기억한다. 종소리에 불려 나오는 그들을 하나씩 쓰러뜨려, 돌에 새겨진 이름을 모두 지워라.', led: true,
  obj: LEDGER.filter(id => id === 'fknight' || MB[id]).map(id => ({ t: ledName(id), k: 'led:' + id, need: 1 })), rw: { xp: 12000, gold: 6000, item: 3 }, after: 'q4' });
function ledKill(e) { if (!VOWON) return; const id = e.boss ? 'fknight' : e.mb && e.mbId; if (!id) return; const B = PS.bk && typeof PS.bk === 'object' ? PS.bk : (PS.bk = {}); B[id] = (B[id] || 0) + 1; questEvent('led:' + id); vowEvent('lord'); }
const ledSeen = () => { if (VOWON && PS.bk && qState('q5').st === 'active') for (const id of LEDGER) if (PS.bk[id]) questEvent('led:' + id); };   // names struck out before the quest was given count
// a save whose last quest was done before there was a next one
function vowLoad() { if (!VOWON) return; if (PS.vow) vowS().on = false; if (qState('q4').st === 'done' && qState('q5').st === 'locked') { qState('q5').st = 'active'; setTimeout(() => feed(`새 퀘스트: ${LEDN} · 돌의 왕이 맹세를 기다립니다`, '#f0cf86'), 2500); }
  const q = qState('q5'), O = LEDGER.filter(id => id === 'fknight' || MB[id]); if (q.p.length !== O.length) q.p = O.map(id => q.st === 'done' || q.st === 'active' && PS.bk && PS.bk[id] ? 1 : 0);   // a save from before a name was added kept its marks by place: they are read again by name
  ledSeen(); }
// ---- quest log page of the oaths, and the mark beside the buffs
function vowPage() { const v = vowS(), D = v.id && VOWS[v.id], m = vowMarks(); $('#qdet').innerHTML = `<div class="lbl">${D ? '지고 있는 맹세' : '맹세 없음'}</div><h3>${D ? D.n : '돌의 맹세'}</h3><p>${D ? D.h + '. 죽으면 맹세가 깨진다.' : '납골당 제단 서쪽의 돌의 왕에게 말을 걸어 맹세를 고를 수 있다. 맹세마다 고난이 하나씩 따르고, 지켜 내면 보상과 함께 이름이 돌에 새겨진다.'}</p>`
    + (D ? `<div class="qo">${VOWG[D.k](v.need)}<span class="num">${v.p}/${v.need}</span></div>` : '') + `<div class="rule" style="margin:16px 0 10px"></div>` + (D ? `<div class="lbl">보상</div><p class="rw" style="font-family:var(--ft);font-size:13px">${vowPayT(vowPay())}</p>` : '')
    + `<div class="lbl">돌의 각인</div><p class="rw" style="font-family:var(--ft);font-size:13px">지킨 맹세 ${v.n} &nbsp;·&nbsp; 각인 ${m}/${VOWMAX} &nbsp;·&nbsp; 피해 +${m}%, 최대 체력 +${m * 15}</p>` + (D ? '<button class="btn sm" id="vowx">맹세 거두기</button>' : ''); const b = $('#vowx'); if (b) b.onclick = vowDrop; }
if (VOWON) BUFF_DEF.vow = { get n() { const v = vowS(); return v.id ? VOWS[v.id].n : ''; }, get d() { const v = vowS(); return v.id ? `${VOWS[v.id].h}.<br>${VOWG[VOWS[v.id].k](v.need)} · ${v.p}/${v.need}` : ''; }, kind: '맹세' };
function vowMark() { const v = PS.vow; if (!VOWON || !v || !v.id) return; const d = mkEl('div', 'bf vow', `<b>${v.p}/${v.need}</b>`); d.style.backgroundImage = `url(${skillIcon('vow')})`; d.dataset.buff = 'vow'; H.buffs.appendChild(d); }
