// R195: the digger's earth is earth (K192) and the crossbow blast goes out as smoke, not as a red balloon.  node game/tools/qa/gsoil.js [out dir]
//   clods and heap: finite, more than 300 faces, no NaN; on the picture the clods differ from the ground and are not black
//   blast, 0.5 s after it went off: of the pixels of the cloud few may be plain clear red.   Q=&soilold&coolold must FAIL.   PH=1 phone
const { open } = require('./lib'), O = process.argv[2], PH = !!process.env.PH;
(async () => { const { b, p, errs } = await open({ query: '?fixed&hq&nosave&nostart&nohint&sky=1' + (PH ? '&touch' : '') + (process.env.Q || ''), width: PH ? 844 : 1280, height: PH ? 390 : 720, ctxOpts: PH ? { deviceScaleFactor: 2, isMobile: true, hasTouch: true } : {} });
  const bad = [], grab = `window.GRAB=()=>{const D=__dbg;D.composer.render(0);const s=D.renderer.domElement,c=document.createElement('canvas');c.width=640;c.height=Math.round(640*s.height/s.width);const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(s,0,0,c.width,c.height);return x.getImageData(0,0,c.width,c.height);}`;
  await p.evaluate(grab);
  const c = await p.evaluate(() => { const D = __dbg, P = D.player; if (D.ui.title) D.ui.begin(false); D.holdWaves(1e9); for (const e of D.enemies.splice(0)) e.remove(); P.maxHp = P.hp = 1e7; __step(60);
    const e = D.spawnEnemy('digger'), E = D.enemies[D.enemies.length - 1]; E.maxHp = E.hp = 1e7; let n = 0, best = null;
    for (let i = 0; i < 500 && !best; i++) { P.hp = 1e7; if (!D.clods().length) E.pos.set(P.pos.x - 5.5, 0, P.pos.z + 1); __step(3, 1 / 60); const L = D.clods(); if (L.length && L[0].t / L[0].T > 0.4) best = L[0]; }
    if (!best) return { none: 1 };
    const on = GRAB(); best.g.visible = false; const off = GRAB(); best.g.visible = true; let k = 0, lum = 0, warm = 0; for (let i = 0; i < on.data.length; i += 4) { const d = Math.abs(on.data[i] - off.data[i]) + Math.abs(on.data[i + 1] - off.data[i + 1]) + Math.abs(on.data[i + 2] - off.data[i + 2]); if (d > 24) { k++; lum += on.data[i] * .3 + on.data[i + 1] * .59 + on.data[i + 2] * .11; warm += on.data[i] - on.data[i + 2]; } }
    const m = best.g.children[0], face = m.geometry.attributes.position.count / 3; D.bury(1.8); __step(6, 1 / 60); const H = P.mound; let nan = 0, tri = 0; H.traverse(o => { if (o.isMesh) { const a = o.geometry.attributes.position.array; tri += a.length / 9; for (const v of a) if (!isFinite(v)) nan++; } });
    const r = { px: k, lum: +(lum / Math.max(1, k)).toFixed(1), warm: +(warm / Math.max(1, k)).toFixed(1), face, nan, tri }; for (const e of D.enemies.splice(0)) e.remove(); return r; });
  if (O) await p.screenshot({ path: O + '/soil' + (PH ? 'P' : '') + '.jpg', type: 'jpeg', quality: 90 });
  if (c.none) bad.push('no throw seen'); else { if (c.face < 300) bad.push('faceted ' + c.face); if (c.nan) bad.push('NaN ' + c.nan); if (c.lum < 24) bad.push('black clods ' + c.lum); if (c.warm < 6) bad.push('no earth colour ' + c.warm); }
  const x = await p.evaluate(() => { const D = __dbg, P = D.player; __step(150); D.ui.EQ.weapon = { base: 'weapon', v: 30, rar: 2, name: 'x', aff: [], ilvl: 5 }; D.ui.recalc(); P.maxHp = P.hp = 1e7; __step(40); let s = 7; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const f = P.fwd(); D.spawnEnemy('knight'); const E = D.enemies[D.enemies.length - 1]; E.maxHp = E.hp = 1e7; E.pos.set(P.pos.x + f.x * 4, 0, P.pos.z + f.z * 4); __step(1); P.mana = P.mp = 1e6; D.press('s1'); __step(24); const out = [];
    for (let i = 0; i < 8; i++) { __step(6, 1 / 60); const a = GRAB().data; let red = 0; for (let j = 0; j < a.length; j += 4) if (a[j] > 70 && a[j] > a[j + 1] * 2.1 && a[j + 1] < 70) red++; out.push(red); } return out; });
  if (O) await p.screenshot({ path: O + '/blast' + (PH ? 'P' : '') + '.jpg', type: 'jpeg', quality: 90 });
  console.log(JSON.stringify(c), 'red px per 0.1 s', x.join(' ')); const late = x[3] + x[4] + x[5]; if (late > +(process.env.RED || 900)) bad.push('red balloon ' + late); if (errs.length) bad.push('errors ' + errs[0]);
  console.log(bad.length ? 'FAIL ' + bad.join('; ') : 'PASS', 'late', late); await b.close(); })();
