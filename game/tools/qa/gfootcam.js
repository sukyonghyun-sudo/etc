// 12-23 audit C-5: photographs the feet of a walking monster from the side, one frame every 1/30 s, across the point where its walk clip wraps round (where the
// generated clips used to throw a foot 0.1-0.5 m). Pairs with gfootslide.js (the numbers). usage: node gfootcam.js outDir [kinds] (env Q=&seamold&legold for the old way, TAG)
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2] || '.', KINDS = (process.argv[3] || 'warden,choir,bellringer,hanged,templar,boss').split(','), TAG = process.env.TAG || 'new', N = +(process.env.N || 12);
(async () => { fs.mkdirSync(O, { recursive: true }); const { b, p, errs, step } = await open({ query: '?fixed' + (process.env.Q || ''), width: 1280, height: 720 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  for (const k of KINDS) {
    await p.evaluate(k => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const a = window.__A = __dbg.spawnEnemy(k), P = __dbg.player; a.pos.set(0, 0, 0); if (a.lift) a.lift.position.y = 0; a.st = 'chase'; a.cd = 99; a.hp = a.maxHp = 1e9; P.maxHp = P.hp = 1e9; Object.defineProperty(a, 'vis', { get: () => true, set: () => {} }); a.root.visible = true; }, k);   // never culled: the game camera looks away from it
    for (let i = 0; i < 40; i++) { await p.evaluate(() => { const a = __A; a.cd = 99; __dbg.player.pos.set(a.pos.x, 0, a.pos.z - 9); }); await step(1); }
    const info = await p.evaluate(N => { const a = __A, c = a.cur, d = c.getClip().duration; c.time = d - N / 2 / 30 * c.timeScale; return [a.curName, +d.toFixed(3), +c.timeScale.toFixed(2)]; }, N);
    for (let i = 0; i < N; i++) { await p.evaluate(() => { const a = __A; a.cd = 99; __dbg.player.pos.set(a.pos.x, 0, a.pos.z - 9); }); await step(1);
      const t = await p.evaluate(() => { const a = __A; a.root.visible = true; const c = __dbg.camera, s = a.nm === "boss" ? 2.2 : 1, h = a.pos.clone(); h.y += 0.55 * s; const d = 3.4 * s; c.position.set(h.x + d, h.y + 0.1, h.z); c.lookAt(h); c.updateMatrixWorld(); __dbg.composer.render(); return +a.cur.time.toFixed(3); });
      await p.screenshot({ path: `${O}/${k}_${TAG}_${String(i).padStart(2, '0')}.png`, clip: { x: 340, y: 130, width: 600, height: 470 } }); if (i === 0 || i === N - 1) info.push(t); }
    console.log(k, TAG, 'clip', info.join(' '), await p.evaluate(() => { const a = __A; return JSON.stringify([a.st, a.pos.toArray().map(v => +v.toFixed(2)), a.lift.position.y, a.root.visible, a.alive, __dbg.enemies.includes(a)]); })); }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
