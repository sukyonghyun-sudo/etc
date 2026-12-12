// Settings side tabs (UI A step 3, 12-12): each tab shows only its rows, every slider / switch / quality choice / footer button still works and is saved.
// usage: node gaeset.js outDir [phone]
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2]; fs.mkdirSync(O, { recursive: true }); const PH = process.argv[3];
(async () => { const { b, p, errs, step } = await open(PH ? { query: '?fixed&mob&touch&nostart', width: 390, height: 844, ctxOpts: { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } } : { query: '?fixed&nostart', width: 1280, height: 720 }); await step(20);
  await p.evaluate(() => __dbg.ui.open('set')); await step(15); await p.waitForTimeout(300);
  for (const g of ['snd', 'gfx', 'cmb', 'acc']) { await p.click(`#setb .st[data-g="${g}"]`); await step(2);
    const vis = await p.evaluate(() => [...document.querySelectorAll('#setb .row')].filter(r => r.offsetParent).map(r => r.firstChild.textContent)); console.log(g, JSON.stringify(vis));
    await p.screenshot({ path: `${O}${PH ? 'ph_' : ''}set_${g}.png` }); }
  // a switch and a slider in their tabs, read back from the saved settings
  await p.click('#setb .st[data-g="cmb"]'); const before = await p.evaluate(() => JSON.parse(localStorage.getItem('ashenvale.settings.v1') || '{}').nums);
  await p.evaluate(() => [...document.querySelectorAll('#setb .row')].find(r => r.firstChild.textContent === '피해 숫자 표시').querySelector('.tg').click()); await step(2);
  console.log('nums switch', before, '->', await p.evaluate(() => JSON.parse(localStorage.getItem('ashenvale.settings.v1') || '{}').nums));
  await p.click('#setb .st[data-g="snd"]'); const sl = await p.evaluate(() => { const r = [...document.querySelectorAll('#setb .row')].find(r => r.firstChild.textContent === '전체 음량'), q = r.querySelector('input').getBoundingClientRect(); return [q.left + q.width * 0.25, q.top + q.height / 2]; });
  await p.mouse.click(sl[0], sl[1]); await step(2); console.log('master after click at 25%', await p.evaluate(() => JSON.parse(localStorage.getItem('ashenvale.settings.v1') || '{}').master));
  await p.click('#setb .sfoot .btn.sm:not(.red)'); await step(2); console.log('defaults', await p.evaluate(() => JSON.parse(localStorage.getItem('ashenvale.settings.v1') || '{}').master));
  await p.click('#p-set .x'); await step(10); console.log('closed', !(await p.evaluate(() => document.getElementById('p-set').classList.contains('open'))));
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
