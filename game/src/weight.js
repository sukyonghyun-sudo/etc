/* The weight of the skills (12-26 15:56, user DM: "the skills still lack a powerful heaviness"; the third time). Measured (_qa/k111): (1) what a skill does to the ground was heard almost only below 90 Hz (boom, stomp, crack: 2 % of
   their energy above 200 Hz), which a phone, a laptop or a small speaker does not play at all: on those a skill was QUIETER than an ordinary strike. (2) The view went in less for a skill (36 -> 34.9 degrees) than for the third strike
   (34.1), and the last cut of the whirl moved the camera by nothing. (3) Judgement held the world still while nothing had burst yet; the fire came after. (4) When the pause was over everything ran at full speed again in one frame.
   Now a skill's blow is one thing, weigh(): the light goes down while he winds up, the blow and its fire land together, the pause is longer and lets go slowly, the camera drops and heaves back, loose grit jumps off the floor as the
   shock runs out, nearby foes are shaken, the music ducks, and the sound has a body that a small speaker plays. The time the pause takes is given back to him in the recovery. Damage and reach are as they were. ?wtold: as before */
const WT = SLAM && !Q.has('wtold'), WTS = { slow: 0, len: 1, owe: 0, ht: 9, hk: 0, dim: 0, want: 0, fl: 0 }, WTK = { gs: 1.05, mace: 1.12, flail: 1.14, axe: 1.06, spear: 1.0, scythe: 0.97, dual: 0.9, bow: 0.7, xbow: 0.95 };
// the share of real time the world runs at after the pause: from a fifth back to all of it
function wtRate(dR) { if (WTS.slow <= 0) return 1; WTS.slow -= dR; const u = 1 - Math.max(0, WTS.slow) / WTS.len; return 0.2 + 0.8 * u * u; }
// what the pause took is given back while he straightens up
function wtOwe(Pl, dt) { if (!WT || !(WTS.owe > 0) || hitstop > 0 || WTS.slow > 0) return; const x = Math.min(WTS.owe, dt * 0.55); WTS.owe -= x; Pl.stT += x; }
// loose grit thrown up as the shock passes under it, further out later and lower
function gritWave(p, R, k) { const n = HQ ? 6 : 4; for (let j = 0; j < n; j++) { const r0 = 1.2 + (R - 1.2) * j / n; setTimeoutGame(0.012 + r0 * 0.02, () => { drkEmit(HQ ? 13 : 7, s => { const a = Math.random() * 6.283, r = r0 + Math.random() * R / n, f = 1 - 0.65 * r / R; s.life = 0.5 + Math.random() * 0.35; s.p.set(p.x + Math.cos(a) * r, 0.03, p.z + Math.sin(a) * r); s.v.set(Math.cos(a) * 0.6, (2.0 + Math.random() * 2.4) * f * k, Math.sin(a) * 0.6); s.g = 9.8; s.drag = 0.2; s.hd = 0; const c = 0.05 + Math.random() * 0.06; s.c.setRGB(c, c * 0.94, c * 0.88); s.a = 0.95; s.sz = 0.035 + Math.random() * 0.05; });
    for (let i = 0; i < (HQ ? 5 : 3); i++) { const a = Math.random() * 6.283, r = r0 + Math.random() * 0.8; smokeDir(p.x + Math.cos(a) * r, 0.08, p.z + Math.sin(a) * r, Math.cos(a) * 1.6, 0.35 + Math.random() * 0.4, Math.sin(a) * 1.6, 0.2 + Math.random() * 0.2, 2.6, 0.45 + Math.random() * 0.4, 0.2, 0.24 * (1 - 0.6 * r0 / R)); } }); } }
// the body of the blow for small speakers: a low knock driven until it has overtones, and the crunch on top. v: how loud, f: where the knock starts
let wtSh = null, wtNz = null;
function knock(v, f = 170, d = 0.3) { if (!AC || !AC._sg) return; const t = AC.currentTime;
  if (!wtSh) { wtSh = new Float32Array(257); for (let i = 0; i < 257; i++) wtSh[i] = Math.tanh((i / 128 - 1) * 5) * 0.8; const n = Math.floor(AC.sampleRate * 0.5); wtNz = AC.createBuffer(1, n, AC.sampleRate); const D = wtNz.getChannelData(0); for (let i = 0; i < n; i++) D[i] = Math.random() * 2 - 1; }
  const o = AC.createOscillator(), e = AC.createGain(), w = AC.createWaveShaper(), l = AC.createBiquadFilter(), g = AC.createGain(); w.curve = wtSh; o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.34, t + d * 0.6);
  e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(1, t + 0.003); e.gain.exponentialRampToValueAtTime(0.02, t + d); e.gain.linearRampToValueAtTime(0, t + d + 0.03); l.type = 'lowpass'; l.frequency.setValueAtTime(1500, t); l.frequency.exponentialRampToValueAtTime(260, t + d * 0.7); g.gain.value = v * 0.55; o.connect(e).connect(w).connect(l).connect(g).connect(AC._sg); o.start(t); o.stop(t + d + 0.05);
  const s = AC.createBufferSource(), b = AC.createBiquadFilter(), q = AC.createGain(); s.buffer = wtNz; b.type = 'bandpass'; b.frequency.setValueAtTime(1500, t); b.frequency.exponentialRampToValueAtTime(420, t + 0.12); b.Q.value = 0.7; q.gain.setValueAtTime(v * 0.7, t); q.gain.exponentialRampToValueAtTime(0.001, t + 0.13); s.connect(b).connect(q).connect(AC._sg); s.start(t, Math.random() * 0.3); s.stop(t + 0.15);
  if (window.__SNDLOG) __SNDLOG.push(['knock', now, v, f]); }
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
function wtTick(dt) { if (!WT) return; WTS.ht += dt; if (player.st !== 's1' && player.st !== 's3' && player.st !== 's2') WTS.want = 0; WTS.dim += (WTS.want - WTS.dim) * (1 - Math.exp(-dt * (WTS.want ? 7 : 30))); WTS.fl = Math.max(0, WTS.fl - dt * 14);
  grade.uniforms.dim.value = WTS.dim; grade.uniforms.fl.value = WTS.fl; }
const wtHeave = () => !WT || WTS.ht > 1.1 ? 0 : -0.34 * WTS.hk * Math.exp(-WTS.ht * 5.2) * Math.sin(WTS.ht * 21);
