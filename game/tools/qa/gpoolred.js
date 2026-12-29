// R197: the blood under the red moon stands level: no stones glowing through it like lava (K194).
//   node game/tools/qa/gpoolred.js [out dir]      PH=1 phone     Q=&lavaold must FAIL
const { open } = require('./lib'), O = process.argv[2], PH = !!process.env.PH;
(async () => { const { b, p, errs } = await open({ query: '?fixed&hq&nosave&nostart&nohint&sky=3' + (PH ? '&touch' : '') + (process.env.Q || ''), width: PH ? 844 : 1280, height: PH ? 390 : 720, ctxOpts: PH ? { deviceScaleFactor: 2, isMobile: true, hasTouch: true } : {} });
  const bad = []; await p.evaluate(() => { const D = __dbg; if (D.ui.title) D.ui.begin(false); D.holdWaves(1e9); });
  let hot = 0;
  for (const [x, z] of [[-13, 0], [0, 0], [0, -13]]) {
    const r = await p.evaluate(([x, z]) => { const D = __dbg, P = D.player; for (const e of D.enemies.splice(0)) e.remove(); P.maxHp = P.hp = 1e7; for (let k = 0; k < 70; k++) { P.pos.set(x, 0, z); P.vel.set(0, 0, 0); __step(2); }
      const s = D.renderer.domElement, c = document.createElement('canvas'); D.composer.render(0); c.width = 1280; c.height = Math.round(1280 * s.height / s.width); const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(s, 0, 0, c.width, c.height);
      const w = 500, h = Math.round(c.height * 0.42), a = g.getImageData(780, Math.round(c.height * 0.42), w, h).data; let hot = 0;   // the corner where the moon stands in the blood
      for (let i = 0; i < a.length - 4; i += 4) { if (a[i] > 120 && a[i] > a[i + 2] * 2) hot++; } return { hot: +(hot / (w * h) * 100).toFixed(2) }; }, [x, z]);
    if (O) await p.screenshot({ path: `${O}/pool_${x}_${z}${PH ? 'P' : ''}.jpg`, type: 'jpeg', quality: 90 }); console.log(x, z, JSON.stringify(r)); hot = Math.max(hot, r.hot); }
  console.log('hot', hot); if (hot > (PH ? 2.8 : 5)) bad.push('glows ' + hot + ' %'); if (errs.length) bad.push('errors ' + errs[0]);
  console.log(bad.length ? 'FAIL ' + bad.join('; ') : 'PASS'); await b.close(); })();
