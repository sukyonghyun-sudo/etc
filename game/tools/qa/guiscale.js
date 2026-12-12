// Interface scale (12-12, audit item): at 1280x720 and each interface size, the HUD boxes that overlap (life/mana numbers, bars, action bar,
// potion, menu buttons, minimap, buffs, feed), a screenshot, and a toast fired with the bag open (which draws on top).
// usage: node guiscale.js [out] [w=1280] [h=720] [scales=1,1.2,1.3]
const { open } = require('./lib'); const O = process.argv[2] || 'D:/claude-work/ashen-vale/_qa/review/uiscale/', W = +(process.argv[3] || 1280), Hh = +(process.argv[4] || 720), SC = (process.argv[5] || '1,1.2,1.3').split(',').map(Number);
require('fs').mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq', width: W, height: Hh });
  await p.evaluate(() => localStorage.clear()); await step(5); await p.evaluate(() => document.getElementById('tnew').click()); await p.waitForTimeout(400); await p.evaluate(() => { const c = document.getElementById('cfy'); if (c && c.offsetParent) c.click(); }); await step(20);
  await p.evaluate(() => { __dbg.holdWaves(); __dbg.ui.addBuff('bless', 60); __dbg.ui.addBuff('regen', 5); });
  for (const s of SC) { await p.evaluate(s => { const i = [...document.querySelectorAll('#p-set input[type=range]')]; __dbg.ui.open('set'); }, s);
    await p.evaluate(s => { const r = [...document.querySelectorAll('#setb .row')].find(x => x.firstChild.textContent === '인터페이스 크기'); const i = r.querySelector('input[type=range]'); i.value = s; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); __dbg.ui.close('set'); }, s);
    await step(6); await p.waitForTimeout(500);
    const r = await p.evaluate(() => { const sel = ['#ghp', '#gmp', '#ghv', '#gmv', '#vit', '#lvl', '#xp', '#xpt', '.slots', '#pot', '#menu', '#mbar', '#mini', '#minimap', '#buffs', '#feed', '#quest', '#qtrack', '#wave'];
      const boxes = []; for (const q of sel) for (const el of document.querySelectorAll(q)) { if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') continue; const b = el.getBoundingClientRect(); if (b.width < 2 || b.height < 2) continue; boxes.push({ q: q + (el.id ? '' : '.' + el.className.split(' ')[0]), b: [b.left, b.top, b.right, b.bottom].map(Math.round) }); }
      const ov = []; const inside = (a, c) => a.b[0] >= c.b[0] && a.b[1] >= c.b[1] && a.b[2] <= c.b[2] && a.b[3] <= c.b[3];
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const A = boxes[i], B = boxes[j]; const x = Math.min(A.b[2], B.b[2]) - Math.max(A.b[0], B.b[0]), y = Math.min(A.b[3], B.b[3]) - Math.max(A.b[1], B.b[1]); if (x > 1 && y > 1 && !inside(A, B) && !inside(B, A)) ov.push(A.q + ' x ' + B.q + ' ' + x + 'x' + y); }
      const off = boxes.filter(B => B.b[0] < 0 || B.b[1] < 0 || B.b[2] > innerWidth || B.b[3] > innerHeight).map(B => B.q + ' ' + B.b);
      return { ui: getComputedStyle(document.documentElement).getPropertyValue('--ui'), ov, off, boxes: boxes.map(B => B.q + ' ' + B.b.join(',')) }; });
    console.log('scale', s, '--ui', r.ui, '| overlaps:', r.ov.join(' ; ') || 'none', '| off screen:', r.off.join(' ; ') || 'none'); if (s === SC[SC.length - 1]) console.log(r.boxes.join('\n'));
    await p.screenshot({ path: O + `hud_${s}.png` });
    await p.evaluate(() => __dbg.ui.open('skill')); await step(4); await p.evaluate(() => __dbg.ui.toast('업적', '테스트 알림 — 창 위에 보여야 함')); await p.waitForTimeout(700);
    const t = await p.evaluate(() => { const ts = document.querySelector('#toast .ts'); if (!ts) return 'no toast'; const P = document.getElementById('p-skill'), tb = ts.getBoundingClientRect(), pb = P.getBoundingClientRect(); const ov = Math.min(tb.right, pb.right) > Math.max(tb.left, pb.left) && Math.min(tb.bottom, pb.bottom) > Math.max(tb.top, pb.top); return { overPanel: ov, toastZ: +getComputedStyle(document.getElementById('toast')).zIndex, panelLayerZ: +getComputedStyle(document.getElementById('ov')).zIndex, inHud: !!ts.closest('#hud') }; });
    console.log('  toast with the skills panel open', JSON.stringify(t)); await p.screenshot({ path: O + `toast_${s}.png` }); await p.evaluate(() => __dbg.ui.close('skill')); await p.waitForTimeout(3600); await step(4); }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
