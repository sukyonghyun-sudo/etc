// R148 (K145, user 12-28 13:24-13:33): the top of an upright phone, the foes' bars, the Stone King in a fight, the shop's width, buttons without a square behind them.
// AV_PAGE=game/index_h.html (the build before) must FAIL. node gtopbar.js
const { open } = require('./lib');
const PH = (w, h) => ({ width: w, height: h, ctxOpts: { deviceScaleFactor: 1, isMobile: true, hasTouch: true }, query: '?fixed&auto&nosave&touch' });
const PC = { width: 1280, height: 720, query: '?fixed&auto&nosave' };
(async () => {
  const bad = [], note = (ok, t) => { if (!ok) bad.push(t); };
  for (const [name, o] of [['390x844', PH(390, 844)], ['360x740', PH(360, 740)], ['844x390', PH(844, 390)], ['1280x720', PC]]) {
    const { b, p, errs } = await open(o);
    const r = await p.evaluate(async () => {
      const D = __dbg, U = D.ui, P = D.player, out = {}, wait = ms => new Promise(r => setTimeout(r, ms)); D.holdWaves(); for (const e of D.enemies.splice(0)) e.remove();
      const box = s => { const e = document.querySelector(s); if (!e) return null; const q = e.getBoundingClientRect(); return q.width ? [q.left, q.top, q.right, q.bottom] : null; };
      const hit = (a, c) => a && c && a[0] < c[2] && a[2] > c[0] && a[1] < c[3] && a[3] > c[1];
      const put = (k, x, z) => { const e = D.spawnEnemy(k); e.pos.set(x, 0, z); return e; };
      // (a) the boss's bar and the things about it
      P.maxHp = P.hp = 1e6; P.pos.set(0, 0, 6); const B = put('boss', 0, -2); __step(40, 1 / 30); for (let i = 0; i < 40 && document.body.classList.contains('cine'); i++) __step(15, 1 / 30);
      U.addBuff('chill', 9); U.addBuff('bless', 60); __step(2, 1 / 30); await wait(120);
      const N = ['#vit', '#boss', '#mic', '#buffs', '#mm .zone'], bx = N.map(box); out.over = []; for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) if (hit(bx[i], bx[j]) && !(N[i] === '#vit' && N[j] === '#mm .zone')) out.over.push(N[i] + N[j]);
      out.wide = bx[1] ? +((bx[1][2] - bx[1][0]) / innerWidth).toFixed(2) : 0; out.top = bx[1] ? Math.round(bx[1][3]) : 0; B.remove(); D.enemies.splice(0);
      // (b) foes' bars: none over a wounded ordinary foe, a name and a line over a wounded elite; the setting brings all back or takes all away
      const a = put('ghoul', -1.5, 2), c = put('knight', 1.5, 2), hurt = () => { for (const e of [a, c]) { e.cd = 9; D.hurtEnemy(e, 5, P.pos, { kb: 0 }); } __step(3, 1 / 30); }; c.elite = true; c.disp = '묻히지 못한 헤스크'; for (const e of [a, c]) e.hp = (e.maxHp = 1e6) * 0.6; __step(45, 1 / 30); hurt();
      const seen = () => [...document.querySelectorAll('.eb')].filter(e => { const l = e.querySelector('.br'); return l && getComputedStyle(l).opacity !== '0' && e.querySelector('.f').getBoundingClientRect().width > 2; }).length; out.bars = seen();
      U.open('set'); await wait(100); const row = [...document.querySelectorAll('#setb .row')].find(x => x.firstChild.textContent === '적 체력 바'), sp = v => row && row.querySelector('[data-v="' + v + '"]'); for (const v of ['all', 'off', 'elite']) { const q = sp(v); if (q) { q.click(); U.close('set'); hurt(); out[v] = seen(); U.open('set'); await wait(60); } } U.close('set'); a.remove(); c.remove(); D.enemies.splice(0);
      // (c) beside the Stone King with a foe on him: the prompt is there, a press opens the window, the fight stands still meanwhile
      __step(75, 1 / 30); P.set('idle'); P.pos.set(-11, 0, -3); const f = put('ghoul', -9.4, -3); f.maxHp = f.hp = 1e6; P.iframe = 9; __step(2, 1 / 30); out.dist = +Math.hypot(P.pos.x + 12.5, P.pos.z + 3).toFixed(1) + P.st; const pr = document.querySelector('#prompt'); out.prompt = pr.classList.contains('on'); pr.click(); await wait(80); out.talk = document.querySelector('#p-dlg').classList.contains('open'); U.close('dlg'); f.remove(); D.enemies.splice(0);
      // (d) the shop after a heap sale: no wider than itself
      U.PS.level = 30; U.give(60, 0); U.PS.gold = 1234567; U.open('shop'); await wait(200); for (const i of [1, 2]) document.querySelector('#sgr span[data-v="' + i + '"]').click(); for (let i = 0; i < 6; i++) { document.querySelector('#sjunk').click(); U.give(60, 0); U.close('shop'); await wait(60); U.open('shop'); await wait(60); } document.querySelector('#sjunk').click(); await wait(100); const S = document.querySelector('#p-shop .body'); out.shop = S.scrollWidth - S.clientWidth; U.close('shop');
      // (e) no plate button carries a fill as large as itself behind its points
      document.querySelector('#gal .btn')?.classList.add('on'); out.sq = [...document.querySelectorAll('.btn,#gal .btn')].filter(x => { const s = getComputedStyle(x); return /fr_ibtn/.test(s.borderImageSource) && (s.boxShadow !== 'none' || s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.backgroundImage !== 'none' && !/calc|\d+%? - |12px/.test(s.backgroundPosition + s.backgroundSize)); }).length;
      return out; });
    console.log(name, JSON.stringify(r), errs.slice(0, 2).join(' '));
    note(!r.over.length, name + ' overlap ' + r.over); if (name === '390x844' || name === '360x740') { note(r.wide > 0.85, name + ' boss bar ' + r.wide); note(r.top < 140, name + ' boss bar low ' + r.top); }
    note(r.bars === 1 && r.all === 2 && r.off === 0 && r.elite === 1, name + ' bars'); note(r.prompt && r.talk, name + ' king'); note(r.shop <= 0, name + ' shop ' + r.shop); note(!r.sq, name + ' squares ' + r.sq); note(!errs.length, name + ' errors'); await b.close(); }
  console.log(bad.length ? 'FAIL ' + bad.join(', ') : 'PASS'); process.exit(bad.length ? 1 : 0); })().catch(e => { console.log('FAIL', String(e).slice(0, 700)); process.exit(1); });
