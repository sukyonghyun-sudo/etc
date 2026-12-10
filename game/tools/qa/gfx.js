// Combat FX sheet: crops around the player at the key frame of each strike and skill.
// usage: node gfx.js out [quality]
const { chromium } = require('playwright');
const [,, out = 'fx', q = ''] = process.argv;
(async () => { const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); let errs = 0;
  p.on('pageerror', e => { errs++; console.log('ERR:', e.message); }); p.on('console', m => { if (m.type() === 'error') console.log('CERR:', m.text().slice(0, 160)); });
  await p.addInitScript(() => localStorage.setItem('av_zoom', '0.85'));
  await p.goto(`http://localhost:8766/game/index.html?fixed${q}`); await p.waitForFunction(() => window.__ready, null, { timeout: 900000 });
  const step = (n, dt = 1 / 30) => p.evaluate(([n, dt]) => window.__step(n, dt), [n, dt]);
  const clip = { x: 290, y: 90, width: 700, height: 440 };
  const shot = async n => { await p.screenshot({ path: `${out}_${n}.png`, clip, timeout: 400000 }); console.log('shot', n); };
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); const P = __dbg.player; P.maxHp = P.hp = 1e7; P.pos.set(2, 0, 4); P.root.rotation.y = Math.PI; }); await step(30, 1 / 20);
  const pack = () => p.evaluate(() => { for (const e of __dbg.enemies) e.pos.set(60, 0, 60); const P = __dbg.player.pos; const k = ['templar', 'ghoul', 'knight'];
    k.forEach((n, i) => { const e = __dbg.spawnEnemy(n); e.hp = e.maxHp = 1e6; const a = -0.5 + i * 0.5; e.pos.set(P.x + Math.sin(a) * 2.2, 0, P.z - Math.cos(a) * 2.2); }); });
  await pack(); await step(70, 1 / 20);
  const times = { atk1: 8, atk2: 0, atk3: 0 };
  await p.evaluate(() => __dbg.press('atk')); await step(8); await shot('a1_hit'); await step(3); await shot('a1_after');
  await p.evaluate(() => __dbg.press('atk')); await step(9); await shot('a2_hit');
  await p.evaluate(() => __dbg.press('atk')); await step(12); await shot('a3_hit'); await step(4); await shot('a3_after');
  await step(30); await p.evaluate(() => { __dbg.player.mana = 999; __dbg.press('s1'); }); await step(18); await shot('s1'); await step(6); await shot('s1_after');
  await step(30); await p.evaluate(() => { __dbg.player.mana = 999; __dbg.press('s2'); }); await step(14); await shot('s2');
  await step(60); await p.evaluate(() => { __dbg.player.mana = 999; __dbg.press('s3'); }); await step(22); await shot('s3'); await step(4); await shot('s3_after');
  await step(30); await p.evaluate(() => { for (const e of __dbg.enemies) if (e.alive) { e.hp = 1; } __dbg.press('atk'); }); await step(9); await shot('kill'); await step(8); await shot('kill_after');
  // walking speed with the phone frame rate: 12 frames of 1/12 s = one real second
  await step(40); await p.evaluate(() => { for (const e of __dbg.enemies) e.pos.set(60, 0, 60); __dbg.player.pos.set(0, 0, 6); });
  await p.keyboard.down('w'); await step(6, 1 / 12); const z0 = await p.evaluate(() => __dbg.player.pos.z); await step(12, 1 / 12); const z1 = await p.evaluate(() => __dbg.player.pos.z); await p.keyboard.up('w');
  console.log('speed at 12 fps (m per real second)', (z0 - z1).toFixed(2));
  console.log('errors', errs); await b.close(); })();
