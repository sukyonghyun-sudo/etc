// Enemy weapon sizes (12-13, user DM 02:35 "monster swords too small, not held properly"): every mesh per enemy kind with its world-space extent,
// the actor's height, and the hero's greatsword for scale. usage: node gweapsize.js
const { open } = require('./lib');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&nostart', width: 640, height: 360 });
  await p.evaluate(() => __dbg.holdWaves()); await step(5);
  const r = await p.evaluate(() => { const T = __dbg.THREE, out = {}; const kinds = ['templar', 'knight', 'warden', 'digger', 'bellringer', 'flagellant', 'ghoul', 'apostate'];
    for (const k of kinds) { let e; try { e = __dbg.spawnEnemy(k); } catch (x) { out[k] = 'spawn failed'; continue; } e.pos.set(0, 0, 0); e.root.position.set(0, 0, 0); e.root.updateMatrixWorld(true);
      const all = new T.Box3().setFromObject(e.model); const L = [];
      e.model.traverse(o => { if (!o.isMesh || !o.visible) return; const bb = new T.Box3().setFromObject(o), s = bb.getSize(new T.Vector3()); L.push([o.name, +s.x.toFixed(2), +s.y.toFixed(2), +s.z.toFixed(2)]); });
      out[k] = { h: +(all.max.y - all.min.y).toFixed(2), meshes: L }; e.alive = false; e.root.visible = false; }
    const P = __dbg.player; let gs = null; P.model.traverse(o => { if (o.isMesh && /greatsword|Material.001/i.test(o.name + (o.material && o.material.name))) { const s = new T.Box3().setFromObject(o).getSize(new T.Vector3()); gs = [o.name, +s.x.toFixed(2), +s.y.toFixed(2), +s.z.toFixed(2)]; } });
    out.hero = { h: +new T.Box3().setFromObject(P.model).getSize(new T.Vector3()).y.toFixed(2), gs }; return out; });
  for (const k in r) console.log(k, JSON.stringify(r[k])); console.log('errors', errs.length, errs.slice(0, 2).join(' / ')); await b.close(); })();
