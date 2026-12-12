// Shader programs first compiled during play (12-12): after the start, spawns a mixed group and lists every program that appears, with the frame,
// the material and the object it was first drawn for. usage: node gnewprog.js [query-extra] [frames=300]
const { open } = require('./lib'); const QX = process.argv[2] || '', N = +(process.argv[3] || 300), KINDS = (process.argv[4] || 'ghoul,ghoul,ghoul,bloat,flagellant,digger').split(',');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' + QX });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(30);
  await p.evaluate(() => { const R = __dbg.renderer, seen = new Set(R.info.programs.map(x => x.id)); window.__np = []; let f = 0;
    const rb = R.renderBufferDirect; R.renderBufferDirect = function (cam, sc, g, m, o) { const n0 = R.info.programs.length; const r = rb.apply(this, arguments);
      if (R.info.programs.length !== n0 || R.info.programs.some(x => !seen.has(x.id))) for (const x of R.info.programs) if (!seen.has(x.id)) { seen.add(x.id); (window.__npo = window.__npo || []).push(o); window.__np.push({ f, prog: x.name, mat: m.type + (m.name ? ' "' + m.name + '"' : ''), obj: (o.name || o.type) + (o.parent ? ' in ' + (o.parent.name || o.parent.type) : ''), skin: !!o.isSkinnedMesh, inst: !!o.isInstancedMesh, ov: !!(sc && sc.overrideMaterial) }); }
      return r; }; window.__npf = () => f++; });
  await p.evaluate(K => { for (const k of K) try { __dbg.spawnEnemy(k); } catch (e) {} __dbg.player.maxHp = __dbg.player.hp = 1e7; }, KINDS);
  for (let i = 0; i < N; i += 10) { await step(10); await p.evaluate(() => { for (let j = 0; j < 10; j++) __npf(); }); }
  const np = await p.evaluate(() => __np); console.log('new programs', np.length); for (const x of np) console.log(JSON.stringify(x));
  console.log(await p.evaluate(() => (window.__npo || []).map(o => { const D = __dbg, hits = Object.keys(D).filter(k => { try { const v = D[k]; return v === o || (v && (v.mesh === o || v.im === o || (Array.isArray(v) && v.includes(o)))); } catch (e) { return false; } });
    const m = o.material, path = []; for (let x = o; x; x = x.parent) path.push((x.name || x.type).slice(0, 24) + (x.userData && Object.keys(x.userData).length ? '{' + Object.keys(x.userData).join('|') + '}' : '')); return JSON.stringify({ path: path.join(' < '), shadow: o.castShadow, alphaTest: m.alphaTest, side: m.side, mtype: m.type, geo: o.geometry.type, verts: o.geometry.attributes.position.count, count: o.count, color: m.color && m.color.getHexString(), emissive: m.emissive && m.emissive.getHexString(), rough: m.roughness, map: !!m.map, flat: m.flatShading, vc: m.vertexColors, instColor: !!o.instanceColor, dbg: hits }); }).join('\n')));
  console.log('errors', errs.length); await b.close(); })();
