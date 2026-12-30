/* The ghoul king (12-31, K218). His body is made in tpl.html (tplOf) on the ghoul's bones; here is what he does that no other does: hunger.
   He springs away from the hero, drags a corpse out of the ground and tears at it on all fours. Every mouthful gives him life back. Hurt enough while he eats, he chokes on it and is helpless for two seconds.
   Left alone he finishes, rears up and roars. Three times in a fight, less life each time, so that a weak bow still wins. No marks on the floor: the leap back and the corpse are the warning. ?nofeast: without it */
const FEAST = BXON && KINGON && !Q.has('nofeast'), KGC = [], KG = { away: 5.8, air: 0.78, eat: 1.75, end: 6.35, bite: 0.72, heal: 0.022, choke: 0.035, down: 2.3 };
const _kv = V3(), _kh = V3(); let kgFly = null;
function kingCorpse(p, yaw) { const a = new Actor('ghoul', p.x, p.z, 1), c = a.clip('death_1'); a.root.rotation.y = yaw; a.root.position.y = -0.9; if (c) { a.play('death_1', false, 0, 1, true); a.mx.update(0); a.cur.time = c.duration - 0.02; a.mx.update(0); } for (const m of a.mats) { m.color.multiplyScalar(0.62); }
  const C = { a, t: 0, y: 0, up: 0, sink: -1, jerk: 0, yaw }; KGC.push(C); return C; }
function kingTick(dt) { if (kgFly && !kgFly.alive) { const l = kgFly.lift.position; l.y -= dt * 7; if (l.y <= 0) { l.y = 0; kgFly = null; } }   /* struck dead in the air */
  for (let i = KGC.length - 1; i >= 0; i--) { const C = KGC[i], r = C.a.root; C.t += dt; if (C.up < 1 && C.lift) C.up = Math.min(1, C.up + dt / 0.55); C.jerk *= Math.exp(-dt * 9); if (C.sink >= 0) C.sink += dt; else if (C.t > 14) C.sink = 0;
    r.position.y = -0.9 + 0.9 * sm(0, 1, C.up) + C.jerk * 0.10 - (C.sink > 1.6 ? (C.sink - 1.6) * 0.5 : 0); r.rotation.y = C.yaw + C.jerk * 0.22; r.rotation.z = C.jerk * 0.12; if (C.sink > 3) { C.a.remove(); KGC.splice(i, 1); } } }
function kingClear() { for (const C of KGC) C.a.remove(); KGC.length = 0; }
const kingMouth = e => { if (!e.kgH) e.model.traverse(o => { if (o.isBone && /^Head/.test(o.name)) e.kgH = o; }); return e.kgH ? _kh.setFromMatrixPosition(e.kgH.matrixWorld) : _kh.copy(e.pos).addScaledVector(e.fwd(), 1.4).setY(0.5); };
if (FEAST) { const F = { id: 'feast', of: 'ghoulking', n: 'jump', cd: 24, min: 0, max: 12, dur: KG.end + 1.7, keys: null, when: e => e.hp < e.maxHp * 0.86 && KGC.length < 2 && (e.kgN || 0) < 3,
    act(e, t, dt) { const S = e.bxs, M = e.maxHp;
      // the leap away
      if (t < KG.air) { if (once(e, 'go', t, 0)) { if (e.cur) { e.cur.time = 0.35; e.cur.timeScale = 1.25; } const d = _kv.copy(e.pos).sub(player.pos).setY(0), L = d.length() || 1; d.divideScalar(L); S.f = e.pos.clone(); let best = null, bs = -1; for (const w of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) { const q = e.pos.clone().addScaledVector(d.clone().applyAxisAngle(UPV, w), Math.max(0.4, KG.away - L)), r = Math.hypot(q.x, q.z); if (r > ARENA - 3) q.multiplyScalar((ARENA - 3) / r); collide(q, e.rad); const s = Math.min(KG.away, q.distanceTo(player.pos)) - Math.abs(w) * 0.35; if (s > bs) { bs = s; best = q; } } S.to = best; kgFly = e; sfx.groan(); puff(e.pos, 5, 1.6, 0.8); sfx.whoosh(0.8); }
        const k = sm(0.06, KG.air, t); e.pos.lerpVectors(S.f, S.to, k); e.lift.position.y = Math.sin(k * Math.PI) * 1.25; e.faceTo(player.pos, dt, 6); return; }
      if (once(e, 'land', t, KG.air)) { e.lift.position.y = 0; kgFly = null; e.pos.copy(S.to); dustWave(e.pos, 1.6, 10, 0.12); puff(e.pos, 6, 1.8); kick(0.3); snd('thud', 0.8, 0.7, 0.05); e.play('state_to_crawl', false, 0.12, 1.45, true); S.last = e.hp; S.dm = 0; tipOnce('kgfeast', '군주가 시체를 뜯어 체력을 채웁니다 — 때려서 멈추세요', '#d8c49a'); }
      if (S.dm !== undefined) { if (e.hp < S.last) S.dm += S.last - e.hp; S.last = e.hp; }
      // the corpse comes up out of the earth between his hands
      if (t < KG.eat) { e.faceTo(player.pos, dt, t < KG.air + 0.25 ? 4 : 0); if (once(e, 'dig', t, KG.air + 0.28)) { const s = e.sc0 || 1.7, p = _kv.copy(e.pos).addScaledVector(e.fwd(), 1.02 * s).setY(0).clone(); S.c = kingCorpse(p, e.root.rotation.y + 1.45); S.c.lift = 1; debris(p.clone().setY(0.1), 16, 1.0); dustWave(p, 1.3, 10, 0.12); puff(p, 5, 1.4, 0.7); gSnd('gEarth', 0.55, 1.3); kick(0.25); } return; }
      if (once(e, 'eat', t, KG.eat)) { e.play('eating', true, 0.18, 1.5); S.n = 0; e.kgN = (e.kgN || 0) + 1; }
      // he eats: each mouthful is life
      if (S.ch === undefined && t < KG.end) { if (S.dm > M * KG.choke) { S.ch = t; if (S.c) { S.c.jerk = 1.6; S.c.sink = 0; } const h = kingMouth(e).clone(); burst(h, 26, new THREE.Color(0.5, 0.03, 0.02), 3.2, 3, 0.7, 7); bloodDecal(h.clone().setY(0), 1.5); sfx.flesh?.(); snd('hurt', 0.8, 0.55, 0.04); sfx.groan(); kick(0.45, 0.05); e.play('hit_1', false, 0.06, 0.55, true); dmgNum(e.pos, '끊김', '#d8c49a', 0.95); return; }
        if (t > KG.eat + 0.35 + S.n * KG.bite) { S.n++; const h = kingMouth(e).clone(); h.y = Math.max(0.25, h.y - 0.15); burst(h, 9, new THREE.Color(0.45, 0.03, 0.02), 1.8, 2.2, 0.55, 6); if (S.n % 2) bloodDecal(h.clone().setY(0).add(V3((RS() - .5) * .8, 0, (RS() - .5) * .8)), 0.9); sfx.flesh?.(); if (S.n % 3 === 0) snd('crack', 0.35, 1.5, 0.08); if (S.c) S.c.jerk = 1; const g = Math.min(M - e.hp, M * KG.heal * (1.25 - 0.25 * e.kgN)); if (g > 0) { e.hp += g; S.last = e.hp; dmgNum(e.pos, '+' + Math.round(g), '#8fbf7a', 0.8); } } return; }
      // choked: down on his hands, open; then up again
      if (S.ch !== undefined) { const u = t - S.ch; if (u > 0.9 && !S.u) { S.u = 1; e.play('crawl_to_state', false, 0.2, 0.95, true); } if (u > KG.down) e.stT = this.dur; return; }
      // left alone: he rears up, sated
      if (once(e, 'done', t, KG.end)) { if (S.c) S.c.sink = 0; e.play('crawl_to_state', false, 0.15, 1.7, true); } if (once(e, 'roar', t, KG.end + 0.75)) { e.play('roar', false, 0.12, 1.6, true); sfx.roar(); kick(0.35); } if (t > KG.end + 0.7) e.faceTo(player.pos, dt, 5); },
    stop(e) { e.lift.position.y = 0; const c = e.bxs && e.bxs.c; if (c && c.sink < 0) c.sink = 0; } };
  BXM.ghoulking.push(F); BXTIP.ghoulking = '군주가 땅을 할큅니다 — 옆으로 구르세요'; }
