// Skill transitions: a press at a given moment of a strike or a skill, and when the next move actually starts. Logs every state change and each skill's contact.
// usage: node gcancel.js
const { open } = require('./lib');
// [name, first action, [ [time after the first press, action] ... ], hold right from this time (or null)]
const CASES = [
  ['Judgement alone', 's1', [], null],
  ['Leap alone', 's3', [], null],
  ['Judgement in the wind-up of strike 1 (0.12 s)', 'atk', [[0.12, 's1']], null],
  ['Leap just before strike 1 lands (0.28 s)', 'atk', [[0.28, 's3']], null],
  ['roll in the Judgement wind-up (0.25 s)', 's1', [[0.25, 'dodge']], null],
  ['roll right after the Judgement lands (0.65 s)', 's1', [[0.65, 'dodge']], null],
  ['attack tap after the Judgement lands (0.7 s)', 's1', [[0.7, 'atk']], null],
  ['run held after the Judgement', 's1', [], 0.4],
  ['roll late in the Leap (0.7 s)', 's3', [[0.7, 'dodge']], null],
  ['Judgement right after the Leap lands (0.85 s)', 's3', [[0.85, 's1']], null],
  ['run held after the Leap', 's3', [], 0.4],
  ['roll in the middle of Whirl (1.0 s)', 's2', [[1.0, 'dodge']], null],
  ['Leap pressed at the end of Whirl (2.3 s)', 's2', [[2.3, 's3']], null],
];
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&nostart' });
  for (const [name, a0, seq, hold] of CASES) {
    await p.evaluate(() => { const P = __dbg.player; __dbg.holdWaves(); for (const e of __dbg.enemies.splice(0)) e.remove(); P.maxHp = P.hp = 1e7; P.pos.set(0, 0, 0); P.vel.set(0, 0, 0); P.root.rotation.y = 0; P.st = 'idle'; P.combo = 0; P.mp = P.maxMp = P.mana = 1e4; for (const k in P.cds) P.cds[k] = 0; P.qT = 0;
      __dbg.spawnEnemy('ghoul').pos.set(0, 0, 3);   /* spawnEnemy's 2nd argument is the mid-boss id since 12-11 */ });
    await step(15); await p.evaluate(() => { for (const e of __dbg.enemies) { e.hp = e.maxHp = 1e7; } });
    const log = []; let t = 0, prev = '', i = 0, held = false, s1d = false, s3d = false;
    await p.evaluate(a => __dbg.press(a), a0);
    for (let f = 0; f < 220; f++) {
      while (i < seq.length && t >= seq[i][0] - 1e-6) { await p.evaluate(a => __dbg.press(a), seq[i][1]); log.push(`${t.toFixed(2)} press ${seq[i][1]}`); i++; }
      if (hold !== null && !held && t >= hold) { await p.keyboard.down('KeyD'); held = true; log.push(`${t.toFixed(2)} run held`); }
      await step(1, 1 / 60); t += 1 / 60;
      const s = await p.evaluate(() => { const P = __dbg.player; for (const k in P.cds) P.cds[k] = 0; P.mana = 1e4; return [P.st, P.combo, !!P.s1Done, !!P.s3Done]; });
      const k = s[0] + (s[0] === 'atk' ? s[1] + 1 : ''); if (k !== prev) { log.push(`${t.toFixed(2)} → ${k}`); prev = k; }
      if (s[2] && !s1d && s[0] === 's1') log.push(`${t.toFixed(2)}   Judgement lands`); if (s[3] && !s3d && s[0] === 's3') log.push(`${t.toFixed(2)}   Leap lands`); s1d = s[2] && s[0] === 's1'; s3d = s[3] && s[0] === 's3';
      if (f > 30 && (k === 'idle' || k === 'run') && i >= seq.length && (hold === null || t > hold + 1.2)) break; }
    if (held) await p.keyboard.up('KeyD');
    console.log(`\n${name}\n  ` + log.join('\n  ')); }
  console.log('\nerrors', errs.length, errs.slice(0, 3)); await b.close(); })();
