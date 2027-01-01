
// 12-29 (K188): every named foe was the same: more life, a little faster, one of six epithets drawn blind beside one of eight names, so the same name stood on the field twice and meant nothing. Now the epithet says what he can do,
// his body shows it, no two alike stand on the field at once and a name does not come back until all have been used. ?elitetraitold: as before. ?elt=ember (stone, blood, grave, pale, rime): every lesser foe is one of these
const ELTON = !Q.has('elitetraitold'); let ELTQ = Q.get('elt');
const ELTR = {
  ember: { t: '꺼지지 않는', c: '#ee9a5c', no: ['bloat'] },                                    // burns inside; bursts a moment after he falls
  stone: { t: '돌이 된', c: '#c3bcae', no: ['bloat', 'apostate', 'hanged'], hp: 0.85 },          // a crust of stone turns blows until it is broken off him
  blood: { t: '피에 굶주린', c: '#dc7464', no: ['bloat', 'apostate', 'choir', 'bellringer'] },   // drinks what he draws
  grave: { t: '무덤을 부르는', c: '#c2b48c', no: [] },                                           // calls the dead out of the ground, twice
  pale: { t: '창백한', c: '#d9dce0', no: ['bloat', 'choir', 'digger', 'hanged', 'warden', 'bellringer'] },   // gone, and there behind you
  rime: { t: '얼어 죽은', c: '#a6c0d2', no: ['bloat', 'apostate', 'choir', 'bellringer'] } };     // his blows leave the cold in the legs
const ELNAMES = ['모드락', '이졸데', '수척한 테오드릭', '헤스크', '늙은 바로우', '브래녹', '일제 수녀', '코빈', '오스릭', '마르타', '눈먼 고드윈', '에델', '세실 수사', '라우렌', '절름발이 욘', '하르트', '베아트릭스', '군터'];
const ELNO = { ember: 1, stone: 2, blood: 3, grave: 4, pale: 5, rime: 6 }, elBag = []; let elMute = false, elLast = '';
const elPickK = e => { if (ELTR[ELTQ]) return ELTQ; const on = new Set(enemies.filter(o => o !== e && o.alive && o.elk).map(o => o.elk)); const ok = Object.keys(ELTR).filter(k => !ELTR[k].no.includes(e.kind)), fr = ok.filter(k => !on.has(k) && k !== elLast); const L = fr.length ? fr : ok; return L[Math.floor(Math.random() * L.length)]; };
const elName = () => { if (!elBag.length) { elBag.push(...ELNAMES); for (let i = elBag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)), a = elBag[i]; elBag[i] = elBag[j]; elBag[j] = a; } } return elBag.pop(); };
function elBegin(e) { if (!ELTON) return; const k = elLast = elPickK(e), T = ELTR[k]; e.elk = k; e.elc = T.c; e.disp = T.t + ' ' + elName(); if (T.hp) e.hp = e.maxHp *= T.hp;
  e.elU = new THREE.Vector4(ELNO[k], 1, Math.random() * 50, 1); for (const m of e.mats) if (m.setElite) m.setElite(e.elU);
  if (k === 'stone') { e.shell = 1; e.spd *= 0.85; } if (k === 'grave') e.elN = 0; if (k === 'pale') e.elB = 2 + Math.random() * 2; }
const _elA = new THREE.Vector3(), _elB = new THREE.Vector3(), elChest = (e, v) => v.set(e.pos.x, (e.hgt || 2) * 0.6, e.pos.z);
// a blow lands on him: what is left of it
function elTake(e, dmg, force, wk) { if (!e.shell) return dmg; const hard = force >= 2 || wk === 'mace' || wk === 'flail';
  tipOnce('elstone', '돌이 된 자는 껍데기가 피해를 막습니다. 강하게 쳐서 깨세요', '#c3bcae'); e.shk = (e.shk || 0) + (hard ? 0.24 : 0.05); dmg = Math.max(1, Math.round(dmg * 0.45));
  if (e.shk >= 1 || e.hp - dmg < e.maxHp * 0.6) elCrack(e); else { const p = elChest(e, _elA); if (Math.random() < 0.7) snd('thud', 0.35, 1.5, 0.08); debris(p, hard ? 7 : 3, 0.6); e.elU.y = 1 - 0.3 * Math.min(1, e.shk); }
  return dmg; }
function elCrack(e) { e.shell = 0; e.shOff = 0; e.elStun = 1; e.spd *= 1.35; const p = elChest(e, _elA).clone(); sfx.crack(); sfx.boom(); debris(p, HQ ? 46 : 26, 1.15); debris(p.clone().setY(0.4), HQ ? 16 : 9, 0.7); shards(p, null, 16); smoke(p, 9, { col: [0.3, 0.29, 0.27], alpha: 0.5, rise: 0.4, size: 0.6, grow: 2.8, life: 1.3, y: 0, spread: 1.5 }); dustWave(e.pos, 1.9, 12, 0.14); kick(0.45, 0.05); }
// he has hurt the hero
function elBite(e) { if (e.elk === 'blood') { e.sip = 0.55; e.sipH = Math.min(e.maxHp - e.hp, e.maxHp * 0.12); sfx.flesh?.(); tipOnce('elblood', '피에 굶주린 자는 맞힐 때마다 상처를 회복합니다', '#dc7464'); }
  else if (e.elk === 'rime') { addBuff('rime', 2.5); smoke(player.pos, 7, { col: [0.42, 0.5, 0.58], alpha: 0.34, rise: 0.25, size: 0.5, grow: 2.4, life: 1.2, y: 0.5, spread: 0.7 }); burst(elChest(player, _elA), 14, new THREE.Color(0.5, 0.72, 0.95), 2.4, 1.6, 0.6, 6); tipOnce('elrime', '얼어 죽은 자에게 맞으면 발이 느려집니다', '#a6c0d2'); } }
function elRaise(e) { e.elN++; tipOnce('elgrave', '무덤을 부르는 자가 망자를 일으킵니다. 먼저 쓰러뜨리세요', '#c2b48c'); sfx.groan(); sfx.boom(); kick(0.3); elMute = true;
  if (enemies.filter(o => o.alive && o.raisedBy === e).length < 3 && here('ghoul')) for (let i = 0; i < 2; i++) { const g = spawnEnemy('ghoul'), a = e.root.rotation.y + (i ? 1.35 : -1.35) + (Math.random() - 0.5) * 0.5; g.pos.set(e.pos.x + Math.sin(a) * 2, 0, e.pos.z + Math.cos(a) * 2); collide(g.pos, g.rad); g.minion = true; g.raisedBy = e; g.root.rotation.y = Math.atan2(player.pos.x - g.pos.x, player.pos.z - g.pos.z); debris(g.pos, 9, 0.8); dustWave(g.pos, 1.2, 7, 0.1); }
  elMute = false; e.elU.w = 3; }
// the pale one: drawn thin into a wisp where he stands, let out of it behind the hero. Out of reach for that half second, and slow to strike after it
const ELB_O = 0.2, ELB_I = 0.3, elMist = p => smoke(p, 5, { col: [0.36, 0.38, 0.42], alpha: 0.42, rise: 0.5, size: 0.5, grow: 2.4, life: 0.9, y: 0.7, spread: 0.6 });
function elStep(e) { const a = Math.atan2(player.pos.x - e.pos.x, player.pos.z - e.pos.z) + (Math.random() - 0.5) * 1.1, p = V3(player.pos.x + Math.sin(a) * 2.5, 0, player.pos.z + Math.cos(a) * 2.5); if (Math.hypot(p.x, p.z) > ARENA - 1) return false; collide(p, e.rad); if (p.distanceTo(player.pos) < 1.7) return false;
  if (PALB && e.abU) palSmoke(e.pos, 4, { spread: 1.3 }); else elMist(e.pos); sfx.cast(); e.blk = { t: 0, p, y: e.lift.position.y, el: 1 }; if (PALB && e.abU) palGo(e); e.under = true; e.cd = Math.max(e.cd, 1.15); tipOnce('elpale', '창백한 자는 사라졌다가 등 뒤에서 나타납니다', '#d9dce0'); return true; }
function elBlink(e, dt) { const b = e.blk, a = b.t; b.t += dt; const out = b.t < ELB_O, k = out ? 1 - sm(0, ELB_O, b.t) : sm(ELB_O, ELB_O + ELB_I, b.t); e.vel.set(0, 0, 0);
  if (a < ELB_O && !out) { e.pos.copy(b.p); e.root.rotation.y = Math.atan2(player.pos.x - b.p.x, player.pos.z - b.p.z); e.under = false; if (b.pal) palSmoke(b.p, 4, { spread: 1.3 }); else elMist(b.p); snd('whoosh', 0.4, 0.8, 0.12); }
  if (b.pal) { palTick(e, a, b.t); if (b.t >= ELB_O + ELB_I) { blinkEnd(e); return false; } return true; }
  const w = Math.max(0.03, k); e.lift.scale.set(w, 1 + 0.35 * (1 - w), w); if (Math.random() < dt * 40) smoke(e.pos, 1, { col: [0.36, 0.38, 0.42], alpha: 0.3, rise: 0.8, size: 0.35, grow: 2, life: 0.7, y: 0.3 + Math.random() * 1.4, spread: 0.3 });
  if (b.t >= ELB_O + ELB_I) { e.blk = null; e.under = false; e.lift.scale.set(1, 1, 1); return false; } return true; }
// the fire in him gets out
const EL_POP = 1.05;
function elPop(e) { e.elPopd = 1; const p = e.pos.clone().setY(0.05), R = 2.7, T = e.T; if (e.rig) { p.setFromMatrixPosition(e.rig.chest.matrixWorld); p.y = 0.05; } fireBlast(p, 0.62, 0.7); sfx.boom(); sfx.fire(); kick(0.5, 0.05); punch = Math.max(punch, 0.4); debris(p, 8); e.elU.w = 0.5;
  const dh = player.pos.distanceTo(p); if (dh < R && player.st !== 'dead') hurtPlayer(Math.floor((T.dmg[0] + RS() * (T.dmg[1] - T.dmg[0])) * e.dmgK * 1.3 * (1 - 0.45 * dh / R)), p);
  for (const o of [...enemies]) if (o !== e && o.alive && !o.boss && o.pos.distanceTo(p) < R) hurtEnemy(o, Math.floor(o.maxHp * 0.2), p, { kb: 5, fx: 'none', force: 1.6, col: '#ee9a5c' }); }
// every frame, living or dead (h0: the hero's life before this foe's own turn)
function elTick(e, dt, h0) { if (!e.elk || dt <= 0) return; const U = e.elU, k = e.elk; U.z += dt; if (e.alive && player.hp < h0 && player.st !== 'dead') elBite(e);
  if (!e.alive) { const t = e.deadT || 0; if (k === 'ember' && !e.elPopd) { const f = Math.min(1, t / EL_POP); U.w = 1 + 5 * f * f * (0.75 + 0.25 * Math.sin(t * (18 + 26 * f))); if (!e.elHiss) { e.elHiss = 1; sfx.fire(); tipOnce('elember', '꺼지지 않는 자는 쓰러진 뒤 터집니다. 물러서세요', '#ee9a5c'); } if (Math.random() < dt * 40 * f) { const p = e.rig ? _elA.setFromMatrixPosition(e.rig.chest.matrixWorld) : elChest(e, _elA); cinderAt(p, 2, 1.2, 2, 0.9, 0.5); if (Math.random() < 0.25) flash(p, 0xff6a30, 3 + 5 * f, 0.16); } if (t >= EL_POP) elPop(e); }
    else { U.w += ((k === 'ember' ? 0.12 : 0) - U.w) * Math.min(1, dt * 1.4); if (k === 'stone' && e.shell) { e.shell = 0; e.shOff = 0; } } if (e.shOff >= 0) { e.shOff += dt; U.y = Math.max(0, Math.min(U.y, 1 - e.shOff / 0.3)); } return; }
  U.w += (1 - U.w) * Math.min(1, dt * 2.2);
  if (e.shOff >= 0) { e.shOff += dt; U.y = Math.max(0, Math.min(U.y, 0.72 * (1 - e.shOff / 0.28))); }
  if (e.elStun) { e.elStun = 0; if (e.st !== 'down' && e.st !== 'spawn' && !e.under) { e.set('hit'); e.hitDur = 1.1; e.play(e.T.idle, true, 0.08, 0.4); e.leanT.set(-0.25, 0, 0); } }
  if (e.sip > 0) { e.sip -= dt; e.hp = Math.min(e.maxHp, e.hp + e.sipH * dt / 0.55); U.w = 3; const f = 1 - Math.max(0, e.sip) / 0.55; elChest(player, _elA); elChest(e, _elB); for (let i = 0; i < 5; i++) { const u = clamp(f * 1.25 - i * 0.05, 0, 1); burst(V3(_elA.x + (_elB.x - _elA.x) * u, _elA.y + (_elB.y - _elA.y) * u + Math.sin(u * 3.14) * 0.45, _elA.z + (_elB.z - _elA.z) * u), HQ ? 3 : 2, new THREE.Color(1.9, 0.10, 0.05), 0.3, 0.25, 0.34, 1.5); } }
  if (k === 'grave' && e.elN < 2 && e.st === 'chase' && e.hp < e.maxHp * (e.elN ? 0.35 : 0.72)) elRaise(e);
  if (k === 'pale' && !e.under && !e.blk && e.st === 'chase' && player.st !== 'dead') { const d = e.pos.distanceTo(player.pos); if (d < 9 && (e.elB -= dt) <= 0) e.elB = elStep(e) ? 4.5 + Math.random() * 2.5 : 0.6; } }
// what comes off his body, a little at a time
function elShed(e) { const a = Math.random() * 6.283, r = e.rad * (0.5 + Math.random() * 0.6), y = 0.3 + Math.random() * (e.hgt || 1.8) * 0.75, x = e.pos.x + Math.cos(a) * r, z = e.pos.z + Math.sin(a) * r;
  switch (e.elk) {
    case 'ember': if (DOTS) emit(cinders, x, y, z, 0, 0.9 + Math.random() * 1.1, 0, 0.9 + Math.random() * 0.8, 0.1 + Math.random() * 0.07, 0.03, 1, 0.5, 0.6); break;
    case 'stone': if (e.shell && Math.random() < 0.3) debris(V3(x, y, z), 1, 0.12); break;
    case 'blood': if (Math.random() < 0.55) burst(V3(x, y, z), 1, new THREE.Color(0.5, 0.02, 0.012), 0.15, 0.05, 0.7, 7); break;
    case 'grave': if (Math.random() < 0.45) smokeDir(x, y * 0.5, z, 0, -0.15, 0, 0.22, 2.2, 1.1, 0.13, 0.3); if (Math.random() < 0.3) debris(V3(x, y * 0.6, z), 1, 0.1); break;
    case 'pale': if (Math.random() < 0.6) smoke(e.pos, 1, { col: [0.3, 0.32, 0.36], alpha: 0.2, rise: 0.45, size: 0.3, grow: 2.2, life: 1.1, y: y * 0.8, spread: 0.25 }); break;
    case 'rime': if (Math.random() < 0.5) smoke(e.pos, 1, { col: [0.36, 0.44, 0.52], alpha: 0.24, rise: -0.05, size: 0.34, grow: 2.4, life: 1.3, y: 0.25 + Math.random() * 0.5, spread: 0.45 }); if (Math.random() < 0.3) burst(V3(x, y, z), 1, new THREE.Color(0.35, 0.5, 0.65), 0.1, 0.1, 0.9, 1.2); break; } }
