// The offline single file opened straight from disk (file://, as a double-click does), with every network request blocked. usage: node goffline.js file.html out.png
const { chromium } = require('playwright-core');
(async () => { const f = process.argv[2], out = process.argv[3]; const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }); const net = [];
  await ctx.route(u => /^https?:/.test(u.href), r => { net.push(r.request().url()); r.abort(); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
  const t0 = Date.now(); await p.goto('file:///' + f.replace(/\\/g, '/')); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 }); console.log('ready in', ((Date.now() - t0) / 1000).toFixed(1), 's');
  await p.waitForTimeout(4000); await p.screenshot({ path: out });
  await p.evaluate(() => { __dbg.ui.begin(false); }); await p.keyboard.down('d'); await p.waitForTimeout(1500); await p.keyboard.up('d'); await p.mouse.click(640, 360); await p.waitForTimeout(800); await p.screenshot({ path: out.replace('.png', '_play.png') });
  console.log('errors', errs.length, errs.slice(0, 4).join(' / '), '| network requests', net.length, net.slice(0, 3).join(' ')); await b.close(); })();
