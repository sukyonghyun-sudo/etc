// Balance probe (2026-12-11): the autopilot plays MIN game-minutes at a fixed 30 fps while a test player wears the better item, drinks below 35 % and spends
// skill points (NOBOT=1: none of that). Prints per wave: game seconds, damage taken, deaths, kills, mean enemy lifetime, lowest health share, levels.
// usage: MIN=14 TAG=name node gbalance.js   (writes _qa/bal/<TAG>.json)
// Balance probe: autopilot plays N game-minutes at fixed 30 fps; per wave: game seconds, damage taken, deaths, level, enemies killed, mean enemy lifetime
const { open } = require('./lib'); const BOT = !process.env.NOBOT; const MIN = +(process.env.MIN || 12);
(async () => { const { b, p, errs } = await open({ query: '?fixed&auto' + (process.env.Q || ''), width: 640, height: 360 });
  await p.evaluate(process_BOT => { const S = window.__bal = { waves: {}, t: 0, seen: new Map(), lastHp: __dbg.player.hp, deaths: 0, wasDead: false };
    const U = __dbg.ui, ORDER = ['strike', 's2', 'oath', 'iron', 's1', 'trance', 'exec', 's3', 'vigil', 'font', 'storm2', 'quake2'];
    const score = o => o.dmgMul * (1 + o.crit / 100 * o.critDmg / 100) * o.maxHp / (1 - o.dr);
    const bot = () => { const P = __dbg.player; if (process_BOT) { if (P.st !== 'dead' && P.hp < P.maxHp * 0.35 && U.potCd <= 0 && U.PS.potions > 0) { U.drinkPotion(); S.pots = (S.pots || 0) + 1; }
      while (U.PS.pts > 0 && ORDER.some(id => U.nodeState(U.TREE.find(n => n.id === id)).can && U.learn(id)));
      for (let i = 0; i < U.INV.length; i++) { const it = U.INV[i]; if (!it) continue; const s = it.base === 'ring' ? (!U.EQ.ring1 ? 'ring1' : !U.EQ.ring2 ? 'ring2' : 'ring1') : it.base; if (!U.SLOTS.includes(s)) continue;
        const b0 = score(U.calcStats()), old = U.EQ[s]; U.EQ[s] = it; const b1 = score(U.calcStats()); U.EQ[s] = old; if (b1 > b0 * 1.001) { U.equipFromInv(i); S.equips = (S.equips || 0) + 1; } } } };
    window.__balStep = n => { for (let i = 0; i < n; i++) { __step(1); S.t += 1 / 30; if (i % 15 === 0) bot(); const P = __dbg.player, w = __dbg.wave; const W = S.waves[w] || (S.waves[w] = { t0: S.t, t: 0, dmg: 0, deaths: 0, kills: 0, life: 0, lvl0: __dbg.ui.PS.level, hpMin: 1e9, mul: 0, e0: JSON.parse(JSON.stringify(__dbg.ui.ECON)), m0: S.t / 60 });
      W.t = S.t - W.t0; if (P.hp < S.lastHp) W.dmg += S.lastHp - P.hp; S.lastHp = P.hp; W.hpMin = Math.min(W.hpMin, P.hp / P.maxHp);
      const dead = P.st === 'dead'; if (dead && !S.wasDead) W.deaths++; S.wasDead = dead; W.lvl = __dbg.ui.PS.level;
      for (const e of __dbg.enemies) { if (!S.seen.has(e)) { S.seen.set(e, S.t); const K = S.kinds || (S.kinds = {}); K[e.kind] = (K[e.kind] || 0) + 1; } else if (!e.alive && S.seen.get(e) > 0) { W.kills++; W.life += S.t - S.seen.get(e); S.seen.set(e, -1); } } } return S.t; }; }, BOT);
  const T = MIN * 60; let t = 0, lastW = -1;
  while (t < T) { t = await p.evaluate(() => __balStep(300)); const s = await p.evaluate(() => ({ w: __dbg.wave, l: __dbg.ui.PS.level, hp: Math.round(__dbg.player.hp), st: __dbg.player.st, n: __dbg.enemies.filter(e => e.alive).length, dead: __dbg.player.st === 'dead' }));
    if (s.w !== lastW) { console.log(Math.round(t) + 's', JSON.stringify(s)); lastW = s.w; }
    if (s.dead) { const d = await p.evaluate(() => { const b = document.getElementById('drev') || document.getElementById('dretry') || [...document.querySelectorAll('#death button')][0]; if (b) { b.click(); return b.id; } return null; }); console.log('  died at', Math.round(t), 'pressed', d); } }
  const W = await p.evaluate(() => __bal.waves); console.log('wave  secs  dmgTaken  deaths  kills  lifeAvg  hpMin  lvl');
  for (const k in W) { const w = W[k]; console.log(k.padStart(4), w.t.toFixed(0).padStart(5), Math.round(w.dmg).toString().padStart(9), String(w.deaths).padStart(7), String(w.kills).padStart(6), (w.kills ? w.life / w.kills : 0).toFixed(1).padStart(8), w.hpMin.toFixed(2).padStart(6), w.lvl0 + '->' + w.lvl); }
  console.log('errors', errs.length, JSON.stringify(await p.evaluate(() => ({ kinds: __bal.kinds, pots: __bal.pots, equips: __bal.equips, lvl: __dbg.ui.PS.level, skills: __dbg.ui.PS.skills, st: __dbg.ui.ST.dmgMul.toFixed(2) + ' dr ' + __dbg.ui.ST.dr.toFixed(2) + ' hp ' + __dbg.ui.ST.maxHp })))); const E = await p.evaluate(() => ({ e: __dbg.ui.ECON, gold: __dbg.ui.PS.gold, t: __bal.t })); const ks = Object.keys(W).map(Number).sort((x, y) => x - y);
  console.log('econ: wave  min  lvl  xp  goldDropped  items(n/m/r/l)  potions  (per wave)'); const cum = { gold: 0, item: [0, 0, 0, 0], potion: 0 };
  ks.forEach((k, i) => { const a = W[k].e0, b = i + 1 < ks.length ? W[ks[i + 1]].e0 : E.e; const it = a.item.map((v, j) => b.item[j] - v); console.log('econ', String(k).padStart(4), W[k].m0.toFixed(1).padStart(5), String(W[k].lvl).padStart(4), String(b.xp - a.xp).padStart(6), String(b.gold - a.gold).padStart(6), it.join('/').padStart(12), String(b.potion - a.potion).padStart(4)); });
  console.log('econ total', JSON.stringify(E)); W.__econ = E;
  require('fs').writeFileSync(require('path').resolve(__dirname, '../../../_qa/bal') + '/' + (process.env.TAG || 'base') + '.json', JSON.stringify(W)); await b.close(); })();
