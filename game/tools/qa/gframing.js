// R169 (K168): a giant stands round the hero, eight ways and three distances; when the camera has settled, where are the hero's head and feet and the giant's head on the screen?
// node game/tools/qa/gframing.js [query] [picture folder]    "&camfeet" is as it was.   FAIL: on a phone held sideways the hero's head is under the readings (above 26 %) in any place, on any screen his feet are below 84 %,
// or the giant's head is off the top with the giant nearer than 5 m on the near side, or an error
const { open } = require('./lib'); const fs = require('fs'); const Q = process.argv[2] || '', O = process.argv[3] || ''; if (O) fs.mkdirSync(O, { recursive: true });
const SCR = [['pc', 1280, 720, 0], ['land', 844, 390, 1], ['up', 390, 844, 1]], G = [['ghoul', 'ghoulking'], ['bloat', 'gbloat']];
(async () => { let bad = 0; for (const [nm, w, h, t] of SCR) { const { b, p, errs, step } = await open({ query: '?fixed&hq&nostart&nohint' + (t ? '&touch' : '') + Q, width: w, height: h, ctxOpts: t ? { deviceScaleFactor: 2, isMobile: true, hasTouch: true } : {} }); await step(30);
  for (const [kind, id] of G) { const hg = await p.evaluate(([k, id]) => { window.E = __dbg.spawnEnemy(k, id); return E ? E.hgt : 0; }, [kind, id]); if (!hg) { console.log(kind, 'not here'); bad++; continue; }
    for (let i = 0; i < 40; i++) { await step(15); if (!await p.evaluate(() => document.body.classList.contains('cine'))) break; }
    const R = []; for (const d of [2, 4.5, 7]) for (let a = 0; a < 8; a++) { const r = await p.evaluate(([d, a]) => { const D = __dbg, H = D.player, c = D.camera, q = a * Math.PI / 4; if (!window.P0) window.P0 = H.pos.clone(); let s = [0, 0, 0], n = 0;
        for (let i = 0; i < 120; i++) { H.pos.copy(P0); H.hp = H.maxHp; E.pos.set(P0.x + Math.sin(q) * d, 0, P0.z + Math.cos(q) * d); __step(1); if (i < 100) continue; const y = (o, h) => { const v = o.clone(); v.y += h; v.project(c); return 0.5 - v.y * 0.5; }; s[0] += y(H.pos, 1.9); s[1] += y(H.pos, 0); s[2] += y(E.pos, E.hgt); n++; }
        return s.map(v => v / n); }, [d, a]); R.push([d, a, ...r]); if (O && d < 5 && !(a % 4)) await p.screenshot({ path: `${O}/${nm}_${id}_${d}_${a}.jpg`, type: 'jpeg', quality: 85 }); }
    const f = R.filter(r => nm === 'land' && r[2] < 0.26 || r[3] > 0.84 || r[0] < 5 && (r[1] < 3 || r[1] > 5) && r[4] < 0); if (f.length) bad++; const mm = i => { const v = R.map(r => r[i]); return Math.min(...v).toFixed(2) + '..' + Math.max(...v).toFixed(2); }, near = R.filter(r => r[0] < 5 && (r[1] < 2 || r[1] > 6));
    console.log((f.length ? 'FAIL ' : 'ok   ') + nm.padEnd(5), id.padEnd(10), hg.toFixed(1), 'm  hero head', mm(2), ' feet', mm(3), ' giant head: near side', near.map(r => r[4].toFixed(2)).join(' '), '| off the top in', R.filter(r => r[4] < 0).length, 'of', R.length, f.length ? JSON.stringify(f.map(r => r.map(v => +v.toFixed(2)))) : '');
    await p.evaluate(() => { const D = __dbg, i = D.enemies.indexOf(E); if (i >= 0) D.enemies.splice(i, 1); E.alive = false; E.root.removeFromParent(); }); }
  if (errs.length) { bad++; console.log('errors', errs.length, errs[0]); } await b.close(); }
  console.log(bad ? 'FAIL' : 'PASS'); })();
