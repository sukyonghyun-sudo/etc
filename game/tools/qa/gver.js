const { open } = require('./lib');
(async () => { const { b, p } = await open({ query: '?auto&hq' }); await p.evaluate(() => { const P = __dbg.player; P.maxHp = P.hp = 1e7; }); await p.waitForTimeout(12000);
  const r = await p.evaluate(() => new Promise(res => { const v = new Map(), ch = {}; let n = 0, lights = [], objs = 0, auto = 0;
    const f = () => { const L = []; objs = 0; auto = 0; __dbg.scene.traverse(o => { objs++; if (o.matrixAutoUpdate) auto++; if (o.isLight) L.push(o.visible ? (o.castShadow ? 'S' : 'v') : '-'); if (!o.material) return; for (const m of [].concat(o.material)) { const old = v.get(m); if (old !== undefined && old !== m.version) { const k = (m.name || m.type) + '|' + (o.name || o.type); ch[k] = (ch[k] || 0) + 1; } v.set(m, m.version); } });
      lights.push(L.join('')); if (++n < 60) requestAnimationFrame(f); else res({ ch, lightStates: [...new Set(lights)].length, lights: lights[0], objs, auto, calls: __dbg.renderer.info.render.calls, progs: __dbg.renderer.info.programs.length }); }; requestAnimationFrame(f); }));
  console.log(JSON.stringify(r, null, 1).slice(0, 2500)); await b.close(); })();
