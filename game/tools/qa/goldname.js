// Items saved with English names (before the Korean names) come back with Korean ones (12-12): a save is written with English names on some items,
// the page reloaded, 이어하기 pressed; every name read back. Run twice gives the same names. usage: node goldname.js
const { open } = require('./lib');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed', width: 960, height: 600 });
  await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(10);
  const before = await p.evaluate(() => { const u = __dbg.ui; u.give(10, 0); const EN = ['Grim Visage', 'Rusted Chain Mail', 'Bone Grip', 'Ashen Stride', 'Coil of Dusk', 'Gravewarden Reliquary'];
    const items = u.INV.filter(Boolean); items.forEach((it, i) => { it._k = it.name; if (i < EN.length) it.name = EN[i]; });
    const d = { v: 1, PS: u.PS, INV: u.INV, EQ: Object.assign({}, u.EQ, { chest: Object.assign({}, u.EQ.chest, { name: 'Tattered Mail' }) }), wave: 1, seq: 5000, t: Date.now(), buf: [] };
    localStorage.setItem('ashenvale.save.v1', JSON.stringify(d)); window.__noSave = true; return items.map(it => [it.id, it.rar, it.base, it.leg || '', it.name, it._k]); });
  const read = async () => { await p.reload(); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 }); await step(5); await p.evaluate(() => { window.__noSave = true; document.getElementById('tcont').click(); }); await step(10);
    return p.evaluate(() => { const u = __dbg.ui; return { inv: u.INV.filter(Boolean).map(it => [it.id, it.name]), chest: u.EQ.chest && u.EQ.chest.name }; }); };
  const a = await read(); const c = await read();
  for (const [id, rar, base, leg, en, orig] of before) { const k = a.inv.find(x => x[0] === id); console.log(id, ['일반', '마법', '희귀', '전설'][rar], base, leg, '|', en, '->', k && k[1], '| was', orig); }
  console.log('chest', a.chest, '| same both loads', JSON.stringify(a) === JSON.stringify(c), '| any latin left', /[A-Za-z]/.test(JSON.stringify(a.inv.map(x => x[1])) + a.chest));
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
