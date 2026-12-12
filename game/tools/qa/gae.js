// UI style A+E check (12-12 22:30): the title screen, then in play each panel opened by its own button (inventory, skills, settings, menu), on a PC
// window and on a phone in landscape and portrait; one shot each, panel fade finished. usage: node gae.js outDir
const { open } = require('./lib'); const fs = require('fs'); const O = process.argv[2]; fs.mkdirSync(O, { recursive: true });
const runs = [['pc', { query: '?fixed&nostart', width: 1280, height: 720 }], ['ph', { query: '?fixed&mob&touch&nostart', width: 844, height: 390, ctxOpts: { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } }],
  ['pp', { query: '?fixed&mob&touch&nostart', width: 390, height: 844, ctxOpts: { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } }]];
(async () => { for (const [tag, o] of runs) { const { b, p, errs, step } = await open(o); await step(4);
    await p.screenshot({ path: `${O}${tag}_title.png` });
    const btns = await p.$$eval('#title button', bs => bs.filter(b => b.offsetParent).map(b => b.textContent.trim())); console.log(tag, 'title buttons', JSON.stringify(btns));
    await p.evaluate(() => { const b = [...document.querySelectorAll('#title button')].find(b => b.offsetParent && /새|시작/.test(b.textContent)); b && b.click(); }); await step(30);
    for (const k of ['inv', 'skill', 'pause']) { await p.evaluate(k => document.querySelector(`.mb[data-p="${k}"]`).click(), k); await step(20); await p.waitForTimeout(350);
      const open1 = await p.evaluate(k => { const e = document.getElementById('p-' + k); return !!e && e.classList.contains('open'); }, k);
      await p.screenshot({ path: `${O}${tag}_${k}.png` }); console.log(tag, k, 'open', open1);
      if (k === 'pause') { await p.evaluate(() => document.querySelector('#p-pause [data-open="set"]').click()); await step(20); await p.waitForTimeout(350);
        console.log(tag, 'set open', await p.evaluate(() => document.getElementById('p-set').classList.contains('open'))); await p.screenshot({ path: `${O}${tag}_set.png` }); }
      await p.keyboard.press('Escape'); await step(10); await p.evaluate(() => document.querySelectorAll('.panel.open [data-close]').forEach(x => x.click())); await step(10); }
    console.log(tag, 'errors', errs.length, errs.slice(0, 3)); await b.close(); } })();
