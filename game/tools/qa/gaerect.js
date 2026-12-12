// Panel boxes on a phone (12-12 UI A+E): where each panel sits against the screen edges. usage: node gaerect.js [w] [h]
const { open } = require('./lib'); const W = +(process.argv[2] || 390), H = +(process.argv[3] || 844);
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&mob&touch&nostart', width: W, height: H, ctxOpts: { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } }); await step(30);
  for (const k of ['inv', 'skill', 'pause', 'char', 'quest', 'map']) { await p.evaluate(k => document.querySelector(`.mb[data-p="${k}"]`) ? document.querySelector(`.mb[data-p="${k}"]`).click() : window.__dbg.ui && 0, k); await step(20); await p.waitForTimeout(300);
    const r = await p.evaluate(k => { const e = document.getElementById('p-' + k), q = e.getBoundingClientRect(); return { open: e.classList.contains('open'), t: Math.round(q.top), b: Math.round(innerHeight - q.bottom), l: Math.round(q.left), r: Math.round(innerWidth - q.right), fit: getComputedStyle(e).getPropertyValue('--fit') }; }, k);
    console.log(k, JSON.stringify(r)); await p.evaluate(() => document.querySelectorAll('.panel.open [data-close]').forEach(x => x.click())); await step(10); }
  console.log('errors', errs.length); await b.close(); })();
