// Title screen buttons with the A+E style (12-12): every visible title button is pressed in turn and must open its screen or start play. usage: node gaetitle.js outDir
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2]; fs.mkdirSync(O, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: '?fixed', width: 1280, height: 720 }); await step(6); await p.screenshot({ path: O + 'title.png' });
  const L = await p.$$eval('#title button, #title .btn', bs => bs.filter(b => b.offsetParent).map((b, i) => b.textContent.trim())); L.sort((a, c) => (a === '새 게임') - (c === '새 게임')); console.log('title buttons', JSON.stringify(L));
  for (const t of L) { const r = await p.evaluate(t => { const b = [...document.querySelectorAll('#title button, #title .btn')].find(b => b.offsetParent && b.textContent.trim() === t); if (!b) return 'gone'; b.click(); return 'ok'; }, t); await step(15); await p.waitForTimeout(300);
    const st = await p.evaluate(() => ({ title: document.body.classList.contains('title'), open: [...document.querySelectorAll('.panel.open')].map(e => e.id), gal: !!document.querySelector('#gal') && getComputedStyle(document.querySelector('#gal')).display !== 'none' }));
    await p.screenshot({ path: O + 'tb_' + L.indexOf(t) + '.png' }); console.log(t, r, JSON.stringify(st));
    if (!st.title) break; await p.keyboard.press('Escape'); await step(10); await p.evaluate(() => document.querySelectorAll('.panel.open [data-close]').forEach(x => x.click())); await step(10); }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
