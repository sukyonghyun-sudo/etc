// Background music check (12-13): after the first click the song plays on its own bus, the 음악 음량 slider sets that bus, ?nomusic leaves it off.
// usage: node gmusic.js [query]
const { open } = require('./lib');
(async () => { const { b, p, errs, step } = await open({ query: process.argv[2] || '?fixed', width: 960, height: 540 });
  await p.mouse.click(480, 300); await p.waitForTimeout(2500); await step(10);
  const r = await p.evaluate(async () => { const M = __dbg.MUS, AC = __dbg.AC; if (!M) return { mus: null, ac: !!AC };
    const t0 = M.el.currentTime; await new Promise(r => setTimeout(r, 1500)); const t1 = M.el.currentTime;
    const S = __dbg.ui.SETTINGS || null; return { paused: M.el.paused, adv: +(t1 - t0).toFixed(2), dur: +M.el.duration.toFixed(1), gain: +M.g.gain.value.toFixed(2), bus: +AC._mug.gain.value.toFixed(2), src: M.el.src.split('/').slice(-2).join('/') }; });
  console.log(JSON.stringify(r));
  // the slider: open settings, find the 음악 음량 row, move it to 0.2
  const s = await p.evaluate(() => { __dbg.ui.open('set'); const rows = [...document.querySelectorAll('#set input[type=range], .pn input[type=range]')]; const lab = [...document.querySelectorAll('*')].find(e => e.children.length === 0 && e.textContent.trim() === '음악 음량');
    const row = lab && lab.closest('.row, .srow, div'); const i = row && (row.querySelector('input[type=range]') || row.parentElement.querySelector('input[type=range]')); if (!i) return { found: false, n: rows.length };
    i.value = 0.2; i.dispatchEvent(new Event('input')); return { found: true, bus: +__dbg.AC._mug.gain.value.toFixed(2), visible: !!(i.offsetWidth || i.offsetHeight) }; });
  console.log('slider', JSON.stringify(s)); console.log('errors', errs.length, errs.slice(0, 3).join(' / ')); await b.close(); })();
