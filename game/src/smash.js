/* The body of Judgement and of the Leap (12-25 04:39, user DM: "the movement itself of the two lacks impact, make it faster and more dynamic"). Frame by frame (_qa/pw/m0_*) Judgement stood still for
   0.3 s with the sword up and then only bowed; the Leap hung in the air with a straight body and the sword over its head from take-off to landing. Now both are one unbroken movement that uses the
   whole body: down into a coil with the blade dragged low behind, out of it with a bound while the blade is hauled up over the head, the body drawn back like a bow, and then folded in two behind
   the blade. Judgement drives forward with it and stamps; the Leap throws his knees up, flies further back at the top and dives. The blow comes sooner (0.60 -> 0.46 s, 0.75 -> 0.64 s); what each does
   to foes is as it was. ?smashold: the bodies and times before */
const SK_B1 = [[0.07, -30, -52, 32, 6, 12, 0.27, 0, -0.03, -0.05], [0.115, -34, -60, 34, 6, 12, 0.3, 0, -0.03, 0], [0.19, -16, -26, 10, 3, 6, 0.08, 0, -0.01, 0.1], [0.265, -2, -4, -20, 0, -8, 0, 0, 0, -0.06], [0.345, 0, 0, -27, 0, -13, 0, 0, 0, -0.08], [0.4, 2, 4, -2, 0, 3, 0.05, 0, 0, 0.1], [0.435, 4, 8, 20, -2, 14, 0.2, 0, 0, 0.26], [0.465, 4, 8, 34, -2, 22, 0.36, 0, 0, 0.34], [0.505, 4, 8, 38, -2, 25, 0.41, 0, 0, 0.36], [0.57, 4, 8, 33, -2, 21, 0.35, 0, 0, 0.33], [0.7, 4, 8, 32, -2, 20, 0.33, 0, 0, 0.32], [0.82, 0, 5, 24, 1, 11, 0.17, 0, 0, 0.14]];
const SK_R1 = [[0.07, -4, -46, 0.92, 78, -128], [0.115, -10, -44, 0.95, 70, -136], [0.18, 2, -10, 0.96, 60, -110], [0.235, 14, 36, 0.96, 78, -40], [0.29, 17, 62, 0.97, 100, -12], [0.345, 16, 68, 0.98, 112, -8], [0.38, 13, 52, 0.99, 96, -6], [0.41, 9, 24, 1, 66, -4], [0.435, 8, -4, 1, 34, -2], [0.462, 8, -26, 1, 10, 0], [0.7, 8, -28, 0.99, 12, 0], [0.82, 14, -46, 0.86, 70, -40]];
const SMASH = !Q.has('smashold') && !Q.has('twoold') && !Q.has('strikeold'), S1T = SMASH ? 0.46 : 0.6, S3T = SMASH ? 0.64 : 0.98 / 1.3;
const smMap = (t, A, B) => { let i = 0; while (i < A.length - 2 && t > A[i + 1]) i++; return +(B[i] + (t - A[i]) / (A[i + 1] - A[i]) * (B[i + 1] - B[i])).toFixed(4); };
// the Leap: the same blow, with the bow at the top of the flight
const SK_A = [0, 0.115, 0.19, 0.265, 0.345, 0.4, 0.46, 0.505, 0.57, 0.7, 0.82, 0.98], SK_T3 = [0, 0.1, 0.17, 0.27, 0.51, 0.575, 0.64, 0.69, 0.75, 0.86, 0.96, 1.1];
function smashSet() { if (!SMASH) return; const t3 = L => L.map(r => [smMap(r[0], SK_A, SK_T3), ...r.slice(1)]), b3 = t3(SK_B1).map(r => { const q = r.slice(); if (q[0] > 0.2 && q[0] < 0.6) q[3] = Math.min(q[3], q[3] * 1.25); return q; });
  for (const k of ['gs', 'mace', 'scythe']) { const G = TW_FL[k][0], gb = G.B[0].slice(1), gr = G.R[0].slice(1); const mk = (hit, rec, end, B, R, steps) => ({ hit, heavy: true, sw: { drop: 0 }, flow: { ...TW_SK[k].s1.flow, nat: true, _c: null, rec, steps, B: [[0, ...gb], ...B, [end, ...gb]], R: [[0, ...gr], ...R, [end, ...gr]] } });
    TW_SK[k].s1 = mk(S1T, 0.76, 0.98, SK_B1, SK_R1, { R: [[0.1, 0.25, -0.24, 0.02, -24, 0.1], [0.44, 0.55, -0.28, -0.42, -38, 0.05, 1]], L: [[0.2, 0.452, 0.22, 0.72, 12, 0.2]] });
    TW_SK[k].s3 = mk(S3T, 0.9, 1.1, b3, t3(SK_R1), { L: [[0.642, 0.73, 0.2, 0.86, 10, 0.02]], R: [] }); }
  // the dual blades: the same body; the arms as before, sooner
  const dt = (F, T) => { const V = t => smMap(t, T[0], T[1]); for (const s of ['R', 'L']) F[s] = F[s].map(r => [V(r[0]), ...r.slice(1)]); };
  const d1 = DU_SK.s1, d3 = DU_SK.s3, g = d1.flow.B[0].slice(1); dt(d1.flow, [[0, 0.12, 0.49, 0.6, 0.86, 1.12], [0, 0.11, 0.35, 0.437, 0.7, 0.98]]); dt(d3.flow, [[0, 0.15, 0.62, 0.754, 0.97, 1.2], [0, 0.11, 0.5, 0.605, 0.86, 1.1]]);
  const sym = B => B.map(r => { const q = r.slice(), k = r[0] < 0.2 ? 0.25 : 1; q[1] *= k; q[2] *= k; q[4] *= k; q[8] = 0; return q; });
  Object.assign(d1, { hit: S1T }); Object.assign(d1.flow, { _c: null, rec: 0.76, B: [[0, ...g], ...sym(SK_B1), [0.98, ...g]], steps: TW_SK.gs.s1.flow.steps }); Object.assign(d3, { hit: S3T }); Object.assign(d3.flow, { _c: null, rec: 0.9, B: [[0, ...g], ...sym(b3), [1.1, ...g]], steps: TW_SK.gs.s3.flow.steps }); }
smashSet();
// how far Judgement drives forward: up to 1.3 m, never into what stands there
const judgeRun = Pl => { if (!SMASH) return 0; const y = Pl.aimYaw ?? Pl.root.rotation.y; let room = 1.3; for (const e of enemies) { if (!e.alive) continue; const dx = e.pos.x - Pl.pos.x, dz = e.pos.z - Pl.pos.z, al = dx * Math.sin(y) + dz * Math.cos(y); if (al > 0 && Math.abs(dx * Math.cos(y) - dz * Math.sin(y)) < e.rad + 0.5) room = Math.min(room, al - e.rad - 1.15); } return Math.max(0, room); };
