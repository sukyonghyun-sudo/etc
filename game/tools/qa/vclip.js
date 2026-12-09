const { chromium } = require('playwright');
(async () => { const [, , out, models, clip, times = '0.2,0.5,0.8', w = '1400', h = '560'] = process.argv;
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h } }); p.on('pageerror', e => console.log('ERR', e.message));
  const ms = models.split(','); await p.goto(`http://localhost:8766/game/viewer.html?m=${models}&dir=${process.env.VDIR||'hero/'}&a=${ms.map(() => clip).join(',')}`); await p.waitForFunction(() => window.__ready, null, { timeout: 240000 });
  const T = times.split(',').map(Number); let prev = 0; const shots = [];
  for (const t of T) { await p.evaluate(n => window.__step(n), Math.max(0, Math.round((t - prev) * 30))); prev = t; const f = out.replace('.png', `_${t}.png`); await p.screenshot({ path: f }); shots.push(f); }
  console.log(shots.join(' ')); await b.close(); })();
