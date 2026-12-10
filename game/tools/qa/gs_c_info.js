// spawn the lab templar and describe how its sword is attached
await p.evaluate(fs.readFileSync('D:/claude-work/ashen-vale/game/tools/qa/gs_page.js', 'utf8'));
await p.evaluate(() => { if (!window.__gtStarted) { window.__gtStarted = true; __dbg.ui.begin(false); __dbg.setWave(0); __dbg.holdWaves && __dbg.holdWaves(); const P = __dbg.player; P.maxHp = P.hp = 1e7; P.pos.set(2, 0, 4); P.root.rotation.y = -Math.PI / 2; }
  for (const e of __dbg.enemies.splice(0)) e.remove(); __dbg.setWave(0); const P = __dbg.player; P.pos.set(2, 0, 4); const e = __dbg.spawnEnemy('templar'); e.pos.set(2.2, 0, 6.2); e.root.rotation.y = 0; window.__e = e; });
await step(36);
return await p.evaluate(() => { const G = __gt, e = window.__e, T = __dbg.THREE, sm = G.sm(e); const out = { kind: e.kind, nm: e.nm, fix: e.fix ? e.fix.length : e.fix, sword: sm.name, swParent: sm.parent.name, skelBones: sm.skeleton.bones.map(b => b.name).join(','), chain: [] };
  let j = sm.skeleton.bones.find(b => /Greatsword_joint/i.test(b.name)); for (let o = j; o && o !== e.root; o = o.parent) out.chain.push(o.name + '[' + o.type + '] p=' + o.position.toArray().map(v => +v.toFixed(2)) + ' q=' + G.r4(o.quaternion) + ' s=' + o.scale.toArray().map(v => +v.toFixed(3)));
  out.children = j.children.map(c => c.name); const P = sm.geometry.attributes.position, sk = sm.geometry.attributes.skinIndex; const prof = {}; const used = {};
  for (let i = 0; i < P.count; i++) { const k = (Math.round(P.getY(i) * 20) / 20).toFixed(2); prof[k] = Math.max(prof[k] || 0, +Math.hypot(P.getX(i), P.getZ(i)).toFixed(3)); used[sk.getX(i)] = 1; } out.prof = Object.keys(prof).sort((a, b) => a - b).map(k => k + ':' + prof[k]).join(' '); out.usedBones = Object.keys(used).join(',');
  sm.geometry.computeBoundingBox(); out.bb = [sm.geometry.boundingBox.min.toArray(), sm.geometry.boundingBox.max.toArray()];
  out.tracks = e.tp.g.animations.map(a => a.name + ':' + a.duration.toFixed(2) + ' ' + a.tracks.filter(t => /Greatsword|RightHand_|Object001/i.test(t.name)).map(t => t.name.replace(/mixamorig/, '') + 'x' + t.times.length).join(' '));
  out.rig = Object.keys(e.rig || {}).join(','); out.rigSword = e.rig && e.rig.sword ? e.rig.sword.name : null; return JSON.stringify(out, null, 1); });
