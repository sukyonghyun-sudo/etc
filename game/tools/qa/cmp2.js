const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const n of process.argv.slice(2)) { const p = await b.newPage({ viewport: { width: 900, height: 420 } }); p.on('pageerror', e => console.log(n, 'err', e.message));
    await p.goto(`http://localhost:8766/scene/cmp2.html?m=props_bak/${n}.glb,simp_${n}.glb`); await p.waitForFunction(() => window.__done, null, { timeout: 200000 });
    await p.screenshot({ path: `/tmp/claude-0/s/912867456068/scratchpad/cmp2_${n}.png` }); console.log('done', n); await p.close(); }
  await b.close(); })();
