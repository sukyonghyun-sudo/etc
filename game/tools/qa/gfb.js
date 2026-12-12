// Fireballs per minute in play (12-12 user DM 22:55 "fireballs everywhere"): at a chosen wave, normal waves running, the hero kept alive and standing,
// count every new fireball for 80 s of game time, split into the bombardment and enemy casts (apostate firebolts, mid-boss bolts: the ones with chill).
// usage: node gfb.js wave[,wave...] [extra query]
const { open } = require('./lib'); const [, , WS, XQ] = process.argv;
(async () => { for (const w of (WS || '1,5,9').split(',').map(Number)) { const { b, p, errs, step } = await open({ query: '?fixed' + (XQ || ''), width: 800, height: 600 }); await step(6);
    await p.evaluate(w => { __dbg.ui.begin(false); __dbg.setWave(w); const P = __dbg.player; P.maxHp = P.hp = 1e9; }, w); await step(60);
    await p.evaluate(() => { window.__fbSeen = new WeakSet(); for (const f of __dbg.fx.fireballs) __fbSeen.add(f); window.__fbN = { bomb: 0, cast: 0, ap: 0, mb: 0, k: 0 }; });
    for (let k = 0; k < 600; k++) { await step(4); await p.evaluate(() => { for (const f of __dbg.fx.fireballs) if (!__fbSeen.has(f)) { __fbSeen.add(f); f.chill ? __fbN.cast++ : __fbN.bomb++; } const P = __dbg.player; P.hp = P.maxHp; __fbN.k++; __fbN.ap += __dbg.enemies.filter(e => e.alive && e.T.ranged).length; __fbN.mb += __dbg.enemies.filter(e => e.alive && e.mb).length; }); }
    const r = await p.evaluate(() => ({ ...__fbN, enemies: __dbg.enemies.filter(e => e.alive).map(e => e.nm).join(',') }));   // 600 x 4 frames of 1/30 s = 80 s of game time
    console.log('wave', w, 'per minute: bombardment', (r.bomb * 0.75).toFixed(0), 'enemy casts', (r.cast * 0.75).toFixed(0), 'casters on average: apostates', (r.ap / r.k).toFixed(1), 'mid-bosses', (r.mb / r.k).toFixed(1), '| alive', r.enemies, '| errors', errs.length); await b.close(); } })();
