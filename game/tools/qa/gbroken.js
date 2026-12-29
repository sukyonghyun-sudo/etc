// R198: the mace breaks the body itself; no yellow strokes hang in the air over common foes (K195).
//   node game/tools/qa/gbroken.js [out dir]      PH=1 phone     Q=&crackmarks must FAIL
const { open } = require('./lib'), O = process.argv[2], PH = !!process.env.PH;
const KINDS = ['templar', 'ghoul', 'apostate', 'knight', 'bellringer', 'warden', 'eater', 'bloat', 'flagellant', 'choir', 'digger', 'hanged', 'boss', 'waxsaint', 'crowwidow'];   // and every boss of the two decks
(async () => { const { b, p, errs } = await open({ query: '?fixed&hq&nosave&nostart&nohint' + (PH ? '&touch' : '') + (process.env.Q || ''), width: PH ? 844 : 1280, height: PH ? 390 : 720, ctxOpts: PH ? { deviceScaleFactor: 2, isMobile: true, hasTouch: true } : {} });
  const bad = []; await p.evaluate(() => { const D = __dbg; if (D.ui.title) D.ui.begin(false); D.holdWaves(1e9); });
  KINDS.push(...await p.evaluate(() => Object.keys(__dbg.bx.MB).map(i => '#' + i)));
  for (const k of KINDS) {
    const r = await p.evaluate(k => { const D = __dbg, P = D.player, V = D.THREE; for (const e of D.enemies.splice(0)) e.remove(); P.maxHp = P.hp = 1e7; const id = k[0] === '#' ? k.slice(1) : 0, e = (id ? D.spawnEnemy(D.bx.MB[id].kind, id) : D.spawnEnemy(k)) || D.enemies[D.enemies.length - 1];
      const hold = () => { e.pos.set(0, 0, k === 'hanged' ? 1.6 : -1.5); e.root.rotation.y = 0.3; e.hp = e.maxHp = 1e6; if (e.st !== 'spawn') { e.st = 'idle'; e.stT = 0; } P.pos.set(0, 0, 3.2); P.vel.set(0, 0, 0); }; for (let n = 0; n < 110; n++) { hold(); __step(2); }
      // the same frame twice, whole and split: only the body may change
      const s = D.renderer.domElement, c = document.createElement('canvas'); c.width = 640; c.height = Math.round(640 * s.height / s.width); const g = c.getContext('2d', { willReadFrequently: true });
      const pic = () => { D.composer.render(0); g.drawImage(s, 0, 0, c.width, c.height); return g.getImageData(0, 0, c.width, c.height).data; }; pic(); const a = pic(), a2 = pic(); let base = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - a2[i]) + Math.abs(a[i + 1] - a2[i + 1]) + Math.abs(a[i + 2] - a2[i + 2]) > 24) base++;
      e.sund = 3; e.sundU = 1e7; __step(1); const has = !!e.ckV, n = e.mats.filter(m => m.setCrack).length; let ch = -1; if (has) { const lv = e.ckV.clone(); e.ckV.set(0, 0, lv.z, 0); const w = pic(); e.ckV.set(3, 0.15, lv.z, 0); const q = pic(); ch = 0; for (let i = 0; i < w.length; i += 4) if (Math.abs(w[i] - q[i]) + Math.abs(w[i + 1] - q[i + 1]) + Math.abs(w[i + 2] - q[i + 2]) > 24) ch++; e.ckV.copy(lv); }
      hold(); __step(2); return { has, n, base, ch, marks: document.querySelectorAll('.eb.mk').length, boss: !!e.boss }; }, k);
    if (O) await p.screenshot({ path: `${O}/broken_${k.replace('#', 'b_')}${PH ? 'P' : ''}.jpg`, type: 'jpeg', quality: 88 }); console.log(k, JSON.stringify(r));
    if (!r.has || !r.n) bad.push(k + ': body not broken'); else if (r.ch - r.base < 40) bad.push(k + ': cracks not seen ' + (r.ch - r.base)); if (r.marks) bad.push(k + ': strokes in the air'); }
  // it wears off: the heat goes out, the scars stay thin
  const w = await p.evaluate(() => { const D = __dbg; for (const e of D.enemies.splice(0)) e.remove(); const e = D.spawnEnemy('templar') || D.enemies[0]; for (let n = 0; n < 60; n++) { D.player.pos.set(0, 0, 6); __step(2); } e.hp = e.maxHp = 1e6; e.sund = 3; e.sundU = 1e7; for (let n = 0; n < 30; n++) __step(1); if (!e.ckV) return null; const full = e.ckV.x; e.sundU = 0; for (let n = 0; n < 240; n++) __step(1); return { full, scar: e.ckV.x, heat: e.ckV.y }; });
  console.log('wears off', JSON.stringify(w)); if (!w || w.full < 2.9 || w.scar > 1.7 || w.scar < 1 || w.heat > 0.02) bad.push('does not wear off');
  if (errs.length) bad.push('errors ' + errs[0]); console.log(bad.length ? 'FAIL ' + bad.join('; ') : 'PASS'); await b.close(); })();
