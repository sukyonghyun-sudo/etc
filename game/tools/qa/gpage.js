// A report page checked in the browser (12-12): every filter button and the lightbox (open, next, previous, Esc) actually work, images load, no script
// errors; screenshots at desktop and phone width. Served from the repo through request interception (no server, no port). usage: node gpage.js <repo-relative page> [out]
const { chromium } = require('playwright-core'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..'), PG = process.argv[2], O = process.argv[3] || 'D:/claude-work/ashen-vale/_qa/review/page/'; fs.mkdirSync(O, { recursive: true });
const MIME = { html: 'text/html', js: 'text/javascript', css: 'text/css', jpg: 'image/jpeg', png: 'image/png' };
(async () => { const b = await chromium.launch({ channel: 'chrome', headless: true });
  for (const [vw, vh, tag] of [[1280, 900, 'desk'], [390, 844, 'phone']]) {
    const ctx = await b.newContext({ viewport: { width: vw, height: vh } });
    await ctx.route('http://av.test/**', r => { const f = path.join(ROOT, decodeURIComponent(new URL(r.request().url()).pathname)); if (fs.existsSync(f)) r.fulfill({ body: fs.readFileSync(f), contentType: MIME[f.split('.').pop()] || 'application/octet-stream' }); else r.fulfill({ status: 404, body: '' }); });
    await ctx.route(u => !u.href.startsWith('http://av.test/'), r => r.abort());
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://av.test/' + PG); await p.waitForTimeout(800); await p.screenshot({ path: O + tag + '_top.png' });
    const n = await p.evaluate(() => ({ figs: document.querySelectorAll('.grid figure').length, sections: document.querySelectorAll('section.style').length }));
    await p.click('#bar [data-s="E"]'); await p.click('#bar [data-c="skill"]'); await p.waitForTimeout(300);
    const vis = await p.evaluate(() => [...document.querySelectorAll('section.style figure')].filter(f => f.offsetParent).map(f => f.dataset.cap));
    await p.evaluate(() => document.querySelector('section.style:not(.hide)').scrollIntoView()); await p.waitForTimeout(400); await p.screenshot({ path: O + tag + '_filtered.png' });
    await p.click('#bar [data-s="all"]'); await p.click('#bar [data-c="inv"]'); await p.waitForTimeout(200);
    const vis2 = await p.evaluate(() => [...document.querySelectorAll('section.style figure')].filter(f => f.offsetParent).length);
    await p.click('#bar [data-c="all"]'); await p.waitForTimeout(200);
    await p.evaluate(() => document.querySelector('section.style[data-s="B"] figure').scrollIntoView()); await p.click('section.style[data-s="B"] figure'); await p.waitForTimeout(700);
    const c1 = await p.textContent('#lbc'); await p.screenshot({ path: O + tag + '_lightbox.png' });
    await p.click('#lbn'); await p.waitForTimeout(300); const c2 = await p.textContent('#lbc'); await p.keyboard.press('ArrowLeft'); const c3 = await p.textContent('#lbc');
    await p.keyboard.press('Escape'); const closed = await p.evaluate(() => !document.getElementById('lb').classList.contains('on'));
    await p.evaluate(() => window.scrollTo(0, 1e6)); await p.waitForTimeout(1500);
    const bad = await p.evaluate(() => [...document.images].filter(i => i.complete && i.naturalWidth === 0).map(i => i.src));
    console.log(tag, JSON.stringify(n), '| E+skill shows', vis, '| inv filter shows', vis2, '| lightbox', c1, '->', c2, '->', c3, 'closed', closed, '| broken images', bad.length, bad.slice(0, 3), '| errors', errs.length, errs.slice(0, 2));
    await ctx.close(); }
  await b.close(); })();
