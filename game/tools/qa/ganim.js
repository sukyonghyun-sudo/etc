// Motion review in close-up: the hero's run cycle, each strike clip pose by pose, the attack as it plays in the game, and each enemy standing, walking and attacking.
// usage: node ganim.js outPrefix [what=run,clips,atk,enemies] [query]
const { open } = require('./lib'); const out = process.argv[2], what = (process.argv[3] || 'run,clips,atk,enemies').split(','), Q = process.argv[4] || '?fixed&hq&closeup&nostart';
(async () => { const { b, p, errs, step, shot } = await open({ query: Q }); const clip = { x: 290, y: 40, width: 700, height: 640 };
  const reset = async (ry) => { await p.evaluate(ry => { const P = __dbg.player; P.maxHp = P.hp = 1e7; P.pos.set(2, 0, 4); P.vel.set(0, 0, 0); P.root.rotation.y = ry; P.st = 'idle'; P.play('Unsheathed Idle', true, 0); }, ry); await step(30); };
  await reset(Math.PI / 2);
  if (what.includes('run')) { await p.keyboard.down('d'); await step(24); for (let i = 0; i < 10; i++) { await step(2); await shot(out + '_run' + i + '.png', clip); } await p.keyboard.up('d'); await step(3); await shot(out + '_stop0.png', clip); await step(5); await shot(out + '_stop1.png', clip);
    await reset(Math.PI / 2); await p.keyboard.down('s'); await step(24); for (let i = 0; i < 4; i++) { await step(3); await shot(out + '_runS' + i + '.png', clip); } await p.keyboard.up('s'); await reset(Math.PI / 2); }
  if (what.includes('clips')) { const info = await p.evaluate(() => __dbg.player.tp.g.animations.map(a => a.name + ' ' + a.duration.toFixed(2))); console.log('hero clips', info.join(' | '));
    for (const [n, T] of [['1st Strike', 0.9], ['2nd Strike', 1.0], ['3rd Strike', 1.2]]) for (let i = 0; i < 10; i++) { await p.evaluate(({ n, t }) => { const P = __dbg.player; P.st = 'qa'; P.play(n, false, 0, 0); P.cur.time = t; }, { n, t: T * i / 9 }); await step(1); await shot(out + '_' + n[0] + 'c' + i + '.png', clip); }
    await reset(Math.PI / 2); }
  if (what.includes('atk')) { for (let k = 0; k < 3; k++) { await p.evaluate(() => __dbg.press('atk')); for (let i = 0; i < 8; i++) { await step(1, 1 / 60); await step(1, 1 / 60); await shot(out + '_a' + k + '_' + i + '.png', clip); if (i === 3) await p.evaluate(() => __dbg.press('atk')); } } await reset(Math.PI / 2); }
  if (what.includes('enemies')) for (const n of ['templar', 'knight', 'ghoul', 'apostate']) { const cl = await p.evaluate(n => { const P = __dbg.player.pos; const e = __dbg.spawnEnemy(n); e.pos.set(P.x + (n === 'apostate' ? 3.4 : 2.6), 0, P.z + 0.2); return e.tp.g.animations.map(a => a.name + ' ' + a.duration.toFixed(2)).join(' | '); }, n); console.log(n, 'clips', cl);
      await step(20); for (let i = 0; i < 12; i++) { await step(5); await shot(out + '_' + n + i + '.png', clip); }
      await p.evaluate(() => { for (const e of __dbg.enemies.splice(0)) e.remove(); }); await reset(Math.PI / 2); }
  console.log('errors', errs.length, errs.slice(0, 3).join(' / ')); await b.close(); })();
