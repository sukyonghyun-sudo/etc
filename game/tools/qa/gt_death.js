// Death clip with the re-seated shield: (a) shield-arm table kept, (b) shield-arm bones released to the clip (fingers kept). usage: node gt_death.js
const { open } = require('./lib'); const fs = require('fs'); const OUT = 'D:/claude-work/ashen-vale/_qa/agent_templar/'; const T = JSON.parse(fs.readFileSync(OUT + 'pose_tables.json', 'utf8'));
(async () => { const { b, p, errs, step, shot } = await open({ query: '?fixed&hq&closeup' }); await p.evaluate(fs.readFileSync(__dirname + '/gt_page.js', 'utf8'));
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); const P = __dbg.player; P.maxHp = P.hp = 1e7; P.pos.set(2, 0, 4); const e = __dbg.spawnEnemy('templar'); e.pos.set(2.2, 0, 6.2); e.root.rotation.y = 0; window.__e = e; }); await step(36);
  const arm = ['mixamorigLeftShoulder_08', 'mixamorigLeftArm_00', 'mixamorigLeftForeArm_09', 'mixamorigLeftHand_010'];
  for (const mode of ['kept', 'released']) { await p.evaluate(([T, mode, arm]) => { const G = __gt, e = window.__e; G.hud(false); G.place(e, 2.2, 6.2, 0); G.studio(e); let o1 = null; e.model.traverse(o => { if (o.name === 'Object001') o1 = o; }); o1.position.fromArray(T.seat.position); o1.quaternion.fromArray(T.seat.quaternion);
      const t = Object.assign({}, T.templar); if (mode === 'released') for (const k of arm) delete t[k]; G.tables.templar = t; }, [T, mode, arm]);
    for (const t of [0.6, 1.3, 2.0, 3.0]) for (const [nm, az] of [['q', 35], ['s', 120]]) { await p.evaluate(([t, az]) => { const G = __gt, e = window.__e; G.hold(e, 'Death', t); G.camAt(e, az, 4.6, 0.7, 0.9, 30); }, [t, az]); await shot(OUT + 'raw/death_' + mode + '_' + t + '_' + nm + '.png', { x: 290, y: 0, width: 700, height: 720 }); } }
  // also: the clip's own arm pose with the new seat in Idle (what a zero weight looks like while alive)
  for (const [nm, az] of [['q', 35], ['s', 90]]) { await p.evaluate(az => { const G = __gt, e = window.__e; G.hold(e, 'Idle', 4); G.camAt(e, az, 4.2, 1.0, 0, 30); }, az); await shot(OUT + 'raw/death_released_idle_' + nm + '.png', { x: 290, y: 0, width: 700, height: 720 }); }
  console.log('errors', errs.length, errs.slice(0, 3).join(' / ')); await b.close(); })();
