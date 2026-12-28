// R150: when the picture may be made softer. A crowd that costs the script (or one slow moment, or a phone that draws 30 a second to save power) must not cost sharpness; a graphics chip that cannot keep up still may.
const { open } = require('./lib');
(async () => { const { b, p, errs } = await open({ query: '?fixed&nostart&touch' + (process.argv[2] || ''), width: 390, height: 844, ctxOpts: { deviceScaleFactor: 3, isMobile: true, hasTouch: true } });
  const r = await p.evaluate(() => { const T = window.__res.tick, o = {}; let lo; const run = (ms, cpu, n) => { let m = 9; for (let i = 0; i < n; i++) m = Math.min(m, T(typeof ms === 'function' ? ms() : ms, cpu, 1)); return m; };
    run(16.7, 5, 1200); o.start = T(16.7, 5, 1); o.crowd = run(26, 22, 1800); run(16.7, 5, 600); o.hitch = (run(120, 8, 3), run(16.7, 5, 120)); run(16.7, 5, 900);
    // a chip that needs time by the pixel: 24 ms at the full size
    const f2 = T(16.7, 5, 1); let q = f2; for (let i = 0; i < 1500; i++) q = T(Math.max(16.7, 26 * (q / f2) ** 2), 5, 1); o.gpu = [f2, q];
    run(16.7, 5, 60 * 60);
    let soft = 0; const full = T(16.7, 5, 1); for (let i = 0; i < 30 * 600; i++) if (T(33.3, 6, 1) < full - 0.01) soft++; o.saver = +(soft / 30).toFixed(1); run(16.7, 5, 120 * 60); return o; });
  const ok = r.crowd >= r.start - 0.01 && r.hitch >= r.start - 0.01 && r.saver < 15 && r.gpu[1] < r.gpu[0] && !errs.length;
  console.log(ok ? 'PASS' : 'FAIL', JSON.stringify(r), 'errors', errs.length); await b.close(); process.exit(ok ? 0 : 1); })();
