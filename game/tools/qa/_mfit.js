const { open } = require('./lib');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&bonegear' + (process.argv[2] || ''), width: 400, height: 300 }); await step(5);
  const f = await p.evaluate(() => JSON.stringify(__dbg.MANT && __dbg.MANT.fitInfo));
  console.log(f && f.replace(/(\d\.\d\d)\d+/g, '$1')); console.log('errors', errs.length, errs.slice(0, 2)); await b.close(); })();
