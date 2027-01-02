// 12-13 UI step 4 (user 12-12 22:21: the panels' insides are code-drawn gradients): a painted tile (Magnific, 512 px, darkened to the old fill's brightness) under every panel's grain and shading; ?ptex=iron|leather|slate|none to compare
{ const t = Q.get('ptex'); if (t && /^(iron|leather|slate|none)$/.test(t)) document.documentElement.style.setProperty('--ptex', t === 'none' ? 'none' : 'url(assets/ui/bg_' + t + '.webp)'); }   // iron (sooty blackened plate) by default: warm like the bronze trim and the hammered frame
// ================================================================ RPG SYSTEMS: stats · items · loot · xp · skills · quests · buffs · save
const LS = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }, del(k) { try { localStorage.removeItem(k); } catch (e) { } } };
const SETS = !Q.has('nosets');   // 12-22: the two full armour sets (ash pilgrim, mourning knight). 12-24 (user DM 20:32: put the finished armours in): in the game by default, with the templar and mail suits and the gold rim; ?nosets, ?notempl, ?nomail, ?rim=0 give the old state
const SET_KEY = 'ashenvale.settings.v1', TRY_W = { sword: 0, mace: 5, scythe: 9, dual: 12, flail: 16, axe: 20, spear: 23 }[Q.get('try')], SAVE_KEY = 'ashenvale.save.v1' + (TRY_W === undefined ? '' : '_try');
const SET_DEF = { master: 0.8, sfx: 1, amb: 0.7, music: 0.6, shake: 1, nums: true, bars: true, foebar: 'elite', minimap: true, sellR: [1, 0, 0], autoSell: 0, fps: false, nearcam: false, uiScale: 1, maxres: false, rumble: true };
const SETTINGS = Object.assign({}, SET_DEF, (() => { try { const o = JSON.parse(LS.get(SET_KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } })());   // a damaged settings entry must not stop the game from starting
if (SETTINGS.bars === false) { SETTINGS.foebar = 'off'; SETTINGS.bars = true; } if (!/^(off|elite|all)$/.test(SETTINGS.foebar)) SETTINGS.foebar = 'elite';   /* K145: the old on/off switch became three steps; who had it off keeps it off */
const saveSettings = () => LS.set(SET_KEY, JSON.stringify(SETTINGS));
let vignHit = 0; const uiDirty = { all: true };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const mkEl = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const _fmtC = new Map(); const fmt = n => { n = Math.round(n); let s = _fmtC.get(n); if (s === undefined) { if (_fmtC.size > 4000) _fmtC.clear(); _fmtC.set(n, s = n.toLocaleString('en-US')); } return s; };   // the HUD asks for the same few numbers every frame
const pick = a => a[Math.floor(RS() * a.length)];
const lerpN = (a, b, t) => a + (b - a) * t;

// ---------------- audio routing (master / effects / ambience) + UI sounds
function applyAudio() { if (!AC || !AC._mg) return; AC._mg.gain.value = SETTINGS.master; AC._sg.gain.value = SETTINGS.sfx; AC._ag.gain.value = SETTINGS.amb; if (AC._mug) AC._mug.gain.value = SETTINGS.music * 0.5; if (AC._sw) { AC._sw.gain.value = SETTINGS.sfx; AC._aw.gain.value = SETTINGS.amb; } }
// interface sounds: Magnific takes in the same dark, dry set as the game sounds (assets/sfx/ui_*); hover stays silent
const uiSnd = {
  open: () => snd('ui_open', 0.35, 1, 0.05), close: () => snd('ui_close', 0.3, 1, 0.05),
  click: () => snd('ui_click', 0.25, 1, 0), hover: () => { },
  equip: () => snd('ui_equip', 0.5, 1, 0.08),
  gold: () => snd('ui_gold', 0.4, 1, 0.05),
  pickup: () => snd('ui_pickup', 0.4, 1, 0.05),
  legend: () => snd('ui_legend', 0.6, 1, 0.3),
  deny: () => snd('ui_deny', 0.5, 1, 0),
  potion: () => snd('ui_potion', 0.5, 1, 0.05),
  level: () => snd('ui_level', 0.6, 1, 0.3),
  quest: () => snd('ui_quest', 0.55, 1, 0.3),
  bell: () => toll(98, 0.2, 6, 0.55),
  page: () => snd('ui_page', 0.6, 1, 0.05) };

// ---------------- player state
const ECON = { gold: 0, potion: 0, item: [0, 0, 0, 0], xp: 0 };   // drop and experience tallies for the balance probe (gbalance.js), never shown
const PS = { level: 1, xp: 0, gold: 0, potions: 3, pts: 0, kills: 0, wraiths: 0, bosses: 0, bestWave: 0, deaths: 0, time: 0, talked: false,
  skills: { strike: 1, s1: 1, s2: 1, s3: 1, trance: 0, exec: 0, font: 0, storm2: 0, oath: 0, iron: 0, quake2: 0, vigil: 0 }, q: {} };
// Economy (12-13, user DM 02:54 "items, gold, skills and experience fill too fast"; research and numbers in DARK_FANTASY_ECONOMY_BALANCE.md). Measured over 20
// minutes of autopilot: level 10 at 2.6 min and 28 at 20 min, 25 items a minute with 2 legendaries a minute, 100,000 gold against 500-1,000 gold prices.
// Now: early levels still come every minute or so, level 10 at about 8-12 minutes (Diablo IV's benchmark), drops are fewer and each one counts more (Loot
// Reborn), legendaries are an event, gold buys something. ?econold plays the old numbers for comparison.
const ECO_OLD = Q.has('econold');
const xpNeed = ECO_OLD ? L => Math.round(90 * Math.pow(L, 1.6)) : L => Math.round(120 * L * L);
const INV_N = 60, INV = new Array(INV_N).fill(null);
const wcOf = it => !it || it.base !== 'weapon' || !(it.v >= 5) ? 'gs' : it.v < 9 ? 'mace' : it.v < 12 ? 'scythe' : it.v < 16 ? 'dual' : it.v < 20 ? FL_ON ? 'flail' : 'dual' : it.v < 23 ? AX_ON ? 'axe' : 'gs' : it.v < 26 ? SPR_ON ? 'spear' : 'gs' : !BOW_ON ? 'gs' : it.v < 29 ? 'bow' : 'xbow';   // (12-23: v 12-15 dual blades)   // weapon kind from the name index: old saves (v 0-4) stay greatswords
const WC_NAME = { gs: '양손검', mace: '양손 철퇴', scythe: '전쟁 낫', dual: '쌍검', flail: '사슬 철퇴', axe: '투척 도끼', spear: '장창', bow: '장궁', xbow: '쇠뇌' };
const WC_TRAIT = { gs: '기세 — 1·2타가 모두 맞으면 3타 피해 +30 %, 더 멀리 날림', mace: '갑옷 균열 — 맞힐 때마다 6초간 받는 피해 +12 % (최대 3번), 쉽게 비틀거림 · 방패를 깸', scythe: '거두기 — 맞힌 적을 앞으로 끌어옴 (3타는 끝까지, 무거운 적 제외)', dual: '난무 — 좌우 번갈아 빠른 4연타 뒤 한 바퀴 돌아 두 칼 교차베기 (두 칼이 따로 맞힘)', flail: '원심력 — 쉬지 않고 이어 휘두를수록 피해 +12 %, 사슬이 더 길게 뻗음 (최대 3번) · 3타는 쇠공을 멀리 던져 내리찍고 가벼운 적을 끌어옴 · 방패를 깸', axe: '귀환 — 3타는 도끼를 던져 앞의 적을 모두 꿰뚫고, 돌아오는 길에 한 번 더 벰 (피해 60 %) · 2타는 갈고리로 가벼운 적을 끌어당김 · 회오리베기 끝에 도끼가 크게 한 바퀴 돌며 벰', spear: '창끝 — 멀리서 창끝으로 맞힌 적은 피해 +35 % · 3타는 가벼운 적을 꿴 채로 밀고 나감', bow: '원거리 — 화살이 멀리 날아갈수록 피해 +30 %까지 · 3타는 힘껏 당겨 한 줄로 선 적을 모두 꿰뚫음', xbow: '원거리 — 가까울수록 피해 +25 %까지, 1·2타는 두 명을 꿰뚫음 · 3타는 볼트 세 발을 부채꼴로 쏘고 그 반동으로 물러남' };   // W4 (12-12): what the weapon alone does (strikeE in tpl.html)
const SLOTS = ['helm', 'amulet', 'chest', 'gloves', 'weapon', 'ring1', 'ring2', 'boots'];
// 12-23: the basic attack's text and damage line follow the weapon worn (it always said the greatsword's three strikes, also for the mace, scythe and dual blades).
// The damage numbers are the strike table's averages (for the greatsword the same 119 / 131 / 258 as before). The heavy strike gives 피의 갈망 when it hits.
const ATK_TXT = { gs: '대검으로 세 번 연속 벱니다. 세 번째는 묵직한 내려베기로, <b>피의 갈망</b>(공격 속도 +15%)을 얻습니다.', mace: '철퇴로 세 번 연속 내려칩니다. 세 번째는 묵직한 내려치기로, <b>피의 갈망</b>(공격 속도 +15%)을 얻습니다.',
  scythe: '낫으로 세 번 연속 휩씁니다. 세 번째는 넓게 휩쓰는 베기로, <b>피의 갈망</b>(공격 속도 +15%)을 얻습니다.', dual: '쌍검으로 좌우 번갈아 네 번 빠르게 벤 뒤, 다섯 번째에 한 바퀴 돌며 두 칼로 교차베기를 해 <b>피의 갈망</b>(공격 속도 +15%)을 얻습니다.',
  flail: '쇠공을 옆으로 크게 후려친 뒤, 머리 위로 돌려 둘레를 모두 휩쓸고, 세 번째에 사슬 끝까지 던져 땅을 내리찍어 <b>피의 갈망</b>(공격 속도 +15%)을 얻습니다.',
  axe: '도끼로 내리찍고, 갈고리처럼 걸어 끌어당긴 뒤, 세 번째에 도끼를 멀리 던져 <b>피의 갈망</b>(공격 속도 +15%)을 얻습니다. 도끼는 돌아와 손에 잡힙니다.',
  spear: '창으로 곧게 찌르고, 창대를 크게 휘둘러 밀쳐낸 뒤, 세 번째에 창을 앞세워 돌진해 <b>피의 갈망</b>(공격 속도 +15%)을 얻습니다.',
  bow: '빠르게 두 발을 쏜 뒤, 세 번째에 시위를 끝까지 당겨 줄지어 선 적을 모두 꿰뚫고 <b>피의 갈망</b>(공격 속도 +15%)을 얻습니다. 멀리서 맞힐수록 강합니다.', xbow: '묵직한 볼트를 한 발씩 두 번 쏜 뒤, 세 번째에 세 발을 한꺼번에 쏘아 <b>피의 갈망</b>(공격 속도 +15%)을 얻습니다. 가까이서 맞힐수록 강합니다.' };
const SLOT_NAME = { helm: '투구', amulet: '목걸이', chest: '갑옷', gloves: '장갑', weapon: '양손검', ring1: '반지', ring2: '반지', boots: '장화' };
const EQ = Object.fromEntries(SLOTS.map(s => [s, null]));
player.mana = 100;

// ---------------- items
const RAR = [{ n: '일반', c: '#cfc6b4', c3: new THREE.Color(0.85, 0.8, 0.7) }, { n: '마법', c: '#8fa7c4', c3: new THREE.Color(0.42, 0.6, 1.05) },
  { n: '희귀', c: '#d9b45e', c3: new THREE.Color(1.7, 1.15, 0.4) }, { n: '전설', c: '#d4562e', c3: new THREE.Color(2.3, 0.55, 0.14) }];   // bone / oxidised steel / candle gold / blood ember
// 12-27 (K126): ten makes of armour. ARMK says which make a kind (v) of a slot is; each make has its own weight and its own small virtue (calcStats, itemTip) and, worn together, its own set bonus (ARMSETS). ?nosuit: the older kinds only
const SUITS_ON = !new URLSearchParams(location.search).has('nosuit'), ARMK = { helm: ['templ', 'mail', 'bone', 'king', 'ash', 'mourn', 'gild', 'crow', 'blood', 'wolf'], chest: ['mail', 'king', 'bone', 'templ', 'ash', 'mourn', 'gild', 'crow', 'blood', 'wolf'],
  gloves: ['mail', 'templ', 'bone', 'ash', 'mourn', 'gild', 'crow', 'blood', 'wolf', 'king'], boots: ['mail', 'bone', 'templ', 'ash', 'mourn', 'gild', 'crow', 'blood', 'wolf', 'king'] };
// a: armour of a new piece against the plain make; add: what the wearer gets for each piece; late: found only from this item level on
const ARMT = { mail: { a: 1, add: { maxMana: 10 }, t: '가벼운 사슬: 최대 마나 +10' }, templ: { a: 1.12, add: { regen: 2 }, t: '축성된 판금: 초당 체력 회복 +2' }, king: { a: 1.25, add: { move: -1.5 }, t: '무거운 왕의 판금: 방어력이 높지만 이동 속도 -1.5%' }, bone: { a: 0.92, add: { lifeHit: 2 }, t: '굶주린 뼈: 적중 시 체력 회복 +2' }, ash: { a: 1, add: { regen: 2 }, t: '식지 않는 재: 초당 체력 회복 +2' },
  mourn: { a: 0.95, add: { crit: 1 }, t: '상복의 칼날: 치명타 확률 +1%' }, gild: { a: 1.1, add: { gold: 5 }, t: '금빛 세공: 금화 획득 +5%', late: 6 }, crow: { a: 0.75, add: { move: 2, aspd: 1 }, t: '가벼운 가죽: 방어력은 낮지만 이동 속도 +2%, 공격 속도 +1%' }, blood: { a: 0.95, add: { dmgPct: 2 }, t: '피의 맹세: 피해 +2%', late: 6 }, wolf: { a: 1.1, add: { maxHp: 25 }, t: '두꺼운 털가죽: 최대 체력 +25' } };
const armKind = it => SUITS_ON && it && ARMK[it.base] ? ARMK[it.base][it.v] || null : null;
const BASES = {
  weapon: { cat: 'weapon', names: ['대검', '플랑베르주', '처형인의 검', '클레이모어', '무덤 가르개', '철퇴', '플랜지 철퇴', '모닝스타', '파문의 망치', '전쟁 낫', '수확자의 낫', '묘지기의 낫', '상복의 쌍검', '참회자의 송곳니', '무덤지기의 쌍날', '피의 쌍둥이', ...(FL_ON || AX_ON || SPR_ON || BOW_ON ? ['사슬 철퇴', '가시 향로', '종지기의 추', '참회의 쇠공'] : []), ...(AX_ON || SPR_ON || BOW_ON ? ['돌아오는 도끼', '쌍날 도끼', '까마귀 부리'] : []), ...(SPR_ON || BOW_ON ? ['날개창', '갈래창', '묘비 가르개'] : []), ...(BOW_ON ? ['장궁', '까마귀뿔 활', '순교자의 대궁', '공성 쇠뇌', '쌍날개 쇠뇌', '성벽 파쇄기'] : [])] },   // v 0-4 greatswords, 5-8 maces, 9-11 scythes (weapon kinds 12-11), 12-15 dual blades (12-23)
  helm: { cat: 'armor', names: ['통투구', '바서닛', '뿔 달린 면갑', '텅 빈 왕관', '잿빛 순례 두건투구', '상복의 가면투구', ...(SUITS_ON ? ['대성당의 첨탑관', '까마귀 사냥꾼의 부리가면', '피의 맹세 뿔투구', '북문지기의 투구'] : [])], n0: 4, a: 0.8 },
  chest: { cat: 'armor', names: ['사슬 갑옷', '판금 흉갑', '납골당 갑옷', '성전기사 갑주', '잿빛 순례 갑주', '상복의 갑주', ...(SUITS_ON ? ['대성당의 금갑', '까마귀 깃 외투', '피의 맹세 갑주', '늑대 가죽 갑주'] : [])], n0: 4, a: 1.4 },
  gloves: { cat: 'armor', names: ['건틀릿', '강철 손아귀', '뼈 주먹', '잿빛 순례 토시', '상복의 토시', ...(SUITS_ON ? ['대성당의 건틀릿', '까마귀 사냥꾼의 장갑', '피의 맹세 손아귀', '북문지기의 팔갑', '텅 빈 왕의 건틀릿'] : [])], n0: 3, a: 0.55 },
  boots: { cat: 'armor', names: ['사바톤', '무덤 장화', '강철 각반', '잿빛 순례 각반', '상복의 각반', ...(SUITS_ON ? ['대성당의 각반', '까마귀 사냥꾼의 장화', '피의 맹세 각반', '북문지기의 장화', '텅 빈 왕의 각반'] : [])], n0: 3, a: 0.6 },
  ring: { cat: 'jewel', names: ['반지', '가락지', '인장 반지', '고리'] },
  amulet: { cat: 'jewel', names: ['목걸이', '펜던트', '성물함', '호부'] } };
const AFF = {
  dmgPct: { t: v => `피해 +${v}%`, r: [5, 16], s: ['weapon', 'amulet', 'ring', 'gloves'] },
  aspd: { t: v => `공격 속도 +${v}%`, r: [4, 10], s: ['weapon', 'gloves', 'ring', 'amulet'] },
  crit: { t: v => `치명타 확률 +${v}%`, r: [2, 6], s: ['helm', 'gloves', 'ring', 'amulet'] },
  critDmg: { t: v => `치명타 피해 +${v}%`, r: [12, 38], s: ['weapon', 'ring', 'amulet', 'gloves'] },
  armor: { t: v => `방어력 +${v}`, r: [18, 50], s: ['helm', 'chest', 'gloves', 'boots', 'amulet'], flat: 1 },
  maxHp: { t: v => `최대 체력 +${v}`, r: [50, 180], s: ['helm', 'chest', 'boots', 'amulet', 'ring'], flat: 1 },
  maxMana: { t: v => `최대 마나 +${v}`, r: [8, 24], s: ['helm', 'amulet', 'ring', 'chest'] },
  lifeHit: { t: v => `적중 시 체력 회복 +${v}`, r: [4, 12], s: ['weapon', 'gloves', 'ring'], flat: 1 },
  regen: { t: v => `초당 체력 회복 +${v}`, r: [3, 10], s: ['chest', 'helm', 'amulet'], flat: 1 },
  manaHit: { t: v => `적중 시 마나 회복 +${v}`, r: [1, 3], s: ['weapon', 'amulet', 'ring'] },
  cdr: { t: v => `재사용 대기시간 -${v}%`, r: [3, 8], s: ['helm', 'amulet', 'ring'] },
  move: { t: v => `이동 속도 +${v}%`, r: [4, 10], s: ['boots'] },
  gold: { t: v => `골드 획득량 +${v}%`, r: [10, 30], s: ['helm', 'ring', 'amulet', 'boots'] } };
const LEG = {
  storm: { base: 'weapon', name: '화형대의 판결', v: 1, get t() { return skWord('s1', '이', '가') + ' 적 4명에게 더 닿고, 피해가 40% 증가합니다.'; } },
  dervish: { base: 'boots', name: '데르비시의 발걸음', v: 1, get t() { return SK.s2.n + '의 지속시간이 60% 늘어납니다.'; } },
  quake: { base: 'gloves', name: '대지파괴자의 주먹', v: 2, get t() { return SK.s3.n + '의 범위가 40% 넓어지고 피해가 35% 증가합니다.'; } },
  leech: { base: 'ring', name: '피에 굶주린 인장', v: 2, t: '공격으로 입힌 피해의 3%만큼 체력을 회복합니다.' },
  warden: { base: 'amulet', name: '묘지기의 성물함', v: 2, t: '적을 처치할 때마다 모든 스킬의 재사용 대기시간이 0.6초 줄어듭니다.' },
  bulwark: { base: 'chest', name: '깨지지 않는 서약', v: 3, t: '체력이 절반을 넘는 동안 받는 모든 피해가 20% 줄어듭니다.' },
  crown: { base: 'helm', name: '공허의 왕관', v: 3, t: '치명타가 적중하면 마나를 4 회복합니다.' } };
const PRE = ['음산한', '쓰라린', '애도하는', '잿빛', '묘혈의', '역병 든', '잠들지 않는', '축성된', '분노한', '창백한'];
const RW1 = ['뼈', '무덤', '황혼', '잿더미', '공포', '까마귀', '시체', '황야', '공허', '강철', '수의', '망령'];
const RW2 = { weapon: ['비가', '약탈자', '비탄', '칼날', '파멸', '굶주림'], helm: ['얼굴', '응시', '가면', '볏'], chest: ['껍데기', '외피', '방벽', '망토'], gloves: ['손아귀', '주먹', '움켜쥠', '너클'], boots: ['걸음', '행군', '발자국', '길'], ring: ['똬리', '고리', '나선', '매듭'], amulet: ['심장', '눈', '부적', '수호'] };
let itemSeq = 1;
function makeItem(base, rar, ilvl, leg = null) {
  // 12-22 (audit E-1, user 00:43 "세트효과주고 일단 다만들어"): the set kinds sit at the end of the armour names; n0 is the count before them, so a legendary keeps its
  // look (L.v % n0) and drops keep their odds (one RS() call as before) unless ?sets is on, which lets the set pieces drop for testing
  const B = BASES[base], L = leg ? LEG[leg] : null, n0 = B.n0 || B.names.length; let v = L ? L.v % n0 : Math.floor(RS() * (SETS ? B.names.length : n0)); { const K = armKind({ base, v }); if (K && ARMT[K].late > ilvl) v -= base === 'helm' || base === 'chest' ? 6 : 5; }
  const it = { id: itemSeq++, base, rar, ilvl, v, aff: [], isNew: true };
  const rm = [1, 1.08, 1.17, 1.32][rar];
  if (base === 'weapon') it.power = Math.round(100 * (1 + ilvl * 0.075) * rm * (0.92 + RS() * 0.16));
  if (B.a) it.armor = Math.round(30 * B.a * (SUITS_ON ? ARMT[armKind(it)].a : 1) * (1 + ilvl * 0.09) * rm * (0.9 + RS() * 0.2));
  const n = rar === 0 ? 0 : rar === 1 ? 1 + (RS() < 0.5 ? 1 : 0) : rar === 2 ? 3 + (RS() < 0.4 ? 1 : 0) : 4;
  const pool = Object.keys(AFF).filter(k => AFF[k].s.includes(base));
  for (let i = 0; i < n && pool.length; i++) { const k = pool.splice(Math.floor(RS() * pool.length), 1)[0], A = AFF[k]; const sc = A.flat ? 1 + ilvl * 0.06 : 1 + ilvl * 0.015;
    it.aff.push({ k, v: Math.max(1, Math.round(lerpN(A.r[0], A.r[1], RS()) * sc * (rar === 3 ? 1.15 : 1))) }); }
  if (L) { it.leg = leg; it.name = L.name; }
  else if (rar === 0) it.name = (ilvl < 2 && RS() < 0.6 ? pick(['낡은', '녹슨', '이 빠진', '빛바랜']) + ' ' : '') + B.names[v];
  else if (rar === 1) it.name = pick(PRE) + ' ' + B.names[v];
  else it.name = pick(RW1) + '의 ' + pick(RW2[base]);
  return it; }
// 12-12: items saved before the names were Korean keep their English name (a name is made once, when the item drops): on load such a name is made again the
// same way, its words chosen from the item's id instead of the drop stream (the same item always gets the same name; later drops are not shifted).
function koName(it) { if (!it.name || !/[A-Za-z]/.test(it.name)) return; const B = BASES[it.base]; if (!B) return; const h = (it.id * 2654435761) >>> 0, at = (a, k) => a[(h >>> k) % a.length], bn = B.names[(it.v || 0) % B.names.length];
  it.name = it.leg && LEG[it.leg] ? LEG[it.leg].name : it.rar === 0 ? bn : it.rar === 1 ? at(PRE, 3) + ' ' + bn : at(RW1, 5) + '의 ' + at(RW2[it.base] || RW2.weapon, 11); }
function rollRarity(bonus = 0) { if (ECO_OLD) { const r = RS() - bonus; return r < 0.035 ? 3 : r < 0.19 ? 2 : r < 0.55 ? 1 : 0; }
  // the bonus (elites 0.1-0.15, bosses 0.25) was taken off the roll itself, so it moved every threshold at once: an elite's item was legendary 1 time in 6
  const r = RS(), l = 0.015 + bonus * 0.06, ra = l + 0.12 + bonus * 0.4, m = ra + 0.33 + bonus * 0.5; return r < l ? 3 : r < ra ? 2 : r < m ? 1 : 0; }
function rollItem(ilvl, bonus = 0, base = null, minRar = 0) { base = base || pick(['weapon', 'helm', 'chest', 'gloves', 'boots', 'ring', 'amulet', 'weapon', 'chest']);
  const rar = Math.max(minRar, rollRarity(bonus)); let leg = null; if (rar === 3) { const ls = Object.keys(LEG).filter(k => LEG[k].base === base); leg = ls.length ? pick(ls) : null; if (!leg) return rollItem(ilvl, bonus, base, 2); }
  return makeItem(base, rar, ilvl, leg); }
const itemSlotOf = it => it.base === 'ring' ? 'ring' : it.base;
const fitsSlot = (it, s) => it && (s === it.base || (it.base === 'ring' && (s === 'ring1' || s === 'ring2')));
const sellValue = it => Math.round((6 + it.ilvl * 3) * [1, 2.6, 6, 18][it.rar]);
const itemCat = it => BASES[it.base].cat;

// ---------------- derived stats
const ST = { legs: new Set() };
// Armour sets (12-22, user DM 00:43 "세트효과주고 일단 다만들어"): the pieces of one design (kind per slot) give a bonus for 2 and for 4 worn; all real stats,
// added to the gear totals before the derived stats, and shown in the item tooltip (ui_panels.js itemTip).
const ARMSETS = [{ id: 'ash', name: '잿빛 순례', kinds: { helm: 4, chest: 4, gloves: 3, boots: 3 }, b: [[2, { maxHp: 150 }, '최대 체력 +150'], [4, { armor: 60, regen: 8 }, '방어력 +60, 초당 체력 회복 +8']] },
  { id: 'mourn', name: '상복의 기사', kinds: { helm: 5, chest: 5, gloves: 4, boots: 4 }, b: [[2, { crit: 5 }, '치명타 확률 +5%'], [4, { dmgPct: 15, lifeHit: 6 }, '피해 +15%, 적중 시 체력 회복 +6']] },
  ...(SUITS_ON ? [{ id: 'mail', name: '파수꾼', kinds: { helm: 1, chest: 0, gloves: 0, boots: 0 }, b: [[2, { maxHp: 60 }, '최대 체력 +60'], [4, { armor: 30, move: 4 }, '방어력 +30, 이동 속도 +4%']] },
    { id: 'templ', name: '성전기사', kinds: { helm: 0, chest: 3, gloves: 1, boots: 2 }, b: [[2, { regen: 6 }, '초당 체력 회복 +6'], [4, { armor: 50, maxHp: 120 }, '방어력 +50, 최대 체력 +120']] },
    { id: 'bone', name: '납골당', kinds: { helm: 2, chest: 2, gloves: 2, boots: 1 }, b: [[2, { lifeHit: 5 }, '적중 시 체력 회복 +5'], [4, { dmgPct: 8, lifeHit: 8 }, '피해 +8%, 적중 시 체력 회복 +8']] },
    { id: 'king', name: '텅 빈 왕', kinds: { helm: 3, chest: 1, gloves: 9, boots: 9 }, b: [[2, { armor: 45 }, '방어력 +45'], [4, { armor: 70, cdr: 8 }, '방어력 +70, 재사용 대기시간 감소 8%']] },
    { id: 'gild', name: '금빛 대성당', kinds: { helm: 6, chest: 6, gloves: 5, boots: 5 }, b: [[2, { gold: 25, maxHp: 100 }, '금화 획득 +25%, 최대 체력 +100'], [4, { armor: 80, dmgPct: 10 }, '방어력 +80, 피해 +10%']] },
    { id: 'crow', name: '까마귀 사냥꾼', kinds: { helm: 7, chest: 7, gloves: 6, boots: 6 }, b: [[2, { aspd: 6 }, '공격 속도 +6%'], [4, { move: 8, crit: 6 }, '이동 속도 +8%, 치명타 확률 +6%']] },
    { id: 'blood', name: '피의 맹세', kinds: { helm: 8, chest: 8, gloves: 7, boots: 7 }, b: [[2, { critDmg: 30 }, '치명타 피해 +30%'], [4, { dmgPct: 18, lifeHit: 4 }, '피해 +18%, 적중 시 체력 회복 +4']] },
    { id: 'wolf', name: '북문지기', kinds: { helm: 9, chest: 9, gloves: 8, boots: 8 }, b: [[2, { armor: 40 }, '방어력 +40'], [4, { maxHp: 300, regen: 6 }, '최대 체력 +300, 초당 체력 회복 +6']] }] : [])];
const setOf = it => it && ARMSETS.find(S => S.kinds[it.base] === it.v), setCount = (S, eq = EQ) => Object.keys(S.kinds).filter(b => eq[b] && eq[b].v === S.kinds[b]).length;
function calcStats(eq = EQ) {
  const g = { power: 0, armor: 0, dmgPct: 0, aspd: 0, crit: 0, critDmg: 0, maxHp: 0, maxMana: 0, lifeHit: 0, regen: 0, manaHit: 0, cdr: 0, move: 0, gold: 0 }; const legs = new Set();
  for (const s of SLOTS) { const it = eq[s]; if (!it) continue; g.power += it.power || 0; g.armor += it.armor || 0; for (const a of it.aff) g[a.k] += a.v; if (it.leg) legs.add(it.leg); const K = armKind(it); if (K) for (const k in ARMT[K].add) g[k] += ARMT[K].add[k]; }
  for (const S of ARMSETS) { const n = setCount(S, eq); for (const [need, add] of S.b) if (n >= need) for (const k in add) g[k] += add[k]; }
  const L = PS.level, rk = k => PS.skills[k] || 0, o = { legs };
  o.power = g.power || 55; o.dmgPct = g.dmgPct;
  o.dmgMul = o.power / 100 * (1 + g.dmgPct / 100) * (1 + (L - 1) * 0.03) * (1 + vowMarks() * 0.01);
  o.aspd = 1 + (g.aspd + rk('trance') * 4) / 100;
  o.crit = Math.min(75, 5 + g.crit + rk('exec') * 2.5); o.critDmg = 100 + g.critDmg + rk('exec') * 10;
  o.armor = Math.round((20 + g.armor) * (1 + rk('iron') * 0.12)); o.dr = o.armor / (o.armor + 260 + L * 40);
  o.maxHp = Math.round((1000 + (L - 1) * 70 + g.maxHp) * (1 + rk('oath') * 0.06)) + vowMarks() * 15; o.maxMana = 100 + (L - 1) * 4 + g.maxMana;
  o.lifeHit = g.lifeHit + rk('oath') * 3; o.regen = 6 + g.regen + L * 0.5; o.manaRegen = 4 + rk('font') * 1.2; o.manaHit = 2 + g.manaHit + rk('font') * 0.5;
  o.cdr = Math.min(45, g.cdr + rk('vigil') * 4); o.move = 1 + g.move / 100; o.goldPct = g.gold;
  o.thunderN = 7 + (legs.has('storm') ? 4 : 0) + rk('storm2'); o.thunderMul = (legs.has('storm') ? 1.4 : 1) * (1 + rk('storm2') * 0.08);
  o.leapR = (legs.has('quake') ? 1.4 : 1) * (1 + rk('quake2') * 0.1); o.leapMul = legs.has('quake') ? 1.35 : 1;
  return o; }
// ---------------- gear on the body (user DM 12-11 20:20: armour and weapons should change how the hero looks)
// The knight has one mesh per part: helmet, body (cuirass), arms (gauntlets), legs (greaves), cloth (tabard) and the greatsword. Each worn slot gives its
// part the finish of the item: plain iron, blued steel, candle-gold, blood-gold with an ember glow in the metal (the rarity palette of the drops). An empty
// slot leaves the part tarnished and dark. The cuirass also sets the tabard colour, and each weapon kind has its own blade: a flamberge is long, narrow and
// wavy, an executioner's sword short and broad, a claymore the longest. Grip and guard are not touched, so both hands still close on the hilt.
const LOOK = (() => { const P = {}; player.model.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) { (P[m.name] || (P[m.name] = { meshes: [], mats: [] })).mats.push(m); P[m.name].meshes.push(o); } });
  for (const k in P) for (const m of P[k].mats) { m.emissiveMap = m.map; m.emissive.setRGB(0, 0, 0); m.needsUpdate = true; }   // set once at load: a legendary piece only raises the colour, no shader rebuild mid-fight
  return P; })();
// Helmet shapes (user 12-12 01:51: "armour and helmets change shape, not only colour"). The four helmet kinds: 통투구 (0) is the knight's own great helm; 바서닛 (1),
// 뿔 달린 면갑 (2) and 텅 빈 왕관 (3, also the 공허의 왕관 unique) are generated models (Magnific concept + image-to-3D, see the asset catalog) put on the head
// joint: fitted to the knight's helmet in the bind pose (its depth front to back, its top), the knight's helmet hidden while another is worn. Their materials
// join the 'helmet' part, so the finish by rarity (at 45 %: they have their own colours), the legendary glow and the hit flash work as before. HELM_FIT per kind: scale, lift (m), forward (m).
// 18:59 (user DM: "is that helmet size right?"): no, 1.3x for all four overshot. Measured in the standing pose, helmet width over the shoulder span (pauldron to
// pauldron) was 0.50 / 0.41 / 0.48 / 0.52 at 1x, 0.54-0.67 at 1.3x; real full plate is about 0.42-0.46. Each helmet is now fitted to the same 0.52 on its own
// (the knight's helm 1.045, the others from it): the bascinet, the one that read small, grows; the crown and the horned helm stay about as they were.
// 20:05 (user DM: from behind the back of the head looks driven into the body): the knight is built with almost no neck (head joint some 10 cm over the
// collarbones, bind pose and idle alike), so his high back plate rose over half of every helmet's height from behind. The clips carry the head joint's
// place under the top of the spine (spine_4 -> head, about 12 cm) in every pose; it is made NECK times longer in every clip of the hero, once at load:
// the head, the helmet and the skin weighted to them ride it, the turn of the head and everything else in the clips is as it was.
const NECK = +(new URLSearchParams(location.search).get('neck') ?? 0.5);
if (NECK !== 0 && player.rig && player.rig.head) { const tn = player.rig.head.name + '.position';
  for (const c of player.tp.g.animations) for (const t of c.tracks) if (t.name === tn || t.name.endsWith('/' + tn) || t.name.endsWith('.' + tn)) { const v = t.values; for (let k = 0; k < v.length; k++) v[k] *= 1 + NECK; }
  player.rig.head.position.multiplyScalar(1 + NECK); }
// ...and the back plate itself: behind the head its collar rose past the head joint (top 1.55-1.58 m against the joint's 1.54) in a dome that wrapped
// the back of every helmet. Behind the head (within some two neck-lengths either side, behind the head joint), the cuirass and the cloth under it are
// pressed down above a line 0.3 of the way from the collarbones to the head joint: each point keeps NAPE of its height over that line, fading out to
// the sides and towards the front, so the plate ends in a low roll under the helmet instead of a hood. In the bind pose, once at load.
const NAPE = +(new URLSearchParams(location.search).get('nape') ?? 0.25);
for (const part of ['body', 'clothes']) { const sm = NAPE < 1 && LOOK[part] && LOOK[part].meshes.find(o => o.isSkinnedMesh); if (!sm) continue; const sk = sm.skeleton, bp = re => { const i = sk.bones.findIndex(b => re.test(b.name)); return i < 0 ? null : V3().setFromMatrixPosition(sk.boneInverses[i].clone().invert()); };
  const ph = bp(/^head_/), pl = bp(/^clavicleL_/), pr = bp(/^clavicleR_/); if (!ph || !pl || !pr) continue; const yc = (pl.y + pr.y) / 2, hc = ph.y - yc; if (!(hc > 0)) continue;
  const y0 = yc + 0.3 * hc, g = sm.geometry, q0 = g.attributes.position, P3 = new Float32Array(q0.count * 3), v = V3(), Bi = sm.bindMatrix.clone().invert(), sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < q0.count; i++) { v.fromBufferAttribute(q0, i).applyMatrix4(sm.bindMatrix);
    if (v.y > y0) { const w = (1 - sst(1.0 * hc, 2.0 * hc, Math.abs(v.x - ph.x))) * sst(ph.z + 0.2 * hc, ph.z - 0.2 * hc, v.z); v.y = y0 + (v.y - y0) * (1 - (1 - NAPE) * w); }
    v.applyMatrix4(Bi); P3.set([v.x, v.y, v.z], i * 3); }
  g.setAttribute('position', new THREE.BufferAttribute(P3, 3)); g.computeBoundingBox(); g.computeBoundingSphere(); }
// 20:55 (user DM 20:52: the helmets still look a bit big): measured again, helmet width / shoulder span was 0.52-0.54. Each refitted to HELM_R of it (the knight's
// helm by HELM_K, the others by their own HELM_FIT size, all scaling with HELM_K); ?helmr= tries another target.
const HELM_R = +(new URLSearchParams(location.search).get('helmr') || 0.47);
const HELM_K = +(new URLSearchParams(location.search).get('helmk') || 0.846 * HELM_R / 0.45), HELM = { m: {}, kind: 0 }, HELM_N = SUITS_ON ? [] : [null, 'h_bascinet', 'h_horned', 'h_crown', SETS ? 'h_setA' : null, SETS ? 'h_setB' : null], HELM_FIT = [null, [1.294, 0, 0], [1.101, 0, 0], [1.035, +(new URLSearchParams(location.search).get('crownup') || 0.24), 0], (new URLSearchParams(location.search).get('hfita') || '1.2,0,0').split(',').map(Number), (new URLSearchParams(location.search).get('hfitb') || '1.5,-0.15,-0.03').split(',').map(Number)]   /* 12-22 user DM 16:55 '상복의 투구 너무 목이 올라와잇어서 기린같아': 1.55,0 -> 1.5, 15 cm lower (sheet _qa/armour/giraffe; the old look ?hfitb=1.55,0,-0.03) */;   // 12-22 [5]: the mourning knight's death-mask helm (?sets)   // 12-22 [4]: the ash pilgrim's hooded helm (?sets)   // 19:15 (user DM: the crown too low?): yes, its spike tips were lined up with the helm's top, so the bowl under the ring sat 6 cm below the knight's own helm and sank into the back plate; lifted so the bowls match and the spikes rise above
{ const L = LOOK.helmet, hm = L && L.meshes.find(o => o.isSkinnedMesh);
  if (hm && HELM_K !== 1) { const g = hm.geometry, q0 = g.attributes.position, P3 = new Float32Array(q0.count * 3), v = V3(), bw = new THREE.Box3(), Bi = hm.bindMatrix.clone().invert();   // 18:13 (user DM: the helmet looks smaller than a man's head): the knight's helmet grown HELM_K about a point a quarter up from its rim, so it grows up and out rather than down into the collar; the other helmets are sized from it
    for (let i = 0; i < q0.count; i++) bw.expandByPoint(v.fromBufferAttribute(q0, i).applyMatrix4(hm.bindMatrix)); const pv = bw.getCenter(V3()); pv.y = bw.min.y + (bw.max.y - bw.min.y) * 0.25;
    for (let i = 0; i < q0.count; i++) { v.fromBufferAttribute(q0, i).applyMatrix4(hm.bindMatrix).sub(pv).multiplyScalar(HELM_K).add(pv).applyMatrix4(Bi); P3.set([v.x, v.y, v.z], i * 3); }
    g.setAttribute('position', new THREE.BufferAttribute(P3, 3)); g.computeBoundingBox(); g.computeBoundingSphere(); }
  if (hm) { const g = hm.geometry, q = g.attributes.position, bi = g.attributes.skinIndex.getX(0), bone = hm.skeleton.bones[bi], inv = hm.skeleton.boneInverses[bi];
    const bw = new THREE.Box3(), v = V3(); for (let i = 0; i < q.count; i++) bw.expandByPoint(v.fromBufferAttribute(q, i).applyMatrix4(hm.bindMatrix));   // the knight's helmet, bind pose
    const c = bw.getCenter(V3()), sz = bw.getSize(V3()); HELM.box = [c.toArray(), sz.toArray()]; HELM.base = hm;
    for (let k = 1; k < HELM_N.length; k++) { const src = HELM_N[k] && P[HELM_N[k]]; if (!src) continue; const h = src.scene.clone(true); if (HELM_FIT[k][3]) h.rotation.y = HELM_FIT[k][3]; h.updateMatrixWorld(true); const hb = new THREE.Box3().setFromObject(h), hs = hb.getSize(V3()), hc = hb.getCenter(V3());   // [3]: turn about the vertical (12-22, set B)
      const [k0, up, fw] = HELM_FIT[k], s = sz.z / hs.z * k0, M = new THREE.Matrix4().compose(V3(c.x - hc.x * s, bw.max.y - hb.max.y * s + up, c.z - hc.z * s + fw), new THREE.Quaternion(), V3(s, s, s));
      const holder = new THREE.Group(); holder.matrixAutoUpdate = false; holder.matrix.copy(inv).multiply(M); holder.add(h); holder.visible = false; bone.add(holder); HELM.m[k] = holder;
      h.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; const m = o.material.clone(); m.userData.c0 = m.color.clone(); m.userData.fk = 0.45; m.envMapIntensity = 0.7; m.emissiveMap = m.map; m.emissive.setRGB(0, 0, 0); o.material = m; L.mats.push(m); player.mats.push(m); } }); } } }
function setHelmKind(k) { if (!HELM.m[k]) k = 0; if (HELM.kind === k) return; HELM.kind = k; for (const n in HELM.m) HELM.m[n].visible = +n === k; if (HELM.base) HELM.base.visible = k === 0; }
// Chest shapes, step 2 (same request): each cuirass kind puts its own mantle over the shoulders: 사슬 갑옷 (0) a riveted mail cape with a leather collar,
// 납골당 갑옷 (2) skull pauldrons joined by a collar of vertebrae, 성전기사 갑주 (3) layered gold-trimmed pauldrons with a gorget and a red-cross cloth;
// 판금 흉갑 (1) is the knight's own plate. 12-12 15:00 (user DM: "twisted, driven into the body"): the mantles were rigid shells on the chest joint, half
// again as wide and deep as the cuirass so the knight's pauldrons would not show through, which left them hanging like a block at elbow height with the
// arms passing through them in a swing. Now each is skinned to the knight's own skeleton: placed on the cuirass in the bind pose (MANT_FIT [width, lift,
// forward, turned, depth, arm]: as wide as the cuirass times width, its top on the cuirass's top plus lift x height, forward x depth, turned half round when set
// (the templar's cross cloth hangs on the back, where the game camera sees it), depth times as deep as its own shape), every vertex then lifted off the
// cuirass / pauldron surface under it (MANT_GAP, along that surface's normal) and given the joint weights of the nearest cuirass and arm vertices (four
// nearest, by inverse square distance, then smoothed over the surface): the pauldron ends ride the upper arms (at most arm of a point: the skull
// pauldrons 0.7, the mail and the templar's 0.25, whose sides would otherwise smear across the chest in a swing), the collar the neck, the cape the spine. Finish of the chest at 45 %.
// 12-12 18:20 the whole-torso mail (t_mail) was tried on 사슬 갑옷; 20:34 the user saw the new game start in it ("something odd") - the starting chest is
// 사슬 갑옷, so the trial changed everyone's first look. Back to the mail cape over dark iron plate. MANT_WHOLE (hide the cuirass) stays for a later whole-torso kind.
// 20:50 (user DM: "a towel-sized thing called a mantle"; armour worse than the knight's own has no reason to exist): the mail cape, the bone and the templar
// mantles all looked worse than the bare cuirass beside it, so no chest kind adds a mantle now; each keeps its finish (CHEST_TINT), the starter's is the knight's own.
// 12-21 (audit D-002; user 12-13 15:21 "갑옷에 따라 어깨도 같이 바껴야", 15:31 "뼈갑옷은 기본갑옷위에 이렇게 붙는느낌 밖에"): ?boneset wears the ossuary armour (kind 2)
// as ONE set in place of the mantle and back cage laid over the plate: a boiled-leather cuirass with ribs, sternum and spine on it, a collar of vertebrae and two
// skull pauldrons (model c_boneset: four meshes named torso / collar / pauldL / pauldR, facing +z, the wearer's left on +x). The knight's own cuirass is hidden
// (MANT_WHOLE; his quilted coat stays under the set) or only cut above the waist so his fauld stays (SET_FIT[5]); his collarbone plates are cut as for any mantle.
// SET_FIT (?boneset=a,b,...): [0] the leather shell's width / the cuirass box's width, [1] its height and [2] its depth against that scale, [3] its top above the
// cuirass top (x the box height), [4] forward (x the box depth), [5] 1 = keep the fauld, [6] collar: 0 none, 1 as modelled, else the ring's radius times this,
// [7] the ring's height times this, [8] the ring lifted (x the box height), [9] pauldron size, [10] lift (x height), [11] outward (x width), [12] forward (x depth).
// [13] the least gap between the leather and the quilted coat under it (x the box depth; 0: the model as it is), [14] the radius a push is spread over (x the box width), [15] 1: the under-layer's triangles that lie wholly under the set are left out while it is worn (0: kept),
// [16] the coat is drawn in under the shell until it lies this far below it (x the box depth; 0: not moved), [17] the upper arm's turn (degrees) up to which a skull pauldron follows it by MANT_ARMK and [18] the share it follows beyond that (the skulls rode up beside the helmet in overhead swings), [19] 1: the knight's own shoulder lames under the skulls are left out,
// [20] / [21] the shell's shoulder tops under the skulls are left out: triangles further than [20] x the box width from the middle and higher than [21] x the box height (the model has loose bone-coloured sheets there, where the skulls sat on it; 0: all kept).
// The numbers lean on each other: the cull, the draw-in, the shade and the coat's own material exist only with a gap ([13] > 0); the shade only with the draw-in ([16] > 0).
// 12-21 17:13 (user "기본으로 바꿔"): the set is the default for kind 2; ?oldbone brings back the old mantle + back plate (then none of the fitting runs).
/* 12-22 (after user DM 15:52) ?rigidshell[=lo,hi,k] (user DM 15:52 '검을 들고있을때 갑옷의 모양이 일그러지지않는'): the set's chest shell copied its bone weights from the knight's cuirass, which
   is partly on the clavicles and the three spine joints, so a raised arm or the strike's twist bent the plate (measured 11-12 cm inside one plate, _qa/motion/gdeform.js).
   With it the shell is held by the chest joint alone above its waist band: from lo to hi of its height (bind pose) the copied weights fade out, k how much (1 = all). */
const RIGID_SHELL = Q.has('rigidshell') ? (() => { const a = (Q.get('rigidshell') || '').split(','), d = [0.35, 0.6, 1, 0.75, 0.3]; return d.map((x, i) => a[i] !== undefined && a[i] !== '' && isFinite(+a[i]) ? +a[i] : x); })() : null, smooth01 = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / Math.max(1e-6, b - a))); return t * t * (3 - 2 * t); };
const BONESET = !Q.has('oldbone') && !Q.has('nobone'), SET_FIT = (() => { const a = (Q.get('boneset') || '').split(','); return [0.89, 1, 1.08, 0, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0.02, 0.07, 1, 0.035, 55, 0.35, 1, 0.26, 0.847].map((d, i) => a[i] !== undefined && a[i] !== '' && isFinite(+a[i]) ? +a[i] : d); })(), TEMPLSET = !Q.has('notempl'), TEMPL_FIT = (() => { const a = (Q.get('templset') || '').split(','); return [0.89, 1, 1.08, 0, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0.02, 0.07, 1, 0.035, 55, 0.35, 1, 0, 0.847, 0, 0, 0, -1, 2.6, 2.6].map((d, i) => a[i] !== undefined && a[i] !== '' && isFinite(+a[i]) ? +a[i] : d); })(), MAILSET = !Q.has('nomail'), MAIL_FIT = (() => { const a = (Q.get('mailset') || '').split(','); return [0.89, 1, 1.08, 0, 0, 1, 1, 1, 0, 1.3, 0.08, 0, 0, 0.02, 0.07, 1, 0.035, 55, 0.35, 1, 0, 0.847, 0.06, 0, 0, -1, 4.2, 1.1].map((d, i) => a[i] !== undefined && a[i] !== '' && isFinite(+a[i]) ? +a[i] : d); })(), SETA_FIT = (() => { const a = (Q.get('seta') || '').split(','); return [0.89, 1, 1.08, 0, 0, 1, 1, 1, 0, 1.15, 0.08, 0.04, 0, 0.02, 0.07, 1, 0.035, 55, 0.35, 1, 0, 0.847, 0.45, 0, 0, -1, 1.6, 0, 1].map((d, i) => a[i] !== undefined && a[i] !== '' && isFinite(+a[i]) ? +a[i] : d); })(), SETB_FIT = (() => { const a = (Q.get('setb') || '').split(','); /* 12-22 13:30 user 13:19 '풍뎅이처럼 이상하게 크자나': shell 0.89->0.84 wide, depth 1.08->1.0, pauldrons 1.2->1.0, outward 0.05->0.02 (sheet _qa/armour/beetle); 15:58 user DM 15:52 '상복의 갑주는 b2로': B2 = 0.82 wide, depth 0.95, pauldrons 0.9, outward 0 */ return [0.82, 1, 0.95, 0, 0, 1, 1, 1, 0, 0.9, 0.22, 0.04, -0.06, 0.02, 0.07, 1, 0.035, 55, 0.35, 1, 0, 0.847, 0.45, 0, 0, -1, 2.3, 1.6, 0.7].map((d, i) => a[i] !== undefined && a[i] !== '' && isFinite(+a[i]) ? +a[i] : d); })(), SETF = { 0: MAILSET ? MAIL_FIT : null, 2: BONESET ? SET_FIT : null, 3: TEMPLSET ? TEMPL_FIT : null, 4: SETS ? SETA_FIT : null, 5: SETS ? SETB_FIT : null }, MANT_UPPER = new Set([0, 2, 3, 4, 5].filter(k => SETF[k] && SETF[k][5])), SET_SHADE = +(Q.get('setshade') || 0.42);   // 12-21 21:3x: ?mailset the mail set (c_mailset) for kind 0, MAIL_FIT likewise (21:5x: the leather pauldrons 1.3x and 8 % higher, the knight's lames cut from their box grown 6 %, colour x2: the texture is darker than the knight's; 22 lame-box growth, 23/24 metalness/roughness (0: as made), 25 the pauldrons' metalness, 26 colour gain, 27 the pauldrons' own gain, 28 their height scale; 12-24: set A's and B's shoulder plates raised onto the shoulders, they sat at the armpit). 12-21 20:5x (audit E-1): ?templset wears the templar set (c_templset) for kind 3 the same way; TEMPL_FIT has SET_FIT's meaning (?templset=a,b,...), no shoulder-top cut. SETF: the fit per set kind. SET_SHADE: how dark the coat is right under the shell (used while the set is built, so it is declared here)
const MANT = { m: {}, kind: -1 }, MANT_N = SUITS_ON ? [] : [MAILSET ? 'c_mailset' : null, null, Q.has('nobone') ? null : BONESET ? 'c_boneset' : 'c_bone', TEMPLSET ? 'c_templset' : null, SETS ? 'c_setA' : null, SETS ? 'c_setB' : null], MANT_WHOLE = new Set([0, 2, 3, 4, 5].filter(k => SETF[k] && !SETF[k][5])), MANT_FIT = [[1.35, 0.03, 0, 0, 1.25, 0.25], null, [1.3, 0, 0, 0, 1.35, 0.7, -0.12], [1.45, -0.02, 0, 1, 1.6, 0.25], [1.45, -0.02, 0, 1, 1.6, 0.25], [1.45, -0.02, 0, 1, 1.6, 0.25]], MANT_GAP = 0.035, MANT_RIGID = new Set([0, 2, 3, 4, 5]), MANT_ARMK = +(Q.get('armk') || 0.7), MANT_SPLIT = +(Q.get('msplit') || 0.2), MANT_PFIT = (Q.get('pfit') || '1,0.02,0.03').split(',').map(Number); const BACK_TIGHT = !Q.has('boneloose'), BACK_SKIN = !Q.has('bonerigid'), COLLAR_SKIN = BACK_SKIN && BACK_TIGHT && !Q.has('collarrigid'), MANT_BACK = [null, null, Q.has('nobone') || Q.has('noboneback') || BONESET ? null : 'c_boneb', null], MANT_BACK_FIT = (Q.get('bkfit') || (Q.has('bklow') ? '0.9,0.04,0.02,0.65' : '0.9,-0.02,0.02,0.65,0.12,0.75')).split(',').map(Number);
{ const L = LOOK.body, bm = L && L.meshes.find(o => o.isSkinnedMesh), am = LOOK.arms && LOOK.arms.meshes.find(o => o.isSkinnedMesh), ch = player.rig && player.rig.chest, sk = bm && bm.skeleton, bi = sk && ch ? sk.bones.indexOf(ch) : -1;
  if (bi >= 0) { const q = bm.geometry.attributes.position, bw = new THREE.Box3(), v = V3(), toG = bm.bindMatrix.clone().invert(); for (let i = 0; i < q.count; i++) bw.expandByPoint(v.fromBufferAttribute(q, i).applyMatrix4(bm.bindMatrix));
    const c = bw.getCenter(V3()), sz = bw.getSize(V3()); MANT.box = [c.toArray(), sz.toArray()];
    // the surface the mantle rests on: cuirass and arm (pauldron) vertices in the cuirass's bind space, their normals and joints (as cuirass skeleton indices)
    const SP = [], SN = [], SJ = [], SW = [], H = 0.1, grid = new Map(), key = (x, y, z) => x * 73856093 ^ y * 19349663 ^ z * 83492791;
    // joints in the cuirass's space (a joint's line runs to its first child joint), and which joints a mantle may follow: spine, collarbones, upper arms, head;
    // not the forearms and hands (a cape edge near the elbow would fly off with the arm in a swing)
    const BP = sk.boneInverses.map(m => V3().setFromMatrixPosition(m.clone().invert()).applyMatrix4(toG)), BC = sk.bones.map(b => { const c = b.children.find(x => x.isBone && sk.bones.includes(x)); return c ? BP[sk.bones.indexOf(c)] : null; });
    const OKB = sk.bones.map(b => /^(spine|clavicle[LR]_|upperarm|head_)/i.test(b.name)), UPA = sk.bones.map(b => /^upperarm/i.test(b.name) ? sk.bones.indexOf(b.parent) : -1);
    for (const o of [bm, am]) { if (!o) continue; const g = o.geometry, gp = g.attributes.position, gn = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, ok = o.skeleton.bones.indexOf(ch); if (ok < 0 || !gn) continue;
      const D = new THREE.Matrix4().copy(sk.boneInverses[bi]).invert().multiply(o.skeleton.boneInverses[ok]).multiply(o.bindMatrix), N = new THREE.Matrix3().getNormalMatrix(D), n = V3(), map = o.skeleton.bones.map(b => sk.bones.indexOf(b));
      for (let i = 0; i < gp.count; i++) { const j = []; let wt = 0, top = -1, tw = 0; for (let e = 0; e < 4; e++) { const w = sw.getComponent(i, e), b = map[si.getComponent(i, e)]; if (w > tw) { tw = w; top = b; } if (w > 0 && b >= 0 && OKB[b]) { j.push(b, w); wt += w; } } if (!wt || top < 0) continue;
        const p = V3().fromBufferAttribute(gp, i).applyMatrix4(D); n.fromBufferAttribute(gn, i).applyMatrix3(N).normalize();
        const a = BP[top], e = BC[top], ax = e ? V3().subVectors(e, a) : null, t = ax ? Math.min(1, Math.max(0, V3().subVectors(p, a).dot(ax) / ax.lengthSq())) : 0, foot = ax ? V3().copy(a).addScaledVector(ax, t) : a;
        if (n.dot(V3().subVectors(p, foot)) <= 0) continue;   // the plate's inner face (the cuirass and arms are double-walled): not a surface to rest on
        const id = SP.length;
        SP.push(p); SN.push(n.clone()); SJ.push(j); SW.push(wt); const k = key(Math.floor(p.x / H), Math.floor(p.y / H), Math.floor(p.z / H)); (grid.get(k) || grid.set(k, []).get(k)).push(id); } }
    const near = (p, K) => { let r = 1, best = []; for (; r < 6 && best.length < K; r++) { best = []; const cx = Math.floor(p.x / H), cy = Math.floor(p.y / H), cz = Math.floor(p.z / H);
        for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) { const l = grid.get(key(cx + x, cy + y, cz + z)); if (l) for (const id of l) best.push([SP[id].distanceToSquared(p), id]); } }
      return best.sort((a, b) => a[0] - b[0]).slice(0, K); };
    const bake = (k) => { const G = MANT.m[k]; G.userData.baked = true; const { hs, hc, hb } = G.userData.fit, [k0, up, fw, rot = 0, kz = 1, arm = 0.5, back = 0, bx = 0.32, by = 0] = MANT_FIT[k], s = sz.x / hs.x * k0, r = rot ? -1 : 1;
      const M = toG.clone().multiply(new THREE.Matrix4().compose(V3(c.x - r * hc.x * s, bw.max.y - hb.max.y * s + up * sz.y, c.z - r * hc.z * s * kz + fw * sz.z), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), rot ? Math.PI : 0), V3(s, s, s * kz)));
      for (const sm of G.children) { const src = sm.userData.src, g0 = src.geometry, A = new THREE.Matrix4().copy(M).multiply(src.matrixWorld), NA = new THREE.Matrix3().getNormalMatrix(A), gp = g0.attributes.position, gn = g0.attributes.normal, cnt = gp.count;
        // welded points (the model splits vertices along its texture seams) and which points share an edge: the lift and the joint weights are smoothed over the
        // surface, so a thin cloth or a rib moves as one piece instead of each vertex snapping to the plate under it or to a different joint than its neighbour
        const uid = new Int32Array(cnt), U = [], wm = new Map(), p = V3(), n = V3(), sp = V3(), sn = V3();
        for (let i = 0; i < cnt; i++) { p.fromBufferAttribute(gp, i).applyMatrix4(A); const kk = Math.round(p.x * 2e4) + ',' + Math.round(p.y * 2e4) + ',' + Math.round(p.z * 2e4); let u = wm.get(kk); if (u === undefined) { u = U.length; wm.set(kk, u); U.push(p.clone()); } uid[i] = u; }
        const nu = U.length, adj = Array.from({ length: nu }, () => new Set()), ix = g0.index; if (ix) for (let t = 0; t < ix.count; t += 3) { const a = uid[ix.getX(t)], b = uid[ix.getX(t + 1)], d = uid[ix.getX(t + 2)]; adj[a].add(b).add(d); adj[b].add(a).add(d); adj[d].add(a).add(b); }
        let W = [], Dp = [];
        for (let u = 0; u < nu; u++) { const q0 = U[u], nb = near(q0, 8), acc = new Map(); sp.set(0, 0, 0); sn.set(0, 0, 0); let tw = 0;
          for (const [d2, id] of nb) { const w = 1 / (d2 + 1e-3); tw += w; sp.addScaledVector(SP[id], w); sn.addScaledVector(SN[id], w); const j = SJ[id]; for (let e = 0; e < j.length; e += 2) acc.set(j[e], (acc.get(j[e]) || 0) + w * j[e + 1] / SW[id]); }
          let dv = V3(); if (tw) { sp.multiplyScalar(1 / tw); sn.normalize(); const d = V3().subVectors(q0, sp).dot(sn), gap = (MANT_WHOLE.has(k) ? MANT_GAP * 0.25 : MANT_GAP) * sz.y; if (d < gap) dv = sn.clone().multiplyScalar(gap - d); }
          const fa = nb.length ? Math.min(1, Math.max(0, (Math.sqrt(nb[0][0]) - 0.06) / 0.18)) : 1;   // away from the arm's surface an upper-arm share goes to its collarbone
          const t0 = [...acc.values()].reduce((a, b) => a + b, 0) || 1; for (const [j, w] of [...acc]) if (UPA[j] >= 0) { const keep = Math.min(w * (1 - fa), arm * t0); acc.set(j, keep); acc.set(UPA[j], (acc.get(UPA[j]) || 0) + w - keep); }   // and at most MANT_FIT[k][5] of any point rides an upper arm (the cape's sides would smear across the chest in a swing)
          const t = [...acc.values()].reduce((a, b) => a + b, 0) || 1; for (const [j, w] of acc) acc.set(j, w / t); if (!acc.size) acc.set(bi, 1); W.push(acc); Dp.push(dv); }
        for (let it = 0; it < 3; it++) Dp = Dp.map((d, u) => { let m = d; for (const v of adj[u]) if (Dp[v].lengthSq() > m.lengthSq()) m = Dp[v]; return m; });   // a lift spreads to its neighbours...
        for (let it = 0; it < 6; it++) Dp = Dp.map((d, u) => { if (!adj[u].size) return d; const m = V3(); for (const v of adj[u]) m.add(Dp[v]); return m.multiplyScalar(1 / adj[u].size).lerp(d, 0.5); });   // ...and is smoothed
        for (let it = 0; it < 6; it++) W = W.map((w, u) => { if (!adj[u].size) return w; const m = new Map(); for (const [j, x] of w) m.set(j, x * 0.5); const f = 0.5 / adj[u].size; for (const v of adj[u]) for (const [j, x] of W[v]) m.set(j, (m.get(j) || 0) + x * f); return m; });
        const P3 = new Float32Array(cnt * 3), N3 = new Float32Array(cnt * 3), JI = new Uint16Array(cnt * 4), JW = new Float32Array(cnt * 4);
        const TOP = W.map(w => { const top = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), ws = top.reduce((a, e) => a + e[1], 0) || 1; return top.map(e => [e[0], e[1] / ws]); });
        for (let i = 0; i < cnt; i++) { const u = uid[i], q0 = V3().copy(U[u]).add(Dp[u]), top = TOP[u]; P3.set([q0.x, q0.y, q0.z], i * 3);
          for (let e = 0; e < 4; e++) { JI[i * 4 + e] = top[e] ? top[e][0] : 0; JW[i * 4 + e] = top[e] ? top[e][1] : 0; }
          if (gn) { n.fromBufferAttribute(gn, i).applyMatrix3(NA).normalize(); N3.set([n.x, n.y, n.z], i * 3); } }
        const g = sm.geometry; if (back) { const I = g0.index.array, sg = Math.sign(back), cut = Math.abs(back) * sz.z, out = i => sg * (P3[i * 3 + 2] - c.z) > cut && Math.abs(P3[i * 3] - c.x) < bx * sz.x && P3[i * 3 + 1] < bw.max.y + by * sz.y, keep = [];
          for (let t = 0; t < I.length; t += 3) if (!(out(I[t]) && out(I[t + 1]) && out(I[t + 2]))) keep.push(I[t], I[t + 1], I[t + 2]); g.setIndex(new THREE.BufferAttribute(new I.constructor(keep), 1)); g.userData.cut = 1 - keep.length / I.length; }
        else g.setIndex(g0.index);   // back: the panel behind the shoulders (beyond back x the cuirass's depth behind its centre, within bx of its width either side, below its top + by) left out: the bone mantle's is a plain leather slab, a hood from behind
        g.setAttribute('position', new THREE.BufferAttribute(P3, 3)); if (gn) g.setAttribute('normal', new THREE.BufferAttribute(N3, 3)); else g.computeVertexNormals();
        g.setAttribute('skinIndex', new THREE.BufferAttribute(JI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(JW, 4)); g.computeBoundingBox(); g.computeBoundingSphere(); } };
    MANT.place = (k, f) => { if (f) MANT_FIT[k] = f; bake(k); };   // for tuning from the console / probes
    MANT.bake = k => { if (MANT.m[k] && !MANT.m[k].userData.baked) bake(k); };   // fitted the first time the kind is worn (some 0.1-0.2 s each here, more on a phone; usually with the bag open, the game paused)
    // 12-13 (user 23:02: bone armour may be worn if it sits well on the body): the skinned bake above melted the bone mantle's skulls and ribs into rags
    // (each vertex lifted off the plate and smoothed). A MANT_RIGID kind is worn in its own shape as three rigid pieces placed as the bake places it: the
    // collar on the chest joint, each skull pauldron on its collarbone, turned with the upper arm about the shoulder joint by MANT_ARMK of the arm's turn
    // from its bind pose (MANT.follow, every frame before drawing). Triangles split by their middle: beyond MANT_SPLIT x the cuirass width from its middle
    // they are a pauldron. The leather panel behind (MANT_FIT back) is left out as before.
    const pick = n => sk.bones.findIndex(b => b.name.startsWith(n)), rigid = k => { const srcA = P[MANT_N[k]], h = srcA.scene.clone(true); h.updateMatrixWorld(true);
      const hb = new THREE.Box3().setFromObject(h), hs = hb.getSize(V3()), hc = hb.getCenter(V3()), [k0, up, fw, , kz = 1, , back = 0, bx = 0.32, by = 0] = MANT_FIT[k], s = sz.x / hs.x * k0;
      const PM = new THREE.Matrix4().compose(V3(c.x - hc.x * s, bw.max.y - hb.max.y * s + up * sz.y, c.z - hc.z * s * kz + fw * sz.z), new THREE.Quaternion(), V3(s, s, s * kz));
      const G = new THREE.Group(); G.visible = false; G.userData.baked = true; MANT.m[k] = G;
      const parts = G.userData.rigid = [[bi, -1], [pick('clavicleL'), pick('upperarmL')], [pick('clavicleR'), pick('upperarmR')]].map(([j, u]) => { const hold = new THREE.Group(); hold.matrixAutoUpdate = false; hold.visible = false; hold.matrix.copy(sk.boneInverses[j]); sk.bones[j].add(hold);
        const r = { j, u, hold, base: sk.boneInverses[j].clone() }; if (u >= 0) { const Lb = new THREE.Matrix4().copy(sk.boneInverses[j]).multiply(sk.boneInverses[u].clone().invert()), t = V3(), sc = V3(); r.qb = new THREE.Quaternion(); Lb.decompose(t, r.qb, sc); r.qbi = r.qb.clone().invert(); } return r; });
      if (parts.some(r => r.j < 0 || sk.bones[r.u] && sk.bones[r.u].parent !== sk.bones[r.j])) { console.warn('bone mantle: joints not found'); return; }
      h.traverse(o => { if (!o.isMesh) return; const A = new THREE.Matrix4().copy(PM).multiply(o.matrixWorld), g0 = o.geometry, gp = g0.attributes.position, I = g0.index ? g0.index.array : Array.from({ length: gp.count }, (_, i) => i), ids = [[], [], []], v = V3();
        for (let t = 0; t < I.length; t += 3) { let x = 0, out = 0; for (let e = 0; e < 3; e++) { v.fromBufferAttribute(gp, I[t + e]).applyMatrix4(A); x += v.x; if (back && Math.sign(back) * (v.z - c.z) > Math.abs(back) * sz.z && Math.abs(v.x - c.x) < bx * sz.x && v.y < bw.max.y + by * sz.y) out++; }
          if (out === 3) continue; x = x / 3 - c.x; const side = x > MANT_SPLIT * sz.x ? 1 : x < -MANT_SPLIT * sz.x ? 2 : 0; ids[side].push(I[t], I[t + 1], I[t + 2]); }
        const m = o.material.clone(); m.userData.c0 = m.color.clone(); m.userData.fk = 0.45; m.envMapIntensity = 0.7; m.emissiveMap = m.map; m.emissive.setRGB(0, 0, 0); L.mats.push(m); player.mats.push(m);
        ids.forEach((id, side) => { if (!id.length) return; const g = new THREE.BufferGeometry(); for (const a in g0.attributes) g.setAttribute(a, g0.attributes[a]); g.setIndex(new THREE.BufferAttribute(new Uint32Array(id), 1));
          if (side === 0 && COLLAR_SKIN) { const pb = parts[0].box || (parts[0].box = new THREE.Box3()); for (const i of id) pb.expandByPoint(v.fromBufferAttribute(gp, i).applyMatrix4(A)); wearSkin(G, skinBack(tight(g, A, 'tightCollar')), m, 'collar'); return; }
          const mesh = new THREE.Mesh(g, m); mesh.matrixAutoUpdate = false; mesh.matrix.copy(A); mesh.castShadow = true; mesh.frustumCulled = false; parts[side].hold.add(mesh); if (!side) (MANT.collar = MANT.collar || []).push(mesh);
          const pb = parts[side].box || (parts[side].box = new THREE.Box3()); for (const i of id) pb.expandByPoint(v.fromBufferAttribute(gp, i).applyMatrix4(A)); }); });
      // each skull pauldron is then fitted on its own to the knight's pauldron it replaces (the arm vertices that follow a collarbone, weight > 0.55, in this
      // bind space; that box runs in to the collar, so only its outer edge and top count): scaled by MANT_PFIT[0], its outer edge MANT_PFIT[2] x the cuirass
      // width beyond that pauldron's, its top MANT_PFIT[1] x the cuirass height above that pauldron's top, its middle front-back over that pauldron's
      const tb = [null, new THREE.Box3(), new THREE.Box3()]; if (am) { const g = am.geometry, gp = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, ok = am.skeleton.bones.indexOf(ch);
        const D = new THREE.Matrix4().copy(sk.boneInverses[bi]).invert().multiply(am.skeleton.boneInverses[ok]).multiply(am.bindMatrix), cl = new Set(['clavicleL_026', 'clavicleR_051'].map(n => am.skeleton.bones.findIndex(b => b.name === n))), v = V3();
        for (let i = 0; i < gp.count; i++) { let w = 0; for (let e = 0; e < 4; e++) if (cl.has(si.getComponent(i, e))) w += sw.getComponent(i, e); if (w <= 0.55) continue; v.fromBufferAttribute(gp, i).applyMatrix4(D); tb[v.x > c.x ? 1 : 2].expandByPoint(v); } }
      MANT.fitInfo = Object.assign(MANT.fitInfo || {}, { cuirass: [c.toArray(), sz.toArray()], target: tb.map(b => b && !b.isEmpty() ? [b.min.toArray(), b.max.toArray()] : null), piece0: parts.map(r => r.box ? [r.box.min.toArray(), r.box.max.toArray()] : null) });
      const [kp, lift, out] = MANT_PFIT; for (const side of [1, 2]) { const r = parts[side], t = tb[side]; if (!r.box || t.isEmpty()) continue; const pb = r.box, ps = pb.getSize(V3()), pc = pb.getCenter(V3()), ts = t.getSize(V3()), tc = t.getCenter(V3()), f = kp, sg = side === 1 ? 1 : -1, ox = (sg > 0 ? t.max.x : t.min.x) + sg * out * sz.x - sg * ps.x * f / 2;
        const F = new THREE.Matrix4().makeTranslation(ox, t.max.y + lift * sz.y - (pb.max.y - pc.y) * f, tc.z).multiply(new THREE.Matrix4().makeScale(f, f, f)).multiply(new THREE.Matrix4().makeTranslation(-pc.x, -pc.y, -pc.z));
        for (const mesh of r.hold.children) mesh.matrix.premultiply(F); r.box.applyMatrix4(F); }
      MANT.fitInfo.piece = parts.map(r => r.box ? [r.box.min.toArray(), r.box.max.toArray()] : null);
      // 12-13 (user 03:51: "the bone armour is only in front, the back is bare"): a bone backplate (spine, shoulder blades, ribs on leather straps, its own model)
      // on the chest joint with the collar. The model comes on its side, so it is turned about the up axis until its wide side runs across the back and the
      // side with the spine (the vertebrae fill the middle of that face; the open front has none) faces back; then its width is MANT_BACK_FIT[0] x the
      // cuirass's, its top MANT_BACK_FIT[1] x the cuirass height below the cuirass top, and its spine MANT_BACK_FIT[2] x the cuirass depth behind the
      // cuirass's own back surface, its depth MANT_BACK_FIT[3] of its own (the cage would stand off the waist like a pack). ?noboneback: without it.
      // 12-13 15:1x (user DM 14:52: the bone armour's back comes down too far): MANT_BACK_FIT[5] squeezes its height about its top (0.75; [4] is the cage thickness the tight pull below uses, 0.12) and its top sits 2 % of the cuirass height above the cuirass top (was 4 % below), so the cage covers the shoulders to above the belt instead of hanging over the belt to the hips (photo 140). ?bklow = before.
      const BK = MANT_BACK[k] && P[MANT_BACK[k]]; if (BK) { const h2 = BK.scene.clone(true); h2.updateMatrixWorld(true); const pts = []; h2.traverse(o => { if (!o.isMesh) return; const gp = o.geometry.attributes.position; for (let i = 0; i < gp.count; i++) pts.push(V3().fromBufferAttribute(gp, i).applyMatrix4(o.matrixWorld)); });
        const b0 = new THREE.Box3().setFromPoints(pts), s0 = b0.getSize(V3()), turn = s0.x < s0.z, R = new THREE.Matrix4().makeRotationY(turn ? Math.PI / 2 : 0); for (const q of pts) q.applyMatrix4(R);
        const b1 = new THREE.Box3().setFromPoints(pts), s1 = b1.getSize(V3()), c1 = b1.getCenter(V3()); let nb = 0, nf = 0; for (const q of pts) if (Math.abs(q.x - c1.x) < 0.1 * s1.x) { if (q.z < b1.min.z + 0.2 * s1.z) nb++; else if (q.z > b1.max.z - 0.2 * s1.z) nf++; }
        if (nf > nb) { R.premultiply(new THREE.Matrix4().makeRotationY(Math.PI)); for (const q of pts) q.set(-q.x, q.y, -q.z); b1.setFromPoints(pts); b1.getCenter(c1); }
        // the knight's back is hunched (its upper back stands further out than its waist) and the model's spine is straight, so it is also tilted about
        // the left-right axis to lie along that back: in 10 bands from its top down, the hindmost cuirass point and the hindmost model point across the
        // middle 60 % of the width; the tilt (-0.6..0.6 rad) that leaves the smallest mean gap once the model is moved out until no band is closer than the gap
        const [kw, dn, gap, kd = 1, , ky = 1] = MANT_BACK_FIT, sc = sz.x * kw / s1.x, top = bw.max.y - dn * sz.y, hM = s1.y * sc * ky, NB = 10, cz = new Array(NB).fill(Infinity);
        for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i).applyMatrix4(bm.bindMatrix); const t = Math.floor((top - v.y) / hM * NB); if (t >= 0 && t < NB && Math.abs(v.x - c.x) < 0.3 * sz.x) cz[t] = Math.min(cz[t], v.z); }
        const P0 = new THREE.Matrix4().makeTranslation(c.x, top, 0).multiply(new THREE.Matrix4().makeScale(sc, sc * ky, sc * kd)).multiply(new THREE.Matrix4().makeTranslation(-c1.x, -b1.max.y, -b1.min.z)), pp = pts.map(q => q.clone().applyMatrix4(P0)).filter(q => Math.abs(q.x - c.x) < 0.3 * s1.x * sc);
        let best = null; for (let th = -0.6; th <= 0.601; th += 0.02) { const co = Math.cos(th), si = Math.sin(th), mz = new Array(NB).fill(Infinity);
          for (const q of pp) { const y = top + (q.y - top) * co - q.z * si, z = (q.y - top) * si + q.z * co, t = Math.floor((top - y) / hM * NB); if (t >= 0 && t < NB) mz[t] = Math.min(mz[t], z); }
          let dz = Infinity, n = 0, sum = 0; for (let t = 0; t < NB; t++) if (isFinite(cz[t]) && isFinite(mz[t])) dz = Math.min(dz, cz[t] - gap * sz.z - mz[t]); if (!isFinite(dz)) continue;
          for (let t = 0; t < NB; t++) if (isFinite(cz[t]) && isFinite(mz[t])) { sum += cz[t] - (mz[t] + dz); n++; } if (n && (!best || sum / n < best.g)) best = { th, dz, g: sum / n }; }
        const th = best ? best.th : 0, dz = best ? best.dz : 0, F = new THREE.Matrix4().makeTranslation(0, top, dz).multiply(new THREE.Matrix4().makeRotationX(th)).multiply(new THREE.Matrix4().makeTranslation(0, -top, 0)).multiply(P0).multiply(R);
        MANT.fitInfo.back = { turn, flip: nf > nb, nb, nf, sc: +sc.toFixed(3), size: s1.clone().multiplyScalar(sc).toArray().map(x => +x.toFixed(3)), top: +top.toFixed(3), tilt: +th.toFixed(2), dz: +dz.toFixed(3), meanGap: best && +best.g.toFixed(3), cz: cz.map(x => +x.toFixed(3)) };
        h2.traverse(o => { if (!o.isMesh) return; const m = o.material.clone(); m.userData.c0 = m.color.clone(); m.userData.fk = 0.45; m.envMapIntensity = 0.7; m.emissiveMap = m.map; m.emissive.setRGB(0, 0, 0); L.mats.push(m); player.mats.push(m);
          const A = new THREE.Matrix4().copy(F).multiply(o.matrixWorld), g = BACK_TIGHT ? tight(o.geometry, A) : o.geometry;
          if (BACK_SKIN && g !== o.geometry) { wearSkin(G, skinBack(g), m, 'back'); return; }
          const mesh = new THREE.Mesh(g, m); mesh.matrixAutoUpdate = false; if (g === o.geometry) mesh.matrix.copy(A); mesh.castShadow = true; mesh.frustumCulled = false; parts[0].hold.add(mesh); (MANT.back = MANT.back || []).push(mesh); MANT.bm = bm; }); } };
    // a skinned piece of a rigid kind goes in its group, which then sits where the body mesh sits (shown and hidden with the kind)
    const wearSkin = (G, g, m, list) => { const sm = new THREE.SkinnedMesh(g, m); sm.castShadow = true; sm.frustumCulled = false; sm.bindMode = bm.bindMode; G.add(sm); sm.bind(sk, bm.bindMatrix); (MANT[list] = MANT[list] || []).push(sm); MANT.bm = bm;
      if (!G.parent) { bm.parent.add(G); G.position.copy(bm.position); G.quaternion.copy(bm.quaternion); G.scale.copy(bm.scale); } };
    // 12-13 (user 04:33, second look): even fitted close in the bind pose, the cage rode rigid on the chest joint, and in the greatsword stance (leaning
    // forward, hips under) the waist moved away from it: from the side its lower ribs stood ~8 cm off the belt like a cape. Now the backplate is skinned
    // like the cuirass: each cage point takes the joint weights of its 6 nearest cuirass points (closer ones count more), so it bends with the back.
    // ?bonerigid: rigid on the chest joint as before.
    const skinBack = (g0, plate) => { const q0 = g0.attributes.position, n0 = g0.attributes.normal, N = q0.count, v = V3(), inv = bm.bindMatrix.clone().invert(), nm = new THREE.Matrix3().getNormalMatrix(inv);
      const q = bm.geometry.attributes.position, si = bm.geometry.attributes.skinIndex, sw = bm.geometry.attributes.skinWeight, nb = q.count, BP = new Float32Array(nb * 3); for (let i = 0; i < nb; i++) { v.fromBufferAttribute(q, i).applyMatrix4(bm.bindMatrix); BP[i * 3] = v.x; BP[i * 3 + 1] = v.y; BP[i * 3 + 2] = v.z; }
      const hc = 0.05 * sz.x, G2 = new Map(); for (let i = 0; i < nb; i++) { const k = Math.floor(BP[i * 3] / hc) + ',' + Math.floor(BP[i * 3 + 1] / hc) + ',' + Math.floor(BP[i * 3 + 2] / hc); let l = G2.get(k); if (!l) G2.set(k, l = []); l.push(i); }
      const P = new Float32Array(N * 3), JI = new Uint16Array(N * 4), JW = new Float32Array(N * 4);
      for (let i = 0; i < N; i++) { v.fromBufferAttribute(q0, i); const ix = Math.floor(v.x / hc), iy = Math.floor(v.y / hc), iz = Math.floor(v.z / hc); let c6 = [];
        for (let r = 1; r <= 8 && c6.length < 6; r++) { c6 = []; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c3 = -r; c3 <= r; c3++) { const l = G2.get((ix + a) + ',' + (iy + b) + ',' + (iz + c3)); if (l) for (const j of l) c6.push([(BP[j * 3] - v.x) ** 2 + (BP[j * 3 + 1] - v.y) ** 2 + (BP[j * 3 + 2] - v.z) ** 2, j]); } }
        c6.sort((x, y) => x[0] - y[0]); const acc = new Map(); for (const [d, j] of c6.slice(0, 6)) { const f = 1 / (Math.sqrt(d) + 0.01 * sz.x) ** 2; for (let e = 0; e < 4; e++) { const w = sw.getComponent(j, e); if (w > 0) { const b = si.getComponent(j, e); acc.set(b, (acc.get(b) || 0) + w * f); } } }
        if (plate && RIGID_SHELL) { let t0 = 0; for (const w of acc.values()) t0 += w; const c = RIGID_SHELL[2] * (1 - smooth01((v.y - plate.min.y) / Math.max(1e-6, plate.max.y - plate.min.y), RIGID_SHELL[0], RIGID_SHELL[1])) + (1 - RIGID_SHELL[2]); for (const [b, w] of acc) acc.set(b, w / (t0 || 1) * c); acc.set(bi, (acc.get(bi) || 0) + (1 - c)); }   /* ?rigidshell: the plate held by the chest joint alone above its waist band (see RIGID_SHELL) */
        const top = [...acc].sort((x, y) => y[1] - x[1]).slice(0, 4), tw = top.reduce((t, x) => t + x[1], 0) || 1; if (!top.length) top.push([bi, 1]); top.forEach(([b, w], e) => { JI[i * 4 + e] = b; JW[i * 4 + e] = w / tw; });
        v.applyMatrix4(inv); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; }
      const g = new THREE.BufferGeometry(); for (const k in g0.attributes) if (k !== 'position' && k !== 'normal') g.setAttribute(k, g0.attributes[k]); g.setAttribute('position', new THREE.BufferAttribute(P, 3));
      if (n0) { const N3 = new Float32Array(N * 3); for (let i = 0; i < N; i++) { v.fromBufferAttribute(n0, i).applyMatrix3(nm).normalize(); N3[i * 3] = v.x; N3[i * 3 + 1] = v.y; N3[i * 3 + 2] = v.z; } g.setAttribute('normal', new THREE.BufferAttribute(N3, 3)); }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(JI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(JW, 4)); if (g0.index) g.setIndex(g0.index); g.computeBoundingBox(); g.computeBoundingSphere(); return g; };
    // 12-13 (user 04:33: "bone armour should sit tight on the body; why does it splay off it like a cape"): the cage kept its own round shape, so from the
    // side its lower ribs stood a hand's width off the waist. Now every cage point further from the cuirass than the gap (MANT_BACK_FIT[2]) plus the
    // cage's own thickness (MANT_BACK_FIT[4] x the cuirass depth) is drawn in towards its nearest cuirass point by the excess; the pulls are then
    // averaged over neighbours (so ribs bend, not crumple). The cage's inside lies on the plate, its bones keep their relief up to that thickness.
    // ?boneloose: without. MANT.fitInfo.tight: how far the cage stands off (share of points beyond gap + thickness, and the 95th percentile, in
    // cuirass depths) before and after.
    const tight = (g0, A, lab = 'tight') => { const q0 = g0.attributes.position, n0 = g0.attributes.normal, N = q0.count, P3 = new Float32Array(N * 3), v = V3(), w = V3(), nm = new THREE.Matrix3().getNormalMatrix(A);
      for (let i = 0; i < N; i++) { v.fromBufferAttribute(q0, i).applyMatrix4(A); P3[i * 3] = v.x; P3[i * 3 + 1] = v.y; P3[i * 3 + 2] = v.z; }
      const q = bm.geometry.attributes.position, nb = q.count, BP = new Float32Array(nb * 3); for (let i = 0; i < nb; i++) { v.fromBufferAttribute(q, i).applyMatrix4(bm.bindMatrix); BP[i * 3] = v.x; BP[i * 3 + 1] = v.y; BP[i * 3 + 2] = v.z; }
      const hc = 0.06 * sz.x, key = (x, y, z) => Math.floor(x / hc) + ',' + Math.floor(y / hc) + ',' + Math.floor(z / hc), G = new Map(); for (let i = 0; i < nb; i++) { const k = key(BP[i * 3], BP[i * 3 + 1], BP[i * 3 + 2]); let l = G.get(k); if (!l) G.set(k, l = []); l.push(i); }
      const near = (x, y, z) => { const ix = Math.floor(x / hc), iy = Math.floor(y / hc), iz = Math.floor(z / hc); let best = Infinity, bi = -1; for (let r = 1; r <= 6 && bi < 0; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c3 = -r; c3 <= r; c3++) { const l = G.get((ix + a) + ',' + (iy + b) + ',' + (iz + c3)); if (!l) continue; for (const i of l) { const d = (BP[i * 3] - x) ** 2 + (BP[i * 3 + 1] - y) ** 2 + (BP[i * 3 + 2] - z) ** 2; if (d < best) { best = d; bi = i; } } } return bi; };
      const lim = (MANT_BACK_FIT[2] + (MANT_BACK_FIT[4] || 0.12)) * sz.z, DP = new Float32Array(N * 3), dist = new Float32Array(N);
      for (let i = 0; i < N; i++) { const x = P3[i * 3], y = P3[i * 3 + 1], z = P3[i * 3 + 2], j = near(x, y, z); if (j < 0) continue; w.set(BP[j * 3] - x, BP[j * 3 + 1] - y, BP[j * 3 + 2] - z); const d = w.length(); dist[i] = d; if (d > lim) { w.multiplyScalar((d - lim) / d); DP[i * 3] = w.x; DP[i * 3 + 1] = w.y; DP[i * 3 + 2] = w.z; } }
      const sh = 0.05 * sz.x, SG = new Map(), sk2 = (x, y, z) => Math.floor(x / sh) + ',' + Math.floor(y / sh) + ',' + Math.floor(z / sh); for (let i = 0; i < N; i++) { const k = sk2(P3[i * 3], P3[i * 3 + 1], P3[i * 3 + 2]); let l = SG.get(k); if (!l) SG.set(k, l = []); l.push(i); }
      const P2 = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const x = P3[i * 3], y = P3[i * 3 + 1], z = P3[i * 3 + 2], ix = Math.floor(x / sh), iy = Math.floor(y / sh), iz = Math.floor(z / sh); let sx = 0, sy = 0, sz2 = 0, n = 0;
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c3 = -1; c3 <= 1; c3++) { const l = SG.get((ix + a) + ',' + (iy + b) + ',' + (iz + c3)); if (!l) continue; for (const k of l) { if ((P3[k * 3] - x) ** 2 + (P3[k * 3 + 1] - y) ** 2 + (P3[k * 3 + 2] - z) ** 2 > sh * sh) continue; sx += DP[k * 3]; sy += DP[k * 3 + 1]; sz2 += DP[k * 3 + 2]; n++; } }
        n = n || 1; P2[i * 3] = x + Math.max(Math.abs(DP[i * 3]), Math.abs(sx / n)) * Math.sign(sx / n || DP[i * 3]); P2[i * 3 + 1] = y + sy / n; P2[i * 3 + 2] = z + Math.max(Math.abs(DP[i * 3 + 2]), Math.abs(sz2 / n)) * Math.sign(sz2 / n || DP[i * 3 + 2]); }
      const stand = P => { const d = []; for (let i = 0; i < N; i++) { const j = near(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); if (j >= 0) d.push(Math.hypot(BP[j * 3] - P[i * 3], BP[j * 3 + 1] - P[i * 3 + 1], BP[j * 3 + 2] - P[i * 3 + 2])); } d.sort((a, b) => a - b); return { beyond: +(d.filter(x => x > lim * 1.05).length / d.length).toFixed(3), p95: +(d[Math.floor(d.length * 0.95)] / sz.z).toFixed(3), max: +(d[d.length - 1] / sz.z).toFixed(3) }; };
      (MANT.fitInfo = MANT.fitInfo || {})[lab] = { lim: +(lim / sz.z).toFixed(3), before: stand(P3), after: stand(P2) };
      const g = new THREE.BufferGeometry(); for (const k in g0.attributes) if (k !== 'position' && k !== 'normal') g.setAttribute(k, g0.attributes[k]); g.setAttribute('position', new THREE.BufferAttribute(P2, 3));
      if (n0) { const N3 = new Float32Array(N * 3); for (let i = 0; i < N; i++) { v.fromBufferAttribute(n0, i).applyMatrix3(nm).normalize(); N3[i * 3] = v.x; N3[i * 3 + 1] = v.y; N3[i * 3 + 2] = v.z; } g.setAttribute('normal', new THREE.BufferAttribute(N3, 3)); }
      if (g0.index) g.setIndex(g0.index); return g; };
    // ?boneset (see SET_FIT above). The whole model is first placed as one: scaled so the leather shell is SET_FIT[0] x the cuirass box wide, its top on the
    // cuirass top, its middle on the cuirass's middle. The shell and the collar are then skinned like the cuirass they replace (skinBack: each point takes the
    // joints of its nearest cuirass points, so the set bends at the waist with the body); each skull pauldron is a rigid piece on its collarbone that turns with
    // the upper arm (MANT.follow), as the mantle's skull pauldrons do. MANT.fitInfo.set: the numbers of the fit (boxes in the cuirass's bind space).
    const toBind = (g0, A) => { const q0 = g0.attributes.position, n0 = g0.attributes.normal, N = q0.count, P3 = new Float32Array(N * 3), N3 = new Float32Array(N * 3), v = V3(), nm = new THREE.Matrix3().getNormalMatrix(A);
      for (let i = 0; i < N; i++) { v.fromBufferAttribute(q0, i).applyMatrix4(A); P3[i * 3] = v.x; P3[i * 3 + 1] = v.y; P3[i * 3 + 2] = v.z; if (n0) { v.fromBufferAttribute(n0, i).applyMatrix3(nm).normalize(); N3[i * 3] = v.x; N3[i * 3 + 1] = v.y; N3[i * 3 + 2] = v.z; } }
      const g = new THREE.BufferGeometry(); for (const a in g0.attributes) if (a !== 'position' && a !== 'normal') g.setAttribute(a, g0.attributes[a]); g.setAttribute('position', new THREE.BufferAttribute(P3, 3)); if (n0) g.setAttribute('normal', new THREE.BufferAttribute(N3, 3)); if (g0.index) g.setIndex(g0.index); return g; };
    // The set lies on the quilted coat, not on the plate: where the placed model is inside the coat (the knight is stockier than the model's figure) it is pushed
    // out. underLayer: the triangles of the cloth meshes whose corners follow the trunk (spine, collarbones, hips; sleeves and legs left out), in the cuirass's
    // bind space, with a grid; near(x, y, z, out): the closest point on them -> out = [how far outside along the surface normal (negative: inside), the normal x3,
    // how far off to the side, the closest point x3]. triGrid: the same search over any triangle list. conform: each point nearer than gap is owed a push along that normal; the pushes are spread (largest within the radius, then
    // averaged) so a rib moves with the leather under it and the relief stays; what a point still lacks after that is added on its own.
    const underLayer = (meshes, re) => { const T = [], Nn = [], v = V3(), parts = [];
      for (const o of meshes) { const g = o.geometry, gp = g.attributes.position, gn = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, ix = g.index, ok = o.skeleton ? o.skeleton.bones.indexOf(ch) : -1; if (ok < 0 || !ix || !gn || !si) continue;
        const D = new THREE.Matrix4().copy(sk.boneInverses[bi]).invert().multiply(o.skeleton.boneInverses[ok]).multiply(o.bindMatrix), Nm = new THREE.Matrix3().getNormalMatrix(D), tr = o.skeleton.bones.map(b => re.test(b.name)), n = gp.count, keep = new Uint8Array(n), PP = new Float32Array(n * 3), PN = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) { let w = 0; for (let e = 0; e < 4; e++) if (tr[si.getComponent(i, e)]) w += sw.getComponent(i, e); keep[i] = w >= 0.5 ? 1 : 0; v.fromBufferAttribute(gp, i).applyMatrix4(D); PP[i * 3] = v.x; PP[i * 3 + 1] = v.y; PP[i * 3 + 2] = v.z; v.fromBufferAttribute(gn, i).applyMatrix3(Nm).normalize(); PN[i * 3] = v.x; PN[i * 3 + 1] = v.y; PN[i * 3 + 2] = v.z; } parts.push({ o, PP, PN, keep, D });
        for (let t = 0; t < ix.count; t += 3) { const a = ix.getX(t), b = ix.getX(t + 1), d = ix.getX(t + 2); if (!(keep[a] && keep[b] && keep[d])) continue; for (const i of [a, b, d]) { T.push(PP[i * 3], PP[i * 3 + 1], PP[i * 3 + 2]); Nn.push(PN[i * 3], PN[i * 3 + 1], PN[i * 3 + 2]); } } }
      return Object.assign(triGrid(T, Nn), { parts }); };
    const triGrid = (T, Nn) => { const nt = T.length / 9, H2 = 0.1 * sz.x, grid = new Map(), fl = x => Math.floor(x / H2);
      for (let t = 0; t < nt; t++) { const o = t * 9; for (let x = fl(Math.min(T[o], T[o + 3], T[o + 6])); x <= fl(Math.max(T[o], T[o + 3], T[o + 6])); x++) for (let y = fl(Math.min(T[o + 1], T[o + 4], T[o + 7])); y <= fl(Math.max(T[o + 1], T[o + 4], T[o + 7])); y++) for (let z = fl(Math.min(T[o + 2], T[o + 5], T[o + 8])); z <= fl(Math.max(T[o + 2], T[o + 5], T[o + 8])); z++) { const k = x + ',' + y + ',' + z; let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(t); } }
      const near = (px, py, pz, out) => { let best = Infinity, bt = -1, bu = 0, bv = 0, bw2 = 0; const cx = fl(px), cy = fl(py), cz = fl(pz), seen = new Set();
        for (let r = 1; r <= 4 && best > ((r - 1) * H2) ** 2; r++) for (let x = cx - r; x <= cx + r; x++) for (let y = cy - r; y <= cy + r; y++) for (let z = cz - r; z <= cz + r; z++) { if (r > 1 && Math.max(Math.abs(x - cx), Math.abs(y - cy), Math.abs(z - cz)) < r) continue; const l = grid.get(x + ',' + y + ',' + z); if (!l) continue;
          for (const t of l) { if (seen.has(t)) continue; seen.add(t); const o = t * 9, ax = T[o], ay = T[o + 1], az = T[o + 2], abx = T[o + 3] - ax, aby = T[o + 4] - ay, abz = T[o + 5] - az, acx = T[o + 6] - ax, acy = T[o + 7] - ay, acz = T[o + 8] - az, apx = px - ax, apy = py - ay, apz = pz - az;
            const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; let u = 1, v2 = 0, w = 0;   // the closest point of the triangle, as corner shares
            if (!(d1 <= 0 && d2 <= 0)) { const bpx = apx - abx, bpy = apy - aby, bpz = apz - abz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
              if (d3 >= 0 && d4 <= d3) { u = 0; v2 = 1; } else { const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { v2 = d1 / (d1 - d3); u = 1 - v2; } else { const cpx = apx - acx, cpy = apy - acy, cpz = apz - acz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
                if (d6 >= 0 && d5 <= d6) { u = 0; w = 1; } else { const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { w = d2 / (d2 - d6); u = 1 - w; } else { const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { w = (d4 - d3) / (d4 - d3 + d5 - d6); v2 = 1 - w; u = 0; } else { const dn = 1 / (va + vb + vc); v2 = vb * dn; w = vc * dn; u = 1 - v2 - w; } } } } } }
            const qx = ax + abx * v2 + acx * w - px, qy = ay + aby * v2 + acy * w - py, qz = az + abz * v2 + acz * w - pz, dd = qx * qx + qy * qy + qz * qz; if (dd < best) { best = dd; bt = t; bu = u; bv = v2; bw2 = w; } } }
        if (bt < 0) { out[0] = Infinity; return out; } const o = bt * 9; let nx = Nn[o] * bu + Nn[o + 3] * bv + Nn[o + 6] * bw2, ny = Nn[o + 1] * bu + Nn[o + 4] * bv + Nn[o + 7] * bw2, nz = Nn[o + 2] * bu + Nn[o + 5] * bv + Nn[o + 8] * bw2; const nl2 = Math.hypot(nx, ny, nz) || 1; nx /= nl2; ny /= nl2; nz /= nl2;
        const qx = T[o] * bu + T[o + 3] * bv + T[o + 6] * bw2, qy = T[o + 1] * bu + T[o + 4] * bv + T[o + 7] * bw2, qz = T[o + 2] * bu + T[o + 5] * bv + T[o + 8] * bw2, ex = px - qx, ey = py - qy, ez = pz - qz, d = ex * nx + ey * ny + ez * nz; out[5] = qx; out[6] = qy; out[7] = qz; out[0] = d; out[1] = nx; out[2] = ny; out[3] = nz; out[4] = Math.sqrt(Math.max(0, ex * ex + ey * ey + ez * ez - d * d)); return out; };
      return { nt, near }; };
    const conform = (g, U, gap, rad, lab) => { rad = Math.max(rad, 0.005 * sz.x); const q = g.attributes.position, N = q.count, o4 = [0, 0, 0, 0, 0], D = new Float32Array(N * 3), side = 0.06 * sz.x, cap = 0.3 * sz.z, need = [];
      const owe = (x, y, z, i) => { U.near(x, y, z, o4); if (!(o4[0] < gap) || o4[4] > side) return 0; const n = Math.min(cap, gap - o4[0]); if (i >= 0) { D[i * 3] = o4[1] * n; D[i * 3 + 1] = o4[2] * n; D[i * 3 + 2] = o4[3] * n; } return n; };
      for (let i = 0; i < N; i++) need.push(owe(q.getX(i), q.getY(i), q.getZ(i), i));
      const G2 = new Map(), fl = x => Math.floor(x / rad); for (let i = 0; i < N; i++) { const k = fl(q.getX(i)) + ',' + fl(q.getY(i)) + ',' + fl(q.getZ(i)); let l = G2.get(k); if (!l) G2.set(k, l = []); l.push(i); }
      const around = (i, f) => { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), cx = fl(x), cy = fl(y), cz = fl(z); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c3 = -1; c3 <= 1; c3++) { const l = G2.get((cx + a) + ',' + (cy + b) + ',' + (cz + c3)); if (!l) continue; for (const j of l) { const dd = (q.getX(j) - x) ** 2 + (q.getY(j) - y) ** 2 + (q.getZ(j) - z) ** 2; if (dd <= rad * rad) f(j, dd); } } };
      let D1 = new Float32Array(N * 3); for (let i = 0; i < N; i++) { let m = -1, mj = i; around(i, j => { const l = D[j * 3] ** 2 + D[j * 3 + 1] ** 2 + D[j * 3 + 2] ** 2; if (l > m) { m = l; mj = j; } }); D1[i * 3] = D[mj * 3]; D1[i * 3 + 1] = D[mj * 3 + 1]; D1[i * 3 + 2] = D[mj * 3 + 2]; }
      for (let it = 0; it < 2; it++) { const D2 = new Float32Array(N * 3); for (let i = 0; i < N; i++) { let sx = 0, sy = 0, sz2 = 0, sw = 0; around(i, (j, dd) => { const w = 1 - dd / (rad * rad) + 0.05; sx += D1[j * 3] * w; sy += D1[j * 3 + 1] * w; sz2 += D1[j * 3 + 2] * w; sw += w; }); D2[i * 3] = sx / sw; D2[i * 3 + 1] = sy / sw; D2[i * 3 + 2] = sz2 / sw; } D1 = D2; }
      const P3 = new Float32Array(N * 3); let left = 0, mv = []; for (let i = 0; i < N; i++) { let x = q.getX(i) + D1[i * 3], y = q.getY(i) + D1[i * 3 + 1], z = q.getZ(i) + D1[i * 3 + 2]; const n = owe(x, y, z, -1); if (n > 0) { left++; x += o4[1] * n; y += o4[2] * n; z += o4[3] * n; } P3[i * 3] = x; P3[i * 3 + 1] = y; P3[i * 3 + 2] = z; mv.push(Math.hypot(x - q.getX(i), y - q.getY(i), z - q.getZ(i))); }
      const srt = a => a.slice().sort((x, y) => x - y), pc = (a, f) => +(a[Math.min(a.length - 1, Math.floor(a.length * f))] / sz.z).toFixed(3), ns = srt(need), ms = srt(mv);
      (MANT.fitInfo = MANT.fitInfo || {})[lab] = { points: N, under: U.nt, gap: +(gap / sz.z).toFixed(3), owed: +(need.filter(x => x > 0).length / N).toFixed(3), owedP50: pc(ns, 0.5), owedP95: pc(ns, 0.95), owedMax: pc(ns, 1), movedP50: pc(ms, 0.5), movedP95: pc(ms, 0.95), movedMax: pc(ms, 1), fixedAlone: +(left / N).toFixed(3) };
      g.setAttribute('position', new THREE.BufferAttribute(P3, 3)); return g; };
    const wearSet = k => { const F = SETF[k], tag = k === 2 ? 'set' : 'set' + k, S = (MANT.S = MANT.S || {})[k] = {}, srcA = P[MANT_N[k]], h = srcA.scene.clone(true); h.updateMatrixWorld(true); const part = {}; h.traverse(o => { if (o.isMesh) for (const n of ['torso', 'collar', 'pauldL', 'pauldR']) if (o.name.startsWith(n)) part[n] = o; });
      if (!part.torso || !part.pauldL || !part.pauldR) { console.warn('set ' + k + ': pieces not found'); delete MANT.S[k]; return; }
      const [kw, kh, kd, up, fw, , cr, ch2, cl, kp, pl, po, pf] = F, hb = new THREE.Box3().setFromObject(part.torso), hs = hb.getSize(V3()), hc = hb.getCenter(V3()), s = sz.x * kw / hs.x;
      const PM = new THREE.Matrix4().compose(V3(c.x - hc.x * s, bw.max.y + up * sz.y - hb.max.y * s * kh, c.z - hc.z * s * kd + fw * sz.z), new THREE.Quaternion(), V3(s, s * kh, s * kd));
      const G = new THREE.Group(); G.visible = false; G.userData.baked = true; MANT.m[k] = G;
      const parts = G.userData.rigid = [[bi, -1], [pick('clavicleL'), pick('upperarmL')], [pick('clavicleR'), pick('upperarmR')]].map(([j, u]) => { const hold = new THREE.Group(); hold.matrixAutoUpdate = false; hold.visible = false; if (j >= 0) { hold.matrix.copy(sk.boneInverses[j]); sk.bones[j].add(hold); }
        const r = { j, u, hold, base: j >= 0 ? sk.boneInverses[j].clone() : new THREE.Matrix4() }; if (j >= 0 && u >= 0) { const Lb = new THREE.Matrix4().copy(sk.boneInverses[j]).multiply(sk.boneInverses[u].clone().invert()), t = V3(), sc = V3(); r.qb = new THREE.Quaternion(); Lb.decompose(t, r.qb, sc); r.qbi = r.qb.clone().invert(); } return r; });
      if (parts.some(r => r.j < 0 || sk.bones[r.u] && sk.bones[r.u].parent !== sk.bones[r.j])) { console.warn('set ' + k + ': joints not found'); delete MANT.m[k]; delete MANT.S[k]; return; }
      const m = part.torso.material.clone(); m.userData.c0 = m.color.clone(); m.userData.fk = 0.2; m.envMapIntensity = 0.7; if (F[26] > 0) m.userData.gain = F[26]; if (F[23] > 0) { m.metalness = F[23]; if (F[24] > 0) m.roughness = F[24]; }   /* 12-21 21:4x: the generated sets come with metalness 0 / roughness 0.9 (flat and dark); steel sets get a sheen from the scene's light */ m.emissiveMap = m.map; m.emissive.setRGB(0, 0, 0); L.mats.push(m); player.mats.push(m);
      const gap = F[13] * sz.z, U = gap > 0 && LOOK.clothes ? underLayer(LOOK.clothes.meshes.filter(o => o.isSkinnedMesh), /^(spine|clavicle|pelvis)/i) : null, lay = (g, lab) => U && U.nt ? conform(g, U, gap, F[14] * sz.x, lab) : g, shell = [];
      const boxOf = (o, A) => { const b = new THREE.Box3(), gp = o.geometry.attributes.position, v = V3(); for (let i = 0; i < gp.count; i++) b.expandByPoint(v.fromBufferAttribute(gp, i).applyMatrix4(A)); return b; }, info = { s: +s.toFixed(3), fit: F.slice() }, arr = b => [b.min.toArray().map(x => +x.toFixed(3)), b.max.toArray().map(x => +x.toFixed(3))];
      { const A = new THREE.Matrix4().copy(PM).multiply(part.torso.matrixWorld); info.torso = arr(boxOf(part.torso, A)); const g0 = toBind(part.torso.geometry, A); if (F[20] > 0 && g0.index) { const q = g0.attributes.position, I = g0.index, X0 = F[20] * sz.x, Y0 = bw.min.y + F[21] * sz.y, far = i => Math.abs(q.getX(i) - c.x) > X0 && q.getY(i) > Y0, keepI = []; for (let t = 0; t < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), d = I.getX(t + 2); if (!(far(a) && far(b) && far(d))) keepI.push(a, b, d); } info.topCut = (I.count - keepI.length) / 3; g0.setIndex(keepI); }
        const g = lay(g0, tag + 'Torso'); shell.push(g); g.computeBoundingBox(); wearSkin(G, skinBack(g, g.boundingBox.clone()), m, 'torso'); }
      if (part.collar && cr) { const A = new THREE.Matrix4().copy(PM).multiply(part.collar.matrixWorld), b = boxOf(part.collar, A), bc = b.getCenter(V3());   // the ring about its own upright axis, from its lower edge
        A.premultiply(new THREE.Matrix4().makeTranslation(bc.x, b.min.y + cl * sz.y, bc.z).multiply(new THREE.Matrix4().makeScale(cr, ch2, cr)).multiply(new THREE.Matrix4().makeTranslation(-bc.x, -b.min.y, -bc.z))); info.collar = arr(boxOf(part.collar, A)); const g = lay(toBind(part.collar.geometry, A), tag + 'Collar'); shell.push(g); wearSkin(G, skinBack(g), m, 'torso'); S.collar = MANT.torso[MANT.torso.length - 1]; }
      // What the set covers is left out of the under-layer while it is worn (a coarse cloth triangle under a finer shell pokes through between the shell's points even
      // when every point is outside it). A cloth point is covered when the shell's closest point is straight out along the cloth's normal, or just under it (not off to the side: under a
      // gap between the ribs the closest shell is the gap's edge); a triangle goes only when its corners, edge middles and centre are all covered, and a triangle that fails clears its corners, so its neighbours stay too (the safe side: more coat is drawn, the draw-in below keeps it under the shell). MANT.under: the flags.
      if (U && U.nt && F[15]) { const T = [], Nn = []; for (const g of shell) { const q = g.attributes.position, n = g.attributes.normal, ix = g.index; for (let t = 0; t < ix.count; t++) { const i = ix.getX(t); T.push(q.getX(i), q.getY(i), q.getZ(i)); Nn.push(n.getX(i), n.getY(i), n.getZ(i)); } }
        const S = triGrid(T, Nn), o8 = [0, 0, 0, 0, 0, 0, 0, 0], lim = 0.012 * sz.x, pok = 0.05 * sz.z, cov = (px, py, pz, nx, ny, nz) => { S.near(px, py, pz, o8); if (!(o8[0] < Infinity)) return false; const ex = o8[5] - px, ey = o8[6] - py, ez = o8[7] - pz, al = ex * nx + ey * ny + ez * nz; return al > -pok && Math.sqrt(Math.max(0, ex * ex + ey * ey + ez * ez - al * al)) < lim + 0.25 * Math.abs(al); };
        const clear = F[16] * sz.z, L0 = 0.03 * sz.x, L1 = 0.09 * sz.x, v = V3(), sb = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; for (let i = 0; i < T.length; i += 3) for (let e = 0; e < 3; e++) { sb[e] = Math.min(sb[e], T[i + e] - 2 * L1); sb[e + 3] = Math.max(sb[e + 3], T[i + e] + 2 * L1); }   // sb: the shell's box and a margin; nothing outside it is searched   // the coat drawn in: full under the shell and its small gaps, fading out over 3-9 % of the width to the side of it (the belt, the armholes, the neck stay joined to the rest of the coat)
        S.under = U.parts.map(({ o, PP, PN, keep, D }) => { const n = keep.length, f = new Uint8Array(n), bad = new Uint8Array(n), ix = o.geometry.index; let pos0 = null, pos1 = null, moved = 0; const C1 = new Float32Array(n * 3).fill(1);
          if (clear > 0) { const gp = o.geometry.attributes.position, Di = new THREE.Matrix4().copy(D).invert(), P1 = new Float32Array(n * 3); for (let i = 0; i < n; i++) { let t = 0; const px = PP[i * 3], py = PP[i * 3 + 1], pz = PP[i * 3 + 2], nx = PN[i * 3], ny = PN[i * 3 + 1], nz = PN[i * 3 + 2];
              if (!(px > sb[0] && px < sb[3] && py > sb[1] && py < sb[4] && pz > sb[2] && pz < sb[5])) o8[0] = Infinity; else S.near(px, py, pz, o8); if (o8[0] < Infinity) { const ex = o8[5] - px, ey = o8[6] - py, ez = o8[7] - pz, al = ex * nx + ey * ny + ez * nz, la = Math.sqrt(Math.max(0, ex * ex + ey * ey + ez * ez - al * al)); if (keep[i] && al > -2 * pok && la < L1) t = Math.min(0.08 * sz.z, Math.max(0, clear - al)) * (la <= L0 ? 1 : (L1 - la) / (L1 - L0));
                if (al > -2 * pok && la < 2 * L1) { const w = la <= L1 ? 1 : (2 * L1 - la) / L1; C1[i * 3] = C1[i * 3 + 1] = C1[i * 3 + 2] = 1 - (1 - SET_SHADE) * w; } }   // and shaded: the coat right under the shell (it shows where the set has no leather, beside the spine) is as dark as the leather, the rest keeps the cloth's tone
              if (t > 0) { moved++; v.set(px - nx * t, py - ny * t, pz - nz * t).applyMatrix4(Di); PP[i * 3] = px - nx * t; PP[i * 3 + 1] = py - ny * t; PP[i * 3 + 2] = pz - nz * t; } else v.fromBufferAttribute(gp, i); P1[i * 3] = v.x; P1[i * 3 + 1] = v.y; P1[i * 3 + 2] = v.z; }
            pos0 = gp; pos1 = new THREE.BufferAttribute(P1, 3); }
          const col1 = new THREE.BufferAttribute(C1, 3); for (let i = 0; i < n; i++) f[i] = keep[i] && cov(PP[i * 3], PP[i * 3 + 1], PP[i * 3 + 2], PN[i * 3], PN[i * 3 + 1], PN[i * 3 + 2]) ? 1 : 0;
          const mid = (...I) => { let x = 0, y = 0, z = 0, a = 0, b = 0, d = 0; for (const i of I) { x += PP[i * 3]; y += PP[i * 3 + 1]; z += PP[i * 3 + 2]; a += PN[i * 3]; b += PN[i * 3 + 1]; d += PN[i * 3 + 2]; } const l = Math.hypot(a, b, d) || 1, m2 = I.length; return cov(x / m2, y / m2, z / m2, a / l, b / l, d / l); };
          let tris = 0, gone = 0; for (let t = 0; t < ix.count; t += 3) { const a = ix.getX(t), b = ix.getX(t + 1), d = ix.getX(t + 2); if (keep[a] && keep[b] && keep[d]) tris++; if (!(f[a] && f[b] && f[d])) continue; if (!(mid(a, b) && mid(b, d) && mid(d, a) && mid(a, b, d))) bad[a] = bad[b] = bad[d] = 1; }
          for (let i = 0; i < n; i++) if (bad[i]) f[i] = 0; for (let t = 0; t < ix.count; t += 3) if (f[ix.getX(t)] && f[ix.getX(t + 1)] && f[ix.getX(t + 2)]) gone++; return { o, f, tris, gone, pos0, pos1, moved, col1 }; });
        info.under = S.under.map(u => [u.o.name, u.tris, u.gone, u.moved]); }
      // The coat gets a material of its own (a clone: the same look until the set is worn), so only it is darkened under the set and the trousers keep their cloth colour.
      if (U && U.parts.length) { const cp = U.parts.reduce((a, b) => (b.keep.reduce((x, y) => x + y, 0) > a.keep.reduce((x, y) => x + y, 0) ? b : a)).o; if (!MANT.coatMat) { const cm = cp.material.clone(); cm.userData.c0 = (cp.material.userData.c0 || cp.material.color).clone(); cp.material = cm; LOOK.clothes.mats.push(cm); player.mats.push(cm); MANT.coatMat = cm; }   // one coat material and one plain colour attribute for every set
        const u = (S.under || []).find(u => u.o === cp); if (u) { if (!MANT.coatCol0 && !cp.geometry.attributes.color) { MANT.coatMat.vertexColors = true; MANT.coatCol0 = new THREE.BufferAttribute(new Float32Array(cp.geometry.attributes.position.count * 3).fill(1), 3); cp.geometry.setAttribute('color', MANT.coatCol0); } if (MANT.coatCol0) u.col0 = MANT.coatCol0; } }
      const tb = [null, new THREE.Box3(), new THREE.Box3()]; if (am) { const g = am.geometry, gp = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, ok = am.skeleton.bones.indexOf(ch);   // the knight's own pauldrons, for the record (their outer edges: the span the set's is compared with)
        const D = new THREE.Matrix4().copy(sk.boneInverses[bi]).invert().multiply(am.skeleton.boneInverses[ok]).multiply(am.bindMatrix), cl2 = new Set(['clavicleL_026', 'clavicleR_051'].map(n => am.skeleton.bones.findIndex(b => b.name === n))), v = V3();
        for (let i = 0; i < gp.count; i++) { let w = 0; for (let e = 0; e < 4; e++) if (cl2.has(si.getComponent(i, e))) w += sw.getComponent(i, e); if (w <= 0.55) continue; v.fromBufferAttribute(gp, i).applyMatrix4(D); tb[v.x > c.x ? 1 : 2].expandByPoint(v); } }
      const mp = m.clone(); mp.userData.c0 = m.userData.c0.clone(); mp.userData.fk = m.userData.fk; if (F[27] > 0) mp.userData.gain = F[27]; L.mats.push(mp); player.mats.push(mp); S.pauldMat = mp; if (F[25] >= 0 && F[23] > 0) mp.metalness = F[25];   // the skulls' own material: aged darker than the ribs (SET_PDIM), two pale balls at the game camera otherwise
      info.pauldron = [null]; [part.pauldL, part.pauldR].forEach((o, e) => { const side = e + 1, sg = e ? -1 : 1, A = new THREE.Matrix4().copy(PM).multiply(o.matrixWorld), bc = boxOf(o, A).getCenter(V3());
        A.premultiply(new THREE.Matrix4().makeTranslation(bc.x + sg * po * sz.x, bc.y + pl * sz.y, bc.z + pf * sz.z).multiply(new THREE.Matrix4().makeScale(kp, kp * (F[28] || 1), kp)).multiply(new THREE.Matrix4().makeTranslation(-bc.x, -bc.y, -bc.z)));
        const mesh = new THREE.Mesh(o.geometry, mp); mesh.matrixAutoUpdate = false; mesh.matrix.copy(A); mesh.castShadow = true; mesh.frustumCulled = false; parts[side].hold.add(mesh); (MANT.pauld = MANT.pauld || []).push(mesh); parts[side].k0 = F[17] * Math.PI / 180; parts[side].k1 = F[18]; parts[side].box = boxOf(o, A); info.pauldron.push(arr(parts[side].box)); });
      info.knight = tb.map(b => b && !b.isEmpty() ? arr(b) : null); if (info.knight[1] && info.knight[2]) info.span = +((parts[1].box.max.x - parts[2].box.min.x) / (tb[1].max.x - tb[2].min.x)).toFixed(3);
      // The knight's own shoulder lames (and their straps and rivets) sit inside the skulls and cut through their jaws: each connected piece of the arms mesh that lies
      // at least 0.8 inside a skull's box is left out while the set is worn (whole pieces only, so no plate is left half cut). MANT.lames: the flags.
      if (am && F[19] && am.geometry.index) { const g = am.geometry, gp = g.attributes.position, ix = g.index, n = gp.count, ok = am.skeleton.bones.indexOf(ch), D = new THREE.Matrix4().copy(sk.boneInverses[bi]).invert().multiply(am.skeleton.boneInverses[ok]).multiply(am.bindMatrix), v = V3(), W = new Map(), id = new Int32Array(n), ins = new Uint8Array(n), bx = [parts[1].box, parts[2].box].map(b => F[22] > 0 ? b.clone().expandByVector(V3(F[22] * sz.x, F[22] * sz.y, F[22] * sz.z)) : b);   // F[22]: a small pauldron (the mail set's leather) cuts the knight's lames from a box grown by this much
        for (let i = 0; i < n; i++) { v.fromBufferAttribute(gp, i).applyMatrix4(D); ins[i] = bx.some(b => b.containsPoint(v)) ? 1 : 0; const key = Math.round(v.x * 2000) + ',' + Math.round(v.y * 2000) + ',' + Math.round(v.z * 2000); let w = W.get(key); if (w === undefined) W.set(key, w = W.size); id[i] = w; }
        const par = new Int32Array(W.size); for (let i = 0; i < par.length; i++) par[i] = i; const find = x => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; }; for (let t = 0; t < ix.count; t += 3) { const a = find(id[ix.getX(t)]); par[find(id[ix.getX(t + 1)])] = a; par[find(id[ix.getX(t + 2)])] = a; }
        const cnt = new Map(); for (let i = 0; i < n; i++) { const r = find(id[i]); let e = cnt.get(r); if (!e) cnt.set(r, e = [0, 0]); e[0]++; e[1] += ins[i]; } const f = new Uint8Array(n); let pieces = 0; for (const e of cnt.values()) if (e[1] / e[0] >= 0.8) pieces++; for (let i = 0; i < n; i++) { const e = cnt.get(find(id[i])); f[i] = e[1] / e[0] >= 0.8 ? 1 : 0; }
        S.lames = { geo: g, f }; info.lames = pieces; }
      MANT.fitInfo = Object.assign(MANT.fitInfo || {}, { cuirass: [c.toArray(), sz.toArray()], [tag]: info }); };
    const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _T = new THREE.Matrix4(), _R = new THREE.Matrix4(), _qs = new THREE.Quaternion(), _a1 = V3(), PFOL = Q.has('pauldold') ? null : (() => { const a = (Q.get('pauldf') || '').split(','); return [0.85, 0.2].map((d, i) => a[i] !== undefined && a[i] !== '' && isFinite(+a[i]) ? +a[i] : d); })();
    // 12-24: the shoulder plates follow where the upper arm points (PFOL[0] of its swing), and only a little of its roll about its own length (PFOL[1]). Before, 0.7 of the whole turn up to 55 deg
    // and 0.35 after it: with the arms stretched forward or raised (the new strikes) the plate stayed behind, under the armpit, and the shoulder showed bare quilting. ?pauldold: as before.
    // D-006 (12-21 20:4x): the two helmets with a mail aventail (1 bascinet, 3 crown) hang it over the neck where the set's vertebra ring sits, and the ring's bones
    // poked through the mail all round; with those two the ring is not drawn (the aventail is the neck guard then). Helmets 0 and 2 keep it (2 shows the neck bare without it).
    MANT.follow = () => { const Sc = MANT.S && MANT.S[2] && MANT.S[2].collar; if (Sc) Sc.visible = HELM.kind !== 1 && HELM.kind !== 3; const G = MANT.m[MANT.kind]; if (!G || !G.userData.rigid) return; for (const r of G.userData.rigid) { if (r.u < 0) continue; const ua = sk.bones[r.u], jp = ua.position;
      if (PFOL) { if (!r.ax) { const ch = ua.children.find(o => o.isBone); r.ax = ch ? ch.position.clone().normalize() : V3(0, 1, 0); r.a0 = r.ax.clone().applyQuaternion(r.qb); } _q2.copy(ua.quaternion).multiply(r.qbi); _a1.copy(r.ax).applyQuaternion(ua.quaternion); _qs.setFromUnitVectors(r.a0, _a1); _q2.premultiply(_q.copy(_qs).invert()); if (_q2.w < 0) _q2.set(-_q2.x, -_q2.y, -_q2.z, -_q2.w);
        _q.set(0, 0, 0, 1).slerp(_qs, PFOL[0]).multiply(_qs.set(0, 0, 0, 1).slerp(_q2, PFOL[1])); r.hold.matrix.makeTranslation(jp.x, jp.y, jp.z).multiply(_R.makeRotationFromQuaternion(_q)).multiply(_T.makeTranslation(-jp.x, -jp.y, -jp.z)).multiply(r.base); continue; }
      _q2.copy(ua.quaternion).multiply(r.qbi); let fk = MANT_ARMK; if (r.k0) { const th = 2 * Math.acos(Math.min(1, Math.abs(_q2.w))); if (th > r.k0) fk = (MANT_ARMK * r.k0 + r.k1 * (th - r.k0)) / th; } _q.set(0, 0, 0, 1).slerp(_q2, fk); r.hold.matrix.makeTranslation(jp.x, jp.y, jp.z).multiply(_R.makeRotationFromQuaternion(_q)).multiply(_T.makeTranslation(-jp.x, -jp.y, -jp.z)).multiply(r.base); } };
    for (let k = 0; k < MANT_N.length; k++) { const srcA = MANT_N[k] && P[MANT_N[k]]; if (!srcA) continue; if (MANT_RIGID.has(k)) { SETF[k] ? wearSet(k) : rigid(k); continue; } const h = srcA.scene.clone(true); h.updateMatrixWorld(true); const hb = new THREE.Box3().setFromObject(h), hs = hb.getSize(V3()), hc = hb.getCenter(V3());
      const G = new THREE.Group(); G.userData.fit = { hs, hc, hb }; G.visible = false; bm.parent.add(G); G.position.copy(bm.position); G.quaternion.copy(bm.quaternion); G.scale.copy(bm.scale); MANT.m[k] = G;
      h.traverse(o => { if (!o.isMesh) return; const g = new THREE.BufferGeometry(); g.setIndex(o.geometry.index); for (const a of ['uv']) if (o.geometry.attributes[a]) g.setAttribute(a, o.geometry.attributes[a]);
        const m = o.material.clone(); m.userData.c0 = m.color.clone(); m.userData.fk = 0.45; m.envMapIntensity = 0.7; m.emissiveMap = m.map; m.emissive.setRGB(0, 0, 0); L.mats.push(m); player.mats.push(m);
        const n = o.geometry.attributes.position.count, ji = new Uint16Array(n * 4), jw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { ji[i * 4] = bi; jw[i * 4] = 1; }   // until fitted: the model as it is, on the chest joint (never drawn: hidden)
        g.setAttribute('position', o.geometry.attributes.position); g.setAttribute('skinIndex', new THREE.BufferAttribute(ji, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(jw, 4));
        const sm = new THREE.SkinnedMesh(g, m); sm.userData.src = o; sm.castShadow = true; sm.frustumCulled = false; sm.bindMode = bm.bindMode; G.add(sm); });
      for (const sm of G.children) sm.bind(sk, bm.bindMatrix); } } }
function setMantKind(k) { if (MANT.kind === k) return; MANT.kind = k; if (MANT.bake) MANT.bake(k); for (const n in MANT.m) { MANT.m[n].visible = +n === k; for (const r of MANT.m[n].userData.rigid || []) r.hold.visible = +n === k; } if (typeof setCut === 'function') { setCut('arms', 'shoulder', !!MANT.m[k]); setCut('body', 'cuirass', !!MANT.m[k] && MANT_UPPER.has(k)); for (const s in MANT.S || {}) { const S = MANT.S[s]; if (S.lames) setCut('arms', 'setlames' + s, k === +s); (S.under || []).forEach((u, i) => setCut('under' + i, 'set' + s, k === +s)); }   // each set kind its own cut regions
    const W = MANT.S && MANT.S[k]; for (const S of Object.values(MANT.S || {})) (S.under || []).forEach((u, i) => { const w = W && W.under && W.under[i]; if (u.pos0) u.o.geometry.setAttribute('position', w && w.pos1 ? w.pos1 : u.pos0); if (u.col0) u.o.geometry.setAttribute('color', w && w.col0 ? w.col1 : u.col0); }); }
  if (LOOK.body) for (const o of LOOK.body.meshes) o.visible = !(MANT.m[k] && MANT_WHOLE.has(k)); }
// Chest shapes, step 3 (same request): gloves and boots. 건틀릿 (glove 0) and 사바톤 (boots 0) are the knight's own; 강철 손아귀 (1) a spiked blackened-steel
// bracer, 뼈 주먹 (2) arm bones lashed round the forearm with a skull at the wrist, 무덤 장화 (boots 1) a grave-mud leather boot cuff wrapped in linen,
// 강철 각반 (boots 2) a ridged steel greave with a winged knee cop: one model each (Magnific), worn on both forearms / both shins. These models come out at
// a slant, so the fit is by principal axes: the limb's own vertices skinned to the forearm / shin joint (taken in that joint's space) give its axis, middle,
// length and girth; the model's vertices give its own; the model is turned onto the limb's axis with its wider end at the elbow / knee, stretched to the
// limb's length x LIMB_FIT[0] and its girth x LIMB_FIT[1] (over the knight's own plate), rolled about the limb by LIMB_FIT[2] (right) / [3] (left),
// moved LIMB_FIT[4] x length toward the hand / foot. Finish of the gloves / boots at 45 %.
const LIMB = { g: { m: {}, kind: -1, part: 'arms', bones: ['armR_053', 'armL_028'] }, b: { m: {}, kind: -1, part: 'legs', bones: ['leg2R_020', 'leg2L_017'] } };
// 12-12 20:50 (user DM: armour that looks worse than the knight's own has no reason to exist): judged side by side with the knight's own pieces, the bone fist
// (brown wraps) and the grave boots (droopy bandages) looked worse, so those kinds wear the knight's own piece in their own finish (LIMB_TINT); steel kept.
// 12-13 (user 12-12 23:02: bone armour may be worn if it sits well): 뼈 주먹 wears its bone bracer again (rigid on the forearm, it sat well; the bone mantle was
// the bad one and is now worn rigid, see MANT_RIGID). ?nobone: as on 12-12.
const LIMB_N = SUITS_ON ? { g: [], b: [] } : { g: [null, 'g_steel', Q.has('nobone') ? null : 'g_bone', SETS ? 'g_setA' : null, SETS ? 'g_setB' : null], b: [null, null, 'b_steel', SETS ? 'b_setA' : null, SETS ? 'b_setB' : null] }, LIMB_TINT = { g: [null, null, [1.12, 1.05, 0.86], null, null], b: [null, [0.74, 0.7, 0.64], null, null, null] };   // [4]: the mourning knight's (?sets)   // 12-22 [3]: the ash pilgrim's bracer and greave (?sets)
const LIMB_FIT = { g: [null, [0.95, 1.04, 0, 0, 0, 1], [0.95, 1.04, 0, 0, 0, 1], (Q.get('gfita') || '0.95,1.04,0,0,0,1').split(',').map(Number), (Q.get('gfitb') || '0.95,1.04,0,0,0,1').split(',').map(Number)], b: [null, [0.95, 1.04, 0, 0, 0, 1], [0.95, 1.04, 0, 0, 0, 1], (Q.get('bfita') || '0.95,1.04,0,0,0,1').split(',').map(Number), (Q.get('bfitb') || '0.95,1.04,0,0,0,1').split(',').map(Number)] };   // 17:50: snug now the knight's own piece is not under it; flipped: each model's flared end (cuff, knee plate) was at the wrist / ankle
function axisOf(pts) { const c = V3(); for (const p of pts) c.add(p); c.multiplyScalar(1 / pts.length); const C = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (const p of pts) { const d = [p.x - c.x, p.y - c.y, p.z - c.z]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i * 3 + j] += d[i] * d[j]; }
  let a = V3(0.3, 1, 0.2).normalize(); for (let it = 0; it < 40; it++) a = V3(C[0] * a.x + C[1] * a.y + C[2] * a.z, C[3] * a.x + C[4] * a.y + C[5] * a.z, C[6] * a.x + C[7] * a.y + C[8] * a.z).normalize();
  let t0 = 1e9, t1 = -1e9; const ts = pts.map(p => { const t = V3().subVectors(p, c).dot(a); t0 = Math.min(t0, t); t1 = Math.max(t1, t); return t; });
  const rs = pts.map((p, i) => V3().subVectors(p, c).addScaledVector(a, -ts[i]).length()), sorted = rs.slice().sort((x, y) => x - y), r = sorted[Math.floor(sorted.length * 0.9)];
  let wa = 0, na = 0, wb = 0, nb = 0; const tm = (t0 + t1) / 2; ts.forEach((t, i) => { if (t < tm) { wa += rs[i]; na++; } else { wb += rs[i]; nb++; } });
  return { c, a, t0, t1, r, endA: wa / Math.max(1, na), endB: wb / Math.max(1, nb) }; }
LIMB.place = (g, k, side, f) => { const L = LIMB[g], h = L.m[k][side], { lim, mod } = h.userData.fit, [kl, kr, rollR, rollL, shift, flip] = f;   // flip: the model's other end at the elbow / knee
  const a = lim.a, b = flip ? mod.a.clone().negate() : mod.a, sl = (lim.t1 - lim.t0) * kl / (mod.t1 - mod.t0), sr = lim.r * kr / mod.r;
  const u = Math.abs(b.y) < 0.9 ? V3(0, 1, 0).cross(b).normalize() : V3(1, 0, 0).cross(b).normalize(), w = V3().crossVectors(b, u);
  const B = new THREE.Matrix4().makeBasis(u, b, w), S = new THREE.Matrix4().copy(B).multiply(new THREE.Matrix4().makeScale(sr, sl, sr)).multiply(B.clone().transpose());
  const R = new THREE.Matrix4().makeRotationAxis(a, side ? rollL : rollR).multiply(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(b, a)));
  const mid = V3().copy(lim.c).addScaledVector(a, (lim.t0 + lim.t1) / 2 + shift * (lim.t1 - lim.t0)), mm = V3().copy(mod.c).addScaledVector(mod.a, (mod.t0 + mod.t1) / 2);
  h.matrix.makeTranslation(mid.x, mid.y, mid.z).multiply(R).multiply(S).multiply(new THREE.Matrix4().makeTranslation(-mm.x, -mm.y, -mm.z)); };
for (const g of ['g', 'b']) { const L = LIMB[g], P0 = LOOK[L.part], sm = P0 && P0.meshes.find(o => o.isSkinnedMesh); if (!sm) continue;
  const sk = sm.skeleton, q = sm.geometry.attributes.position, si = sm.geometry.attributes.skinIndex, sw = sm.geometry.attributes.skinWeight;
  const lims = L.bones.map(n => { const bi = sk.bones.findIndex(b => b.name === n); if (bi < 0) return null; const M = new THREE.Matrix4().copy(sk.boneInverses[bi]).multiply(sm.bindMatrix), pts = [];
    for (let i = 0; i < q.count; i++) for (let j = 0; j < 4; j++) if (si.getComponent(i, j) === bi && sw.getComponent(i, j) > 0.5) { pts.push(V3().fromBufferAttribute(q, i).applyMatrix4(M)); break; }
    if (pts.length < 20) return null; const lim = axisOf(pts); if (lim.a.dot(lim.c) < 0) lim.a.negate();
    return { bone: sk.bones[bi], lim }; });
  for (let k = 0; k < LIMB_N[g].length; k++) { const src = LIMB_N[g][k] && P[LIMB_N[g][k]]; if (!src) continue; L.m[k] = [];
    const s0 = src.scene.clone(true); s0.updateMatrixWorld(true); const mp = []; s0.traverse(o => { if (o.isMesh) { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 2) mp.push(V3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)); } });
    const mod = axisOf(mp); if (mod.endA < mod.endB) mod.a.negate();   // the model's axis runs from its wide end (elbow / knee) to its narrow end
    lims.forEach((bl, side) => { if (!bl) return; const h0 = side ? src.scene.clone(true) : s0, holder = new THREE.Group(); holder.matrixAutoUpdate = false; holder.userData.fit = { lim: bl.lim, mod };
      holder.add(h0); holder.visible = false; bl.bone.add(holder); L.m[k][side] = holder; LIMB.place(g, k, side, LIMB_FIT[g][k]);
      h0.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; const m = o.material.clone(); m.userData.c0 = m.color.clone(); m.userData.fk = 0.45; m.envMapIntensity = 0.7; m.emissiveMap = m.map; m.emissive.setRGB(0, 0, 0); o.material = m; P0.mats.push(m); player.mats.push(m); } }); }); } }
// 12-12 17:50 (user DM: the armour still looks stuck on, not changed): the knight's own vambraces / greaves / pauldrons stayed under every other kind, so
// each glove, boot and mantle was a second shell over the first, thicker than the limb. Now the triangles of the knight's own piece that a worn one replaces
// (those whose three corners all follow its joints, weight > 0.55) are left out of the drawn index while it is worn: 'fore' the forearms (gloves), 'shin'
// the shins (boots), 'shoulder' the collarbone plates (a chest mantle). The hand, the sabaton and the blended rings at the joints stay, as the seam under the
// new piece's ends. CUT[part]: the part's geometry, its own index, one flag per vertex for each region, the regions now cut; the cut index is made once per mix.
const CUT = {};
function cutRegion(part, name, bones) { const P0 = LOOK[part], sm = P0 && P0.meshes.find(o => o.isSkinnedMesh); if (!sm || !sm.geometry.index || sm.geometry.groups.length > 1) return;
  const G = sm.geometry, C = CUT[part] || (CUT[part] = { geo: G, idx0: G.index, reg: {}, on: new Set(), cache: {} }), si = G.attributes.skinIndex, sw = G.attributes.skinWeight;
  const own = new Set(bones.map(n => sm.skeleton.bones.findIndex(b => b.name === n)).filter(i => i >= 0)), f = new Uint8Array(si.count);
  for (let i = 0; i < si.count; i++) { let w = 0; for (let j = 0; j < 4; j++) if (own.has(si.getComponent(i, j))) w += sw.getComponent(i, j); f[i] = w > 0.55 ? 1 : 0; } C.reg[name] = f; }
function setCut(part, name, on) { const C = CUT[part]; if (!C || !C.reg[name] || C.on.has(name) === on) return; on ? C.on.add(name) : C.on.delete(name);
  const key = [...C.on].sort().join('+'); if (!key) { C.geo.setIndex(C.idx0); return; }
  if (!C.cache[key]) { const I = C.idx0.array, R = [...C.on].map(n => C.reg[n]), keep = []; for (let t = 0; t < I.length; t += 3) if (!R.some(f => f[I[t]] && f[I[t + 1]] && f[I[t + 2]])) keep.push(I[t], I[t + 1], I[t + 2]);
    C.cache[key] = new THREE.BufferAttribute(new I.constructor(keep), 1); C.cache[key].cut = 1 - keep.length / I.length; }
  C.geo.setIndex(C.cache[key]); }
/* 12-22 (after user DM 15:52) ?rigidshell on the knight's own cuirass (body mesh): its plate was weighted to the clavicles and the three spine joints, so a raised arm or a strike's twist
   bent its upper half 14-17 cm (gdeform upper band). Above the waist band (from RIGID_SHELL[4] to RIGID_SHELL[3] of the way from the waist joint to the chest joint; the faulds below keep their weights) the trunk share of
   each point's weight goes to the chest joint; the upper-arm, neck and pelvis shares stay, so the armholes and the collar still follow their joints. */
if (RIGID_SHELL) { const bm = LOOK.body && LOOK.body.meshes.find(o => o.isSkinnedMesh), ch = player.rig && player.rig.chest; if (bm && ch) { const sk = bm.skeleton, bi = sk.bones.indexOf(ch), by = n => { const i = sk.bones.findIndex(b => b.name === n); return i < 0 ? null : new THREE.Matrix4().copy(sk.boneInverses[i]).invert().elements[13]; };
  const trunk = new Set(['spine_1_013', 'spine_2_014', 'spine_3_023', 'coreIK_022', 'clavicleL_026', 'clavicleR_051'].map(n => sk.bones.findIndex(b => b.name === n)).filter(i => i >= 0)), y0 = by('spine_1_013'), y1 = by('spine_3_023');
  if (bi >= 0 && y0 !== null && y1 !== null && y1 > y0) { const G = bm.geometry, si = G.attributes.skinIndex, sw = G.attributes.skinWeight, q = G.attributes.position, v = V3(), top = y0 + (y1 - y0) * (RIGID_SHELL[3] ?? 0.6); let moved = 0;
    for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i).applyMatrix4(bm.bindMatrix); const c = smooth01(v.y, y0 + (y1 - y0) * RIGID_SHELL[4], top); if (c <= 0) continue; const acc = new Map(); let tr = 0;
      for (let j = 0; j < 4; j++) { const b = si.getComponent(i, j), w = sw.getComponent(i, j); if (w <= 0) continue; if (trunk.has(b)) { tr += w; acc.set(b, (acc.get(b) || 0) + w * (1 - c)); } else acc.set(b, (acc.get(b) || 0) + w); }
      if (tr <= 0) continue; acc.set(bi, (acc.get(bi) || 0) + tr * c); const top4 = [...acc].sort((a, b) => b[1] - a[1]).slice(0, 4), t = top4.reduce((x, y) => x + y[1], 0) || 1;
      for (let j = 0; j < 4; j++) { si.setComponent(i, j, top4[j] ? top4[j][0] : 0); sw.setComponent(i, j, top4[j] ? top4[j][1] / t : 0); } moved++; }
    si.needsUpdate = sw.needsUpdate = true; MANT.rigidBody = { moved, y0: +y0.toFixed(3), y1: +y1.toFixed(3) }; } } }
cutRegion('arms', 'fore', LIMB.g.bones); cutRegion('legs', 'shin', LIMB.b.bones); cutRegion('arms', 'shoulder', ['clavicleL_026', 'clavicleR_051']); if (MANT_UPPER.size) cutRegion('body', 'cuirass', ['spine_3_023', 'spine_2_014']);   // ?boneset with the fauld kept: the cuirass above the waist is left out while the set is worn
for (const s in MANT.S || {}) (MANT.S[s].under || []).forEach((u, i) => { const G = u.o.geometry; if (!(G.index && G.groups.length <= 1)) return; const C = CUT['under' + i] = CUT['under' + i] || { geo: G, idx0: G.index, reg: {}, on: new Set(), cache: {} }; C.reg['set' + s] = u.f; });   // the cloth each set covers
for (const s in MANT.S || {}) { const l = MANT.S[s].lames; if (l && CUT.arms && CUT.arms.geo === l.geo) CUT.arms.reg['setlames' + s] = l.f; }   // the knight's shoulder lames under a set's pauldrons
function setLimbKind(g, k) { const L = LIMB[g]; if (L.kind === k) return; L.kind = k; for (const n in L.m) for (const h of L.m[n]) if (h) h.visible = +n === k; setCut(L.part, g === 'g' ? 'fore' : 'shin', !!L.m[k]); }
// 12-27 (K125, user DM 06:52 "the yellow weapons look wrong, give them the usual colour of a weapon"): every weapon is steel, whatever its rarity (a little cooler, brighter or darker); no gold rim, no gold motes. The rarity is told by
// the frame, the name and the light over it on the ground. ?wgold: as before
const WSTEEL = !Q.has('wgold'), FIN_WPN = WSTEEL ? [[0.9, 0.88, 0.84], [0.8, 0.84, 0.92], [1.04, 1.02, 0.98], [0.8, 0.76, 0.74]] : null, LEG_EM = WSTEEL ? [0, 0, 0] : [0.16, 0.035, 0.01];
const FIN = [[0.9, 0.88, 0.84], [0.56, 0.68, 1.06], [1.3, 1.02, 0.6], [0.98, 0.56, 0.42]], FIN_NONE = [0.46, 0.43, 0.4], FIN_ARM = [FIN[0], FIN[1], [0.8, 0.77, 0.74], [0.86, 0.8, 0.72]];   // FIN_ARM: a rare or legendary armour's steel stays steel, the gold is in the metal itself (K113)
// Rarity glow (user DM 12-13 14:53 "등급에 따라 금빛으로 화려하게 빛나는 그런거도"; audit E-1, armour spec 6): three candidates (?rim=a|b|c); 12-24 default d: b's slow breathing, softer, on legendary pieces and c's motes from legendary pieces only. ?rim=0: off.
// a: a gold rim on the edges facing away from the camera (fresnel, added to the emissive), stronger by rarity; b: a + the legendary rim breathes (3 s); c: a + gold motes rising
// round the hero, more for each rare / legendary piece worn. The shader is patched once at load (the same program for every rarity: only a uniform changes, no rebuild mid-fight).
const RIM_MODE = (Q.get('rim') || 'd').toLowerCase(), RIM_ON = /^[abcd]$/.test(RIM_MODE), RIM_K = (Q.get('rimk') || (RIM_MODE === 'd' ? '0,0.1,0.28,0.45' : '0,0.1,0.3,0.55')).split(',').map(Number), RIM_GOLD = new THREE.Color(...(Q.get('rimc') || '1,0.66,0.3').split(',').map(Number)), RIM_U = new WeakMap(), RIM_LIVE = new Set(), RIM_MOTE = new THREE.Color(2.6, 1.75, 0.7);
// 12-26 (K113, user DM 18:43 "not an effect that shines gold: armour really made of gold"): on armour the rim light, the red glow and the motes are gone and the metal itself is gold: full metal, polished on the raised work,
// black in the engraving, reflecting what stands round it. Legendary pieces are gold right through; rare ones are steel with the raised work gilded. Cloth and leather keep their colour (told apart by the saturation of
// the painted colour, and by the metal map where there is one). One uniform per material, no new program when a piece is changed. ?goldold: as before
const GOLD_ON = !Q.has('goldold') && RIM_ON, GOLD_K = [0, 0, 0.5, 1], GOLD_MOTE = GOLD_ON ? (WSTEEL ? [] : ['weapon']) : ['helm', 'chest', 'gloves', 'boots', 'weapon'];
/* K306b (user DM 01-02 17:42, a picture: the hero patched with flat orange): the gilding's own colour was copper (red twice the green) and so light that a fire's light filled it to one flat orange; on a rare piece it also flickered between gold and steel from one
   grain of the texture to the next. Now it is a dark yellow metal that lives off what it mirrors, and the gilding of a rare piece follows the larger forms. ?goldflat: as before */
const GOLDOLD = Q.has('goldflat'), GOLD_FS = `
  float gGild = 0.0;
  #ifdef USE_MAP
  if (goldK > 0.0) { vec3 gc = texture2D(map, vMapUv).rgb, gb = texture2D(map, vMapUv, 3.5).rgb; float hi = max(gc.r, max(gc.g, gc.b)), lo = min(gc.r, min(gc.g, gc.b)), hb = max(gb.r, max(gb.g, gb.b)), lb = min(gb.r, min(gb.g, gb.b));
    float msk = max(1.0 - smoothstep(0.42, 0.66, (hb - lb) / (hb + 0.02)), smoothstep(0.16, 0.3, min(gb.r, gb.g)));   // dark cloth and leather stay; pale bone counts as metal
    
    #ifdef USE_METALNESSMAP
    msk *= smoothstep(0.25, 0.6, texture2D(metalnessMap, vMetalnessMapUv).b);
    #endif
    #ifdef SUITGILD
    msk = texture2D(metalnessMap, vMetalnessMapUv).r;   // a suit says itself what may be gilded (red channel): cloth, fur and leather stay
    #endif
    float det = dot(gc, vec3(0.3, 0.6, 0.1)) / (dot(gb, vec3(0.3, 0.6, 0.1)) + 0.012), full = step(0.75, goldK);${GOLDOLD ? '' : ' vec3 gs = texture2D(map, vMapUv, 1.6).rgb, gw = texture2D(map, vMapUv, 5.5).rgb; float dw = dot(gs, vec3(0.3, 0.6, 0.1)) / (dot(gw, vec3(0.3, 0.6, 0.1)) + 0.012);'}
    gGild = msk * mix(${GOLDOLD ? 'smoothstep(0.98, 1.3, det)' : '0.9 * smoothstep(0.9, 1.5, dw)'}, 1.0, full);
    vec3 au = mix(${GOLDOLD ? 'vec3(0.1, 0.05, 0.016)' : 'goldCol * vec3(0.3, 0.3, 0.3)'}, goldCol, smoothstep(0.3, 0.95, det)) * mix(0.9, 1.12, smoothstep(0.95, 1.5, det))${GOLDOLD ? '' : ' * mix(1.0, 1.6, full)'};
    diffuseColor.rgb = mix(diffuseColor.rgb, au, gGild); metalnessFactor = mix(metalnessFactor, 1.0, gGild); roughnessFactor = mix(roughnessFactor, mix(0.5, goldR, smoothstep(0.5, 1.15, det)), gGild); }
  #endif
`, GOLD_ENV = `
  #if defined(USE_ENVMAP) && defined(STANDARD)
  if (gGild > 0.0) { radiance *= 1.0 + gGild * goldE; }
  #endif
  if (gGild > 0.0) { vec3 gr = reflect(-normalize(vViewPosition), normal); float up = gr.y * 0.5 + 0.5; radiance += gGild * goldF * (vec3(0.5, 0.52, 0.56) * smoothstep(0.62, 0.95, up) + vec3(0.95, 0.6, 0.32) * smoothstep(0.34, 0.5, up) * smoothstep(0.7, 0.52, up)); }
`, GOLDQ = (Q.get('goldq') || '').split(',');
const GOLD_U = { goldCol: { value: new THREE.Color(...(Q.get('goldc') || (GOLDOLD ? '0.54,0.268,0.064' : '0.16,0.122,0.044')).split(',').map(Number)) }, goldR: { value: +(GOLDQ[0] || (GOLDOLD ? 0.36 : 0.28)) }, goldE: { value: +(GOLDQ[1] || (GOLDOLD ? 0.6 : 1.6)) }, goldF: { value: +(GOLDQ[2] || (GOLDOLD ? 0.13 : 0.35)) } };
function rimPatch(m) { if (!RIM_ON || !m || !m.isMeshStandardMaterial) return null; let u = RIM_U.get(m); if (u) return u; u = { rimCol: { value: new THREE.Color(0, 0, 0) }, rimPow: { value: +(Q.get('rimp') || 2.4) } }; if (GOLD_ON) { u.goldK = { value: 0 }; Object.assign(u, GOLD_U); } RIM_U.set(m, u);
  const prev = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { if (prev) prev.call(m, sh, r); Object.assign(sh.uniforms, u); if (HLK !== 1) { sh.uniforms.hLift = HLIFT; sh.uniforms.hFill = HFILL; sh.fragmentShader = 'uniform float hLift, hFill;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', '{ vec3 hL = max(outgoingLight - totalEmissiveRadiance, vec3(0.)); outgoingLight += hL * (hLift - 1.) * ' + (GOLD_ON ? '(1. - .85 * min(goldK, 1.)) * ' : '') + '(1. - smoothstep(.05, .32, dot(hL, vec3(.3, .59, .11))))' + (CLR ? '; outgoingLight += (diffuseColor.rgb * .3 + vec3(.030, .032, .034)) * hFill * (.45 + .55 * dot(normal, normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz + vec3(0., 0., .6)))) * (1. - smoothstep(.04, .26, dot(hL, vec3(.3, .59, .11))))' : '') + '; }\n#include <opaque_fragment>'); } sh.fragmentShader = 'uniform vec3 rimCol;\nuniform float rimPow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += rimCol * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), rimPow);'); if (GOLD_ON) sh.fragmentShader = 'uniform float goldK, goldR, goldE, goldF;\nuniform vec3 goldCol;\n' + sh.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + GOLD_FS).replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n' + GOLD_ENV); };
  const pk = prev ? prev.toString() : ''; m.customProgramCacheKey = () => 'rim' + pk; m.needsUpdate = true; return u; }
function rimSet(m, rar, arm) { const u = rimPatch(m); if (!u) return; if (GOLD_ON && arm) { u.goldK.value = GOLD_K[rar] || 0; rar = -1; } u.k = rar >= 0 ? RIM_K[rar] || 0 : 0; u.rar = rar; u.rimCol.value.copy(RIM_GOLD).multiplyScalar(u.k); if (u.k > 0) RIM_LIVE.add(u); else RIM_LIVE.delete(u); }
let rimEmT = 0; function rimTick() { if (!RIM_ON) return; if (RIM_MODE === 'b' || RIM_MODE === 'd') { const b = RIM_MODE === 'd' ? 1 + 0.22 * Math.sin(now * 1.8) : 0.7 + 0.55 * (0.5 + 0.5 * Math.sin(now * 2.094)); for (const u of RIM_LIVE) if (u.rar === 3) u.rimCol.value.copy(RIM_GOLD).multiplyScalar(u.k * b); }
  if ((RIM_MODE === 'c' || RIM_MODE === 'd') && player && player.pos && now > rimEmT) { let r = 0; for (const k of GOLD_MOTE) { const it = EQ[k]; if (it) r += (RIM_MODE === 'd' ? [0, 0, 0, 1.3] : [0, 0, 1.6, 4.5])[it.rar] || 0; } if (r > 0) { rimEmT = now + 1 / r;
    const a = RS() * 6.283, d = 0.34 + RS() * 0.24; burst(player.pos.clone().add(V3(Math.sin(a) * d, 0.3 + RS() * 1.4, Math.cos(a) * d)), 1, RIM_MOTE, 0.12, 0.2, 1.6, -0.6); } else rimEmT = now + 0.5; } }
const SET_LIFT = Q.get('setlift') === '0' ? null : (() => { const a = (Q.get('setlift') || '').split(','), d = [0.2, 1.5]; return d.map((x, i) => a[i] !== undefined && a[i] !== '' && isFinite(+a[i]) ? +a[i] : x); })();
const CLOTH = [[0.46, 0.44, 0.42], [0.62, 0.15, 0.12], [0.86, 0.8, 0.66], [0.78, 0.1, 0.07]], CLOTH_NONE = [0.32, 0.3, 0.29], CLOTH_SET = (Q.get('setcloth') || '0.5,0.36,0.33').split(',').map(Number), SET_PLATE = (Q.get('setplate') || '0.42,0.4,0.4').split(',').map(Number), SET_PDIM = +(Q.get('setpd') || 0.74);   // ?boneset: the quilted coat under the ossuary set is dark (it shows between the back ribs, where the set has no leather); SET_PLATE: the finish of the knight's plate that stays below the set (the fauld) is dark iron, so the suit reads as one (the set's own material leans on the finish only a little: fk 0.2)
const CHEST_TINT = [null, null, [1.12, 1.05, 0.86], [1.1, 1.0, 0.8], null, null];   // the ossuary cuirass is bone-pale; 17:50: 18:45 the mail kind is its own leather and mail now (lifted a little, the finish darkened it to black), the templar's warm bright steel, so each chest kind reads as another cuirass
const BLADE = [[1, 1, 0], [1.12, 0.82, 0.03], [0.86, 1.55, 0], [1.2, 0.92, 0], [1.06, 1.32, 0]];   // length, width, wave amplitude (m in sword space) per weapon kind
function paintPart(name, it, extra) { const P = LOOK[name]; if (!P) return; const arm = GOLD_ON && name !== 'Material.001', wpn = name === 'Material.001', f = it ? (arm ? FIN_ARM : wpn && FIN_WPN || FIN)[it.rar] : FIN_NONE, x = extra || [1, 1, 1];
  for (const m of P.mats) { const k = m.userData.fk ?? 1; m.color.setRGB(1 + (f[0] * x[0] - 1) * k, 1 + (f[1] * x[1] - 1) * k, 1 + (f[2] * x[2] - 1) * k);   /* fk: the generated helmets carry their own colours (the crown's gold), the finish only leans on them */ if (m.userData.gain) m.color.multiplyScalar(m.userData.gain); m.userData.c0.copy(m.color); if (it && it.rar === 3 && !arm) m.emissive.setRGB(...LEG_EM); else m.emissive.setRGB(0, 0, 0); rimSet(m, it && !(wpn && WSTEEL) ? it.rar : -1, arm); } }
function shapeBlade(kind) { const P = LOOK['Material.001']; if (!P) return; const o = P.meshes[0], g = o.geometry;
  if (!g.userData.p0) { const q = g.attributes.position, p0 = new Float32Array(q.count * 3); for (let i = 0; i < q.count; i++) { p0[i * 3] = q.getX(i); p0[i * 3 + 1] = q.getY(i); p0[i * 3 + 2] = q.getZ(i); }
    g.userData.p0 = p0; g.setAttribute('position', new THREE.BufferAttribute(p0.slice(), 3));   // the stored positions are packed 16-bit numbers: a longer blade would not fit their range
    const bi = g.attributes.skinIndex.getX(0); g.userData.toJ = o.skeleton.boneInverses[bi].clone().multiply(o.bindMatrix); g.userData.fromJ = g.userData.toJ.clone().invert(); }
  const pos = g.attributes.position; if (g.userData.kind === kind) return; g.userData.kind = kind; const [L0, W, A, SH = 0] = BLADE_WC[kind] || BLADE[kind] || BLADE[0], p0 = g.userData.p0, v = new THREE.Vector3();
  const oy = gripOf(BLADE_WC[kind] ? kind : 'gs').oy, L = BLADE_WC[kind] ? L0 : L0 - oy / 1.4;   // W1: the sword slides up through the fist by oy and its blade is shortened by as much (same reach); a mace / scythe head is where it is
  for (let i = 0; i < pos.count; i++) { v.fromArray(p0, i * 3).applyMatrix4(g.userData.toJ); if (v.y > 0.3) { const b = Math.min(1, (v.y - 0.3) / 0.14); v.x *= 1 + (W - 1) * b; v.x += A * b * Math.sin((v.y - 0.3) * 15); v.y = 0.3 + (v.y - 0.3) * L; v.x += SH * (v.y - 0.3); }   /* above the guard and ricasso */ v.x += GRIP_C[0]; v.y += oy; v.z += GRIP_C[1]; v.applyMatrix4(g.userData.fromJ); pos.setXYZ(i, v.x, v.y, v.z); }
  pos.needsUpdate = true; }   // normals kept: the bend is small and the normal map carries the detail
const BLADE_WC = { mace: [0.78, 1, 0, 0], flail: [0.78, 1, 0, 0], axe: [0.6, 1, 0, 0], spear: [1.2, 1, 0, 0], scythe: [0.826, 1, 0, -0.683] };   // the hidden greatsword's tip moved onto the mace head / the scythe's point (the trail's source; 12-12: the scythe's
// was on the back of the head, 1.4 m from the point, since the shaft is centred in the hands it is measured again: point at x 0.78, y 1.43 in the joint's frame; 15:02 the blade turned round, the point at x -0.77)
function applyGearLook(E = EQ) {   // E: the gallery shows other gear without touching what is worn
  const V = SUIT ? suitWear(E) : E;   // V: what the older pieces show; a slot worn as part of a suit (suit.js) is empty there
  setHelmKind(V.helm ? V.helm.v : 0); setMantKind(V.chest ? V.chest.v : -1); setLimbKind('g', V.gloves ? V.gloves.v : -1); setLimbKind('b', V.boots ? V.boots.v : -1); paintPart('helmet', E.helm); paintPart('body', E.chest, V.chest && (SETF[V.chest.v] ? SET_PLATE : CHEST_TINT[V.chest.v])); paintPart('arms', E.gloves, V.gloves && LIMB_TINT.g[V.gloves.v]); paintPart('legs', E.boots, V.boots && LIMB_TINT.b[V.boots.v]); paintPart('Material.001', E.weapon);
  if (SET_LIFT) { const on = !!(V.chest && (V.chest.v === 4 || V.chest.v === 5)); for (const n of ['body', 'arms', 'legs', 'clothes']) { const P = LOOK[n]; if (P) for (const m of P.mats) { if (m.userData.m0 === undefined) m.userData.m0 = m.metalness; m.metalness = on ? Math.min(m.userData.m0, SET_LIFT[0]) : m.userData.m0; } }   /* 12-22 21:48 (user 21:22 'keep improving'; the sets read dark at the game camera, 43-45 against the default 50): the plain metal-1 body, arms and legs that show between a set's pieces turn half matt, */
    player.model.traverse(o => { if (!o.isMesh) return; for (const m of (Array.isArray(o.material) ? o.material : [o.material])) if (m.color && /^set[AB]$/.test(m.name)) { if (!m.userData.lc0) m.userData.lc0 = m.color.clone(); m.color.copy(m.userData.lc0).multiplyScalar(on ? SET_LIFT[1] : 1); if (m.userData.c0) m.userData.c0.copy(m.color); } }); }   /* and the set's own pieces are lit x SET_LIFT[1] (A 45 -> 48, B 43 -> 46; _qa/setlum/gtry.js). ?setlift=0: as before */
  { const P = LOOK.clothes; if (P) { const c = E.chest ? CLOTH[E.chest.v % CLOTH.length] : CLOTH_NONE; for (const m of P.mats) { m.color.setRGB(...c); m.userData.c0.copy(m.color); } if (V.chest && SETF[V.chest.v] && MANT.S && MANT.S[V.chest.v]) { const cm = MANT.coatMat, pm = V.chest.v === 2 && MANT.S[2].pauldMat; if (cm) { cm.color.setRGB(...CLOTH_SET); cm.userData.c0.copy(cm.color); } if (pm) { pm.color.multiplyScalar(SET_PDIM); pm.userData.c0.copy(pm.color); } } } }   // the skulls darker (SET_PDIM), the templar's steel as made
  const wc = wcOf(E.weapon); setWeaponKind(wc); if (wc === 'flail') flHead(E.weapon.v); if (wc === 'axe') axHead(E.weapon.v); if (wc === 'spear') spHead(E.weapon.v); if (wc === 'bow' || wc === 'xbow') bowHead(wc, E.weapon.v); skIcons(); if (E.weapon) namedHead(wc, E.weapon.v); for (const k in WPN.m) WPN.m[k].traverse(o => { if (o.isMesh && !o.userData.own) { const m = o.material, f = E.weapon ? (FIN_WPN || FIN)[E.weapon.rar] : FIN_NONE; m.color.setRGB(...f); m.userData.c0.copy(m.color); if (E.weapon && E.weapon.rar === 3) m.emissive.setRGB(...LEG_EM); else m.emissive.setRGB(0, 0, 0); rimSet(m, E.weapon && !WSTEEL ? E.weapon.rar : -1); } });
  shapeBlade(wc === 'gs' ? (E.weapon ? E.weapon.v : 0) : wc); if (SUIT) suitShow(); }
function recalc() { const hpF = player.hp / (player.maxHp || 1); Object.assign(ST, calcStats()); applyGearLook(); player.maxHp = ST.maxHp; player.hp = Math.min(ST.maxHp, Math.max(1, hpF * ST.maxHp)); player.mana = Math.min(player.mana, ST.maxMana); uiDirty.stats = true; }
const rankMul = k => 1 + ((PS.skills[k] || 1) - 1) * (k === 'strike' ? 0.12 : 0.15);
const hasBuff = k => BUFFS.some(b => b.k === k);
const aspdNow = () => ST.aspd * (hasBuff('lust') ? 1.15 : 1);
const moveMul = () => player.rootT > 0 ? 0 : ST.move * (hasBuff('chill') || hasBuff('bile') || hasBuff('wax') || hasBuff('rime') ? 0.7 : 1);
const dmgNow = () => ST.dmgMul * (hasBuff('bless') ? 1.15 : 1);
const avgStrike = (o = ST) => Math.round(119 * o.dmgMul * rankMul('strike') * (1 + o.crit / 100 * o.critDmg / 100));

// ---------------- skills
const SK = {
  atk: { n: '기본 공격', icon: 'strike', key: 'LMB', node: 'strike', cost: 0, cd: 0, type: '기본', d: () => (ATK_TXT[WPN.kind] || ATK_TXT.gs) + ` 적중할 때마다 마나를 <b>${ST.manaHit.toFixed(1)}</b> 회복합니다.`, dmg: () => '무기 피해의 ' + ATK.map(a => Math.round(Math.round((a.dmg[0] + a.dmg[1]) / 2) * rankMul('strike')) + '%').join(' · ') + (WPN.kind === 'dual' ? ' (마지막은 두 칼이 각각)' : WPN.kind === 'xbow' ? ' (마지막은 세 발이 각각)' : '') },
  dodge: { n: '대시', icon: 'dash', key: 'Space', cost: 0, cd: 0, type: '이동', d: () => '앞으로 몸을 날려 구릅니다. 구르기 시작 0.3초 동안은 공격을 받지 않습니다. 2회까지 쌓이고 한 번 쓰면 2초 뒤 다시 찹니다. 공격이 닿는 순간에 맞춰 구르면 완벽 회피가 되어 충전 1회가 바로 돌아옵니다. 공격 동작과 경직을 끊을 수 있습니다.' },
  s1: { n: '심판', icon: 'judge', key: 'Q', node: 's1', cost: 30, cd: 6, type: '열성', d: () => `검을 치켜들어 전방의 적 최대 <b>${ST.thunderN}</b>명에게 성화의 불기둥을 내립니다. 불기둥마다 <b>${Math.round(235 * rankMul('s1') * ST.thunderMul)}%</b>의 무기 피해를 주고, 주변 적에게도 피해가 번집니다.` },
  s2: { n: '회오리베기', icon: 'whirl', key: 'E', node: 's2', cost: 35, cd: 7, type: '분노', d: () => `<b>${(2.3 * (ST.legs.has('dervish') ? 1.6 : 1)).toFixed(1)}초</b> 동안 강철의 폭풍처럼 회전하며, 초당 4번 주변의 모든 적에게 <b>${Math.round(70 * rankMul('s2'))}%</b>의 무기 피해를 줍니다. 회전하는 동안 이동할 수 있습니다.` },
  s3: { n: '도약 내려찍기', icon: 'leap', key: 'R', node: 's3', cost: 25, cd: 8, type: '방벽', d: () => `가장 가까운 적에게 뛰어올라 땅을 내려찍습니다. 반경 <b>${(5.5 * ST.leapR).toFixed(1)}m</b> 안의 적에게 최대 <b>${Math.round(320 * rankMul('s3') * ST.leapMul)}%</b>의 무기 피해를 주고 멀리 날려 버립니다.` },
  pot: { n: '치유 물약', icon: 'potion', key: '1', type: '소모품', d: () => `즉시 체력의 <b>30%</b>를 회복하고, 이어서 5초 동안 <b>25%</b>를 더 회복합니다. 돌의 왕에게서 살 수 있습니다.` } };
/* 12-27 (user DM 06:53: skills that change with the weapon): a weapon's own three skills, by name, picture and words; what is not given here is the greatsword's. The slots, what they cost, how long they rest and the
   ranks learned stay the same, so a change of weapon loses nothing */
const wSec = () => (2.3 * (ST.legs.has('dervish') ? 1.6 : 1)).toFixed(1);
const pcK = (k, x) => Math.round(x * rankMul(k)), SKW = {
  ...(ARTS_ON ? {
  mace: {
    s1: { n: '지진 강타', d: () => `땅을 내리쳐 앞으로 <b>세 번</b> 이어지는 지진을 일으킵니다. 처음 맞은 적은 <b>${pcK('s1', 382 * ST.thunderMul)}%</b>, 다시 휩쓸리면 <b>${pcK('s1', 160 * ST.thunderMul)}%</b>의 무기 피해를 입고 잠시 굳습니다. 맞은 적의 갑옷에 균열을 냅니다.` },
    s2: { n: '분쇄의 종', d: () => `<b>${wSec()}초</b> 동안 돌며 철퇴가 지나갈 때마다 <b>${pcK('s2', 94)}%</b>의 무기 피해를 줍니다. 한 바퀴 돌 때마다 종처럼 울려 반경 <b>5.4m</b>의 적을 밀어내고 <b>${pcK('s2', 46)}%</b>의 피해를 더 줍니다.` },
    s3: { n: '운석 낙하', d: () => `불붙은 철퇴와 함께 떨어져 반경 <b>${(5.5 * ST.leapR).toFixed(1)}m</b> 안의 적에게 최대 <b>${pcK('s3', 275 * ST.leapMul)}%</b>의 무기 피해를 줍니다. 0.5초 뒤 땅이 다시 솟아 더 넓은 범위에 <b>${pcK('s3', 97 * ST.leapMul)}%</b>를 더 줍니다.` } },
  scythe: {
    s1: { n: '망자의 손아귀', d: () => `땅에서 솟은 손들이 앞쪽 10m 안의 적을 최대 <b>${ST.thunderN + 3}</b>명까지 발밑으로 끌어옵니다. 각각 <b>${pcK('s1', 390 * ST.thunderMul)}%</b>의 무기 피해를 주고, 끌어온 적마다 체력을 회복합니다.` },
    s2: { n: '영혼의 소용돌이', d: () => `<b>${wSec()}초</b> 동안 돌며 반경 7m 안의 적을 빨아들이고, 낫이 지나갈 때마다 <b>${pcK('s2', 108)}%</b>의 무기 피해를 줍니다. 벨 때마다 체력을 조금씩 회복합니다.` },
    s3: { n: '무덤 수확', d: () => `뛰어올라 반경 <b>${(5.5 * ST.leapR).toFixed(1)}m</b> 안의 적에게 최대 <b>${pcK('s3', 288 * ST.leapMul)}%</b>의 무기 피해를 줍니다. 체력이 <b>35%</b> 아래인 적에게는 <b>2.2배</b>입니다. 처치할 때마다 이 스킬의 대기시간이 1.5초 줄고 체력을 회복합니다.` } },
  dual: {
    s1: { n: '그림자 난무', d: () => `그림자가 앞쪽의 적 최대 <b>${ST.thunderN}</b>명 사이를 누비며 한 명을 <b>네 번</b>씩 벱니다. 한 번에 <b>${pcK('s1', 125 * ST.thunderMul)}%</b>의 무기 피해를 줍니다.` },
    s2: { n: '칼날 폭풍', d: () => `<b>${wSec()}초</b> 동안 돌며 칼이 지나갈 때마다 <b>${pcK('s2', 94)}%</b>의 무기 피해를 주고, 사방으로 칼날을 쉬지 않고 날립니다. 날아간 칼날은 적을 꿰뚫으며 <b>${pcK('s2', 54)}%</b>의 피해를 줍니다.` },
    s3: { n: '피의 낙인', d: () => `뛰어올라 최대 <b>${pcK('s3', 237 * ST.leapMul)}%</b>의 무기 피해를 주고 낙인을 새깁니다. 낙인이 찍힌 적은 2초 동안 피를 흘려 <b>${pcK('s3', 140 * ST.leapMul)}%</b>를 더 입고, 그 사이에 죽으면 터져서 가까운 적에게 <b>${pcK('s3', 115 * ST.leapMul)}%</b>의 피해를 줍니다.` } },
  flail: {
    s1: { n: '유성추', d: () => `쇠공을 한 점에 떨어뜨려 큰 구덩이를 냅니다. 가운데에 가까울수록 강해서 최대 <b>${pcK('s1', 660 * ST.thunderMul)}%</b>, 가장자리는 <b>${pcK('s1', 283 * ST.thunderMul)}%</b>의 무기 피해를 주고 적을 띄웁니다.` },
    s2: { n: '사슬 폭풍', d: () => `<b>${wSec()}초</b> 동안 돌며 사슬을 점점 길게 풀어, 닿는 거리가 3m에서 <b>5.2m</b>까지 늘어납니다. 쇠공이 지나갈 때마다 <b>${pcK('s2', 100)}%</b>의 무기 피해를 주고, 마지막 한 바퀴는 적을 멀리 날립니다.` },
    s3: { n: '쇠공 투하', d: () => `떨어지기 직전에 둘레 8m의 적을 사슬로 끌어모은 뒤 내려찍습니다. 최대 <b>${pcK('s3', 300 * ST.leapMul)}%</b>의 무기 피해를 줍니다. 덩치가 큰 적은 끌려오지 않습니다.` } },
  axe: {
    s1: { n: '대지 가르기', d: () => `앞으로 <b>10m</b> 넘게 땅을 갈라, 그 위에 선 모든 적에게 <b>${pcK('s1', 370 * ST.thunderMul)}%</b>의 무기 피해를 줍니다. 0.5초 뒤 갈라진 틈에서 불길이 솟아 <b>${pcK('s1', 147 * ST.thunderMul)}%</b>를 더 줍니다.` },
    s2: { n: '되돌아오는 도끼', d: () => `<b>${wSec()}초</b> 동안 돌며 도끼가 지나갈 때마다 <b>${pcK('s2', 117)}%</b>의 무기 피해를 줍니다. 끝에 도끼를 놓으면 둘레를 <b>두 바퀴</b> 돌며 한 바퀴마다 <b>${pcK('s2', 105)}%</b>를 주고 손으로 돌아옵니다.` },
    s3: { n: '처형', d: () => `뛰어올라 반경 <b>${(4.7 * ST.leapR).toFixed(1)}m</b> 안의 적에게 최대 <b>${pcK('s3', 307 * ST.leapMul)}%</b>의 무기 피해를 줍니다. 체력이 <b>30%</b> 아래인 적은 바로 처형하고(우두머리에게는 1.6배), 처치할 때마다 마나를 <b>8</b> 회복합니다.` } },
  spear: {
    s1: { n: '꼬챙이 숲', d: () => `앞쪽의 적 최대 <b>${ST.thunderN}</b>명의 발밑에서 쇠꼬챙이가 솟아 <b>${pcK('s1', 452 * ST.thunderMul)}%</b>의 무기 피해를 주고, 1.3초 동안 꿰어 붙잡아 둡니다. 덩치가 큰 적은 짧게만 붙잡힙니다.` },
    s2: { n: '장창 쓸기', d: () => `<b>${wSec()}초</b> 동안 반경 <b>4.1m</b>를 쓸어 적을 밀어냅니다. 창끝에 맞은 먼 적은 <b>${pcK('s2', 146)}%</b>, 창대에 맞은 가까운 적은 <b>${pcK('s2', 84)}%</b>의 무기 피해를 입습니다.` },
    s3: { n: '내리꽂는 창', d: () => `뛰어올라 좁은 자리에 창을 내리꽂습니다. 반경 <b>${(3 * ST.leapR).toFixed(1)}m</b> 안의 적에게 최대 <b>${pcK('s3', 480 * ST.leapMul)}%</b>의 무기 피해를 주고 붙잡아 두며, 뒤로 7m까지 <b>${pcK('s3', 157 * ST.leapMul)}%</b>로 꿰뚫습니다.` } } } : {}),
  bow: {
    s1: { n: '꿰뚫는 화살', d: () => `시위를 한계까지 당겨, 일직선의 적을 최대 <b>${ST.thunderN + 4}</b>명까지 꿰뚫는 화살을 쏩니다. 맞은 적마다 <b>${pcK('s1', 500 * ST.thunderMul)}%</b>의 무기 피해를 줍니다.` },
    s2: { n: '화살비', d: () => `하늘로 쏘아 올린 화살이 적들 위로 <b>${(1.7 * (ST.legs.has('dervish') ? 1.6 : 1)).toFixed(1)}초</b> 동안 쏟아집니다. 반경 3.1m 안의 모든 적에게 초당 5번 <b>${pcK('s2', 77)}%</b>의 무기 피해를 줍니다. 쏜 뒤에는 바로 움직일 수 있습니다.` },
    s3: { n: '물러나 쏘기', d: () => `뒤로 뛰어 물러나며 화살 다섯 발을 부채꼴로 쏩니다. 한 발마다 <b>${pcK('s3', 198 * ST.leapMul)}%</b>의 무기 피해를 주고 두 명까지 꿰뚫습니다. 뛰는 동안 잠시 공격을 받지 않습니다.` } },
  xbow: {
    s1: { n: '폭렬 볼트', d: () => `화약을 채운 볼트를 쏩니다. 맞은 자리에서 터져 반경 <b>3.3m</b> 안의 적에게 최대 <b>${pcK('s1', 485 * ST.thunderMul)}%</b>의 무기 피해를 주고, 파편이 가까운 적 <b>${ST.thunderN}</b>명에게 더 날아갑니다.` },
    s2: { n: '연발 사격', d: () => `<b>${(1.55 * (ST.legs.has('dervish') ? 1.6 : 1)).toFixed(1)}초</b> 동안 걸으면서 볼트를 쉬지 않고 쏩니다. 한 발마다 두 명까지 꿰뚫고 <b>${pcK('s2', 138)}%</b>의 무기 피해를 줍니다.` },
    s3: { n: '반동 폭발', d: () => `발밑 앞쪽에 화약 볼트를 터뜨려 반경 <b>${(3.4 * ST.leapR).toFixed(1)}m</b> 안의 적에게 최대 <b>${pcK('s3', 455 * ST.leapMul)}%</b>의 무기 피해를 주고, 그 힘으로 뒤로 날아갑니다.` } } };
for (const w in SKW) for (const k in SKW[w]) SKW[w][k].icon = w + '_' + k;   // each weapon's skills have their own painted pictures (sk_ on the buttons, gl_ in the skill window)
for (const k of ['s1', 's2', 's3']) { const b = { ...SK[k] }, own = () => SKW[WPN.kind] && SKW[WPN.kind][k] || b; for (const p of ['n', 'icon', 'd']) Object.defineProperty(SK[k], p, { get: () => own()[p] || b[p], enumerable: true }); }
// 12-29 (K184): the basic attack's picture shows the weapon worn; it was the greatsword's slash for all nine (?atkicold).
if (!Q.has('atkicold')) Object.defineProperty(SK.atk, 'icon', { get: () => ATK_TXT[WPN.kind] && WPN.kind !== 'gs' ? WPN.kind + '_atk' : 'strike', enumerable: true });
const skWord = (k, a, b) => { const n = SK[k].n, c = (n.charCodeAt(n.length - 1) - 0xAC00) % 28; return n + (c ? a : b); };   // the name with the particle that fits it
let skIcK = 'gs'; function skIcons() { if (skIcK === WPN.kind) return; skIcK = WPN.kind; for (const k of ['atk', 's1', 's2', 's3']) for (const e of document.querySelectorAll('.sk.' + k + ' .ic')) { const own = k === 'atk' ? SK.atk.icon !== 'strike' && SK.atk.icon : SKW[WPN.kind] && SKW[WPN.kind][k] && SKW[WPN.kind][k].icon; if (own) e.style.setProperty('background-image', `url(${skillIcon(own)})`, 'important'); else { e.style.removeProperty('background-image'); e.style.backgroundImage = `url(${skillIcon(SK[k].icon)})`; } } }
const skillCost = k => Math.max(10, SK[k].cost - ((PS.skills[k] || 1) - 1) * 2);
const skillCD = k => SK[k].cd * (1 - ST.cdr / 100);
const canCast = k => player.cds[k] <= 0 && player.mana >= skillCost(k);
function trySkill(k) { if (vowDeny('hush')) return false; if (player.cds[k] > 0) { denySkill(k, 'cd'); return false; } const c = skillCost(k); if (player.mana < c) { denySkill(k, 'mana'); return false; }
  player.mana -= c; player.cds[k] = skillCD(k); player.CD[k] = player.cds[k]; return true; }
let denyT = 0; function denySkill(k, why) { if (now - denyT < 0.4) return; denyT = now; uiSnd.deny(); const s = $('.sk.' + k); if (s) { s.classList.remove('deny'); void s.offsetWidth; s.classList.add('deny'); } if (why === 'mana') feed('마나가 부족합니다', '#7f9dff'); if (why === 'roll' && now - (denySkill.rT ?? -99) > 30) (denySkill.rT = now, feed('구르기 충전 중', '#a48e68')); }
const TREE = [
  { id: 'strike', col: 0, row: 0, max: 5, act: 'atk' }, { id: 'trance', col: 0, row: 1, max: 3, n: '전투 무아지경', icon: 'trance', d: r => `공격 속도 +${r * 4}%.`, nx: r => `공격 속도 +${(r + 1) * 4}%` },
  { id: 'exec', col: 0, row: 2, max: 3, n: '처형인', icon: 'exec', d: r => `치명타 확률 +${r * 2.5}%, 치명타 피해 +${r * 10}%.`, nx: r => `치명타 확률 +${(r + 1) * 2.5}%, 치명타 피해 +${(r + 1) * 10}%` },
  { id: 's1', col: 1, row: 0, max: 5, act: 's1' }, { id: 'font', col: 1, row: 1, max: 3, n: '고요한 샘', icon: 'font', d: r => `초당 마나 회복 +${(r * 1.2).toFixed(1)}, 적중 시 마나 회복 +${(r * 0.5).toFixed(1)}.`, nx: r => `초당 마나 +${((r + 1) * 1.2).toFixed(1)}, 적중 시 마나 +${((r + 1) * 0.5).toFixed(1)}` },
  { id: 'storm2', col: 1, row: 2, max: 3, n: '불붙은 성가대', icon: 'storm2', d: r => `${skWord('s1', '이', '가')} 적을 ${r}명 더 공격하고, 피해가 ${r * 8}% 증가합니다.`, nx: r => `대상 +${r + 1}, 피해 +${(r + 1) * 8}%` },
  { id: 's2', col: 2, row: 0, max: 5, act: 's2' }, { id: 'oath', col: 2, row: 1, max: 3, n: '피의 서약', icon: 'oath', d: r => `최대 체력 +${r * 6}%, 적중 시 체력 회복 +${r * 3}.`, nx: r => `체력 +${(r + 1) * 6}%, 적중 시 체력 +${(r + 1) * 3}` },
  { id: 'iron', col: 2, row: 2, max: 3, n: '강철 피부', icon: 'iron', d: r => `방어력 +${r * 12}%.`, nx: r => `방어력 +${(r + 1) * 12}%` },
  { id: 's3', col: 3, row: 0, max: 5, act: 's3' }, { id: 'quake2', col: 3, row: 1, max: 3, n: '여진', icon: 'quake2', d: r => `${SK.s3.n} 범위 +${r * 10}%.`, nx: r => `범위 +${(r + 1) * 10}%` },
  { id: 'vigil', col: 3, row: 2, max: 3, n: '끝없는 파수', icon: 'vigil', d: r => `스킬 재사용 대기시간이 ${r * 4}% 짧아집니다.`, nx: r => `재사용 대기시간 -${(r + 1) * 4}%` }];
const TREE_COLS = ['강철', '열성', '분노', '방벽'];
const ROW_LVL = [1, 3, 6];
function nodeState(N) { const r = PS.skills[N.id] || 0; const lvlOk = PS.level >= ROW_LVL[N.row]; const parent = TREE.find(o => o.col === N.col && o.row === N.row - 1); const parOk = !parent || (PS.skills[parent.id] || 0) >= 1;
  return { r, lvlOk, parOk, can: PS.pts > 0 && lvlOk && parOk && r < N.max }; }
function learn(id) { const N = TREE.find(n => n.id === id), s = nodeState(N); if (!s.can) { uiSnd.deny(); return false; } PS.skills[id] = s.r + 1; PS.pts--; recalc(); uiSnd.level(); uiDirty.skills = uiDirty.hud = true; save(); return true; }
function respec() { let n = 0; for (const N of TREE) { const base = N.act ? 1 : 0; n += Math.max(0, (PS.skills[N.id] || 0) - base); PS.skills[N.id] = base; } PS.pts += n; recalc(); uiDirty.skills = true; save(); }

// ---------------- buffs
const BUFFS = []; const BUFF_DEF = { chill: { n: '저주', d: '이단자의 저주가 몸을 짓누릅니다. 이동 속도 30% 감소.', debuff: true }, bile: { n: '담즙', d: '부푼 망자의 담즙을 뒤집어썼습니다. 이동 속도 30% 감소.', debuff: true }, wax: { n: '밀랍', d: '뜨거운 밀랍이 발에 엉겨 붙었습니다. 이동 속도 30% 감소, 그 위에 있는 동안 체력이 줄어듭니다.', debuff: true }, rime: { n: '서리', d: '얼어 죽은 자의 냉기가 다리를 붙듭니다. 이동 속도 30% 감소.', debuff: true }, buried: { n: '매장', d: '무덤 파는 자가 던진 흙에 발이 묻혔습니다. 움직이지도 구르지도 못합니다. 구르기를 연타하면 빨리 빠져나옵니다.', debuff: true }, daze: { n: '귀울림', d: '합창하는 살덩이의 비명에 귀가 먹먹합니다. 잠시 움직이지도 구르지도 못합니다.', debuff: true }, lust: { n: '피의 갈망', d: '공격 속도 +15%.' }, regen: { n: '회복', d: '매초 최대 체력의 5%를 회복합니다.' }, bless: { n: '왕의 축복', d: '주는 피해 +15%.' } };
function addBuff(k, dur) { const b = BUFFS.find(o => o.k === k); if (b) { b.t = Math.max(b.t, dur); b.dur = Math.max(b.dur, dur); } else { BUFFS.push({ k, t: dur, dur }); uiDirty.buffs = true; } }
function tickBuffs(dt) { for (let i = BUFFS.length - 1; i >= 0; i--) { const b = BUFFS[i]; b.t -= dt; if (b.k === 'regen') player.hp = Math.min(player.maxHp, player.hp + player.maxHp * 0.05 * dt); if (b.t <= 0) { BUFFS.splice(i, 1); uiDirty.buffs = true; } } }

// ---------------- combat hooks
function hitE(e, mn, mx, sk, from, o = {}) { if (!e.alive) return 0; const crit = RS() * 100 < ST.crit; const dmg = Math.max(1, Math.floor((mn + RS() * (mx - mn)) * dmgNow() * rankMul(sk) * (o.mul || 1) * (crit ? 1 + ST.critDmg / 100 : 1)));
  hurtEnemy(e, dmg, from, { ...o, sk, col: crit ? '#ffd451' : o.col || '#f4ecd8', big: (o.big || 1) * (crit ? 1.35 : 1) });
  const Pl = player; Pl.hp = Math.min(Pl.maxHp, Pl.hp + ST.lifeHit + (ST.legs.has('leech') ? dmg * 0.03 : 0)); Pl.mana = Math.min(ST.maxMana, Pl.mana + (sk === 'strike' ? ST.manaHit : ST.manaHit * 0.25) + (crit && ST.legs.has('crown') ? 4 : 0));
  return dmg; }
function mitigate(n) { let k = 1 - ST.dr; if (ST.legs.has('bulwark') && player.hp > player.maxHp * 0.5) k *= 0.8; return Math.max(1, Math.round(n * k * vowHurt())); }
function uiRegen(dt) { player.hp = Math.min(player.maxHp, player.hp + ST.regen * dt); player.mana = Math.min(ST.maxMana, player.mana + ST.manaRegen * dt); tickBuffs(dt); PS.time += dt;
  if (potCd > 0) potCd -= dt; }
let potCd = 0;
function drinkPotion() { if (!started || player.st === 'dead' || uiPaused()) return; if (potCd > 0 || vowDeny('dry')) return; if (PS.potions <= 0) { uiSnd.deny(); feed('물약이 없습니다 — 돌의 왕에게서 살 수 있습니다', '#ff8a6a'); return; }
  if (player.hp >= player.maxHp - 1 && !hasBuff('chill') && !hasBuff('bile') && !hasBuff('wax') && !hasBuff('rime')) { feed('체력이 이미 가득 찼습니다', '#d3ccbd'); return; }
  PS.potions--; potCd = 1.2; player.hp = Math.min(player.maxHp, player.hp + player.maxHp * 0.3); addBuff('regen', 5); for (const k of ['chill', 'bile', 'wax', 'rime']) { const ci = BUFFS.findIndex(b => b.k === k); if (ci >= 0) BUFFS.splice(ci, 1); } uiDirty.buffs = true;
  uiSnd.potion(); burst(player.pos.clone().add(V3(0, 1, 0)), 24, new THREE.Color(2.4, 0.3, 0.2), 1.5, 3, 0.9, -2); ringFX(player.pos, new THREE.Color(1.6, 0.25, 0.15), 0.4, 2.2, 0.5, 0.12); const s = $('#pot'); s.classList.add('press'); setTimeout(() => s.classList.remove('press'), 120); }

// ---------------- xp / level
function gainXP(n) { if (n <= 0) return; ECON.xp += Math.round(n); PS.xp += Math.round(n); let up = 0; while (PS.xp >= xpNeed(PS.level)) { PS.xp -= xpNeed(PS.level); PS.level++; PS.pts++; up++; } if (up) levelUp(up); uiDirty.hud = true; }
function levelUp(n) { recalc(); player.hp = player.maxHp; player.mana = ST.maxMana; const p = player.pos;
  // candle gold rising off the ground: a thin ring of light, a wave of dust, embers climbing past the hero (a flat bright disc and a flash of 60 washed the whole view out)
  ringFX(p, new THREE.Color(1.3, 0.92, 0.34), 0.3, 4.4, 0.8, 0.025); shock(p, 3.6, 0.7, 0); discFX(p, new THREE.Color(0.42, 0.28, 0.09), 2.2, 0.7);
  burst(p.clone().add(V3(0, 0.3, 0)), 70, new THREE.Color(2.2, 1.5, 0.5), 2.0, 8, 1.5, -3); cinderAt(p.clone().add(V3(0, 0.4, 0)), 46, 2.2, 5, 1.6, 1.1); glowFX(p.clone().add(V3(0, 1.2, 0)), new THREE.Color(0.75, 0.52, 0.2), 3.4, 0.55);
  flash(p.clone().add(V3(0, 2, 0)), 0xffd080, 20, 0.7);
  uiSnd.level(); if (lvQuiet()) lvMark(n); else toast('레벨 ' + PS.level, `스킬 포인트 ${PS.pts} — ${IS_TOUCH ? '스킬 버튼을' : PAD.on ? padKey('skill') + '를' : 'K를'} 눌러 배우세요`, `체력 +70 · 마나 +4 · 피해 +3%`); uiDirty.skills = true; save(); }

// ---------------- quests
const QUESTS = [
  { id: 'q0', n: '무덤 사이의 목소리', d: '납골당 제단 서쪽에 풍화된 왕의 석상이 서 있고, 망자들은 그 곁을 멀찍이 비켜 간다. 돌 속에서 무언가가 꿈틀거린다.', obj: [{ t: '돌의 왕과 대화하기', k: 'talk', need: 1 }], rw: { xp: 60, gold: 60 } },
  { id: 'q1', n: '쓰러진 십자군', d: '잿빛 골짜기로 진군한 십자군은 끝내 돌아오지 못했다. 그 성전기사들이 녹슨 갑옷을 걸친 채 다시 일어나고, 더 끔찍한 것들이 곁의 무덤에서 기어 나온다. 망자들이 납골당을 집어삼키기 전에 흙으로 돌려보내라.', obj: [{ t: '망자 처치', k: 'kills', need: 40 }], rw: { xp: 320, gold: 160 } },
  { id: 'q2', n: '골짜기의 이단자들', d: '두건 쓴 배교자들이 비석 사이를 떠돌며 망자의 안식을 막는 의식을 읊조린다. 그들을 침묵시키면 저주도 약해질 것이다.', obj: [{ t: '배교자 처치', k: 'wraith', need: 8 }], rw: { xp: 420, gold: 220, item: 2 } },
  { id: 'q3', n: '세 번째 종소리', d: '종이 세 번 울릴 때마다 무덤의 우두머리 하나가 일어난다. 누가 응답할지는 아무도 모른다. 그것이 올 때까지 골짜기를 지키고, 끝장내라.', obj: [{ t: '웨이브 3까지 버티기', k: 'wave', need: 3 }, { t: '무덤의 우두머리 처치', k: 'boss', need: 1 }], rw: { xp: 900, gold: 500, item: 3 } },
  { id: 'q4', n: '끝나지 않는 파수', d: '종은 멈추지 않는다. 세 번째 종소리마다 무덤에서 더 강한 것이 돌아온다. 버틸 수 있는 데까지 골짜기를 지켜라.', obj: [{ t: '웨이브 9까지 버티기', k: 'wave', need: 9 }], rw: { xp: 2600, gold: 1500, item: 3 }, after: 'q3' }];
function qState(id) { return PS.q[id] || (PS.q[id] = { st: QUESTS.find(q => q.id === id).after ? 'locked' : 'active', p: QUESTS.find(q => q.id === id).obj.map(() => 0) }); }
function questEvent(k, val = 1, set = false) { for (const Q of QUESTS) { const s = qState(Q.id); if (s.st !== 'active') continue; let ch = false;
    Q.obj.forEach((o, i) => { if (o.k !== k || s.p[i] >= o.need) return; const nv = Math.min(o.need, set ? Math.max(s.p[i], val) : s.p[i] + val); if (nv !== s.p[i]) { s.p[i] = nv; ch = true; if (nv >= o.need) feed(`${o.t} — 완료`, '#f0cf86'); } });
    if (ch) { uiDirty.quests = true; if (Q.obj.every((o, i) => s.p[i] >= o.need)) completeQuest(Q); } } }
function completeQuest(Q) { const s = qState(Q.id); s.st = 'done'; const rw = Q.rw; PS.gold += rw.gold; uiSnd.quest();
  let itemTxt = ''; if (rw.item) { const it = rollItem(PS.level + Math.max(1, Math.ceil(wave / 2)), 0, null, rw.item); if (!addToInv(it)) dropItem(player.pos, it); itemTxt = ' · ' + RAR[it.rar].n + ' 아이템'; }
  toast('퀘스트 완료', Q.n, `경험치 +${fmt(rw.xp)} · 골드 +${fmt(rw.gold)}${itemTxt}`); gainXP(rw.xp);
  for (const N of QUESTS) if (N.after === Q.id) { qState(N.id).st = 'active'; setTimeout(() => feed('새 퀘스트: ' + N.n, '#f0cf86'), 2500); questEvent('wave', Math.max(1, wave), true); ledSeen(); if (N.id === 'q5') setTimeout(() => feed('돌의 왕이 맹세를 기다립니다', '#f0cf86'), 5500); }
  uiDirty.quests = true; save(); }

// ---------------- loot on the ground
const LOOT = [];
const beamMat = c => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: c.clone() }, t: { value: 0 } },
  vertexShader: 'varying vec2 vUv; varying float vF; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.); vec3 n = normalize(normalMatrix * normal); vF = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
  fragmentShader: `uniform vec3 c; uniform float t; varying vec2 vUv; varying float vF;
    void main(){ float y = vUv.y; float w = 0.55 + 0.45 * sin(y * 17.0 - t * 2.3 + vUv.x * 18.85) * sin(y * 7.0 - t * 1.1 + vUv.x * 6.28);
      float a = pow(max(1.0 - y, 0.0), 2.0) * smoothstep(0.0, 0.05, y) * pow(max(vF, 1e-4), ${FXOLD ? '1.6' : '4.0'}) * (0.35 + 0.65 * w);   // max(): at the beam's silhouette the facing term can dip a hair below zero; pow() of that is NaN and drew black dots down both edges
      vec3 col = mix(c, vec3(1.6, 1.3, 1.0) * length(c) * 0.5, pow(max(1.0 - y, 0.0), 6.0) * 0.5);
      gl_FragColor = vec4(col * a * ${FXOLD ? '0.5' : '0.38'}, 1.0); }` });
// a soft glow lying on the floor (loot, elite aura). These were upright cards at floor height: the ground cut them through the middle into hard-edged half ellipses (user 12-11)
const AURAOLD = Q.has('auraold');
function elEmber(e, dt) { if (AURAOLD || !e.elite || !e.alive || e.under || e.vis === false || e.st === 'spawn') return; e.emT = (e.emT ?? Math.random() * 0.2) - dt; if (e.emT > 0) return; e.emT = (HQ ? 0.09 : 0.18) * (0.6 + Math.random() * 0.8); if (e.elk) { elShed(e); return; } const a = Math.random() * 6.283, r = e.rad * (0.5 + Math.random() * 0.7);
  if (DOTS) emit(cinders, e.pos.x + Math.cos(a) * r, 0.2 + Math.random() * (e.hgt || 1.8) * 0.8, e.pos.z + Math.sin(a) * r, 0, 0.7 + Math.random() * 0.9, 0, 0.9 + Math.random() * 0.9, 0.1 + Math.random() * 0.06, 0.03, 1, 0.5, 0.6); }
const floorGlowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const floorGlow = (col, s) => { const m = new THREE.Mesh(floorGlowGeo, new THREE.MeshBasicMaterial({ map: glowTex, color: col, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.scale.set(s, 1, s); m.position.y = 0.035; m.renderOrder = 2; return m; };
const beamGeo = (FXOLD ? new THREE.CylinderGeometry(0.07, 0.26, 1, 14, 1, true) : new THREE.CylinderGeometry(0.12, 0.36, 1, 28, 1, true)).translate(0, 0.5, 0);
// rare and legendary drops also mark the earth with a slowly turning sigil (drawn once, shared)
let sigilTex = null; const sigil = () => sigilTex || (sigilTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'); x.translate(128, 128); x.strokeStyle = '#fff'; x.lineCap = 'round';
  x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 110, 0, 6.283); x.stroke(); x.lineWidth = 1.5; x.beginPath(); x.arc(0, 0, 96, 0, 6.283); x.stroke();
  for (let i = 0; i < 12; i++) { x.save(); x.rotate(i * Math.PI / 6); x.lineWidth = 2; x.beginPath(); x.moveTo(0, -96); x.lineTo(0, -110); x.stroke(); x.restore(); }
  x.lineWidth = 6; x.beginPath(); x.moveTo(0, -74); x.lineTo(0, 74); x.moveTo(-40, -28); x.lineTo(40, -28); x.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })());
// One texture per loot icon, shared by every drop of that kind and counted: when the last drop using it is gone the texture is freed (12-12: they were
// kept for good, one more on the GPU for every new item kind picked up in a session).
const lootTexCache = {}; const lootTex = url => { const c = lootTexCache[url] || (lootTexCache[url] = { t: new THREE.TextureLoader().load(url, t => { t.colorSpace = THREE.SRGBColorSpace; }), n: 0 }); c.n++; return c.t; };
const lootTexFree = url => { const c = lootTexCache[url]; if (c && --c.n <= 0) { c.t.dispose(); delete lootTexCache[url]; } };
// 12-26 (K89): gold and flasks lay on a mustard and a red disc. They lie on the ground now with a small shadow under them, and a glint runs over them now and then (?lootold = the discs)
const LOOTOLD = Q.has('lootold'); let shadeTex = null; const lootShade = s => { if (!shadeTex) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(0.45, 'rgba(0,0,0,.34)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); shadeTex = new THREE.CanvasTexture(c); }
  const m = new THREE.Mesh(floorGlowGeo, new THREE.MeshBasicMaterial({ map: shadeTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.scale.set(s, 1, s * 0.75); m.position.y = 0.03; m.renderOrder = 2; return m; };
function spawnLoot(pos, o) { if (o.kind === 'item') ECON.item[o.item.rar]++; else if (o.kind === 'gold') ECON.gold += o.amt; else ECON.potion++; const p = pos.clone(); p.y = 0; const a = RS() * 6.28, d = 0.6 + RS() * 1.2; p.x += Math.cos(a) * d; p.z += Math.sin(a) * d; collide(p, 0.3);
  const g = new THREE.Group(); g.position.copy(p); scene.add(g); if (LOOT3D) return spawnThing(p, g, o);
  const url = o.kind === 'gold' ? goldIcon() : o.kind === 'potion' ? potionIcon() : itemIcon(o.item);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: lootTex(url), transparent: true, depthWrite: false })); sp.scale.setScalar(o.kind === 'gold' ? 0.55 : 0.62); sp.position.y = 0.32; g.add(sp);
  const rc = o.kind === 'item' ? RAR[o.item.rar].c3 : o.kind === 'gold' ? new THREE.Color(1.6, 1.2, 0.3) : new THREE.Color(1.8, 0.2, 0.15);
  const flat = !LOOTOLD && o.kind !== 'item'; if (flat) { g.add(lootShade(o.kind === 'gold' ? 0.8 : 0.6)); sp.renderOrder = 3; if (o.kind === 'gold') sp.material.color.setRGB(1.5, 1.02, 0.62); } else g.add(floorGlow(rc.clone().multiplyScalar(0.35), 1.3));
  let beam = null, sig = null; if (o.kind === 'item' && o.item.rar >= 1) { beam = new THREE.Mesh(beamGeo, beamMat(rc)); beam.scale.set(1, o.item.rar === 3 ? 6 : o.item.rar === 2 ? 4 : 2.4, 1); g.add(beam); }
  if (o.kind === 'item' && o.item.rar >= 2) { sig = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: sigil(), color: rc.clone().multiplyScalar(o.item.rar === 3 ? 0.42 : 0.3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    sig.rotation.x = -Math.PI / 2; sig.position.y = 0.03; g.add(sig); }
  const L = { ...o, url, pos: p, g, sp, beam, sig, flat, t0: now, life: o.kind === 'item' ? 1e9 : 90, lab: null, emT: 0 };
  if (o.kind === 'item' && o.item.rar === 3) { uiSnd.legend(); flash(p.clone().add(V3(0, 1, 0)), 0xff8a30, 40, 0.6); burst(p.clone().add(V3(0, 0.5, 0)), 40, rc, 2, 6, 1.2, -2); }
  LOOT.push(L); return L; }
// 12-26 (K113, user DM 18:43): what falls is the thing itself, lying on the ground with its own shadow; no flat picture turned to the camera, no disc and no ring drawn on the floor. It is thrown up, turns over and
// comes to rest; a glint runs along it now and then in its rarity's colour, magic and better keep their shaft of light. ?loot2d: as before
function spawnThing(p, g, o) { const yaw = RS() * 6.28, m = layThing(o, yaw), rar = o.kind === 'item' ? o.item.rar : 0, rc = o.kind === 'item' ? RAR[rar].c3 : new THREE.Color(1.6, 1.2, 0.3); g.add(m); const sz = m.userData.size, w = clamp(Math.max(sz.x, sz.z, sz.y * 0.6) * m.scale.x * 1.5, 0.35, 1.3); g.add(lootShade(w));
  let beam = null; if (o.kind === 'item' && rar >= 1) { beam = new THREE.Mesh(beamGeo, beamMat(rc)); beam.scale.set(0.8, rar === 3 ? 6 : rar === 2 ? 4 : 2.4, 0.8); g.add(beam); }
  const L = { ...o, pos: p, g, thing: m, beam, rc, t0: now, life: o.kind === 'item' ? 1e9 : 90, lab: null, emT: now + 0.8, spin: (RS() - 0.5) * 2 }; L.sp = m;
  if (rar === 3) { uiSnd.legend(); flash(p.clone().add(V3(0, 1, 0)), 0xff8a30, 40, 0.6); burst(p.clone().add(V3(0, 0.5, 0)), 40, rc, 2, 6, 1.2, -2); } LOOT.push(L); return L; }
function thingTick(L, age) { const u = Math.min(1, age / 0.42), m = L.thing, y0 = m.userData.y, r = m.userData.ry; if (!L.set) { const k = 1 - u; m.position.y = y0 + 1.15 * Math.sin(Math.min(1, u * 1.02) * Math.PI) * (1 - u * 0.25); m.rotation.set(r.x + k * 5.2 * Math.sign(L.spin || 1), r.y + k * 3, r.z + k * L.spin * 2); if (u >= 1) { L.set = true; m.position.y = y0; m.rotation.copy(r); if (L.kind === 'item') { emitDust(L.pos); if (L.item.base === 'weapon' || L.item.base === 'chest' || L.item.base === 'helm') snd('clang', 0.16, 0.7 + Math.random() * 0.3, 0.1); } } }
  else if (now > L.emT) { L.emT = now + (L.kind === 'item' ? [2.6, 1.6, 0.7, 0.3][L.item.rar] : 1.6) * (0.6 + Math.random() * 0.9); const c = L.rc, a = Math.random() * 6.283, d = Math.random() * 0.28; burst(_glV.set(L.pos.x + Math.cos(a) * d, 0.12 + Math.random() * 0.3, L.pos.z + Math.sin(a) * d), 1, c, 0.2, 0.5, 1.1, -1.2); } }
const _glV = V3(), emitDust = p => { for (let i = 0; i < 5; i++) burst(p.clone().add(V3((Math.random() - 0.5) * 0.4, 0.06, (Math.random() - 0.5) * 0.4)), 1, new THREE.Color(0.22, 0.18, 0.14), 0.3, 0.8, 0.5, 1); };
const dropItem = (pos, it) => spawnLoot(pos, { kind: 'item', item: it });
function removeLoot(L) { scene.remove(L.g); if (L.thing) L.g.remove(L.thing); L.g.traverse(m => { if (m.material) m.material.dispose(); }); if (L.url) lootTexFree(L.url); if (L.sig) L.sig.geometry.dispose(); if (walkTo === L) walkTo = null; if (L.lab) L.lab.remove(); LOOT.splice(LOOT.indexOf(L), 1); }
function addToInv(it) { const i = INV.indexOf(null); if (i < 0) return false; INV[i] = it; uiDirty.inv = true; $('.mb.inv').classList.add('on'), newDot(); return true; }
// 12-27 (K132): what is never sold in a heap: locked, legendary, part of a set, or stronger than what is worn. With "straight to gold" on, such small finds turn into gold as they are picked up
const setMate = it => { const S = setOf(it); return !!S && setCount(S) > 0 && !(EQ[it.base] && EQ[it.base].v === it.v); };   // the missing piece of a set he is wearing (nearly every armour belongs to some set)
const keepIt = it => !!(it.lock || it.leg || it.rar >= 3 || setMate(it) || isUpgrade(it));
function pickLoot(L) { if (L.kind === 'item' && L.item.rar < (SETTINGS.autoSell || 0) && !L.own && !keepIt(L.item)) { const g = sellValue(L.item); PS.gold += g; uiSnd.gold(); feed(`${L.item.name} → 골드 ${fmt(g)}`, '#b9a67e'); removeLoot(L); uiDirty.hud = true; return true; }
  if (L.kind === 'gold') { PS.gold += L.amt; uiSnd.gold(); feedGold(L.amt); }
  else if (L.kind === 'potion') { if (PS.potions >= 9) return false; PS.potions++; uiSnd.pickup(); feed('치유 물약', '#ff8a6a'); }
  else { if (!addToInv(L.item)) { if (now - (L.fullT || -9) > 3) { L.fullT = now; feed('가방이 가득 찼습니다', '#ff5b4d'); uiSnd.deny(); } return false; } uiSnd.pickup(); feed(L.item.name, RAR[L.item.rar].c); }
  removeLoot(L); uiDirty.hud = true; return true; }
function updateLoot(dt) { for (let i = LOOT.length - 1; i >= 0; i--) { const L = LOOT[i]; const age = now - L.t0; const pop = Math.min(1, age * 4); if (L.thing) { thingTick(L, age); if (L.beam) L.beam.material.uniforms.t.value = now; } else {
    if (L.flat && pop >= 1 && now > L.emT) { L.emT = now + 0.9 + Math.random() * 1.6; emit(cinders, L.pos.x + (Math.random() - 0.5) * 0.3, 0.34, L.pos.z + (Math.random() - 0.5) * 0.12, 0, 0.25, 0, 0.55, 0.2, 0.04, 1, 0.8, 0.45); }
    L.sp.position.y = (L.flat ? (L.kind === 'gold' ? 0.2 : 0.28) : 0.32 + Math.sin(now * 2.2 + L.pos.x) * 0.05) + (1 - pop) * 0.8 * Math.sin(pop * Math.PI); if (L.beam) L.beam.material.uniforms.t.value = now;
    if (L.sig) { L.sig.rotation.z = now * 0.25; if (now > L.emT) { L.emT = now + (L.item.rar === 3 ? 0.12 : 0.3); burst(L.pos.clone().add(V3((RS() - 0.5) * 0.5, 0.15, (RS() - 0.5) * 0.5)), 1, RAR[L.item.rar].c3, 0.25, 0.7, 1.4, -1.6); } } }
    if (age > L.life) { removeLoot(L); continue; }
    const dP = L.pos.distanceTo(player.pos); if (L.noAuto && dP > 2.4) L.noAuto = false; if (!L.noAuto && player.st !== 'dead' && started && age > 0.45 && dP < (L.kind === 'item' ? 1.25 : 1.6)) pickLoot(L); }
  if (LOOT.length > 60) { const L = LOOT.find(o => o.kind === 'item' && o.item.rar === 0) || LOOT[0]; removeLoot(L); } }
let walkTo = null;
function walkSteer(mx, mz) { if (Math.hypot(mx, mz) > 0.15 || !walkTo) { walkTo = null; return [mx, mz]; } const d = walkTo.pos.clone().sub(player.pos); d.y = 0; const l = d.length(); if (l < (walkTo.wl ?? 1e9) - 0.05) { walkTo.wl = l; walkTo.wt = now; } if (!LOOT.includes(walkTo) || l < 0.4 || !THUMBOLD && now - walkTo.wt > 0.9) { walkTo = null; return [mx, mz]; } return [d.x / l, d.z / l]; }

// ---------------- kill / spawn / wave hooks
const XPK = { templar: 14, ghoul: 22, apostate: 24, knight: 60, boss: 650, bellringer: 34, warden: 48, eater: 26, bloat: 36, flagellant: 32, choir: 44, digger: 34, hanged: 32, waxsaint: 60, crowwidow: 60 };
const ELITE_N = ['모드락', '이졸데', '수척한 테오드릭', '헤스크', '늙은 바로우', '브래녹', '일제 수녀', '코빈'];
const ELITE_T = ['묻히지 못한', '무덤에 묶인', '뼈를 깎는', '아홉 번째 종의', '창백한', '목매달린'];
const ENAME = { templar: '타락한 성전기사', ghoul: '무덤 구울', apostate: '두건 쓴 배교자', knight: '맹세를 버린 성기사', boss: '잊혀진 기사', bellringer: '종지기', warden: '묘지 파수병', eater: '시체 포식자', bloat: '부푼 망자', flagellant: '사슬 고행자', choir: '합창하는 살덩이', digger: '무덤 파는 자', hanged: '목매단 것', waxsaint: '밀랍의 성자', crowwidow: '새장의 과부' };
function uiOnSpawn(e) { e.uid = itemSeq++; vowSpawn(e); e.disp = e.mb ? e.mb.n : ENAME[e.kind];
  if (e.mb) { $('#bn').textContent = e.mbLv ? `${e.mb.n} · ${['', '부활', '불멸', '영원'][Math.min(3, e.mbLv)]}` : e.mb.n; $('#boss .t').textContent = e.mb.t; }
  if (!e.boss && !e.mb && !e.minion && !elMute && (ELTR[ELTQ] || wave >= 2 && RS() < vowElite())) { e.elite = true; e.disp = ((n, t) => t + ' ' + n)(pick(ELITE_N), pick(ELITE_T));   /* Korean order: epithet before the name */ e.hp = e.maxHp = e.maxHp * 2.4; e.spd *= 1.12; e.model.scale.multiplyScalar(1.14); e.rad *= 1.14; elBegin(e);
    if (AURAOLD) { const au = floorGlow(new THREE.Color(0.75, 0.45, 0.09), 2.2); e.root.add(au); e.aura = au; } }   // 12-26 (K87): no yellow disc on the floor under the named ones: embers rise from them instead (elEmber)
  if (e.boss) { const k = Math.max(0, Math.floor((wave - 1) / 3)); e.hp = e.maxHp = e.maxHp * 1.8 * (1 + k * 0.5);   /* balance 12-11: the first knight fell in about 15 s */ $('#bn').textContent = k ? `잊혀진 기사 · ${['', '부활', '불멸', '영원'][Math.min(3, k)]}` : '잊혀진 기사'; $('#boss .t').textContent = '십자군의 맹세를 깬 자'; } }
// the kind of gear the hero is worst off in: an empty slot first, then the lowest item level
function weakBase() { let b = null, lo = 1e9; for (const s of SLOTS) { const v = (EQ[s] ? EQ[s].ilvl + EQ[s].rar * 2 : -5) + RS() * 2; if (v < lo) { lo = v; b = s; } } return /^ring/.test(b) ? 'ring' : b; }
let itemAt = 0;
function onKill(e) { const w = Math.max(1, wave); gainXP((e.mb ? e.mb.xp : XPK[e.kind]) * (1 + w * (ECO_OLD ? 0.15 : 0.08)) * (e.elite ? 3 : 1)); PS.kills++; skyBlood(e); questEvent('kills'); vowEvent('kills'); if (e.elite) vowEvent('elite'); ledKill(e);
  if (e.kind === 'apostate') { PS.wraiths++; questEvent('wraith'); }
  if (e.boss) { PS.bosses++; questEvent('boss'); } else if (e.mb && e.mb.big) { PS.bosses++; if (BXON) questEvent('boss'); }   // 12-12: the rotating boss-wave bosses count as bosses too (the quest names the knight)
  if (ST.legs.has('warden')) for (const k of ['s1', 's2', 's3']) player.cds[k] = Math.max(0, player.cds[k] - 0.6);
  const ilvl = PS.level + Math.ceil(w / 2), gm = 1 + ST.goldPct / 100;   // item level counted the wave twice over (level already follows it): gear outgrew every enemy (balance 12-11)
  const DR = { templar: [0.1, 0.35, 0.05], ghoul: [0.12, 0.3, 0.07], apostate: [0.2, 0.45, 0.08], knight: [0.35, 0.7, 0.12], bellringer: [0.18, 0.45, 0.1], warden: [0.28, 0.6, 0.1], eater: [0.16, 0.42, 0.08], bloat: [0.2, 0.5, 0.09], flagellant: [0.18, 0.45, 0.08], choir: [0.24, 0.55, 0.1], digger: [0.18, 0.45, 0.08], hanged: [0.16, 0.42, 0.08], waxsaint: [0.3, 0.65, 0.11], crowwidow: [0.3, 0.65, 0.11], boss: [1, 1, 1] }[e.kind] || [0.1, 0.3, 0.05];
  if (e.minion) return;   /* raised by a mid-boss: experience, no loot */
  if (ECO_OLD) { lootOld(e, w, ilvl, gm, DR); return; }
  // new drop table: an item about a third as often (Path of Exile's ordinary monster: about 8 %), gold half as often and about a third as much, potions 60 %
  const pg = (a, b) => Math.round((a + w * b) * gm);
  // K132 (user 12-27 15:52 "too many items?"): measured 142 pieces in 16 minutes, one every 7 s, 44 of them rare. Now about half, and two drops in five are for the
  // slot the hero is weakest in, so fewer pieces but more of them worth a look. ?loot131 = the amounts before.
  if (LOOTN) {
    const it = (b, min = 0, up = 0) => (itemAt = now, dropItem(e.pos, rollItem(ilvl + up, b, RS() < 0.4 ? weakBase() : null, min)));
    if (e.mb && !e.mb.big) { it(0.2, 2, 1); if (RS() < 0.3) it(0.15, 1, 1); spawnLoot(e.pos, { kind: 'gold', amt: pg(60, 15) }); spawnLoot(e.pos, { kind: 'potion' }); return; }
    if (e.boss || e.mb) { const first = PS.bosses === 1; for (let i = 0; i < (first ? 3 : 2); i++) it(0.25, i === 0 && first ? 3 : i === 0 ? 2 : 1, 2); spawnLoot(e.pos, { kind: 'gold', amt: pg(120, 25) }); for (let i = 0; i < 2; i++) spawnLoot(e.pos, { kind: 'potion' }); return; }
    if (e.elite) { if (RS() < 0.3) it(0.15, 1, 1); if (RS() < 0.1) it(0.1, 2, 1); spawnLoot(e.pos, { kind: 'gold', amt: pg(8, 2.5) }); return; }
    if (RS() < DR[0] * (now - itemAt > 35 ? 0.7 : 0.14)) it(0);   /* nothing for 35 s: the next one is due */ if (RS() < DR[1] * 0.5) spawnLoot(e.pos, { kind: 'gold', amt: Math.round((2 + RS() * 4 + w * 0.6) * (e.kind === 'knight' ? 2.2 : 1) * gm) }); if (RS() < DR[2] * 0.6) spawnLoot(e.pos, { kind: 'potion' }); return; }
  if (e.mb && !e.mb.big) { dropItem(e.pos, rollItem(ilvl + 1, 0.2, null, 2)); if (RS() < 0.5) dropItem(e.pos, rollItem(ilvl + 1, 0.15, null, 1)); spawnLoot(e.pos, { kind: 'gold', amt: pg(60, 15) }); spawnLoot(e.pos, { kind: 'potion' }); return; }
  if (e.boss || e.mb) { const first = PS.bosses === 1; for (let i = 0; i < 3; i++) dropItem(e.pos, rollItem(ilvl + 2, 0.25, null, i === 0 && first ? 3 : i === 0 ? 2 : 1)); spawnLoot(e.pos, { kind: 'gold', amt: pg(120, 25) }); for (let i = 0; i < 2; i++) spawnLoot(e.pos, { kind: 'potion' }); return; }
  if (e.elite) { if (RS() < 0.65) dropItem(e.pos, rollItem(ilvl + 1, 0.15, null, 1)); if (RS() < 0.2) dropItem(e.pos, rollItem(ilvl + 1, 0.1, null, 2)); spawnLoot(e.pos, { kind: 'gold', amt: pg(8, 2.5) }); return; }   // elites (7.5 % of all) gave two thirds of every item and gold
  if (RS() < DR[0] * 0.35) dropItem(e.pos, rollItem(ilvl)); if (RS() < DR[1] * 0.5) spawnLoot(e.pos, { kind: 'gold', amt: Math.round((2 + RS() * 4 + w * 0.6) * (e.kind === 'knight' ? 2.2 : 1) * gm) }); if (RS() < DR[2] * 0.6) spawnLoot(e.pos, { kind: 'potion' }); }
function lootOld(e, w, ilvl, gm, DR) {
  if (e.mb && !e.mb.big) { dropItem(e.pos, rollItem(ilvl + 1, 0.2, null, 2)); dropItem(e.pos, rollItem(ilvl + 1, 0.15, null, 1)); spawnLoot(e.pos, { kind: 'gold', amt: Math.round((90 + w * 25) * gm) }); spawnLoot(e.pos, { kind: 'potion' }); return; }
  if (e.boss || e.mb) { const first = PS.bosses === 1; for (let i = 0; i < 3; i++) dropItem(e.pos, rollItem(ilvl + 2, 0.25, null, i === 0 && first ? 3 : 2)); spawnLoot(e.pos, { kind: 'gold', amt: Math.round((180 + w * 40) * gm) }); for (let i = 0; i < 2; i++) spawnLoot(e.pos, { kind: 'potion' }); return; }
  if (e.elite) { dropItem(e.pos, rollItem(ilvl + 1, 0.15, null, 1)); dropItem(e.pos, rollItem(ilvl + 1, 0.1, null, 2)); spawnLoot(e.pos, { kind: 'gold', amt: Math.round((40 + w * 12) * gm) }); return; }
  if (RS() < DR[0]) dropItem(e.pos, rollItem(ilvl)); if (RS() < DR[1]) spawnLoot(e.pos, { kind: 'gold', amt: Math.round((4 + RS() * 8 + w * 2.5) * (e.kind === 'knight' ? 2.2 : 1) * gm) }); if (RS() < DR[2]) spawnLoot(e.pos, { kind: 'potion' }); }
function uiOnWave() { PS.bestWave = Math.max(PS.bestWave, wave); questEvent('wave', wave, true); vowWave(); uiSnd.bell(); uiDirty.hud = true; save(); }
let bossPhase = 0;
function bossPhases() { const b = boss; if (!b || !b.alive) { bossPhase = 0; return; } const f = b.hp / b.maxHp;
  if (bossPhase < 1 && f < 0.5) { bossPhase = 1; b.spd *= 1.3; b.enraged = true; banner('그의 맹세가 불타오른다', 1.8); if (RGON) b.rgW = true; /* K310: as soon as the blow he is in is done */ else { sfx.roar(); kick(0.8); shock(b.pos, 8, 0.9, 0.8); } ash(b.pos.clone().add(V3(0, 1.5, 0)), 40); b.mats.forEach(m => m.userData.c0.lerp(new THREE.Color(1, 0.35, 0.25), 0.5)); feed('잊혀진 기사가 격노했습니다 — 공격이 빨라집니다', '#ff8a6a'); }
  if (bossPhase < 2 && f < 0.25) { bossPhase = 2; banner('망자들이 그의 부름에 응한다', 1.8); sfx.roar(); for (let i = 0; i < 4; i++) setTimeoutGame(0.3 * i, () => spawnEnemy(i === 3 ? 'ghoul' : 'templar')); } }

// ---------------- death / revive
let deadT = -1;
const WAKE = !Q.has('wakeold'), wakeEl = document.createElement('div'); wakeEl.id = 'wake'; wakeEl.className = 'off'; document.body.appendChild(wakeEl);   // the dark he wakes from
function onPlayerDeath() { PS.deaths++; const lost = Math.floor(PS.gold * 0.1); PS.gold -= lost; deadT = 0; banner('', 0.01); const vb = vowBreak();
  $('#dtx').innerHTML = `${slainName()}골짜기가 또 하나의 영혼을 거두었다.${lost ? ` &nbsp;<span style="white-space:nowrap">잃은 골드: <span class="coin"></span>${fmt(lost)}</span>` : ''}${vb}`;
  setTimeoutGame(2.7, () => { if (player.st !== 'dead') return; if (AUTO) { revive(); return; } openPanel('dead'); }); }   // after the body has come to rest (it reaches the ground about 1.85 s in)
function revive() { if (player.st !== 'dead') return; closePanel('dead'); const Pl = player; Pl.hp = Pl.maxHp; Pl.mana = ST.maxMana; if (WAKE) { Pl.set('rise'); Pl.root.rotation.y = 0; if (!Pl.die) { Pl.play('MG Death', false, 0, 0); Pl.cur.time = 2.6; } Pl.kb.set(0, 0, 0); wakeEl.classList.remove('off'); void wakeEl.offsetWidth; wakeEl.classList.add('off'); } else { Pl.set('idle'); Pl.play('Unsheathed Idle', true, 0.3); } Pl.iframe = WAKE ? 3.2 : 2; BUFFS.length = 0; uiDirty.buffs = true;
  for (const e of [...enemies]) { puff(e.pos, 6, 1.2); e.remove(); } enemies.length = 0; for (const b of orbs) scene.remove(b.o); orbs.length = 0; clearBile(); if (player.rootT > 0 || player.mound) unburyHero(); boss = null; mid = null; midPend = 0; bossEl.style.display = 'none';
  waveLeft = 0; waveTimer = WAKE ? 5 : 2.5; wave = Math.max(0, wave - 1); Pl.pos.set(0, 0, 2); if (Pl.die) { if (WAKE) dieBegin(Pl, true); else dieEnd(Pl); }
  if (WAKE) { fbT = Math.max(fbT, 9); camInit = false; for (let i = 0; i < 6; i++) setTimeoutGame(0.2 + i * 0.22, () => cinderAt(Pl.pos.clone().add(V3(0, 0.25, 0)), 7, 0.5, 1.3, 1.8, 1.3)); }   // time to stand up before the first fireball and the wave
  else { ringFX(Pl.pos, new THREE.Color(2, 1.6, 0.6), 0.3, 3, 0.8, 0.1); burst(Pl.pos.clone().add(V3(0, 1, 0)), 50, new THREE.Color(2.4, 2, 1), 2, 6, 1.2, -2); } deadT = -1; save(); }

// ---------------- save / load
// 12-12: the King's Blessing is bought with gold and lasts 2 minutes of play; it is kept in the save (time left), so a reload or a trip to the title no
// longer throws it away. Short buffs and debuffs are not kept. Old saves have no 'buf' and load as before.
const KEEP_BUFF = new Set(['bless']);
function save() { if (AUTO) return; const d = { v: 1, PS, INV, EQ, wave: Math.max(1, wave), seq: itemSeq, t: Date.now(), buf: BUFFS.filter(b => KEEP_BUFF.has(b.k) && b.t > 0).map(b => ({ k: b.k, t: +b.t.toFixed(1), dur: b.dur })) }; return LS.set(SAVE_KEY, JSON.stringify(d)); }
// A save is only offered if it has the shape the loader needs; anything missing or unknown is repaired here, so an old or damaged save never leaves a dead Continue button.
function cleanItem(it) { if (!it || typeof it !== 'object' || !it.base) return null; if (!Array.isArray(it.aff)) it.aff = []; it.aff = it.aff.filter(a => a && AFF[a.k]); if (it.leg && !LEG[it.leg]) delete it.leg; if (!(it.rar >= 0 && RAR[it.rar])) it.rar = 0; if (!(it.v >= 0)) it.v = 0; return it; }
function readSave() { try { const d = JSON.parse(LS.get(SAVE_KEY) || 'null'); if (!d || d.v !== 1 || !d.PS || typeof d.PS !== 'object' || !(d.PS.level >= 1)) return null;
    d.INV = (Array.isArray(d.INV) ? d.INV : []).slice(0, INV.length).map(cleanItem); if (!d.EQ || typeof d.EQ !== 'object') d.EQ = {}; for (const k in d.EQ) d.EQ[k] = cleanItem(d.EQ[k]); if (!(d.wave >= 1)) d.wave = 1;
    d.buf = (Array.isArray(d.buf) ? d.buf : []).filter(b => b && KEEP_BUFF.has(b.k) && b.t > 0 && b.t <= 600).map(b => ({ k: b.k, t: +b.t, dur: Math.max(+b.dur || 0, +b.t) })); return d; } catch (e) { return null; } }
function loadSave(d) { Object.assign(PS, JSON.parse(JSON.stringify(d.PS))); PS.skills = Object.assign({ strike: 1, s1: 1, s2: 1, s3: 1 }, d.PS.skills); d.INV.forEach((it, i) => INV[i] = it); for (const s of SLOTS) EQ[s] = d.EQ[s] || null; itemSeq = d.seq || 1000; for (const it of [...INV, ...Object.values(EQ)]) if (it) koName(it);
  BUFFS.length = 0; for (const b of d.buf || []) BUFFS.push({ k: b.k, t: b.t, dur: b.dur }); uiDirty.buffs = true;
  for (const Q of QUESTS) qState(Q.id); vowLoad(); wave = Math.max(0, (d.wave || 1) - 1); waveLeft = 0; waveTimer = 2; recalc(); player.hp = player.maxHp; player.mana = ST.maxMana; uiDirty.all = true; }
function newGame() { brkReset(); PS.level = 1; PS.xp = 0; PS.gold = 25; PS.potions = 3; PS.pts = 0; PS.kills = PS.wraiths = PS.bosses = PS.bestWave = PS.deaths = 0; PS.time = 0; PS.talked = false; PS.q = {}; delete PS.vow; delete PS.bk;
  PS.skills = { strike: 1, s1: 1, s2: 1, s3: 1, trance: 0, exec: 0, font: 0, storm2: 0, oath: 0, iron: 0, quake2: 0, vigil: 0 }; INV.fill(null); for (const s of SLOTS) EQ[s] = null;
  EQ.weapon = makeItem('weapon', 0, 0); EQ.weapon.name = '낡은 대검'; EQ.weapon.v = 0; EQ.weapon.power = 100; EQ.weapon.isNew = false;
  EQ.chest = makeItem('chest', 0, 0); EQ.chest.name = '해진 사슬 갑옷'; if (SUITS_ON) EQ.chest.armor = Math.round(EQ.chest.armor / ARMT[armKind(EQ.chest)].a); EQ.chest.v = 0; EQ.chest.isNew = false;
  for (const Q of QUESTS) qState(Q.id); recalc(); player.hp = player.maxHp; player.mana = ST.maxMana; uiDirty.all = true; }
if (RIM_ON) { for (const m of player.mats) rimPatch(m); for (const k in WPN.m) WPN.m[k].traverse(o => { if (o.isMesh) rimPatch(o.material); }); for (const k in LOOK) for (const m of LOOK[k].mats) rimPatch(m); }   // ?rim: patched before the load-time compile
