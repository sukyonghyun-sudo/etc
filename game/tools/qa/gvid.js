// Every-frame capture of the game for a report video (30 fps game time). usage: node gvid.js outDir frames [query] [w] [h]
const { open } = require('./lib'); const fs = require('fs'); const [, , out, NF = '240', Q = '?fixed&hq&auto', W = '1280', H = '720'] = process.argv; fs.mkdirSync(out, { recursive: true });
(async () => { const { b, p, errs, step } = await open({ query: Q, width: +W, height: +H }); await step(90);
  for (let i = 0; i < +NF; i++) { await step(1); await p.screenshot({ path: `${out}/f${String(i).padStart(4, '0')}.jpg`, quality: 88, type: 'jpeg' }); }
  console.log('errors', errs.length, errs.slice(0, 3).join(' / ')); await b.close(); })();
