// Phone layout in portrait and landscape: the HUD in play, the menu, inventory and a panel, plus a touch test of every on-screen button (hit target = the element itself).
// usage: node gmob2.js outDir
const { open } = require('./lib'); const fs = require('fs'); const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
(async () => { for (const [tag, w, h] of [['land', 844, 390], ['port', 390, 844], ['tabL', 1180, 820], ['tabP', 820, 1180]]) {
  const { b, p, errs, step, shot } = await open({ query: '?fixed&mob&touch&nostart', width: w, height: h, ctxOpts: { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } });
  await p.evaluate(() => __dbg.holdWaves()); await step(30); await shot(`${out}/${tag}_hud.png`);
  // every visible button-like control: is its centre actually the topmost element (not covered, not off screen)?
  const rep = await p.evaluate(() => { const r = []; for (const el of document.querySelectorAll('#hud button, #hud .sk, #hud .pslot, #hud .mb, #stick, #mic .mb, .slots > *')) { const s = getComputedStyle(el); if (s.display === 'none' || s.visibility === 'hidden' || el.offsetParent === null && s.position !== 'fixed') continue; const q = el.getBoundingClientRect(); if (q.width < 2) continue;
      const cx = q.left + q.width / 2, cy = q.top + q.height / 2; const top = document.elementFromPoint(cx, cy); r.push({ id: (el.id || el.className || el.tagName).toString().slice(0, 28), x: Math.round(q.left), y: Math.round(q.top), w: Math.round(q.width), h: Math.round(q.height), off: q.left < 0 || q.top < 0 || q.right > innerWidth || q.bottom > innerHeight, covered: !(top === el || el.contains(top)) ? (top && (top.id || top.className || top.tagName)).toString().slice(0, 24) : '' }); } return r; });
  console.log(tag, w + 'x' + h, rep.filter(x => x.off || x.covered || x.w < 40).map(x => `${x.id} [${x.x},${x.y} ${x.w}x${x.h}]${x.off ? ' OFF' : ''}${x.covered ? ' covered by ' + x.covered : ''}${x.w < 40 ? ' SMALL' : ''}`).join(' | ') || 'all buttons on screen and reachable');
  for (const k of ['i', 'Escape']) { await p.keyboard.press(k); await step(10); await shot(`${out}/${tag}_${k === 'i' ? 'inv' : 'menu'}.png`); await p.keyboard.press(k === 'i' ? 'i' : 'Escape'); await step(10); }
  console.log(tag, 'errors', errs.length, errs.slice(0, 2).join(' / ')); await b.close(); } })();
