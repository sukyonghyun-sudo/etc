// R187 (12-29, K184): the basic attack's picture follows the weapon worn, on the button and in the skill window, and comes back for the greatsword.
//   node game/tools/qa/gatkic.js [query] [outdir]     "&atkicold" must FAIL
const { open } = require('./lib'); const q = process.argv[2] || '', O = process.argv[3];
const KINDS = { gs: 0, mace: 5, scythe: 9, dual: 12, flail: 16, axe: 20, spear: 23, bow: 26, xbow: 29 };
(async () => {
  let ok = true; const bad = [];
  for (const phone of [false, true]) {
    const { b, p, errs } = await open({ query: '?fixed&auto' + (phone ? '&touch' : '') + q, width: phone ? 844 : 1280, height: phone ? 390 : 720, ctxOpts: phone ? { deviceScaleFactor: 2, isMobile: true, hasTouch: true } : {} });
    for (const [k, v] of [...Object.entries(KINDS), ['gs', 0]]) {
      const r = await p.evaluate(async v => { const D = __dbg; D.ui.EQ.weapon = { base: 'weapon', v, rar: 1, name: 'x', aff: [], ilvl: 5 }; D.ui.recalc(); __step(4);
        const url = e => e ? (getComputedStyle(e).backgroundImage.match(/ui\/([\w]+)\.webp/) || [])[1] : null, e = document.querySelector('#ab .sk.atk .ic'), u = getComputedStyle(e).backgroundImage.slice(5, -2);
        const i = new Image(); i.src = u; const w = await i.decode().then(() => i.naturalWidth, () => 0); return { b: url(e), w }; }, v);
      const want = k === 'gs' ? 'sk_strike' : `sk_${k}_atk`; if (r.b !== want || r.w < 200) { ok = false; bad.push([phone ? 'phone' : 'pc', k, r.b, r.w]); }
      if (O) { const bx = await p.evaluate(() => { const r = document.querySelector('#ab .sk.atk').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }); await p.waitForTimeout(150); await p.screenshot({ path: `${O}/${phone ? 'ph' : 'pc'}_${k}.png`, clip: phone ? { x: 520, y: 130, width: 324, height: 260 } : { x: Math.max(0, bx[0] - 60), y: 600, width: 420, height: 120 } }); }
      if (!phone) { await p.evaluate(() => { __dbg.ui.open('skill'); __step(2); }); await p.waitForTimeout(120); const t = await p.evaluate(() => { const n = document.querySelector('#tree .node .nf'); return n && (n.style.backgroundImage.match(/ui\/([\w]+)\.webp/) || [])[1]; });
        const tw = k === 'gs' ? 'gl_strike' : `gl_${k}_atk`; if (t !== tw) { ok = false; bad.push(['tree', k, t]); } if (O && (k === 'axe' || k === 'bow')) await p.screenshot({ path: `${O}/tree_${k}.png` }); await p.evaluate(() => { __dbg.ui.close('skill'); __step(2); }); }
    }
    if (errs.length) { ok = false; bad.push(errs.slice(0, 2)); } await b.close();
  }
  console.log(JSON.stringify(bad.slice(0, 6)), ok ? 'PASS' : 'FAIL');
})();
