// final proof on the built game: before = the grip seat switched off on this actor, after = the game as built
const L = 'D:/claude-work/ashen-vale/game/tools/qa/gs_lib.js'; delete require.cache[require.resolve(L)]; const { grid, sheet, OUT } = require(L);
await p.evaluate(fs.readFileSync('D:/claude-work/ashen-vale/game/tools/qa/gs_page.js', 'utf8'));
await p.evaluate(() => { if (!window.__gtStarted) { window.__gtStarted = true; __dbg.ui.begin(false); __dbg.setWave(0); __dbg.holdWaves && __dbg.holdWaves(); const P = __dbg.player; P.maxHp = P.hp = 1e7; P.pos.set(2, 0, 4); P.root.rotation.y = -Math.PI / 2; }
  for (const e of __dbg.enemies.splice(0)) e.remove(); __dbg.setWave(0); const e = __dbg.spawnEnemy('templar'); e.pos.set(2.2, 0, 6.2); e.root.rotation.y = 0; window.__e = e; });
await step(36);
const has = await p.evaluate(() => { const G = __gt, e = window.__e; G.hud(false); G.place(e, 2.2, 6.2, 0); G.studio(e); window.__grip = e.grip; return !!e.grip; });
const poses = [{ name: 'Idle', clip: 'Idle', t: 4 }, { name: 'Walk', clip: 'Walk', t: 0.3 }, { name: 'Run', clip: 'Run', t: 0.3 }, { name: 'A1 windup .25', clip: 'Attack1', t: 0.25 }, { name: 'A1 hit .47', clip: 'Attack1', t: 0.47 }, { name: 'A1 recover .8', clip: 'Attack1', t: 0.8 }, { name: 'A2 windup .3', clip: 'Attack2', t: 0.3 }, { name: 'A2 hit .68', clip: 'Attack2', t: 0.68 }, { name: 'A2 recover .9', clip: 'Attack2', t: 0.9 }, { name: 'Death 1.2', clip: 'Death', t: 1.2 }];
const body = [{ name: 'front', az: 0, dist: 4.6, h: 1.0 }, { name: 'right', az: -70, dist: 4.6, h: 1.0 }, { name: 'back', az: 160, dist: 4.6, h: 1.0 }];
const hand = [{ name: 'handF', on: 'RightHand_\\d+$', az: 20, dist: 1.2, el: 0.3 }, { name: 'handR', on: 'RightHand_\\d+$', az: -90, dist: 1.2, el: 0.3 }, { name: 'handB', on: 'RightHand_\\d+$', az: 170, dist: 1.2, el: 0.3 }];
let out = 'grip in game: ' + has + '\n'; const F = {};
for (const mode of ['BEFORE', 'AFTER']) { await p.evaluate(m => { window.__e.grip = m === 'AFTER' ? window.__grip : null; }, mode); F[mode] = { body: await grid(p, shot, mode, poses, body), hand: await grid(p, shot, mode, poses, hand) }; }
const il = (a, b, n) => { const r = []; for (let i = 0; i < a.length; i += n) r.push(...a.slice(i, i + n), ...b.slice(i, i + n)); return r; };
out += sheet('final_1_idle_walk_run_before_after.png', 6, 0.55, il(F.BEFORE.body.slice(0, 9), F.AFTER.body.slice(0, 9), 3));
out += sheet('final_2_attacks_before_after.png', 6, 0.55, il(F.BEFORE.body.slice(9, 27), F.AFTER.body.slice(9, 27), 3));
out += sheet('final_3_hand_closeups_after.png', 6, 0.55, F.AFTER.hand);
out += sheet('final_3b_hand_closeups_before.png', 6, 0.55, F.BEFORE.hand);
out += sheet('final_5_death_before_after.png', 6, 0.55, il(F.BEFORE.body.slice(27), F.AFTER.body.slice(27), 3));
// numbers: where the fist sits on the sword in every clip, and blade/shield crossings, before and after
out += await p.evaluate(() => { const G = __gt, e = window.__e, r = []; for (const mode of ['BEFORE', 'AFTER']) { e.grip = mode === 'AFTER' ? window.__grip : null; let lo = 9, hi = -9, off = 0; const hits = []; for (const a of e.tp.g.animations) { const n = 30; let h = 0; for (let k = 0; k < n; k++) { G.hold(e, a.name, a.duration * k / n); const m = G.meas(e); lo = Math.min(lo, m.s); hi = Math.max(hi, m.s); off = Math.max(off, m.off); if (!/Death/.test(a.name) && G.check(e).blade) h++; } hits.push(a.name + ':' + h + '/30'); }
    r.push(mode + ' fist centre along sword from pommel end: ' + lo + '..' + hi + ' m (hilt = 0.06..0.15, crossguard 0.17, length 0.85), max distance of sword axis from fist ' + off + ' m; blade crosses shield plate in frames: ' + hits.join(' ')); } e.grip = window.__grip; return r.join('\n'); });
return out;
