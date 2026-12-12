// Templar sword direction through a clip (12-12): blade tip relative to the hand in the enemy's frame (x side, y up, z forward). usage: node gtmsword.js [clip=Attack2] [query]
const { open } = require('./lib'); const [, , C0, Q] = process.argv; const C = C0 || 'Attack2';
(async () => { const { b, p, errs, step } = await open({ query: Q || '?fixed', width: 500, height: 500 }); await step(8);
  await p.evaluate(() => { __dbg.ui.begin(false); __dbg.setWave(0); __dbg.holdWaves(); for (const e of __dbg.enemies.splice(0)) e.remove(); }); await step(10);
  const r = await p.evaluate(async C => { const T = __dbg.THREE, e = __dbg.spawnEnemy('templar'); e.pos.set(0, 0, 9); e.hp = e.maxHp = 1e6; e.st = 'gal'; const by = {}; e.model.traverse(o => { by[o.name] = o; });
    const H = by.mixamorigRightHand_034; let sw = null; e.model.traverse(o => { if (o.isMesh && /greatsword|object004|sword/i.test(o.name + (o.parent && o.parent.name))) sw = sw || o; });
    const rows = [], names = []; e.model.traverse(o => { if (o.isMesh) names.push(o.name + '<' + (o.parent && o.parent.name)); });
    e.play(C, false, 0, 1); const dur = e.cur.getClip().duration;
    for (let i = 0; i <= 10; i++) { const t = dur * i / 10; e.cur.time = t; e.mx.update(0); e.applyFix(0); e.root.updateMatrixWorld(true);
      const hp = e.root.worldToLocal(H.getWorldPosition(new T.Vector3())); let tip = null;
      if (sw) { const pos = sw.geometry.attributes.position, v = new T.Vector3(); let best = -1; for (let k = 0; k < pos.count; k += 7) { sw.getVertexPosition(k, v); sw.localToWorld(v); const l = e.root.worldToLocal(v.clone()); const d = l.distanceTo(hp); if (d > best) { best = d; tip = l; } } }
      rows.push(t.toFixed(2) + ' hand ' + hp.toArray().map(x => x.toFixed(2)) + ' tip-hand ' + (tip ? tip.sub(hp).toArray().map(x => x.toFixed(2)) : '?')); }
    return { sw: sw && sw.name, names, rows }; }, C);
  console.log('sword mesh', r.sw, '| meshes', r.names.join(', ')); console.log(r.rows.join('\n')); console.log('errors', errs.length); await b.close(); })();
