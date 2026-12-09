// Scene triangle budget: which meshes cost the most (instances x triangles), and how much of it casts shadows
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.on('pageerror', e => console.log('ERR:', e.message));
  await p.goto(`http://localhost:8766/game/index.html?fixed&low${process.argv[2] || ''}`); await p.waitForFunction(() => window.__ready, null, { timeout: 600000 });
  const r = await p.evaluate(() => { const { THREE } = __dbg; const S = __dbg.scene || __dbg.player.root.parent; const G = new Map(); let tot = 0, sh = 0;
    S.traverse(m => { if (!m.isMesh && !m.isInstancedMesh) return; if (!m.visible) return; const g = m.geometry; const t = (g.index ? g.index.count : g.attributes.position.count) / 3 * (m.isInstancedMesh ? m.count : 1);
      let n = m, lab = ''; for (let q = 0; q < 4 && n; q++) { if (n.name) lab += n.name.slice(0, 14) + '<'; n = n.parent; } lab += (m.isInstancedMesh ? ' INST' + m.count : '') + ' ' + (m.material?.name || '') + ' ' + (m.material?.map?.image?.src || m.material?.map?.name || '').slice(-24) + ' @' + m.getWorldPosition(new THREE.Vector3()).toArray().map(v => v.toFixed(0)).join(','); const k = g.uuid; const e = G.get(k) || { lab: (lab || m.type).slice(0, 110), t1: t, n: 0, tot: 0, cast: m.castShadow }; e.n++; e.tot += t; G.set(k, e); tot += t; if (m.castShadow) sh += t; });
    return { tot, sh, top: [...G.values()].sort((a, b) => b.tot - a.tot).slice(0, 30) }; });
  console.log('total', Math.round(r.tot), 'shadowcast', Math.round(r.sh)); for (const e of r.top) console.log(e.lab.padEnd(60), String(Math.round(e.t1)).padStart(7), 'x', String(e.n).padStart(3), '=', String(Math.round(e.tot)).padStart(8), e.cast ? 'cast' : '');
  await b.close(); })();
