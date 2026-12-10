// The game as served from its public address: loads, starts, runs, no errors. usage: node glive.js url out.png
const { chromium } = require('playwright-core');
(async () => { const [url, out] = process.argv.slice(2); const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('requestfailed', r => errs.push('failed ' + r.url()));
  const t0 = Date.now(); await p.goto(url); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 }); console.log('ready in', ((Date.now() - t0) / 1000).toFixed(1), 's');
  await p.evaluate(() => __dbg.ui.begin(false)); await p.keyboard.down('d'); await p.waitForTimeout(1500); await p.keyboard.up('d'); await p.mouse.click(640, 360); await p.waitForTimeout(2500); await p.screenshot({ path: out });
  console.log('errors', errs.length, errs.slice(0, 3).join(' / ')); await b.close(); })();
