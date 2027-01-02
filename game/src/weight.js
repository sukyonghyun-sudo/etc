/* The weight of the skills (12-26 15:56, user DM: "the skills still lack a powerful heaviness"; the third time). Measured (_qa/k111): (1) what a skill does to the ground was heard almost only below 90 Hz (boom, stomp, crack: 2 % of
   their energy above 200 Hz), which a phone, a laptop or a small speaker does not play at all: on those a skill was QUIETER than an ordinary strike. (2) The view went in less for a skill (36 -> 34.9 degrees) than for the third strike
   (34.1), and the last cut of the whirl moved the camera by nothing. (3) Judgement held the world still while nothing had burst yet; the fire came after. (4) When the pause was over everything ran at full speed again in one frame.
   Now a skill's blow is one thing, weigh(): the light goes down while he winds up, the blow and its fire land together, the pause is longer and lets go slowly, the camera drops and heaves back, loose grit jumps off the floor as the
   shock runs out, nearby foes are shaken, the music ducks, and the sound has a body that a small speaker plays. The time the pause takes is given back to him in the recovery. Damage and reach are as they were. ?wtold: as before */
const WT = SLAM && !Q.has('wtold'), WTS = { slow: 0, len: 1, owe: 0, ht: 9, hk: 0, dim: 0, want: 0, fl: 0, cam: 0 }, WTK = { gs: 1.05, mace: 1.12, flail: 1.14, axe: 1.06, spear: 1.0, scythe: 0.97, dual: 0.9, bow: 0.7, xbow: 0.95 };
// the share of real time the world runs at after the pause: from a fifth back to all of it
function wtRate(dR) { if (WTS.slow <= 0) return 1; WTS.slow -= dR; const u = 1 - Math.max(0, WTS.slow) / WTS.len; return 0.2 + 0.8 * u * u; }
// what the pause took is given back while he straightens up
function wtOwe(Pl, dt) { if (!WT || !(WTS.owe > 0) || hitstop > 0 || WTS.slow > 0) return; const x = Math.min(WTS.owe, dt * 0.55); WTS.owe -= x; Pl.stT += x; }
// loose grit thrown up as the shock passes under it, further out later and lower
function gritWave(p, R, k) { const n = HQ ? 6 : 4; for (let j = 0; j < n; j++) { const r0 = 1.2 + (R - 1.2) * j / n; setTimeoutGame(0.012 + r0 * 0.02, () => { drkEmit(HQ ? 13 : 7, s => { const a = Math.random() * 6.283, r = r0 + Math.random() * R / n, f = 1 - 0.65 * r / R; s.life = 0.5 + Math.random() * 0.35; s.p.set(p.x + Math.cos(a) * r, 0.03, p.z + Math.sin(a) * r); s.v.set(Math.cos(a) * 0.6, (2.0 + Math.random() * 2.4) * f * k, Math.sin(a) * 0.6); s.g = 9.8; s.drag = 0.2; s.hd = 0; const c = 0.05 + Math.random() * 0.06; s.c.setRGB(c, c * 0.94, c * 0.88); s.a = 0.95; s.sz = 0.035 + Math.random() * 0.05; });
    for (let i = 0; i < (HQ ? 5 : 3); i++) { const a = Math.random() * 6.283, r = r0 + Math.random() * 0.8; smokeDir(p.x + Math.cos(a) * r, 0.08, p.z + Math.sin(a) * r, Math.cos(a) * 1.6, 0.35 + Math.random() * 0.4, Math.sin(a) * 1.6, 0.2 + Math.random() * 0.2, 2.6, 0.45 + Math.random() * 0.4, 0.2, 0.24 * (1 - 0.6 * r0 / R)); } }); } }
// the body of the blow for small speakers: a maul on old paving (long) or a fist in a padded body (short). v: how loud, f: how deep, d: how long
function knock(v, f = 170, d = 0.3) { return d >= 0.2 ? snd('slam', v * 1.2, clamp(f / 185, 0.8, 1.15), 0.15, undefined, 0, 0) : snd('blow', v * 1.35, clamp(f / 210, 0.85, 1.15), 0.06, undefined, 0, 0); }   // (K152) taken sounds, no longer an oscillator
function wtDuck(k) { if (!AC || !AC._dk) return; const g = AC._dk.gain, t = AC.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(1 - 0.68 * Math.min(1, k), t, 0.012); g.setTargetAtTime(1, t + 0.4, 0.4); }
// the sound of the blow itself, in the frame the blade goes in
function weighSnd(k) { if (!WT) return; snd('quake', 1.5 * Math.min(1.15, k), 1.04 - 0.1 * (k - 1), 0.25); knock(Math.min(1.35, 1.15 * k), 185, 0.32 + 0.08 * k); wtDuck(k); }
// k: 1 = Judgement, 1.25 = the Leap, 0.7 = the last cut of the whirl. stop: how long the world stands still, after: seconds from now
function weigh(p, k, stop, after) { if (!WT) return; k *= WTK[WPN.kind] || 1; const sh = SETTINGS.shake, len = 0.2 + 0.1 * (k - 0.7);
  setTimeoutGame(after, () => { hitstop = Math.max(hitstop, stop); WTS.len = WTS.slow = len; const x = stop * 0.95 + len * 0.45; if (player.st === 'atk') player.owe = (player.owe || 0) + x; else WTS.owe = x; });
  WTS.ht = 0; WTS.hk = k * sh; WTS.want = WTS.dim = 0; WTS.fl = k; fovKick = Math.max(fovKick, 1.75 * k * sh); shake = Math.max(shake, Math.min(1.35, 1.15 * k) * sh); zoomKick = Math.max(zoomKick, 1.4 * k); punch = Math.max(punch, 0.9 * k); camRollV += (Math.random() < 0.5 ? -1 : 1) * 0.55 * k * sh;
  gritWave(p, 5 + 2.5 * k, k); for (const e of nearestEnemies(p, 9)) { const d = e.pos.distanceTo(p); setTimeoutGame(0.012 + d * 0.02, () => { if (e.alive && now - (e.hitT ?? -9) > 0.3) hop(e, 0.16 * k * (1 - d / 11)); }); } buzz(40); }
/* The heavy strike that ends in the floor (user DM 16:10, 16:11: "the greatsword's third strike lacks the dull, massive feel of hitting the floor"). Measured (_qa/k111/a3.js): with a foe before him the blade stopped in the BODY for 11 frames
   and the floor broke only after that, 0.18 s after the blow, without a pause of its own: one blow had become two weak ones (into thin air the two fell together). Now the blade goes through the body and stops in the floor. */
const wtSlam = a => WT && !!(a.flow && a.flow.gnd) && a.heavy;
function weighStrike(p, f, hits) { const Pl = player, k = hits ? 0.72 : 0.55; Pl.hold = Math.max(0, Math.max(Pl.hold || 0, Pl.slHold || 0) - (hits ? 0.16 : 0.04)); Pl.slHold = 0; snd('quake', hits ? 0.78 : 0.62, 1.14, 0.18); knock(hits ? 0.95 : 0.75, 200, 0.3); wtDuck(k * 0.8); weigh(p, k, hits ? 0.075 : 0.04, 0.034); fovKick = Math.max(fovKick, 1.45 * SETTINGS.shake);
  const th = Math.atan2(f.x, f.z); for (let i = 0; i < 7; i++) { const sd = (i - 3) / 3, a = th + sd * 1.9, r = 0.45 + Math.random() * 0.45; slab(p.x + Math.sin(a) * r, p.z + Math.cos(a) * r, a, 0.42 + Math.random() * 0.22, 0.9, r * 0.012, 0.6); } dustBlast(p, 5.5, HQ ? 16 : 9, 0.25, 0.42); rubble(p, HQ ? 8 : 4, 1.0); }
// the wind-up: the light goes down, all of it back in the frame of the blow
function wtWind(on) { WTS.want = WT && on ? 1 : 0; }
// real time: the camera's heave (drops with the blow, rises, settles), the light
function wtTick(dt) { if (!WT) return; eyeTick(dt); rageTick(dt); WTS.ht += dt; if (player.st !== 's1' && player.st !== 's3' && player.st !== 's2') WTS.want = 0; WTS.dim += (WTS.want - WTS.dim) * (1 - Math.exp(-dt * (WTS.want ? 7 : 30))); WTS.fl = Math.max(0, WTS.fl - dt * 14);
  grade.uniforms.dim.value = WTS.dim; grade.uniforms.fl.value = WTS.fl; }
// K305 (user DM 01-02 12:10: staging like a film's): the eye stood where it always stands while he gathered a great blow. Now it is drawn down and in toward him while the light goes, stays there through the blow and its pause, and is thrown
// back out as everything flies apart. The whirl, and the view itself, are as they were. ?eyestill: as before
const EYEIN = WT && !Q.has('eyestill'), _eyA = new THREE.Vector3(), _eyB = new THREE.Vector3();
function eyeTick(dt) { if (!EYEIN) return; const st = player.st, k = st === 's3' ? 1 : st === 's1' ? 0.75 : 0, hold = hitstop > 0 || WTS.slow > 0; if (WTS.want && k) WTS.cam += (k - WTS.cam) * (1 - Math.exp(-dt * 6)); else if (!hold) { WTS.cam *= Math.exp(-dt * 4.2); if (WTS.cam < 0.003) WTS.cam = 0; } }
function eyeIn(cam, look, nk) { const c = EYEIN ? WTS.cam * (1 - 0.8 * nk) * SETTINGS.shake : 0; if (!c) return look; const P = player.pos, l = _eyA.copy(look); l.x += (P.x - l.x) * 0.55 * c; l.z += (P.z - l.z) * 0.55 * c; l.y += 0.12 * c; _eyB.subVectors(cam.position, look); _eyB.y *= 1 - 0.15 * c; cam.position.copy(l).addScaledVector(_eyB, 1 - 0.28 * c); return l; }
const wtHeave = () => !WT || WTS.ht > 1.1 ? 0 : -0.34 * WTS.hk * Math.exp(-WTS.ht * 5.2) * Math.sin(WTS.ht * 21);
