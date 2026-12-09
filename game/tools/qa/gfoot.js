// Foot-slide analysis: plays each enemy's walk clip in place and measures how fast the planted foot travels backwards.
// The no-slide walkSp is T.spd / that speed (the game plays the clip at walkSp * e.spd / T.spd).
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 480, height: 270 } }); p.on('pageerror', e => console.log('ERR:', e.message));
  await p.goto('http://localhost:8766/game/index.html?fixed&low'); await p.waitForFunction(() => window.__ready, null, { timeout: 600000 });
  const r = await p.evaluate(() => { const { THREE } = __dbg; const out = [];
    for (const k of ['templar', 'ghoul', 'knight', 'boss']) { const e = __dbg.spawnEnemy(k); const T = e.T; e.root.rotation.set(0, 0, 0); e.lift.position.y = 0; e.root.updateMatrixWorld(true);
      const feet = []; e.root.traverse(o => { if (o.isBone && /foot/i.test(o.name) && !/toe|end|top|index|ball/i.test(o.name)) feet.push(o); });
      const c = e.clip(T.walk); e.mx.stopAllAction(); const a = e.mx.clipAction(c); a.reset(); a.timeScale = 1; a.setEffectiveWeight(1); a.play();
      const dt = 1 / 120, N = Math.ceil(c.duration / dt) * 2, tr = feet.map(() => []), v = new THREE.Vector3(), r0 = new THREE.Vector3(); e.root.getWorldPosition(r0);
      for (let i = 0; i < N; i++) { e.mx.update(dt); e.root.updateMatrixWorld(true); feet.forEach((f, j) => { f.getWorldPosition(v); tr[j].push([v.z - r0.z, v.y]); }); }
      const sp = []; tr.forEach(t => { const ys = t.map(q => q[1]), mn = Math.min(...ys), mx = Math.max(...ys); for (let i = 1; i < t.length; i++) if (t[i][1] < mn + (mx - mn) * 0.12) sp.push(-(t[i][0] - t[i - 1][0]) / dt); });
      sp.sort((x, y) => x - y); const med = sp[Math.floor(sp.length / 2)] || 0;
      out.push({ k, feet: feet.map(f => f.name).join('|'), dur: +c.duration.toFixed(2), sc: +e.root.scale.x.toFixed(2), spd: T.spd, walkSp: T.walkSp, vFoot: +med.toFixed(2), ideal: +(T.spd / med).toFixed(2) });
      e.alive = false; e.root.visible = false; }
    return out; });
  for (const o of r) console.log(JSON.stringify(o)); await b.close(); })();
