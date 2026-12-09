const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://localhost:8766/atest/index.html');
  for (const n of ['whoosh', 'hit', 'clang', 'flesh', 'hurt', 'groan', 'die', 'step', 'stomp', 'boom', 'roar', 'crack', 'cast', 'fire', 'bell']) console.log(JSON.stringify(await p.evaluate(n => measure(n), n)));
  console.log(JSON.stringify(await p.evaluate(() => measure('amb', 6))));
  await b.close(); })();
