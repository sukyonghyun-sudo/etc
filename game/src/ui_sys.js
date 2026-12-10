// ================================================================ RPG SYSTEMS: stats · items · loot · xp · skills · quests · buffs · save
const LS = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }, del(k) { try { localStorage.removeItem(k); } catch (e) { } } };
const SET_KEY = 'ashenvale.settings.v1', SAVE_KEY = 'ashenvale.save.v1';
const SET_DEF = { master: 0.8, sfx: 1, amb: 0.7, shake: 1, nums: true, bars: true, minimap: true, fps: false, nearcam: false, uiScale: 1 };
const SETTINGS = Object.assign({}, SET_DEF, (() => { try { const o = JSON.parse(LS.get(SET_KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } })());   // a damaged settings entry must not stop the game from starting
const saveSettings = () => LS.set(SET_KEY, JSON.stringify(SETTINGS));
let vignHit = 0; const uiDirty = { all: true };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const mkEl = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const _fmtC = new Map(); const fmt = n => { n = Math.round(n); let s = _fmtC.get(n); if (s === undefined) { if (_fmtC.size > 4000) _fmtC.clear(); _fmtC.set(n, s = n.toLocaleString('en-US')); } return s; };   // the HUD asks for the same few numbers every frame
const pick = a => a[Math.floor(RS() * a.length)];
const lerpN = (a, b, t) => a + (b - a) * t;

// ---------------- audio routing (master / effects / ambience) + UI sounds
function applyAudio() { if (!AC || !AC._mg) return; AC._mg.gain.value = SETTINGS.master; AC._sg.gain.value = SETTINGS.sfx; AC._ag.gain.value = SETTINGS.amb; if (AC._sw) { AC._sw.gain.value = SETTINGS.sfx; AC._aw.gain.value = SETTINGS.amb; } }
const uiSnd = {
  open: () => noise(0.16, 380, 900, 0.7, 0.22, 'lowpass'), close: () => noise(0.12, 900, 300, 0.7, 0.16, 'lowpass'),
  click: () => { tone(0.07, 1400, 900, 0.05, 'triangle'); noise(0.04, 3000, 1800, 1, 0.06); }, hover: () => tone(0.04, 2200, 2000, 0.012, 'sine'),
  equip: () => { noise(0.16, 2600, 700, 1.2, 0.35); tone(0.22, 240, 120, 0.22, 'triangle'); setTimeout(() => noise(0.08, 4000, 2500, 2, 0.12), 60); },
  gold: () => { tone(0.12, 1900, 1900, 0.06, 'sine'); setTimeout(() => tone(0.14, 2500, 2500, 0.05, 'sine'), 55); setTimeout(() => tone(0.1, 2200, 2200, 0.04, 'sine'), 110); },
  pickup: () => { noise(0.1, 1800, 900, 1, 0.16); tone(0.1, 700, 500, 0.06, 'triangle'); },
  legend: () => { [392, 523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(1.4, f, f, 0.07, 'sine'), i * 70)); noise(1.2, 6000, 2000, 0.5, 0.08, 'highpass'); },
  deny: () => { tone(0.16, 120, 90, 0.12, 'square'); },
  potion: () => { noise(0.3, 600, 1400, 2, 0.2); [0, 90, 180].forEach(d => setTimeout(() => tone(0.08, 500 + Math.random() * 300, 900, 0.05, 'sine'), d)); },
  level: () => { [262, 330, 392, 523, 659, 784].forEach((f, i) => setTimeout(() => { tone(1.2, f, f, 0.09, 'triangle'); tone(1.2, f * 2, f * 2, 0.03, 'sine'); }, i * 90)); },
  quest: () => { [[392, 494, 587], [523, 659, 784]].forEach((ch, i) => setTimeout(() => ch.forEach(f => tone(1.6, f, f, 0.07, 'triangle')), i * 260)); },
  bell: () => toll(98, 0.2, 6, 0.55),
  page: () => noise(0.22, 2200, 600, 0.6, 0.12, 'bandpass') };

// ---------------- player state
const PS = { level: 1, xp: 0, gold: 0, potions: 3, pts: 0, kills: 0, wraiths: 0, bosses: 0, bestWave: 0, deaths: 0, time: 0, talked: false,
  skills: { strike: 1, s1: 1, s2: 1, s3: 1, trance: 0, exec: 0, font: 0, storm2: 0, oath: 0, iron: 0, quake2: 0, vigil: 0 }, q: {} };
const xpNeed = L => Math.round(90 * Math.pow(L, 1.6));
const INV_N = 60, INV = new Array(INV_N).fill(null);
const SLOTS = ['helm', 'amulet', 'chest', 'gloves', 'weapon', 'ring1', 'ring2', 'boots'];
const SLOT_NAME = { helm: 'Helm', amulet: 'Amulet', chest: 'Chest Armor', gloves: 'Gloves', weapon: 'Two-Handed Sword', ring1: 'Ring', ring2: 'Ring', boots: 'Boots' };
const EQ = Object.fromEntries(SLOTS.map(s => [s, null]));
player.mana = 100;

// ---------------- items
const RAR = [{ n: 'Common', c: '#cfc6b4', c3: new THREE.Color(0.85, 0.8, 0.7) }, { n: 'Magic', c: '#8fa7c4', c3: new THREE.Color(0.42, 0.6, 1.05) },
  { n: 'Rare', c: '#d9b45e', c3: new THREE.Color(1.7, 1.15, 0.4) }, { n: 'Legendary', c: '#d4562e', c3: new THREE.Color(2.3, 0.55, 0.14) }];   // bone / oxidised steel / candle gold / blood ember
const BASES = {
  weapon: { cat: 'weapon', names: ['Greatsword', 'Flamberge', "Executioner's Blade", 'Claymore', 'Grave Cleaver'] },
  helm: { cat: 'armor', names: ['Great Helm', 'Bascinet', 'Horned Visage', 'Hollow Crown'], a: 0.8 },
  chest: { cat: 'armor', names: ['Hauberk', 'Plate Cuirass', 'Ossuary Mail', 'Templar Harness'], a: 1.4 },
  gloves: { cat: 'armor', names: ['Gauntlets', 'Iron Grips', 'Bone Fists'], a: 0.55 },
  boots: { cat: 'armor', names: ['Sabatons', 'Grave Treads', 'Iron Greaves'], a: 0.6 },
  ring: { cat: 'jewel', names: ['Ring', 'Band', 'Signet', 'Loop'] },
  amulet: { cat: 'jewel', names: ['Amulet', 'Pendant', 'Reliquary', 'Talisman'] } };
const AFF = {
  dmgPct: { t: v => `+${v}% Damage`, r: [5, 16], s: ['weapon', 'amulet', 'ring', 'gloves'] },
  aspd: { t: v => `+${v}% Attack Speed`, r: [4, 10], s: ['weapon', 'gloves', 'ring', 'amulet'] },
  crit: { t: v => `+${v}% Critical Strike Chance`, r: [2, 6], s: ['helm', 'gloves', 'ring', 'amulet'] },
  critDmg: { t: v => `+${v}% Critical Strike Damage`, r: [12, 38], s: ['weapon', 'ring', 'amulet', 'gloves'] },
  armor: { t: v => `+${v} Armor`, r: [18, 50], s: ['helm', 'chest', 'gloves', 'boots', 'amulet'], flat: 1 },
  maxHp: { t: v => `+${v} Maximum Life`, r: [50, 180], s: ['helm', 'chest', 'boots', 'amulet', 'ring'], flat: 1 },
  maxMana: { t: v => `+${v} Maximum Mana`, r: [8, 24], s: ['helm', 'amulet', 'ring', 'chest'] },
  lifeHit: { t: v => `+${v} Life per Hit`, r: [4, 12], s: ['weapon', 'gloves', 'ring'], flat: 1 },
  regen: { t: v => `+${v} Life per Second`, r: [3, 10], s: ['chest', 'helm', 'amulet'], flat: 1 },
  manaHit: { t: v => `+${v} Mana per Hit`, r: [1, 3], s: ['weapon', 'amulet', 'ring'] },
  cdr: { t: v => `-${v}% Cooldown Duration`, r: [3, 8], s: ['helm', 'amulet', 'ring'] },
  move: { t: v => `+${v}% Movement Speed`, r: [4, 10], s: ['boots'] },
  gold: { t: v => `+${v}% Gold Found`, r: [10, 30], s: ['helm', 'ring', 'amulet', 'boots'] } };
const LEG = {
  storm: { base: 'weapon', name: 'Verdict of the Pyre', v: 1, t: 'Judgement calls holy fire down on 4 additional foes, and its pillars deal 40% more damage.' },
  dervish: { base: 'boots', name: 'Treads of the Dervish', v: 1, t: 'Whirlwind lasts 60% longer.' },
  quake: { base: 'gloves', name: 'Fists of the Earthbreaker', v: 2, t: 'Leap Slam strikes a 40% larger area and deals 35% more damage.' },
  leech: { base: 'ring', name: 'Bloodthirst Signet', v: 2, t: 'Your strikes heal you for 3% of the damage they deal.' },
  warden: { base: 'amulet', name: "Grave Warden's Reliquary", v: 2, t: 'Every kill shortens all skill cooldowns by 0.6 seconds.' },
  bulwark: { base: 'chest', name: 'The Unbroken Vow', v: 3, t: 'While above half Life, all damage taken is reduced by 20%.' },
  crown: { base: 'helm', name: 'Crown of the Hollow', v: 3, t: 'Critical strikes restore 4 Mana.' } };
const PRE = ['Grim', 'Bitter', 'Mournful', 'Ashen', 'Sepulchral', 'Blighted', 'Vigilant', 'Hallowed', 'Wrathful', 'Pale'];
const RW1 = ['Bone', 'Grave', 'Dusk', 'Ash', 'Dread', 'Raven', 'Corpse', 'Bleak', 'Hollow', 'Iron', 'Shroud', 'Wraith'];
const RW2 = { weapon: ['Lament', 'Reaver', 'Sorrow', 'Edge', 'Bane', 'Hunger'], helm: ['Visage', 'Gaze', 'Mask', 'Crest'], chest: ['Shell', 'Carapace', 'Bulwark', 'Mantle'], gloves: ['Grasp', 'Fists', 'Clutch', 'Knuckle'], boots: ['Stride', 'March', 'Tread', 'Path'], ring: ['Coil', 'Loop', 'Spiral', 'Knot'], amulet: ['Heart', 'Eye', 'Charm', 'Ward'] };
let itemSeq = 1;
function makeItem(base, rar, ilvl, leg = null) {
  const B = BASES[base], L = leg ? LEG[leg] : null; const v = L ? L.v % B.names.length : Math.floor(RS() * B.names.length);
  const it = { id: itemSeq++, base, rar, ilvl, v, aff: [], isNew: true };
  const rm = [1, 1.08, 1.17, 1.32][rar];
  if (base === 'weapon') it.power = Math.round(100 * (1 + ilvl * 0.075) * rm * (0.92 + RS() * 0.16));
  if (B.a) it.armor = Math.round(30 * B.a * (1 + ilvl * 0.09) * rm * (0.9 + RS() * 0.2));
  const n = rar === 0 ? 0 : rar === 1 ? 1 + (RS() < 0.5 ? 1 : 0) : rar === 2 ? 3 + (RS() < 0.4 ? 1 : 0) : 4;
  const pool = Object.keys(AFF).filter(k => AFF[k].s.includes(base));
  for (let i = 0; i < n && pool.length; i++) { const k = pool.splice(Math.floor(RS() * pool.length), 1)[0], A = AFF[k]; const sc = A.flat ? 1 + ilvl * 0.06 : 1 + ilvl * 0.015;
    it.aff.push({ k, v: Math.max(1, Math.round(lerpN(A.r[0], A.r[1], RS()) * sc * (rar === 3 ? 1.15 : 1))) }); }
  if (L) { it.leg = leg; it.name = L.name; }
  else if (rar === 0) it.name = (ilvl < 2 && RS() < 0.6 ? pick(['Worn', 'Rusted', 'Chipped', 'Tarnished']) + ' ' : '') + B.names[v];
  else if (rar === 1) it.name = pick(PRE) + ' ' + B.names[v];
  else it.name = pick(RW1) + ' ' + pick(RW2[base]);
  return it; }
function rollRarity(bonus = 0) { const r = RS() - bonus; return r < 0.035 ? 3 : r < 0.19 ? 2 : r < 0.55 ? 1 : 0; }
function rollItem(ilvl, bonus = 0, base = null, minRar = 0) { base = base || pick(['weapon', 'helm', 'chest', 'gloves', 'boots', 'ring', 'amulet', 'weapon', 'chest']);
  const rar = Math.max(minRar, rollRarity(bonus)); let leg = null; if (rar === 3) { const ls = Object.keys(LEG).filter(k => LEG[k].base === base); leg = ls.length ? pick(ls) : null; if (!leg) return rollItem(ilvl, bonus, base, 2); }
  return makeItem(base, rar, ilvl, leg); }
const itemSlotOf = it => it.base === 'ring' ? 'ring' : it.base;
const fitsSlot = (it, s) => it && (s === it.base || (it.base === 'ring' && (s === 'ring1' || s === 'ring2')));
const sellValue = it => Math.round((6 + it.ilvl * 3) * [1, 2.6, 6, 18][it.rar]);
const itemCat = it => BASES[it.base].cat;

// ---------------- derived stats
const ST = { legs: new Set() };
function calcStats(eq = EQ) {
  const g = { power: 0, armor: 0, dmgPct: 0, aspd: 0, crit: 0, critDmg: 0, maxHp: 0, maxMana: 0, lifeHit: 0, regen: 0, manaHit: 0, cdr: 0, move: 0, gold: 0 }; const legs = new Set();
  for (const s of SLOTS) { const it = eq[s]; if (!it) continue; g.power += it.power || 0; g.armor += it.armor || 0; for (const a of it.aff) g[a.k] += a.v; if (it.leg) legs.add(it.leg); }
  const L = PS.level, rk = k => PS.skills[k] || 0, o = { legs };
  o.power = g.power || 55; o.dmgPct = g.dmgPct;
  o.dmgMul = o.power / 100 * (1 + g.dmgPct / 100) * (1 + (L - 1) * 0.03);
  o.aspd = 1 + (g.aspd + rk('trance') * 4) / 100;
  o.crit = Math.min(75, 5 + g.crit + rk('exec') * 2.5); o.critDmg = 100 + g.critDmg + rk('exec') * 10;
  o.armor = Math.round((20 + g.armor) * (1 + rk('iron') * 0.12)); o.dr = o.armor / (o.armor + 260 + L * 40);
  o.maxHp = Math.round((1000 + (L - 1) * 70 + g.maxHp) * (1 + rk('oath') * 0.06)); o.maxMana = 100 + (L - 1) * 4 + g.maxMana;
  o.lifeHit = g.lifeHit + rk('oath') * 3; o.regen = 6 + g.regen + L * 0.5; o.manaRegen = 4 + rk('font') * 1.2; o.manaHit = 2 + g.manaHit + rk('font') * 0.5;
  o.cdr = Math.min(45, g.cdr + rk('vigil') * 4); o.move = 1 + g.move / 100; o.goldPct = g.gold;
  o.thunderN = 7 + (legs.has('storm') ? 4 : 0) + rk('storm2'); o.thunderMul = (legs.has('storm') ? 1.4 : 1) * (1 + rk('storm2') * 0.08);
  o.leapR = (legs.has('quake') ? 1.4 : 1) * (1 + rk('quake2') * 0.1); o.leapMul = legs.has('quake') ? 1.35 : 1;
  return o; }
function recalc() { const hpF = player.hp / (player.maxHp || 1); Object.assign(ST, calcStats()); player.maxHp = ST.maxHp; player.hp = Math.min(ST.maxHp, Math.max(1, hpF * ST.maxHp)); player.mana = Math.min(player.mana, ST.maxMana); uiDirty.stats = true; }
const rankMul = k => 1 + ((PS.skills[k] || 1) - 1) * (k === 'strike' ? 0.12 : 0.15);
const hasBuff = k => BUFFS.some(b => b.k === k);
const aspdNow = () => ST.aspd * (hasBuff('lust') ? 1.15 : 1);
const moveMul = () => ST.move * (hasBuff('chill') ? 0.7 : 1);
const dmgNow = () => ST.dmgMul * (hasBuff('bless') ? 1.15 : 1);
const avgStrike = (o = ST) => Math.round(119 * o.dmgMul * rankMul('strike') * (1 + o.crit / 100 * o.critDmg / 100));

// ---------------- skills
const SK = {
  atk: { n: 'Cleave', icon: 'strike', key: 'LMB', node: 'strike', cost: 0, cd: 0, type: 'Primary', d: () => `A three-strike greatsword chain. The third strike lands as a heavy cleave and grants <b>Bloodlust</b> (+15% attack speed). Each hit restores <b>${ST.manaHit.toFixed(1)}</b> Mana.`, dmg: () => `${Math.round(119 * rankMul('strike'))}% · ${Math.round(131 * rankMul('strike'))}% · ${Math.round(258 * rankMul('strike'))}% weapon damage` },
  dodge: { n: 'Dash', icon: 'dash', key: 'Space', cost: 0, cd: 0, type: 'Movement', d: () => 'Lunge forward, passing through enemy blows unharmed. Cancels attacks and recovery.' },
  s1: { n: 'Judgement', icon: 'judge', key: 'Q', node: 's1', cost: 30, cd: 6, type: 'Zeal', d: () => `Raise your blade and call pillars of holy fire down upon up to <b>${ST.thunderN}</b> foes ahead. Each pillar deals <b>${Math.round(235 * rankMul('s1') * ST.thunderMul)}%</b> weapon damage and splashes nearby enemies.` },
  s2: { n: 'Whirlwind', icon: 'whirl', key: 'E', node: 's2', cost: 35, cd: 7, type: 'Wrath', d: () => `Spin in a storm of steel for <b>${(2.3 * (ST.legs.has('dervish') ? 1.6 : 1)).toFixed(1)}s</b>, striking everything around you for <b>${Math.round(70 * rankMul('s2'))}%</b> weapon damage four times per second. You can move while spinning.` },
  s3: { n: 'Leap Slam', icon: 'leap', key: 'R', node: 's3', cost: 25, cd: 8, type: 'Bulwark', d: () => `Leap onto the nearest foe and shatter the ground, dealing up to <b>${Math.round(320 * rankMul('s3') * ST.leapMul)}%</b> weapon damage in a <b>${(5.5 * ST.leapR).toFixed(1)}m</b> radius and hurling enemies away.` },
  pot: { n: 'Healing Draught', icon: 'potion', key: '1', type: 'Consumable', d: () => `Instantly restore <b>30%</b> of your Life, then a further <b>25%</b> over 5 seconds. Buy more from the Stone King.` } };
const skillCost = k => Math.max(10, SK[k].cost - ((PS.skills[k] || 1) - 1) * 2);
const skillCD = k => SK[k].cd * (1 - ST.cdr / 100);
const canCast = k => player.cds[k] <= 0 && player.mana >= skillCost(k);
function trySkill(k) { if (player.cds[k] > 0) { denySkill(k, 'cd'); return false; } const c = skillCost(k); if (player.mana < c) { denySkill(k, 'mana'); return false; }
  player.mana -= c; player.cds[k] = skillCD(k); player.CD[k] = player.cds[k]; return true; }
let denyT = 0; function denySkill(k, why) { if (now - denyT < 0.4) return; denyT = now; uiSnd.deny(); const s = $('.sk.' + k); if (s) { s.classList.remove('deny'); void s.offsetWidth; s.classList.add('deny'); } if (why === 'mana') feed('Not enough mana', '#7f9dff'); }
const TREE = [
  { id: 'strike', col: 0, row: 0, max: 5, act: 'atk' }, { id: 'trance', col: 0, row: 1, max: 3, n: 'Battle Trance', icon: 'trance', d: r => `+${r * 4}% attack speed.`, nx: r => `+${(r + 1) * 4}% attack speed` },
  { id: 'exec', col: 0, row: 2, max: 3, n: 'Executioner', icon: 'exec', d: r => `+${r * 2.5}% critical strike chance and +${r * 10}% critical strike damage.`, nx: r => `+${(r + 1) * 2.5}% crit chance, +${(r + 1) * 10}% crit damage` },
  { id: 's1', col: 1, row: 0, max: 5, act: 's1' }, { id: 'font', col: 1, row: 1, max: 3, n: 'Static Font', icon: 'font', d: r => `+${(r * 1.2).toFixed(1)} Mana per second and +${(r * 0.5).toFixed(1)} Mana per hit.`, nx: r => `+${((r + 1) * 1.2).toFixed(1)} Mana/s, +${((r + 1) * 0.5).toFixed(1)} Mana per hit` },
  { id: 'storm2', col: 1, row: 2, max: 3, n: 'Kindled Choir', icon: 'storm2', d: r => `Judgement strikes ${r} more ${r === 1 ? 'foe' : 'foes'} and deals +${r * 8}% damage.`, nx: r => `+${r + 1} targets, +${(r + 1) * 8}% damage` },
  { id: 's2', col: 2, row: 0, max: 5, act: 's2' }, { id: 'oath', col: 2, row: 1, max: 3, n: 'Blood Oath', icon: 'oath', d: r => `+${r * 6}% maximum Life and +${r * 3} Life per hit.`, nx: r => `+${(r + 1) * 6}% Life, +${(r + 1) * 3} Life per hit` },
  { id: 'iron', col: 2, row: 2, max: 3, n: 'Iron Skin', icon: 'iron', d: r => `+${r * 12}% Armor.`, nx: r => `+${(r + 1) * 12}% Armor` },
  { id: 's3', col: 3, row: 0, max: 5, act: 's3' }, { id: 'quake2', col: 3, row: 1, max: 3, n: 'Aftershock', icon: 'quake2', d: r => `Leap Slam radius +${r * 10}%.`, nx: r => `+${(r + 1) * 10}% radius` },
  { id: 'vigil', col: 3, row: 2, max: 3, n: 'Ceaseless Vigil', icon: 'vigil', d: r => `Skill cooldowns are ${r * 4}% shorter.`, nx: r => `-${(r + 1) * 4}% cooldowns` }];
const TREE_COLS = ['STEEL', 'ZEAL', 'WRATH', 'BULWARK'];
const ROW_LVL = [1, 3, 6];
function nodeState(N) { const r = PS.skills[N.id] || 0; const lvlOk = PS.level >= ROW_LVL[N.row]; const parent = TREE.find(o => o.col === N.col && o.row === N.row - 1); const parOk = !parent || (PS.skills[parent.id] || 0) >= 1;
  return { r, lvlOk, parOk, can: PS.pts > 0 && lvlOk && parOk && r < N.max }; }
function learn(id) { const N = TREE.find(n => n.id === id), s = nodeState(N); if (!s.can) { uiSnd.deny(); return false; } PS.skills[id] = s.r + 1; PS.pts--; recalc(); uiSnd.level(); uiDirty.skills = uiDirty.hud = true; save(); return true; }
function respec() { let n = 0; for (const N of TREE) { const base = N.act ? 1 : 0; n += Math.max(0, (PS.skills[N.id] || 0) - base); PS.skills[N.id] = base; } PS.pts += n; recalc(); uiDirty.skills = true; save(); }

// ---------------- buffs
const BUFFS = []; const BUFF_DEF = { chill: { n: 'Cursed', d: 'A heretic\'s hex weighs on you. Movement speed reduced by 30%.', debuff: true }, lust: { n: 'Bloodlust', d: '+15% attack speed.' }, regen: { n: 'Restoration', d: 'Regenerating 5% of maximum Life per second.' }, bless: { n: "King's Blessing", d: '+15% damage dealt.' } };
function addBuff(k, dur) { const b = BUFFS.find(o => o.k === k); if (b) { b.t = Math.max(b.t, dur); b.dur = Math.max(b.dur, dur); } else { BUFFS.push({ k, t: dur, dur }); uiDirty.buffs = true; } }
function tickBuffs(dt) { for (let i = BUFFS.length - 1; i >= 0; i--) { const b = BUFFS[i]; b.t -= dt; if (b.k === 'regen') player.hp = Math.min(player.maxHp, player.hp + player.maxHp * 0.05 * dt); if (b.t <= 0) { BUFFS.splice(i, 1); uiDirty.buffs = true; } } }

// ---------------- combat hooks
function hitE(e, mn, mx, sk, from, o = {}) { if (!e.alive) return 0; const crit = RS() * 100 < ST.crit; const dmg = Math.max(1, Math.floor((mn + RS() * (mx - mn)) * dmgNow() * rankMul(sk) * (o.mul || 1) * (crit ? 1 + ST.critDmg / 100 : 1)));
  hurtEnemy(e, dmg, from, { ...o, col: crit ? '#ffd451' : o.col || '#f4ecd8', big: (o.big || 1) * (crit ? 1.35 : 1) });
  const Pl = player; Pl.hp = Math.min(Pl.maxHp, Pl.hp + ST.lifeHit + (ST.legs.has('leech') ? dmg * 0.03 : 0)); Pl.mana = Math.min(ST.maxMana, Pl.mana + (sk === 'strike' ? ST.manaHit : ST.manaHit * 0.25) + (crit && ST.legs.has('crown') ? 4 : 0));
  return dmg; }
function mitigate(n) { let k = 1 - ST.dr; if (ST.legs.has('bulwark') && player.hp > player.maxHp * 0.5) k *= 0.8; return Math.max(1, Math.round(n * k)); }
function uiRegen(dt) { player.hp = Math.min(player.maxHp, player.hp + ST.regen * dt); player.mana = Math.min(ST.maxMana, player.mana + ST.manaRegen * dt); tickBuffs(dt); PS.time += dt;
  if (potCd > 0) potCd -= dt; }
let potCd = 0;
function drinkPotion() { if (!started || player.st === 'dead' || uiPaused()) return; if (potCd > 0) return; if (PS.potions <= 0) { uiSnd.deny(); feed('No draughts left — the Stone King sells them', '#ff8a6a'); return; }
  if (player.hp >= player.maxHp - 1 && !hasBuff('chill')) { feed('Already at full Life', '#d3ccbd'); return; }
  PS.potions--; potCd = 1.2; player.hp = Math.min(player.maxHp, player.hp + player.maxHp * 0.3); addBuff('regen', 5); const ci = BUFFS.findIndex(b => b.k === 'chill'); if (ci >= 0) BUFFS.splice(ci, 1); uiDirty.buffs = true;
  uiSnd.potion(); burst(player.pos.clone().add(V3(0, 1, 0)), 24, new THREE.Color(2.4, 0.3, 0.2), 1.5, 3, 0.9, -2); ringFX(player.pos, new THREE.Color(1.6, 0.25, 0.15), 0.4, 2.2, 0.5, 0.12); const s = $('#pot'); s.classList.add('press'); setTimeout(() => s.classList.remove('press'), 120); }

// ---------------- xp / level
function gainXP(n) { if (n <= 0) return; PS.xp += Math.round(n); let up = 0; while (PS.xp >= xpNeed(PS.level)) { PS.xp -= xpNeed(PS.level); PS.level++; PS.pts++; up++; } if (up) levelUp(up); uiDirty.hud = true; }
function levelUp(n) { recalc(); player.hp = player.maxHp; player.mana = ST.maxMana; const p = player.pos;
  // candle gold rising off the ground: a thin ring of light, a wave of dust, embers climbing past the hero (a flat bright disc and a flash of 60 washed the whole view out)
  ringFX(p, new THREE.Color(1.3, 0.92, 0.34), 0.3, 4.4, 0.8, 0.025); shock(p, 3.6, 0.7, 0); discFX(p, new THREE.Color(0.42, 0.28, 0.09), 2.2, 0.7);
  burst(p.clone().add(V3(0, 0.3, 0)), 70, new THREE.Color(2.2, 1.5, 0.5), 2.0, 8, 1.5, -3); cinderAt(p.clone().add(V3(0, 0.4, 0)), 46, 2.2, 5, 1.6, 1.1); glowFX(p.clone().add(V3(0, 1.2, 0)), new THREE.Color(0.75, 0.52, 0.2), 3.4, 0.55);
  flash(p.clone().add(V3(0, 2, 0)), 0xffd080, 20, 0.7);
  uiSnd.level(); toast('LEVEL ' + PS.level, PS.pts > 1 ? `${PS.pts} skill points await — press K` : 'A skill point awaits — press K', `+70 LIFE · +4 MANA · +3% DAMAGE`); uiDirty.skills = true; save(); }

// ---------------- quests
const QUESTS = [
  { id: 'q0', n: 'A Voice Among the Graves', d: 'A weathered statue of a king stands west of the ossuary altar, and the fallen give it a wide berth. Something stirs within the stone.', obj: [{ t: 'Speak with the Stone King', k: 'talk', need: 1 }], rw: { xp: 60, gold: 60 } },
  { id: 'q1', n: 'The Fallen Crusade', d: 'The crusade that marched into Ashen Vale never came home. Its templars rise again in rusted mail, and worse things crawl from the graves beside them. Put the fallen back into the earth before they overrun the ossuary.', obj: [{ t: 'Slay the fallen', k: 'kills', need: 40 }], rw: { xp: 320, gold: 160 } },
  { id: 'q2', n: 'Heretics of the Vale', d: 'Hooded apostates drift among the stones, chanting the rite that keeps the dead from rest. Silence them and the curse will weaken.', obj: [{ t: 'Silence apostates', k: 'wraith', need: 8 }], rw: { xp: 420, gold: 220, item: 2 } },
  { id: 'q3', n: 'The Forgotten Knight', d: 'The crusade\'s last commander swore he would not rest until the vale was cleansed. He answers the third tolling of the bell. Hold the vale until he comes, then end him.', obj: [{ t: 'Endure until the third tolling', k: 'wave', need: 3 }, { t: 'Slay the Forgotten Knight', k: 'boss', need: 1 }], rw: { xp: 900, gold: 500, item: 3 } },
  { id: 'q4', n: 'The Endless Vigil', d: 'The bell will not fall silent. The Forgotten Knight returns with every third tolling, stronger each time. Hold the vale for as long as you can stand.', obj: [{ t: 'Endure until the ninth tolling', k: 'wave', need: 9 }], rw: { xp: 2600, gold: 1500, item: 3 }, after: 'q3' }];
function qState(id) { return PS.q[id] || (PS.q[id] = { st: QUESTS.find(q => q.id === id).after ? 'locked' : 'active', p: QUESTS.find(q => q.id === id).obj.map(() => 0) }); }
function questEvent(k, val = 1, set = false) { for (const Q of QUESTS) { const s = qState(Q.id); if (s.st !== 'active') continue; let ch = false;
    Q.obj.forEach((o, i) => { if (o.k !== k || s.p[i] >= o.need) return; const nv = Math.min(o.need, set ? Math.max(s.p[i], val) : s.p[i] + val); if (nv !== s.p[i]) { s.p[i] = nv; ch = true; if (nv >= o.need) feed(`${o.t} — complete`, '#f0cf86'); } });
    if (ch) { uiDirty.quests = true; if (Q.obj.every((o, i) => s.p[i] >= o.need)) completeQuest(Q); } } }
function completeQuest(Q) { const s = qState(Q.id); s.st = 'done'; const rw = Q.rw; PS.gold += rw.gold; uiSnd.quest();
  let itemTxt = ''; if (rw.item) { const it = rollItem(PS.level + Math.max(1, wave), 0, null, rw.item); if (!addToInv(it)) dropItem(player.pos, it); itemTxt = ' · ' + RAR[it.rar].n.toUpperCase() + ' ITEM'; }
  toast('QUEST COMPLETE', Q.n, `+${fmt(rw.xp)} XP · +${fmt(rw.gold)} GOLD${itemTxt}`); gainXP(rw.xp);
  for (const N of QUESTS) if (N.after === Q.id) { qState(N.id).st = 'active'; setTimeout(() => feed('New quest: ' + N.n, '#f0cf86'), 2500); questEvent('wave', Math.max(1, wave), true); }
  uiDirty.quests = true; save(); }

// ---------------- loot on the ground
const LOOT = [];
const beamMat = c => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: c.clone() }, t: { value: 0 } },
  vertexShader: 'varying vec2 vUv; varying float vF; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.); vec3 n = normalize(normalMatrix * normal); vF = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
  fragmentShader: `uniform vec3 c; uniform float t; varying vec2 vUv; varying float vF;
    void main(){ float y = vUv.y; float w = 0.55 + 0.45 * sin(y * 17.0 - t * 2.3 + vUv.x * 18.85) * sin(y * 7.0 - t * 1.1 + vUv.x * 6.28);
      float a = pow(1.0 - y, 2.0) * smoothstep(0.0, 0.05, y) * pow(vF, 1.6) * (0.35 + 0.65 * w);
      vec3 col = mix(c, vec3(1.6, 1.3, 1.0) * length(c) * 0.5, pow(1.0 - y, 6.0) * 0.5);
      gl_FragColor = vec4(col * a * 0.5, 1.0); }` });
const beamGeo = new THREE.CylinderGeometry(0.07, 0.26, 1, 14, 1, true).translate(0, 0.5, 0);
// rare and legendary drops also mark the earth with a slowly turning sigil (drawn once, shared)
let sigilTex = null; const sigil = () => sigilTex || (sigilTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'); x.translate(128, 128); x.strokeStyle = '#fff'; x.lineCap = 'round';
  x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 110, 0, 6.283); x.stroke(); x.lineWidth = 1.5; x.beginPath(); x.arc(0, 0, 96, 0, 6.283); x.stroke();
  for (let i = 0; i < 12; i++) { x.save(); x.rotate(i * Math.PI / 6); x.lineWidth = 2; x.beginPath(); x.moveTo(0, -96); x.lineTo(0, -110); x.stroke(); x.restore(); }
  x.lineWidth = 6; x.beginPath(); x.moveTo(0, -74); x.lineTo(0, 74); x.moveTo(-40, -28); x.lineTo(40, -28); x.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })());
const lootTexCache = {}; const lootTex = url => lootTexCache[url] || (lootTexCache[url] = new THREE.TextureLoader().load(url, t => { t.colorSpace = THREE.SRGBColorSpace; }));
function spawnLoot(pos, o) { const p = pos.clone(); p.y = 0; const a = RS() * 6.28, d = 0.6 + RS() * 1.2; p.x += Math.cos(a) * d; p.z += Math.sin(a) * d; collide(p, 0.3);
  const g = new THREE.Group(); g.position.copy(p); scene.add(g);
  const url = o.kind === 'gold' ? goldIcon() : o.kind === 'potion' ? potionIcon() : itemIcon(o.item);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: lootTex(url), transparent: true, depthWrite: false })); sp.scale.setScalar(o.kind === 'gold' ? 0.55 : 0.62); sp.position.y = 0.32; g.add(sp);
  const rc = o.kind === 'item' ? RAR[o.item.rar].c3 : o.kind === 'gold' ? new THREE.Color(1.6, 1.2, 0.3) : new THREE.Color(1.8, 0.2, 0.15);
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: rc.clone().multiplyScalar(0.35), blending: THREE.AdditiveBlending, depthWrite: false })); gl.scale.set(1.4, 0.7, 1); gl.position.y = 0.05; g.add(gl);
  let beam = null, sig = null; if (o.kind === 'item' && o.item.rar >= 1) { beam = new THREE.Mesh(beamGeo, beamMat(rc)); beam.scale.set(1, o.item.rar === 3 ? 6 : o.item.rar === 2 ? 4 : 2.4, 1); g.add(beam); }
  if (o.kind === 'item' && o.item.rar >= 2) { sig = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: sigil(), color: rc.clone().multiplyScalar(o.item.rar === 3 ? 0.42 : 0.3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    sig.rotation.x = -Math.PI / 2; sig.position.y = 0.03; g.add(sig); }
  const L = { ...o, pos: p, g, sp, beam, sig, t0: now, life: o.kind === 'item' ? 1e9 : 90, lab: null, emT: 0 };
  if (o.kind === 'item' && o.item.rar === 3) { uiSnd.legend(); flash(p.clone().add(V3(0, 1, 0)), 0xff8a30, 40, 0.6); burst(p.clone().add(V3(0, 0.5, 0)), 40, rc, 2, 6, 1.2, -2); }
  LOOT.push(L); return L; }
const dropItem = (pos, it) => spawnLoot(pos, { kind: 'item', item: it });
function removeLoot(L) { scene.remove(L.g); L.g.traverse(m => { if (m.material) m.material.dispose(); }); if (walkTo === L) walkTo = null; if (L.lab) L.lab.remove(); LOOT.splice(LOOT.indexOf(L), 1); }
function addToInv(it) { const i = INV.indexOf(null); if (i < 0) return false; INV[i] = it; uiDirty.inv = true; $('.mb.inv').classList.add('on'); return true; }
function pickLoot(L) { if (L.kind === 'gold') { PS.gold += L.amt; uiSnd.gold(); feed(`<span class="coin"></span>+${fmt(L.amt)} Gold`, '#f0d38b'); }
  else if (L.kind === 'potion') { if (PS.potions >= 9) return false; PS.potions++; uiSnd.pickup(); feed('Healing Draught', '#ff8a6a'); }
  else { if (!addToInv(L.item)) { if (now - (L.fullT || -9) > 3) { L.fullT = now; feed('Your pack is full', '#ff5b4d'); uiSnd.deny(); } return false; } uiSnd.pickup(); feed(L.item.name, RAR[L.item.rar].c); }
  removeLoot(L); uiDirty.hud = true; return true; }
function updateLoot(dt) { for (let i = LOOT.length - 1; i >= 0; i--) { const L = LOOT[i]; const age = now - L.t0; const pop = Math.min(1, age * 4);
    L.sp.position.y = 0.32 + Math.sin(now * 2.2 + L.pos.x) * 0.05 + (1 - pop) * 0.8 * Math.sin(pop * Math.PI); if (L.beam) L.beam.material.uniforms.t.value = now;
    if (L.sig) { L.sig.rotation.z = now * 0.25; if (now > L.emT) { L.emT = now + (L.item.rar === 3 ? 0.12 : 0.3); burst(L.pos.clone().add(V3((RS() - 0.5) * 0.5, 0.15, (RS() - 0.5) * 0.5)), 1, RAR[L.item.rar].c3, 0.25, 0.7, 1.4, -1.6); } }
    if (age > L.life) { removeLoot(L); continue; }
    const dP = L.pos.distanceTo(player.pos); if (L.noAuto && dP > 2.4) L.noAuto = false; if (!L.noAuto && player.st !== 'dead' && started && age > 0.45 && dP < (L.kind === 'item' ? 1.25 : 1.6)) pickLoot(L); }
  if (LOOT.length > 60) { const L = LOOT.find(o => o.kind === 'item' && o.item.rar === 0) || LOOT[0]; removeLoot(L); } }
let walkTo = null;
function walkSteer(mx, mz) { if (Math.hypot(mx, mz) > 0.15 || !walkTo) { walkTo = null; return [mx, mz]; } const d = walkTo.pos.clone().sub(player.pos); d.y = 0; const l = d.length(); if (!LOOT.includes(walkTo) || l < 0.4) { walkTo = null; return [mx, mz]; } return [d.x / l, d.z / l]; }

// ---------------- kill / spawn / wave hooks
const XPK = { templar: 14, ghoul: 22, apostate: 24, knight: 60, boss: 650 };
const ELITE_N = ['Mordrak', 'Ysolde', 'Gaunt Teodric', 'Hesk', 'Old Varrow', 'Brannoch', 'Sister Ilse', 'Corvin'];
const ELITE_T = ['the Unburied', 'Gravebound', 'the Bonewright', 'of the Ninth Bell', 'the Pale', 'Who Was Hanged'];
const ENAME = { templar: 'Fallen Templar', ghoul: 'Grave Ghoul', apostate: 'Hooded Apostate', knight: 'Oathless Paladin', boss: 'The Forgotten Knight' };
function uiOnSpawn(e) { e.uid = itemSeq++; e.disp = ENAME[e.kind];
  if (!e.boss && wave >= 2 && RS() < 0.075) { e.elite = true; e.disp = pick(ELITE_N) + ' ' + pick(ELITE_T); e.hp = e.maxHp = e.maxHp * 2.4; e.spd *= 1.12; e.model.scale.multiplyScalar(1.14); e.rad *= 1.14;
    const au = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(1.2, 0.75, 0.15), blending: THREE.AdditiveBlending, depthWrite: false })); au.scale.set(2.6, 1.0, 1); au.position.y = 0.06; e.root.add(au); e.aura = au; }
  if (e.boss) { const k = Math.max(0, Math.floor((wave - 1) / 3)); e.hp = e.maxHp = e.maxHp * (1 + k * 0.6); $('#bn').textContent = k ? `THE FORGOTTEN KNIGHT · ${['', 'RISEN', 'UNENDING', 'ETERNAL'][Math.min(3, k)]}` : 'THE FORGOTTEN KNIGHT'; } }
function onKill(e) { const w = Math.max(1, wave); gainXP(XPK[e.kind] * (1 + w * 0.15) * (e.elite ? 3 : 1)); PS.kills++; questEvent('kills');
  if (e.kind === 'apostate') { PS.wraiths++; questEvent('wraith'); }
  if (e.boss) { PS.bosses++; questEvent('boss'); }
  if (ST.legs.has('warden')) for (const k of ['s1', 's2', 's3']) player.cds[k] = Math.max(0, player.cds[k] - 0.6);
  const ilvl = PS.level + w, gm = 1 + ST.goldPct / 100;
  const DR = { templar: [0.1, 0.35, 0.05], ghoul: [0.12, 0.3, 0.07], apostate: [0.2, 0.45, 0.08], knight: [0.35, 0.7, 0.12], boss: [1, 1, 1] }[e.kind] || [0.1, 0.3, 0.05];
  if (e.boss) { const first = PS.bosses === 1; for (let i = 0; i < 3; i++) dropItem(e.pos, rollItem(ilvl + 2, 0.25, null, i === 0 && first ? 3 : 2)); spawnLoot(e.pos, { kind: 'gold', amt: Math.round((180 + w * 40) * gm) }); for (let i = 0; i < 2; i++) spawnLoot(e.pos, { kind: 'potion' }); return; }
  if (e.elite) { dropItem(e.pos, rollItem(ilvl + 1, 0.15, null, 1)); dropItem(e.pos, rollItem(ilvl + 1, 0.1, null, 2)); spawnLoot(e.pos, { kind: 'gold', amt: Math.round((40 + w * 12) * gm) }); return; }
  if (RS() < DR[0]) dropItem(e.pos, rollItem(ilvl)); if (RS() < DR[1]) spawnLoot(e.pos, { kind: 'gold', amt: Math.round((4 + RS() * 8 + w * 2.5) * (e.kind === 'knight' ? 2.2 : 1) * gm) }); if (RS() < DR[2]) spawnLoot(e.pos, { kind: 'potion' }); }
function uiOnWave() { PS.bestWave = Math.max(PS.bestWave, wave); questEvent('wave', wave, true); uiSnd.bell(); uiDirty.hud = true; save(); }
let bossPhase = 0;
function bossPhases() { const b = boss; if (!b || !b.alive) { bossPhase = 0; return; } const f = b.hp / b.maxHp;
  if (bossPhase < 1 && f < 0.5) { bossPhase = 1; b.spd *= 1.3; b.enraged = true; sfx.roar(); kick(0.8); banner('HIS OATH BURNS', 1.8); shock(b.pos, 8, 0.9, 0.8); ash(b.pos.clone().add(V3(0, 1.5, 0)), 40); b.mats.forEach(m => m.userData.c0.lerp(new THREE.Color(1, 0.35, 0.25), 0.5)); feed('The Forgotten Knight is enraged — he strikes faster', '#ff8a6a'); }
  if (bossPhase < 2 && f < 0.25) { bossPhase = 2; banner('THE FALLEN ANSWER HIS CALL', 1.8); sfx.roar(); for (let i = 0; i < 4; i++) setTimeoutGame(0.3 * i, () => spawnEnemy(i === 3 ? 'ghoul' : 'templar')); } }

// ---------------- death / revive
let deadT = -1;
function onPlayerDeath() { PS.deaths++; const lost = Math.floor(PS.gold * 0.1); PS.gold -= lost; deadT = 0; banner('', 0.01);
  $('#dtx').innerHTML = `The vale claims another soul.${lost ? ` &nbsp;<span class="coin"></span>${fmt(lost)} gold was lost.` : ''}`;
  setTimeout(() => { if (AUTO) { revive(); return; } openPanel('dead'); }, 2200); }
function revive() { if (player.st !== 'dead') return; closePanel('dead'); const Pl = player; Pl.hp = Pl.maxHp; Pl.mana = ST.maxMana; Pl.set('idle'); Pl.play('Unsheathed Idle', true, 0.3); Pl.iframe = 2; BUFFS.length = 0; uiDirty.buffs = true;
  for (const e of [...enemies]) { puff(e.pos, 6, 1.2); e.remove(); } enemies.length = 0; for (const b of orbs) scene.remove(b.o); orbs.length = 0; boss = null; bossEl.style.display = 'none';
  waveLeft = 0; waveTimer = 2.5; wave = Math.max(0, wave - 1); Pl.pos.set(0, 0, 2); ringFX(Pl.pos, new THREE.Color(2, 1.6, 0.6), 0.3, 3, 0.8, 0.1); burst(Pl.pos.clone().add(V3(0, 1, 0)), 50, new THREE.Color(2.4, 2, 1), 2, 6, 1.2, -2); deadT = -1; save(); }

// ---------------- save / load
function save() { if (AUTO) return; const d = { v: 1, PS, INV, EQ, wave: Math.max(1, wave), seq: itemSeq, t: Date.now() }; return LS.set(SAVE_KEY, JSON.stringify(d)); }
// A save is only offered if it has the shape the loader needs; anything missing or unknown is repaired here, so an old or damaged save never leaves a dead Continue button.
function cleanItem(it) { if (!it || typeof it !== 'object' || !it.base) return null; if (!Array.isArray(it.aff)) it.aff = []; it.aff = it.aff.filter(a => a && AFF[a.k]); if (it.leg && !LEG[it.leg]) delete it.leg; if (!(it.rar >= 0 && RAR[it.rar])) it.rar = 0; return it; }
function readSave() { try { const d = JSON.parse(LS.get(SAVE_KEY) || 'null'); if (!d || d.v !== 1 || !d.PS || typeof d.PS !== 'object' || !(d.PS.level >= 1)) return null;
    d.INV = (Array.isArray(d.INV) ? d.INV : []).slice(0, INV.length).map(cleanItem); if (!d.EQ || typeof d.EQ !== 'object') d.EQ = {}; for (const k in d.EQ) d.EQ[k] = cleanItem(d.EQ[k]); if (!(d.wave >= 1)) d.wave = 1; return d; } catch (e) { return null; } }
function loadSave(d) { Object.assign(PS, JSON.parse(JSON.stringify(d.PS))); PS.skills = Object.assign({ strike: 1, s1: 1, s2: 1, s3: 1 }, d.PS.skills); d.INV.forEach((it, i) => INV[i] = it); for (const s of SLOTS) EQ[s] = d.EQ[s] || null; itemSeq = d.seq || 1000;
  for (const Q of QUESTS) qState(Q.id); wave = Math.max(0, (d.wave || 1) - 1); waveLeft = 0; waveTimer = 2; recalc(); player.hp = player.maxHp; player.mana = ST.maxMana; uiDirty.all = true; }
function newGame() { PS.level = 1; PS.xp = 0; PS.gold = 25; PS.potions = 3; PS.pts = 0; PS.kills = PS.wraiths = PS.bosses = PS.bestWave = PS.deaths = 0; PS.time = 0; PS.talked = false; PS.q = {};
  PS.skills = { strike: 1, s1: 1, s2: 1, s3: 1, trance: 0, exec: 0, font: 0, storm2: 0, oath: 0, iron: 0, quake2: 0, vigil: 0 }; INV.fill(null); for (const s of SLOTS) EQ[s] = null;
  EQ.weapon = makeItem('weapon', 0, 0); EQ.weapon.name = 'Worn Greatsword'; EQ.weapon.v = 0; EQ.weapon.power = 100; EQ.weapon.isNew = false;
  EQ.chest = makeItem('chest', 0, 0); EQ.chest.name = 'Tattered Hauberk'; EQ.chest.v = 0; EQ.chest.isNew = false;
  for (const Q of QUESTS) qState(Q.id); recalc(); player.hp = player.maxHp; player.mana = ST.maxMana; uiDirty.all = true; }
