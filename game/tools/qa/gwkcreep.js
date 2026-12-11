// What accumulates in WebKit (12-12, iPhone reloads): Safari's engine (Playwright WebKit) runs the phone profile with a frame per script call and a
// requestAnimationFrame in between, as a phone paces it, for SECS game-seconds of ONE kind of activity, and logs the page process's memory every 15 s:
//   idle    nothing moves but the hero idling (baseline)
//   churn   packs of 8 enemies of every kind spawned near the hero and killed 1.5 s later, again and again (spawn / death / corpse / loot)
//   skills  the hero swings and casts every skill nonstop with no enemy near (strike and skill effects, trails, sounds-off)
//   fight   the autopilot from wave 2 (boss waves)
//   churnstop  churn for the first half, then nothing (does WebKit hand the memory back once spawning stops?)
// usage: PLAYWRIGHT_BROWSERS_PATH=<_tools/ms-playwright> SECS=120 node gwkcreep.js <mode>
process.env.ENGINE = 'webkit'; const { open } = require('./lib'); const { execSync } = require('child_process');
const mem = () => { const o = execSync('tasklist /FO CSV /NH', { encoding: 'utf8' }); const l = o.split(/\r?\n/).filter(l => /WebKitWebProcess/i.test(l)).map(l => Math.round(+l.split('","')[4].replace(/[^0-9]/g, '') / 1024)); return Math.max(...l, -1); };
const MODE = process.argv[2] || 'idle', SECS = +(process.env.SECS || 120);
(async () => { const { b, p, errs } = await open({ query: MODE === 'fight' ? '?fixed&auto&touch' : '?fixed&touch', width: 844, height: 390, ctxOpts: { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } });
  if (MODE !== 'fight') { await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); }
  await p.evaluate(m => { if (m === 'fight') { __dbg.setWave(2); return; } __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; window.__f = 0;
    const K = ['ghoul', 'templar', 'apostate', 'knight', 'bellringer', 'warden', 'eater', 'ghoul'];
    window.__act = () => { const f = window.__f++, P = __dbg.player; P.hp = P.maxHp; P.mana = 999;
      if (m === 'churnstop' && f >= window.__half) { if (f === window.__half) { for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; } return; }
      if (m === 'churn' || m === 'churnstop') { if (f % 60 === 0) { window.__pk = K.map((k, i) => { const e = __dbg.spawnEnemy(k); const a = i / 8 * 6.283; e.pos.set(P.pos.x + Math.sin(a) * 4, 0, P.pos.z + Math.cos(a) * 4); e.lift.position.y = 0; e.st = 'chase'; e.cd = 99; return e; }); }
        if (f % 60 === 45) for (const e of window.__pk || []) if (e.hp > 0) __dbg.hurtEnemy(e, 1e7, P.pos.clone()); }
      if (m === 'skills') { for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; for (const k in P.cds) P.cds[k] = 0; const acts = ['attack', 's1', 's2', 's3', 'attack', 'attack', 'dodge']; if (f % 12 === 0) __dbg.press(acts[(f / 12) % acts.length]); } }; }, MODE);
  await p.evaluate(h => { window.__half = h; }, SECS * 15);
  const out = []; const t0 = Date.now();
  for (let s = 0; ; s += 15) { out.push(`${s}s ${mem()}`); if (s >= SECS) break;
    for (let i = 0; i < 450; i++) { await p.evaluate(() => { if (window.__act) __act(); window.__step(1); }); await p.evaluate(() => new Promise(r => requestAnimationFrame(() => r()))); } }
  const info = await p.evaluate(() => ({ foes: __dbg.enemies.length, scene: (() => { let n = 0; __dbg.scene.traverse(() => n++); return n; })(), geo: __dbg.renderer.info.memory.geometries, tex: __dbg.renderer.info.memory.textures }));
  console.log(MODE, out.join('  '), '| end', JSON.stringify(info), ((Date.now() - t0) / 1000).toFixed(0) + 's wall', 'errors', errs.length, errs.slice(0, 2)); await b.close(); })();
