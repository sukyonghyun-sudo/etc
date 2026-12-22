// Feet in the floor (12-12, user: characters sometimes sink slightly into the ground). For the hero and every enemy kind the lowest vertices of the feet
// (the 300 lowest of the bind pose) are skinned every frame through idle, walking / chasing and an attack, and the lowest one's height above the ground is
// logged: below 0 the sole is in the floor, well above it the character floats. usage: node gfeet.js [kinds]
const { open } = require('./lib'); const KINDS = (process.argv[2] || 'hero,ghoul,templar,apostate,knight,bellringer,warden,eater,boss').split(',');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed' + (process.env.Q || ''), width: 640, height: 400 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(() => { __dbg.holdWaves(); for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; const T = __dbg.THREE;
    window.__feet = a => { if (!a.__fv) { a.__fv = []; a.model.updateMatrixWorld(true); a.model.traverse(o => { if (!o.isSkinnedMesh || !o.visible) return; const q = o.geometry.attributes.position, v = new T.Vector3(), L = [];
          const si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight, B = o.skeleton.bones, ft = B.map(b => /foot|toe|ball/i.test(b.name));
          for (let i = 0; i < q.count; i += 2) { let m = 0, bi = 0; for (let c = 0; c < 4; c++) { const w = sw.getComponent(i, c); if (w > m) { m = w; bi = si.getComponent(i, c); } } if (!ft[bi]) continue; v.fromBufferAttribute(q, i); o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld); L.push([v.y, i]); } L.sort((x, y) => x[0] - y[0]); for (const [, i] of L.slice(0, 300)) a.__fv.push([o, i]); }); a.__nf = a.__fv.length; }
      a.root.updateMatrixWorld(true); const v = new T.Vector3(); let lo = 9; for (const [o, i] of a.__fv) { v.fromBufferAttribute(o.geometry.attributes.position, i); o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld); lo = Math.min(lo, v.y); } return lo - a.pos.y; }; });
  for (const k of KINDS) {
    const r = await p.evaluate(k => { const P = __dbg.player; let a; if (k === 'hero') { a = P; P.pos.set(0, 0, 0); P.set('idle'); } else { for (const e of __dbg.enemies) e.remove(); __dbg.enemies.length = 0; a = __dbg.spawnEnemy(k); a.pos.set(0, 0, 0); a.lift.position.y = 0; a.st = 'idle'; a.cd = 99; a.hp = a.maxHp = 1e9; P.pos.set(0, 0, -40); }
      window.__a = a; a.__fv = null; const res = {}; const run = (n, f) => { let lo = 9, hi = -9; for (let i = 0; i < n; i++) { f && f(i); window.__step(1); const y = __feet(a); lo = Math.min(lo, y); hi = Math.max(hi, y); } return [+(lo * 100).toFixed(1), +(hi * 100).toFixed(1)]; };
      run(20); res.idle = run(60);
      if (k === 'hero') { res.move = run(90, i => { P.pos.z = 0; __dbg.press && 0; P.vel.set(0, 0, 4.8); }); res.attack = run(60, i => { if (i % 20 === 0) __dbg.strike(i / 20 % 3); }); res.roll = run(30, i => { if (i === 0) __dbg.press('dodge'); }); }
      else { P.pos.set(0, 0, -12); a.st = 'chase'; a.cd = 99; res.move = run(90, () => { a.cd = 99; if (a.pos.distanceTo(P.pos) < 4) a.pos.set(0, 0, 0); }); P.pos.copy(a.pos).add(new __dbg.THREE.Vector3(0, 0, 1.4)); a.cd = 0; res.attack = run(90, () => { P.hp = P.maxHp; }); }
      res.nverts = [a.__nf, 0]; return res; }, k);
    console.log(k.padEnd(11), 'lowest foot point above ground, cm [min, max]:', Object.entries(r).map(([n, v]) => `${n} ${v[0]}..${v[1]}`).join(' | ')); }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
