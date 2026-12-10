// Loads the artifact build (base64 asset loaders) from a pub folder: AV_ROOT=<pubDir> node pubcheck.js out.png [query]
const { open } = require('./lib');
(async () => { const { b, p, errs, step, shot } = await open({ page: 'index.html', query: process.argv[3] || '?fixed' });
  await p.evaluate(() => { __dbg.ui.begin(false); }); await step(60, 1 / 30); await shot(process.argv[2] || 'pub.png'); console.log('errors', errs.length); await b.close(); })();
