// Music loop check: seek near the end, the song fades out, wraps to the top and fades back in.
const { open } = require('./lib');
(async () => { const { b, p, errs } = await open({ query: '?fixed', width: 640, height: 360 }); await p.mouse.click(320, 200); await p.waitForTimeout(2500);
  const r = await p.evaluate(async () => { const M = __dbg.MUS, s = []; M.el.playbackRate = 16; for (let i = 0; i < 34; i++) { await new Promise(r => setTimeout(r, 400)); s.push(M.el.currentTime.toFixed(1) + ':' + M.g.gain.value.toFixed(2)); } return s; });
  console.log(r.join(' ')); console.log('errors', errs.length); await b.close(); })();
