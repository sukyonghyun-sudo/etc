// R118 (K112): a big boss's entrance. each one must make its own move under the lens, no lesser foe may stand between the lens and the boss once the camera has arrived,
// the damage numbers must wait, and afterwards the boss must fight as before. node game/tools/qa/gentry.js [query] ("&entryold" = as before: FAIL)
const { open } = require('./lib'); const Q = process.argv[2] || '';
const WANT = { gwarden: 'Attack', gchoir: 'Scream', gcrow: 'Call', gwax: 'Fling', gbell: 'Ring', gflag: 'Whip', gbloat: 'Swell', ghang: null, fknight: 'Attack2' };
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq&auto&nosave' + Q, width: 1280, height: 720 }); let bad = 0;
  for (const id of Object.keys(WANT)) {
    await p.evaluate(() => { const D = __dbg, P = D.player; for (const e of [...D.enemies]) e.remove(); D.enemies.length = 0; D.setWave(17); D.holdWaves(); P.pos.set(0, 0, 2); P.hp = P.maxHp; P.iframe = 9; for (let i = 0; i < 14; i++) D.spawnEnemy(); });
    await step(110);
    await p.evaluate(id => { const D = __dbg; D.player.hp = D.player.maxHp; D.cineReset(); window.B = id === 'fknight' ? D.spawnEnemy('boss') : D.spawnEnemy(D.bx.MB[id].kind, id); D.enemies.filter(e => e !== B && e.st !== 'hang').forEach((e, i) => { const a = i * 2.4, r = i % 2 ? 2.2 : 3.4; e.pos.set(B.pos.x + Math.sin(a) * r, 0, B.pos.z + Math.cos(a) * r); }); D.dmgNum(D.player.pos, '321', '#ffd060', 1.2); window.NUM = 0; for (const c of D.numScene.children) c.onBeforeRender = () => { NUM++; }; }, id);
    const seen = {}; let block = 0, name = '';
    for (let i = 0; i < 31; i++) { await step(3); const r = await p.evaluate(() => { const D = __dbg, C = D.camera.position, vx = B.pos.x - C.x, vz = B.pos.z - C.z, L = Math.hypot(vx, vz); let n = 0; for (const e of D.enemies) { if (e === B || !e.alive || e.st === 'hang') continue; const rx = e.pos.x - C.x, rz = e.pos.z - C.z, al = (rx * vx + rz * vz) / L; if (al < 0.3 || al > L - 0.3) continue; if (Math.abs(rx * vz - rz * vx) / L < 0.7) n++; } return [B.curName, n]; }); seen[r[0]] = 1; if (i > 22) block += r[1]; }
    const num = await p.evaluate(() => NUM); await step(150);
    const end = await p.evaluate(() => { const D = __dbg; return { st: B.st, y: +(B.lift.position.y || 0).toFixed(2), ts: B.cur ? B.cur.timeScale : 1, d: +B.pos.distanceTo(D.player.pos).toFixed(1), fin: isFinite(B.pos.x) }; });
    const w = WANT[id], ok = (!w || seen[w]) && block === 0 && num === 0 && end.st !== 'spawn' && end.fin && (id === 'ghang' || end.y > -0.1); if (!ok) bad++;
    console.log(ok ? 'OK  ' : 'FAIL', id, 'moves', Object.keys(seen).join('/'), 'in the way', block, 'numbers', num, JSON.stringify(end)); }
  console.log(bad || errs.length ? 'FAIL' : 'PASS', 'errors', errs.length, errs.slice(0, 2)); await b.close(); process.exit(bad || errs.length ? 1 : 0); })().catch(e => { console.log('FAIL', e); process.exit(1); });
