// 12-23: which sounds the hero's basic attack chain plays, per strike (headless has no audio, so every sfx.* call is logged with the strike it falls in). Compares weapon kinds.
// usage: node gatksnd.js [weapon v list, default 0,5,9,12] [kind=ghoul] [n=3]. Blind spot: armourHit() plays the mace and scythe impacts through snd() directly, and "hit" can come from a foe striking the hero, so read a missing or extra "hit" with that in mind.
const { open } = require('./lib');
const VS = (process.argv[2] || '0,5,9,12').split(',').map(Number), K = process.argv[3] || 'ghoul', NE = +(process.argv[4] || 3);
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq&nostart' });
  await p.evaluate(() => { const S = __dbg.audio.sfx; window.__SL = []; for (const k of Object.keys(S)) { const f = S[k]; if (typeof f !== 'function') continue; S[k] = (...a) => { const P = __dbg.player; __SL.push([k, P.st === 'atk' ? P.combo : P.st, +(P.stT || 0).toFixed(2)]); return f(...a); }; } });
  for (const v of VS) {
    const kind = await p.evaluate(([v, K, NE]) => { const P = __dbg.player, u = __dbg.ui; __dbg.holdWaves(); for (const e of __dbg.enemies.splice(0)) e.remove();
      for (let i = 0; i < 40 && !u.INV.find(i => i && i.base === 'weapon'); i++) u.give(4); const it = u.INV.find(i => i && i.base === 'weapon'); it.v = v; u.EQ.weapon = it; u.recalc();
      P.maxHp = P.hp = 1e7; P.pos.set(0, 0, 0); P.vel.set(0, 0, 0); P.root.rotation.y = Math.PI / 2; P.aimYaw = Math.PI / 2; P.st = 'idle'; window.__E = [];
      for (let i = 0; i < NE; i++) { const e = __dbg.spawnEnemy(K), a = (i - (NE - 1) / 2) * 0.7; e.pos.set(2.0 * Math.cos(a), 0, 2.0 * Math.sin(a)); e.maxHp = e.hp = 1e9; e.cd = 99; __E.push(e); } return __dbg.WPN.kind; }, [v, K, NE]);
    await step(150); await p.evaluate(() => { __SL.length = 0; });
    for (let i = 0; i < 240; i++) { await p.evaluate(i => { for (const e of __E) e.cd = 99; if (i < 170 && i % 6 === 0) __dbg.press('atk'); }, i); await step(1, 1 / 60); }
    const L = await p.evaluate(() => __SL.slice()); const by = {}; for (const [k, c] of L) { const key = typeof c === 'number' ? (c + 1) + '타' : c; (by[key] = by[key] || []).push(k); }
    console.log(kind, 'v' + v, Object.entries(by).map(([s, ks]) => s + ': ' + Object.entries(ks.reduce((o, k) => (o[k] = (o[k] || 0) + 1, o), {})).map(([k, n]) => k + '×' + n).join(' ')).join(' | ')); }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
