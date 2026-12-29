// R194 (K191): under snow, in a press, the hero is the one warm thing in the picture; under the other skies his lamp stays as it was.  node glamp.js ["&query"]   PH=1 phone
const { open } = require('./lib'); const PH = process.env.PH, X = process.argv[2] || '';
(async () => { const bad = [], R = {}; for (const sky of (process.env.SKY || '4,0,1,2,3').split(',').map(Number)) { const { b, p, errs } = await open({ query: `?fixed&nosave&hq&nostart&nohint&sky=${sky}` + (PH ? '&touch' : '') + X, width: PH ? 844 : 1280, height: PH ? 390 : 720, ctxOpts: PH ? { deviceScaleFactor: 1, isMobile: true, hasTouch: true } : {} });
  const r = R[sky] = await p.evaluate(() => { const D = __dbg, P = D.player; if (D.ui.title) D.ui.begin(false); D.holdWaves(1e9); for (const e of D.enemies.splice(0)) e.remove(); P.maxHp = P.hp = 1e7; __step(200, 1 / 30); let root = P.model; while (root.parent) root = root.parent;
    const L = []; root.traverse(o => { if (o.isPointLight && o.distance === 8 && Math.abs(o.decay - 1.7) < 1e-6) L.push(o); });
    const foes = Array.from({ length: 11 }, () => D.spawnEnemy('ghoul')); const put = () => foes.forEach((a, i) => { const g = i / 11 * 6.283 + .28; a.pos.set(P.pos.x + Math.sin(g) * 2.5, 0, P.pos.z + Math.cos(g) * 2.2); a.cd = 9; });
    const look = () => { D.composer.render(); const g = D.renderer.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight, v = P.pos.clone(); v.y = 1.25; v.project(D.cam); const cx = (v.x + 1) / 2 * w, cy = (v.y + 1) / 2 * h, s = h / 720 * 16, a = new Uint8Array(w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, a);
      const m = (f) => { let q = [0, 0, 0], n = 0; for (let y = Math.max(0, cy - 9 * s | 0); y < Math.min(h, cy + 9 * s); y++) for (let x = Math.max(0, cx - 11 * s | 0); x < Math.min(w, cx + 11 * s); x++) if (f((x - cx) / s, (y - cy) / s)) { const i = (y * w + x) * 4; q[0] += a[i]; q[1] += a[i + 1]; q[2] += a[i + 2]; n++; } return q.map(k => k / n); };
      const he = m((x, y) => Math.abs(x) < 1 && Math.abs(y) < 1.6), ro = m((x, y) => Math.hypot(x, y) > 5), wb = c => c[0] / Math.max(1, c[2]); return { warm: +(wb(he) / wb(ro)).toFixed(2), lum: +((he[0] + he[1] + he[2]) / (ro[0] + ro[1] + ro[2])).toFixed(2), max: Math.max(...he) | 0 }; };
    const S = []; for (let k = 0; k < 6; k++) { for (let i = 0; i < 20; i++) { P.hp = 1e7; put(); __step(1, 1 / 60); } S.push(look()); }
    const mean = k => +(S.reduce((q, s) => q + s[k], 0) / S.length).toFixed(2), c = L[0].color, o = { lamps: L.length, warm: mean('warm'), lum: mean('lum'), max: mean('max'), col: [c.r, c.g, c.b].map(v => +v.toFixed(3)), I: +L[0].intensity.toFixed(1) };
    return o; });
  if (errs.length) bad.push(`sky ${sky}: ${errs[0]}`); if (r.lamps !== 1) bad.push(`sky ${sky}: ${r.lamps} lamps`);
  if (sky === 4) { if (r.warm < 1.5) bad.push(`snow: he is no warmer than what is round him (${r.warm})`); if (r.lum < (PH ? 1 : 1.1)) bad.push(`snow: he is no brighter than what is round him (${r.lum})`); if (r.max > 235) bad.push('snow: he burns out'); if (r.I > 20) bad.push('snow: lamp too strong'); }
  else if (r.I !== 7 || r.col[2] < .4) bad.push(`sky ${sky}: his lamp changed`);
  await b.close(); }
 console.log(JSON.stringify(R)); console.log(bad.length ? 'FAIL ' + bad.join(' | ') : 'PASS'); process.exit(bad.length ? 1 : 0); })();
