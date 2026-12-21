// Inventory for the full audit (PROJECT_AUDIT_DIRECTIVE.md, phase 1): read from the title gallery, which lists what the game really has - the hero's moves,
// every gear row with each item it can show, every monster kind with its clip buttons, attack clips, reach and height. usage: node gauditinv.js out.json
const { open } = require('./lib'); const fs = require('fs'); const OUT = process.argv[2] || 'inventory.json';
(async () => { const { b, p, errs, step } = await open({ query: '?fixed', width: 1280, height: 720 }); await step(8);
  const click = s => p.evaluate(s => { const e = document.querySelector(s); if (!e) return false; e.click(); return true; }, s);
  await click('#tgal'); await step(10); const out = { hero: {}, mon: [] };
  await click('[data-gt="hero"]'); await step(5);
  out.hero.moves = await p.evaluate(() => [...document.querySelectorAll('[data-gm]')].map(b => b.dataset.gm + ':' + b.textContent.trim()));
  const keys = await p.evaluate(() => [...new Set([...document.querySelectorAll('[data-gs]')].map(b => b.dataset.gs))]); out.hero.gear = {};
  for (const k of keys) { const seen = []; for (let i = 0; i < 14; i++) { const t = await p.evaluate(k => { const b = document.querySelector(`[data-gs="${k}"][data-d="1"]`); if (!b) return null; const t = b.parentElement.innerText.replace(/\s+/g, ' ').trim(); b.click(); return t; }, k); await step(3); if (t === null || seen.includes(t)) break; seen.push(t); } out.hero.gear[k] = seen; }
  await click('[data-gt="mon"]'); await step(5);
  const kinds = await p.evaluate(() => [...document.querySelectorAll('[data-gk]')].map(b => [b.dataset.gk, b.textContent.trim()]));
  for (const [k, name] of kinds) { await click(`[data-gk="${k}"]`); await step(20);
    const info = await p.evaluate(() => { const e = __dbg.gal.mon, T = e && e.T; return { clips: [...document.querySelectorAll('[data-gc]')].map(b => b.textContent.trim()), atks: T ? (T.atks || []).map(a => a.n + ' hit ' + (a.hit / a.sp).toFixed(2) + 's' + (a.heavy ? ' heavy' : '')) : [], reach: T && T.reach, hp: T && T.hp, height: +(__dbg.gal.h || 0).toFixed(2), anims: e && e.tp && e.tp.g ? e.tp.g.animations.map(a => a.name + ' ' + a.duration.toFixed(2)) : [] }; });
    out.mon.push({ k, name, ...info }); }
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
  console.log('hero moves', out.hero.moves.length, '| gear rows', Object.entries(out.hero.gear).map(([k, v]) => k + ' ' + v.length).join(', '), '| monsters', out.mon.length, '| errors', errs.length, errs.slice(0, 2)); await b.close(); })();
