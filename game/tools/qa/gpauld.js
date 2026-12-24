// R75 (12-24 K36): do a suit's shoulder plates stay on the shoulders? For every suit with its own plates (chest kinds 0,2,3,4,5), greatsword and dual blades,
// each frame of idle, run, the combo, skills 1-2 and the dodge: the angle between where the upper arm points and where the plate points. PASS: at most 30 deg (the plate follows 0.85 of the swing).
//   node game/tools/qa/gpauld.js ["&pauldold"]
const { open } = require('./lib'); const Q = process.argv[2] || '';
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq&nostart' + Q, width: 320, height: 240 }); let bad = 0;
  await p.evaluate(() => { const u = __dbg.ui; __dbg.holdWaves(); window.__mk = {}; for (const s of ['chest', 'weapon']) { let it; for (let i = 0; i < 400 && !(it = u.INV.find(x => x && x.base === s)); i++) { u.INV.fill(null); u.give(4); } __mk[s] = { ...it }; } });
  for (const wv of [0, 12]) for (const cv of [0, 2, 3, 4, 5]) { const out = {};
    for (const act of ['idle', 'run', 'atk', 's1', 's2', 'dodge']) {
      const r = await p.evaluate(([wv, cv, act]) => { const D = __dbg, P = D.player, T = D.THREE, u = D.ui; for (const e of D.enemies.splice(0)) e.remove(); u.EQ.weapon = { ...__mk.weapon, v: wv, rar: 1, leg: null }; u.EQ.chest = { ...__mk.chest, v: cv, rar: 1, leg: null }; u.recalc();
        P.maxHp = P.hp = 1e7; P.mana = P.maxMana = 9999; P.pos.set(0, 0, 0); P.set('idle'); P.combo = 0; for (const k in P.cds) P.cds[k] = 0; __step(50, 1 / 60); const key = t => window.dispatchEvent(new KeyboardEvent(t, { code: 'KeyS', key: 's' })); if (act === 'run') key('keydown'); if (/s1|s2|dodge/.test(act)) D.press(act);
        let mx = 0, nan = 0, n = 0; const G = D.MANT.m[cv], a = new T.Vector3(), q = new T.Quaternion(), t = new T.Vector3(), sc = new T.Vector3(); if (D.MANT.kind !== cv || !G) return { mx: 999, nan: 0, n: 0 };
        for (let i = 0; i < (act === 'atk' ? 170 : 60); i++) { if (act === 'atk' && i % 3 === 0 && i < 130) D.press('atk'); __step(1, 1 / 60); D.composer.render(); for (const r of G.userData.rigid) { if (r.u < 0) continue; const cl = r.hold.parent, ua = cl.children.find(o => o.isBone && /^upperarm/i.test(o.name)); if (!ua) continue;
            const ch = ua.children.find(o => o.isBone), dir = ch.position.clone().normalize(), base0 = dir.clone().applyQuaternion(r.qb), now = dir.clone().applyQuaternion(ua.quaternion); const m = r.hold.matrix.clone().multiply(r.base.clone().invert()); m.decompose(t, q, sc); a.copy(base0).applyQuaternion(q); const d = a.angleTo(now) * 57.296; n++; if (!isFinite(d)) nan++; else mx = Math.max(mx, d); } }
        if (act === 'run') key('keyup'); return { mx: +mx.toFixed(0), nan, n }; }, [wv, cv, act]); out[act] = r.mx; if (r.mx > 30 || r.nan || !r.n) bad++; }
    console.log(wv ? 'dual ' : 'sword', 'chest', cv, JSON.stringify(out)); }
  console.log(bad || errs.length ? 'FAIL' : 'PASS', 'bad', bad, 'errors', errs.length, errs.slice(0, 2)); await b.close(); })().catch(e => { console.log('FAIL', e); process.exit(1); });
