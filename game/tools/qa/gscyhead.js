// The head in the scythe swings (12-12 user DM 20:54 "in the gallery the head sometimes turns another way in the scythe attacks"): the gallery hero with a
// war scythe doing each move; every 2 frames the head's turn against the body's facing (yaw / pitch / roll, degrees, from standing) and the chest's, plus shots.
// usage: node gscyhead.js outDir [query] [weapon label]
const { open } = require('./lib'); const fs = require('fs'); const [, , O, Q, WL] = process.argv; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: Q || '?fixed&hq', width: 700, height: 800 });
  await step(8); await p.click('#tgal'); await step(10); await p.addStyleTag({ content: '#gal{opacity:0!important;pointer-events:none!important}' }); await p.evaluate(() => { __dbg.gal.auto = false; });
  const setTo = async (k, l) => { for (let i = 0; i < 14; i++) { const v = await p.$eval(`#gbody .g-row:has([data-gs="${k}"]) .g-v`, e => e.textContent); if (v === l) return; await p.evaluate(k => document.querySelector(`[data-gs="${k}"][data-d="1"]`).click(), k); await step(1); } throw new Error('no ' + l); };
  if (process.env.HELM) await setTo('helm', process.env.HELM); await setTo('weapon', WL || '전쟁 낫'); await p.evaluate(() => { const G = __dbg.gal; G.yaw = G.ry + 0.35; G.pitch = 0.25; G.dist = 3.4; G.sx = G.sy = 0; }); await step(10);
  const ang = () => p.evaluate(() => { const T = __dbg.THREE, P = __dbg.player, r = P.rig; P.model.updateMatrixWorld(true);
    const qr = new T.Quaternion(); P.root.getWorldQuaternion(qr); const qi = qr.clone().invert(); const rel = o => { const q = new T.Quaternion(); o.getWorldQuaternion(q); return qi.clone().multiply(q); };
    return { h: rel(r.head).toArray(), c: rel(r.chest).toArray() }; });
  const rest = await ang();
  const moves = await p.$$eval('[data-gm]', bs => bs.map(b => [b.dataset.gm, b.textContent])).then(m => m.filter(([k]) => k[0] === 'a' || k[0] === 's'));
  const out = [];
  for (const [m, l] of moves) { await p.evaluate(m => document.querySelector(`[data-gm="${m}"]`).click(), m); const rows = [];
    for (let f = 0; f < 40; f++) { await step(2); const a = await ang();
      const d = await p.evaluate(([a, r]) => { const T = __dbg.THREE; const e = (x, x0) => { const q = new T.Quaternion(...x).multiply(new T.Quaternion(...x0).invert()); const E = new T.Euler().setFromQuaternion(q, 'YXZ'); return [E.y, E.x, E.z].map(v => Math.round(v * 57.3)); };
        return { h: e(a.h, r.h), c: e(a.c, r.c) }; }, [a, rest]);
      rows.push(d); if (f % 4 === 1) { const c = await p.evaluate(() => { const D = __dbg, v = new D.THREE.Vector3().setFromMatrixPosition(D.player.rig.head.matrixWorld).project(D.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; });
        await p.screenshot({ path: O + m + '_' + String(f).padStart(2, '0') + '.png', clip: { x: Math.max(0, Math.min(700 - 240, c[0] - 120)), y: Math.max(0, Math.min(800 - 260, c[1] - 100)), width: 240, height: 260 } }); } }
    const mx = k => [0, 1, 2].map(i => Math.max(...rows.map(r => Math.abs(r[k][i]))));
    const hc = Math.max(...rows.map(r => Math.abs(r.h[0] - r.c[0])));
    console.log(m, l, '| head yaw/pitch/roll max', mx('h').join('/'), '| chest', mx('c').join('/'), '| head yaw minus chest yaw max', hc); out.push({ m, rows }); await step(30); }
  fs.writeFileSync(O + 'angles.json', JSON.stringify(out)); console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
