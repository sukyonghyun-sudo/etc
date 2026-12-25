// R90 (12-25 K61, K62): the first minute of a new player. When does the first wave begin: standing still, after the first steps, after talking to the Stone King, for someone who has struck a blow before;
// and on a phone no quest banner over the talk or the shop, but after it.   node game/tools/qa/gfirst.js [query]     "&firstold&toastold" must FAIL
const { open } = require('./lib'); const X = process.argv[2] || '';
(async () => { let bad = 0; const ck = (n, ok, v) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'BAD ', n, v); };
  const { b, p, errs, step } = await open({ query: '?fixed&touch' + X, width: 844, height: 390, ctxOpts: { hasTouch: true, isMobile: true } }); await step(5);
  const begin = async hints => { await p.evaluate(h => { if (h) localStorage.setItem('ashenvale.hints.v1', h); else localStorage.removeItem('ashenvale.hints.v1'); localStorage.removeItem('ashenvale.save.v1'); }, hints); await p.reload(); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 }); await step(5); await p.evaluate(() => __dbg.ui.begin(false)); await step(1); };
  const wait = async (max, act) => p.evaluate(([max, act]) => { let t = 0; const P = __dbg.player; while (t < max && __dbg.wave === 0) { if (act === 'walk' && t < 2) P.pos.x += 0.08; window.__step(1); t += 1 / 30; } return +t.toFixed(1); }, [max, act]);
  await begin(''); let t = await wait(40, ''); ck('stands still: first wave after 20 to 30 s', t > 20 && t < 30, t);
  await begin(''); t = await wait(40, 'walk'); ck('walks: first wave after 12 to 19 s', t > 12 && t < 19, t);
  await begin('{"move":1,"atk":1}'); t = await wait(40, ''); ck('has fought before: at once (under 3 s)', t < 3, t);
  await begin(''); await step(30); await p.evaluate(() => { __dbg.player.pos.set(-6, 0, -3); }); await step(3); await p.evaluate(() => __dbg.ui.talk()); await step(3); await p.waitForTimeout(700); await step(2);
  const T = () => p.evaluate(() => ({ dlg: !!document.querySelector('#p-dlg.open'), ts: [...document.querySelectorAll('.ts')].map(e => e.textContent.slice(0, 20)), wave: __dbg.wave })); let r = await T(); ck('phone: no banner over the talk', r.dlg && !r.ts.length, JSON.stringify(r)); await p.screenshot({ path: '_qa/audit/f_dlg.jpg', type: 'jpeg', quality: 88 }).catch(() => 0);
  await p.evaluate(() => __dbg.ui.close('dlg')); await p.waitForTimeout(700); await step(2); r = await T(); ck('phone: the banner comes after it', r.ts.length === 1, JSON.stringify(r)); await p.screenshot({ path: '_qa/audit/f_after.jpg', type: 'jpeg', quality: 88 }).catch(() => 0);
  t = await wait(40, ''); ck('talked to the King: first wave within 4 s', t < 4, t); ck('errors', !errs.length, errs.length);
  console.log(bad ? 'FAIL ' + bad : 'PASS'); await b.close(); process.exit(bad ? 1 : 0); })().catch(e => { console.log('FAIL', e.message.slice(0, 300)); process.exit(1); });
