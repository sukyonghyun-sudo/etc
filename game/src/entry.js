// 12-26 (K112): a big boss's entrance. It rose out of the ground and then only stood there, the lesser foes stood between it and the lens, and the numbers of the fight going on hung in front of it as large as heads.
// Now each one makes a move of its own (its own clips), with its sound, its dust and the shake at the very moment of the blow; the foes step out of the lens's way; the numbers wait. ?entryold: as before
// at: when the blow lands, seconds of real time after it has begun. keys: [real time, time in the clip]
const ENTRY_ON = !Q.has('entryold'), _eC = new THREE.Vector3(), _eP = new THREE.Vector3();
const ENTRY = {
  fknight: { n: 'Attack2', at: 1.15, keys: [[0, 0], [0.85, 0.95], [1.15, 1.26], [1.75, 1.3], [2.5, 1.95]], hit(e) { const p = slamAt(e, 2.0, 1.3); flameAt(p.clone().setY(0.2), 10, 0.9, 2.6, 0.9); heatAdd(p.clone().setY(0.8), 2, 0.5); sfx.roar(); } },
  gwarden: { n: 'Attack', at: 1.1, keys: [[0, 0], [0.8, 0.85], [1.1, 1.24], [1.7, 1.3], [2.5, 2.05]], pre() { sfx.groan(); }, hit(e) { slamAt(e, 1.5, 1.2); sfx.clang(); } },
  gchoir: { n: 'Scream', at: 1.2, keys: [[0, 0], [0.45, 0.3], [0.95, 0.34], [1.2, 0.85], [1.55, 1.0], [1.8, 1.2]], pre() { snd('groan', 0.7, 0.8, 0.5); }, hit(e) { snd('groan', 1.1, 0.9, 0.45); snd('roar', 1, 0.75, 0.4); kick(0.5); for (let i = 0; i < 3; i++) choirShell(e.pos.clone().addScaledVector(e.fwd(), 0.4).setY(2.0), 3.4 + i, 0.6, i * 0.12); dustWave(e.pos.clone(), 2, 12, 0.12); } },
  gcrow: { n: 'Call', at: 1.2, keys: [[0, 0], [1.2, 1.24], [2.0, 1.7], [2.6, 2.6]], pre() { caw(0.5, 0.95); }, hit(e) { caw(0.7, 0.85); wings(0.7, 0.85); kick(0.35); feathers(_eP.set(e.pos.x, 2.4, e.pos.z), HQ ? 26 : 14, 4); dustWave(e.pos.clone(), 1.6, 8, 0.1); } },
  gwax: { n: 'Fling', at: 0.95, keys: [[0, 0], [0.7, 0.4], [0.95, 0.76], [1.9, 0.86], [2.05, 0.88]], pre() { sfx.toll(88, 0.3, 4, 0.6); }, hit(e) { snd('groan', 0.9, 0.6, 0.5); kick(0.4); if (e.wx) e.wx.p.forEach((q, i) => { if (e.wx.on[i] > 0.5) flameAt(q, 2, 0.5, 1.5, 0.06, 0.95); }); flameAt(e.pos.clone().setY(0.2), 10, 0.9, 1.6, 1.3); heatAdd(e.pos.clone().setY(1.6), 2.2, 0.5); } },
  gbell: { n: 'Ring', at: 1.1, keys: [[0, 0], [1.1, 1.4], [2.0, 2.2], [2.6, 3.0]], hit(e) { sfx.toll(72, 0.5, 5, 0.75); sfx.stomp(); kick(0.55, 0.02); choirShell(e.pos.clone().setY(2.4), 4.2, 0.6); dustWave(e.pos.clone(), 2, 12, 0.13); } },
  gflag: { n: 'Whip', at: 0.96, keys: [[0, 0], [0.96, 0.9], [1.6, 1.5], [2.5, 2.4]], hit(e) { blood(e.pos.clone().addScaledVector(e.fwd(), -0.25).setY(2.0), 26, e.fwd().negate(), 3.4); sfx.flesh?.(); sfx.thud(); sfx.roar(); kick(0.45); } },
  gbloat: { n: 'Swell', at: 1.3, keys: [[0, 0], [1.3, 1.9], [1.65, 0.6], [2.5, 0]], pre() { sfx.groan(); }, hit(e) { sfx.flesh?.(); sfx.roar(); kick(0.5); dustWave(e.pos.clone(), 2, 12, 0.13); puff(e.pos, 8, 2, 1); } } };
const entryOf = e => ENTRY_ON ? ENTRY[e.boss ? 'fknight' : e.mbId] : null;
// called while it rises (updateEnemy, 'spawn'). returns true when the entrance has taken over
const ENTRY_T0 = 1.15;
function entryTick(e, dt) { const S = entryOf(e); if (!S || cineE !== e && e.enT === undefined) return false; if (e.enT === undefined) e.enT = -ENTRY_T0; const a = e.enT; e.enT += cineT > 0 ? dt / 0.6 : dt; const t = e.enT, D = S.keys[S.keys.length - 1][0];
  e.lift.position.y = -2.2 * (1 - sm(0, 1, (t + ENTRY_T0) / 1.2)); if (t < 0.05 && RS() < 0.5) puff(e.pos, 1, 1.2, 0.8);
  if (a < 0 && t >= 0) { e.play(S.n, false, 0.25, 1); if (S.pre) S.pre(e); } if (t >= 0 && t < D) { bxPose(e, S, t); if (a < S.at && t >= S.at) { S.hit(e); zoomKick = Math.max(zoomKick, 0.6); chroma = Math.max(chroma, 0.6); } } else if (a < D && t >= D) e.play(e.T.idle, true, 0.4, e.T.idleSp || 1, true); return true; }
// the others step aside: whoever stands between the lens and the boss is walked out of the way while the camera is still travelling
function entryRoom(dt) { if (!ENTRY_ON || !cineE || cineT <= 0) return; const B = cineE; cineCam(B, cineYaw, 1, _eC); const vx = B.pos.x - _eC.x, vz = B.pos.z - _eC.z, L = Math.hypot(vx, vz) || 1, ux = vx / L, uz = vz / L, cap = 5.5 * dt / 0.6;
  for (const e of enemies) { if (e === B || e.st === 'hang' || e.T.hang) continue; const rx = e.pos.x - _eC.x, rz = e.pos.z - _eC.z, al = rx * ux + rz * uz; if (al < -1 || al > L + 1.2) continue; const la = rx * uz - rz * ux, w = 1.3 + 1.7 * clamp(al / L, 0, 1) + (e.rad || 0.45); if (Math.abs(la) >= w) continue;
    if (e.enB !== B) { e.enB = B; e.enSd = la < 0 ? -1 : 1; e.enTn = 0; } const g = Math.min(cap, w - la * e.enSd), x0 = e.pos.x, z0 = e.pos.z; e.pos.x += uz * e.enSd * g; e.pos.z -= ux * e.enSd * g; collide(e.pos, 0.45);
    if (e.enTn < 2 && ((e.pos.x - x0) * uz - (e.pos.z - z0) * ux) * e.enSd < g * 0.25) { e.enSd *= -1; e.enTn++; } } }   // a stone in his way: he goes round the other side
