// R192 (K189): a level gained in a fight is told in the corner, not across the fight.  node glvup.js ["&query"]   PH=1 phone
const { open } = require('./lib'); const PH = process.env.PH;
(async () => { const q = process.argv[2] || ''; const { b, p, errs } = await open({ query: '?fixed&nosave&nostart&nohint&sky=0' + (PH ? '&touch' : '') + q, width: PH ? 844 : 1280, height: PH ? 390 : 720, ctxOpts: PH ? { deviceScaleFactor: 1, isMobile: true, hasTouch: true } : {} });
  await p.evaluate(() => { const D = __dbg, U = D.ui, P = D.player; if (U.title) U.begin(false); D.holdWaves(1e9); for (const e of D.enemies.splice(0)) e.remove(); __step(60, 1 / 60); window.__E = D.spawnEnemy('digger'); __E.hp = __E.maxHp = 1e6; __E.cd = 99; __E.pos.set(P.pos.x + 4, 0, P.pos.z); __step(5, 1 / 60); __dbg.ui.gainXP(120); });
  const see = () => p.evaluate(() => { const r = e => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; }, W = innerWidth, H = innerHeight, lv = document.querySelector('.lvup.on'), ts = document.querySelector('#toast .ts'); let mid = false, lap = 0;
    if (lv) { const a = r(lv); mid = a[0] < W * .7 && a[2] > W * .32 && a[1] < H * .8; for (const e of document.querySelectorAll('.vh,.vbar,.xp,#mm .zone small,#ab .sk')) { const q = r(e); if (q[2] - q[0] < 1) continue; const d = Math.min(a[2] - q[0], q[2] - a[0], a[3] - q[1], q[3] - a[1]); if (d > lap) lap = d; } }
    return { lv: lv?.textContent || '', ts: ts?.textContent || '', mid, lap: Math.round(lap), flare: !!document.querySelector('.lvl.up'), n: document.querySelector('.lvl').textContent.trim(), dot: !!document.querySelector('.mb.skl.on') }; });
  await p.waitForTimeout(500); await p.evaluate(() => __step(3, 1 / 60)); const f = await see();
  await p.waitForTimeout(5000); await p.evaluate(() => __step(3, 1 / 60)); const g = await see();
  // nobody near: the large card, as before
  await p.evaluate(() => { __E.remove(); __dbg.enemies.length = 0; __dbg.ui.gainXP(5000); }); await p.waitForTimeout(400); await p.evaluate(() => __step(3, 1 / 60)); const h = await see();
  const bad = []; if (f.ts) bad.push('card over the fight: ' + f.ts); if (!/레벨 2/.test(f.lv) || !f.flare) bad.push('no sign in the corner'); if (f.mid) bad.push('sign in the middle'); if (f.lap > 3) bad.push('sign lies ' + f.lap + ' px over the bars'); if (!f.dot) bad.push('skill button without its mark');
  if (g.lv || g.flare) bad.push('sign stays'); if (g.n !== '2') bad.push('level ' + g.n); if (!/레벨/.test(h.ts)) bad.push('no card in the calm'); if (errs.length) bad.push(errs[0]);
  console.log(JSON.stringify(f), JSON.stringify(h)); console.log(bad.length ? 'FAIL ' + bad.join(' | ') : 'PASS'); await b.close(); process.exit(bad.length ? 1 : 0); })();
